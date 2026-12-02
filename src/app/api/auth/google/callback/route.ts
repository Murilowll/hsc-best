import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  CollaboratorRecord,
  getSettings,
  isCredentialAlreadyUsed,
  listCollaborators,
} from "@/lib/db";
import { hashCredential, signVoterToken } from "@/lib/crypto";
import { normalizeEmail, normalizeSearch } from "@/lib/validation";
import { CATEGORIES } from "@/lib/constants";

function getOrigin(request: Request): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }
  const url = new URL(request.url);
  const forwardedProto = request.headers.get("x-forwarded-proto");
  const forwardedHost = request.headers.get("x-forwarded-host");
  if (forwardedHost) {
    return `${forwardedProto || "https"}://${forwardedHost}`;
  }
  return url.origin;
}

function getAllowedDomains(): string[] {
  const raw =
    process.env.ALLOWED_GOOGLE_DOMAINS || "hscbrasil.com.br,hsclabs.com";
  return raw
    .split(",")
    .map((d) => d.trim().toLowerCase().replace(/^@/, ""))
    .filter(Boolean);
}

function matchCollaborator(
  collaborators: CollaboratorRecord[],
  email: string,
  googleName: string
): CollaboratorRecord | null {
  // 1. Exact pre-registered email match
  const byEmail = collaborators.find(
    (c) => c.expectedEmail && normalizeEmail(c.expectedEmail) === email
  );
  if (byEmail) return byEmail;

  const normName = normalizeSearch(googleName);
  const nameTokens = normName.split(/\s+/).filter(Boolean);
  const emailLocal = normalizeSearch(email.split("@")[0] || "").replace(
    /[._-]+/g,
    " "
  );
  const emailTokens = emailLocal.split(/\s+/).filter(Boolean);

  // 2. Multi-word collaborator names (e.g. LUIZ DREYER, ROBERTO CHU, FERNANDO LUNA)
  const multiWordMatches = collaborators.filter((c) => {
    const tokens = normalizeSearch(c.name).split(/\s+/).filter(Boolean);
    if (tokens.length < 2) return false;
    const inName = tokens.every((t) => nameTokens.includes(t));
    const inEmail = tokens.every((t) => emailTokens.includes(t));
    return inName || inEmail;
  });
  if (multiWordMatches.length === 1) return multiWordMatches[0];

  // 3. Single-word collaborator name matching first name or email prefix uniquely
  const singleWordMatches = collaborators.filter((c) => {
    const tokens = normalizeSearch(c.name).split(/\s+/).filter(Boolean);
    if (tokens.length !== 1) return false;
    const target = tokens[0];
    return nameTokens[0] === target || emailTokens[0] === target;
  });
  if (singleWordMatches.length === 1) return singleWordMatches[0];

  return null;
}

export async function GET(request: Request) {
  const origin = getOrigin(request);
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const oauthError = url.searchParams.get("error");

  const cookieStore = await cookies();
  const savedState = cookieStore.get("hsc_oauth_state")?.value;
  cookieStore.delete("hsc_oauth_state");

  if (oauthError) {
    return NextResponse.redirect(`${origin}/?auth_error=cancelled`);
  }

  if (!code || !state || !savedState || state !== savedState) {
    return NextResponse.redirect(`${origin}/?auth_error=invalid_state`);
  }

  const clientId = (
    process.env.GOOGLE_CLIENT_ID ||
    process.env.CLIENT_ID ||
    ""
  ).trim();
  const clientSecret = (
    process.env.GOOGLE_CLIENT_SECRET ||
    process.env.CLIENT_SECRET ||
    ""
  ).trim();
  if (!clientId || !clientSecret) {
    return NextResponse.redirect(`${origin}/?auth_error=config`);
  }

  try {
    const redirectUri = `${origin}/api/auth/google/callback`;

    // Exchange authorization code for tokens
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenRes.ok) {
      return NextResponse.redirect(`${origin}/?auth_error=token_failed`);
    }

    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    if (!tokenJson.access_token) {
      return NextResponse.redirect(`${origin}/?auth_error=token_failed`);
    }

    // Fetch verified user info from Google
    const userRes = await fetch(
      "https://openidconnect.googleapis.com/v1/userinfo",
      {
        headers: { Authorization: `Bearer ${tokenJson.access_token}` },
      }
    );

    if (!userRes.ok) {
      return NextResponse.redirect(`${origin}/?auth_error=profile_failed`);
    }

    const profile = (await userRes.json()) as {
      email?: string;
      email_verified?: boolean;
      name?: string;
      hd?: string;
    };

    const email = normalizeEmail(profile.email || "");
    if (!email || profile.email_verified === false) {
      return NextResponse.redirect(`${origin}/?auth_error=unverified`);
    }

    // Strict domain check: only @hscbrasil.com.br or @hsclabs.com
    const allowedDomains = getAllowedDomains();
    const emailDomain = email.split("@")[1] || "";
    if (!allowedDomains.includes(emailDomain)) {
      return NextResponse.redirect(`${origin}/?auth_error=domain`);
    }

    const [settings, collaborators] = await Promise.all([
      getSettings(),
      listCollaborators(),
    ]);

    if (!settings.votingOpen) {
      return NextResponse.redirect(`${origin}/?auth_error=closed`);
    }

    const credentialHash = hashCredential(`email:${email}`);
    const alreadyUsed = await isCredentialAlreadyUsed(credentialHash);
    if (alreadyUsed) {
      return NextResponse.redirect(`${origin}/?auth_error=already_voted`);
    }

    const matched = matchCollaborator(collaborators, email, profile.name || "");
    if (matched && matched.hasVoted) {
      return NextResponse.redirect(`${origin}/?auth_error=already_voted`);
    }

    const voterId = matched ? matched.id : `sso-${credentialHash.slice(0, 12)}`;
    const voterName = matched
      ? matched.name
      : (profile.name || email.split("@")[0]).trim().toUpperCase();

    const voterToken = signVoterToken({
      voterId,
      voterName,
      credentialHash,
    });

    cookieStore.set("hsc_voter_session", voterToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 120,
    });

    return NextResponse.redirect(
      `${origin}/votar/${CATEGORIES[0].slug}?fresh=1`
    );
  } catch {
    return NextResponse.redirect(`${origin}/?auth_error=failed`);
  }
}


import crypto from "crypto";

const SECRET =
  process.env.APP_SECRET ||
  process.env.NEXT_PUBLIC_FIREBASE_API_KEY ||
  "hsc-melhores-do-ano-default-secret-2026";

export function hashCredential(normalizedValue: string): string {
  return crypto
    .createHmac("sha256", SECRET)
    .update(`cred:${normalizedValue}`)
    .digest("hex");
}

export function hashPassword(password: string): string {
  return crypto
    .createHmac("sha256", SECRET)
    .update(`pwd:${password}`)
    .digest("hex");
}

export interface VoterSessionPayload {
  voterId: string;
  voterName: string;
  credentialHash: string;
  exp: number;
}

export function signVoterToken(payload: Omit<VoterSessionPayload, "exp">): string {
  const fullPayload: VoterSessionPayload = {
    ...payload,
    exp: Date.now() + 1000 * 60 * 120, // 2 hours to finish voting calmly
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", SECRET)
    .update(`voter:${encoded}`)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyVoterToken(token: string | undefined | null): VoterSessionPayload | null {
  if (!token || !token.includes(".")) return null;
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;
  const expectedSig = crypto
    .createHmac("sha256", SECRET)
    .update(`voter:${encoded}`)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf-8")
    ) as VoterSessionPayload;
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function signAdminToken(): string {
  const payload = {
    role: "admin",
    exp: Date.now() + 1000 * 60 * 60 * 12, // 12 hours
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", SECRET)
    .update(`admin:${encoded}`)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyAdminToken(token: string | undefined | null): boolean {
  if (!token || !token.includes(".")) return false;
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return false;
  const expectedSig = crypto
    .createHmac("sha256", SECRET)
    .update(`admin:${encoded}`)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return false;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf-8"));
    return parsed.role === "admin" && Date.now() <= parsed.exp;
  } catch {
    return false;
  }
}


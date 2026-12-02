import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  getCollaboratorById,
  getSettings,
  isCredentialAlreadyUsed,
} from "@/lib/db";
import { hashCredential, signVoterToken } from "@/lib/crypto";
import { isValidEmail, normalizeEmail } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const voterId = String(body.voterId || "").trim();
    const credentialValue = String(body.credentialValue || "").trim();

    if (!voterId) {
      return NextResponse.json(
        { error: "Selecione o seu nome na lista de colaboradores." },
        { status: 400 }
      );
    }

    const [settings, collaborator] = await Promise.all([
      getSettings(),
      getCollaboratorById(voterId),
    ]);

    if (!settings.votingOpen) {
      return NextResponse.json(
        { error: "A votação está encerrada no momento." },
        { status: 403 }
      );
    }

    if (!collaborator) {
      return NextResponse.json(
        { error: "Colaborador não encontrado na lista oficial da HSC." },
        { status: 404 }
      );
    }

    if (collaborator.hasVoted) {
      return NextResponse.json(
        {
          error: `${collaborator.name} já registrou participação na votação Melhores do Ano.`,
        },
        { status: 409 }
      );
    }

    const email = normalizeEmail(credentialValue);
    if (!isValidEmail(email)) {
      return NextResponse.json(
        { error: "Informe um e-mail corporativo válido." },
        { status: 400 }
      );
    }

    if (settings.allowedEmailDomain) {
      const cleanDomain = settings.allowedEmailDomain
        .replace(/^@/, "")
        .toLowerCase()
        .trim();
      if (cleanDomain && !email.endsWith(`@${cleanDomain}`)) {
        return NextResponse.json(
          {
            error: `Utilize seu e-mail corporativo com domínio @${cleanDomain}.`,
          },
          { status: 400 }
        );
      }
    }

    if (collaborator.expectedEmail && collaborator.expectedEmail !== email) {
      return NextResponse.json(
        {
          error:
            "O e-mail informado não confere com o cadastro deste colaborador.",
        },
        { status: 403 }
      );
    }

    const credentialHash = hashCredential(`email:${email}`);
    const alreadyUsed = await isCredentialAlreadyUsed(credentialHash);
    if (alreadyUsed) {
      return NextResponse.json(
        {
          error: "Este e-mail corporativo já foi utilizado em outra votação.",
        },
        { status: 409 }
      );
    }

    const token = signVoterToken({
      voterId: collaborator.id,
      voterName: collaborator.name,
      credentialHash,
    });

    const cookieStore = await cookies();
    cookieStore.set("hsc_voter_session", token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 120,
    });

    return NextResponse.json({
      ok: true,
      voter: {
        id: collaborator.id,
        name: collaborator.name,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Não foi possível validar sua entrada. Tente novamente." },
      { status: 500 }
    );
  }
}

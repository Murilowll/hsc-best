import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { verifyVoterToken } from "@/lib/crypto";
import { submitAnonymousBallot } from "@/lib/db";

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const rawToken = cookieStore.get("hsc_voter_session")?.value;
    const session = verifyVoterToken(rawToken);

    if (!session) {
      return NextResponse.json(
        {
          error:
            "Sua sessão expirou ou não foi identificada. Volte ao início para validar seu nome novamente.",
        },
        { status: 401 }
      );
    }

    const body = await request.json();
    const selections = (body.selections || {}) as Record<string, string>;

    const result = await submitAnonymousBallot({
      voterId: session.voterId,
      credentialHash: session.credentialHash,
      selections,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    // Clear voter session immediately after ballot is cast
    cookieStore.delete("hsc_voter_session");

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[votes/submit] Unexpected error:", err);
    return NextResponse.json(
      { error: "Erro inesperado ao enviar seus votos. Tente novamente." },
      { status: 500 }
    );
  }
}


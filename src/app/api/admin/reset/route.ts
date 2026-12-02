import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { verifyAdminToken } from "@/lib/crypto";
import { resetAllVotesKeepCollaborators } from "@/lib/db";

export async function POST(request: Request) {
  const cookieStore = await cookies();
  if (!verifyAdminToken(cookieStore.get("hsc_admin_session")?.value)) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    const body = await request.json();
    if (String(body.confirmText || "").trim().toUpperCase() !== "ZERAR") {
      return NextResponse.json(
        { error: 'Digite exatamente "ZERAR" para confirmar.' },
        { status: 400 }
      );
    }

    await resetAllVotesKeepCollaborators();
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Erro ao zerar apuração." },
      { status: 500 }
    );
  }
}


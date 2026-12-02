import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { hashPassword, verifyAdminToken } from "@/lib/crypto";
import { AppSettings, updateSettings } from "@/lib/db";

export async function POST(request: Request) {
  const cookieStore = await cookies();
  if (!verifyAdminToken(cookieStore.get("hsc_admin_session")?.value)) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const patch: Partial<AppSettings> = {};

    if (typeof body.votingOpen === "boolean") {
      patch.votingOpen = body.votingOpen;
    }
    if (typeof body.editionYear === "string" && body.editionYear.trim()) {
      patch.editionYear = body.editionYear.trim();
    }
    if (typeof body.companyName === "string" && body.companyName.trim()) {
      patch.companyName = body.companyName.trim();
    }
    if (typeof body.allowedEmailDomain === "string") {
      patch.allowedEmailDomain = body.allowedEmailDomain
        .replace(/^@/, "")
        .trim()
        .toLowerCase();
    }
    if (typeof body.logoDataUrl === "string") {
      patch.logoDataUrl = body.logoDataUrl;
    }
    if (typeof body.newAdminPassword === "string" && body.newAdminPassword.trim()) {
      if (body.newAdminPassword.trim().length < 4) {
        return NextResponse.json(
          { error: "A nova senha deve ter pelo menos 4 caracteres." },
          { status: 400 }
        );
      }
      patch.adminPasswordHash = hashPassword(body.newAdminPassword.trim());
    }

    const updated = await updateSettings(patch);
    return NextResponse.json({
      ok: true,
      settings: {
        companyName: updated.companyName,
        editionYear: updated.editionYear,
        votingOpen: updated.votingOpen,
        allowedEmailDomain: updated.allowedEmailDomain,
        logoDataUrl: updated.logoDataUrl,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Erro ao atualizar configurações." },
      { status: 500 }
    );
  }
}


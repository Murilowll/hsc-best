import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { verifyAdminToken } from "@/lib/crypto";
import {
  deleteCollaborator,
  getCollaboratorById,
  upsertCollaborator,
} from "@/lib/db";
import { slugifyName } from "@/lib/constants";
import {
  isValidCPF,
  isValidEmail,
  normalizeDigits,
  normalizeEmail,
} from "@/lib/validation";

export async function POST(request: Request) {
  const cookieStore = await cookies();
  if (!verifyAdminToken(cookieStore.get("hsc_admin_session")?.value)) {
    return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const action = body.action || "upsert";

    if (action === "delete") {
      const id = String(body.id || "").trim();
      const existing = await getCollaboratorById(id);
      if (!existing) {
        return NextResponse.json(
          { error: "Colaborador não encontrado." },
          { status: 404 }
        );
      }
      if (existing.hasVoted) {
        return NextResponse.json(
          {
            error:
              "Não é possível remover um colaborador que já votou nesta apuração.",
          },
          { status: 400 }
        );
      }
      await deleteCollaborator(id);
      return NextResponse.json({ ok: true });
    }

    const rawName = String(body.name || "")
      .trim()
      .toUpperCase();
    if (!rawName || rawName.length < 2) {
      return NextResponse.json(
        { error: "Informe o nome do colaborador." },
        { status: 400 }
      );
    }

    const id = body.id ? String(body.id).trim() : slugifyName(rawName);
    const existing = await getCollaboratorById(id);

    const rawCpf = String(body.expectedCpf || "").trim();
    let expectedCpf: string | undefined;
    if (rawCpf) {
      const digits = normalizeDigits(rawCpf);
      if (!isValidCPF(digits)) {
        return NextResponse.json(
          { error: "O CPF cadastrado para validação é inválido." },
          { status: 400 }
        );
      }
      expectedCpf = digits;
    }

    const rawEmail = String(body.expectedEmail || "").trim();
    let expectedEmail: string | undefined;
    if (rawEmail) {
      const email = normalizeEmail(rawEmail);
      if (!isValidEmail(email)) {
        return NextResponse.json(
          { error: "O e-mail cadastrado para validação é inválido." },
          { status: 400 }
        );
      }
      expectedEmail = email;
    }

    const saved = await upsertCollaborator({
      id,
      name: rawName,
      department: String(body.department || "").trim(),
      isDirectorOrPartner: Boolean(body.isDirectorOrPartner),
      expectedCpf,
      expectedEmail,
      hasVoted: existing ? existing.hasVoted : false,
      votedDay: existing?.votedDay,
    });

    return NextResponse.json({ ok: true, collaborator: saved });
  } catch {
    return NextResponse.json(
      { error: "Erro ao salvar colaborador." },
      { status: 500 }
    );
  }
}


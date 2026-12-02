import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getSettings } from "@/lib/db";
import { hashPassword, signAdminToken } from "@/lib/crypto";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const password = String(body.password || "");

    const settings = await getSettings();
    const defaultAdminPassword = process.env.ADMIN_PASSWORD || "hsc2026";

    let valid = false;
    if (settings.adminPasswordHash) {
      valid = hashPassword(password) === settings.adminPasswordHash;
    } else {
      valid = password === defaultAdminPassword;
    }

    if (!valid) {
      return NextResponse.json(
        { error: "Senha administrativa incorreta." },
        { status: 401 }
      );
    }

    const token = signAdminToken();
    const cookieStore = await cookies();
    cookieStore.set("hsc_admin_session", token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 12,
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Erro ao realizar login administrativo." },
      { status: 500 }
    );
  }
}


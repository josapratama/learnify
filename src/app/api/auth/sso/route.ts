import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { signJWT } from "@/lib/jwt";
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";

const AUTH_HUB_URL =
  process.env.AUTH_HUB_URL || "https://auth-hub.josapratama.com";

export async function POST(req: Request) {
  try {
    const { ssoToken } = (await req.json()) as { ssoToken?: string };
    if (!ssoToken) {
      return NextResponse.json(
        { message: "Token AuthHub SSO tidak ditemukan." },
        { status: 400 },
      );
    }

    const res = await fetch(`${AUTH_HUB_URL}/api/auth/me`, {
      headers: { Authorization: `Bearer ${ssoToken}` },
    });

    if (!res.ok) {
      return NextResponse.json(
        { message: "Token AuthHub tidak valid atau kedaluwarsa." },
        { status: 401 },
      );
    }

    const profile = (await res.json()) as any;
    const email = (
      profile.user?.email ||
      profile.email ||
      `${profile.user?.username || profile.username || "sso_user"}@authhub.local`
    )
      .trim()
      .toLowerCase();
    const fullName =
      profile.user?.name ||
      profile.name ||
      profile.user?.username ||
      profile.username ||
      "Pengguna Learnify";

    let user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      const randomPass = await bcrypt.hash(randomBytes(24).toString("hex"), 10);
      user = await prisma.user.create({
        data: {
          email,
          fullName,
          password: randomPass,
          role: "student",
        },
      });
    }

    const token = await signJWT({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    const response = NextResponse.json({
      message: "Login AuthHub SSO berhasil",
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
      },
    });

    response.cookies.set("auth-token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24,
      path: "/",
    });

    return response;
  } catch (err) {
    console.error("SSO Error:", err);
    return NextResponse.json(
      { message: "Gagal memproses login SSO." },
      { status: 500 },
    );
  }
}

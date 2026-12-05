import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { signJWT } from "@/lib/jwt";
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";

const AUTH_HUB_URL =
  process.env.AUTH_HUB_URL || "https://auth.josapratama.com";
const AUTH_CLIENT_ID =
  process.env.AUTH_HUB_CLIENT_ID || "ah_client_learnify_2026";
const AUTH_CLIENT_SECRET =
  process.env.AUTH_HUB_CLIENT_SECRET || "ah_secret_learnify_9a8b7c6d5e4f3a2b1c0d";

export async function POST(req: Request) {
  try {
    const { ssoToken, code } = (await req.json()) as {
      ssoToken?: string;
      code?: string;
    };
    if (!ssoToken && !code) {
      return NextResponse.json(
        { message: "Kode atau token AuthHub SSO tidak ditemukan." },
        { status: 400 },
      );
    }

    let profile: any = null;

    if (code) {
      const tokenRes = await fetch(`${AUTH_HUB_URL}/api/v1/auth/token`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          clientId: AUTH_CLIENT_ID,
          clientSecret: AUTH_CLIENT_SECRET,
          grantType: "authorization_code",
        }),
      });
      if (!tokenRes.ok) {
        return NextResponse.json(
          { message: "Pertukaran kode AuthHub gagal atau sudah kedaluwarsa." },
          { status: 401 },
        );
      }
      profile = await tokenRes.json();
    } else if (ssoToken) {
      const verifyRes = await fetch(`${AUTH_HUB_URL}/api/v1/auth/verify`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${ssoToken}`,
        },
        body: JSON.stringify({ token: ssoToken }),
      });
      if (!verifyRes.ok) {
        return NextResponse.json(
          { message: "Token AuthHub tidak valid atau kedaluwarsa." },
          { status: 401 },
        );
      }
      profile = await verifyRes.json();
    }

    const email = (
      profile?.user?.email ||
      profile?.email ||
      `${profile?.user?.username || profile?.username || "sso_user"}@authhub.local`
    )
      .trim()
      .toLowerCase();
    const fullName =
      profile?.user?.name ||
      profile?.name ||
      profile?.user?.username ||
      profile?.username ||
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

import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireValidUser } from "@/lib/auth";

export async function GET() {
  const user = await requireValidUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { flashcardMastered: true },
  });

  return NextResponse.json({
    masteredIds: dbUser?.flashcardMastered ?? [],
  });
}

export async function POST(req: Request) {
  const user = await requireValidUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const masteredIds: string[] | null = Array.isArray(body?.masteredIds)
    ? Array.from<string>(
        new Set(
          body.masteredIds.filter(
            (id: unknown): id is string => typeof id === "string",
          ),
        ),
      )
    : null;

  if (!masteredIds) {
    return NextResponse.json(
      { error: "masteredIds harus berupa array string" },
      { status: 400 },
    );
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { flashcardMastered: masteredIds },
    select: { flashcardMastered: true },
  });

  return NextResponse.json({ masteredIds: updated.flashcardMastered });
}

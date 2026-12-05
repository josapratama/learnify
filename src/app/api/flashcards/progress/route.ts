import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireValidUser } from "@/lib/auth";
import { BUILTIN_FLASHCARDS } from "@/lib/flashcard-decks";
import { nextReview } from "@/lib/srs";

const LEGACY_MASTERED_BOX = 3;

export async function GET() {
  const user = await requireValidUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Migrasi sekali jalan: kartu yang dulu ditandai "dikuasai" (localStorage/kolom lama)
  // dijadikan review di box 3 agar progress lama tidak hilang.
  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { flashcardMastered: true },
  });
  const legacy = dbUser?.flashcardMastered ?? [];
  if (legacy.length > 0) {
    const { box, dueAt } = nextReview(LEGACY_MASTERED_BOX - 1, true);
    await prisma.flashcardReview.createMany({
      data: legacy.map((cardId) => ({ userId: user.id, cardId, box, dueAt })),
      skipDuplicates: true,
    });
    await prisma.user.update({
      where: { id: user.id },
      data: { flashcardMastered: [] },
    });
  }

  const reviews = await prisma.flashcardReview.findMany({
    where: { userId: user.id },
    select: { cardId: true, box: true, dueAt: true },
  });
  return NextResponse.json({ reviews });
}

export async function POST(req: Request) {
  const user = await requireValidUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const cardId = typeof body?.cardId === "string" ? body.cardId : "";
  const known = body?.known === true;
  if (!cardId || cardId.length > 100 || typeof body?.known !== "boolean") {
    return NextResponse.json(
      { error: "cardId (string) dan known (boolean) wajib diisi" },
      { status: 400 },
    );
  }

  // Pastikan kartu valid: kartu bawaan atau kartu database yang boleh diakses
  const isBuiltin = BUILTIN_FLASHCARDS.some((c) => c.id === cardId);
  if (!isBuiltin) {
    const card = await prisma.flashcard.findFirst({
      where: {
        id: cardId,
        OR: [{ isPublic: true }, { createdById: user.id }],
      },
      select: { id: true },
    });
    if (!card) {
      return NextResponse.json({ error: "Kartu tidak ditemukan" }, { status: 404 });
    }
  }

  const existing = await prisma.flashcardReview.findUnique({
    where: { userId_cardId: { userId: user.id, cardId } },
    select: { box: true },
  });
  const { box, dueAt } = nextReview(existing?.box ?? 0, known);

  const review = await prisma.flashcardReview.upsert({
    where: { userId_cardId: { userId: user.id, cardId } },
    create: { userId: user.id, cardId, box, dueAt },
    update: { box, dueAt, lastReviewedAt: new Date() },
    select: { cardId: true, box: true, dueAt: true },
  });
  return NextResponse.json(review);
}

export async function DELETE() {
  const user = await requireValidUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  await prisma.flashcardReview.deleteMany({ where: { userId: user.id } });
  return NextResponse.json({ ok: true });
}

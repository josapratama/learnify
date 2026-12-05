import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireValidUser } from "@/lib/auth";

const MAX_TEXT = 2000;

function cleanText(value: unknown, max = MAX_TEXT): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function GET() {
  const user = await requireValidUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const cards = await prisma.flashcard.findMany({
    where: { OR: [{ isPublic: true }, { createdById: user.id }] },
    orderBy: { createdAt: "asc" },
    select: { id: true, deck: true, front: true, back: true, hint: true },
  });
  return NextResponse.json({ cards });
}

/**
 * Dua cara membuat kartu:
 * 1. { quizId }  -> kartu privat dari soal kuis yang pernah dikerjakan pengguna
 * 2. { deck, front, back, hint? } -> kartu publik (hanya instruktur/admin)
 */
export async function POST(req: Request) {
  const user = await requireValidUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Body tidak valid" }, { status: 400 });
  }

  if (typeof body.quizId === "string") {
    const quiz = await prisma.quiz.findUnique({
      where: { id: body.quizId },
      select: {
        id: true,
        question: true,
        options: true,
        correctOption: true,
        explanation: true,
        lessonId: true,
        lesson: {
          select: {
            title: true,
            section: { select: { course: { select: { title: true } } } },
          },
        },
      },
    });
    if (!quiz) {
      return NextResponse.json({ error: "Soal tidak ditemukan" }, { status: 404 });
    }
    // Hanya soal dari kuis yang pernah dikerjakan pengguna (hindari membocorkan kunci jawaban)
    const attempted = await prisma.quizAttempt.findFirst({
      where: { userId: user.id, lessonId: quiz.lessonId },
      select: { id: true },
    });
    if (!attempted) {
      return NextResponse.json(
        { error: "Kerjakan kuis ini terlebih dahulu" },
        { status: 403 },
      );
    }

    const answer = quiz.options[quiz.correctOption] ?? "";
    const back = quiz.explanation
      ? `${answer}\n\n${quiz.explanation}`
      : answer;
    const data = {
      deck: "Dari Soal Salah Saya",
      front: quiz.question,
      back,
      hint: `${quiz.lesson.section.course.title} — ${quiz.lesson.title}`,
      isPublic: false,
      sourceQuizId: quiz.id,
      createdById: user.id,
    };
    const card = await prisma.flashcard.upsert({
      where: {
        createdById_sourceQuizId: { createdById: user.id, sourceQuizId: quiz.id },
      },
      create: data,
      update: {},
      select: { id: true, deck: true, front: true, back: true, hint: true },
    });
    return NextResponse.json(card);
  }

  if (user.role !== "instructor" && user.role !== "admin") {
    return NextResponse.json(
      { error: "Hanya instruktur atau admin yang dapat membuat kartu publik" },
      { status: 403 },
    );
  }
  const deck = cleanText(body.deck, 120);
  const front = cleanText(body.front);
  const back = cleanText(body.back);
  const hint = cleanText(body.hint, 300);
  if (!deck || !front || !back) {
    return NextResponse.json(
      { error: "deck, front, dan back wajib diisi" },
      { status: 400 },
    );
  }
  const card = await prisma.flashcard.create({
    data: {
      deck,
      front,
      back,
      hint: hint || null,
      isPublic: true,
      createdById: user.id,
    },
    select: { id: true, deck: true, front: true, back: true, hint: true },
  });
  return NextResponse.json(card);
}

export async function DELETE(req: Request) {
  const user = await requireValidUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const id = new URL(req.url).searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "id wajib diisi" }, { status: 400 });
  }
  const card = await prisma.flashcard.findUnique({
    where: { id },
    select: { createdById: true },
  });
  if (!card) {
    return NextResponse.json({ error: "Kartu tidak ditemukan" }, { status: 404 });
  }
  if (card.createdById !== user.id && user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  await prisma.flashcardReview.deleteMany({ where: { cardId: id } });
  await prisma.flashcard.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}

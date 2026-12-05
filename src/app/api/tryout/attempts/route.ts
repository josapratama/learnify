import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireValidUser } from "@/lib/auth";
import {
  scoreTryout,
  TRYOUT_COURSE_SUBTEST,
  type TryoutScoringQuestion,
} from "@/lib/tryout";

export async function GET() {
  const user = await requireValidUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const attempts = await prisma.tryoutAttempt.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 10,
  });
  return NextResponse.json(attempts);
}

export async function POST(req: Request) {
  const user = await requireValidUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const rawAnswers = body?.answers;
  if (!rawAnswers || typeof rawAnswers !== "object" || Array.isArray(rawAnswers)) {
    return NextResponse.json({ error: "answers harus berupa objek" }, { status: 400 });
  }
  const questionIds = Array.isArray(body?.questionIds)
    ? (body.questionIds as unknown[]).filter((x): x is string => typeof x === "string")
    : [];
  if (questionIds.length === 0 || questionIds.length > 300) {
    return NextResponse.json({ error: "questionIds tidak valid" }, { status: 400 });
  }

  // Cegah spam penyimpanan hasil
  const recent = await prisma.tryoutAttempt.count({
    where: { userId: user.id, createdAt: { gte: new Date(Date.now() - 60_000) } },
  });
  if (recent >= 3) {
    return NextResponse.json(
      { error: "Terlalu sering menyimpan hasil, coba lagi sebentar" },
      { status: 429 },
    );
  }

  // Skor dihitung di server dari kunci jawaban database (bukan dari klien)
  const quizzes = await prisma.quiz.findMany({
    where: {
      id: { in: questionIds },
      lesson: {
        section: { course: { slug: { in: Object.keys(TRYOUT_COURSE_SUBTEST) } } },
      },
    },
    select: {
      id: true,
      correctOption: true,
      optionScores: true,
      lesson: { select: { section: { select: { course: { select: { slug: true } } } } } },
    },
  });

  if (quizzes.length === 0) {
    return NextResponse.json({ error: "Soal tidak ditemukan" }, { status: 400 });
  }

  const questions: TryoutScoringQuestion[] = quizzes.map((q) => ({
    id: q.id,
    subtest: TRYOUT_COURSE_SUBTEST[q.lesson.section.course.slug],
    correctOption: q.correctOption,
    optionScores: q.optionScores,
  }));

  const answers: Record<string, number | null> = {};
  for (const [id, val] of Object.entries(rawAnswers as Record<string, unknown>)) {
    answers[id] = typeof val === "number" ? val : null;
  }

  const score = scoreTryout(questions, answers);
  const maxDuration = questions.length * 60 + 600;
  const rawDuration = Number(body?.durationSeconds);
  const durationSeconds = Number.isFinite(rawDuration)
    ? Math.min(maxDuration, Math.max(0, Math.round(rawDuration)))
    : 0;

  const attempt = await prisma.tryoutAttempt.create({
    data: { userId: user.id, durationSeconds, ...score },
  });

  return NextResponse.json(attempt);
}

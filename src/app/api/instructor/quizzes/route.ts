import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireValidUser } from "@/lib/auth";

// GET — ambil semua quiz untuk satu lesson
export async function GET(req: Request) {
  const user = await requireValidUser();
  if (!user || (user.role !== "instructor" && user.role !== "admin")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const lessonId = searchParams.get("lessonId");
  if (!lessonId) {
    return NextResponse.json({ error: "lessonId required" }, { status: 400 });
  }

  // Verifikasi ownership melalui chain lesson → section → course
  const lesson = await prisma.lesson.findUnique({
    where: { id: lessonId },
    include: { section: { include: { course: true } } },
  });

  if (!lesson || lesson.section.course.instructorId !== user.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const quizzes = await prisma.quiz.findMany({
    where: { lessonId },
    orderBy: { id: "asc" },
  });

  return NextResponse.json(quizzes);
}

// POST — buat quiz baru (mendukung 1 soal atau bulk import `items`)
export async function POST(req: Request) {
  const user = await requireValidUser();
  if (!user || (user.role !== "instructor" && user.role !== "admin")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const { lessonId, question, options, correctOption, optionScores, explanation, items } =
    body;

  if (!lessonId) {
    return NextResponse.json({ error: "lessonId wajib diisi" }, { status: 400 });
  }

  // Verifikasi ownership
  const lesson = await prisma.lesson.findUnique({
    where: { id: lessonId },
    include: { section: { include: { course: true } } },
  });

  if (
    !lesson ||
    (lesson.section.course.instructorId !== user.id && user.role !== "admin")
  ) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  // Bulk import mode
  if (Array.isArray(items)) {
    if (items.length === 0 || items.length > 200) {
      return NextResponse.json(
        { error: "Jumlah soal impor harus antara 1 sampai 200" },
        { status: 400 },
      );
    }
    const validData = items.map((it: any) => ({
      lessonId,
      question: String(it.question || "").trim(),
      options: Array.isArray(it.options)
        ? it.options.map((o: unknown) => String(o).trim()).filter(Boolean)
        : [],
      correctOption: Number(it.correctOption ?? 0),
      optionScores: Array.isArray(it.optionScores)
        ? it.optionScores.map((n: unknown) => Number(n) || 0)
        : [],
      explanation: it.explanation ? String(it.explanation).trim() : null,
    }));

    for (const row of validData) {
      if (
        !row.question ||
        row.options.length < 2 ||
        row.correctOption < 0 ||
        row.correctOption >= row.options.length
      ) {
        return NextResponse.json(
          { error: "Ada soal impor yang tidak valid" },
          { status: 400 },
        );
      }
    }

    const created = await prisma.quiz.createMany({ data: validData });
    return NextResponse.json({ importedCount: created.count });
  }

  if (
    !question ||
    !Array.isArray(options) ||
    options.length < 2 ||
    correctOption === undefined
  ) {
    return NextResponse.json({ error: "Data tidak lengkap" }, { status: 400 });
  }

  const quiz = await prisma.quiz.create({
    data: {
      lessonId,
      question,
      options,
      correctOption,
      optionScores: Array.isArray(optionScores) ? optionScores : [],
      explanation,
    },
  });

  return NextResponse.json(quiz);
}

// PATCH — update quiz
export async function PATCH(req: Request) {
  const user = await requireValidUser();
  if (!user || (user.role !== "instructor" && user.role !== "admin")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id, question, options, correctOption, optionScores, explanation } =
    await req.json();
  if (!id) {
    return NextResponse.json({ error: "id required" }, { status: 400 });
  }

  // Verifikasi ownership
  const quiz = await prisma.quiz.findUnique({
    where: { id },
    include: {
      lesson: { include: { section: { include: { course: true } } } },
    },
  });

  if (
    !quiz ||
    (quiz.lesson.section.course.instructorId !== user.id && user.role !== "admin")
  ) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const updated = await prisma.quiz.update({
    where: { id },
    data: {
      question,
      options,
      correctOption,
      ...(Array.isArray(optionScores)
        ? { optionScores: optionScores.map((n: unknown) => Number(n) || 0) }
        : {}),
      explanation,
    },
  });

  return NextResponse.json(updated);
}

// DELETE — hapus quiz
export async function DELETE(req: Request) {
  const user = await requireValidUser();
  if (!user || (user.role !== "instructor" && user.role !== "admin")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await req.json();
  if (!id) {
    return NextResponse.json({ error: "id required" }, { status: 400 });
  }

  // Verifikasi ownership
  const quiz = await prisma.quiz.findUnique({
    where: { id },
    include: {
      lesson: { include: { section: { include: { course: true } } } },
    },
  });

  if (
    !quiz ||
    (quiz.lesson.section.course.instructorId !== user.id && user.role !== "admin")
  ) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  await prisma.quiz.delete({ where: { id } });
  return NextResponse.json({ success: true });
}

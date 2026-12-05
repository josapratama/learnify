import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Target } from "lucide-react";
import { requireValidUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import WrongQuizReviewClient, {
  WrongQuizItem,
} from "./WrongQuizReviewClient";
import WeakLessonsPanel, {
  type WeakLessonRecommendation,
} from "./WeakLessonsPanel";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Review Soal Salah | Learnify",
  description: "Latih ulang soal kuis yang masih salah dari percobaan terakhir Anda.",
};

export default async function ReviewQuizPage() {
  const user = await requireValidUser();
  if (!user) {
    redirect("/login");
  }

  const [dbUser, attempts] = await Promise.all([
    prisma.user.findUnique({
      where: { id: user.id },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        streak: true,
        avatarUrl: true,
      },
    }),
    prisma.quizAttempt.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      include: {
        lesson: {
          include: {
            quizzes: true,
            section: {
              include: {
                course: {
                  select: { title: true, slug: true },
                },
                lessons: {
                  where: { contentType: { not: "quiz" } },
                  orderBy: { orderIndex: "asc" },
                  select: { title: true, slug: true },
                },
              },
            },
          },
        },
      },
    }),
  ]);

  const seenLessons = new Set<string>();
  const wrongItems: WrongQuizItem[] = [];
  const recommendationMap = new Map<string, WeakLessonRecommendation>();

  for (const attempt of attempts) {
    if (seenLessons.has(attempt.lessonId)) continue;
    seenLessons.add(attempt.lessonId);

    const answers = Array.isArray(attempt.answers)
      ? (attempt.answers as number[])
      : [];

    attempt.lesson.quizzes.forEach((quiz, idx) => {
      const userAns = typeof answers[idx] === "number" ? answers[idx] : -1;
      if (userAns !== quiz.correctOption) {
        const rec = recommendationMap.get(attempt.lessonId) ?? {
          courseTitle: attempt.lesson.section.course.title,
          courseSlug: attempt.lesson.section.course.slug,
          quizLessonTitle: attempt.lesson.title,
          quizLessonSlug: attempt.lesson.slug,
          wrongCount: 0,
          totalCount: attempt.lesson.quizzes.length,
          materials: attempt.lesson.section.lessons,
        };
        rec.wrongCount++;
        recommendationMap.set(attempt.lessonId, rec);

        wrongItems.push({
          id: quiz.id,
          question: quiz.question,
          options: quiz.options,
          correctOption: quiz.correctOption,
          explanation: quiz.explanation,
          lastUserAnswer: userAns,
          lessonTitle: attempt.lesson.title,
          lessonSlug: attempt.lesson.slug,
          courseTitle: attempt.lesson.section.course.title,
          courseSlug: attempt.lesson.section.course.slug,
        });
      }
    });
  }

  const recommendations = [...recommendationMap.values()]
    .sort(
      (a, b) =>
        b.wrongCount / b.totalCount - a.wrongCount / a.totalCount ||
        b.wrongCount - a.wrongCount,
    )
    .slice(0, 4);

  return (
    <div className="min-h-screen bg-gray-50/50 dark:bg-gray-950 text-gray-900 dark:text-gray-100 flex flex-col">
      <Navbar user={dbUser} />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-500 hover:text-blue-600 mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Kembali ke Dashboard</span>
            </Link>
            <h1 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white flex items-center gap-2.5">
              <Target className="w-7 h-7 text-red-500" />
              <span>Bank Soal Salah Jawab</span>
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Fokus perbaiki soal-soal yang masih keliru dari percobaan kuis terakhir Anda.
            </p>
          </div>
        </div>

        <WeakLessonsPanel recommendations={recommendations} />

        <WrongQuizReviewClient items={wrongItems} />
      </main>

      <Footer />
    </div>
  );
}

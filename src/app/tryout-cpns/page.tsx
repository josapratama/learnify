import Link from "next/link";
import { ArrowLeft, ClipboardCheck } from "lucide-react";
import { requireValidUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { shuffle, shuffleOptions } from "@/lib/shuffle";
import { TRYOUT_COURSE_SUBTEST, tryoutTotalPoints } from "@/lib/tryout";
import TryoutCpnsClient, {
  type LeaderboardRow,
  type MyRankInfo,
  type TryoutHistoryItem,
  type TryoutQuestion,
} from "./TryoutCpnsClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Tryout SKD CPNS (TWK, TIU, TKP) | Learnify",
  description:
    "Simulasi CAT gabungan TWK, TIU, dan TKP CPNS berwaktu dengan soal acak, evaluasi per subtes, dan papan peringkat.",
};

export default async function TryoutCpnsPage() {
  const user = await requireValidUser();
  const slugOrder = Object.keys(TRYOUT_COURSE_SUBTEST);

  const [dbUser, cpnsCourses, recentAttempts, myAttempts] = await Promise.all([
    user
      ? prisma.user.findUnique({
          where: { id: user.id },
          select: {
            id: true,
            email: true,
            fullName: true,
            role: true,
            streak: true,
            avatarUrl: true,
          },
        })
      : null,
    prisma.course.findMany({
      where: { slug: { in: slugOrder }, isPublished: true },
      include: {
        sections: {
          orderBy: { orderIndex: "asc" },
          include: {
            lessons: {
              orderBy: { orderIndex: "asc" },
              include: { quizzes: true },
            },
          },
        },
      },
    }),
    prisma.tryoutAttempt.findMany({
      orderBy: { createdAt: "desc" },
      take: 1000,
      include: { user: { select: { id: true, fullName: true } } },
    }),
    user
      ? prisma.tryoutAttempt.findMany({
          where: { userId: user.id },
          orderBy: { createdAt: "desc" },
          take: 8,
        })
      : [],
  ]);

  // Susun soal per subtes (urutan TWK -> TIU -> TKP), acak soal & opsi di dalam subtes
  const sorted = [...cpnsCourses].sort(
    (a, b) => slugOrder.indexOf(a.slug) - slugOrder.indexOf(b.slug),
  );
  const questions: TryoutQuestion[] = [];
  for (const course of sorted) {
    const subtest = TRYOUT_COURSE_SUBTEST[course.slug];
    const pool: TryoutQuestion[] = [];
    for (const sec of course.sections) {
      for (const lesson of sec.lessons) {
        for (const q of lesson.quizzes) {
          const shuffled = shuffleOptions(
            q.options,
            q.correctOption,
            q.optionScores,
          );
          pool.push({
            id: q.id,
            subtest,
            lessonTitle: lesson.title,
            question: q.question,
            options: shuffled.options,
            correctOption: shuffled.correctOption,
            optionScores: shuffled.optionScores,
            optionMap: shuffled.optionMap,
            explanation: q.explanation,
          });
        }
      }
    }
    questions.push(...shuffle(pool));
  }

  // Percobaan terbaik per peserta untuk papan peringkat
  const bestByUser = new Map<
    string,
    { userId: string; name: string; points: number; duration: number }
  >();
  for (const a of recentAttempts) {
    const points = tryoutTotalPoints(a);
    const prev = bestByUser.get(a.userId);
    if (
      !prev ||
      points > prev.points ||
      (points === prev.points && a.durationSeconds < prev.duration)
    ) {
      bestByUser.set(a.userId, {
        userId: a.userId,
        name: (a.user.fullName || "Peserta").split(" ")[0],
        points,
        duration: a.durationSeconds,
      });
    }
  }
  const ranked = [...bestByUser.values()].sort(
    (a, b) => b.points - a.points || a.duration - b.duration,
  );

  const leaderboard: LeaderboardRow[] = ranked.slice(0, 10).map((r, i) => ({
    rank: i + 1,
    name: r.name,
    points: r.points,
    isMe: r.userId === user?.id,
  }));

  let myRank: MyRankInfo | null = null;
  if (user) {
    const idx = ranked.findIndex((r) => r.userId === user.id);
    if (idx >= 0) {
      const lower = ranked.filter((r) => r.points < ranked[idx].points).length;
      myRank = {
        rank: idx + 1,
        totalParticipants: ranked.length,
        points: ranked[idx].points,
        percentile:
          ranked.length > 1 ? Math.round((lower / (ranked.length - 1)) * 100) : null,
      };
    }
  }

  const history: TryoutHistoryItem[] = myAttempts.map((a) => ({
    id: a.id,
    createdAt: a.createdAt.toISOString(),
    twkCorrect: a.twkCorrect,
    twkTotal: a.twkTotal,
    tiuCorrect: a.tiuCorrect,
    tiuTotal: a.tiuTotal,
    tkpPoints: a.tkpPoints,
    tkpMaxPoints: a.tkpMaxPoints,
    durationSeconds: a.durationSeconds,
    totalPoints: tryoutTotalPoints(a),
  }));

  return (
    <div className="min-h-screen bg-gray-50/50 dark:bg-gray-950 text-gray-900 dark:text-gray-100 flex flex-col">
      <Navbar user={dbUser} />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div>
          <Link
            href="/courses?category=CPNS%20%26%20ASN"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-500 hover:text-blue-600 mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Lihat Kursus CPNS & ASN</span>
          </Link>
          <h1 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white flex items-center gap-2.5">
            <ClipboardCheck className="w-7 h-7 text-red-600" />
            <span>Tryout Gabungan SKD CPNS (TWK · TIU · TKP)</span>
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Simulasi CAT berwaktu dengan soal dan opsi yang diacak setiap sesi,
            ringkasan skor per subtes, riwayat, dan papan peringkat.
          </p>
        </div>

        <TryoutCpnsClient
          questions={questions}
          isLoggedIn={Boolean(user)}
          history={history}
          leaderboard={leaderboard}
          myRank={myRank}
        />
      </main>

      <Footer />
    </div>
  );
}

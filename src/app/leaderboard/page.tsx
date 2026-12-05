import Link from "next/link";
import { Trophy, Flame, CheckCircle2, ArrowLeft } from "lucide-react";
import prisma from "@/lib/prisma";
import { calculateUserXp } from "@/app/api/leaderboard/route";

export const dynamic = "force-dynamic";
export const metadata = { title: "Leaderboard | Learnify" };

export default async function LeaderboardPage() {
  const users = await prisma.user.findMany({
    where: { role: "student" },
    select: {
      id: true,
      fullName: true,
      email: true,
      streak: true,
      _count: {
        select: {
          progress: { where: { isCompleted: true } },
          quizAttempts: true,
        },
      },
    },
    take: 100,
  });

  const ranked = users
    .map((u) => ({
      id: u.id,
      name: u.fullName || u.email.split("@")[0],
      streak: u.streak,
      completedLessons: u._count.progress,
      xp: calculateUserXp({
        completedLessons: u._count.progress,
        passedQuizzes: u._count.quizAttempts,
        streak: u.streak,
      }),
    }))
    .sort((a, b) => b.xp - a.xp)
    .slice(0, 20);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100 py-10 px-4">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali ke Beranda
          </Link>
        </div>

        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold">Leaderboard Pembelajar</h1>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Peringkat berdasarkan XP materi selesai, kuis, dan streak harian
              </p>
            </div>
          </div>

          {ranked.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-8">
              Belum ada data peringkat pembelajar.
            </p>
          ) : (
            <div className="space-y-2.5">
              {ranked.map((entry, idx) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between p-3.5 rounded-xl bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-7 h-7 rounded-lg bg-blue-600/15 text-blue-600 dark:text-blue-400 text-xs font-bold flex items-center justify-center">
                      #{idx + 1}
                    </span>
                    <div>
                      <div className="text-sm font-bold">{entry.name}</div>
                      <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-gray-400">
                        <span className="inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                          {entry.completedLessons} materi
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Flame className="w-3 h-3 text-orange-500" />
                          {entry.streak} hari streak
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="text-sm font-extrabold text-indigo-600 dark:text-indigo-400">
                    {entry.xp} XP
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

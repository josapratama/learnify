import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export interface LeaderboardEntry {
  id: string;
  name: string;
  streak: number;
  completedLessons: number;
  xp: number;
}

export function calculateUserXp(params: {
  completedLessons: number;
  passedQuizzes?: number;
  streak: number;
}): number {
  return (
    Math.max(0, params.completedLessons) * 50 +
    Math.max(0, params.passedQuizzes ?? 0) * 100 +
    Math.max(0, params.streak) * 25
  );
}

export async function GET() {
  try {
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

    const leaderboard: LeaderboardEntry[] = users
      .map((u) => {
        const completedLessons = u._count.progress;
        const xp = calculateUserXp({
          completedLessons,
          passedQuizzes: u._count.quizAttempts,
          streak: u.streak,
        });
        return {
          id: u.id,
          name: u.fullName || u.email.split("@")[0],
          streak: u.streak,
          completedLessons,
          xp,
        };
      })
      .sort((a, b) => b.xp - a.xp)
      .slice(0, 20);

    return NextResponse.json({ leaderboard });
  } catch (err) {
    console.error("Leaderboard error:", err);
    return NextResponse.json(
      { leaderboard: [], error: "Gagal memuat leaderboard" },
      { status: 500 },
    );
  }
}

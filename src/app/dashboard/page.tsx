import Link from "next/link";
import { redirect } from "next/navigation";
import {
  BookOpen,
  Award,
  ChevronRight,
  Flame,
  FileText,
  Clock,
  LayoutDashboard,
  Compass,
  ArrowRight,
  Sparkles,
  Trophy,
  Zap,
  Medal,
  Heart,
  Target,
  Layers,
  CalendarDays,
} from "lucide-react";
import { requireValidUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import LogoutButton from "@/components/LogoutButton";
import DashboardCoursesList from "./DashboardCoursesList";

export const metadata = {
  title: "Dashboard Siswa | Learnify",
  description: "Pantau kemajuan belajar, modul aktif, dan sertifikat di Learnify.",
};

export default async function DashboardPage() {
  const user = await requireValidUser();

  if (!user) {
    redirect("/login");
  }

  // Get enrolled courses with progress
  const enrollments = await prisma.enrollment.findMany({
    where: { userId: user.id },
    include: {
      course: {
        include: {
          instructor: { select: { fullName: true } },
          sections: {
            include: {
              lessons: {
                include: {
                  progress: {
                    where: { userId: user.id },
                  },
                },
              },
            },
          },
        },
      },
    },
    orderBy: { enrolledAt: "desc" },
  });

  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: {
      id: true,
      fullName: true,
      email: true,
      avatarUrl: true,
      role: true,
      streak: true,
    },
  });

  // Calculate student XP & Leaderboard
  const topStudents = await prisma.user.findMany({
    select: {
      id: true,
      fullName: true,
      avatarUrl: true,
      streak: true,
      progress: {
        where: { isCompleted: true },
        select: { id: true },
      },
    },
    take: 15,
  });

  const leaderboard = topStudents
    .map((s) => {
      const completed = s.progress.length;
      const xp = completed * 50 + (s.streak || 0) * 25;
      return {
        id: s.id,
        name: s.fullName || "Siswa",
        avatarUrl: s.avatarUrl,
        streak: s.streak || 0,
        completedLessons: completed,
        xp,
      };
    })
    .sort((a, b) => b.xp - a.xp)
    .slice(0, 5);

  const myCompletedLessons = await prisma.progress.count({
    where: { userId: user.id, isCompleted: true },
  });
  const myXp = myCompletedLessons * 50 + (dbUser?.streak || 0) * 25;

  // Level Progression Calculation
  let levelTitle = "Novice (Pemula)";
  let levelNumber = 1;
  let levelIcon = "🥉";
  let nextLevelXp = 250;
  let prevLevelXp = 0;

  if (myXp >= 1500) {
    levelTitle = "Master (Tech Maestro)";
    levelNumber = 4;
    levelIcon = "👑";
    nextLevelXp = 3000;
    prevLevelXp = 1500;
  } else if (myXp >= 750) {
    levelTitle = "Pro (Pengembang Handal)";
    levelNumber = 3;
    levelIcon = "🥇";
    nextLevelXp = 1500;
    prevLevelXp = 750;
  } else if (myXp >= 250) {
    levelTitle = "Explorer (Penjelajah)";
    levelNumber = 2;
    levelIcon = "🥈";
    nextLevelXp = 750;
    prevLevelXp = 250;
  }

  const levelProgressPct = Math.min(
    100,
    Math.max(5, Math.round(((myXp - prevLevelXp) / (nextLevelXp - prevLevelXp)) * 100)),
  );

  const totalEnrolled = enrollments.length;
  const completedCount = enrollments.filter((en) => {
    const lessons = en.course.sections.flatMap((s) => s.lessons);
    const completedLessons = lessons.filter(
      (l) => l.progress.length > 0 && l.progress[0].isCompleted,
    );
    return lessons.length > 0 && completedLessons.length === lessons.length;
  }).length;

  // Hitung aktivitas belajar 7 hari terakhir (Progress + QuizAttempt)
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setHours(0, 0, 0, 0);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);

  const [recentProgress, recentQuizAttempts] = await Promise.all([
    prisma.progress.findMany({
      where: {
        userId: user.id,
        isCompleted: true,
        completedAt: { gte: sevenDaysAgo },
      },
      select: { completedAt: true },
    }),
    prisma.quizAttempt.findMany({
      where: {
        userId: user.id,
        createdAt: { gte: sevenDaysAgo },
      },
      select: { createdAt: true },
    }),
  ]);

  const activityByDay = new Map<string, number>();
  for (const p of recentProgress) {
    if (!p.completedAt) continue;
    const key = p.completedAt.toISOString().slice(0, 10);
    activityByDay.set(key, (activityByDay.get(key) || 0) + 1);
  }
  for (const q of recentQuizAttempts) {
    const key = q.createdAt.toISOString().slice(0, 10);
    activityByDay.set(key, (activityByDay.get(key) || 0) + 1);
  }

  const dayNames = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(sevenDaysAgo);
    d.setDate(sevenDaysAgo.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    return {
      key,
      label: dayNames[d.getDay()],
      count: activityByDay.get(key) || 0,
      isToday: i === 6,
    };
  });

  const DAILY_GOAL = 2;
  const todayCount = last7Days[6]?.count || 0;
  const dailyGoalPct = Math.min(100, Math.round((todayCount / DAILY_GOAL) * 100));

  // Kartu flashcard yang jadwal ulangnya sudah jatuh tempo
  const dueFlashcards = await prisma.flashcardReview.count({
    where: { userId: user.id, dueAt: { lte: new Date() } },
  });

  return (
    <div className="min-h-screen bg-gray-50/60 dark:bg-gray-950 flex flex-col transition-colors duration-200">
      {/* Global Navbar */}
      <Navbar user={dbUser} />

      <div className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {/* User Welcome Banner */}
        <div className="bg-linear-to-r from-blue-600 via-indigo-600 to-violet-700 rounded-3xl p-6 sm:p-10 text-white shadow-xl shadow-blue-500/10 mb-8 sm:mb-10 relative overflow-hidden">
          <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:20px_20px]" />
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-xs font-bold mb-3 border border-white/20">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>Area Belajar Siswa</span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-black tracking-tight mb-2">
                Halo, {dbUser?.fullName?.split(" ")[0] || "Siswa"}! 👋
              </h1>
              <p className="text-blue-100 text-sm sm:text-base max-w-xl font-medium">
                Lanjutkan perjalanan belajarmu hari ini. Kumpulkan XP dan pertahankan streak belajarmu!
              </p>
            </div>

            {/* Quick Stats Pill */}
            <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
              <div className="bg-white/15 backdrop-blur-md rounded-2xl px-5 py-3 border border-white/20 text-center">
                <div className="text-xl sm:text-2xl font-black">{totalEnrolled}</div>
                <div className="text-[11px] font-bold text-blue-100 uppercase tracking-wider">
                  Kursus Aktif
                </div>
              </div>
              <div className="bg-white/15 backdrop-blur-md rounded-2xl px-5 py-3 border border-white/20 text-center">
                <div className="text-xl sm:text-2xl font-black">{completedCount}</div>
                <div className="text-[11px] font-bold text-blue-100 uppercase tracking-wider">
                  Telah Selesai
                </div>
              </div>
              <div className="bg-amber-500/80 backdrop-blur-md rounded-2xl px-5 py-3 border border-white/20 text-center">
                <div className="flex items-center justify-center gap-1.5 text-xl sm:text-2xl font-black">
                  <Zap className="w-5 h-5 fill-current text-yellow-200" />
                  <span>{myXp}</span>
                </div>
                <div className="text-[11px] font-bold text-amber-100 uppercase tracking-wider">
                  Total XP
                </div>
              </div>
              {(dbUser?.streak ?? 0) > 0 && (
                <div className="bg-orange-500/80 backdrop-blur-md rounded-2xl px-5 py-3 border border-white/20 text-center">
                  <div className="flex items-center justify-center gap-1.5 text-xl sm:text-2xl font-black">
                    <Flame className="w-5 h-5 fill-current" />
                    <span>{dbUser?.streak}</span>
                  </div>
                  <div className="text-[11px] font-bold text-orange-100 uppercase tracking-wider">
                    Hari Streak
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Level Rank & XP Tier Progression Bar */}
          <div className="relative z-10 mt-8 pt-6 border-t border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="text-2xl sm:text-3xl p-2 rounded-2xl bg-white/15 backdrop-blur-md border border-white/20">
                {levelIcon}
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-black uppercase tracking-wider text-amber-300">
                    Level {levelNumber} Tier
                  </span>
                  <span className="text-white/60 text-xs">•</span>
                  <span className="text-sm font-black text-white">{levelTitle}</span>
                </div>
                <p className="text-xs text-blue-100 mt-0.5">
                  {myXp} XP terkumpul ({nextLevelXp - myXp} XP lagi menuju Level {levelNumber + 1})
                </p>
              </div>
            </div>

            <div className="w-full sm:w-64">
              <div className="flex justify-between items-center text-[10px] font-bold text-blue-200 mb-1.5">
                <span>Progress Level {levelNumber}</span>
                <span>{levelProgressPct}%</span>
              </div>
              <div className="w-full bg-black/25 backdrop-blur-md h-2.5 rounded-full overflow-hidden border border-white/15">
                <div
                  className="bg-linear-to-r from-amber-400 to-yellow-300 h-full rounded-full transition-all duration-700 shadow-sm"
                  style={{ width: `${levelProgressPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Horizontal Navigation Tabs */}
        <div className="md:hidden flex items-center gap-2 overflow-x-auto no-scrollbar pb-3 mb-6">
          <Link
            href="/dashboard"
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold shrink-0 shadow-sm"
          >
            <BookOpen className="w-4 h-4" />
            <span>Kursus Saya</span>
          </Link>
          <Link
            href="/notes"
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 text-xs font-bold shrink-0 border border-gray-200 dark:border-gray-800"
          >
            <FileText className="w-4 h-4 text-emerald-500" />
            <span>Catatan</span>
          </Link>
          <Link
            href="/review-quiz"
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 text-xs font-bold shrink-0 border border-gray-200 dark:border-gray-800"
          >
            <Target className="w-4 h-4 text-red-500" />
            <span>Review Salah</span>
          </Link>
          <Link
            href="/flashcards"
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 text-xs font-bold shrink-0 border border-gray-200 dark:border-gray-800"
          >
            <Layers className="w-4 h-4 text-blue-500" />
            <span>Flashcard</span>
          </Link>
          <Link
            href="/profile"
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 text-xs font-bold shrink-0 border border-gray-200 dark:border-gray-800"
          >
            <Award className="w-4 h-4 text-amber-500" />
            <span>Sertifikat</span>
          </Link>
          <Link
            href="/referral"
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 text-xs font-bold shrink-0 border border-gray-200 dark:border-gray-800"
          >
            <Clock className="w-4 h-4 text-purple-500" />
            <span>Referral</span>
          </Link>
          {(dbUser?.role === "instructor" || dbUser?.role === "admin") && (
            <Link
              href="/instructor"
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 text-xs font-bold shrink-0 border border-gray-200 dark:border-gray-800"
            >
              <LayoutDashboard className="w-4 h-4 text-indigo-500" />
              <span>Instruktur</span>
            </Link>
          )}
        </div>

        {/* Dashboard Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Desktop Left Sidebar */}
          <aside className="hidden md:block md:col-span-1 space-y-4">
            <div className="bg-white dark:bg-gray-900 rounded-3xl p-4 border border-gray-100 dark:border-gray-800/80 shadow-sm sticky top-24 space-y-4">
              <nav className="space-y-1">
                <Link
                  href="/dashboard"
                  className="flex items-center gap-3 px-4 py-3 bg-blue-600 text-white rounded-2xl font-bold transition shadow-md shadow-blue-500/20 text-sm"
                >
                  <BookOpen className="w-4 h-4 shrink-0" />
                  <span>Kursus Saya</span>
                </Link>
                <Link
                  href="/notes"
                  className="flex items-center gap-3 px-4 py-3 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800/60 rounded-2xl font-bold transition text-sm"
                >
                  <FileText className="w-4 h-4 shrink-0 text-emerald-500" />
                  <span>Catatan Saya</span>
                </Link>
                <Link
                  href="/review-quiz"
                  className="flex items-center gap-3 px-4 py-3 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800/60 rounded-2xl font-bold transition text-sm"
                >
                  <Target className="w-4 h-4 shrink-0 text-red-500" />
                  <span>Bank Soal Salah</span>
                </Link>
                <Link
                  href="/flashcards"
                  className="flex items-center gap-3 px-4 py-3 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800/60 rounded-2xl font-bold transition text-sm"
                >
                  <Layers className="w-4 h-4 shrink-0 text-blue-500" />
                  <span>Flashcard Hafalan</span>
                </Link>
                <Link
                  href="/wishlist"
                  className="flex items-center gap-3 px-4 py-3 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800/60 rounded-2xl font-bold transition text-sm"
                >
                  <Heart className="w-4 h-4 shrink-0 text-rose-500" />
                  <span>Wishlist Kursus</span>
                </Link>
                <Link
                  href="/profile"
                  className="flex items-center gap-3 px-4 py-3 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800/60 rounded-2xl font-bold transition text-sm"
                >
                  <Award className="w-4 h-4 shrink-0 text-amber-500" />
                  <span>Sertifikat & Profil</span>
                </Link>
                <Link
                  href="/referral"
                  className="flex items-center gap-3 px-4 py-3 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800/60 rounded-2xl font-bold transition text-sm"
                >
                  <Clock className="w-4 h-4 shrink-0 text-purple-500" />
                  <span>Program Referral</span>
                </Link>
                {(dbUser?.role === "instructor" || dbUser?.role === "admin") && (
                  <Link
                    href="/instructor"
                    className="flex items-center gap-3 px-4 py-3 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800/60 rounded-2xl font-bold transition text-sm"
                  >
                    <LayoutDashboard className="w-4 h-4 shrink-0 text-indigo-500" />
                    <span>Mode Instruktur</span>
                  </Link>
                )}
              </nav>

              {/* Leaderboard Sidebar Widget */}
              <div className="pt-4 border-t border-gray-100 dark:border-gray-800">
                <div className="flex items-center justify-between mb-3 px-2">
                  <div className="flex items-center gap-1.5">
                    <Trophy className="w-4 h-4 text-amber-500" />
                    <span className="font-bold text-xs text-gray-900 dark:text-white">
                      Peringkat Siswa
                    </span>
                  </div>
                  <span className="text-[10px] font-black text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded-full border border-amber-200 dark:border-amber-800">
                    Top XP
                  </span>
                </div>

                <div className="space-y-1.5">
                  {leaderboard.length > 0 ? (
                    leaderboard.map((student, idx) => (
                      <div
                        key={student.id}
                        className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs transition ${
                          student.id === user.id
                            ? "bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 font-bold"
                            : "hover:bg-gray-50 dark:hover:bg-gray-800/50"
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-4 text-center font-bold text-xs shrink-0">
                            {idx === 0
                              ? "🥇"
                              : idx === 1
                                ? "🥈"
                                : idx === 2
                                  ? "🥉"
                                  : `${idx + 1}`}
                          </span>
                          <span className="truncate text-gray-900 dark:text-white">
                            {student.name.split(" ")[0]}{" "}
                            {student.id === user.id && (
                              <span className="text-[10px] text-blue-600 font-normal">
                                (Kamu)
                              </span>
                            )}
                          </span>
                        </div>
                        <span className="font-mono text-[11px] font-bold text-amber-600 dark:text-amber-400 shrink-0">
                          {student.xp} XP
                        </span>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-gray-400 italic px-2">
                      Belum ada skor XP.
                    </p>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-gray-100 dark:border-gray-800">
                <LogoutButton />
              </div>
            </div>
          </aside>

          {/* Main Courses Content */}
          <main className="md:col-span-3">
            {/* Target Belajar Harian & Kalender Aktivitas 7 Hari */}
            <div className="mb-8 bg-white dark:bg-gray-900 rounded-3xl p-5 sm:p-6 border border-gray-100 dark:border-gray-800 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-2 flex-1">
                <div className="flex items-center gap-2">
                  <CalendarDays className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span className="text-xs font-black uppercase tracking-wider text-gray-500 dark:text-gray-400">
                    Target Belajar Harian
                  </span>
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-xl font-black text-gray-900 dark:text-white">
                    {todayCount}/{DAILY_GOAL} aktivitas
                  </span>
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {todayCount >= DAILY_GOAL
                      ? "Target hari ini tercapai!"
                      : "(selesaikan materi atau kuis hari ini)"}
                  </span>
                </div>
                <div className="w-full max-w-sm bg-gray-100 dark:bg-gray-800 h-2.5 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      todayCount >= DAILY_GOAL ? "bg-emerald-500" : "bg-blue-600"
                    }`}
                    style={{ width: `${dailyGoalPct}%` }}
                  />
                </div>
                {dueFlashcards > 0 && (
                  <Link
                    href="/flashcards"
                    className="inline-flex items-center gap-1.5 mt-1 text-xs font-bold text-amber-600 dark:text-amber-400 hover:underline"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    {dueFlashcards} kartu flashcard jatuh tempo — ulangi sekarang
                  </Link>
                )}
              </div>

              <div className="flex items-center gap-2 sm:gap-2.5">
                {last7Days.map((day) => (
                  <div
                    key={day.key}
                    title={`${day.key}: ${day.count} aktivitas`}
                    className="flex flex-col items-center gap-1.5"
                  >
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-black border transition ${
                        day.count >= DAILY_GOAL
                          ? "bg-emerald-500 text-white border-emerald-500 shadow-xs"
                          : day.count > 0
                            ? "bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-800"
                            : "bg-gray-50 dark:bg-gray-800 text-gray-400 dark:text-gray-500 border-gray-200 dark:border-gray-700"
                      } ${day.isToday ? "ring-2 ring-blue-500 ring-offset-1 dark:ring-offset-gray-900" : ""}`}
                    >
                      {day.count}
                    </div>
                    <span
                      className={`text-[10px] font-bold ${
                        day.isToday
                          ? "text-blue-600 dark:text-blue-400"
                          : "text-gray-400 dark:text-gray-500"
                      }`}
                    >
                      {day.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white tracking-tight">
                  Kursus Sedang Dipelajari
                </h2>
                <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                  Lanjutkan dari materi terakhir yang kamu selesaikan.
                </p>
              </div>
              <Link
                href="/courses"
                className="hidden sm:inline-flex items-center gap-1.5 text-xs font-black text-blue-600 dark:text-blue-400 hover:underline"
              >
                <span>Cari Kursus Baru</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <DashboardCoursesList enrollments={enrollments as any} />

            {/* Gamification Rules Banner */}
            <div className="mt-8 bg-linear-to-r from-amber-500/10 via-orange-500/10 to-blue-500/10 border border-amber-200/60 dark:border-amber-800/40 rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-amber-500 text-white flex items-center justify-center shadow-lg shadow-amber-500/20 shrink-0">
                  <Medal className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-bold text-sm sm:text-base text-gray-900 dark:text-white">
                    Cara Mendapatkan XP & Menaikkan Peringkat
                  </h4>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    Selesaikan materi kursus (+50 XP) dan jaga streak belajar harianmu (+25 XP/hari).
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <div className="text-center px-4 py-2 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800">
                  <span className="block text-xs font-mono font-bold text-amber-600 dark:text-amber-400">
                    +50 XP
                  </span>
                  <span className="text-[10px] text-gray-400">Tiap Materi</span>
                </div>
                <div className="text-center px-4 py-2 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800">
                  <span className="block text-xs font-mono font-bold text-orange-600 dark:text-orange-400">
                    +25 XP
                  </span>
                  <span className="text-[10px] text-gray-400">Streak Harian</span>
                </div>
              </div>
            </div>
          </main>
        </div>
      </div>

      <Footer />
    </div>
  );
}

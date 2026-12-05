import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { sendStreakReminderEmail } from "@/lib/email";

// Endpoint ini dipanggil via cron job (misal: crontab di server / Vercel Cron)
// GET /api/email/streak-reminder?secret=YOUR_CRON_SECRET
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const secret = searchParams.get("secret");

  if (
    secret !== process.env.CRON_SECRET &&
    process.env.NODE_ENV === "production"
  ) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);

  const yesterday = new Date(startOfToday);
  yesterday.setDate(yesterday.getDate() - 1);

  // 1. User yang terakhir belajar kemarin & punya streak > 0 (berisiko putus hari ini)
  const streakUsers = await prisma.user.findMany({
    where: {
      streak: { gt: 0 },
      lastLearnDate: {
        gte: yesterday,
        lt: startOfToday,
      },
    },
    select: { id: true, email: true, fullName: true, streak: true },
    take: 100,
  });

  // 2. User yang punya kartu flashcard jatuh tempo hari ini
  const dueGrouped = await prisma.flashcardReview.groupBy({
    by: ["userId"],
    where: { dueAt: { lte: now } },
    _count: { id: true },
    orderBy: { userId: "asc" },
    take: 100,
  });
  const dueMap = new Map(dueGrouped.map((g) => [g.userId, g._count.id]));

  let emailsSent = 0;
  let notificationsCreated = 0;

  for (const user of streakUsers) {
    const dueCount = dueMap.get(user.id) ?? 0;
    const extraDue =
      dueCount > 0 ? ` Ada ${dueCount} kartu flashcard jatuh tempo.` : "";

    await prisma.notification.create({
      data: {
        userId: user.id,
        title: "Jaga Streak Belajarmu!",
        message: `Streak ${user.streak} harimu akan berakhir malam ini. Selesaikan 1 materi atau kuis hari ini.${extraDue}`,
        type: "warning",
        link: dueCount > 0 ? "/flashcards" : "/dashboard",
      },
    });
    notificationsCreated++;

    if (user.email) {
      const result = await sendStreakReminderEmail(
        user.email,
        user.fullName || "Pengguna",
        user.streak,
      );
      if (result) emailsSent++;
    }
  }

  // Notifikasi flashcard jatuh tempo bagi user yang tidak masuk batch streak
  const streakIds = new Set(streakUsers.map((u) => u.id));
  for (const g of dueGrouped) {
    if (streakIds.has(g.userId)) continue;
    await prisma.notification.create({
      data: {
        userId: g.userId,
        title: "Jadwal Ulang Flashcard",
        message: `Ada ${g._count.id} kartu flashcard yang jatuh tempo hari ini untuk diulang.`,
        type: "info",
        link: "/flashcards",
      },
    });
    notificationsCreated++;
  }

  return NextResponse.json({
    message: `Reminder selesai: ${notificationsCreated} notifikasi in-app, ${emailsSent}/${streakUsers.length} email terkirim`,
  });
}

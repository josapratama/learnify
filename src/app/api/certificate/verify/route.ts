import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const enrollmentId = searchParams.get("enrollmentId");
    if (!enrollmentId) {
      return NextResponse.json(
        { valid: false, message: "enrollmentId wajib diisi" },
        { status: 400 },
      );
    }

    const enrollment = await prisma.enrollment.findUnique({
      where: { id: enrollmentId },
      include: {
        user: { select: { id: true, fullName: true, email: true } },
        course: {
          select: {
            id: true,
            title: true,
            sections: {
              select: {
                lessons: { select: { id: true } },
              },
            },
          },
        },
      },
    });

    if (!enrollment || enrollment.status !== "paid") {
      return NextResponse.json(
        { valid: false, message: "Sertifikat tidak ditemukan atau belum lunas" },
        { status: 404 },
      );
    }

    const lessonIds = enrollment.course.sections.flatMap((s) =>
      s.lessons.map((l) => l.id),
    );
    const completedCount =
      lessonIds.length > 0
        ? await prisma.progress.count({
            where: {
              userId: enrollment.userId,
              lessonId: { in: lessonIds },
              isCompleted: true,
            },
          })
        : 0;

    const completionRate =
      lessonIds.length > 0
        ? Math.round((completedCount / lessonIds.length) * 100)
        : 100;

    return NextResponse.json({
      valid: completionRate >= 100,
      enrollmentId: enrollment.id,
      studentName: enrollment.user.fullName || enrollment.user.email,
      courseTitle: enrollment.course.title,
      completionRate,
      issuedAt: enrollment.enrolledAt,
    });
  } catch (err) {
    console.error("Certificate verify error:", err);
    return NextResponse.json(
      { valid: false, message: "Gagal memverifikasi sertifikat" },
      { status: 500 },
    );
  }
}

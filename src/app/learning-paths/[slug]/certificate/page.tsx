import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { ArrowLeft, Award, ShieldCheck } from "lucide-react";
import prisma from "@/lib/prisma";
import { requireValidUser } from "@/lib/auth";
import PrintCertificateButton from "@/components/PrintCertificateButton";
import CopyCertificateLinkButton from "@/components/CopyCertificateLinkButton";

export const dynamic = "force-dynamic";

export default async function LearningPathCertificatePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ u?: string }>;
}) {
  const { slug } = await params;
  const { u } = await searchParams;
  const viewer = await requireValidUser();

  // ?u=<userId> dipakai untuk tautan verifikasi publik; tanpa itu = sertifikat milik pengguna yang login
  const targetUserId = u || viewer?.id;

  const path = await prisma.learningPath.findUnique({
    where: { slug },
    include: {
      courses: {
        orderBy: { orderIndex: "asc" },
        include: {
          course: {
            select: {
              id: true,
              title: true,
              sections: { select: { lessons: { select: { id: true } } } },
            },
          },
        },
      },
    },
  });
  if (!path) notFound();

  const student = targetUserId
    ? await prisma.user.findUnique({
        where: { id: targetUserId },
        select: { id: true, fullName: true, email: true },
      })
    : null;

  let completed = false;
  let completedAt: Date | null = null;
  const allLessonIds = path.courses.flatMap((pc) =>
    pc.course.sections.flatMap((s) => s.lessons.map((l) => l.id)),
  );

  if (student && allLessonIds.length > 0) {
    const progress = await prisma.progress.findMany({
      where: {
        userId: student.id,
        lessonId: { in: allLessonIds },
        isCompleted: true,
      },
      select: { lessonId: true, completedAt: true },
    });
    const done = new Set(progress.map((p) => p.lessonId));
    completed = allLessonIds.every((id) => done.has(id));
    if (completed) {
      completedAt = progress.reduce<Date | null>((latest, p) => {
        if (!p.completedAt) return latest;
        return !latest || p.completedAt > latest ? p.completedAt : latest;
      }, null);
    }
  }

  if (!student || !completed) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 py-16 px-6 flex flex-col items-center justify-center text-center">
        <div className="max-w-md w-full bg-white dark:bg-gray-900 p-8 rounded-2xl shadow-xl border border-gray-100 dark:border-gray-800">
          <div className="w-16 h-16 bg-red-100 dark:bg-red-950/50 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <Award className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            Sertifikat Belum Tersedia
          </h1>
          <p className="text-gray-600 dark:text-gray-400 text-sm mb-6">
            {student
              ? "Seluruh kursus pada jalur belajar ini harus diselesaikan 100% terlebih dahulu."
              : "Masuk terlebih dahulu atau gunakan tautan verifikasi yang valid."}
          </p>
          <Link
            href={`/learning-paths/${slug}`}
            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-medium px-5 py-2.5 rounded-xl transition"
          >
            <ArrowLeft className="w-4 h-4" /> Kembali ke Jalur Belajar
          </Link>
        </div>
      </div>
    );
  }

  const origin = process.env.NEXT_PUBLIC_APP_URL || "https://learnify.josapratama.com";
  const verifyUrl = `${origin}/learning-paths/${slug}/certificate?u=${student.id}`;
  const qr = await QRCode.toDataURL(verifyUrl, { margin: 1, width: 160 });
  const certNumber = `LP-${path.id.slice(0, 8).toUpperCase()}-${student.id.slice(0, 8).toUpperCase()}`;
  const dateStr = (completedAt ?? new Date()).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-950 py-10 px-4 print:bg-white print:p-0">
      <div className="max-w-4xl mx-auto mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href={`/learning-paths/${slug}`}
          className="inline-flex items-center gap-2 text-sm font-bold text-gray-600 dark:text-gray-300 hover:text-blue-600"
        >
          <ArrowLeft className="w-4 h-4" /> Kembali
        </Link>
        <div className="flex items-center gap-3">
          <CopyCertificateLinkButton certificateUrl={verifyUrl} />
          <PrintCertificateButton />
        </div>
      </div>

      <div className="max-w-4xl mx-auto bg-white text-gray-900 border-8 border-double border-amber-500 p-10 sm:p-14 text-center shadow-xl print:shadow-none">
        <Award className="w-14 h-14 text-amber-500 mx-auto mb-4" />
        <p className="text-xs font-black uppercase tracking-[0.3em] text-gray-500">
          Sertifikat Penyelesaian Jalur Belajar
        </p>
        <p className="mt-8 text-sm text-gray-500">Diberikan kepada</p>
        <h1 className="mt-2 text-3xl sm:text-4xl font-black text-gray-900">
          {student.fullName || student.email}
        </h1>
        <p className="mt-6 text-sm text-gray-500">
          yang telah menuntaskan seluruh kursus pada jalur
        </p>
        <h2 className="mt-2 text-xl sm:text-2xl font-extrabold text-blue-700">
          {path.title}
        </h2>

        <ul className="mt-6 text-sm text-gray-700 space-y-1">
          {path.courses.map((pc) => (
            <li key={pc.id}>✓ {pc.course.title}</li>
          ))}
        </ul>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="text-left text-xs text-gray-500 space-y-1">
            <p>Tanggal selesai: {dateStr}</p>
            <p>Nomor: {certNumber}</p>
            <p className="inline-flex items-center gap-1 text-emerald-600 font-bold">
              <ShieldCheck className="w-3.5 h-3.5" /> Dapat diverifikasi lewat kode QR
            </p>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr} alt="Kode QR verifikasi sertifikat" className="w-28 h-28" />
        </div>
      </div>
    </div>
  );
}

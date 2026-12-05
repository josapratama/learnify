import Link from "next/link";
import { ArrowLeft, ClipboardCheck } from "lucide-react";
import { requireValidUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import TryoutCpnsClient, { TryoutQuestion } from "./TryoutCpnsClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Tryout SKD CPNS (TWK, TIU, TKP) | Learnify",
  description:
    "Simulasi CAT gabungan TWK, TIU, dan TKP CPNS berwaktu dengan evaluasi per subtes dan referensi Passing Grade resmi.",
};

export default async function TryoutCpnsPage() {
  const user = await requireValidUser();

  const [dbUser, cpnsCourses] = await Promise.all([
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
      where: {
        slug: {
          in: ["cpns-twk-lengkap", "cpns-tiu-lengkap", "cpns-tkp-skb-lengkap"],
        },
        isPublished: true,
      },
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
  ]);

  const slugOrder = [
    "cpns-twk-lengkap",
    "cpns-tiu-lengkap",
    "cpns-tkp-skb-lengkap",
  ];
  const sortedCourses = [...cpnsCourses].sort(
    (a, b) => slugOrder.indexOf(a.slug) - slugOrder.indexOf(b.slug),
  );

  const questions: TryoutQuestion[] = [];
  for (const course of sortedCourses) {
    const subtest: "TWK" | "TIU" | "TKP" =
      course.slug === "cpns-twk-lengkap"
        ? "TWK"
        : course.slug === "cpns-tiu-lengkap"
          ? "TIU"
          : "TKP";

    for (const sec of course.sections) {
      for (const lesson of sec.lessons) {
        for (const q of lesson.quizzes) {
          questions.push({
            id: q.id,
            subtest,
            lessonTitle: lesson.title,
            question: q.question,
            options: q.options,
            correctOption: q.correctOption,
            explanation: q.explanation,
          });
        }
      }
    }
  }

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
            Simulasi CAT berwaktu menggabungkan seluruh soal TWK, TIU, dan TKP dengan ringkasan skor per subtes.
          </p>
        </div>

        <TryoutCpnsClient questions={questions} />
      </main>

      <Footer />
    </div>
  );
}

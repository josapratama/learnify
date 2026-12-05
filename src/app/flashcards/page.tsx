import Link from "next/link";
import { ArrowLeft, Layers } from "lucide-react";
import { requireValidUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import FlashcardClient from "./FlashcardClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Flashcard Hafalan Cepat | Learnify",
  description:
    "Latih hafalan pasal UUD 1945, Pancasila, rumus TIU CPNS, Linux, SQL, dan Git dengan metode Spaced Repetition.",
};

export default async function FlashcardsPage() {
  const user = await requireValidUser();
  const dbUser = user
    ? await prisma.user.findUnique({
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
    : null;

  return (
    <div className="min-h-screen bg-gray-50/50 dark:bg-gray-950 text-gray-900 dark:text-gray-100 flex flex-col">
      <Navbar user={dbUser} />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-500 hover:text-blue-600 mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Dashboard</span>
          </Link>
          <h1 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white flex items-center gap-2.5">
            <Layers className="w-7 h-7 text-blue-600" />
            <span>Flashcard & Spaced Repetition</span>
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Hafalan cepat pasal UUD 1945, rumus TIU CPNS, serta perintah Linux, SQL, dan Git. Kartu yang ditandai &ldquo;Ulangi Lagi&rdquo; otomatis masuk antrian ulang.
          </p>
        </div>

        <FlashcardClient />
      </main>

      <Footer />
    </div>
  );
}

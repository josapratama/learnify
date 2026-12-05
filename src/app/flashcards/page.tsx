import Link from "next/link";
import { ArrowLeft, Layers } from "lucide-react";
import { requireValidUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import FlashcardClient, { type FlashcardCard } from "./FlashcardClient";
import { BUILTIN_FLASHCARDS } from "@/lib/flashcard-decks";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Flashcard Hafalan Cepat | Learnify",
  description:
    "Latih hafalan pasal UUD 1945, Pancasila, rumus TIU CPNS, Linux, SQL, dan Git dengan jadwal Spaced Repetition.",
};

export default async function FlashcardsPage() {
  const user = await requireValidUser();

  const [dbUser, dbCards] = await Promise.all([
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
    prisma.flashcard.findMany({
      where: user
        ? { OR: [{ isPublic: true }, { createdById: user.id }] }
        : { isPublic: true },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  const cards: FlashcardCard[] = [
    ...BUILTIN_FLASHCARDS.map((c) => ({
      id: c.id,
      deck: c.deck,
      front: c.front,
      back: c.back,
      hint: c.hint,
      canDelete: false,
    })),
    ...dbCards.map((c) => ({
      id: c.id,
      deck: c.deck,
      front: c.front,
      back: c.back,
      hint: c.hint ?? undefined,
      canDelete: Boolean(user) && (c.createdById === user?.id || user?.role === "admin"),
    })),
  ];

  const canCreatePublic =
    user?.role === "instructor" || user?.role === "admin";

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
            Kartu yang kamu tandai &ldquo;Sudah Paham&rdquo; akan muncul lagi
            setelah 1, 3, 7, 14, lalu 30 hari. &ldquo;Ulangi Lagi&rdquo;
            mengembalikan kartu ke awal. Kartu juga bisa dibuat dari soal kuis
            yang salah di Bank Soal Salah.
          </p>
        </div>

        <FlashcardClient
          cards={cards}
          isLoggedIn={Boolean(user)}
          canCreatePublic={canCreatePublic}
        />
      </main>

      <Footer />
    </div>
  );
}

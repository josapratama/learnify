-- Menambahkan fitur Tryout SKD, Flashcard SRS, bobot TKP, dan log eksekusi kode.
-- Kolom flashcardMastered sudah pernah ditambahkan manual di database produksi, sehingga memakai IF NOT EXISTS.

-- AlterTable
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "flashcardMastered" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "Quiz" ADD COLUMN IF NOT EXISTS "optionScores" INTEGER[] DEFAULT ARRAY[]::INTEGER[];

-- CreateTable
CREATE TABLE "TryoutAttempt" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "twkCorrect" INTEGER NOT NULL DEFAULT 0,
    "twkTotal" INTEGER NOT NULL DEFAULT 0,
    "tiuCorrect" INTEGER NOT NULL DEFAULT 0,
    "tiuTotal" INTEGER NOT NULL DEFAULT 0,
    "tkpPoints" INTEGER NOT NULL DEFAULT 0,
    "tkpMaxPoints" INTEGER NOT NULL DEFAULT 0,
    "tkpTotal" INTEGER NOT NULL DEFAULT 0,
    "totalCorrect" INTEGER NOT NULL DEFAULT 0,
    "totalQuestions" INTEGER NOT NULL DEFAULT 0,
    "durationSeconds" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TryoutAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Flashcard" (
    "id" TEXT NOT NULL,
    "deck" TEXT NOT NULL,
    "front" TEXT NOT NULL,
    "back" TEXT NOT NULL,
    "hint" TEXT,
    "isPublic" BOOLEAN NOT NULL DEFAULT false,
    "sourceQuizId" TEXT,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Flashcard_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FlashcardReview" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "cardId" TEXT NOT NULL,
    "box" INTEGER NOT NULL DEFAULT 1,
    "dueAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastReviewedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FlashcardReview_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CodeRun" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CodeRun_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TryoutAttempt_userId_createdAt_idx" ON "TryoutAttempt"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "Flashcard_isPublic_idx" ON "Flashcard"("isPublic");

-- CreateIndex
CREATE UNIQUE INDEX "Flashcard_createdById_sourceQuizId_key" ON "Flashcard"("createdById", "sourceQuizId");

-- CreateIndex
CREATE INDEX "FlashcardReview_userId_dueAt_idx" ON "FlashcardReview"("userId", "dueAt");

-- CreateIndex
CREATE UNIQUE INDEX "FlashcardReview_userId_cardId_key" ON "FlashcardReview"("userId", "cardId");

-- CreateIndex
CREATE INDEX "CodeRun_userId_createdAt_idx" ON "CodeRun"("userId", "createdAt");

-- AddForeignKey
ALTER TABLE "TryoutAttempt" ADD CONSTRAINT "TryoutAttempt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Flashcard" ADD CONSTRAINT "Flashcard_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FlashcardReview" ADD CONSTRAINT "FlashcardReview_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CodeRun" ADD CONSTRAINT "CodeRun_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

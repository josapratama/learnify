import type { SkdSubtest } from "@/lib/quiz-utils";

/** Slug kursus CPNS yang menjadi sumber soal tryout, beserta subtes-nya (urutan = urutan tampil). */
export const TRYOUT_COURSE_SUBTEST: Record<string, SkdSubtest> = {
  "cpns-twk-lengkap": "TWK",
  "cpns-tiu-lengkap": "TIU",
  "cpns-tkp-skb-lengkap": "TKP",
};

export interface TryoutScoringQuestion {
  id: string;
  subtest: SkdSubtest;
  correctOption: number;
  /** Bobot per opsi (indeks asli database); kosong = benar 5 / salah 0 */
  optionScores: number[];
}

export interface TryoutScore {
  twkCorrect: number;
  twkTotal: number;
  tiuCorrect: number;
  tiuTotal: number;
  tkpPoints: number;
  tkpMaxPoints: number;
  tkpTotal: number;
  totalCorrect: number;
  totalQuestions: number;
}

/**
 * Menghitung skor tryout. `answers` memetakan id soal ke indeks opsi ASLI (bukan indeks
 * tampilan setelah diacak). Soal tanpa jawaban dihitung nol.
 */
export function scoreTryout(
  questions: TryoutScoringQuestion[],
  answers: Record<string, number | null | undefined>,
): TryoutScore {
  const s: TryoutScore = {
    twkCorrect: 0,
    twkTotal: 0,
    tiuCorrect: 0,
    tiuTotal: 0,
    tkpPoints: 0,
    tkpMaxPoints: 0,
    tkpTotal: 0,
    totalCorrect: 0,
    totalQuestions: questions.length,
  };

  for (const q of questions) {
    const ans = answers[q.id];
    const answered = typeof ans === "number" && Number.isInteger(ans) && ans >= 0;
    const isCorrect = answered && ans === q.correctOption;
    if (isCorrect) s.totalCorrect++;

    if (q.subtest === "TWK") {
      s.twkTotal++;
      if (isCorrect) s.twkCorrect++;
    } else if (q.subtest === "TIU") {
      s.tiuTotal++;
      if (isCorrect) s.tiuCorrect++;
    } else {
      s.tkpTotal++;
      const hasScores = q.optionScores.length > 0;
      s.tkpMaxPoints += hasScores ? Math.max(...q.optionScores) : 5;
      if (answered) {
        if (hasScores) {
          s.tkpPoints += q.optionScores[ans as number] ?? 0;
        } else if (isCorrect) {
          s.tkpPoints += 5;
        }
      }
    }
  }
  return s;
}

/** Total poin gabungan untuk peringkat: TWK & TIU x5, ditambah poin TKP. */
export function tryoutTotalPoints(a: {
  twkCorrect: number;
  tiuCorrect: number;
  tkpPoints: number;
}): number {
  return a.twkCorrect * 5 + a.tiuCorrect * 5 + a.tkpPoints;
}

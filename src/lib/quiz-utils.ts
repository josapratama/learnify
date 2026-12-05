export interface QuizScoreResult {
  correctCount: number;
  total: number;
  percent: number;
  passed: boolean;
  weightedPoints?: number;
  maxWeightedPoints?: number;
}

export const SKD_PASSING_GRADES = {
  TWK: 65,
  TIU: 80,
  TKP: 166,
} as const;

/** Skor maksimum resmi SKD: TWK 30 soal x5, TIU 35 soal x5, TKP 45 soal x5. */
export const SKD_MAX_POINTS = {
  TWK: 150,
  TIU: 175,
  TKP: 225,
} as const;

export type SkdSubtest = keyof typeof SKD_PASSING_GRADES;

export interface SkdProjection {
  earnedPoints: number;
  maxPoints: number;
  /** Proyeksi skor jika persentase yang sama dicapai pada paket resmi 110 soal */
  projectedPoints: number;
  passingGrade: number;
  passed: boolean;
}

/**
 * Memproyeksikan poin hasil tryout (yang jumlah soalnya lebih sedikit dari paket resmi)
 * ke skala SKD resmi, lalu membandingkannya dengan Passing Grade.
 * TWK/TIU: poin = jumlah benar x 5. TKP: jumlah bobot 1-5 per soal.
 */
export function projectSkdScore(
  subtest: SkdSubtest,
  earnedPoints: number,
  maxPoints: number,
): SkdProjection {
  const projectedPoints =
    maxPoints > 0
      ? Math.round((earnedPoints / maxPoints) * SKD_MAX_POINTS[subtest])
      : 0;
  const passingGrade = SKD_PASSING_GRADES[subtest];
  return {
    earnedPoints,
    maxPoints,
    projectedPoints,
    passingGrade,
    passed: projectedPoints >= passingGrade,
  };
}

export function computeQuizScore(
  correctOptions: number[],
  userAnswers: (number | null)[],
  passingRatio = 0.7,
  optionScoresPerQuestion?: (number[] | undefined)[],
): QuizScoreResult {
  const total = correctOptions.length;
  if (total === 0) {
    return { correctCount: 0, total: 0, percent: 0, passed: false };
  }

  const hasWeighted =
    Array.isArray(optionScoresPerQuestion) &&
    optionScoresPerQuestion.some((s) => Array.isArray(s) && s.length > 0);

  let correctCount = 0;
  let weightedPoints = 0;
  let maxWeightedPoints = 0;

  for (let i = 0; i < total; i++) {
    const ans = userAnswers[i];
    if (ans !== null && ans === correctOptions[i]) {
      correctCount++;
    }
    if (hasWeighted) {
      const scores = optionScoresPerQuestion?.[i];
      if (scores && scores.length > 0) {
        maxWeightedPoints += Math.max(...scores);
        if (ans !== null && ans >= 0 && ans < scores.length) {
          weightedPoints += scores[ans] ?? 0;
        }
      } else {
        maxWeightedPoints += 5;
        if (ans !== null && ans === correctOptions[i]) {
          weightedPoints += 5;
        }
      }
    }
  }

  if (hasWeighted && maxWeightedPoints > 0) {
    const percent = Math.round((weightedPoints / maxWeightedPoints) * 100);
    const passed = weightedPoints / maxWeightedPoints >= passingRatio;
    return {
      correctCount,
      total,
      percent,
      passed,
      weightedPoints,
      maxWeightedPoints,
    };
  }

  const percent = Math.round((correctCount / total) * 100);
  const passed = correctCount / total >= passingRatio;
  return { correctCount, total, percent, passed };
}

export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

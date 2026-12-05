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

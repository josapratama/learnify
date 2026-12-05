export interface QuizScoreResult {
  correctCount: number;
  total: number;
  percent: number;
  passed: boolean;
}

export function computeQuizScore(
  correctOptions: number[],
  userAnswers: (number | null)[],
  passingRatio = 0.7,
): QuizScoreResult {
  const total = correctOptions.length;
  if (total === 0) {
    return { correctCount: 0, total: 0, percent: 0, passed: false };
  }
  let correctCount = 0;
  for (let i = 0; i < total; i++) {
    if (userAnswers[i] !== null && userAnswers[i] === correctOptions[i]) {
      correctCount++;
    }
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

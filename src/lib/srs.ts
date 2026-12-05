export const BOX_INTERVAL_DAYS = [1, 3, 7, 14, 30] as const;
export const MAX_BOX = BOX_INTERVAL_DAYS.length;

const DAY_MS = 24 * 60 * 60 * 1000;

export interface ReviewState {
  box: number;
  dueAt: Date;
}

/**
 * Sistem Leitner sederhana:
 * - jawab "paham"  -> naik satu box, jatuh tempo sesuai interval box baru (1, 3, 7, 14, 30 hari)
 * - jawab "ulangi" -> kembali ke box 1 dan langsung jatuh tempo lagi
 */
export function nextReview(
  currentBox: number,
  known: boolean,
  now: Date = new Date(),
): ReviewState {
  if (!known) {
    return { box: 1, dueAt: new Date(now.getTime()) };
  }
  const box = Math.min(MAX_BOX, Math.max(0, currentBox) + 1);
  const days = BOX_INTERVAL_DAYS[box - 1];
  return { box, dueAt: new Date(now.getTime() + days * DAY_MS) };
}

export function isDue(dueAt: Date | string, now: Date = new Date()): boolean {
  return new Date(dueAt).getTime() <= now.getTime();
}

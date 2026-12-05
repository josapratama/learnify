export type RandomFn = () => number;

/** Fisher-Yates shuffle; mengembalikan array baru. */
export function shuffle<T>(items: readonly T[], rnd: RandomFn = Math.random): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export interface OptionShuffleResult {
  options: string[];
  correctOption: number;
  optionScores: number[];
  /** optionMap[indeksTampil] = indeks asli pada data database */
  optionMap: number[];
}

/**
 * Mengacak urutan opsi jawaban sambil menjaga indeks kunci jawaban dan bobot
 * (optionScores) tetap konsisten, serta menyimpan pemetaan ke indeks asli.
 */
export function shuffleOptions(
  options: readonly string[],
  correctOption: number,
  optionScores: readonly number[] = [],
  rnd: RandomFn = Math.random,
): OptionShuffleResult {
  const order = shuffle(
    options.map((_, i) => i),
    rnd,
  );
  return {
    options: order.map((i) => options[i]),
    correctOption: order.indexOf(correctOption),
    optionScores:
      optionScores.length === options.length
        ? order.map((i) => optionScores[i])
        : [],
    optionMap: order,
  };
}

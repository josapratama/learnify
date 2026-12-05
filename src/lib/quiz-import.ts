export interface QuizImportItem {
  question: string;
  options: string[];
  correctOption: number;
  optionScores: number[];
  explanation: string | null;
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      result.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  result.push(cur.trim());
  return result;
}

function parseCorrectIndex(raw: string | number, optionCount: number): number {
  if (typeof raw === "number" && Number.isInteger(raw)) return raw;
  const s = String(raw).trim().toUpperCase();
  if (/^[A-E]$/.test(s)) return s.charCodeAt(0) - 65;
  const num = Number(s);
  if (Number.isInteger(num)) {
    // Support 0-based; if user enters 1-based equal to optionCount (e.g. 4 for 4 options), keep clear validation
    return num;
  }
  return -1;
}

/**
 * Mengurai teks JSON array atau CSV menjadi daftar soal siap simpan.
 * Format CSV: question,optionA,optionB,optionC,optionD,correctOption(0-3 atau A-D),explanation,optionScores(opsional mis. 2|5|3|4)
 */
export function parseQuizImport(raw: string): QuizImportItem[] {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error("Data impor tidak boleh kosong.");
  }

  if (trimmed.startsWith("[")) {
    const parsed = JSON.parse(trimmed);
    if (!Array.isArray(parsed)) {
      throw new Error("Format JSON harus berupa array soal.");
    }
    return parsed.map((row, idx) => {
      const question = typeof row?.question === "string" ? row.question.trim() : "";
      const options = Array.isArray(row?.options)
        ? row.options.map((o: unknown) => String(o).trim()).filter(Boolean)
        : [];
      const correctOption = parseCorrectIndex(row?.correctOption ?? -1, options.length);
      const optionScores = Array.isArray(row?.optionScores)
        ? row.optionScores.map((n: unknown) => Number(n) || 0)
        : [];
      const explanation =
        typeof row?.explanation === "string" && row.explanation.trim()
          ? row.explanation.trim()
          : null;

      if (!question || options.length < 2) {
        throw new Error(`Baris JSON #${idx + 1}: pertanyaan dan minimal 2 opsi wajib diisi.`);
      }
      if (correctOption < 0 || correctOption >= options.length) {
        throw new Error(`Baris JSON #${idx + 1}: correctOption tidak valid.`);
      }
      return { question, options, correctOption, optionScores, explanation };
    });
  }

  // CSV mode
  const lines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) throw new Error("CSV kosong.");

  const firstCols = parseCsvLine(lines[0]).map((c) => c.toLowerCase());
  const hasHeader = firstCols[0] === "question" || firstCols[0] === "pertanyaan";
  const headerHasFiveOptions =
    hasHeader &&
    firstCols.some((c) => c === "optione" || c === "opsie" || c === "pilihan e");
  const startIdx = hasHeader ? 1 : 0;

  const items: QuizImportItem[] = [];
  for (let i = startIdx; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    const question = cols[0] ?? "";
    const useFiveOptions = headerHasFiveOptions || cols.length >= 9;
    const optEnd = useFiveOptions ? 6 : 5;
    const options = cols.slice(1, optEnd).filter((o) => o.length > 0);
    const correctOption = parseCorrectIndex(cols[optEnd] ?? "0", options.length);
    const explanation = cols[optEnd + 1]?.trim() || null;
    const optionScores = cols[optEnd + 2]
      ? cols[optEnd + 2].split("|").map((n) => Number(n.trim()) || 0)
      : [];

    if (!question || options.length < 2) {
      throw new Error(`Baris CSV #${i + 1}: pertanyaan dan minimal 2 opsi wajib diisi.`);
    }
    if (correctOption < 0 || correctOption >= options.length) {
      throw new Error(`Baris CSV #${i + 1}: kolom jawaban benar tidak valid.`);
    }
    items.push({ question, options, correctOption, optionScores, explanation });
  }
  return items;
}

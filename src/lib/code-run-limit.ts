import prisma from "@/lib/prisma";

export const CODE_RUN_LIMIT = 10;
export const CODE_RUN_WINDOW_MS = 60_000;

const memoryRateLimit = new Map<string, { count: number; resetAt: number }>();

/** Penghitung in-memory (dipakai sebagai fallback dan untuk unit test). */
export function checkCodeRunRate(key: string): boolean {
  const now = Date.now();
  const entry = memoryRateLimit.get(key);
  if (!entry || now > entry.resetAt) {
    memoryRateLimit.set(key, { count: 1, resetAt: now + CODE_RUN_WINDOW_MS });
    return true;
  }
  if (entry.count >= CODE_RUN_LIMIT) return false;
  entry.count++;
  return true;
}

/**
 * Rate limit eksekusi kode yang disimpan di database (tabel CodeRun) sehingga
 * tetap berlaku setelah container restart. Jika database gagal diakses,
 * fallback ke penghitung in-memory.
 */
export async function consumeCodeRunQuota(userId: string): Promise<boolean> {
  try {
    const since = new Date(Date.now() - CODE_RUN_WINDOW_MS);
    const recent = await prisma.codeRun.count({
      where: { userId, createdAt: { gte: since } },
    });
    if (recent >= CODE_RUN_LIMIT) return false;

    await prisma.codeRun.create({ data: { userId } });

    // Bersihkan log lama sesekali agar tabel tidak membesar
    if (Math.random() < 0.02) {
      prisma.codeRun
        .deleteMany({
          where: { createdAt: { lt: new Date(Date.now() - 24 * 3600 * 1000) } },
        })
        .catch(() => {});
    }
    return true;
  } catch {
    return checkCodeRunRate(userId);
  }
}

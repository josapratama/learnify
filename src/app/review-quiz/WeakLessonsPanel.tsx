import Link from "next/link";
import { BookOpen, Lightbulb } from "lucide-react";

export interface WeakLessonRecommendation {
  courseTitle: string;
  courseSlug: string;
  quizLessonTitle: string;
  quizLessonSlug: string;
  wrongCount: number;
  totalCount: number;
  materials: { title: string; slug: string }[];
}

export default function WeakLessonsPanel({
  recommendations,
}: {
  recommendations: WeakLessonRecommendation[];
}) {
  if (recommendations.length === 0) return null;

  return (
    <section className="bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900 rounded-2xl p-5 space-y-4">
      <div className="flex items-center gap-2">
        <Lightbulb className="w-5 h-5 text-amber-500" />
        <h2 className="text-sm font-black text-gray-900 dark:text-white">
          Materi yang Disarankan untuk Diulang
        </h2>
      </div>
      <p className="text-xs text-gray-600 dark:text-gray-400">
        Berdasarkan kuis terakhirmu, ini bagian dengan proporsi jawaban salah
        terbesar.
      </p>
      <div className="space-y-3">
        {recommendations.map((rec) => (
          <div
            key={`${rec.courseSlug}-${rec.quizLessonSlug}`}
            className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 p-4"
          >
            <p className="text-xs font-bold text-gray-900 dark:text-white">
              {rec.courseTitle}
              <span className="ml-2 font-semibold text-red-600 dark:text-red-400">
                {rec.wrongCount}/{rec.totalCount} soal salah di &ldquo;
                {rec.quizLessonTitle}&rdquo;
              </span>
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {rec.materials.length > 0 ? (
                rec.materials.map((m) => (
                  <Link
                    key={m.slug}
                    href={`/courses/${rec.courseSlug}/learn/${m.slug}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-[11px] font-bold hover:bg-blue-100 dark:hover:bg-blue-900/50 transition"
                  >
                    <BookOpen className="w-3 h-3" />
                    {m.title}
                  </Link>
                ))
              ) : (
                <Link
                  href={`/courses/${rec.courseSlug}/learn/${rec.quizLessonSlug}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-[11px] font-bold hover:bg-blue-100 transition"
                >
                  <BookOpen className="w-3 h-3" />
                  Buka kuis &amp; ulangi
                </Link>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

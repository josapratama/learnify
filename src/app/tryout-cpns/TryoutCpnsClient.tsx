"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  FileCheck2,
  Flag,
  RotateCcw,
  Timer,
  XCircle,
} from "lucide-react";
import { formatCountdown, SKD_PASSING_GRADES } from "@/lib/quiz-utils";

export interface TryoutQuestion {
  id: string;
  subtest: "TWK" | "TIU" | "TKP";
  lessonTitle: string;
  question: string;
  options: string[];
  correctOption: number;
  explanation: string | null;
}

export default function TryoutCpnsClient({
  questions,
}: {
  questions: TryoutQuestion[];
}) {
  const totalSeconds = Math.max(300, questions.length * 60);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>(() =>
    questions.map(() => null),
  );
  const [flagged, setFlagged] = useState<boolean[]>(() =>
    questions.map(() => false),
  );
  const [timeLeft, setTimeLeft] = useState(totalSeconds);
  const [finished, setFinished] = useState(false);
  const [showReview, setShowReview] = useState(false);

  const handleFinish = useCallback(() => {
    setFinished(true);
  }, []);

  useEffect(() => {
    if (finished || questions.length === 0) return;
    if (timeLeft <= 0) {
      handleFinish();
      return;
    }
    const id = setInterval(() => setTimeLeft((t) => t - 1), 1000);
    return () => clearInterval(id);
  }, [finished, questions.length, timeLeft, handleFinish]);

  const handleReset = () => {
    setCurrentIdx(0);
    setAnswers(questions.map(() => null));
    setFlagged(questions.map(() => false));
    setTimeLeft(totalSeconds);
    setFinished(false);
    setShowReview(false);
  };

  const breakdown = useMemo(() => {
    const stats = {
      TWK: { correct: 0, total: 0 },
      TIU: { correct: 0, total: 0 },
      TKP: { correct: 0, total: 0 },
    };
    questions.forEach((q, idx) => {
      stats[q.subtest].total += 1;
      if (answers[idx] === q.correctOption) {
        stats[q.subtest].correct += 1;
      }
    });
    return stats;
  }, [questions, answers]);

  if (questions.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-900 rounded-3xl border border-gray-100 dark:border-gray-800 p-10 text-center text-sm text-gray-500">
        Soal tryout CPNS belum tersedia di database.
      </div>
    );
  }

  if (finished) {
    const totalCorrect =
      breakdown.TWK.correct + breakdown.TIU.correct + breakdown.TKP.correct;
    const overallPct = Math.round((totalCorrect / questions.length) * 100);

    return (
      <div className="bg-white dark:bg-gray-900 rounded-3xl border border-gray-100 dark:border-gray-800 p-6 sm:p-10 space-y-8 shadow-xs">
        <div className="text-center space-y-3">
          <div className="w-16 h-16 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-600 flex items-center justify-center mx-auto">
            <ClipboardCheck className="w-8 h-8" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white">
            Hasil Tryout SKD CPNS
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Total Benar:{" "}
            <strong className="text-gray-900 dark:text-white">
              {totalCorrect}/{questions.length} ({overallPct}%)
            </strong>{" "}
            · Waktu terpakai: {formatCountdown(totalSeconds - timeLeft)}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {(["TWK", "TIU", "TKP"] as const).map((sub) => {
            const s = breakdown[sub];
            const pct = s.total > 0 ? Math.round((s.correct / s.total) * 100) : 0;
            return (
              <div
                key={sub}
                className="p-5 rounded-2xl bg-gray-50 dark:bg-gray-800/70 border border-gray-100 dark:border-gray-700"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-black uppercase tracking-wider text-blue-600 dark:text-blue-400">
                    {sub}
                  </span>
                  <span className="text-[11px] font-bold text-gray-400">
                    PG Resmi: {SKD_PASSING_GRADES[sub]}
                  </span>
                </div>
                <p className="text-2xl font-black text-gray-900 dark:text-white">
                  {s.correct}/{s.total}{" "}
                  <span className="text-sm font-bold text-gray-500">
                    ({pct}%)
                  </span>
                </p>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => setShowReview((r) => !r)}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200 font-bold text-sm hover:bg-gray-200 dark:hover:bg-gray-700 transition"
          >
            <FileCheck2 className="w-4 h-4 text-blue-500" />
            <span>
              {showReview ? "Tutup Pembahasan" : "Lihat Kunci & Pembahasan"}
            </span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 text-white font-bold text-sm hover:bg-blue-700 transition"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Ulangi Tryout</span>
          </button>
        </div>

        {showReview && (
          <div className="pt-6 border-t border-gray-100 dark:border-gray-800 space-y-4">
            {questions.map((q, idx) => {
              const userAns = answers[idx];
              const isCorrect = userAns === q.correctOption;
              return (
                <div
                  key={q.id}
                  className={`p-5 rounded-2xl border ${
                    isCorrect
                      ? "bg-green-50/40 dark:bg-green-950/20 border-green-200 dark:border-green-900"
                      : "bg-red-50/40 dark:bg-red-950/20 border-red-200 dark:border-red-900"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-black px-2.5 py-1 rounded-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                      #{idx + 1} · {q.subtest}
                    </span>
                    <span
                      className={`text-xs font-bold flex items-center gap-1 ${
                        isCorrect ? "text-green-600" : "text-red-600"
                      }`}
                    >
                      {isCorrect ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" /> Benar
                        </>
                      ) : (
                        <>
                          <XCircle className="w-3.5 h-3.5" /> Kurang Tepat
                        </>
                      )}
                    </span>
                  </div>
                  <p className="font-bold text-sm sm:text-base text-gray-900 dark:text-white mb-3">
                    {q.question}
                  </p>
                  <p className="text-xs font-semibold text-green-700 dark:text-green-300 mb-2">
                    Kunci Jawaban: {q.options[q.correctOption]}
                  </p>
                  {q.explanation && (
                    <div className="p-3 rounded-xl bg-white/80 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 text-xs text-gray-700 dark:text-gray-300 flex gap-2">
                      <AlertCircle className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                      <span>{q.explanation}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  const current = questions[currentIdx];
  const answeredCount = answers.filter((a) => a !== null).length;

  return (
    <div className="bg-white dark:bg-gray-900 rounded-3xl border border-gray-100 dark:border-gray-800 p-6 sm:p-8 shadow-xs space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-gray-100 dark:border-gray-800">
        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-lg bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300 text-xs font-black">
            {current.subtest}
          </span>
          <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
            Soal {currentIdx + 1} dari {questions.length} ({answeredCount}{" "}
            terjawab)
          </span>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black border ${
            timeLeft <= 60
              ? "bg-red-50 dark:bg-red-900/30 border-red-200 text-red-600 animate-pulse"
              : "bg-blue-50 dark:bg-blue-900/30 border-blue-200 text-blue-700 dark:text-blue-300"
          }`}
        >
          <Timer className="w-3.5 h-3.5" />
          {formatCountdown(timeLeft)}
        </span>
      </div>

      {/* Question Number Grid */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {questions.map((q, idx) => {
            const isCurr = idx === currentIdx;
            const isFlag = flagged[idx];
            const isFilled = answers[idx] !== null;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setCurrentIdx(idx)}
                className={`w-8 h-8 rounded-lg text-xs font-bold border transition ${
                  isFlag
                    ? "bg-amber-100 dark:bg-amber-900/40 border-amber-400 text-amber-800 dark:text-amber-300"
                    : isFilled
                      ? "bg-blue-100 dark:bg-blue-900/40 border-blue-400 text-blue-700 dark:text-blue-300"
                      : "bg-gray-100 dark:bg-gray-800 border-transparent text-gray-600 dark:text-gray-400"
                } ${isCurr ? "ring-2 ring-blue-500" : ""}`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() =>
            setFlagged((prev) => {
              const next = [...prev];
              next[currentIdx] = !next[currentIdx];
              return next;
            })
          }
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
            flagged[currentIdx]
              ? "bg-amber-100 dark:bg-amber-900/40 border-amber-400 text-amber-800"
              : "bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300"
          }`}
        >
          <Flag className="w-3.5 h-3.5" />
          <span>{flagged[currentIdx] ? "Ditandai Ragu" : "Tandai Ragu"}</span>
        </button>
      </div>

      <h2 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white leading-relaxed">
        {current.question}
      </h2>

      <div className="space-y-3">
        {current.options.map((opt, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() =>
              setAnswers((prev) => {
                const next = [...prev];
                next[currentIdx] = idx;
                return next;
              })
            }
            className={`w-full text-left p-4 rounded-xl border-2 text-sm font-medium transition ${
              answers[currentIdx] === idx
                ? "bg-blue-50 dark:bg-blue-900/30 border-blue-600 text-blue-700 dark:text-blue-300"
                : "bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-blue-300"
            }`}
          >
            {opt}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <button
          type="button"
          disabled={currentIdx === 0}
          onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-xs font-bold disabled:opacity-40"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Sebelumnya</span>
        </button>

        <div className="flex items-center gap-2.5">
          {currentIdx + 1 < questions.length && (
            <button
              type="button"
              onClick={() => setCurrentIdx((i) => i + 1)}
              className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 transition"
            >
              <span>Berikutnya</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={handleFinish}
            className="px-6 py-2.5 rounded-xl bg-red-600 text-white text-sm font-bold hover:bg-red-700 transition"
          >
            Selesai & Kumpulkan ({answeredCount}/{questions.length})
          </button>
        </div>
      </div>
    </div>
  );
}

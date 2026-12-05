"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Layers,
  RotateCcw,
  Sparkles,
  XCircle,
} from "lucide-react";

export interface WrongQuizItem {
  id: string;
  question: string;
  options: string[];
  correctOption: number;
  explanation: string | null;
  lastUserAnswer: number;
  lessonTitle: string;
  lessonSlug: string;
  courseTitle: string;
  courseSlug: string;
}

export default function WrongQuizReviewClient({
  items,
}: {
  items: WrongQuizItem[];
}) {
  const [selectedMap, setSelectedMap] = useState<Record<string, number>>({});
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>({});
  const [cardState, setCardState] = useState<
    Record<string, "saving" | "saved" | string>
  >({});

  const makeFlashcard = async (quizId: string) => {
    setCardState((p) => ({ ...p, [quizId]: "saving" }));
    try {
      const res = await fetch("/api/flashcards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quizId }),
      });
      const data = await res.json().catch(() => null);
      setCardState((p) => ({
        ...p,
        [quizId]: res.ok ? "saved" : data?.error || "Gagal membuat kartu",
      }));
    } catch {
      setCardState((p) => ({ ...p, [quizId]: "Gagal membuat kartu" }));
    }
  };

  if (items.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-900 rounded-3xl border border-gray-100 dark:border-gray-800 p-10 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/30 text-green-600 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-black text-gray-900 dark:text-white">
          Belum Ada Soal Salah yang Perlu Diulang
        </h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 max-w-md mx-auto">
          Semua soal dari percobaan kuis terakhir kamu sudah benar, atau kamu belum mengerjakan kuis apa pun.
        </p>
        <Link
          href="/courses"
          className="inline-flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-xl font-bold text-sm hover:bg-blue-700 transition"
        >
          <BookOpen className="w-4 h-4" />
          <span>Jelajahi Kursus & Kuis</span>
        </Link>
      </div>
    );
  }

  const solvedCount = items.filter(
    (item) => checkedMap[item.id] && selectedMap[item.id] === item.correctOption,
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white dark:bg-gray-900 p-5 rounded-2xl border border-gray-100 dark:border-gray-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-900/30 text-amber-600 flex items-center justify-center">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-black text-gray-900 dark:text-white">
              {items.length} Soal Perlu Diperbaiki
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Diperbaiki pada sesi ini: {solvedCount}/{items.length} soal
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setSelectedMap({});
            setCheckedMap({});
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 text-xs font-bold hover:bg-gray-200 dark:hover:bg-gray-700 transition"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Latihan Sesi Ini</span>
        </button>
      </div>

      {items.map((item, idx) => {
        const chosen = selectedMap[item.id];
        const isChecked = Boolean(checkedMap[item.id]);
        const isNowCorrect = isChecked && chosen === item.correctOption;

        return (
          <div
            key={item.id}
            className="bg-white dark:bg-gray-900 p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-xs space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-black px-2.5 py-1 rounded-lg bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400">
                  Soal #{idx + 1}
                </span>
                <Link
                  href={`/courses/${item.courseSlug}/learn/${item.lessonSlug}`}
                  className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline"
                >
                  {item.courseTitle} — {item.lessonTitle}
                </Link>
              </div>
              {item.lastUserAnswer >= 0 && item.lastUserAnswer < item.options.length && (
                <span className="text-[11px] font-semibold text-gray-500 dark:text-gray-400">
                  Jawaban sebelumnya: opsi #{item.lastUserAnswer + 1}
                </span>
              )}
            </div>

            <h3 className="font-bold text-gray-900 dark:text-white text-base leading-relaxed">
              {item.question}
            </h3>

            <div className="space-y-2">
              {item.options.map((opt, oIdx) => {
                const isSelected = chosen === oIdx;
                const isTarget = oIdx === item.correctOption;

                let btnClass =
                  "bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-blue-300";
                if (isChecked) {
                  if (isTarget) {
                    btnClass =
                      "bg-green-50 dark:bg-green-900/30 border-green-500 text-green-700 dark:text-green-300 font-bold";
                  } else if (isSelected) {
                    btnClass =
                      "bg-red-50 dark:bg-red-900/30 border-red-500 text-red-700 dark:text-red-300";
                  } else {
                    btnClass =
                      "bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-400";
                  }
                } else if (isSelected) {
                  btnClass =
                    "bg-blue-50 dark:bg-blue-900/30 border-blue-600 text-blue-700 dark:text-blue-300 font-semibold";
                }

                return (
                  <button
                    key={oIdx}
                    type="button"
                    disabled={isChecked}
                    onClick={() =>
                      setSelectedMap((prev) => ({ ...prev, [item.id]: oIdx }))
                    }
                    className={`w-full text-left p-3.5 rounded-xl border-2 text-sm transition flex items-center justify-between ${btnClass}`}
                  >
                    <span>{opt}</span>
                    {isChecked && isTarget && (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    )}
                    {isChecked && isSelected && !isTarget && (
                      <XCircle className="w-4 h-4 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {isChecked && item.explanation && (
              <div className="p-3.5 rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 text-xs text-gray-700 dark:text-gray-300 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-gray-900 dark:text-white block mb-0.5">
                    Pembahasan:
                  </span>
                  {item.explanation}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-[11px] font-semibold">
                {cardState[item.id] === "saved" ? (
                  <span className="text-emerald-600">
                    Kartu dibuat. Cari di deck &ldquo;Dari Soal Salah Saya&rdquo;.
                  </span>
                ) : cardState[item.id] && cardState[item.id] !== "saving" ? (
                  <span className="text-red-500">{cardState[item.id]}</span>
                ) : null}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={
                    cardState[item.id] === "saving" || cardState[item.id] === "saved"
                  }
                  onClick={() => makeFlashcard(item.id)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-xs font-bold hover:bg-blue-100 dark:hover:bg-blue-900/50 disabled:opacity-50 transition"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Jadikan Flashcard</span>
                </button>
                {!isChecked ? (
                  <button
                    type="button"
                    disabled={chosen === undefined}
                    onClick={() =>
                      setCheckedMap((prev) => ({ ...prev, [item.id]: true }))
                    }
                    className="px-5 py-2 rounded-xl bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 text-xs font-bold disabled:opacity-40 transition"
                  >
                    Cek Jawaban
                  </button>
                ) : (
                  <span
                    className={`text-xs font-bold px-3 py-1.5 rounded-lg ${
                      isNowCorrect
                        ? "bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-300"
                        : "bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300"
                    }`}
                  >
                    {isNowCorrect ? "Sudah Benar!" : "Masih Salah, pelajari pembahasannya"}
                  </span>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

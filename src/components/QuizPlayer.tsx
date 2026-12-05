"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  XCircle,
  HelpCircle,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  FileCheck2,
  RotateCcw,
  Sparkles,
  Clock,
  Flag,
  Trophy,
  Timer,
} from "lucide-react";
import {
  computeQuizScore,
  formatCountdown,
  SKD_PASSING_GRADES,
} from "@/lib/quiz-utils";
import { shuffle, shuffleOptions } from "@/lib/shuffle";

interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctOption: number;
  explanation: string | null;
  optionScores?: number[];
}

interface ShuffledQuizQuestion extends QuizQuestion {
  origIdx: number;
  optionMap: number[];
}

function buildShuffled(quizzes: QuizQuestion[]): ShuffledQuizQuestion[] {
  return shuffle(
    quizzes.map((q, origIdx) => {
      const sh = shuffleOptions(q.options, q.correctOption, q.optionScores ?? []);
      return {
        ...q,
        options: sh.options,
        correctOption: sh.correctOption,
        optionScores: sh.optionScores.length > 0 ? sh.optionScores : undefined,
        origIdx,
        optionMap: sh.optionMap,
      };
    }),
  );
}

interface QuizAttemptRecord {
  id: string;
  score: number;
  createdAt: string;
}

interface QuizPlayerProps {
  quizzes: QuizQuestion[];
  lessonId: string;
  onComplete?: () => void;
}

type QuizMode = "practice" | "cat";

const CAT_SECONDS_PER_QUESTION = 90;

export default function QuizPlayer({
  quizzes,
  lessonId,
  onComplete,
}: QuizPlayerProps) {
  const [activeQuizzes, setActiveQuizzes] = useState<ShuffledQuizQuestion[]>(() =>
    quizzes.map((q, origIdx) => ({
      ...q,
      origIdx,
      optionMap: q.options.map((_, i) => i),
    })),
  );
  const [mode, setMode] = useState<QuizMode>("practice");
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<(number | null)[]>(
    () => quizzes.map(() => null),
  );
  const [checkedQuestions, setCheckedQuestions] = useState<boolean[]>(() =>
    quizzes.map(() => false),
  );
  const [flaggedQuestions, setFlaggedQuestions] = useState<boolean[]>(() =>
    quizzes.map(() => false),
  );
  const [showResult, setShowResult] = useState(false);
  const [showReview, setShowReview] = useState(false);
  const [attempts, setAttempts] = useState<QuizAttemptRecord[]>([]);
  const [timeLeft, setTimeLeft] = useState(
    () => Math.max(60, quizzes.length * CAT_SECONDS_PER_QUESTION),
  );
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const totalTime = Math.max(60, quizzes.length * CAT_SECONDS_PER_QUESTION);

  // Acak soal dan opsi di client saat mount (aman dari hydration mismatch SSR)
  useEffect(() => {
    setActiveQuizzes(buildShuffled(quizzes));
  }, [quizzes]);

  // Fetch riwayat QuizAttempt saat mount
  useEffect(() => {
    let active = true;
    fetch(`/api/quizzes/attempts?lessonId=${encodeURIComponent(lessonId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && Array.isArray(data)) {
          setAttempts(data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [lessonId]);

  const saveAttempt = useCallback(
    async (finalScore: number, finalAnswers: (number | null)[]) => {
      try {
        const res = await fetch("/api/quizzes/attempts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            lessonId,
            score: finalScore,
            answers: finalAnswers.map((a) => (a === null ? -1 : a)),
          }),
        });
        if (res.ok) {
          const created = await res.json();
          if (created?.id) {
            setAttempts((prev) => [created, ...prev].slice(0, 5));
          }
        }
      } catch (error) {
        console.error("Failed to save attempt", error);
      }
    },
    [lessonId],
  );

  const finishQuiz = useCallback(
    (answersToGrade: (number | null)[]) => {
      const result = computeQuizScore(
        activeQuizzes.map((q) => q.correctOption),
        answersToGrade,
        0.7,
        activeQuizzes.map((q) => q.optionScores),
      );
      // Petakan jawaban kembali ke indeks soal & opsi asli di DB
      const origAnswers: (number | null)[] = quizzes.map(() => null);
      activeQuizzes.forEach((q, idx) => {
        const shownAns = answersToGrade[idx];
        origAnswers[q.origIdx] =
          shownAns === null || shownAns === undefined
            ? null
            : q.optionMap[shownAns];
      });
      setElapsedSeconds(totalTime - timeLeft);
      setShowResult(true);
      saveAttempt(result.correctCount, origAnswers);
      onComplete?.();
    },
    [activeQuizzes, quizzes, totalTime, timeLeft, saveAttempt, onComplete],
  );

  const askAiAboutQuestion = (quiz: QuizQuestion, chosenIdx: number | null) => {
    const chosenText =
      chosenIdx !== null && quiz.options[chosenIdx]
        ? `Jawaban saya: "${quiz.options[chosenIdx]}". `
        : "";
    const correctText = quiz.options[quiz.correctOption] ?? "";
    const prompt = `Bantu jelaskan soal kuis berikut:\n\nPertanyaan: ${quiz.question}\n${chosenText}Kunci jawaban: "${correctText}".\nJelaskan secara ringkas kenapa jawaban tersebut benar dan bagaimana cara cepat menjawab soal tipe ini.`;
    window.dispatchEvent(
      new CustomEvent("learnify:ask-ai", { detail: { prompt } }),
    );
  };

  // Countdown timer khusus Mode Simulasi CAT
  useEffect(() => {
    if (mode !== "cat" || showResult || quizzes.length === 0) return;
    if (timeLeft <= 0) {
      finishQuiz(selectedAnswers);
      return;
    }
    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [mode, showResult, quizzes.length, timeLeft, finishQuiz, selectedAnswers]);

  const resetState = (nextMode: QuizMode) => {
    setMode(nextMode);
    setActiveQuizzes(buildShuffled(quizzes));
    setCurrentIdx(0);
    setSelectedAnswers(quizzes.map(() => null));
    setCheckedQuestions(quizzes.map(() => false));
    setFlaggedQuestions(quizzes.map(() => false));
    setShowResult(false);
    setShowReview(false);
    setTimeLeft(Math.max(60, quizzes.length * CAT_SECONDS_PER_QUESTION));
    setElapsedSeconds(0);
  };

  const bestAttempt = useMemo(() => {
    if (attempts.length === 0) return null;
    return attempts.reduce((max, a) => (a.score > max.score ? a : max), attempts[0]);
  }, [attempts]);

  if (quizzes.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-800 p-8 rounded-2xl border border-gray-100 dark:border-gray-700 text-center text-sm text-gray-500 dark:text-gray-400">
        Belum ada soal kuis untuk materi ini.
      </div>
    );
  }

  const currentQuiz = activeQuizzes[currentIdx];
  const selectedOption = selectedAnswers[currentIdx];
  const isAnswered = checkedQuestions[currentIdx];
  const answeredCount = selectedAnswers.filter((a) => a !== null).length;

  const handleSelectOption = (optIdx: number) => {
    if (mode === "practice" && isAnswered) return;
    setSelectedAnswers((prev) => {
      const next = [...prev];
      next[currentIdx] = optIdx;
      return next;
    });
  };

  const handleCheckPracticeAnswer = () => {
    if (selectedOption === null) return;
    setCheckedQuestions((prev) => {
      const next = [...prev];
      next[currentIdx] = true;
      return next;
    });
  };

  const toggleFlag = () => {
    setFlaggedQuestions((prev) => {
      const next = [...prev];
      next[currentIdx] = !next[currentIdx];
      return next;
    });
  };

  const handleNextOrFinish = () => {
    if (currentIdx + 1 < quizzes.length) {
      setCurrentIdx(currentIdx + 1);
    } else {
      finishQuiz(selectedAnswers);
    }
  };

  if (showResult) {
    const result = computeQuizScore(
      activeQuizzes.map((q) => q.correctOption),
      selectedAnswers,
      0.7,
      activeQuizzes.map((q) => q.optionScores),
    );

    return (
      <div className="bg-white dark:bg-gray-800 p-6 sm:p-10 rounded-3xl border border-gray-100 dark:border-gray-700 shadow-sm transition-all">
        {/* Result Header */}
        <div className="text-center mb-8">
          <div
            className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-5 ${
              result.passed
                ? "bg-green-100 dark:bg-green-900/40 text-green-600"
                : "bg-red-100 dark:bg-red-900/40 text-red-600"
            }`}
          >
            {result.passed ? (
              <CheckCircle2 className="w-10 h-10" />
            ) : (
              <XCircle className="w-10 h-10" />
            )}
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white mb-2">
            {result.passed
              ? "🎉 Selamat! Kamu Berhasil Lulus"
              : "💪 Ayo Coba Lagi!"}
          </h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm mb-3">
            Skor kamu:{" "}
            <span className="font-black text-gray-900 dark:text-white">
              {result.correctCount} dari {result.total} Soal Benar
            </span>{" "}
            ({result.percent}%)
            {result.weightedPoints !== undefined && (
              <span className="ml-2 inline-flex items-center gap-1 text-xs font-bold text-purple-600 dark:text-purple-400">
                · Poin TKP: {result.weightedPoints}/{result.maxWeightedPoints}
              </span>
            )}
            {mode === "cat" && (
              <span className="ml-2 inline-flex items-center gap-1 text-xs font-bold text-blue-600 dark:text-blue-400">
                <Timer className="w-3.5 h-3.5" /> Waktu:{" "}
                {formatCountdown(elapsedSeconds)}
              </span>
            )}
          </p>
          {mode === "cat" && (
            <p className="text-[11px] text-gray-400 dark:text-gray-500 mb-3">
              Referensi Passing Grade SKD CPNS: TWK {SKD_PASSING_GRADES.TWK} ·
              TIU {SKD_PASSING_GRADES.TIU} · TKP {SKD_PASSING_GRADES.TKP}
            </p>
          )}

          {bestAttempt && (
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 text-xs font-bold mb-5">
              <Trophy className="w-3.5 h-3.5" />
              <span>
                Skor Terbaik: {bestAttempt.score}/{quizzes.length} (
                {Math.round((bestAttempt.score / quizzes.length) * 100)}%) ·{" "}
                {attempts.length} percobaan tersimpan
              </span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => setShowReview(!showReview)}
              className="inline-flex items-center gap-2 bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200 px-6 py-3 rounded-xl font-bold text-sm hover:bg-gray-200 dark:hover:bg-gray-600 transition"
            >
              <FileCheck2 className="w-4 h-4 text-blue-500" />
              <span>
                {showReview
                  ? "Tutup Tinjauan"
                  : "Tinjau Kunci Jawaban & Pembahasan"}
              </span>
            </button>

            <button
              onClick={() => resetState(mode)}
              className="inline-flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-xl font-bold text-sm hover:bg-blue-700 transition shadow-md shadow-blue-500/20"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Ulangi Kuis</span>
            </button>
          </div>
        </div>

        {/* Detailed Review Section */}
        {showReview && (
          <div className="mt-8 pt-8 border-t border-gray-100 dark:border-gray-700 space-y-6 animate-in fade-in duration-200">
            <h3 className="text-lg font-black text-gray-900 dark:text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-500" />
              <span>Rincian Evaluasi Jawaban</span>
            </h3>

            {activeQuizzes.map((quiz, qIdx) => {
              const studentAnswerIdx = selectedAnswers[qIdx];
              const isCorrect = studentAnswerIdx === quiz.correctOption;

              return (
                <div
                  key={quiz.id}
                  className={`p-5 rounded-2xl border text-left ${
                    isCorrect
                      ? "bg-green-50/40 dark:bg-green-950/20 border-green-200 dark:border-green-900"
                      : "bg-red-50/40 dark:bg-red-950/20 border-red-200 dark:border-red-900"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <span className="text-xs font-black uppercase tracking-wider px-2.5 py-1 rounded-lg bg-white dark:bg-gray-800 shadow-xs border border-gray-200 dark:border-gray-700">
                      Soal #{qIdx + 1}
                    </span>
                    <span
                      className={`text-xs font-bold px-2.5 py-1 rounded-lg flex items-center gap-1 ${
                        isCorrect
                          ? "bg-green-100 dark:bg-green-900/60 text-green-700 dark:text-green-300"
                          : "bg-red-100 dark:bg-red-900/60 text-red-700 dark:text-red-300"
                      }`}
                    >
                      {isCorrect ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" /> Benar
                        </>
                      ) : (
                        <>
                          <XCircle className="w-3.5 h-3.5" />{" "}
                          {studentAnswerIdx === null
                            ? "Belum Dijawab"
                            : "Kurang Tepat"}
                        </>
                      )}
                    </span>
                  </div>

                  <p className="font-bold text-gray-900 dark:text-white text-sm sm:text-base mb-4 leading-relaxed">
                    {quiz.question}
                  </p>

                  <div className="space-y-2 mb-4">
                    {quiz.options.map((opt, oIdx) => {
                      const isChosen = studentAnswerIdx === oIdx;
                      const isTargetCorrect = quiz.correctOption === oIdx;

                      return (
                        <div
                          key={oIdx}
                          className={`p-3 rounded-xl text-xs sm:text-sm font-medium flex items-center justify-between border ${
                            isTargetCorrect
                              ? "bg-green-100/70 dark:bg-green-900/40 border-green-300 dark:border-green-800 text-green-900 dark:text-green-200 font-bold"
                              : isChosen && !isTargetCorrect
                                ? "bg-red-100/70 dark:bg-red-900/40 border-red-300 dark:border-red-800 text-red-900 dark:text-red-200 font-bold line-through"
                                : "bg-white dark:bg-gray-800 border-gray-100 dark:border-gray-700 text-gray-500 dark:text-gray-400"
                          }`}
                        >
                          <span>{opt}</span>
                          {isTargetCorrect && (
                            <span className="text-[11px] font-black uppercase text-green-700 dark:text-green-300 px-2 py-0.5 rounded bg-green-200/60 dark:bg-green-800/40">
                              Kunci Jawaban
                            </span>
                          )}
                          {isChosen && !isTargetCorrect && (
                            <span className="text-[11px] font-black uppercase text-red-700 dark:text-red-300 px-2 py-0.5 rounded bg-red-200/60 dark:bg-red-800/40">
                              Jawaban Kamu
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {quiz.explanation && (
                    <div className="p-3.5 rounded-xl bg-white/80 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 text-xs text-gray-700 dark:text-gray-300 flex items-start gap-2.5">
                      <AlertCircle className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <span className="font-bold text-gray-900 dark:text-white block mb-0.5">
                          Pembahasan:
                        </span>
                        {quiz.explanation}
                        <div className="mt-2.5">
                          <button
                            type="button"
                            onClick={() => askAiAboutQuestion(quiz, studentAnswerIdx)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-300 font-bold text-[11px] hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Tanya AI tentang soal ini</span>
                          </button>
                        </div>
                      </div>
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

  return (
    <div className="bg-white dark:bg-gray-800 p-6 sm:p-8 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm space-y-6">
      {/* Top Mode & History Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-gray-100 dark:border-gray-700">
        <div className="inline-flex rounded-xl bg-gray-100 dark:bg-gray-700/70 p-1">
          <button
            type="button"
            onClick={() => resetState("practice")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
              mode === "practice"
                ? "bg-white dark:bg-gray-800 text-blue-600 dark:text-blue-400 shadow-xs"
                : "text-gray-600 dark:text-gray-300 hover:text-gray-900"
            }`}
          >
            Mode Latihan
          </button>
          <button
            type="button"
            onClick={() => resetState("cat")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
              mode === "cat"
                ? "bg-white dark:bg-gray-800 text-red-600 dark:text-red-400 shadow-xs"
                : "text-gray-600 dark:text-gray-300 hover:text-gray-900"
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Simulasi CAT</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {bestAttempt && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 text-xs font-bold">
              <Trophy className="w-3.5 h-3.5" />
              Terbaik: {bestAttempt.score}/{quizzes.length}
            </span>
          )}
          {mode === "cat" && (
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black border ${
                timeLeft <= 60
                  ? "bg-red-50 dark:bg-red-900/30 border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 animate-pulse"
                  : "bg-blue-50 dark:bg-blue-900/30 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300"
              }`}
            >
              <Timer className="w-3.5 h-3.5" />
              {formatCountdown(timeLeft)}
            </span>
          )}
        </div>
      </div>

      {/* Question Number Grid */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {activeQuizzes.map((q, idx) => {
            const isCurrent = idx === currentIdx;
            const isFlagged = flaggedQuestions[idx];
            const isFilled = selectedAnswers[idx] !== null;
            const isChecked = checkedQuestions[idx];
            const isPracticeCorrect =
              mode === "practice" &&
              isChecked &&
              selectedAnswers[idx] === q.correctOption;
            const isPracticeWrong =
              mode === "practice" &&
              isChecked &&
              selectedAnswers[idx] !== q.correctOption;

            let badgeClass =
              "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 border-transparent";
            if (isPracticeCorrect) {
              badgeClass =
                "bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-300 border-green-400";
            } else if (isPracticeWrong) {
              badgeClass =
                "bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300 border-red-400";
            } else if (isFlagged) {
              badgeClass =
                "bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300 border-amber-400";
            } else if (isFilled) {
              badgeClass =
                "bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 border-blue-400";
            }

            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setCurrentIdx(idx)}
                className={`w-8 h-8 rounded-lg text-xs font-bold border transition ${badgeClass} ${
                  isCurrent ? "ring-2 ring-blue-500 ring-offset-1 dark:ring-offset-gray-800" : ""
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={toggleFlag}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
            flaggedQuestions[currentIdx]
              ? "bg-amber-100 dark:bg-amber-900/40 border-amber-400 text-amber-800 dark:text-amber-300"
              : "bg-gray-50 dark:bg-gray-700/60 border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:bg-amber-50"
          }`}
        >
          <Flag className="w-3.5 h-3.5" />
          <span>{flaggedQuestions[currentIdx] ? "Ditandai Ragu" : "Tandai Ragu"}</span>
        </button>
      </div>

      {/* Progress */}
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 font-bold text-sm">
          <HelpCircle className="w-5 h-5" />
          <span>
            Pertanyaan {currentIdx + 1} dari {quizzes.length} ({answeredCount}{" "}
            terjawab)
          </span>
        </div>
        <div className="w-28 bg-gray-100 dark:bg-gray-700 h-2 rounded-full overflow-hidden">
          <div
            className="bg-blue-600 h-full transition-all duration-300"
            style={{ width: `${(answeredCount / quizzes.length) * 100}%` }}
          />
        </div>
      </div>

      <h3 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white leading-relaxed">
        {currentQuiz.question}
      </h3>

      {/* Options */}
      <div className="space-y-3">
        {currentQuiz.options.map((option, idx) => {
          const showPracticeFeedback = mode === "practice" && isAnswered;
          return (
            <button
              key={idx}
              type="button"
              disabled={showPracticeFeedback}
              onClick={() => handleSelectOption(idx)}
              className={`w-full text-left p-4 rounded-xl border-2 transition flex items-center justify-between ${
                showPracticeFeedback
                  ? idx === currentQuiz.correctOption
                    ? "bg-green-50 dark:bg-green-900/30 border-green-500 text-green-700 dark:text-green-400"
                    : selectedOption === idx
                      ? "bg-red-50 dark:bg-red-900/30 border-red-500 text-red-700 dark:text-red-400"
                      : "bg-white dark:bg-gray-700 border-gray-200 dark:border-gray-600 text-gray-400 dark:text-gray-500"
                  : selectedOption === idx
                    ? "bg-blue-50 dark:bg-blue-900/30 border-blue-600 text-blue-700 dark:text-blue-400"
                    : "bg-white dark:bg-gray-700 border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:border-blue-200 dark:hover:border-blue-500 hover:bg-gray-50 dark:hover:bg-gray-600"
              }`}
            >
              <span className="font-medium">{option}</span>
              {showPracticeFeedback && idx === currentQuiz.correctOption && (
                <CheckCircle2 className="w-5 h-5 shrink-0" />
              )}
              {showPracticeFeedback &&
                selectedOption === idx &&
                idx !== currentQuiz.correctOption && (
                  <XCircle className="w-5 h-5 shrink-0" />
                )}
            </button>
          );
        })}
      </div>

      {/* Explanation (Practice mode only) */}
      {mode === "practice" && isAnswered && currentQuiz.explanation && (
        <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-100 dark:border-blue-800 flex gap-3">
          <AlertCircle className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
          <div className="text-sm text-gray-600 dark:text-gray-300 italic flex-1">
            <span className="font-bold text-gray-800 dark:text-white not-italic block mb-1">
              Penjelasan:
            </span>
            {currentQuiz.explanation}
            <div className="mt-3 not-italic">
              <button
                type="button"
                onClick={() => askAiAboutQuestion(currentQuiz, selectedOption)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-bold text-xs hover:bg-indigo-700 transition"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Tanya AI tentang soal ini</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Navigation & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <button
          type="button"
          disabled={currentIdx === 0}
          onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600 text-xs font-bold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-40 transition"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Sebelumnya</span>
        </button>

        <div className="flex items-center gap-2.5">
          {mode === "practice" ? (
            !isAnswered ? (
              <button
                type="button"
                onClick={handleCheckPracticeAnswer}
                disabled={selectedOption === null}
                className="bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 px-8 py-2.5 rounded-xl font-bold text-sm hover:bg-gray-800 dark:hover:bg-white transition disabled:opacity-50"
              >
                Periksa Jawaban
              </button>
            ) : (
              <button
                type="button"
                onClick={handleNextOrFinish}
                className="bg-blue-600 text-white px-8 py-2.5 rounded-xl font-bold text-sm hover:bg-blue-700 transition flex items-center gap-2"
              >
                {currentIdx + 1 === quizzes.length ? "Lihat Hasil" : "Lanjut"}
                <ChevronRight className="w-4 h-4" />
              </button>
            )
          ) : (
            <>
              {currentIdx + 1 < quizzes.length && (
                <button
                  type="button"
                  onClick={() => setCurrentIdx((i) => i + 1)}
                  className="bg-blue-600 text-white px-6 py-2.5 rounded-xl font-bold text-sm hover:bg-blue-700 transition flex items-center gap-1.5"
                >
                  <span>Berikutnya</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => finishQuiz(selectedAnswers)}
                className="bg-red-600 text-white px-6 py-2.5 rounded-xl font-bold text-sm hover:bg-red-700 transition shadow-sm"
              >
                Selesai & Kumpulkan ({answeredCount}/{quizzes.length})
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

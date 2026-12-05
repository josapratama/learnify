"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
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
  Trophy,
  XCircle,
  Printer,
} from "lucide-react";
import {
  formatCountdown,
  projectSkdScore,
  SKD_MAX_POINTS,
  type SkdSubtest,
} from "@/lib/quiz-utils";
import { scoreTryout, tryoutTotalPoints } from "@/lib/tryout";

export interface TryoutQuestion {
  id: string;
  subtest: SkdSubtest;
  lessonTitle: string;
  question: string;
  /** Opsi sudah diacak server-side */
  options: string[];
  /** Indeks kunci jawaban pada urutan tampil */
  correctOption: number;
  /** Bobot per opsi pada urutan tampil (kosong = benar 5 / salah 0) */
  optionScores: number[];
  /** optionMap[indeksTampil] = indeks asli di database */
  optionMap: number[];
  explanation: string | null;
}

export interface TryoutHistoryItem {
  id: string;
  createdAt: string;
  twkCorrect: number;
  twkTotal: number;
  tiuCorrect: number;
  tiuTotal: number;
  tkpPoints: number;
  tkpMaxPoints: number;
  durationSeconds: number;
  totalPoints: number;
}

export interface LeaderboardRow {
  rank: number;
  name: string;
  points: number;
  isMe: boolean;
}

export interface MyRankInfo {
  rank: number;
  totalParticipants: number;
  points: number;
  percentile: number | null;
}

interface Props {
  questions: TryoutQuestion[];
  isLoggedIn: boolean;
  history: TryoutHistoryItem[];
  leaderboard: LeaderboardRow[];
  myRank: MyRankInfo | null;
}

type SaveStatus = "idle" | "saving" | "saved" | "error" | "guest";

export default function TryoutCpnsClient({
  questions,
  isLoggedIn,
  history: initialHistory,
  leaderboard,
  myRank,
}: Props) {
  const totalSeconds = Math.max(300, questions.length * 60);
  const [currentIdx, setCurrentIdx] = useState(0);
  // Jawaban disimpan sebagai indeks TAMPIL; dipetakan ke indeks asli saat dihitung/disimpan.
  const [answers, setAnswers] = useState<(number | null)[]>(() =>
    questions.map(() => null),
  );
  const [flagged, setFlagged] = useState<boolean[]>(() =>
    questions.map(() => false),
  );
  const [timeLeft, setTimeLeft] = useState(totalSeconds);
  const [finished, setFinished] = useState(false);
  const [showReview, setShowReview] = useState(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [history, setHistory] = useState(initialHistory);
  const finishedRef = useRef(false);

  const finish = useCallback(
    async (finalAnswers: (number | null)[], remaining: number) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      setFinished(true);

      if (!isLoggedIn) {
        setSaveStatus("guest");
        return;
      }
      setSaveStatus("saving");
      try {
        const payload: Record<string, number | null> = {};
        questions.forEach((q, i) => {
          const shown = finalAnswers[i];
          payload[q.id] = shown === null ? null : q.optionMap[shown];
        });
        const res = await fetch("/api/tryout/attempts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            answers: payload,
            questionIds: questions.map((q) => q.id),
            durationSeconds: totalSeconds - remaining,
          }),
        });
        if (!res.ok) throw new Error("save failed");
        const saved = await res.json();
        setHistory((prev) => [
          {
            ...saved,
            createdAt: saved.createdAt,
            totalPoints: tryoutTotalPoints(saved),
          },
          ...prev,
        ]);
        setSaveStatus("saved");
      } catch {
        setSaveStatus("error");
      }
    },
    [isLoggedIn, questions, totalSeconds],
  );

  useEffect(() => {
    if (finished || questions.length === 0) return;
    if (timeLeft <= 0) {
      finish(answers, 0);
      return;
    }
    const id = setInterval(() => setTimeLeft((t) => t - 1), 1000);
    return () => clearInterval(id);
  }, [finished, questions.length, timeLeft, finish, answers]);

  const result = useMemo(() => {
    const scoring = questions.map((q) => ({
      id: q.id,
      subtest: q.subtest,
      correctOption: q.correctOption,
      optionScores: q.optionScores,
    }));
    const ans: Record<string, number | null> = {};
    questions.forEach((q, i) => {
      ans[q.id] = answers[i];
    });
    return scoreTryout(scoring, ans);
  }, [questions, answers]);

  if (questions.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-900 rounded-3xl border border-gray-100 dark:border-gray-800 p-10 text-center text-sm text-gray-500">
        Soal tryout CPNS belum tersedia di database.
      </div>
    );
  }

  if (finished) {
    const overallPct = Math.round(
      (result.totalCorrect / questions.length) * 100,
    );
    const subtests: {
      key: SkdSubtest;
      label: string;
      detail: string;
      earned: number;
      max: number;
    }[] = [
      {
        key: "TWK",
        label: "TWK",
        detail: `${result.twkCorrect}/${result.twkTotal} benar`,
        earned: result.twkCorrect * 5,
        max: result.twkTotal * 5,
      },
      {
        key: "TIU",
        label: "TIU",
        detail: `${result.tiuCorrect}/${result.tiuTotal} benar`,
        earned: result.tiuCorrect * 5,
        max: result.tiuTotal * 5,
      },
      {
        key: "TKP",
        label: "TKP",
        detail: `${result.tkpPoints}/${result.tkpMaxPoints} poin`,
        earned: result.tkpPoints,
        max: result.tkpMaxPoints,
      },
    ];

    return (
      <div className="space-y-6">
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
                {result.totalCorrect}/{questions.length} ({overallPct}%)
              </strong>{" "}
              · Waktu terpakai: {formatCountdown(totalSeconds - timeLeft)}
            </p>
            <p className="text-xs font-semibold">
              {saveStatus === "saving" && (
                <span className="text-gray-400">Menyimpan hasil...</span>
              )}
              {saveStatus === "saved" && (
                <span className="text-emerald-600">
                  Hasil tersimpan di riwayat tryout kamu.
                </span>
              )}
              {saveStatus === "error" && (
                <span className="text-red-500">
                  Hasil gagal disimpan. Periksa koneksi lalu ulangi tryout.
                </span>
              )}
              {saveStatus === "guest" && (
                <span className="text-amber-600">
                  <Link href="/login" className="underline">
                    Masuk
                  </Link>{" "}
                  agar hasil tersimpan dan masuk papan peringkat.
                </span>
              )}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {subtests.map((s) => {
              const proj = projectSkdScore(s.key, s.earned, s.max);
              return (
                <div
                  key={s.key}
                  className="p-5 rounded-2xl bg-gray-50 dark:bg-gray-800/70 border border-gray-100 dark:border-gray-700"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-black uppercase tracking-wider text-blue-600 dark:text-blue-400">
                      {s.label}
                    </span>
                    <span className="text-[11px] font-bold text-gray-400">
                      PG: {proj.passingGrade}
                    </span>
                  </div>
                  <p className="text-xl font-black text-gray-900 dark:text-white">
                    {s.detail}
                  </p>
                  <p
                    className={`text-xs font-bold mt-2 ${
                      proj.passed ? "text-emerald-600" : "text-red-500"
                    }`}
                  >
                    Proyeksi paket 110 soal: {proj.projectedPoints}/
                    {SKD_MAX_POINTS[s.key]} —{" "}
                    {proj.passed ? "di atas PG" : "di bawah PG"}
                  </p>
                </div>
              );
            })}
          </div>
          <p className="text-[11px] text-gray-400 text-center">
            Tryout ini berisi {questions.length} soal, lebih sedikit dari paket
            resmi 110 soal. Proyeksi hanyalah perkiraan: persentase poinmu
            diskalakan ke skor maksimum resmi (TWK 150, TIU 175, TKP 225).
          </p>

          <div className="flex flex-wrap justify-center gap-3 print:hidden">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 font-bold text-sm hover:bg-gray-800 dark:hover:bg-white transition"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak / Simpan PDF Rapor</span>
            </button>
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
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 text-white font-bold text-sm hover:bg-blue-700 transition"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Ulangi Tryout (soal diacak ulang)</span>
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
                            <XCircle className="w-3.5 h-3.5" />{" "}
                            {userAns === null ? "Tidak dijawab" : "Kurang Tepat"}
                          </>
                        )}
                      </span>
                    </div>
                    <p className="font-bold text-sm sm:text-base text-gray-900 dark:text-white mb-3">
                      {q.question}
                    </p>
                    {userAns !== null && !isCorrect && (
                      <p className="text-xs font-semibold text-red-600 dark:text-red-300 mb-1">
                        Jawabanmu: {q.options[userAns]}
                        {q.optionScores.length > 0 &&
                          ` (${q.optionScores[userAns]} poin)`}
                      </p>
                    )}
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

        <RankAndHistory
          history={history}
          leaderboard={leaderboard}
          myRank={myRank}
        />
      </div>
    );
  }

  const current = questions[currentIdx];
  const answeredCount = answers.filter((a) => a !== null).length;

  return (
    <div className="space-y-6">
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
              onClick={() => finish(answers, timeLeft)}
              className="px-6 py-2.5 rounded-xl bg-red-600 text-white text-sm font-bold hover:bg-red-700 transition"
            >
              Selesai & Kumpulkan ({answeredCount}/{questions.length})
            </button>
          </div>
        </div>
      </div>

      <RankAndHistory
        history={history}
        leaderboard={leaderboard}
        myRank={myRank}
      />
    </div>
  );
}

function RankAndHistory({
  history,
  leaderboard,
  myRank,
}: {
  history: TryoutHistoryItem[];
  leaderboard: LeaderboardRow[];
  myRank: MyRankInfo | null;
}) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="bg-white dark:bg-gray-900 rounded-3xl border border-gray-100 dark:border-gray-800 p-6 shadow-xs">
        <h3 className="text-sm font-black text-gray-900 dark:text-white flex items-center gap-2 mb-1">
          <Trophy className="w-4 h-4 text-amber-500" />
          Papan Peringkat Tryout
        </h3>
        {myRank && (
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
            Peringkatmu: #{myRank.rank} dari {myRank.totalParticipants} peserta
            ({myRank.points} poin
            {myRank.percentile !== null &&
              `, mengungguli ${myRank.percentile}% peserta lain`}
            )
          </p>
        )}
        {leaderboard.length === 0 ? (
          <p className="text-xs text-gray-400 italic">
            Belum ada peserta yang menyelesaikan tryout.
          </p>
        ) : (
          <ol className="space-y-1.5">
            {leaderboard.map((row) => (
              <li
                key={`${row.rank}-${row.name}`}
                className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs ${
                  row.isMe
                    ? "bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 font-bold"
                    : "bg-gray-50 dark:bg-gray-800/50"
                }`}
              >
                <span className="text-gray-900 dark:text-white">
                  {row.rank}. {row.name}
                  {row.isMe && " (Kamu)"}
                </span>
                <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                  {row.points} poin
                </span>
              </li>
            ))}
          </ol>
        )}
        <p className="text-[10px] text-gray-400 mt-3">
          Poin = (benar TWK + benar TIU) × 5 + poin TKP; dihitung server dari
          percobaan terbaik tiap peserta.
        </p>
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-3xl border border-gray-100 dark:border-gray-800 p-6 shadow-xs space-y-4">
        <h3 className="text-sm font-black text-gray-900 dark:text-white">
          Riwayat &amp; Tren Skor Tryout Kamu
        </h3>
        {history.length >= 2 && (() => {
          const chartItems = [...history.slice(0, 8)].reverse();
          const maxPts = Math.max(1, ...chartItems.map((c) => c.totalPoints));
          return (
            <div className="p-3.5 rounded-2xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800">
              <p className="text-[11px] font-bold text-gray-500 dark:text-gray-400 mb-2">
                Tren Poin ({chartItems.length} percobaan terakhir)
              </p>
              <div className="flex items-end gap-2 h-24 pt-2">
                {chartItems.map((item, idx) => {
                  const pct = Math.max(12, Math.round((item.totalPoints / maxPts) * 100));
                  return (
                    <div
                      key={item.id}
                      title={`Percobaan #${idx + 1}: ${item.totalPoints} poin`}
                      className="flex-1 flex flex-col items-center justify-end h-full gap-1"
                    >
                      <span className="text-[10px] font-mono font-bold text-blue-600 dark:text-blue-400">
                        {item.totalPoints}
                      </span>
                      <div
                        className="w-full max-w-[28px] rounded-t-lg bg-linear-to-t from-blue-600 to-indigo-400 transition-all"
                        style={{ height: `${pct}%` }}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}
        {history.length === 0 ? (
          <p className="text-xs text-gray-400 italic">
            Belum ada riwayat. Selesaikan tryout setelah masuk untuk menyimpan
            hasilnya.
          </p>
        ) : (
          <ul className="space-y-1.5">
            {history.slice(0, 8).map((h) => (
              <li
                key={h.id}
                className="flex items-center justify-between px-3 py-2 rounded-xl bg-gray-50 dark:bg-gray-800/50 text-xs"
              >
                <span className="text-gray-500 dark:text-gray-400">
                  {new Date(h.createdAt).toLocaleDateString("id-ID", {
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
                <span className="text-gray-700 dark:text-gray-300">
                  TWK {h.twkCorrect}/{h.twkTotal} · TIU {h.tiuCorrect}/
                  {h.tiuTotal} · TKP {h.tkpPoints}/{h.tkpMaxPoints}
                </span>
                <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                  {h.totalPoints}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

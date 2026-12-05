"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Layers,
  RotateCcw,
  RefreshCw,
  Sparkles,
} from "lucide-react";

export interface FlashcardItem {
  id: string;
  deck: string;
  front: string;
  back: string;
  hint?: string;
}

const FLASHCARD_DECKS: FlashcardItem[] = [
  // CPNS TWK
  {
    id: "twk-1",
    deck: "CPNS TWK — UUD & Pancasila",
    front: "Pasal berapa dalam UUD 1945 yang mengatur tentang Hak & Kewajiban Bela Negara?",
    back: "Pasal 27 ayat (3) UUD 1945: 'Setiap warga negara berhak dan wajib ikut serta dalam upaya pembelaan negara.'",
    hint: "Bab X tentang Warga Negara dan Penduduk",
  },
  {
    id: "twk-2",
    deck: "CPNS TWK — UUD & Pancasila",
    front: "Apa perbedaan kedudukan Pancasila sebagai Dasar Negara vs Pandangan Hidup Bangsa?",
    back: "Dasar Negara = sumber dari segala sumber hukum & penyelenggaraan negara (yuridis-konstitusional). Pandangan Hidup = pedoman sikap & perilaku sehari-hari masyarakat.",
  },
  {
    id: "twk-3",
    deck: "CPNS TWK — UUD & Pancasila",
    front: "Sebutkan isi Pasal 30 ayat (1) UUD 1945 tentang Pertahanan & Keamanan!",
    back: "Tiap-tiap warga negara berhak dan wajib ikut serta dalam usaha pertahanan dan keamanan negara (Sishankamrata: TNI & Polri kekuatan utama, rakyat kekuatan pendukung).",
  },
  {
    id: "twk-4",
    deck: "CPNS TWK — UUD & Pancasila",
    front: "Kapan Sumpah Pemuda diikrarkan dan apa 3 inti ikrarnya?",
    back: "28 Oktober 1928 (Kongres Pemuda II): Satu tanah air Indonesia, satu bangsa Indonesia, dan menjunjung bahasa persatuan bahasa Indonesia.",
  },
  // CPNS TIU
  {
    id: "tiu-1",
    deck: "CPNS TIU — Verbal & Rumus Cepat",
    front: "Sinonim & Antonim dari kata 'EPILOG' adalah...",
    back: "Sinonim: Penutup / Bagian akhir. Antonim: Prolog (Pembuka).",
  },
  {
    id: "tiu-2",
    deck: "CPNS TIU — Verbal & Rumus Cepat",
    front: "Rumus cepat waktu bertemu (berlawanan arah) untuk jarak S dengan kecepatan v1 dan v2?",
    back: "t_bertemu = S / (v1 + v2). Jika menyusul (searah): t_menyusul = selisih jarak / (v_cepat - v_lambat).",
  },
  {
    id: "tiu-3",
    deck: "CPNS TIU — Verbal & Rumus Cepat",
    front: "Negasi dari pernyataan kuantor 'Semua ASN wajib berintegritas' adalah...",
    back: "'Ada / Beberapa ASN yang tidak berintegritas' (ingkaran 'Semua P' adalah 'Ada yang bukan P').",
  },
  // IT & Coding
  {
    id: "it-1",
    deck: "IT — Linux, SQL & Git",
    front: "Perintah Git untuk membatalkan commit terakhir secara aman di branch publik tanpa menulis ulang riwayat?",
    back: "git revert <commit-hash> (membuat commit baru yang membalikkan perubahan, bukan git reset --hard).",
  },
  {
    id: "it-2",
    deck: "IT — Linux, SQL & Git",
    front: "Perbedaan WHERE dan HAVING dalam query SQL?",
    back: "WHERE memfilter baris sebelum GROUP BY; HAVING memfilter kelompok (group) setelah GROUP BY / fungsi agregat (COUNT, SUM, AVG).",
  },
  {
    id: "it-3",
    deck: "IT — Linux, SQL & Git",
    front: "Arti izin file Linux `chmod 755 script.sh`?",
    back: "Owner: rwx (7 = baca+tulis+eksekusi), Group: r-x (5 = baca+eksekusi), Others: r-x (5 = baca+eksekusi).",
  },
];

const STORAGE_KEY = "learnify:flashcards-mastered";

export default function FlashcardClient() {
  const decks = useMemo(
    () => ["Semua Deck", ...Array.from(new Set(FLASHCARD_DECKS.map((c) => c.deck)))],
    [],
  );
  const [selectedDeck, setSelectedDeck] = useState("Semua Deck");
  const [queue, setQueue] = useState<FlashcardItem[]>(FLASHCARD_DECKS);
  const [flipped, setFlipped] = useState(false);
  const [masteredIds, setMasteredIds] = useState<string[]>([]);

  useEffect(() => {
    let localIds: string[] = [];
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          localIds = parsed;
          setMasteredIds(parsed);
        }
      }
    } catch {}

    fetch("/api/flashcards/progress")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.masteredIds)) {
          const merged = Array.from(new Set([...localIds, ...data.masteredIds]));
          setMasteredIds(merged);
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
          } catch {}
        }
      })
      .catch(() => {});
  }, []);

  const persistMastered = (next: string[]) => {
    setMasteredIds(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {}
    fetch("/api/flashcards/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ masteredIds: next }),
    }).catch(() => {});
  };

  const handleSelectDeck = (deck: string) => {
    setSelectedDeck(deck);
    const filtered =
      deck === "Semua Deck"
        ? FLASHCARD_DECKS
        : FLASHCARD_DECKS.filter((c) => c.deck === deck);
    setQueue(filtered);
    setFlipped(false);
  };

  const currentCard = queue[0] ?? null;

  const handleKnown = () => {
    if (!currentCard) return;
    if (!masteredIds.includes(currentCard.id)) {
      persistMastered([...masteredIds, currentCard.id]);
    }
    setQueue((prev) => prev.slice(1));
    setFlipped(false);
  };

  const handleRepeat = () => {
    if (!currentCard) return;
    if (masteredIds.includes(currentCard.id)) {
      persistMastered(masteredIds.filter((id) => id !== currentCard.id));
    }
    setQueue((prev) => {
      const [first, ...rest] = prev;
      return [...rest, first];
    });
    setFlipped(false);
  };

  const handleResetSession = () => {
    handleSelectDeck(selectedDeck);
  };

  const handleResetProgress = () => {
    persistMastered([]);
    handleSelectDeck(selectedDeck);
  };

  const masteredInDeck = FLASHCARD_DECKS.filter(
    (c) =>
      (selectedDeck === "Semua Deck" || c.deck === selectedDeck) &&
      masteredIds.includes(c.id),
  ).length;
  const totalInDeck =
    selectedDeck === "Semua Deck"
      ? FLASHCARD_DECKS.length
      : FLASHCARD_DECKS.filter((c) => c.deck === selectedDeck).length;

  return (
    <div className="space-y-6">
      {/* Deck Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-gray-900 p-4 rounded-2xl border border-gray-100 dark:border-gray-800">
        <div className="flex flex-wrap gap-2">
          {decks.map((deck) => (
            <button
              key={deck}
              type="button"
              onClick={() => handleSelectDeck(deck)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                selectedDeck === deck
                  ? "bg-blue-600 text-white shadow-sm"
                  : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700"
              }`}
            >
              {deck}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
            Dikuasai: {masteredInDeck}/{totalInDeck}
          </span>
          <button
            type="button"
            onClick={handleResetProgress}
            className="text-xs font-bold text-gray-500 hover:text-red-500 transition"
          >
            Reset Progress
          </button>
        </div>
      </div>

      {/* Active Flashcard */}
      {currentCard ? (
        <div className="space-y-5">
          <div className="flex items-center justify-between text-xs font-bold text-gray-500 dark:text-gray-400 px-1">
            <span className="inline-flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-blue-500" />
              {currentCard.deck}
            </span>
            <span>Sisa antrian sesi: {queue.length} kartu</span>
          </div>

          <button
            type="button"
            onClick={() => setFlipped((f) => !f)}
            className="w-full min-h-[260px] bg-white dark:bg-gray-900 rounded-3xl border-2 border-gray-100 dark:border-gray-800 hover:border-blue-300 dark:hover:border-blue-700 shadow-sm p-8 sm:p-10 text-center flex flex-col items-center justify-center gap-4 transition cursor-pointer"
          >
            <span
              className={`text-[11px] font-black uppercase tracking-widest px-3 py-1 rounded-full ${
                flipped
                  ? "bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300"
                  : "bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300"
              }`}
            >
              {flipped ? "Jawaban / Konsep" : "Pertanyaan (Klik untuk balik)"}
            </span>

            <p className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white leading-relaxed max-w-2xl">
              {flipped ? currentCard.back : currentCard.front}
            </p>

            {!flipped && currentCard.hint && (
              <p className="text-xs text-gray-400 dark:text-gray-500 italic">
                Petunjuk: {currentCard.hint}
              </p>
            )}
          </button>

          <div className="flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={handleRepeat}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300 font-bold text-sm hover:bg-amber-200 dark:hover:bg-amber-900/50 transition"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Ulangi Lagi</span>
            </button>
            <button
              type="button"
              onClick={handleKnown}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 text-white font-bold text-sm hover:bg-emerald-700 transition shadow-sm"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Sudah Paham</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-900 rounded-3xl border border-gray-100 dark:border-gray-800 p-10 text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 flex items-center justify-center mx-auto">
            <Sparkles className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-black text-gray-900 dark:text-white">
            Semua Kartu di Deck Ini Selesai!
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Total dikuasai: {masteredInDeck}/{totalInDeck} kartu.
          </p>
          <button
            type="button"
            onClick={handleResetSession}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 text-white font-bold text-sm hover:bg-blue-700 transition"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Ulangi Sesi Deck Ini</span>
          </button>
        </div>
      )}
    </div>
  );
}

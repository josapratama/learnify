"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Layers,
  Plus,
  RotateCcw,
  RefreshCw,
  Sparkles,
  Trash2,
} from "lucide-react";
import { isDue, nextReview, MAX_BOX } from "@/lib/srs";

export interface FlashcardCard {
  id: string;
  deck: string;
  front: string;
  back: string;
  hint?: string;
  canDelete?: boolean;
}

interface ReviewInfo {
  box: number;
  dueAt: string;
}

const DUE_DECK = "Jatuh Tempo Hari Ini";
const ALL_DECK = "Semua Deck";

export default function FlashcardClient({
  cards: initialCards,
  isLoggedIn,
  canCreatePublic,
}: {
  cards: FlashcardCard[];
  isLoggedIn: boolean;
  canCreatePublic: boolean;
}) {
  const [cards, setCards] = useState(initialCards);
  const [reviews, setReviews] = useState<Record<string, ReviewInfo>>({});
  const [loaded, setLoaded] = useState(!isLoggedIn);
  const [selectedDeck, setSelectedDeck] = useState(DUE_DECK);
  const [queue, setQueue] = useState<FlashcardCard[]>([]);
  const [flipped, setFlipped] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ deck: "", front: "", back: "", hint: "" });
  const [formError, setFormError] = useState("");

  // Muat jadwal review dari server
  useEffect(() => {
    if (!isLoggedIn) return;
    fetch("/api/flashcards/progress")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.reviews)) {
          const map: Record<string, ReviewInfo> = {};
          for (const r of data.reviews) {
            map[r.cardId] = { box: r.box, dueAt: r.dueAt };
          }
          setReviews(map);
        }
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, [isLoggedIn]);

  const deckNames = useMemo(
    () => [DUE_DECK, ALL_DECK, ...Array.from(new Set(cards.map((c) => c.deck)))],
    [cards],
  );

  const isStudyable = (c: FlashcardCard) => {
    const r = reviews[c.id];
    return !r || isDue(r.dueAt);
  };
  const isDueReview = (c: FlashcardCard) => {
    const r = reviews[c.id];
    return Boolean(r) && isDue(r.dueAt);
  };

  const buildQueue = (deck: string) => {
    if (deck === DUE_DECK) return cards.filter(isDueReview);
    if (deck === ALL_DECK) return cards.filter(isStudyable);
    return cards.filter((c) => c.deck === deck && isStudyable(c));
  };

  // Bangun ulang antrian saat deck berganti atau data selesai dimuat
  useEffect(() => {
    if (!loaded) return;
    setQueue(buildQueue(selectedDeck));
    setFlipped(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDeck, loaded]);

  const currentCard = queue[0] ?? null;
  const dueCount = cards.filter(isDueReview).length;
  const masteredCount = cards.filter((c) => (reviews[c.id]?.box ?? 0) >= 4).length;

  const grade = (known: boolean) => {
    if (!currentCard) return;
    const prevBox = reviews[currentCard.id]?.box ?? 0;
    const { box, dueAt } = nextReview(prevBox, known);
    setReviews((prev) => ({
      ...prev,
      [currentCard.id]: { box, dueAt: dueAt.toISOString() },
    }));
    if (isLoggedIn) {
      fetch("/api/flashcards/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cardId: currentCard.id, known }),
      }).catch(() => {});
    }
    setQueue((prev) => {
      const [first, ...rest] = prev;
      // "Ulangi" -> kartu kembali ke akhir antrian sesi ini
      return known ? rest : [...rest, first];
    });
    setFlipped(false);
  };

  const handleResetProgress = async () => {
    setReviews({});
    if (isLoggedIn) {
      await fetch("/api/flashcards/progress", { method: "DELETE" }).catch(() => {});
    }
    setQueue(
      selectedDeck === DUE_DECK
        ? []
        : cards.filter((c) => selectedDeck === ALL_DECK || c.deck === selectedDeck),
    );
    setFlipped(false);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    const res = await fetch("/api/flashcards", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      setFormError(data?.error || "Gagal menyimpan kartu");
      return;
    }
    setCards((prev) => [...prev, { ...data, canDelete: true }]);
    setForm({ deck: form.deck, front: "", back: "", hint: "" });
  };

  const handleDelete = async (card: FlashcardCard) => {
    if (!window.confirm("Hapus kartu ini?")) return;
    const res = await fetch(`/api/flashcards?id=${encodeURIComponent(card.id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setCards((prev) => prev.filter((c) => c.id !== card.id));
      setQueue((prev) => prev.filter((c) => c.id !== card.id));
      setFlipped(false);
    }
  };

  const deckStat = (deck: string) => {
    const list =
      deck === DUE_DECK
        ? cards.filter(isDueReview)
        : deck === ALL_DECK
          ? cards
          : cards.filter((c) => c.deck === deck);
    return list.length;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-gray-900 p-4 rounded-2xl border border-gray-100 dark:border-gray-800">
        <div className="flex flex-wrap gap-2">
          {deckNames.map((deck) => (
            <button
              key={deck}
              type="button"
              onClick={() => setSelectedDeck(deck)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                selectedDeck === deck
                  ? "bg-blue-600 text-white shadow-sm"
                  : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700"
              }`}
            >
              {deck} ({deckStat(deck)})
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs font-bold text-amber-600 dark:text-amber-400">
            Jatuh tempo: {dueCount}
          </span>
          <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
            Dikuasai: {masteredCount}/{cards.length}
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

      {!isLoggedIn && (
        <p className="text-xs text-amber-600 dark:text-amber-400 px-1">
          Kamu belum masuk, jadwal ulang hanya berlaku selama halaman ini terbuka.
          Masuk agar jadwal tersimpan.
        </p>
      )}

      {!loaded ? (
        <p className="text-sm text-gray-400 text-center py-10">Memuat jadwal...</p>
      ) : currentCard ? (
        <div className="space-y-5">
          <div className="flex items-center justify-between text-xs font-bold text-gray-500 dark:text-gray-400 px-1">
            <span className="inline-flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-blue-500" />
              {currentCard.deck}
              <span className="ml-1 px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800 text-[10px]">
                Box {reviews[currentCard.id]?.box ?? 0}/{MAX_BOX}
              </span>
            </span>
            <span className="inline-flex items-center gap-3">
              <span>Sisa antrian sesi: {queue.length} kartu</span>
              {currentCard.canDelete && (
                <button
                  type="button"
                  onClick={() => handleDelete(currentCard)}
                  className="inline-flex items-center gap-1 text-red-500 hover:text-red-600"
                  title="Hapus kartu ini"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </span>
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

            <p className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white leading-relaxed max-w-2xl whitespace-pre-line">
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
              onClick={() => grade(false)}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300 font-bold text-sm hover:bg-amber-200 dark:hover:bg-amber-900/50 transition"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Ulangi Lagi</span>
            </button>
            <button
              type="button"
              onClick={() => grade(true)}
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
            {selectedDeck === DUE_DECK
              ? "Tidak ada kartu yang jatuh tempo"
              : "Semua kartu di deck ini sudah dipelajari!"}
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Kartu yang sudah dipelajari akan muncul lagi sesuai jadwal ulang.
            {selectedDeck === DUE_DECK &&
              " Pilih “Semua Deck” untuk mempelajari kartu baru."}
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedDeck(selectedDeck === DUE_DECK ? ALL_DECK : selectedDeck);
              setQueue(buildQueue(selectedDeck === DUE_DECK ? ALL_DECK : selectedDeck));
            }}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 text-white font-bold text-sm hover:bg-blue-700 transition"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Muat Ulang Antrian</span>
          </button>
        </div>
      )}

      {canCreatePublic && (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-5">
          <button
            type="button"
            onClick={() => setShowForm((s) => !s)}
            className="inline-flex items-center gap-2 text-sm font-bold text-blue-600 dark:text-blue-400"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Kartu Publik (Instruktur)</span>
          </button>
          {showForm && (
            <form onSubmit={handleCreate} className="mt-4 space-y-3">
              <input
                value={form.deck}
                onChange={(e) => setForm({ ...form, deck: e.target.value })}
                placeholder="Nama deck, mis. CPNS TWK — Sejarah"
                required
                className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent text-sm"
              />
              <textarea
                value={form.front}
                onChange={(e) => setForm({ ...form, front: e.target.value })}
                placeholder="Pertanyaan (sisi depan)"
                required
                rows={2}
                className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent text-sm"
              />
              <textarea
                value={form.back}
                onChange={(e) => setForm({ ...form, back: e.target.value })}
                placeholder="Jawaban (sisi belakang)"
                required
                rows={3}
                className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent text-sm"
              />
              <input
                value={form.hint}
                onChange={(e) => setForm({ ...form, hint: e.target.value })}
                placeholder="Petunjuk (opsional)"
                className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-transparent text-sm"
              />
              {formError && <p className="text-xs text-red-500">{formError}</p>}
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 transition"
              >
                Simpan Kartu
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}

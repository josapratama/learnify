export interface BuiltinFlashcard {
  id: string;
  deck: string;
  front: string;
  back: string;
  hint?: string;
}

/** Kartu bawaan. Kartu tambahan (instruktur/pengguna) disimpan di tabel Flashcard. */
export const BUILTIN_FLASHCARDS: BuiltinFlashcard[] = [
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

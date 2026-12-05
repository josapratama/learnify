import { PrismaClient, User } from "@prisma/client";

export interface CpnsLessonInput {
  title: string;
  slug: string;
  contentType?: "article" | "quiz";
  isPreview?: boolean;
  bodyText: string;
}

export interface CpnsQuizInput {
  question: string;
  options: string[];
  correctOption: number;
  optionScores?: number[];
  explanation: string;
}

export interface CpnsSectionInput {
  title: string;
  lessons: CpnsLessonInput[];
  quizzes?: {
    lessonSlug: string;
    items: CpnsQuizInput[];
  };
}

export interface CpnsCourseInput {
  title: string;
  slug: string;
  description: string;
  price: number;
  category: string;
  level: string;
  sections: CpnsSectionInput[];
}

export const CPNS_COURSES: CpnsCourseInput[] = [
  {
    title: "CPNS TWK Masterclass: Wawasan Kebangsaan, Pancasila & UUD 1945",
    slug: "cpns-twk-lengkap",
    description:
      "Materi lengkap Tes Wawasan Kebangsaan (TWK) SKD CPNS: Pancasila, UUD 1945, Bhinneka Tunggal Ika, NKRI, Nasionalisme, Integritas, Bela Negara, Sejarah, dan Bahasa Indonesia beserta latihan soal HOTS.",
    price: 0,
    category: "CPNS & ASN",
    level: "beginner",
    sections: [
      {
        title: "Modul 1: Pilar Negara — Pancasila & UUD 1945",
        lessons: [
          {
            title: "Pancasila: Sejarah Perumusan, Kedudukan & Pengamalan Sila 1–5",
            slug: "cpns-twk-pancasila-pengamalan",
            isPreview: true,
            bodyText: `# Pancasila: Sejarah, Kedudukan & Pengamalan Sila 1–5

Dalam ujian **SKD CPNS (TWK)**, soal Pancasila tidak lagi sekadar menghafal bunyi sila, melainkan **implementasi nilai Pancasila dalam studi kasus ASN dan kehidupan bermasyarakat (HOTS)**.

---

## 1. Sejarah Singkat Perumusan Pancasila
- **BPUPKI (29 Mei – 1 Juni 1945):** Sidang pertama membahas dasar negara. Tokoh yang menyampaikan gagasan adalah Moh. Yamin (29 Mei), Soepomo (31 Mei), dan Ir. Soekarno (1 Juni 1945 — pertama kali memperkenalkan istilah *Pancasila*).
- **Piagam Jakarta (22 Juni 1945):** Disusun oleh Panitia Sembilan; sila pertama berbunyi *"Ketuhanan dengan kewajiban menjalankan syariat Islam bagi pemeluk-pemeluknya"*.
- **Pengesahan PPKI (18 Agustus 1945):** Demi persatuan nasional, tujuh kata pada sila pertama diubah menjadi **"Ketuhanan Yang Maha Esa"**.

---

## 2. Kedudukan Pancasila
| Kedudukan | Makna Kunci |
|---|---|
| **Dasar Negara** | Sumber dari segala sumber hukum di Indonesia (tertuang di Pembukaan UUD 1945 alinea ke-4) |
| **Pandangan Hidup Bangsa** | Pedoman sikap dan perilaku sehari-hari warga negara |
| **Ideologi Terbuka** | Nilai dasar tetap, namun nilai instrumental dan praksis dapat mengikuti perkembangan zaman |

---

## 3. Membedakan Pengamalan Sila ke-2 vs Sila ke-5 (Sering Keluar!)
Banyak peserta tertukar antara **Kemanusiaan (Sila 2)** dan **Keadilan Sosial (Sila 5)**:

| Sila | Fokus Utama | Contoh Kasus di Soal TWK |
|---|---|---|
| **Sila 1** | Kebebasan beragama & toleransi iman | Tidak memaksakan agama, menghormati hari besar agama lain |
| **Sila 2** | Martabat manusia, empati & HAM | Menolong korban bencana, tidak merundung, anti-perbudakan |
| **Sila 3** | Persatuan, cinta tanah air & rela berkorban | Memakai produk dalam negeri, mendahulukan kepentingan bangsa di atas golongan |
| **Sila 4** | Musyawarah mufakat & demokrasi | Menghargai hasil rapat meski berbeda pendapat, tidak memaksakan kehendak |
| **Sila 5** | Pemerataan, hak-kewajiban & keadilan ekonomi/hukum | Tidak bergaya hidup mewah, menjaga fasilitas umum, melayani antrean tanpa pilih kasih |

---

## 4. Contoh Soal & Pembahasan Cepat
> **Soal:** Seorang pejabat daerah menolak proyek pribadi milik kerabatnya karena tidak memenuhi standar lelang terbuka dan tetap memilih vendor terbaik demi kepentingan masyarakat luas. Sikap ini mencerminkan pengamalan utama...
>
> **Pembahasan:** Menolak KKN demi pemerataan kesempatan usaha yang adil dan melayani hak publik secara objektif mencerminkan **Sila ke-5 (Keadilan Sosial)** serta nilai **Integritas**.`,
          },
          {
            title: "UUD 1945: Pembukaan, Amandemen & Sistem Lembaga Negara",
            slug: "cpns-twk-uud-1945-lembaga",
            bodyText: `# UUD 1945: Pembukaan, Amandemen & Lembaga Negara

Penguasaan **UUD NRI Tahun 1945** mencakup makna setiap alinea Pembukaan, pokok-pokok perubahan (Amandemen I–IV), serta pembagian wewenang lembaga negara (*checks and balances*).

---

## 1. Makna 4 Alinea Pembukaan UUD 1945 (Tidak Boleh Diubah!)
1. **Alinea I:** Dalil objektif bahwa penjajahan tidak sesuai perikemanusiaan dan perikeadilan; serta dalil subjektif aspirasi kemerdekaan.
2. **Alinea II:** Kemerdekaan adalah jembatan menuju negara yang merdeka, bersatu, berdaulat, adil, dan makmur.
3. **Alinea III:** Pengakuan nilai religius bahwa kemerdekaan adalah berkat rahmat Allah Yang Maha Kuasa.
4. **Alinea IV:** Tujuan negara (melindungi segenap bangsa, memajukan kesejahteraan umum, mencerdaskan kehidupan bangsa, ikut melaksanakan ketertiban dunia) serta dasar negara Pancasila.

---

## 2. Ringkasan Amandemen UUD 1945 (1999–2002)
- **Amandemen I (1999):** Pembatasan kekuasaan Presiden (maksimal 2 periode masing-masing 5 tahun) dan penguatan fungsi legislasi DPR.
- **Amandemen II (2000):** Otonomi daerah (Pasal 18), penguatan HAM (Pasal 28A–28J), serta atribut negara (bendera, bahasa, lambang, lagu kebangsaan).
- **Amandemen III (2001):** Penegasan negara hukum (Pasal 1 ayat 3), pemilihan Presiden/Wapres langsung oleh rakyat, pembentukan **DPD**, **MK**, dan **KY**.
- **Amandemen IV (2002):** Penghapusan DPA, kewajiban anggaran pendidikan minimal **20% APBN/APBD** (Pasal 31 ayat 4), serta perekonomian nasional (Pasal 33).

---

## 3. Wewenang Lembaga Negara Kunci
| Lembaga | Wewenang Utama yang Sering Diujikan |
|---|---|
| **MPR** | Mengubah & menetapkan UUD, melantik Presiden/Wapres |
| **DPR** | Legislasi, anggaran, pengawasan (hak interpelasi, angket, menyatakan pendapat) |
| **DPD** | Mengajukan & membahas RUU terkait otonomi daerah, perimbangan keuangan pusat-daerah |
| **MK** | Menguji UU terhadap UUD (*judicial review*), memutus sengketa hasil Pemilu, membubarkan parpol |
| **MA** | Mengadili pada tingkat kasasi & menguji peraturan di bawah UU terhadap UU |
| **BPK** | Memeriksa pengelolaan dan tanggung jawab keuangan negara |`,
          },
        ],
      },
      {
        title: "Modul 2: Nasionalisme, Integritas, Bela Negara & Bhinneka Tunggal Ika",
        lessons: [
          {
            title: "Nasionalisme, Bhinneka Tunggal Ika & Bela Negara",
            slug: "cpns-twk-nasionalisme-bela-negara",
            bodyText: `# Nasionalisme, Bhinneka Tunggal Ika & Bela Negara

Ketiga topik ini adalah inti **TWK karakter kebangsaan** untuk menguji apakah calon ASN memiliki loyalitas terhadap NKRI dan mampu merawat keberagaman.

---

## 1. Nasionalisme vs Chauvinisme
- **Nasionalisme:** Cinta tanah air yang sehat, bangga terhadap budaya dan produk bangsa sendiri, namun tetap menghormati kedaulatan dan martabat bangsa lain.
- **Chauvinisme (Salah/Negatif):** Mengagung-agungkan bangsa sendiri secara membabi buta dan merendahkan bangsa lain (bertentangan dengan Sila ke-2 dan Pembukaan UUD 1945).

---

## 2. Bhinneka Tunggal Ika & Wawasan Nusantara
- Semboyan diambil dari **Kitab Sutasoma** karya **Mpu Tantular**.
- **Prinsip:** Berbeda-beda suku, agama, ras, dan antargolongan (*SARA*), tetapi tetap satu tujuan nasional.
- **Ancaman terhadap Persatuan:**
  - *Etnosentrisme:* Menganggap suku/budaya sendiri paling unggul.
  - *Primordialisme sempit:* Fanatisme berlebihan terhadap daerah/kelompok asal.
  - *Separatisme:* Upaya memisahkan diri dari NKRI.

---

## 3. Bela Negara (Pasal 27 Ayat 3 UUD 1945 & UU No. 23 Tahun 2019)
Setiap warga negara berhak dan wajib ikut serta dalam upaya pembelaan negara. **5 Nilai Dasar Bela Negara:**
1. Cinta tanah air.
2. Sadar berbangsa dan bernegara.
3. Setia pada Pancasila sebagai ideologi negara.
4. Rela berkorban untuk bangsa dan negara.
5. Kemampuan awal bela negara (jasmani dan rohani).

> **Contoh Bela Negara Non-Militer untuk ASN/Warga:** Melawan disinformasi/hoaks, membayar pajak tepat waktu, menjaga kerukunan lingkungan, berprestasi mengharumkan nama bangsa, dan bekerja profesional sesuai bidang.`,
          },
          {
            title: "Integritas Anti-Korupsi & Nilai Dasar ASN (BerAKHLAK)",
            slug: "cpns-twk-integritas-berakhlak",
            bodyText: `# Integritas Anti-Korupsi & Core Values ASN BerAKHLAK

Soal TWK modern sering memadukan konsep **Integritas (KPK)** dengan studi kasus keseharian ASN.

---

## 1. 9 Nilai Integritas Antikorupsi (KPK)
Dikelompokkan menjadi 3 bagian agar mudah diingat:
- **Inti:** **Jujur, Disiplin, Tanggung Jawab**.
- **Etos Kerja:** **Kerja Keras, Sederhana, Mandiri**.
- **Sikap:** **Adil, Berani, Peduli**.

---

## 2. Perbedaan Gratifikasi, Suap & Pemerasan
| Istilah | Ciri Kunci | Hukum |
|---|---|---|
| **Gratifikasi** | Pemberian tanpa kesepakatan awal terkait jabatan | Wajib lapor ke KPK maks. **30 hari kerja** |
| **Suap** | Ada kesepakatan transaksional (*meeting of minds*) agar pejabat berbuat/tidak berbuat sesuatu | Pidana bagi pemberi & penerima |
| **Pemerasan** | Pejabat memaksa pihak lain memberi sesuatu dengan menyalahgunakan kekuasaan | Pidana berat bagi pejabat pemeras |

---

## 3. Core Values ASN: BerAKHLAK
1. **Berorientasi Pelayanan** — ramah, cekatan, solutif, dapat diandalkan.
2. **Akuntabel** — jujur, bertanggung jawab, cermat, disiplin, tidak menyalahgunakan wewenang.
3. **Kompeten** — terus belajar dan meningkatkan kapabilitas.
4. **Harmonis** — menghargai perbedaan latar belakang dan suka menolong.
5. **Loyal** — memegang teguh ideologi Pancasila, UUD 1945, dan setia kepada NKRI serta menjaga rahasia jabatan.
6. **Adaptif** — cepat menyesuaikan diri menghadapi perubahan dan inovasi teknologi.
7. **Kolaboratif** — terbuka bekerja sama lintas instansi demi nilai tambah bersama.`,
          },
        ],
      },
      {
        title: "Modul 3: Sejarah Kebangsaan & Bahasa Indonesia Baku",
        lessons: [
          {
            title: "Sejarah Pergerakan Nasional hingga Reformasi",
            slug: "cpns-twk-sejarah-pergerakan",
            bodyText: `# Garis Waktu Sejarah Kebangsaan Indonesia

Memahami alur sebab-akibat sejarah jauh lebih efektif daripada sekadar menghafal tahun.

---

## 1. Tonggak Pergerakan Nasional
- **20 Mei 1908 — Budi Utomo:** Dipelopori dr. Sutomo & dr. Wahidin Sudirohusodo (Hari Kebangkitan Nasional).
- **1911/1912 — Sarekat Dagang Islam / Sarekat Islam:** Organisasi massa ekonomi-politik berskala luas pertama.
- **25 Desember 1912 — Indische Partij:** Tiga Serangkai (Douwes Dekker, Tjipto Mangoenkoesoemo, Ki Hajar Dewantara) — organisasi politik pertama yang terang-terangan menuntut kemerdekaan.
- **28 Oktober 1928 — Sumpah Pemuda (Kongres Pemuda II):** Menegaskan satu tanah air, satu bangsa, dan menjunjung bahasa persatuan Bahasa Indonesia; lagu *Indonesia Raya* karya W.R. Supratman diperdengarkan pertama kali.

---

## 2. Menjelang & Pasca Proklamasi
- **16 Agustus 1945 — Peristiwa Rengasdengklok:** Golongan muda (Sukarni, Wikana, Chaerul Saleh) mendesak Soekarno-Hatta segera memproklamasikan kemerdekaan tanpa campur tangan Jepang.
- **17 Agustus 1945:** Proklamasi Kemerdekaan di Jl. Pegangsaan Timur No. 56 Jakarta; naskah diketik oleh **Sayuti Melik**.
- **Perundingan Diplomatik:** Linggarjati (1946), Renville (1948), Roem-Royen (1949), dan **Konferensi Meja Bundar / KMB (27 Desember 1949)** yang mengakhiri pengakuan kedaulatan Belanda.
- **5 Juli 1959 — Dekrit Presiden:** Kembali ke UUD 1945 dan membubarkan Konstituante.`,
          },
          {
            title: "Bahasa Indonesia: Kalimat Efektif, Ide Pokok & EYD V",
            slug: "cpns-twk-bahasa-indonesia-eyd",
            bodyText: `# Bahasa Indonesia SKD CPNS: Ide Pokok, Kalimat Efektif & EYD V

Dalam TWK, rata-rata terdapat **4–6 soal Bahasa Indonesia** yang menuntut ketelitian membaca cepat.

---

## 1. Trik Menemukan Ide Pokok / Gagasan Utama
- **Paragraf Deduktif:** Ide pokok di kalimat pertama (kalimat berikutnya menjelaskan/memberi contoh).
- **Paragraf Induktif:** Ide pokok di kalimat terakhir (sering ditandai kata *oleh karena itu, jadi, dengan demikian*).
- **Kata Kunci:** Kalimat utama bersifat **umum** dan dapat berdiri sendiri tanpa kata rujukan (*hal ini, tersebut, mereka*).

---

## 2. Syarat Kalimat Efektif (Paling Sering Diujikan!)
1. **Memiliki Subjek (S) dan Predikat (P) yang jelas:**
   - *Salah:* "Bagi seluruh peserta diharap membawa kartu ujian." (Subjek hilang karena kata depan *Bagi*)
   - *Benar:* "Seluruh peserta diharap membawa kartu ujian."
2. **Hemat Kata (Tidak Pleonasme):**
   - *Salah:* "Para hadirin sekalian", "saling tolong-menolong", "naik ke atas", "agar supaya".
   - *Benar:* "Hadirin", "tolong-menolong", "naik", "agar".
3. **Kesejajaran Bentuk (Paralelisme):**
   - *Salah:* "Tugas ASN adalah **melayani** publik, **mengelola** anggaran, dan **pengawasan** proyek."
   - *Benar:* "Tugas ASN adalah **melayani** publik, **mengelola** anggaran, dan **mengawasi** proyek."

---

## 3. Penulisan Baku EYD V yang Sering Menjebak
| Tidak Baku | Baku (KBBI/EYD V) |
|---|---|
| analisa, aktifitas, apotik | **analisis, aktivitas, apotek** |
| ijin, jadual, kwalitas | **izin, jadwal, kualitas** |
| merubah, nasehat, praktek | **mengubah, nasihat, praktik** |
| resiko, sistim, tehnik | **risiko, sistem, teknik** |`,
          },
        ],
      },
      {
        title: "Modul 4: Tryout & Kuis Evaluasi TWK CPNS",
        lessons: [
          {
            title: "Kuis Evaluasi TWK HOTS + Pembahasan Lengkap",
            slug: "kuis-akhir-cpns-twk",
            contentType: "quiz",
            bodyText: `# Panduan Tryout & Evaluasi TWK CPNS

Anda telah mempelajari seluruh pilar TWK: **Pancasila, UUD 1945, Bhinneka Tunggal Ika, NKRI, Nasionalisme, Integritas, Bela Negara, Sejarah, dan Bahasa Indonesia**.

---

## Checklist Kesiapan TWK
- [x] Membedakan pengamalan Sila ke-1 hingga Sila ke-5 dalam studi kasus ASN
- [x] Menguasai wewenang MPR, DPR, DPD, MA, MK, dan BPK pasca-amandemen
- [x] Membedakan gratifikasi, suap, dan pemerasan
- [x] Mengidentifikasi kalimat efektif dan penulisan kata baku EYD V

> **Target Passing Grade SKD TWK:** Minimal **65** dari nilai maksimal 150 (30 soal × 5 poin). Usahakan akurasi > 80% dengan waktu rata-rata 45–50 detik per soal.`,
          },
        ],
        quizzes: {
          lessonSlug: "kuis-akhir-cpns-twk",
          items: [
            {
              question:
                "Dalam rapat penyusunan program desa, usulan Andi tidak terpilih. Namun Andi tetap aktif membantu pelaksanaan program hasil mufakat tersebut dengan penuh tanggung jawab. Sikap Andi mencerminkan pengamalan Pancasila sila ke-...",
              options: ["Sila ke-2", "Sila ke-3", "Sila ke-4", "Sila ke-5"],
              correctOption: 2,
              explanation:
                "Menerima dan melaksanakan hasil keputusan musyawarah mufakat dengan itikad baik adalah butir utama Sila ke-4.",
            },
            {
              question:
                "Lembaga negara yang berwenang menguji Undang-Undang terhadap UUD 1945 (judicial review) sekaligus memutus perselisihan hasil pemilu adalah...",
              options: ["Mahkamah Agung", "Mahkamah Konstitusi", "Komisi Yudisial", "MPR"],
              correctOption: 1,
              explanation:
                "Sesuai Pasal 24C UUD 1945, Mahkamah Konstitusi berwenang menguji UU terhadap UUD dan memutus sengketa hasil Pemilu.",
            },
            {
              question:
                "Seorang ASN menerima parsel bernilai Rp2.500.000 dari vendor pengadaan tanpa kesepakatan sebelumnya. Agar terhindar dari pidana gratifikasi, langkah yang tepat sesuai UU KPK adalah...",
              options: [
                "Membagikannya ke rekan sekantor",
                "Melaporkan penerimaan tersebut kepada KPK paling lambat 30 hari kerja",
                "Menyimpannya di gudang kantor selama 1 tahun",
                "Menjualnya lalu menyumbangkan uangnya tanpa laporan",
              ],
              correctOption: 1,
              explanation:
                "Pasal 12C UU Tipikor mewajibkan penerima gratifikasi melapor ke KPK paling lambat 30 hari kerja sejak tanggal diterima.",
            },
            {
              question:
                "Manakah di antara kalimat berikut yang merupakan kalimat efektif dan baku sesuai kaidah EYD V?",
              options: [
                "Bagi seluruh peserta ujian dimohon agar supaya segera memasuki ruangan.",
                "Seluruh peserta ujian dimohon segera memasuki ruangan.",
                "Para hadirin sekalian dimohon untuk duduk di kursi masing-masing.",
                "Dia merubah jadwal analisa resiko proyek secara mendadak.",
              ],
              correctOption: 1,
              explanation:
                "Pilihan B memiliki subjek dan predikat jelas serta bebas dari kata mubazir ('bagi', 'agar supaya', 'para hadirin sekalian') dan kata tidak baku ('merubah/analisa/resiko').",
            },
            {
              question:
                "Menganggap suku atau budaya daerah sendiri paling unggul dan meremehkan budaya daerah lain merupakan sikap yang bertentangan dengan Bhinneka Tunggal Ika dan disebut...",
              options: ["Patriotisme", "Etnosentrisme", "Nasionalisme", "Kosmopolitanisme"],
              correctOption: 1,
              explanation:
                "Etnosentrisme adalah penilaian terhadap kebudayaan lain dengan standar budaya sendiri sambil menganggap budayanya paling superior.",
            },
          ],
        },
      },
    ],
  },
  {
    title: "CPNS TIU Masterclass: Verbal, Numerik & Penalaran Logis",
    slug: "cpns-tiu-lengkap",
    description:
      "Kuasai Tes Intelegensia Umum (TIU) SKD CPNS: Analogi, Silogisme, Penalaran Analitis, Trik Hitung Cepat, Deret Angka, Perbandingan, Aritmetika Sosial, dan Figural dengan metode penyelesaian cepat.",
    price: 0,
    category: "CPNS & ASN",
    level: "intermediate",
    sections: [
      {
        title: "Modul 1: Kemampuan Verbal — Analogi, Silogisme & Analitis",
        lessons: [
          {
            title: "Analogi Kata & Jembatan Kalimat yang Tepat",
            slug: "cpns-tiu-verbal-analogi",
            isPreview: true,
            bodyText: `# Kemampuan Verbal: Analogi Kata (Metode Jembatan Kalimat)

Soal analogi menguji kemampuan menemukan **hubungan logis yang persis sama** antara dua pasang kata.

---

## Langkah Emas 3 Detik
1. Buat **kalimat penghubung** yang spesifik untuk pasangan kata di soal.
2. Pastikan **urutan kata** (kiri → kanan) tidak terbalik!
3. Uji kalimat yang sama ke seluruh pilihan jawaban.

---

## Pola Hubungan Analogi yang Sering Muncul
| Jenis Hubungan | Contoh Soal | Jembatan Kalimat |
|---|---|---|
| **Alat & Profesi** | \`STETOSKOP : DOKTER = KUAS : PELUKIS\` | A adalah alat utama yang digunakan oleh B |
| **Bahan & Produk** | \`KEDELAI : TEMPE = GANDUM : ROTI\` | A diolah menjadi B |
| **Sebab & Akibat** | \`ANTIGEN : IMUNITAS = LATIHAN : PRESTASI\` | A memicu terbentuknya B |
| **Sinonim / Antonim** | \`BONAFIDE : TERPERCAYA = EVOKASI : PENGGUGAH\` | A bersinonim dengan B |
| **Tingkatan / Intensitas** | \`GERIMIS : BADAI = HANGAT : MENDIDIH\` | A adalah intensitas ringan dari B |

---

## Kesalahan Umum (Common Pitfalls)
- Terbalik arah hubungan: \`KAYU : MEJA\` tidak sama dengan \`ROTI : TEPUNG\` (arahnya terbalik!).
- Membuat kalimat terlalu umum seperti *"A berhubungan dengan B"* sehingga semua opsi terlihat benar.`,
          },
          {
            title: "Silogisme, Logika Proposisi & Penalaran Analitis",
            slug: "cpns-tiu-silogisme-analitis",
            bodyText: `# Silogisme & Penalaran Analitis

Soal **Silogisme** menuntut kesimpulan yang **100% sah secara logika**, bukan berdasarkan asumsi atau pengetahuan umum di luar premis.

---

## 1. Aturan Wajib Silogisme
- **Modus Ponens:** Jika $P \\rightarrow Q$, dan $P$ terjadi, maka kesimpulan sah adalah **$Q$**.
- **Modus Tollens:** Jika $P \\rightarrow Q$, dan $\\neg Q$ (bukan $Q$), maka kesimpulan sah adalah **$\\neg P$**.
- **Silogisme Hipotetis:** Jika $P \\rightarrow Q$ dan $Q \\rightarrow R$, maka **$P \\rightarrow R$**.
- **Negasi Kalimat Berkuantor:**
  - Ingkaran dari *"Semua A adalah B"* adalah **"Ada/Sebagian A yang bukan B"** (Bukan *"Semua A bukan B"*!).
  - Kombinasi premis **"Semua..." + "Sebagian..."** selalu menghasilkan kesimpulan **"Sebagian..."**.

---

## 2. Contoh Kasus Penarikan Kesimpulan
> **Premis 1:** Semua peserta SKD yang lolos passing grade mengikuti tes SKB.
> **Premis 2:** Sebagian peserta SKD dari instansi X tidak mengikuti tes SKB.
>
> **Analisis:** Gunakan Modus Tollens + aturan "Semua + Sebagian = Sebagian".
> **Kesimpulan Sah:** *Sebagian peserta SKD dari instansi X tidak lolos passing grade.*

---

## 3. Strategi Soal Analitis (Urutan Duduk / Jadwal)
- Gunakan simbol singkat: \`A > B\` (lebih tinggi/dulu), \`A - B\` (bersebelahan), \`[1][2][3][4][5]\` (slot meja/kursi).
- Mulai dari syarat yang paling **pasti/kaku** (misal *"C duduk di ujung kiri"*), baru masukkan syarat relatif.`,
          },
        ],
      },
      {
        title: "Modul 2: Kemampuan Numerik & Berhitung Cepat",
        lessons: [
          {
            title: "Trik Hitung Cepat, Pecahan Istimewa & Aritmetika Sosial",
            slug: "cpns-tiu-hitung-cepat-aritmetika",
            bodyText: `# Trik Hitung Cepat, Pecahan Istimewa & Aritmetika Sosial

Di ruang CAT BKN Anda **tidak boleh membawa kalkulator**. Menghafal pecahan istimewa memangkas waktu hitung dari 40 detik menjadi 5 detik!

---

## 1. Tabel Pecahan Istimewa Wajib Hafal
| Pecahan | Persen / Desimal |
|---|---|
| $1/2$ | $50\\% = 0.5$ |
| $1/3$ dan $2/3$ | $33.33\\%$ dan $66.67\\%$ |
| $1/4$ dan $3/4$ | $25\\%$ dan $75\\%$ |
| $1/5, 2/5, 3/5, 4/5$ | $20\\%, 40\\%, 60\\%, 80\\%$ |
| $1/6$ | $16.67\\%$ |
| $1/8$ dan $3/8$ | $12.5\\%$ dan $37.5\\%$ |

> **Contoh:** Hitung $37.5\\% \\times 640$. Cukup ubah menjadi $\\frac{3}{8} \\times 640 = 3 \\times 80 = 240$ dalam 3 detik!

---

## 2. Aljabar Cepat & Pendekatan Satuan
- Gunakan identitas **$a^2 - b^2 = (a + b)(a - b)$**. Misalnya $2025^2 - 2024^2 = (2025 + 2024)(1) = 4049$.
- Cek **digit terakhir (angka satuan)** untuk langsung mengeliminasi opsi ganda tanpa menghitung penuh.

---

## 3. Rumus Aritmetika Sosial (Untung, Rugi, Diskon Ganda)
- **Diskon Ganda** $d_1\\%$ lalu $d_2\\%$: Diskon total bukan $d_1 + d_2$, melainkan:
  $$D_{\\text{total}} = d_1 + d_2 - \\frac{d_1 \\cdot d_2}{100}$$
  *(Contoh: Diskon $50\\% + 20\\% = 50 + 20 - 10 = 60\\%$, bayar $40\\%$).*`,
          },
          {
            title: "Deret Angka, Perbandingan Senilai/Berbalik Nilai & Jarak-Kecepatan",
            slug: "cpns-tiu-deret-perbandingan",
            bodyText: `# Deret Angka, Perbandingan & Soal Cerita Kecepatan

---

## 1. Pola Deret Angka yang Sering Muncul
1. **Satu Larik:** Selisih konstan, selisih bertingkat (+2, +4, +6, +8), atau perkalian/kuadrat ($1, 4, 9, 16, 25$).
2. **Dua Larik (Lompat 1):** Cek suku ganjil ($U_1, U_3, U_5$) dan genap ($U_2, U_4, U_6$) secara terpisah.
3. **Fibonacci:** $U_n = U_{n-1} + U_{n-2}$ (misal $2, 3, 5, 8, 13, 21$).

---

## 2. Perbandingan Senilai vs Berbalik Nilai
| Tipe | Ciri Kasus | Rumus Cepat |
|---|---|---|
| **Senilai** | Makin banyak A → makin banyak B (bensin vs jarak) | $\\frac{A_1}{B_1} = \\frac{A_2}{B_2}$ |
| **Berbalik Nilai** | Makin banyak pekerja → makin singkat waktu | $A_1 \\times B_1 = A_2 \\times B_2$ |

> **Soal Berhenti di Tengah Jalan (Pekerja):** Jika proyek 30 hari oleh 12 pekerja sudah berjalan 10 hari lalu berhenti 5 hari, sisa waktu tinggal $30 - 10 - 5 = 15$ hari, sedangkan sisa beban kerja $20 \\times 12 = 240$ orang-hari. Pekerja dibutuhkan $= 240 / 15 = 16$ orang (**tambahan 4 pekerja**).

---

## 3. Jarak, Kecepatan & Waktu Berpapasan/Menyusul
- **Berpapasan (Berangkat Bersamaan):** $t = \\frac{\\text{Jarak Total}}{v_1 + v_2}$
- **Menyusul:** $t = \\frac{\\text{Selisih Jarak Awal}}{v_{\\text{pengejar}} - v_{\\text{terkejar}}}$`,
          },
        ],
      },
      {
        title: "Modul 3: Kemampuan Figural & Manajemen Waktu TIU",
        lessons: [
          {
            title: "Pola Figural (Rotasi, Pencerminan, Ketidaksamaan) & Strategi CAT",
            slug: "cpns-tiu-figural-strategi",
            bodyText: `# Menguasai Soal Figural & Strategi Manajemen Waktu TIU

Soal **Figural** menguji kecermatan visual melalui deret gambar, analogi gambar, dan memilih satu gambar yang berbeda (*odd one out*).

---

## Teknik 3 Elemen pada Soal Figural
Jangan memandang seluruh gambar sekaligus — pecah menjadi elemen kecil:
1. **Lacak Bentuk Utama:** Apakah berputar $45^\\circ$ / $90^\\circ$ searah jarum jam (CW) atau berlawanan (CCW)?
2. **Lacak Warna / Arsiran:** Apakah bergantian hitam–putih setiap langkah?
3. **Lacak Jumlah Sisi atau Titik:** Apakah bertambah (+1 sisi: segitiga → segiempat → segilima) atau berkurang?

---

## Strategi Manajemen Waktu TIU (35 Soal)
- **Putaran 1 (Menit 1–20):** Kerjakan soal cepat seperti **Analogi Kata**, **Deret Mudah**, dan **Figural Jelas** (target 20–30 detik/soal).
- **Putaran 2 (Menit 21–35):** Kerjakan **Silogisme**, **Perbandingan**, dan **Soal Cerita** yang membutuhkan coretan kertas buram.
- **Aturan 60 Detik:** Jika satu soal numerik buntu lebih dari 60 detik, tandai/skip dulu dan lanjut ke soal berikutnya — semua soal bernilai **+5** dan tidak ada pengurangan nilai jika salah!`,
          },
        ],
      },
      {
        title: "Modul 4: Tryout & Kuis Evaluasi TIU CPNS",
        lessons: [
          {
            title: "Kuis Evaluasi TIU (Verbal, Numerik & Logika) + Pembahasan",
            slug: "kuis-akhir-cpns-tiu",
            contentType: "quiz",
            bodyText: `# Panduan Tryout & Evaluasi TIU CPNS

Anda telah mempelajari seluruh materi **TIU SKD CPNS**: Analogi, Silogisme, Analitis, Pecahan Istimewa, Deret Angka, Perbandingan Berbalik Nilai, Kecepatan, dan Figural.

---

## Checklist Kesiapan TIU
- [x] Menguasai jembatan kalimat pada soal Analogi
- [x] Menguasai Modus Ponens, Modus Tollens, dan negasi kuantor
- [x] Menghafal pecahan istimewa ($1/8 = 12.5\\%$, $3/8 = 37.5\\%$, $1/3 = 33.33\\%$)
- [x] Membedakan perbandingan senilai dan berbalik nilai serta rumus berpapasan/menyusul

> **Target Passing Grade SKD TIU:** Minimal **80** dari nilai maksimal 175 (35 soal × 5 poin).`,
          },
        ],
        quizzes: {
          lessonSlug: "kuis-akhir-cpns-tiu",
          items: [
            {
              question: "KOMPOR : API = ... : ...",
              options: [
                "KIPAS : ANGIN",
                "LEMARI : BAJU",
                "KERTAS : BUKU",
                "HUJAN : PAYUNG",
              ],
              correctOption: 0,
              explanation:
                "Kompor berfungsi menghasilkan api; hubungan yang sepadan dan searah adalah Kipas menghasilkan angin.",
            },
            {
              question:
                "Semua pegawai yang disiplin mendapat tunjangan kinerja. Sebagian pegawai di Divisi A tidak mendapat tunjangan kinerja. Kesimpulan yang paling tepat adalah...",
              options: [
                "Semua pegawai di Divisi A tidak disiplin",
                "Sebagian pegawai di Divisi A tidak disiplin",
                "Semua pegawai yang mendapat tunjangan berasal dari Divisi A",
                "Tidak dapat ditarik kesimpulan",
              ],
              correctOption: 1,
              explanation:
                "Kombinasi premis 'Semua' + 'Sebagian' dengan Modus Tollens menghasilkan kesimpulan 'Sebagian pegawai di Divisi A tidak disiplin'.",
            },
            {
              question: "Berapakah hasil dari 37,5% × 320 + 25% × 160?",
              options: ["140", "160", "180", "200"],
              correctOption: 1,
              explanation:
                "37,5% = 3/8, sehingga (3/8 × 320) + (1/4 × 160) = 120 + 40 = 160.",
            },
            {
              question: "Tentukan angka berikutnya pada deret: 3, 5, 9, 17, 33, ...",
              options: ["49", "57", "65", "66"],
              correctOption: 2,
              explanation:
                "Selisih antar suku berurutan berlipat dua: +2, +4, +8, +16, sehingga berikutnya +32 → 33 + 32 = 65.",
            },
            {
              question:
                "Sebuah proyek ditargetkan selesai dalam 24 hari oleh 15 pekerja. Jika proyek harus dipercepat selesai dalam 18 hari, berapa tambahan pekerja yang dibutuhkan?",
              options: ["3 orang", "4 orang", "5 orang", "20 orang"],
              correctOption: 2,
              explanation:
                "Perbandingan berbalik nilai: 24 × 15 = 18 × P → P = 360 / 18 = 20 pekerja. Tambahan pekerja = 20 - 15 = 5 orang.",
            },
          ],
        },
      },
    ],
  },
  {
    title: "CPNS TKP, Strategi CAT BKN & Persiapan SKB",
    slug: "cpns-tkp-skb-lengkap",
    description:
      "Panduan lengkap menaklukkan Tes Karakteristik Pribadi (TKP) bernilai 1–5 per soal, strategi manajemen waktu 110 soal / 100 menit di sistem CAT BKN, serta persiapan SKB.",
    price: 0,
    category: "CPNS & ASN",
    level: "beginner",
    sections: [
      {
        title: "Modul 1: Membedah 6 Aspek Penilaian TKP (Skor 5)",
        lessons: [
          {
            title: "Pelayanan Publik, Jejaring Kerja & Sosial Budaya",
            slug: "cpns-tkp-pelayanan-jejaring-sosbud",
            isPreview: true,
            bodyText: `# Membedah TKP (Tes Karakteristik Pribadi): Skor 1 hingga 5

Berbeda dengan TWK dan TIU yang bernilai 5 atau 0, pada **45 soal TKP**, setiap pilihan jawaban bernilai **1 sampai 5** (tidak ada nilai 0!). Untuk menembus passing grade **166**, rata-rata skor Anda harus di atas **3,7–4,2 per soal**.

---

## 1. Pelayanan Publik (Kata Kunci: Solutif, Cepat, Ramah, Taat SOP)
- **Situasi:** Warga marah karena berkas kurang lengkap atau antrean panjang.
- **Cari Opsi Skor 5:** Tetap tenang dan sopan, mendengarkan keluhan, menjelaskan persyaratan secara jelas sesuai SOP, serta membantu mencari solusi tanpa melanggar aturan.
- **Hindari Opsi Skor Rendah:** Menyalahkan balik pemohon, melempar ke rekan lain, atau melanggar SOP demi "cepat selesai".

---

## 2. Jejaring Kerja (Kata Kunci: Sinergi, Terbuka, Kolaborasi)
- **Situasi:** Perbedaan pendapat dalam tim atau diminta bekerja sama dengan divisi baru.
- **Cari Opsi Skor 5:** Aktif menjalin komunikasi terbuka, menghargai masukan anggota tim, dan menyelaraskan target bersama.

---

## 3. Sosial Budaya (Kata Kunci: Toleran, Inklusif, Adil)
- **Situasi:** Ditempatkan di daerah dengan adat/bahasa berbeda atau menghadapi konflik SARA di lingkungan kerja.
- **Cari Opsi Skor 5:** Menghormati adat setempat, berkomunikasi netral dan inklusif, tidak diskriminatif dalam pelayanan publik.`,
          },
          {
            title: "TIK, Profesionalisme & Anti-Radikalisme",
            slug: "cpns-tkp-tik-profesional-antiradikalisme",
            bodyText: `# Aspek TIK, Profesionalisme & Anti-Radikalisme pada TKP

---

## 4. Teknologi Informasi & Komunikasi (TIK)
- **Situasi:** Kantor menerapkan sistem digital baru sementara rekan senior kesulitan beradaptasi.
- **Cari Opsi Skor 5:** Antusias mempelajari teknologi baru secara mandiri, menggunakannya untuk efisiensi kerja, dan bersedia membimbing rekan yang kesulitan.

---

## 5. Profesionalisme (Kata Kunci: Tanggung Jawab, Fokus Tugas, Tidak Mencampur Urusan Pribadi)
- **Situasi:** Ada urusan keluarga mendesak saat deadline laporan penting atau diajak rapat di luar jam kerja.
- **Cari Opsi Skor 5:** Memastikan tugas utama selesai tuntas tepat waktu/melakukan delegasi resmi yang terukur tanpa mengorbankan kualitas pelayanan publik.

---

## 6. Anti-Radikalisme (Bobot Penting di SKD!)
- **Situasi:** Melihat rekan kerja menyebarkan ujaran kebencian, intoleransi, atau ajakan menolak ideologi negara di grup kantor.
- **Cari Opsi Skor 5:** Bersikap tegas namun elegan: tidak ikut menyebarkan, mengklarifikasi/mengingatkan sesuai fakta dengan kepala dingin, atau melapor ke atasan/saluran resmi bila melanggar aturan ASN.`,
          },
        ],
      },
      {
        title: "Modul 2: Strategi CAT BKN & Persiapan SKB",
        lessons: [
          {
            title: "Manajemen Waktu 110 Soal / 100 Menit & Passing Grade SKD",
            slug: "cpns-strategi-cat-bkn",
            bodyText: `# Strategi Menaklukkan Sistem CAT BKN (110 Soal dalam 100 Menit)

Dalam ujian SKD CPNS, waktu adalah lawan utama. Total **110 soal** harus selesai dalam **100 menit** (~54 detik per soal).

---

## Komposisi & Pembagian Waktu Ideal
| Subtes | Jumlah Soal | Alokasi Waktu Ideal | Nilai Maksimal |
|---|---|---|---|
| **TKP** | 45 soal | **35 menit** (kerjakan saat fokus awal / atau setelah TWK) | 225 |
| **TWK** | 30 soal | **25 menit** (~50 detik/soal) | 150 |
| **TIU** | 35 soal | **40 menit** (butuh hitungan & coretan) | 175 |

---

## Aturan Taktis di Layar CAT
1. **Jangan pernah membiarkan satu soal pun kosong** di akhir waktu — tidak ada sistem minus!
2. **Jangan terpaku > 1 menit** pada satu soal hitungan TIU; lewati dulu, amankan poin mudah di TKP dan TWK, lalu kembali ke soal sulit di sisa waktu.
3. **Waspadai skor TKP maksimal:** Baca kata-kata penentu (*"tetap sesuai SOP"*, *"aktif mencari solusi"*, *"membimbing rekan"*), karena selisih skor 5 vs 4 sering ada pada **tindakan nyata + sikap positif**, bukan sekadar niat pasif.`,
          },
          {
            title: "Panduan Persiapan SKB (Seleksi Kompetensi Bidang)",
            slug: "cpns-persiapan-skb",
            bodyText: `# Persiapan SKB (Seleksi Kompetensi Bidang) — Bobot 60% Nilai Akhir!

Banyak peserta lolos SKD dengan nilai tinggi, namun gugur di **SKB** karena lengah. Ingat formula kelulusan akhir CPNS:
$$\\text{Nilai Akhir} = 40\\% \\text{ SKD} + 60\\% \\text{ SKB}$$

---

## Jenis Ujian SKB Berdasarkan Instansi
1. **SKB CAT BKN (100 soal / 90 menit):** Menguji kompetensi teknis sesuai **jabatan fungsional yang dilamar** (mengacu pada PermenPAN-RB jabatan terkait, UU terkait instansi, dan dasar keilmuan jurusan).
2. **SKB Non-CAT (Instansi Pusat/Kementerian Tertentu):** Dapat berupa Psikotes, Wawancara, Praktik Kerja / Komputer, atau Microteaching (khusus formasi Dosen/Guru).

---

## Langkah Persiapan SKB Paling Efektif
1. Unduh **kisi-kisi resmi PermenPAN-RB** untuk jabatan Anda serta peraturan perundangan terbaru instansi tujuan.
2. Pelajari istilah teknis, alur SOP pelayanan jabatan, dan studi kasus pemecahan masalah.
3. Untuk wawancara/microteaching, siapkan portofolio ringkas, kuasai profil visi-misi instansi, dan latih komunikasi terstruktur (metode **STAR**: *Situation, Task, Action, Result*).`,
          },
        ],
      },
      {
        title: "Modul 3: Tryout & Kuis Evaluasi TKP & Strategi SKD",
        lessons: [
          {
            title: "Kuis Latihan TKP & Strategi SKD + Pembahasan Skor Tertinggi",
            slug: "kuis-akhir-cpns-tkp",
            contentType: "quiz",
            bodyText: `# Panduan Latihan & Evaluasi TKP SKD CPNS

Pada evaluasi ini Anda akan menghadapi skenario situasi kerja ASN yang menguji aspek **Pelayanan Publik, Jejaring Kerja, TIK, Profesionalisme, dan Anti-Radikalisme**. Pilihlah jawaban yang paling menunjukkan **inisiatif solutif, integritas, dan kepatuhan SOP** (Skor 5).`,
          },
        ],
        quizzes: {
          lessonSlug: "kuis-akhir-cpns-tkp",
          items: [
            {
              question:
                "[Pelayanan Publik] Seorang warga lansia datang ke loket layanan dan kebingungan mengisi formulir online yang baru diterapkan kantor Anda, sementara antrean mulai menumpuk. Tindakan terbaik (Skor 5) adalah...",
              options: [
                "Memintanya pulang dan meminta bantuan cucunya di rumah",
                "Menjelaskan dengan ramah alur pengisian sambil memandunya langsung atau mengarahkan ke petugas pendamping khusus tanpa mengganggu SOP",
                "Langsung mengisi semua data pribadinya tanpa konfirmasi agar cepat selesai",
                "Memintanya menunggu sampai seluruh antrean lain selesai baru dilayani",
              ],
              correctOption: 1,
              optionScores: [2, 5, 3, 4],
              explanation:
                "Pilihan B menggabungkan empati pelayanan publik, solusi nyata bagi kelompok rentan/lansia, serta tetap mematuhi SOP dan ketertiban antrean.",
            },
            {
              question:
                "[TIK] Instansi Anda meluncurkan aplikasi pelaporan kerja baru. Banyak rekan kerja senior mengeluh kesulitan dan enggan menggunakannya. Sikap Anda yang paling tepat adalah...",
              options: [
                "Fokus mengerjakan laporan sendiri karena bukan tugas Anda mengajari mereka",
                "Mempelajari aplikasi tersebut hingga mahir, lalu membuat panduan singkat dan menawarkan bantuan mendampingi rekan yang kesulitan",
                "Ikut menggunakan cara manual agar kompak dengan rekan senior",
                "Melaporkan rekan yang lambat ke atasan agar diberi sanksi",
              ],
              correctOption: 1,
              optionScores: [3, 5, 2, 1],
              explanation:
                "Adaptif terhadap teknologi sekaligus kolaboratif membantu rekan kerja merupakan perilaku bernilai 5 pada aspek TIK dan Jejaring Kerja.",
            },
            {
              question:
                "[Profesionalisme] Saat Anda sedang menyelesaikan laporan pertanggungjawaban yang harus dikumpulkan 2 jam lagi, teman dekat Anda menelepon meminta diantar ke bengkel karena motornya mogok. Sikap terbaik adalah...",
              options: [
                "Langsung meninggalkan kantor tanpa izin demi solidaritas teman",
                "Meminta maaf dengan sopan bahwa Anda sedang menyelesaikan tenggat pekerjaan kantor yang mendesak, lalu membantu mencarikan bengkel panggilan/ojek online untuknya",
                "Mematikan ponsel agar tidak terganggu",
                "Menunda laporan kantor hingga besok",
              ],
              correctOption: 1,
              optionScores: [1, 5, 2, 3],
              explanation:
                "Menjaga komitmen tugas profesional kantor sambil tetap memberi solusi empatik tanpa meninggalkan tanggung jawab adalah sikap Skor 5.",
            },
            {
              question:
                "[Anti-Radikalisme] Di grup percakapan kerja, seorang rekan membagikan artikel bernada kebencian terhadap kelompok tertentu dan mengajak menolak aturan negara. Tindakan Anda yang paling tepat adalah...",
              options: [
                "Diam saja agar tidak terjadi perdebatan di grup",
                "Ikut berkomentar mendukung agar tidak dikucilkan",
                "Mengingatkan secara sopan dan objektif bahwa grup kerja harus netral serta berpegang pada nilai Pancasila dan kode etik ASN, lalu melapor ke atasan bila berlanjut",
                "Langsung keluar dari grup tanpa sepatah kata pun",
              ],
              correctOption: 2,
              optionScores: [2, 1, 5, 3],
              explanation:
                "Ketegasan menolak paham intoleran/radikal secara elegan dan sesuai prosedur kode etik ASN menunjukkan skor tertinggi pada aspek Anti-Radikalisme.",
            },
          ],
        },
      },
    ],
  },
];

export async function seedCpns(prisma: PrismaClient, instructor: User) {
  let createdCourses = 0;
  let createdLessons = 0;
  let createdQuizzes = 0;

  for (const c of CPNS_COURSES) {
    const existing = await prisma.course.findUnique({ where: { slug: c.slug } });
    if (existing) continue;

    const course = await prisma.course.create({
      data: {
        title: c.title,
        slug: c.slug,
        description: c.description,
        price: c.price,
        category: c.category,
        level: c.level,
        isPublished: true,
        instructorId: instructor.id,
      },
    });
    createdCourses++;

    let secOrder = 1;
    for (const sec of c.sections) {
      const section = await prisma.section.create({
        data: {
          title: sec.title,
          orderIndex: secOrder++,
          courseId: course.id,
        },
      });

      let lesOrder = 1;
      const slugToId = new Map<string, string>();
      for (const l of sec.lessons) {
        const createdLesson = await prisma.lesson.create({
          data: {
            title: l.title,
            slug: l.slug,
            contentType: l.contentType ?? "article",
            bodyText: l.bodyText,
            orderIndex: lesOrder++,
            isPreview: l.isPreview ?? false,
            sectionId: section.id,
          },
        });
        slugToId.set(l.slug, createdLesson.id);
        createdLessons++;
      }

      if (sec.quizzes) {
        const targetId = slugToId.get(sec.quizzes.lessonSlug);
        if (targetId) {
          await prisma.quiz.createMany({
            data: sec.quizzes.items.map((q) => ({
              question: q.question,
              options: q.options,
              correctOption: q.correctOption,
              optionScores: q.optionScores ?? [],
              explanation: q.explanation,
              lessonId: targetId,
            })),
          });
          createdQuizzes += sec.quizzes.items.length;
        }
      }
    }
  }

  console.log(
    `🎓 CPNS seeded: +${createdCourses} courses, +${createdLessons} lessons, +${createdQuizzes} quizzes`,
  );
}

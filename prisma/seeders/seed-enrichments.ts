import { PrismaClient } from "@prisma/client";

export interface EnrichmentLesson {
  title: string;
  slug: string;
  bodyText: string;
  contentType?: "article" | "quiz";
}

export interface EnrichmentQuiz {
  question: string;
  options: string[];
  correctOption: number;
  explanation: string;
}

export interface CourseEnrichment {
  courseSlug: string;
  sectionTitle: string;
  lessons: EnrichmentLesson[];
  quizTitle: string;
  quizSlug: string;
  quizIntro: string;
  quizzes: EnrichmentQuiz[];
}

function makeDetailedLesson(params: {
  heading: string;
  analogy: string;
  explanation: string;
  tableHeader?: [string, string, string];
  tableRows?: [string, string, string][];
  codeLang: string;
  codeTitle: string;
  code: string;
  pitfalls: string[];
  challenge: string;
  takeaways: string[];
}): string {
  const tableSection =
    params.tableHeader && params.tableRows
      ? `\n## Perbandingan & Pola Penggunaan\n\n| ${params.tableHeader.join(" | ")} |\n|---|---|\n${params.tableRows.map((r) => `| ${r.join(" | ")} |`).join("\n")}\n`
      : "";

  return `# ${params.heading}

${params.analogy}

---

## Konsep Inti & Penjelasan Mendalam

${params.explanation}
${tableSection}
---

## Contoh Implementasi: ${params.codeTitle}

\`\`\`${params.codeLang}
${params.code}
\`\`\`

### Penjelasan Alur Kode
1. Contoh di atas menunjukkan pola standar industri yang aman, mudah dibaca, dan dapat diuji (*testable*).
2. Perhatikan bagaimana pemisahan tanggung jawab (*separation of concerns*) dan penanganan kondisi batas (*edge cases*) diterapkan sejak awal.

---

## Kesalahan Umum yang Sering Terjadi (Common Pitfalls)

${params.pitfalls.map((p) => `- **Hindari:** ${p}`).join("\n")}

---

## Latihan Praktik Mandiri

> **Tantangan:** ${params.challenge}

---

## Ringkasan Poin Kunci

${params.takeaways.map((t) => `- ${t}`).join("\n")}
`;
}

function makeQuizGuide(
  courseName: string,
  objectives: string[],
  projectIdea: string,
): string {
  return `# Panduan Proyek Akhir & Kuis Evaluasi: ${courseName}

Selamat! Anda telah menyelesaikan seluruh modul materi pada kursus **${courseName}**. Sebelum mengerjakan kuis evaluasi akhir di bawah ini, pastikan Anda telah memahami poin-poin inti berikut dan mencoba mini-proyek penutupnya.

---

## Checklist Penguasaan Materi

${objectives.map((o) => `- [x] ${o}`).join("\n")}

---

## Tantangan Proyek Mini Penutup

> **Studi Kasus:** ${projectIdea}

### Langkah Pengerjaan Disarankan
1. Rancang struktur folder dan pecah masalah besar menjadi komponen atau fungsi kecil yang fokus pada satu tugas.
2. Terapkan validasi input, penanganan error yang informatif, serta kode yang bersih dan konsisten.
3. Uji skenario normal maupun skenario gagal (*edge cases*), lalu tinjau kembali performa dan keamanannya.

---

## Petunjuk Kuis Evaluasi

- Baca setiap pertanyaan beserta seluruh opsi jawaban dengan saksama.
- Setelah memilih jawaban, perhatikan **penjelasan pembahasan** untuk memperkuat pemahaman konseptual Anda.
- Nilai kuis yang lulus akan berkontribusi langsung pada **XP Leaderboard** serta syarat penerbitan **Sertifikat Kelulusan**.
`;
}

export const ENRICHMENTS: CourseEnrichment[] = [
  {
    courseSlug: "fullstack-nextjs-prisma",
    sectionTitle: "Modul Lanjutan: Caching, Testing & Observability",
    lessons: [
      {
        title: "Caching, Revalidasi & Optimasi Performa Next.js",
        slug: "caching-revalidasi-nextjs",
        bodyText: makeDetailedLesson({
          heading: "Caching, Revalidasi & Optimasi Performa di Next.js App Router",
          analogy:
            "Bayangkan aplikasi web seperti restoran cepat saji: menu yang sering dipesan disiapkan lebih dulu (*caching*), tetapi saat bahan habis atau harga berubah, dapur harus segera memperbarui papan menu (*revalidation*) agar pelanggan tidak mendapat informasi basi (*stale data*).",
          explanation:
            "Di Next.js App Router, rendering default memisahkan data statis yang bisa di-cache dan data dinamis per pengguna (seperti sesi login atau keranjang belanja). Memahami kapan menggunakan `force-dynamic`, `revalidatePath()`, dan `<Suspense>` streaming adalah kunci agar TTFB (*Time To First Byte*) tetap cepat meski query database kompleks.",
          tableHeader: ["Strategi", "Kapan Digunakan", "Dampak Performa"],
          tableRows: [
            ["`revalidatePath('/courses')`", "Setelah instruktur membuat/mengubah kursus", "Cache diperbarui on-demand tanpa rebuild"],
            ["`export const dynamic = 'force-dynamic'`", "Halaman personalisasi (Dashboard, Leaderboard)", "Data selalu segar tiap request"],
            ["`<Suspense fallback={...}>`", "Komponen analitik lambat di halaman utama", "UI kerangka tampil instan via streaming"],
          ],
          codeLang: "ts",
          codeTitle: "Mutasi Aman + On-Demand Revalidation",
          code: `import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";

export async function publishCourse(courseId: string, instructorId: string) {
  // Pastikan hanya pemilik kursus yang bisa mempublikasikan
  const course = await prisma.course.findFirst({
    where: { id: courseId, instructorId },
    select: { id: true, slug: true },
  });
  if (!course) throw new Error("Kursus tidak ditemukan atau akses ditolak");

  await prisma.course.update({
    where: { id: course.id },
    data: { isPublished: true },
  });

  // Segarkan katalog & halaman detail kursus secara instan
  revalidatePath("/courses");
  revalidatePath(\`/courses/\${course.slug}\`);
}`,
          pitfalls: [
            "Mengambil seluruh kolom tabel (`findMany()` tanpa `select`) pada Server Component lalu mengirimnya ke Client Component — ini membocorkan field sensitif seperti `password` dan membengkakkan payload JSON.",
            "Lupa memanggil `revalidatePath` setelah operasi `POST`/`PATCH`/`DELETE` sehingga UI menampilkan data lama.",
          ],
          challenge:
            "Buat Server Action untuk mengubah judul kursus lalu panggil `revalidatePath('/courses')` dan bungkus daftar review dengan `<Suspense>`.",
          takeaways: [
            "Gunakan `select` pada Prisma untuk membatasi data yang dikirim ke client.",
            "Gunakan `revalidatePath` untuk invalidasi cache setelah mutasi data.",
            "Manfaatkan `<Suspense>` agar query lambat tidak memblokir render awal halaman.",
          ],
        }),
      },
      {
        title: "Testing API Route & Keamanan Produksi",
        slug: "testing-keamanan-nextjs",
        bodyText: makeDetailedLesson({
          heading: "Testing API Route & Security Hardening Produksi",
          analogy:
            "Merilis aplikasi ke produksi tanpa autentikasi route dan verifikasi webhook ibarat membuka toko tanpa kunci pintu belakang — siapa pun bisa masuk dan mengubah catatan transaksi.",
          explanation:
            "Aplikasi Fullstack Next.js mengekspos API Route publik di `/api/*`. Setiap endpoint yang memodifikasi data wajib memverifikasi sesi JWT di server (`requireValidUser()`), memeriksa role kepemilikan, memvalidasi payload input, dan melakukan verifikasi tanda tangan kriptografi (HMAC/SHA-512) pada webhook pembayaran.",
          tableHeader: ["Lapisan Keamanan", "Target Perlindungan", "Implementasi"],
          tableRows: [
            ["Auth Guard", "Endpoint admin, instruktur & mutasi user", "`requireValidUser()` + cek `user.role`"],
            ["Webhook Signature", "Endpoint `/api/webhooks/midtrans` & `/payment`", "Bandingkan SHA-512 / HMAC dengan secret env"],
            ["Type Check Ketat", "Seluruh codebase sebelum rilis", "`tsc --noEmit` tanpa `ignoreBuildErrors`"],
          ],
          codeLang: "ts",
          codeTitle: "Guard Otorisasi & Penanganan Error Terstruktur",
          code: `import { NextResponse } from "next/server";
import { requireValidUser } from "@/lib/auth";

export async function PATCH(req: Request) {
  const user = await requireValidUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  if (!body?.userId) {
    return NextResponse.json({ error: "Payload tidak valid" }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}`,
          pitfalls: [
            "Menulis fallback secret seperti `process.env.JWT_SECRET || 'rahasia123'` di produksi — jika env lupa diisi, token dapat dipalsukan dengan mudah.",
            "Mengaktifkan `ignoreBuildErrors: true` di `next.config.ts` sehingga bug tipe lolos ke produksi.",
          ],
          challenge:
            "Tulis unit test untuk menguji fungsi otorisasi dan pastikan endpoint menolak request tanpa cookie `auth-token` dengan status `401`.",
          takeaways: [
            "Selalu bedakan status `401` (belum login) dan `403` (tidak punya hak akses).",
            "Simpan seluruh secret hanya di environment variable server tanpa prefix `NEXT_PUBLIC_`.",
            "Jalankan `tsc --noEmit` dan test otomatis sebelum membangun Docker image.",
          ],
        }),
      },
    ],
    quizTitle: "Kuis Evaluasi Akhir: Fullstack Next.js & Prisma",
    quizSlug: "kuis-akhir-nextjs-prisma",
    quizIntro: makeQuizGuide(
      "Fullstack Web Dev dengan Next.js & Prisma",
      [
        "Memahami perbedaan Server Components vs Client Components di App Router",
        "Mengelola skema relasional, query efisien (`select`), dan migrasi dengan Prisma ORM",
        "Menerapkan autentikasi JWT, otorisasi role, serta verifikasi webhook pembayaran",
        "Mengoptimalkan performa dengan `revalidatePath`, `<Suspense>`, dan Docker multi-stage",
      ],
      "Bangun mini-modul 'Course Bookmark & Rating' lengkap dengan Prisma model, API Route terproteksi JWT, serta `revalidatePath` setelah user memberi rating.",
    ),
    quizzes: [
      {
        question: "Fungsi Next.js mana yang digunakan untuk menyegarkan cache halaman tertentu setelah mutasi data?",
        options: ["clearCache()", "revalidatePath()", "refreshSSR()", "purgeRoute()"],
        correctOption: 1,
        explanation: "`revalidatePath()` memicu invalidasi cache On-Demand pada App Router.",
      },
      {
        question: "Mengapa variabel rahasia seperti DATABASE_URL tidak boleh diawali NEXT_PUBLIC_?",
        options: [
          "Akan menyebabkan error kompilasi CSS",
          "Akan terekspos ke bundle JavaScript di browser pengguna",
          "Tidak bisa dibaca oleh Prisma",
          "Memperlambat SSR secara drastis",
        ],
        correctOption: 1,
        explanation: "Semua env dengan prefix `NEXT_PUBLIC_` disisipkan ke kode client-side browser.",
      },
      {
        question: "Apa keuntungan menggunakan `select` pada query Prisma?",
        options: [
          "Menghapus kolom di database",
          "Mengambil hanya kolom yang dibutuhkan sehingga lebih hemat memori & bandwidth",
          "Menonaktifkan foreign key",
          "Mengubah tipe data kolom otomatis",
        ],
        correctOption: 1,
        explanation: "`select` membatasi field yang dikembalikan dari database.",
      },
    ],
  },
  {
    courseSlug: "javascript-modern-nol-ke-fullstack",
    sectionTitle: "Modul Lanjutan: Testing, Event Loop & Design Patterns",
    lessons: [
      {
        title: "Memahami Event Loop, Microtask & Macrotask",
        slug: "event-loop-microtask-js",
        bodyText: makeDetailedLesson({
          heading: "Event Loop: Mengapa JavaScript Tetap Responsif Meski Single-Threaded",
          analogy:
            "Bayangkan seorang kasir kafe (Call Stack) yang sangat cepat: pesanan kopi yang sudah siap langsung diserahkan (Microtask), sementara pesanan yang harus dimasak di dapur (Macrotask / I/O) ditangani saat antrean kasir kosong.",
          explanation:
            "JavaScript mengeksekusi kode di satu Call Stack utama. Tugas asinkron tidak memblokir thread karena didelegasikan ke Web API / libuv, lalu callback-nya masuk ke antrean: **Microtask Queue** (`Promise.then`, `queueMicrotask`) selalu dikuras habis sebelum satu tugas dari **Macrotask Queue** (`setTimeout`, `setInterval`, I/O) dijalankan.",
          tableHeader: ["Antrean", "Contoh API", "Prioritas Eksekusi"],
          tableRows: [
            ["Call Stack", "Kode sinkron (`console.log`, loop)", "Pertama (langsung)"],
            ["Microtask Queue", "`Promise.then`, `await`, `queueMicrotask`", "Kedua (dikosongkan sebelum render/macrotask)"],
            ["Macrotask Queue", "`setTimeout`, `setInterval`, event klik", "Ketiga (satu per siklus Event Loop)"],
          ],
          codeLang: "js",
          codeTitle: "Simulasi Urutan Eksekusi Event Loop",
          code: `console.log("1. Mulai sinkron");

setTimeout(() => {
  console.log("4. Macrotask dari setTimeout");
}, 0);

Promise.resolve()
  .then(() => console.log("3a. Microtask Promise pertama"))
  .then(() => console.log("3b. Microtask berantai"));

console.log("2. Selesai sinkron");
// Output: 1 -> 2 -> 3a -> 3b -> 4`,
          pitfalls: [
            "Menjalankan komputasi berat (misalnya loop ratusan juta iterasi) secara sinkron di main thread sehingga UI membeku dan Microtask tidak sempat berjalan.",
            "Mengira `setTimeout(fn, 0)` langsung berjalan sebelum `Promise.then`.",
          ],
          challenge:
            "Coba jalankan contoh kode di atas pada Playground JavaScript, lalu tambahkan `queueMicrotask` dan amati urutan output-nya.",
          takeaways: [
            "Microtask selalu diprioritaskan di atas Macrotask setelah Call Stack kosong.",
            "Gunakan `async/await` agar alur asinkron tetap mudah dibaca tanpa callback hell.",
          ],
        }),
      },
      {
        title: "Design Patterns Modern & Clean Code JavaScript",
        slug: "design-patterns-modern-js",
        bodyText: makeDetailedLesson({
          heading: "Design Patterns Praktis di JavaScript Modern",
          analogy:
            "Design pattern ibarat cetak biru arsitektur: alih-alih merancang ulang cara menyambung pipa setiap membangun rumah, kita memakai pola yang sudah terbukti rapi dan tahan uji.",
          explanation:
            "Di aplikasi web modern, tiga pola yang paling sering dipakai adalah **Debounce/Throttle** untuk efisiensi event UI, **Factory Function** untuk membuat objek terenkapsulasi tanpa kerumitan `this`, dan **Observer/PubSub** untuk menyinkronkan perubahan state ke banyak komponen.",
          tableHeader: ["Pattern", "Masalah yang Diselesaikan", "Contoh Kasus"],
          tableRows: [
            ["Debounce", "Mencegah eksekusi berulang terlalu cepat", "Kolom pencarian live search"],
            ["Factory Function", "Membuat objek dengan private state bersih", "Membuat instance logger / API client"],
            ["Observer", "Notifikasi otomatis saat state berubah", "Sistem notifikasi & event bus"],
          ],
          codeLang: "js",
          codeTitle: "Implementasi Debounce & Factory Counter",
          code: `function debounce(fn, delayMs = 300) {
  let timerId;
  return (...args) => {
    clearTimeout(timerId);
    timerId = setTimeout(() => fn(...args), delayMs);
  };
}

function createCounter(initial = 0) {
  let count = initial;
  return {
    increment: () => ++count,
    value: () => count,
  };
}

const counter = createCounter(10);
console.log("Nilai:", counter.increment());`,
          pitfalls: [
            "Menggunakan fungsi panah (`=>`) ketika membutuhkan binding `this` dinamis pada method prototype.",
            "Membuat abstraksi berlebihan (*over-engineering*) untuk masalah sederhana yang cukup diselesaikan dengan satu fungsi murni.",
          ],
          challenge:
            "Implementasikan fungsi `throttle(fn, limitMs)` yang memastikan `fn` maksimal dipanggil sekali dalam rentang `limitMs`.",
          takeaways: [
            "Debounce sangat efektif menekan beban API pada fitur pencarian.",
            "Closure memudahkan enkapsulasi state tanpa harus memakai class kompleks.",
          ],
        }),
      },
    ],
    quizTitle: "Kuis Evaluasi Akhir: JavaScript Modern",
    quizSlug: "kuis-akhir-javascript",
    quizIntro: makeQuizGuide(
      "JavaScript Modern: Nol ke Fullstack",
      [
        "Menguasai ES6+ (destructuring, spread/rest, arrow function, module)",
        "Memahami Promise, Async/Await, Fetch API, serta urutan Event Loop",
        "Menerapkan array methods (`map`, `filter`, `reduce`) dan design pattern praktis",
      ],
      "Buat utilitas pencarian daftar kursus di Playground yang menerapkan `debounce`, filter kategori, dan pengurutan harga secara fungsional.",
    ),
    quizzes: [
      {
        question: "Manakah yang dieksekusi lebih dulu setelah kode sinkron selesai?",
        options: ["setTimeout(..., 0)", "Promise.resolve().then(...)", "setInterval", "requestAnimationFrame"],
        correctOption: 1,
        explanation: "Microtask queue (Promise) selalu diprioritaskan sebelum macrotask queue (setTimeout).",
      },
      {
        question: "Apa fungsi utama teknik `debounce` pada kolom pencarian?",
        options: [
          "Mengenkripsi input pengguna",
          "Menunda eksekusi fungsi sampai pengguna berhenti mengetik selama jeda tertentu",
          "Menjalankan fungsi berulang tiap 1ms",
          "Menghapus cache browser",
        ],
        correctOption: 1,
        explanation: "Debounce mengurangi request berulang saat input berubah cepat.",
      },
      {
        question: "Keyword apa yang digunakan untuk menunggu hasil Promise di dalam fungsi `async`?",
        options: ["defer", "yield", "await", "wait"],
        correctOption: 2,
        explanation: "`await` menjeda eksekusi fungsi `async` hingga Promise selesai.",
      },
    ],
  },
  {
    courseSlug: "typescript-javascript-superpower",
    sectionTitle: "Modul Lanjutan: Type Guard, Generics & Runtime Validation",
    lessons: [
      {
        title: "Discriminated Unions & Custom Type Guards",
        slug: "discriminated-unions-ts",
        bodyText: makeDetailedLesson({
          heading: "Discriminated Unions & Type Narrowing yang Aman",
          analogy:
            "Discriminated Union ibarat paket bertanda label jelas (`status: 'sukses'` atau `status: 'gagal'`): begitu kita memeriksa labelnya, kita tahu persis isi paket di dalamnya tanpa perlu menebak.",
          explanation:
            "Daripada membuat satu interface dengan banyak properti opsional (`data?: T; error?: string;`), **Discriminated Union** memodelkan setiap kemungkinan state sebagai tipe terpisah dengan satu properti literal pembeda (*discriminant*). TypeScript otomatis melakukan *type narrowing* saat kita mengecek properti tersebut.",
          tableHeader: ["Pendekatan", "Kelebihan", "Risiko"],
          tableRows: [
            ["Properti opsional (`data?`, `error?`)", "Cepat ditulis", "Bisa terjadi state invalid (keduanya ada/kosong)"],
            ["Discriminated Union", "Compiler menjamin state konsisten", "Sedikit lebih eksplisit"],
            ["Custom Type Guard (`val is T`)", "Reusable untuk pengecekan kompleks", "Harus akurat agar tidak menipu compiler"],
          ],
          codeLang: "ts",
          codeTitle: "Pemodelan State API dengan Discriminated Union",
          code: `type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; code: number };

function printResult(res: ApiResult<string[]>) {
  if (res.ok) {
    // TypeScript tahu persis res.data bertipe string[]
    console.log("Jumlah item:", res.data.length);
    return;
  }
  // Di sini TypeScript tahu res memiliki error dan code
  console.error(\`Error \${res.code}: \${res.error}\`);
}

printResult({ ok: true, data: ["TS", "Next.js"] });`,
          pitfalls: [
            "Menggunakan `as MyType` (*type assertion*) secara sembarangan untuk membungkam error compiler — ini berpotensi memicu crash di runtime.",
            "Memakai `any` pada parameter fungsi sehingga seluruh manfaat pemeriksaan tipe hilang.",
          ],
          challenge:
            "Buat tipe `PaymentState` dengan tiga kondisi (`idle`, `processing`, `paid` dengan `receiptUrl`), lalu tulis fungsi `renderStatus(state: PaymentState)` menggunakan `switch (state.status)`.",
          takeaways: [
            "Gunakan Discriminated Union untuk memodelkan state loading/success/error.",
            "Gunakan `unknown` alih-alih `any` saat menerima data yang belum diketahui bentuknya.",
          ],
        }),
      },
      {
        title: "Runtime Validation vs Compile-Time Types",
        slug: "runtime-validation-ts",
        bodyText: makeDetailedLesson({
          heading: "Menjembatani TypeScript Compile-Time dengan Validasi Runtime",
          analogy:
            "Tipe TypeScript seperti rambu lalu lintas di peta desain, sedangkan validasi runtime adalah palang pintu fisik di jalan nyata — saat data datang dari luar (API/form), palang pintu itulah yang benar-benar menyaring data rusak.",
          explanation:
            "Saat TypeScript dikompilasi menjadi JavaScript, seluruh `interface` dan `type` dihapus (*type erasure*). Oleh karena itu, input dari `req.json()`, parameter URL, atau `localStorage` tetap bisa bernilai tidak sesuai harapan di runtime. Kita wajib memadukan `unknown` dengan fungsi validator runtime.",
          codeLang: "ts",
          codeTitle: "Validator Runtime Sederhana yang Menghasilkan Tipe Aman",
          code: `interface CoursePayload {
  title: string;
  price: number;
}

function parseCoursePayload(raw: unknown): CoursePayload {
  if (!raw || typeof raw !== "object") {
    throw new Error("Payload harus berupa objek");
  }
  const obj = raw as Record<string, unknown>;
  if (typeof obj.title !== "string" || obj.title.trim().length < 3) {
    throw new Error("Judul kursus minimal 3 karakter");
  }
  if (typeof obj.price !== "number" || obj.price < 0) {
    throw new Error("Harga tidak valid");
  }
  return { title: obj.title.trim(), price: obj.price };
}

console.log(parseCoursePayload({ title: "TypeScript Pro", price: 99000 }));`,
          pitfalls: [
            "Menganggap `const body: UserInput = await req.json()` otomatis memvalidasi JSON di runtime.",
            "Mengabaikan nilai `NaN` saat mengecek `typeof x === 'number'` (gunakan `Number.isFinite(x)`).",
          ],
          challenge:
            "Tambahkan validasi untuk field opsional `level?: 'beginner' | 'intermediate' | 'advanced'` di dalam `parseCoursePayload`.",
          takeaways: [
            "TypeScript melindungi kode internal saat kompilasi, bukan input eksternal saat runtime.",
            "Selalu validasi JSON dari network atau storage sebelum memprosesnya.",
          ],
        }),
      },
    ],
    quizTitle: "Kuis Evaluasi Akhir: TypeScript",
    quizSlug: "kuis-akhir-typescript",
    quizIntro: makeQuizGuide(
      "TypeScript: JavaScript dengan Superpower",
      [
        "Memahami sistem tipe dasar, Union/Intersection, dan Utility Types (`Partial`, `Pick`, `Omit`)",
        "Menerapkan Generics dan Discriminated Unions untuk state yang aman",
        "Membedakan compile-time type checking dan runtime validation",
      ],
      "Buat fungsi generic `fetchTyped<T>(url: string, guard: (x: unknown) => T): Promise<T>` yang memvalidasi respons API sebelum mengembalikannya.",
    ),
    quizzes: [
      {
        question: "Apakah tipe interface TypeScript tetap ada di runtime JavaScript?",
        options: [
          "Ya, tersimpan di prototype objek",
          "Tidak, tipe dihapus saat kompilasi ke JavaScript",
          "Hanya jika memakai mode strict",
          "Ya, jika memakai decorator",
        ],
        correctOption: 1,
        explanation: "TypeScript melakukan type erasure saat kompilasi ke JavaScript.",
      },
      {
        question: "Tipe manakah yang lebih aman dibanding `any` karena memaksa pengecekan tipe sebelum dipakai?",
        options: ["void", "never", "unknown", "object"],
        correctOption: 2,
        explanation: "`unknown` mewajibkan type narrowing sebelum operasi dilakukan.",
      },
      {
        question: "Utility type `Partial<T>` berfungsi untuk...",
        options: [
          "Menghapus semua properti T",
          "Membuat semua properti T menjadi opsional",
          "Membuat semua properti T menjadi readonly",
          "Menggabungkan dua array",
        ],
        correctOption: 1,
        explanation: "`Partial<T>` mengubah seluruh properti dalam `T` menjadi optional (`?`).",
      },
    ],
  },
  {
    courseSlug: "html-pemula-website-pertama",
    sectionTitle: "Modul Lanjutan: Aksesibilitas (A11y) & SEO Teknis",
    lessons: [
      {
        title: "Web Accessibility (WCAG), ARIA & Navigasi Keyboard",
        slug: "accessibility-aria-html",
        bodyText: makeDetailedLesson({
          heading: "Membangun Website Ramah Semua Pengguna dengan HTML Semantik & ARIA",
          analogy:
            "Aksesibilitas web mirip dengan jalur landai (*ramp*) di gedung: awalnya dibuat untuk pengguna kursi roda, tetapi pada praktiknya membantu semua orang — termasuk orang yang membawa koper atau mendorong kereta bayi.",
          explanation:
            "Pengguna tunanetra mengandalkan *screen reader* yang membaca struktur tag HTML, sedangkan pengguna dengan keterbatasan motorik bernavigasi memakai tombol `Tab`, `Enter`, dan `Esc`. Memilih tag semantik yang tepat (`<button>`, `<nav>`, `<main>`, `<label>`) memberi dukungan keyboard dan screen reader secara gratis.",
          tableHeader: ["Elemen Buruk", "Elemen Semantik Tepat", "Manfaat Utama"],
          tableRows: [
            ["`<div onclick='...'>Klik</div>`", "`<button type='button'>Klik</button>`", "Bisa difokuskan dengan `Tab` dan ditekan dengan `Enter`"],
            ["`<img src='grafik.png'>`", "`<img src='grafik.png' alt='Grafik penjualan Q4'>`", "Dibaca screen reader & muncul jika gambar gagal dimuat"],
            ["`<div class='header'>`", "`<header>` & `<nav aria-label='Utama'>`", "Memudahkan lompat navigasi landmark"],
          ],
          codeLang: "html",
          codeTitle: "Form & Navigasi HTML yang Aksesibel",
          code: `<header>
  <nav aria-label="Navigasi Utama">
    <a href="#konten-utama" class="skip-link">Lewati ke Konten Utama</a>
    <button type="button" aria-expanded="false" aria-controls="menu-mobile">
      Buka Menu
    </button>
  </nav>
</header>

<main id="konten-utama">
  <form>
    <label for="email-siswa">Alamat Email</label>
    <input id="email-siswa" type="email" required autocomplete="email" />
    <button type="submit">Daftar Kelas</button>
  </form>
</main>`,
          pitfalls: [
            "Menggunakan `<div>` atau `<span>` sebagai tombol interaktif tanpa `role`, `tabindex`, dan handler keyboard.",
            "Menghilangkan outline fokus (`outline: none`) tanpa memberikan indikator fokus pengganti bagi pengguna keyboard.",
          ],
          challenge:
            "Periksa halaman HTML Anda: pastikan setiap `<input>` terhubung ke `<label for='...'>` dan setiap ikon tombol memiliki `aria-label`.",
          takeaways: [
            "HTML semantik adalah fondasi terbaik untuk aksesibilitas sebelum menambah atribut ARIA.",
            "Setiap elemen interaktif wajib bisa diakses penuh hanya menggunakan keyboard.",
          ],
        }),
      },
      {
        title: "Meta Tag SEO, Open Graph & Structured Data",
        slug: "seo-open-graph-html",
        bodyText: makeDetailedLesson({
          heading: "Optimasi Mesin Pencari (SEO Teknis) & Pratinjau Sosial Media",
          analogy:
            "Tag `<head>` HTML adalah sampul depan dan kartu katalog buku di perpustakaan: judul yang jelas, deskripsi ringkas, dan tag Open Graph membantu Google serta media sosial menampilkan halaman Anda dengan menarik.",
          explanation:
            "Mesin pencari membaca tag `<title>`, `<meta name='description'>`, dan struktur heading (`<h1>` hingga `<h3>`) untuk memahami topik halaman. Sementara itu, platform seperti WhatsApp, LinkedIn, dan X membaca meta tag **Open Graph (`og:*`)** saat seseorang membagikan tautan website Anda.",
          codeLang: "html",
          codeTitle: "Template Lengkap Meta Tag SEO & Open Graph",
          code: `<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Belajar Web Development Modern | Learnify</title>
  <meta name="description" content="Kursus interaktif HTML, CSS, JavaScript, dan Next.js berbahasa Indonesia." />
  <link rel="canonical" href="https://learnify.example.com/courses" />

  <!-- Open Graph untuk pratinjau WhatsApp / LinkedIn / Facebook -->
  <meta property="og:title" content="Belajar Web Development Modern | Learnify" />
  <meta property="og:description" content="Mulai belajar dari nol hingga mahir dengan studi kasus nyata." />
  <meta property="og:type" content="website" />
  <meta property="og:image" content="https://learnify.example.com/og-cover.png" />
</head>`,
          pitfalls: [
            "Memasang lebih dari satu `<h1>` utama atau melompati level heading (`<h1>` langsung ke `<h4>`) hanya demi ukuran font.",
            "Mengosongkan `<meta name='description'>` sehingga mesin pencari menampilkan potongan teks acak.",
          ],
          challenge:
            "Tambahkan meta tag Open Graph lengkap dan struktur heading berurutan (`h1` -> `h2` -> `h3`) pada halaman profil portofolio HTML Anda.",
          takeaways: [
            "Gunakan satu `<h1>` yang merepresentasikan topik utama halaman.",
            "Open Graph (`og:title`, `og:description`, `og:image`) menentukan tampilan kartu saat link dibagikan.",
          ],
        }),
      },
    ],
    quizTitle: "Kuis Evaluasi Akhir: HTML5 Semantik & SEO",
    quizSlug: "kuis-akhir-html",
    quizIntro: makeQuizGuide(
      "HTML5 Pemula: Website Pertama Anda",
      [
        "Menyusun struktur dokumen HTML5 semantik (`header`, `nav`, `main`, `article`, `footer`)",
        "Membuat formulir validasi bawaan browser dan tabel data yang rapi",
        "Menerapkan dasar aksesibilitas (WCAG/ARIA) serta meta tag SEO & Open Graph",
      ],
      "Buat satu halaman Landing Page produk/kursus murni HTML5 lengkap dengan form pendaftaran, navigasi semantik, gambar ber-`alt`, dan meta Open Graph.",
    ),
    quizzes: [
      {
        question: "Tag HTML manakah yang tepat untuk konten utama unik pada halaman?",
        options: ["<div id='top'>", "<main>", "<section>", "<header>"],
        correctOption: 1,
        explanation: "`<main>` merepresentasikan konten inti halaman.",
      },
      {
        question: "Atribut apa pada `<img>` yang dibaca oleh screen reader dan muncul saat gambar gagal dimuat?",
        options: ["title", "src", "alt", "aria-hidden"],
        correctOption: 2,
        explanation: "Atribut `alt` menyediakan teks alternatif untuk aksesibilitas dan fallback.",
      },
      {
        question: "Meta tag apa yang mengatur tampilan pratinjau judul saat link dibagikan di media sosial?",
        options: ["og:title", "charset", "viewport", "robots"],
        correctOption: 0,
        explanation: "Properti Open Graph `og:title` dibaca oleh platform sosial saat preview link.",
      },
    ],
  },
  {
    courseSlug: "css-modern-website-indah",
    sectionTitle: "Modul Lanjutan: Container Queries, :has() & Performa CSS",
    lessons: [
      {
        title: "Container Queries & Selector Modern (:has, :is)",
        slug: "container-queries-has-css",
        bodyText: makeDetailedLesson({
          heading: "Komponen Adaptif dengan Container Queries & Selector `:has()`",
          analogy:
            "Media Query (`@media`) melihat ukuran seluruh gedung (layar browser), sedangkan **Container Query (`@container`)** melihat ukuran ruangan tempat komponen diletakkan (sidebar sempit vs kolom utama lebar).",
          explanation:
            "Dengan Container Queries, satu komponen kartu yang sama bisa tampil bertumpuk vertikal ketika ditaruh di sidebar, dan otomatis berubah menjadi tata letak horizontal 2 kolom ketika ditaruh di area konten utama. Ditambah selector `:has()`, parent bisa bergaya berdasarkan elemen anaknya tanpa JavaScript!",
          tableHeader: ["Fitur CSS Modern", "Fungsi Utama", "Contoh Kasus"],
          tableRows: [
            ["`@container`", "Responsif berdasarkan lebar container induk", "Kartu kursus di sidebar vs grid utama"],
            ["`:has(...)`", "Memilih induk berdasarkan kondisi anak", "Highlight kartu yang memiliki badge promo"],
            ["`clamp(min, pref, max)`", "Tipografi & jarak cair (*fluid*)", "Heading yang membesar halus sesuai viewport"],
          ],
          codeLang: "css",
          codeTitle: "Kartu Responsif Mandiri dengan Container Query & :has()",
          code: `.card-slot {
  container-type: inline-size;
}

.course-card {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 1.25rem;
  border-radius: 1rem;
  border: 1px solid #e2e8f0;
}

/* Jika parent punya badge .is-featured, beri aksen border */
.course-card:has(.is-featured) {
  border-color: #6366f1;
}

@container (min-width: 460px) {
  .course-card {
    flex-direction: row;
    align-items: center;
  }
}`,
          pitfalls: [
            "Lupa mendefinisikan `container-type: inline-size` pada pembungkus sebelum menulis aturan `@container`.",
            "Membuat selector `:has()` terlalu dalam di DOM besar sehingga memengaruhi performa kalkulasi gaya.",
          ],
          challenge:
            "Ubah komponen kartu profil Anda menggunakan `container-type: inline-size` agar layout-nya otomatis berubah saat lebar container >= 420px.",
          takeaways: [
            "Container Queries membuat komponen UI benar-benar modular dan reusable.",
            "`:has()` mengurangi kebutuhan JavaScript hanya untuk mengubah gaya elemen induk.",
          ],
        }),
      },
      {
        title: "Performa Rendering & Reduced Motion",
        slug: "performa-reduced-motion-css",
        bodyText: makeDetailedLesson({
          heading: "Animasi Halus 60 FPS & Menghormati `prefers-reduced-motion`",
          analogy:
            "Mengubah `width` atau `margin` saat animasi seperti menggeser meja berat dan memaksa semua kursi di ruangan ikut ditata ulang (*reflow*). Mengubah `transform` dan `opacity` seperti memutar stiker di atas kaca tanpa menggeser benda lain.",
          explanation:
            "Browser memproses frame dalam beberapa tahap: Layout -> Paint -> Composite. Properti seperti `transform` dan `opacity` langsung ditangani pada tahap **Composite (GPU)** sehingga sangat ringan dan mulus. Selain itu, kita wajib mendukung preferensi sistem `prefers-reduced-motion` bagi pengguna yang rentan pusing (*vestibular disorder*).",
          codeLang: "css",
          codeTitle: "Transisi GPU-Friendly + Dukungan Reduced Motion",
          code: `.btn-primary {
  transition: transform 180ms ease, opacity 180ms ease;
  will-change: transform;
}

.btn-primary:hover {
  transform: translateY(-2px);
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}`,
          pitfalls: [
            "Menaruh `will-change: transform` pada ratusan elemen sekaligus — ini justru memboroskan memori GPU.",
            "Menganimasikan `top`, `left`, atau `height` pada menu drawer mobile alih-alih `transform: translateX(...)`.",
          ],
          challenge:
            "Audit efek hover di CSS Anda dan ganti animasi `margin-top`/`height` menjadi `transform`.",
          takeaways: [
            "Prioritaskan `transform` dan `opacity` untuk semua animasi antarmuka.",
            "Selalu sertakan media query `prefers-reduced-motion: reduce` untuk aksesibilitas.",
          ],
        }),
      },
    ],
    quizTitle: "Kuis Evaluasi Akhir: CSS Modern",
    quizSlug: "kuis-akhir-css",
    quizIntro: makeQuizGuide(
      "CSS Modern: Membangun Website Indah",
      [
        "Memahami Box Model, `box-sizing: border-box`, dan satuan responsif (`rem`, `%`, `clamp`)",
        "Menguasai tata letak Flexbox dan CSS Grid untuk desain responsif",
        "Menerapkan CSS Variables, Container Queries, dan animasi ramah performa",
      ],
      "Rancang halaman pricing 3 kolom menggunakan CSS Grid + Container Query yang memiliki mode gelap lewat CSS Variables dan efek hover 60 FPS.",
    ),
    quizzes: [
      {
        question: "Properti CSS mana yang paling ringan untuk dianimasikan tanpa memicu reflow layout?",
        options: ["width & height", "top & left", "transform & opacity", "margin & padding"],
        correctOption: 2,
        explanation: "`transform` dan `opacity` ditangani langsung oleh GPU compositor.",
      },
      {
        question: "Pada Flexbox, properti apa yang mengatur perataan item sepanjang sumbu utama (main axis)?",
        options: ["align-items", "justify-content", "flex-wrap", "place-self"],
        correctOption: 1,
        explanation: "`justify-content` mengatur distribusi item pada sumbu utama.",
      },
      {
        question: "Apa fungsi `box-sizing: border-box;`?",
        options: [
          "Menghapus border elemen",
          "Menghitung padding dan border di dalam total width/height elemen",
          "Membuat elemen selalu rata tengah",
          "Mengaktifkan CSS Grid",
        ],
        correctOption: 1,
        explanation: "`border-box` mencegah ukuran elemen membesar melebihi width yang ditetapkan saat ditambah padding/border.",
      },
    ],
  },
  {
    courseSlug: "sql-database-nol-sampai-mahir",
    sectionTitle: "Modul Lanjutan: Transaksi ACID, CTE & Migrasi Skema",
    lessons: [
      {
        title: "Transaksi Database (BEGIN, COMMIT, ROLLBACK) & ACID",
        slug: "transaksi-acid-sql",
        bodyText: makeDetailedLesson({
          heading: "Menjaga Konsistensi Data Kritis dengan Transaksi ACID",
          analogy:
            "Transfer uang antar rekening harus berhasil kedua-duanya (saldo pengirim berkurang DAN saldo penerima bertambah) atau batal kedua-duanya — tidak boleh berhenti di tengah jalan.",
          explanation:
            "**Transaksi** membungkus beberapa perintah SQL menjadi satu unit kerja atomik dengan empat sifat **ACID**: *Atomicity* (semua atau batal), *Consistency* (aturan/constraint tetap valid), *Isolation* (transaksi paralel tidak saling merusak), dan *Durability* (setelah `COMMIT`, data aman tersimpan meski listrik padam).",
          tableHeader: ["Perintah", "Fungsi", "Kapan Dipakai"],
          tableRows: [
            ["`BEGIN;`", "Memulai blok transaksi", "Sebelum operasi multi-tabel"],
            ["`COMMIT;`", "Menyimpan seluruh perubahan secara permanen", "Jika semua query sukses tanpa error"],
            ["`ROLLBACK;`", "Membatalkan seluruh perubahan sejak `BEGIN`", "Saat terjadi error / validasi gagal"],
          ],
          codeLang: "sql",
          codeTitle: "Transaksi Aman untuk Konfirmasi Pembayaran Kursus",
          code: `BEGIN;

UPDATE "Enrollment"
SET status = 'paid'
WHERE id = 'ord_123' AND status = 'pending';

INSERT INTO "Notification" (id, "userId", title, message, type)
VALUES ('notif_1', 'usr_1', 'Pembayaran Berhasil', 'Selamat belajar!', 'success');

COMMIT;`,
          pitfalls: [
            "Menjalankan transaksi terlalu lama sambil menunggu request HTTP eksternal — ini mengunci baris (*row lock*) dan membuat request lain antre.",
            "Lupa menangani `ROLLBACK` di blok `catch` aplikasi.",
          ],
          challenge:
            "Simulasikan transaksi di PostgreSQL dengan `BEGIN`, lakukan `UPDATE`, lalu jalankan `ROLLBACK` dan verifikasi data kembali seperti semula.",
          takeaways: [
            "Gunakan transaksi untuk setiap operasi keuangan, stok, atau mutasi multi-tabel.",
            "Jaga durasi transaksi sesingkat mungkin tanpa panggilan jaringan di dalamnya.",
          ],
        }),
      },
      {
        title: "Common Table Expressions (CTE) & Query Analitik",
        slug: "cte-analitik-sql",
        bodyText: makeDetailedLesson({
          heading: "Menyusun Query Laporan Kompleks yang Rapi dengan CTE (`WITH`)",
          analogy:
            "Subquery bertingkat ibarat kalimat panjang penuh tanda kurung di dalam tanda kurung; **CTE (`WITH`)** memecahnya menjadi langkah 1, langkah 2, lalu hasil akhir yang sangat enak dibaca.",
          explanation:
            "Common Table Expression (CTE) mendefinisikan tabel sementara bernama yang hanya hidup selama satu eksekusi query. Sangat ideal untuk laporan dashboard, agregasi bertahap, serta dipadukan dengan Window Function seperti `RANK()` atau `ROW_NUMBER()`.",
          codeLang: "sql",
          codeTitle: "Laporan Top Siswa Berdasarkan Kursus Lunas dengan CTE",
          code: `WITH paid_enrollments AS (
  SELECT
    "userId",
    COUNT(*) AS total_courses,
    SUM(amount) AS total_spent
  FROM "Enrollment"
  WHERE status = 'paid'
  GROUP BY "userId"
)
SELECT
  u."fullName",
  p.total_courses,
  p.total_spent,
  RANK() OVER (ORDER BY p.total_spent DESC) AS spender_rank
FROM "User" u
JOIN paid_enrollments p ON p."userId" = u.id
ORDER BY spender_rank ASC
LIMIT 10;`,
          pitfalls: [
            "Menghindari index dengan membungkus kolom terindeks memakai fungsi di `WHERE` (misal `LOWER(email) = ...` tanpa expression index).",
            "Menggunakan `SELECT *` pada tabel produksi besar yang memiliki kolom teks/JSON panjang.",
          ],
          challenge:
            "Tulis CTE yang menghitung jumlah materi selesai per kursus, lalu tampilkan 5 kursus dengan tingkat penyelesaian tertinggi.",
          takeaways: [
            "CTE meningkatkan keterbacaan query analitik secara drastis.",
            "Kombinasikan CTE dengan Window Function untuk ranking dan laporan tren.",
          ],
        }),
      },
    ],
    quizTitle: "Kuis Evaluasi Akhir: SQL & Database",
    quizSlug: "kuis-akhir-sql",
    quizIntro: makeQuizGuide(
      "SQL & Database: Dari Nol Sampai Mahir",
      [
        "Menulis query `SELECT`, `INSERT`, `UPDATE`, `DELETE`, dan agregasi `GROUP BY`/`HAVING`",
        "Merancang relasi tabel ternormalisasi dengan `JOIN` dan Foreign Key",
        "Mengoptimalkan query dengan `INDEX`, CTE (`WITH`), dan menjaga integritas via transaksi ACID",
      ],
      "Rancang query laporan bulanan pendapatan per kategori kursus menggunakan CTE, `JOIN`, `GROUP BY`, dan `ORDER BY`.",
    ),
    quizzes: [
      {
        question: "Perintah SQL apa yang digunakan untuk membatalkan semua perubahan dalam transaksi yang belum di-commit?",
        options: ["REVERT", "ROLLBACK", "UNDO", "ABORT TABLE"],
        correctOption: 1,
        explanation: "`ROLLBACK` mengembalikan kondisi database ke titik sebelum `BEGIN`.",
      },
      {
        question: "JOIN manakah yang menampilkan semua baris dari tabel kiri meskipun tidak ada pasangan di tabel kanan?",
        options: ["INNER JOIN", "LEFT JOIN", "RIGHT JOIN", "CROSS JOIN"],
        correctOption: 1,
        explanation: "`LEFT JOIN` mempertahankan seluruh baris dari tabel sebelah kiri.",
      },
      {
        question: "Mengapa kita membuat INDEX pada kolom yang sering dipakai di klausa WHERE?",
        options: [
          "Mempercepat pencarian data (SELECT)",
          "Menghapus data duplikat otomatis",
          "Mengompresi gambar",
          "Menggantikan PRIMARY KEY",
        ],
        correctOption: 0,
        explanation: "Index mempercepat lookup baris tanpa full-table scan.",
      },
    ],
  },
  {
    courseSlug: "docker-kontainerisasi-aplikasi",
    sectionTitle: "Modul Lanjutan: Multi-Stage Build, Keamanan & Healthcheck",
    lessons: [
      {
        title: "Multi-Stage Build & Optimasi Ukuran Image",
        slug: "multi-stage-build-docker",
        bodyText: makeDetailedLesson({
          heading: "Memangkas Ukuran Image Docker hingga 80% dengan Multi-Stage Build",
          analogy:
            "Membangun aplikasi di Dockerfile satu stage ibarat mengirim seluruh pabrik semen dan alat berat ke rumah pembeli, padahal pembeli hanya butuh rumah jadinya.",
          explanation:
            "Dalam **Multi-Stage Build**, stage pertama (`AS builder`) meng-install seluruh devDependencies dan menjalankan kompilasi (`next build` / `vite build`). Stage kedua (`AS runner`) dimulai dari base image bersih dan hanya menyalin artefak hasil build (`dist/`, `.next/standalone`, dll.), sehingga image jauh lebih kecil, cepat di-deploy, dan minim celah keamanan.",
          tableHeader: ["Pendekatan", "Ukuran Rata-Rata", "Keamanan"],
          tableRows: [
            ["Single-Stage (`node:22`)", "~1.2 GB", "Mengandung compiler, git & source mentah"],
            ["Multi-Stage (`node:22-alpine`)", "~180–250 MB", "Hanya runtime & hasil build"],
            ["`.dockerignore` lengkap", "Build context 10x lebih cepat", "Mencegah `.env` & `node_modules` lokal ikut terkirim"],
          ],
          codeLang: "dockerfile",
          codeTitle: "Contoh Dockerfile Multi-Stage Produksi",
          code: `FROM node:22-alpine AS builder
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund
COPY . .
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
EXPOSE 3000
CMD ["node", "server.js"]`,
          pitfalls: [
            "Lupa membuat file `.dockerignore` sehingga folder `node_modules` atau `.env` lokal ikut terkirim ke Docker daemon.",
            "Menyalin `COPY . .` sebelum `RUN npm ci` — ini merusak cache layer sehingga setiap edit 1 baris kode memaksa install ulang semua paket.",
          ],
          challenge:
            "Periksa `.dockerignore` proyek Anda dan pastikan `COPY package*.json` diletakkan sebelum `COPY . .` agar build cache optimal.",
          takeaways: [
            "Selalu pisahkan stage `builder` dan `runner` untuk aplikasi produksi.",
            "Urutkan instruksi Dockerfile dari yang paling jarang berubah ke yang paling sering berubah.",
          ],
        }),
      },
      {
        title: "Docker Volumes, Jaringan Bridge & Healthcheck",
        slug: "volumes-network-healthcheck-docker",
        bodyText: makeDetailedLesson({
          heading: "Persistensi Data Volume, Jaringan Antar-Container & Healthcheck",
          analogy:
            "Container Docker bersifat sementara (*ephemeral*) seperti papan tulis yang dihapus tiap kali diganti; **Volume** adalah lemari arsip permanen di sebelah papan tulis tersebut.",
          explanation:
            "Jangan pernah menyimpan database SQLite/PostgreSQL atau file upload pengguna hanya di filesystem internal container. Pasangkan **Named Volume** (`-v app_data:/app/data`), hubungkan container backend dan database melalui **User-defined Bridge Network** (agar bisa saling memanggil lewat nama container, bukan IP yang berubah-ubah), dan tambahkan `healthcheck`.",
          codeLang: "yaml",
          codeTitle: "Docker Compose Produksi dengan Volume & Healthcheck",
          code: `services:
  db:
    image: postgres:16-alpine
    restart: unless-stopped
    volumes:
      - pg_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U appuser -d appdb"]
      interval: 10s
      timeout: 5s
      retries: 5

  web:
    build: .
    restart: unless-stopped
    depends_on:
      db:
        condition: service_healthy
    ports:
      - "3000:3000"

volumes:
  pg_data:`,
          pitfalls: [
            "Menghapus container database yang tidak memakai volume — seluruh data produksi akan hilang permanen.",
            "Menghubungkan aplikasi ke `localhost:5432` dari dalam container web (di dalam container, `localhost` mengarah ke container web itu sendiri, bukan container database!).",
          ],
          challenge:
            "Jalankan `docker volume ls` dan pastikan container database serta folder upload aplikasi Anda sudah ter-mount ke named volume.",
          takeaways: [
            "Selalu gunakan named volume atau bind mount untuk data persisten.",
            "Gunakan nama service/container pada jaringan bridge Docker alih-alih `localhost`.",
          ],
        }),
      },
    ],
    quizTitle: "Kuis Evaluasi Akhir: Docker & Kontainerisasi",
    quizSlug: "kuis-akhir-docker",
    quizIntro: makeQuizGuide(
      "Docker & Kontainerisasi Aplikasi",
      [
        "Memahami perbedaan Image, Container, Volume, dan Network",
        "Menulis `Dockerfile` multi-stage yang efisien dengan `.dockerignore`",
        "Mengorkestrasi multi-container (App + PostgreSQL) dengan `docker-compose.yml`",
      ],
      "Kontainerisasi aplikasi web + database PostgreSQL menggunakan Multi-Stage Dockerfile dan Docker Compose lengkap dengan healthcheck dan volume persisten.",
    ),
    quizzes: [
      {
        question: "Apa tujuan utama teknik Multi-Stage Build pada Dockerfile?",
        options: [
          "Menjalankan dua database dalam satu port",
          "Memperkecil ukuran image produksi dengan memisahkan tahap build dan runtime",
          "Menghapus file .env secara otomatis",
          "Menggantikan Git",
        ],
        correctOption: 1,
        explanation: "Multi-stage build hanya menyalin artefak hasil build ke image akhir.",
      },
      {
        question: "Fitur Docker apa yang menjaga data database tetap ada meskipun container dihapus dan dibuat ulang?",
        options: ["Docker Layer", "Docker Volume", "EXPOSE", "ARG"],
        correctOption: 1,
        explanation: "Volume menyimpan data secara persisten di luar siklus hidup container.",
      },
      {
        question: "Flag `-d` pada perintah `docker run -d ...` berarti...",
        options: [
          "Delete container setelah selesai",
          "Detached mode (berjalan di background)",
          "Debug mode",
          "Download image saja",
        ],
        correctOption: 1,
        explanation: "`-d` menjalankan container di latar belakang.",
      },
    ],
  },
  {
    courseSlug: "git-github-version-control",
    sectionTitle: "Modul Lanjutan: Rebase, Cherry-Pick & CI/CD GitHub Actions",
    lessons: [
      {
        title: "Git Rebase, Stash & Cherry-Pick untuk Tim",
        slug: "rebase-stash-cherrypick-git",
        bodyText: makeDetailedLesson({
          heading: "Menguasai Alur Kerja Git Profesional: Stash, Cherry-Pick & Rebase",
          analogy:
            "`git stash` seperti menaruh berkas kerja di laci sementara saat ada tamu mendadak; `cherry-pick` seperti memetik satu buah matang dari pohon lain; dan `rebase` seperti merapikan catatan kerja agar tersusun kronologis bersih.",
          explanation:
            "Saat bekerja di tim, kita sering harus berpindah branch sebelum pekerjaan selesai atau mengambil satu perbaikan bug penting ke branch produksi tanpa menggabungkan seluruh fitur eksperimen.",
          tableHeader: ["Perintah", "Kegunaan", "Catatan Keamanan"],
          tableRows: [
            ["`git stash push -m '...'`", "Simpan sementara perubahan belum di-commit", "Gunakan `git stash pop` untuk mengembalikan"],
            ["`git cherry-pick <hash>`", "Salin 1 commit spesifik ke branch aktif", "Cocok untuk hotfix cepat ke `main`"],
            ["`git rebase main`", "Pindahkan basis branch fitur ke ujung `main`", "Jangan rebase branch publik yang dipakai bersama"],
          ],
          codeLang: "bash",
          codeTitle: "Skenario Hotfix Cepat dengan Stash & Cherry-Pick",
          code: `# Sedang mengerjakan fitur baru, tiba-tiba ada bug di produksi
git stash push -m "wip: form profil"

git checkout main
git pull origin main
git checkout -b hotfix/validasi-email

# Setelah fix di-commit dengan hash misalnya a1b2c3d
git checkout main
git merge hotfix/validasi-email

# Kembali ke pekerjaan fitur sebelumnya
git checkout feat/profil
git stash pop`,
          pitfalls: [
            "Menjalankan `git push --force` pada branch `main` bersama (selalu gunakan `--force-with-lease` hanya di branch pribadi).",
            "Lupa memisahkan perubahan besar ke commit kecil yang bermakna (*atomic commits*).",
          ],
          challenge:
            "Buat dua branch di repo latihan, lakukan commit di salah satunya, lalu ambil satu commit tersebut ke `main` menggunakan `git cherry-pick`.",
          takeaways: [
            "Gunakan `git stash` agar working tree tetap bersih sebelum berpindah branch.",
            "Hindari me-rebase commit yang sudah di-push ke branch bersama.",
          ],
        }),
      },
      {
        title: "Otomatisasi Test & Build dengan GitHub Actions",
        slug: "github-actions-cicd-git",
        bodyText: makeDetailedLesson({
          heading: "Continuous Integration (CI) Otomatis dengan GitHub Actions",
          analogy:
            "GitHub Actions seperti inspektur kualitas otomatis di pabrik: setiap ada kode baru masuk (push/PR), ia langsung menguji apakah kode lulus test dan bisa di-build sebelum boleh digabung ke `main`.",
          explanation:
            "Dengan menaruh file YAML di `.github/workflows/ci.yml`, GitHub menjalankan runner Ubuntu bersih untuk meng-install dependency, mengecek TypeScript/linter, dan menjalankan seluruh unit test. Ini mencegah kode rusak masuk ke branch utama.",
          codeLang: "yaml",
          codeTitle: "Workflow CI Standar (.github/workflows/ci.yml)",
          code: `name: CI Verification
on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4
      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npx tsc --noEmit
      - run: npm test`,
          pitfalls: [
            "Menulis API key atau password langsung di file workflow YAML — selalu gunakan `secrets.NAMA_SECRET` dari GitHub Settings.",
            "Tidak mengaktifkan caching `npm` sehingga pipeline lambat.",
          ],
          challenge:
            "Tambahkan workflow `.github/workflows/ci.yml` pada salah satu repository GitHub Anda dan amati status centang hijau di tab Actions.",
          takeaways: [
            "CI otomatis mendeteksi regresi dan error build lebih awal sebelum deploy.",
            "Simpan seluruh kredensial deploy di GitHub Encrypted Secrets.",
          ],
        }),
      },
    ],
    quizTitle: "Kuis Evaluasi Akhir: Git & GitHub",
    quizSlug: "kuis-akhir-git",
    quizIntro: makeQuizGuide(
      "Git & GitHub: Version Control untuk Developer",
      [
        "Menguasai `init`, `status`, `add`, `commit`, `branch`, `merge`, dan penyelesaian konflik",
        "Menggunakan `.gitignore` dan Pull Request untuk kolaborasi tim",
        "Menerapkan `stash`, `cherry-pick`, dan otomasi CI dengan GitHub Actions",
      ],
      "Simulasikan kolaborasi tim dengan membuat branch fitur, menyelesaikan merge conflict secara manual, dan membuat workflow CI dasar.",
    ),
    quizzes: [
      {
        question: "Perintah Git apa yang menyimpan sementara perubahan kerja tanpa membuat commit?",
        options: ["git hold", "git stash", "git pause", "git clean"],
        correctOption: 1,
        explanation: "`git stash` menyimpan perubahan working directory sementara.",
      },
      {
        question: "Perintah `git cherry-pick <commit-id>` digunakan untuk...",
        options: [
          "Menghapus repository remote",
          "Menyalin satu commit tertentu ke branch aktif saat ini",
          "Mengubah pesan semua commit",
          "Membuat tag rilis baru",
        ],
        correctOption: 1,
        explanation: "`cherry-pick` menerapkan perubahan dari commit spesifik ke branch aktif.",
      },
      {
        question: "File apa yang digunakan untuk mengecualikan `node_modules` dan `.env` agar tidak terlacak Git?",
        options: [".gitkeep", ".gitignore", ".gitmodules", ".env.example"],
        correctOption: 1,
        explanation: "`.gitignore` mendefinisikan pola file/folder yang diabaikan Git.",
      },
    ],
  },
  {
    courseSlug: "linux-terminal-server-devops",
    sectionTitle: "Modul Lanjutan: Systemd Service, Nginx Proxy & SSH Hardening",
    lessons: [
      {
        title: "Mengelola Layanan Background dengan Systemd & Journalctl",
        slug: "systemd-journalctl-linux",
        bodyText: makeDetailedLesson({
          heading: "Menjalankan Aplikasi Andal 24/7 dengan Systemd & Journalctl",
          analogy:
            "Systemd adalah manajer operasional server: ia memastikan layanan web otomatis menyala saat server reboot dan langsung di-restart jika mengalami crash.",
          explanation:
            "Di distribusi Linux modern (Ubuntu, Debian, RHEL), `systemd` mengelola daemon latar belakang melalui file unit `.service` di `/etc/systemd/system/`. Seluruh output log standar (`stdout`/`stderr`) otomatis tercatat dan dapat ditelusuri cepat menggunakan `journalctl`.",
          tableHeader: ["Perintah", "Fungsi", "Kapan Dipakai"],
          tableRows: [
            ["`systemctl enable --now app`", "Aktifkan saat boot & jalankan sekarang", "Saat setup service baru"],
            ["`systemctl status app`", "Lihat status aktif, PID & log terakhir", "Troubleshooting awal"],
            ["`journalctl -u app -f`", "Pantau log secara live (*follow*)", "Debugging error realtime"],
          ],
          codeLang: "ini",
          codeTitle: "Contoh Unit Service (/etc/systemd/system/learnify.service)",
          code: `[Unit]
Description=Learnify Web Application
After=network.target

[Service]
Type=simple
User=ubuntu
WorkingDirectory=/opt/learnify
ExecStart=/usr/bin/node server.js
Restart=always
RestartSec=5
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target`,
          pitfalls: [
            "Menjalankan proses aplikasi di terminal SSH biasa tanpa `systemd` atau Docker — begitu SSH ditutup, aplikasi langsung mati.",
            "Lupa menjalankan `sudo systemctl daemon-reload` setelah mengubah isi file `.service`.",
          ],
          challenge:
            "Buat file unit service sederhana yang menjalankan skrip pemantauan disk setiap start, lalu periksa log-nya dengan `journalctl`.",
          takeaways: [
            "`Restart=always` menjaga layanan tetap hidup saat terjadi crash tak terduga.",
            "`journalctl -u <service> -n 100` adalah alat diagnosa log paling cepat di Linux.",
          ],
        }),
      },
      {
        title: "SSH Key Authentication & Firewall UFW",
        slug: "ssh-key-ufw-linux",
        bodyText: makeDetailedLesson({
          heading: "Mengamankan Server Linux dengan SSH Key & Firewall UFW",
          analogy:
            "Login SSH dengan password ibarat kunci rumah biasa yang bisa dicoba ditebak pencuri ribuan kali; **SSH Key** ibarat sidik jari kriptografi 256-bit yang nyaris mustahil ditebak, sementara **UFW** menutup semua jendela yang tidak perlu.",
          explanation:
            "Langkah pertama setelah menyewa VPS atau menyiapkan Raspberry Pi server adalah mengaktifkan autentikasi berbasis **Ed25519 SSH Key**, menonaktifkan `PasswordAuthentication`, dan mengaktifkan firewall **UFW** hanya untuk port yang benar-benar dibutuhkan (SSH, HTTP 80, HTTPS 443).",
          codeLang: "bash",
          codeTitle: "Hardening SSH & Konfigurasi Firewall UFW",
          code: `# 1. Di PC lokal: buat SSH key Ed25519 & salin ke server
ssh-keygen -t ed25519 -C "admin@server"
ssh-copy-id ubuntu@192.168.100.184

# 2. Di server Linux: aktifkan firewall UFW
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
sudo ufw status verbose`,
          pitfalls: [
            "Menyalakan `ufw enable` sebelum menjalankan `ufw allow OpenSSH` — Anda bisa terkunci keluar dari server SSH sendiri!",
            "Membiarkan port database (`5432`, `3306`) terbuka ke publik (`0.0.0.0`) tanpa firewall.",
          ],
          challenge:
            "Periksa port yang sedang listening di server Anda dengan `ss -tulpn` dan pastikan hanya port yang diperlukan yang dibuka di firewall.",
          takeaways: [
            "Selalu izinkan port SSH sebelum mengaktifkan UFW.",
            "Gunakan SSH Key Ed25519 dan batasi akses database hanya dari jaringan internal.",
          ],
        }),
      },
    ],
    quizTitle: "Kuis Evaluasi Akhir: Linux & Server DevOps",
    quizSlug: "kuis-akhir-linux",
    quizIntro: makeQuizGuide(
      "Linux Terminal & Server Administration untuk DevOps",
      [
        "Menguasai navigasi file, permission (`chmod`/`chown`), pipe, dan pencarian teks (`grep`/`find`)",
        "Mengelola proses dan service background menggunakan `systemd` serta `journalctl`",
        "Mengamankan server dengan SSH Key, firewall UFW, dan reverse proxy Nginx",
      ],
      "Siapkan konfigurasi server Linux simulasi: atur user non-root, aktifkan UFW (SSH, 80, 443), dan buat unit service `systemd`.",
    ),
    quizzes: [
      {
        question: "Perintah apa yang melihat 50 baris log terakhir dari service `nginx` di systemd?",
        options: ["cat /etc/nginx", "journalctl -u nginx -n 50", "ls -la nginx", "chmod 755 nginx"],
        correctOption: 1,
        explanation: "`journalctl -u <service>` menampilkan log dari unit systemd.",
      },
      {
        question: "Arti dari permission `chmod 755 script.sh` untuk pemilik (owner) adalah...",
        options: ["Read saja", "Read & Write saja", "Read, Write, dan Execute", "Tidak ada akses"],
        correctOption: 2,
        explanation: "Angka 7 (4+2+1) berarti rwx (read, write, execute).",
      },
      {
        question: "Firewall UFW perintah `ufw allow 443/tcp` membuka port untuk protokol apa?",
        options: ["FTP", "HTTPS", "SSH", "PostgreSQL"],
        correctOption: 1,
        explanation: "Port 443 adalah port standar untuk lalu lintas HTTPS.",
      },
    ],
  },
  {
    courseSlug: "keamanan-siber-digital",
    sectionTitle: "Modul Lanjutan: OWASP Top 10 & Pertahanan Aplikasi Web",
    lessons: [
      {
        title: "Memahami OWASP Top 10: SQLi, XSS & Broken Access Control",
        slug: "owasp-top-10-web",
        bodyText: makeDetailedLesson({
          heading: "Mengenal & Mencegah Kerentanan Paling Kritis di OWASP Top 10",
          analogy:
            "OWASP Top 10 adalah daftar 10 penyakit paling berbahaya pada aplikasi web — setiap developer wajib mengenali gejalanya sejak menulis baris kode pertama.",
          explanation:
            "Tiga celah paling sering ditemukan di audit keamanan adalah: **Broken Access Control** (user biasa bisa mengakses data admin atau menjalankan endpoint sensitif), **SQL Injection** (input user mengubah struktur query database), dan **XSS** (skrip berbahaya disisipkan ke halaman agar dieksekusi di browser korban).",
          tableHeader: ["Kerentanan OWASP", "Penyebab Umum", "Pertahanan Utama"],
          tableRows: [
            ["Broken Access Control", "Endpoint tidak mengecek `session` & `role` di server", "Validasi JWT + cek kepemilikan data di setiap route"],
            ["SQL Injection", "String concatenation pada query SQL", "Parameterized Query / ORM (Prisma)"],
            ["XSS (Cross-Site Scripting)", "Render HTML mentah (`dangerouslySetInnerHTML`)", "Escaping otomatis React & sanitasi SVG/HTML"],
          ],
          codeLang: "ts",
          codeTitle: "Pola Aman Mencegah Broken Access Control (IDOR)",
          code: `export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  const user = await requireValidUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Jangan hanya WHERE id = params.id! Sertakan userId agar user lain tidak bisa menghapus
  const deleted = await prisma.note.deleteMany({
    where: {
      id: params.id,
      userId: user.id,
    },
  });

  if (deleted.count === 0) {
    return NextResponse.json({ error: "Tidak ditemukan atau akses ditolak" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}`,
          pitfalls: [
            "Hanya menyembunyikan tombol Admin di frontend UI tanpa memvalidasi `user.role === 'admin'` di API backend.",
            "Menjalankan kode input pengguna di server dengan `eval()` atau `child_process.exec()` tanpa isolasi sandbox.",
          ],
          challenge:
            "Audit semua endpoint `PATCH` dan `DELETE` di aplikasi Anda dan pastikan setiap query menyertakan pemeriksaan `userId` pemilik data.",
          takeaways: [
            "Jangan pernah percaya input atau validasi dari sisi client saja.",
            "Cegah IDOR dengan memverifikasi kepemilikan resource pada setiap query mutasi.",
          ],
        }),
      },
      {
        title: "Rate Limiting, Password Hashing & Audit Log",
        slug: "rate-limit-hashing-cyber",
        bodyText: makeDetailedLesson({
          heading: "Pertahanan Berlapis: Rate Limiting, Hashing Adaptif & Audit Log",
          analogy:
            "Jika pintu utama terkunci kuat, pencuri tetap bisa mencoba menggedor ribuan kali per detik — **Rate Limiting** membatasi kecepatan ketukan, **bcrypt/Argon2** memperlambat pengecekan kunci, dan **Audit Log** merekam CCTV-nya.",
          explanation:
            "Password tidak boleh disimpan dalam plaintext maupun hash cepat seperti MD5/SHA-256. Gunakan **bcrypt** atau **Argon2** yang memiliki *salt* unik dan *cost factor* lambat. Untuk endpoint login, reset password, serta API mahal (AI/Code Runner), terapkan **Rate Limiting** per IP atau per user ID.",
          codeLang: "ts",
          codeTitle: "Rate Limiter Token Bucket Sederhana + Verifikasi Bcrypt",
          code: `import bcrypt from "bcryptjs";

const attempts = new Map<string, { count: number; resetAt: number }>();

export function allowRequest(key: string, maxPerMin = 10): boolean {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || now > entry.resetAt) {
    attempts.set(key, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= maxPerMin) return false;
  entry.count++;
  return true;
}

export async function verifyUserPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}`,
          pitfalls: [
            "Memberi pesan error login yang terlalu spesifik ('Email salah' vs 'Password salah') sehingga mempermudah enumerasi akun.",
            "Menyimpan token/password di log server.",
          ],
          challenge:
            "Tambahkan rate limiting 5 percobaan per menit pada endpoint login dan catat kegagalan berulang ke tabel log keamanan.",
          takeaways: [
            "Gunakan bcrypt/Argon2 untuk hashing password dengan salt otomatis.",
            "Terapkan rate limiting pada login, webhook, AI, dan code execution endpoint.",
          ],
        }),
      },
    ],
    quizTitle: "Kuis Evaluasi Akhir: Keamanan Siber",
    quizSlug: "kuis-akhir-cybersecurity",
    quizIntro: makeQuizGuide(
      "Keamanan Siber & Perlindungan Digital",
      [
        "Mengenali ancaman Phishing, Social Engineering, Malware, dan keamanan WiFi",
        "Memahami OWASP Top 10 (SQL Injection, XSS, Broken Access Control / IDOR)",
        "Menerapkan password hashing adaptif (`bcrypt`/`Argon2`), rate limiting, dan prinsip least privilege",
      ],
      "Lakukan security checklist pada sebuah API CRUD sederhana: tambahkan guard autentikasi, validasi kepemilikan data, dan rate limiter.",
    ),
    quizzes: [
      {
        question: "Cara paling efektif mencegah serangan SQL Injection adalah...",
        options: [
          "Menyembunyikan URL API",
          "Menggunakan Parameterized Query / Prepared Statements",
          "Mengubah nama tabel",
          "Memakai HTTP biasa",
        ],
        correctOption: 1,
        explanation: "Parameterized query memisahkan kode SQL dari data input pengguna.",
      },
      {
        question: "Mengapa password harus di-hash menggunakan bcrypt/Argon2, bukan SHA-256 polos?",
        options: [
          "SHA-256 terlalu lambat",
          "bcrypt/Argon2 lambat secara sengaja & memiliki salt otomatis untuk menahan brute-force",
          "bcrypt dapat di-dekripsi kembali ke teks asli",
          "SHA-256 tidak bisa menyimpan angka",
        ],
        correctOption: 1,
        explanation: "Algoritma password hashing adaptif memperlambat serangan GPU brute-force.",
      },
      {
        question: "Serangan yang menyisipkan skrip berbahaya agar berjalan di browser pengguna lain disebut...",
        options: ["DDoS", "Cross-Site Scripting (XSS)", "ARP Spoofing", "Port Scanning"],
        correctOption: 1,
        explanation: "XSS mengeksekusi JavaScript berbahaya pada konteks browser korban.",
      },
    ],
  },
  {
    courseSlug: "algoritma-struktur-data-cs",
    sectionTitle: "Modul Lanjutan: Tree, Heap & Pola Coding Interview",
    lessons: [
      {
        title: "Binary Search Tree (BST) & Heap / Priority Queue",
        slug: "bst-heap-algoritma",
        bodyText: makeDetailedLesson({
          heading: "Memahami Tree, Binary Search Tree & Priority Queue (Heap)",
          analogy:
            "BST ibarat kamus bercabang dua (lebih kecil ke kiri, lebih besar ke kanan), sedangkan **Min-Heap** ibarat ruang gawat darurat rumah sakit: pasien paling kritis selalu ditangani paling dulu dalam waktu $O(1)$.",
          explanation:
            "Struktur data hirarkis memungkinkan pencarian, pengurutan parsial, dan penjadwalan jauh lebih cepat dibanding array biasa. Pada **Min-Heap**, elemen terkecil selalu berada di root (`heap[0]`), sementara penyisipan dan penghapusan root hanya butuh $O(\\log n)$ — menjadikannya mesin di balik algoritma jalur terpendek **Dijkstra**.",
          tableHeader: ["Struktur Data", "Cari / Peek Min", "Insert", "Delete"],
          tableRows: [
            ["Array Tak Terurut", "$O(n)$", "$O(1)$", "$O(n)$"],
            ["Balanced BST", "$O(\\log n)$", "$O(\\log n)$", "$O(\\log n)$"],
            ["Binary Min-Heap", "Peek $O(1)$", "$O(\\log n)$", "$O(\\log n)$"],
          ],
          codeLang: "ts",
          codeTitle: "Implementasi Min-Heap Sederhana di TypeScript",
          code: `class MinHeap {
  private data: number[] = [];

  push(val: number) {
    this.data.push(val);
    let idx = this.data.length - 1;
    while (idx > 0) {
      const parent = Math.floor((idx - 1) / 2);
      if (this.data[parent] <= this.data[idx]) break;
      [this.data[parent], this.data[idx]] = [this.data[idx], this.data[parent]];
      idx = parent;
    }
  }

  peek(): number | undefined {
    return this.data[0];
  }
}

const h = new MinHeap();
[15, 4, 20, 2].forEach((n) => h.push(n));
console.log("Elemen terkecil:", h.peek());`,
          pitfalls: [
            "Memasukkan data yang sudah terurut ke BST biasa tanpa penyeimbangan (*self-balancing*) sehingga pohon merosot menjadi linked list $O(n)$.",
            "Melakukan `array.sort()` berulang kali di dalam loop padahal cukup memakai Heap $O(\\log n)$.",
          ],
          challenge:
            "Tambahkan method `pop(): number | undefined` pada kelas `MinHeap` di atas untuk mengambil lalu menyusun ulang (*heapify down*) elemen root.",
          takeaways: [
            "Gunakan Heap saat butuh mengambil elemen minimum/maksimum secara dinamis dan berulang.",
            "Kompleksitas operasi dasar Heap adalah $O(\\log n)$.",
          ],
        }),
      },
      {
        title: "Two Pointers & Sliding Window Pattern",
        slug: "two-pointers-sliding-window",
        bodyText: makeDetailedLesson({
          heading: "Mengubah Solusi $O(n^2)$ Menjadi $O(n)$ dengan Two Pointers & Sliding Window",
          analogy:
            "Daripada menghitung ulang seluruh penumpang setiap kereta bergerak satu gerbong (brute force), **Sliding Window** cukup mengurangi 1 penumpang yang keluar di belakang dan menambah 1 penumpang yang masuk di depan.",
          explanation:
            "Dua pola paling populer dalam wawancara teknis (*coding interview*) adalah **Two Pointers** (dua penunjuk yang bergerak saling mendekat/searah pada array terurut) dan **Sliding Window** (jendela rentang indeks kontinu yang membesar dan menyusut sesuai kondisi).",
          codeLang: "ts",
          codeTitle: "Mencari Jumlah Maksimum Subarray Berukuran k dalam $O(n)$",
          code: `function maxSubarraySum(nums: number[], k: number): number {
  if (nums.length < k || k <= 0) return 0;
  let windowSum = 0;
  let maxSum = -Infinity;

  for (let right = 0; right < nums.length; right++) {
    windowSum += nums[right];
    if (right >= k - 1) {
      maxSum = Math.max(maxSum, windowSum);
      windowSum -= nums[right - (k - 1)];
    }
  }
  return maxSum;
}

console.log("Max sum:", maxSubarraySum([2, 1, 5, 1, 3, 2], 3)); // 9 (5+1+3)`,
          pitfalls: [
            "Lupa memeriksa kasus batas ketika panjang array lebih kecil daripada `k`.",
            "Menggunakan nested loop $O(n^2)$ ketika input array mencapai $10^5$ elemen (berujung *Time Limit Exceeded*).",
          ],
          challenge:
            "Selesaikan masalah 'Longest Substring Without Repeating Characters' menggunakan Sliding Window + `Set<string>` dalam kompleksitas $O(n)$.",
          takeaways: [
            "Sliding Window sangat ampuh untuk masalah subarray atau substring kontinu.",
            "Two Pointers efektif untuk pasangan nilai pada array terurut atau pengecekan palindrom.",
          ],
        }),
      },
    ],
    quizTitle: "Kuis Evaluasi Akhir: Algoritma & Struktur Data",
    quizSlug: "kuis-akhir-algoritma",
    quizIntro: makeQuizGuide(
      "Algoritma & Struktur Data (Computer Science)",
      [
        "Menganalisis kompleksitas waktu dan ruang menggunakan notasi Big-O",
        "Menguasai Stack, Queue, Hash Table, Tree/BST, Heap, dan Graph (BFS/DFS)",
        "Menerapkan Rekursi, Dynamic Programming, Greedy, Backtracking, dan Sliding Window",
      ],
      "Implementasikan struktur data `MinHeap` atau penyelesaian soal `Two Sum` & `Max Subarray` lalu uji kompleksitas waktunya di Playground.",
    ),
    quizzes: [
      {
        question: "Berapakah kompleksitas waktu pencarian Binary Search pada array terurut berukuran n?",
        options: ["O(1)", "O(log n)", "O(n)", "O(n^2)"],
        correctOption: 1,
        explanation: "Binary Search membagi ruang pencarian menjadi dua di setiap langkah.",
      },
      {
        question: "Struktur data manakah yang bekerja dengan prinsip LIFO (Last In, First Out)?",
        options: ["Queue", "Stack", "Hash Table", "Linked List"],
        correctOption: 1,
        explanation: "Stack mengeluarkan elemen yang terakhir dimasukkan.",
      },
      {
        question: "Algoritma penelusuran Graph yang cocok untuk mencari jalur terpendek pada graph tanpa bobot adalah...",
        options: ["DFS", "BFS", "Bubble Sort", "Quick Sort"],
        correctOption: 1,
        explanation: "BFS menelusuri graph lapis demi lapis berdasarkan jarak hop minimum.",
      },
    ],
  },
  {
    courseSlug: "cpp-pemula-nol-ke-aplikasi",
    sectionTitle: "Modul Lanjutan: Smart Pointers & Concurrency Modern C++",
    lessons: [
      {
        title: "RAII & Smart Pointers (unique_ptr, shared_ptr)",
        slug: "smart-pointers-raii-cpp",
        bodyText: makeDetailedLesson({
          heading: "Manajemen Memori Bebas Bocor dengan RAII & Smart Pointers",
          analogy:
            "Pointer mentah (`new`/`delete`) ibarat meminjam buku perpustakaan dan harus ingat mengembalikannya secara manual — jika lupa saat terjadi error, buku hilang selamanya (*memory leak*). **Smart Pointer** otomatis mengembalikan buku begitu kita keluar dari ruangan (*scope*).",
          explanation:
            "Prinsip **RAII (Resource Acquisition Is Initialization)** mengikat umur alokasi memori heap ke umur objek stack. Di C++ modern (C++14 ke atas), gunakan `std::make_unique` untuk kepemilikan tunggal dan `std::make_shared` bila beberapa objek perlu berbagi kepemilikan.",
          tableHeader: ["Smart Pointer", "Kepemilikan", "Overhead"],
          tableRows: [
            ["`std::unique_ptr<T>`", "Tunggal (*exclusive*), tidak bisa di-copy", "Nol overhead dibanding raw pointer"],
            ["`std::shared_ptr<T>`", "Bersama (*reference counting*)", "Sedikit overhead counter atomik"],
            ["`std::weak_ptr<T>`", "Pengamat tanpa menambah counter", "Memutus circular reference"],
          ],
          codeLang: "cpp",
          codeTitle: "Penggunaan `std::unique_ptr` yang Aman",
          code: `#include <iostream>
#include <memory>
#include <string>

struct Course {
  std::string title;
  Course(std::string t) : title(std::move(t)) {}
};

int main() {
  auto c = std::make_unique<Course>("Modern C++");
  std::cout << "Kursus: " << c->title << "\\n";
  return 0; // Destructor & delete otomatis terpanggil di sini!
}`,
          pitfalls: [
            "Masih memakai `new` dan `delete` manual di kode aplikasi modern.",
            "Membuat siklus saling menunjuk dua `std::shared_ptr` tanpa `std::weak_ptr` sehingga memori tidak pernah dibebaskan.",
          ],
          challenge:
            "Ubah kelas manajemen buku perpustakaan Anda dari raw pointer menjadi `std::vector<std::unique_ptr<Book>>`.",
          takeaways: [
            "Utamakan `std::unique_ptr` sebagai default saat butuh alokasi dinamis.",
            "RAII menjamin memori dan file handle tetap dibersihkan meski terjadi exception.",
          ],
        }),
      },
      {
        title: "Multithreading Dasar dengan std::thread & std::mutex",
        slug: "multithreading-mutex-cpp",
        bodyText: makeDetailedLesson({
          heading: "Pemrograman Konkuren Aman dengan `std::thread` & `std::mutex`",
          analogy:
            "Dua thread menulis ke variabel yang sama tanpa kunci ibarat dua orang menulis di baris buku yang sama sekaligus — hasilnya kacau (*race condition*). `std::mutex` adalah kunci giliran bicara agar data tetap utuh.",
          explanation:
            "C++ standar menyediakan `<thread>` dan `<mutex>` untuk memanfaatkan banyak core CPU. Selalu bungkus penguncian mutex dengan `std::lock_guard` (berbasis RAII) agar mutex otomatis terbuka meski fungsi keluar lebih awal karena `return` atau `throw`.",
          codeLang: "cpp",
          codeTitle: "Counter Aman Multi-Thread dengan `std::lock_guard`",
          code: `#include <iostream>
#include <mutex>
#include <thread>
#include <vector>

int main() {
  int total = 0;
  std::mutex mtx;

  auto worker = [&]() {
    for (int i = 0; i < 1000; ++i) {
      std::lock_guard<std::mutex> lock(mtx);
      ++total;
    }
  };

  std::thread t1(worker);
  std::thread t2(worker);
  t1.join();
  t2.join();

  std::cout << "Total pasti 2000: " << total << "\\n";
  return 0;
}`,
          pitfalls: [
            "Memanggil `mtx.lock()` dan `mtx.unlock()` manual tanpa `lock_guard` — jika terjadi exception di tengah jalan, terjadi *deadlock* permanen.",
            "Lupa memanggil `.join()` atau `.detach()` sebelum objek `std::thread` keluar dari scope.",
          ],
          challenge:
            "Buat 4 thread yang secara bersamaan menambahkan pesan log ke satu `std::vector<std::string>` yang dilindungi `std::mutex`.",
          takeaways: [
            "Lindungi setiap data bersama yang dimodifikasi multi-thread dengan `std::mutex` dan `std::lock_guard`.",
            "Selalu panggil `join()` pada setiap `std::thread` sebelum program berakhir.",
          ],
        }),
      },
    ],
    quizTitle: "Kuis Evaluasi Akhir: C++ Modern",
    quizSlug: "kuis-akhir-cpp",
    quizIntro: makeQuizGuide(
      "C++ dari Pemula: Nol ke Aplikasi Nyata",
      [
        "Menguasai tipe data, pointer, referensi, OOP, dan File I/O di C++",
        "Menggunakan STL (`vector`, `map`, `algorithm`), Template, dan Lambda Expression",
        "Menerapkan RAII, Smart Pointers (`unique_ptr`/`shared_ptr`), dan dasar `std::thread`",
      ],
      "Bangun aplikasi CLI pencatat skor ujian menggunakan `std::vector`, `std::unique_ptr`, dan penyimpanan file teks.",
    ),
    quizzes: [
      {
        question: "Smart pointer C++ mana yang memiliki kepemilikan tunggal (exclusive ownership) atas suatu objek?",
        options: ["std::shared_ptr", "std::unique_ptr", "std::weak_ptr", "raw pointer"],
        correctOption: 1,
        explanation: "`std::unique_ptr` memastikan hanya satu pemilik objek pada satu waktu.",
      },
      {
        question: "Container STL mana yang menyimpan array dinamis yang ukurannya bisa bertambah otomatis?",
        options: ["std::array", "std::vector", "std::tuple", "std::bitset"],
        correctOption: 1,
        explanation: "`std::vector` mengelola memori heap dinamis secara otomatis.",
      },
      {
        question: "Apa fungsi `std::mutex` pada pemrograman multithreading C++?",
        options: [
          "Mempercepat kompilasi",
          "Mencegah race condition saat beberapa thread mengakses data yang sama",
          "Menghapus file sementara",
          "Mengubah tipe integer menjadi string",
        ],
        correctOption: 1,
        explanation: "Mutex menjaga agar hanya satu thread yang mengakses critical section dalam satu waktu.",
      },
    ],
  },
  {
    courseSlug: "php-bahasa-website-dunia",
    sectionTitle: "Modul Lanjutan: Composer, PSR-4 & Keamanan PDO",
    lessons: [
      {
        title: "Autoloading PSR-4 & Manajemen Paket dengan Composer",
        slug: "composer-psr4-php",
        bodyText: makeDetailedLesson({
          heading: "Struktur Proyek PHP Profesional dengan Composer & Standar PSR-4",
          analogy:
            "Menulis `require_once` di setiap file PHP mirip mencari buku satu per satu di gudang; **Composer PSR-4** memetakan namespace ke folder sehingga kelas langsung dimuat otomatis saat dibutuhkan.",
          explanation:
            "PHP modern sangat terstruktur berkat **Composer** (package manager) dan standar **PSR-4** (autoloading). Dengan satu baris `require 'vendor/autoload.php';`, seluruh kelas aplikasi di folder `src/` dan library pihak ketiga siap dipanggil lewat `use App\\...;`.",
          codeLang: "json",
          codeTitle: "Konfigurasi `composer.json` dengan PSR-4",
          code: `{
  "name": "learnify/php-app",
  "require": {
    "php": "^8.2"
  },
  "autoload": {
    "psr-4": {
      "App\\\\": "src/"
    }
  }
}`,
          pitfalls: [
            "Menulis nama file kelas tidak sama persis (case-sensitive) dengan nama class di Linux server — misalnya file `user.php` padahal kelasnya `User`.",
            "Meng-commit folder `vendor/` ke Git alih-alih cukup `composer.json` dan `composer.lock`.",
          ],
          challenge:
            "Inisialisasi proyek PHP dengan `composer init`, aktifkan autoload `App\\` ke folder `src/`, lalu jalankan `composer dump-autoload`.",
          takeaways: [
            "PSR-4 menjaga struktur namespace dan folder tetap konsisten.",
            "Selalu samakan kapitalisasi nama file dengan nama class PHP.",
          ],
        }),
      },
      {
        title: "Prepared Statements PDO & Penanganan Error Aman",
        slug: "pdo-prepared-statements-php",
        bodyText: makeDetailedLesson({
          heading: "Mengakses Database Secara Aman di PHP dengan PDO Prepared Statements",
          analogy:
            "Menggabungkan input user langsung ke string SQL ibarat mengizinkan tamu menulis instruksi di kontrak kerja; **Prepared Statement** menempatkan input tamu ke kotak formulir terpisah yang tidak bisa mengubah aturan kontrak.",
          explanation:
            "Ekstensi **PDO (PHP Data Objects)** mendukung berbagai database (MySQL, PostgreSQL, SQLite) dengan satu API konsisten. Aktifkan `PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION` dan `PDO::ATTR_EMULATE_PREPARES => false`, lalu selalu gunakan placeholder `:param`.",
          codeLang: "php",
          codeTitle: "Query Aman Login Pengguna dengan PDO",
          code: `<?php
declare(strict_types=1);

$pdo = new PDO($dsn, $dbUser, $dbPass, [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES => false,
]);

$stmt = $pdo->prepare("SELECT id, email, password FROM users WHERE email = :email LIMIT 1");
$stmt->execute(["email" => $inputEmail]);
$user = $stmt->fetch();

if ($user && password_verify($inputPassword, $user["password"])) {
    echo "Login berhasil!";
}`,
          pitfalls: [
            "Menggunakan fungsi usang `mysql_*` atau menggabungkan `$_POST['email']` langsung ke string SQL.",
            "Menampilkan pesan `PDOException->getMessage()` mentah ke browser di lingkungan produksi (membocorkan nama tabel/host).",
          ],
          challenge:
            "Buat skrip CRUD mini berbasis PDO untuk tabel `notes` dengan Prepared Statement pada seluruh query `SELECT`, `INSERT`, dan `DELETE`.",
          takeaways: [
            "Prepared Statements di PDO adalah pertahanan wajib terhadap SQL Injection.",
            "Gunakan `password_hash()` dan `password_verify()` untuk autentikasi PHP.",
          ],
        }),
      },
    ],
    quizTitle: "Kuis Evaluasi Akhir: PHP Modern",
    quizSlug: "kuis-akhir-php",
    quizIntro: makeQuizGuide(
      "PHP: Bahasa yang Menggerakkan 75% Website Dunia",
      [
        "Menguasai sintaks PHP 8+, array asosiatif, form handling, dan sesi/cookie",
        "Menerapkan OOP, namespace, Composer, dan standar PSR-4",
        "Mengakses database dengan aman menggunakan PDO Prepared Statements",
      ],
      "Bangun API REST mini dengan PHP 8 + PDO untuk mengelola daftar buku (GET, POST, DELETE) yang aman dari SQL Injection.",
    ),
    quizzes: [
      {
        question: "Tool standar apa yang digunakan untuk manajemen dependency dan autoloading di PHP?",
        options: ["NPM", "Composer", "Pip", "Cargo"],
        correctOption: 1,
        explanation: "Composer adalah dependency manager standar ekosistem PHP.",
      },
      {
        question: "Bagaimana cara aman menjalankan query dengan input user di PHP PDO?",
        options: [
          "Langsung menggabungkan string SQL",
          "Menggunakan prepare() dan execute() (Prepared Statement)",
          "Memakai eval()",
          "Menyimpan query di cookie",
        ],
        correctOption: 1,
        explanation: "Prepared statement memisahkan struktur query dari parameter input.",
      },
      {
        question: "Fungsi PHP mana yang tepat untuk memverifikasi hash password yang dibuat dengan `password_hash()`?",
        options: ["md5_check()", "password_verify()", "sha1()", "crypt_match()"],
        correctOption: 1,
        explanation: "`password_verify($plain, $hash)` memvalidasi password secara aman.",
      },
    ],
  },
  {
    courseSlug: "laravel-web-app-php-profesional",
    sectionTitle: "Modul Lanjutan: Queue Jobs, Events & Automated Testing",
    lessons: [
      {
        title: "Background Queue Jobs & Email Asinkron di Laravel",
        slug: "queue-jobs-laravel",
        bodyText: makeDetailedLesson({
          heading: "Mempercepat Respons Aplikasi Laravel dengan Queue & Background Jobs",
          analogy:
            "Saat pelanggan memesan kaus cetak custom, kasir tidak menahan antrean selama 30 menit menunggu mesin cetak selesai — kasir mencatat tiket pesanan (**Queue Job**) dan pelanggan langsung menerima struk dalam 1 detik.",
          explanation:
            "Operasi seperti mengirim email SMTP, menghasilkan PDF sertifikat, atau memanggil API AI membutuhkan waktu beberapa detik. Dengan mengimplementasikan `ShouldQueue` di Laravel dan menjalankan worker (`php artisan queue:work`), request HTTP user selesai seketika sementara pekerjaan berat diproses di latar belakang.",
          tableHeader: ["Skenario", "Tanpa Queue", "Dengan Laravel Queue"],
          tableRows: [
            ["Kirim email konfirmasi", "User menunggu 2–5 detik", "Respons < 100ms, email dikirim worker"],
            ["Generate PDF massal", "Berisiko HTTP Timeout", "Diproses bertahap & ada mekanisme retry"],
          ],
          codeLang: "php",
          codeTitle: "Membuat & Menjalankan Job Asinkron di Laravel",
          code: `<?php
namespace App\\Jobs;

use App\\Models\\User;
use Illuminate\\Contracts\\Queue\\ShouldQueue;
use Illuminate\\Foundation\\Queue\\Queueable;

class SendCertificateJob implements ShouldQueue
{
    use Queueable;
    public int $tries = 3;

    public function __construct(public User $user, public string $courseTitle) {}

    public function handle(): void
    {
        // Kirim email atau render PDF sertifikat di background
    }
}

// Pemanggilan di Controller:
// SendCertificateJob::dispatch($user, $course->title);`,
          pitfalls: [
            "Lupa menjalankan `php artisan queue:work` (melalui Supervisor/systemd) di server produksi sehingga job menumpuk di database.",
            "Mengirim objek besar atau file biner ke payload Job alih-alih cukup ID modelnya.",
          ],
          challenge:
            "Buat satu Job `SendWelcomeNotification` yang mengimplementasikan `ShouldQueue` dengan `public int $tries = 3;` dan uji dengan `QUEUE_CONNECTION=database`.",
          takeaways: [
            "Queue meningkatkan skalabilitas dan pengalaman pengguna secara signifikan.",
            "Selalu atur `$tries` dan monitor `failed_jobs` di produksi.",
          ],
        }),
      },
      {
        title: "Feature Testing dengan Artisan & PHPUnit/Pest",
        slug: "feature-testing-laravel",
        bodyText: makeDetailedLesson({
          heading: "Menjaga Kualitas Aplikasi Laravel dengan Feature Testing Otomatis",
          analogy:
            "Feature Test seperti checklist penerbangan pilot sebelum lepas landas: memastikan seluruh rute penting, otorisasi, dan database tetap bekerja sempurna setiap kali ada perubahan kode.",
          explanation:
            "Laravel menyediakan helper pengujian HTTP dan database (`RefreshDatabase`) bawaan yang sangat ekspresif. Kita dapat mensimulasikan user login dengan `$this->actingAs($user)`, mengirim request `postJson`, lalu memeriksa status HTTP dan isi tabel database sekaligus.",
          codeLang: "php",
          codeTitle: "Contoh Feature Test Otorisasi & Pembuatan Kursus",
          code: `<?php
namespace Tests\\Feature;

use App\\Models\\User;
use Illuminate\\Foundation\\Testing\\RefreshDatabase;
use Tests\\TestCase;

class CourseAccessTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_cannot_access_instructor_dashboard(): void
    {
        $this->get('/instructor')->assertRedirect('/login');
    }

    public function test_student_can_view_published_courses(): void
    {
        $student = User::factory()->create(['role' => 'student']);
        $this->actingAs($student)->get('/courses')->assertOk();
    }
}`,
          pitfalls: [
            "Menjalankan test langsung ke database produksi — selalu pastikan `phpunit.xml` mengarah ke database test terpisah atau SQLite `:memory:`.",
            "Hanya menguji skenario sukses (200 OK) tanpa menguji skenario unauthorized (401/403) dan validasi gagal (422).",
          ],
          challenge:
            "Tambahkan test untuk memastikan user dengan role `student` mendapat status `403` saat mencoba mengakses endpoint admin.",
          takeaways: [
            "Gunakan `RefreshDatabase` agar setiap test berjalan pada kondisi database bersih.",
            "Jalankan `php artisan test` di CI sebelum merge ke branch utama.",
          ],
        }),
      },
    ],
    quizTitle: "Kuis Evaluasi Akhir: Laravel Profesional",
    quizSlug: "kuis-akhir-laravel",
    quizIntro: makeQuizGuide(
      "Laravel: Membangun Web App PHP Secara Profesional",
      [
        "Menguasai arsitektur MVC, Routing, Blade/API Resource, dan Middleware Laravel",
        "Mengelola database dengan Migration, Eloquent ORM, dan relasi antar-model",
        "Menerapkan Queue Jobs asinkron serta Feature Testing otomatis",
      ],
      "Bangun modul API Enrollment Laravel lengkap dengan Form Request Validation, Eloquent relation, Queue Job notifikasi, dan Feature Test.",
    ),
    quizzes: [
      {
        question: "ORM bawaan Laravel yang memetakan tabel database ke model PHP disebut...",
        options: ["Doctrine", "Eloquent", "Hibernate", "Sequelize"],
        correctOption: 1,
        explanation: "Eloquent adalah ORM ActiveRecord bawaan Laravel.",
      },
      {
        question: "Apa manfaat memindahkan pengiriman email ke Laravel Queue?",
        options: [
          "Menghapus database migrasi",
          "Membuat respons HTTP ke pengguna jauh lebih cepat karena proses berjalan di latar belakang",
          "Menggantikan file .env",
          "Mematikan middleware CSRF",
        ],
        correctOption: 1,
        explanation: "Queue mengeksekusi job berat secara asinkron di worker terpisah.",
      },
      {
        question: "Perintah Artisan apa yang menjalankan seluruh test aplikasi Laravel?",
        options: ["php artisan serve", "php artisan test", "php artisan route:list", "php artisan tinker"],
        correctOption: 1,
        explanation: "`php artisan test` menjalankan suite PHPUnit/Pest.",
      },
    ],
  },
  {
    courseSlug: "mastering-iot-esp32",
    sectionTitle: "Modul Evaluasi: Kuis Akhir IoT & ESP32",
    lessons: [],
    quizTitle: "Kuis Evaluasi Akhir: IoT & ESP32",
    quizSlug: "kuis-akhir-iot-esp32",
    quizIntro: makeQuizGuide(
      "Mastering IoT & ESP32: Dari Sensor ke Cloud",
      [
        "Memahami arsitektur GPIO, ADC, PWM, dan pembacaan sensor DHT/LDR pada ESP32",
        "Mengirim dan menerima data telemetri realtime menggunakan WiFi, HTTP REST, dan protokol MQTT",
        "Menerapkan praktik keamanan perangkat IoT, Deep Sleep hemat daya, dan OTA update",
      ],
      "Rancang skema node sensor suhu-kelembaban ESP32 yang mengirim data setiap 30 detik ke broker MQTT dengan mode Deep Sleep di antara pengiriman.",
    ),
    quizzes: [
      {
        question: "Protokol komunikasi ringan berbasis publish-subscribe yang paling umum dipakai pada perangkat IoT ESP32 adalah...",
        options: ["FTP", "MQTT", "SMTP", "POP3"],
        correctOption: 1,
        explanation: "MQTT sangat ringan dan hemat bandwidth untuk telemetri IoT.",
      },
      {
        question: "Fungsi ADC (Analog-to-Digital Converter) pada ESP32 adalah...",
        options: [
          "Mengubah sinyal tegangan analog sensor menjadi nilai digital",
          "Menghubungkan ESP32 ke HDMI",
          "Memformat SD Card",
          "Menggantikan WiFi",
        ],
        correctOption: 0,
        explanation: "ADC membaca tegangan analog sensor (misal potensiometer/LDR) menjadi angka digital.",
      },
      {
        question: "Teknik PWM (Pulse Width Modulation) pada pin GPIO digunakan untuk...",
        options: [
          "Mengatur kecerahan LED atau kecepatan motor DC",
          "Menyimpan password WiFi permanen",
          "Mengompilasi kode C++",
          "Meningkatkan ukuran flash memory",
        ],
        correctOption: 0,
        explanation: "PWM memvariasikan duty cycle sinyal digital untuk mengontrol daya keluaran.",
      },
    ],
  },
];

export async function seedEnrichments(prisma: PrismaClient) {
  let addedLessons = 0;
  let addedQuizzes = 0;

  for (const item of ENRICHMENTS) {
    const course = await prisma.course.findUnique({
      where: { slug: item.courseSlug },
      include: { sections: { orderBy: { orderIndex: "desc" }, take: 1 } },
    });

    if (!course) {
      console.warn(`[Enrichment] Course slug not found: ${item.courseSlug}`);
      continue;
    }

    const alreadySeeded = await prisma.lesson.findFirst({
      where: { slug: item.quizSlug, section: { courseId: course.id } },
    });
    if (alreadySeeded) {
      continue;
    }

    const nextOrderIndex = (course.sections[0]?.orderIndex ?? 0) + 1;
    const section = await prisma.section.create({
      data: {
        title: item.sectionTitle,
        orderIndex: nextOrderIndex,
        courseId: course.id,
      },
    });

    let lessonOrder = 1;
    for (const l of item.lessons) {
      await prisma.lesson.create({
        data: {
          title: l.title,
          slug: l.slug,
          contentType: l.contentType ?? "article",
          bodyText: l.bodyText,
          orderIndex: lessonOrder++,
          sectionId: section.id,
        },
      });
      addedLessons++;
    }

    const quizLesson = await prisma.lesson.create({
      data: {
        title: item.quizTitle,
        slug: item.quizSlug,
        contentType: "quiz",
        bodyText: item.quizIntro,
        orderIndex: lessonOrder++,
        sectionId: section.id,
      },
    });
    addedLessons++;

    await prisma.quiz.createMany({
      data: item.quizzes.map((q) => ({
        question: q.question,
        options: q.options,
        correctOption: q.correctOption,
        explanation: q.explanation,
        lessonId: quizLesson.id,
      })),
    });
    addedQuizzes += item.quizzes.length;
  }

  console.log(
    `✨ Enriched courses: +${addedLessons} lessons & +${addedQuizzes} quiz questions across ${ENRICHMENTS.length} courses!`,
  );
}

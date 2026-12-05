import Link from "next/link";
import { WifiOff } from "lucide-react";

export const metadata = {
  title: "Sedang Offline | Learnify",
};

export default function OfflinePage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 text-center bg-gray-50 dark:bg-gray-950">
      <div className="w-16 h-16 rounded-full bg-gray-200 dark:bg-gray-800 text-gray-500 flex items-center justify-center mb-4">
        <WifiOff className="w-8 h-8" />
      </div>
      <h1 className="text-2xl font-black text-gray-900 dark:text-white mb-2">
        Kamu sedang offline
      </h1>
      <p className="text-sm text-gray-500 dark:text-gray-400 max-w-sm mb-6">
        Halaman ini belum tersimpan di perangkat. Materi yang sudah pernah kamu
        buka tetap bisa dibaca tanpa internet. Sambungkan internet untuk
        melanjutkan belajar.
      </p>
      <Link
        href="/dashboard"
        className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 transition"
      >
        Coba Buka Dashboard
      </Link>
    </div>
  );
}

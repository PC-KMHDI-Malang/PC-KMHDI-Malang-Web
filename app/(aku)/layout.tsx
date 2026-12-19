import { Plus_Jakarta_Sans } from "next/font/google";

// Font di-host sendiri oleh Next (tanpa permintaan ke Google saat pengunjung membuka halaman).
const font = Plus_Jakarta_Sans({ subsets: ["latin"], display: "swap" });

// Halaman pendaftaran (aku.kmhdimalang.org) berdiri sendiri: tanpa navbar, footer, chatbot, atau
// popup iklan milik situs publik, supaya pendaftar fokus ke formulir. Latar mengikuti situs
// utama (merah marun + cahaya lembut seperti footer).
export default function AkuLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${font.className} relative min-h-screen overflow-x-clip bg-slate-50 dark:bg-[#0a0a0a]`}>
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-gradient-to-b from-red-600/[0.08] via-rose-500/[0.03] to-transparent dark:from-red-600/15 dark:via-red-900/5" />
      <div aria-hidden className="pointer-events-none absolute -right-32 -top-32 h-80 w-80 rounded-full bg-red-600/10 blur-[110px] dark:bg-red-600/15" />
      <div aria-hidden className="pointer-events-none absolute -left-32 top-64 h-72 w-72 rounded-full bg-rose-500/10 blur-[120px] dark:bg-rose-600/10" />
      <div className="relative">{children}</div>
    </div>
  );
}

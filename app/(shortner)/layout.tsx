import { Plus_Jakarta_Sans } from "next/font/google";

// Font yang sama dengan halaman pendaftaran (app/(aku)/layout.tsx); di-host sendiri oleh Next.
const font = Plus_Jakarta_Sans({ subsets: ["latin"], display: "swap" });

// Pemendek tautan berdiri sendiri: tanpa navbar, footer, chatbot, atau popup iklan situs publik.
// Tampilannya mengikuti halaman publik lain (banner merah marun + kartu putih) — lihat
// app/(public)/mitra/page.tsx. Tombol "Kembali ke website" ada di halamannya.
export default function ShortnerLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${font.className} min-h-screen bg-white transition-colors dark:bg-[#0a0a0c]`}>{children}</div>;
}

import type { Metadata } from "next";
import Image from "next/image";
import { CalendarClock, ShieldCheck } from "lucide-react";

import { Mascot } from "@/components/mpab/Mascot";
import MpabStepper from "@/components/mpab/MpabStepper";
import { ThemeSwitch } from "@/components/mpab/ThemeSwitch";
import { AKU_URL } from "@/lib/appHost";
import { getMpabState } from "@/lib/mpab/settings";
import { siteConfig } from "@/lib/site";

// Status buka/tutup dibaca langsung dari database dan tidak boleh di-cache.
export const dynamic = "force-dynamic";

const TITLE = "Pendaftaran MPAB 2026 | PC KMHDI Malang";
const DESCRIPTION = "Formulir pendaftaran Masa Penerimaan Anggota Baru (MPAB) 2026 PC KMHDI Malang.";

export const metadata: Metadata = {
  // Tautan gambar pratinjau harus mengarah ke domain pendaftaran (bukan domain utama dari layout root).
  metadataBase: new URL(AKU_URL || siteConfig.url),
  title: "Form Pendaftaran MPAB 2026",
  description: DESCRIPTION,
  robots: { index: false, follow: false },
  openGraph: { type: "website", locale: siteConfig.locale, siteName: siteConfig.name, title: TITLE, description: DESCRIPTION, url: "/" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export default async function DaftarPage() {
  const state = await getMpabState();
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";

  return (
    <main className="mx-auto w-full max-w-2xl px-4 pb-16 pt-6 sm:px-6 sm:pt-8">
      <div className="mb-10 flex items-center justify-between gap-4">
        <a href={siteConfig.url} className="flex items-center gap-3 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-red-500/50">
          <Image src="/image/logo-192.png" alt="" width={44} height={44} priority className="rounded-xl" />
          <span className="leading-tight">
            <span className="block text-[15px] font-extrabold tracking-tight text-slate-900 dark:text-white">PC KMHDI Malang</span>
            <span className="hidden text-[11px] font-medium text-slate-500 sm:block dark:text-slate-400">Kesatuan Mahasiswa Hindu Dharma Indonesia</span>
          </span>
        </a>
        <ThemeSwitch />
      </div>

      <header className="mb-9 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-white/70 px-3.5 py-1 text-xs font-bold tracking-wide text-red-700 backdrop-blur dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300">
          <CalendarClock size={13} /> Penerimaan Anggota Baru
        </span>
        <h1 className="mt-4 text-4xl font-extrabold leading-[1.1] tracking-tight text-slate-900 sm:text-5xl dark:text-white">
          Form Pendaftaran
          <span className="mt-1 block bg-gradient-to-r from-red-600 to-rose-500 bg-clip-text text-transparent">MPAB 2026</span>
        </h1>
        <p className="mt-3 text-sm font-medium text-slate-600 dark:text-slate-400">PC KMHDI Malang</p>
      </header>

      {state.open ? (
        <MpabStepper siteKey={siteKey} />
      ) : (
        <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xl shadow-slate-900/5 sm:p-10 dark:border-white/10 dark:bg-[#111114]">
          <Mascot mood="sleep" className="mx-auto -mt-2 mb-2 w-36 text-slate-900 dark:text-white" />
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Pendaftaran Ditutup</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-400">{state.closedMessage}</p>
        </div>
      )}

      <p className="mt-8 flex items-center justify-center gap-1.5 text-center text-xs text-slate-500 dark:text-slate-500">
        <ShieldCheck size={14} className="text-emerald-600" aria-hidden /> Data Anda dilindungi dan hanya digunakan untuk keperluan MPAB.
      </p>
    </main>
  );
}

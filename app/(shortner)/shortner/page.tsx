import type { Metadata } from "next";
import { ArrowLeft, Link2, ShieldCheck } from "lucide-react";

import { ShortnerForm } from "@/components/shortner/ShortnerForm";
import { ThemeSwitch } from "@/components/mpab/ThemeSwitch";
import { siteConfig } from "@/lib/site";

// The "| PC KMHDI Malang" suffix comes from the title template in the root layout.
export const metadata: Metadata = {
  title: "Pemendek Tautan",
  description: "Pendekkan tautan panjang menjadi alamat singkat kmhdimalang.org/kode yang mudah dibagikan di aplikasi apa pun.",
  alternates: { canonical: "/shortner" },
  openGraph: {
    type: "website",
    title: "Pemendek Tautan | PC KMHDI Malang",
    description: "Pendekkan tautan panjang menjadi alamat singkat yang mudah dibagikan.",
    url: "/shortner",
  },
};

export default function ShortnerPage() {
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";
  const host = new URL(siteConfig.url).hostname.replace(/^www\./, "");

  return (
    <div className="pb-20">
      {/* Banner merah marun, sama seperti halaman publik lain */}
      <div className="relative overflow-hidden bg-gradient-to-br from-red-800 via-red-900 to-red-950 pb-16 pt-6 sm:pt-8">
        <div className="pointer-events-none absolute left-0 top-0 h-52 w-52 rounded-full bg-red-500/20 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 right-0 h-72 w-72 rounded-full bg-rose-400/10 blur-3xl" />

        <div className="relative mx-auto max-w-3xl px-5 text-center sm:px-6 lg:px-8">
          <div className="mb-10 flex items-center justify-between gap-3 text-left">
            <a href={siteConfig.url} className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm font-semibold text-white backdrop-blur-xl transition hover:bg-white/20">
              <ArrowLeft size={16} />
              Kembali ke website
            </a>
            <ThemeSwitch />
          </div>

          <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-semibold text-red-100 backdrop-blur-xl">
            <Link2 size={14} />
            Pemendek Tautan
          </span>
          <h1 className="text-3xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-4xl lg:text-5xl">Pendekkan Tautan Anda</h1>
          <p className="mx-auto mt-3 max-w-xl text-base leading-relaxed text-red-100/80 sm:text-lg">
            Ubah tautan panjang menjadi alamat singkat <strong className="text-white">{host}/kode</strong> yang mudah dibagikan di aplikasi apa pun.
          </p>
        </div>
      </div>

      <div className="relative z-10 mx-auto -mt-6 max-w-2xl px-5 sm:px-6">
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xl transition-colors sm:p-8 dark:border-white/10 dark:bg-[#111114]">
          <ShortnerForm siteKey={siteKey} host={host} />
        </div>
        <p className="mt-5 flex items-start justify-center gap-2 text-center text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          <ShieldCheck size={14} className="mt-0.5 shrink-0 text-emerald-600" aria-hidden />
          Gratis dan tanpa login. Tautan yang menyesatkan atau melanggar dapat dinonaktifkan oleh pengurus.
        </p>
      </div>
    </div>
  );
}

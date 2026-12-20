import type { Metadata } from "next";
import { ArrowLeft, Link2, MessageCircleHeart, ShieldCheck, Sparkles, UserRoundX } from "lucide-react";

import { ShortnerForm } from "@/components/shortner/ShortnerForm";
import { ThemeSwitch } from "@/components/mpab/ThemeSwitch";
import { siteConfig } from "@/lib/site";

// The "| PC KMHDI Malang" suffix comes from the title template in the root layout.
export const metadata: Metadata = {
  title: "Link Shortner",
  description: "Ubah tautan panjang jadi alamat singkat kmhdimalang.org/kode yang rapi dan mudah diingat. Gratis, tanpa login, siap dibagikan di aplikasi apa pun.",
  alternates: { canonical: "/shortner" },
  openGraph: {
    type: "website",
    title: "Link Shortner | PC KMHDI Malang",
    description: "Ubah tautan panjang jadi alamat singkat yang rapi. Gratis dan tanpa login.",
    url: "/shortner",
  },
};

const STEPS = [
  { title: "Tempel tautan", text: "Salin tautan panjang dari mana saja, lalu tempel di kolom di atas." },
  { title: "Pilih kode", text: "Tulis kode yang mudah diingat, atau kosongkan agar dibuatkan otomatis." },
  { title: "Salin dan bagikan", text: "Tautan pendeknya langsung jadi dan siap dibagikan." },
];

const BENEFITS = [
  { icon: Sparkles, title: "Tampil rapi", text: "Tidak ada lagi tautan sepanjang paragraf di pesan dan unggahan Anda." },
  { icon: MessageCircleHeart, title: "Mudah diingat dan disebut", text: "Kode buatan sendiri bisa dibaca lewat poster, spanduk, bahkan lisan." },
  { icon: UserRoundX, title: "Gratis dan tanpa login", text: "Tidak perlu akun. Cukup tempel, pendekkan, lalu bagikan." },
];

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
            Link Shortner
          </span>
          <h1 className="text-3xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-4xl lg:text-5xl">Tautan Pendek, Lebih Mudah Dibuka</h1>
          <p className="mx-auto mt-3 max-w-xl text-base leading-relaxed text-red-100/80 sm:text-lg">
            Tautan panjang terlihat berantakan dan sering terpotong saat dibagikan. Ubah jadi <strong className="text-white">{host}/kode</strong> yang rapi, mudah diingat, dan siap dibagikan di aplikasi apa pun.
          </p>
        </div>
      </div>

      <div className="relative z-10 mx-auto -mt-6 max-w-2xl px-5 sm:px-6">
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xl transition-colors sm:p-8 dark:border-white/10 dark:bg-[#111114]">
          <ShortnerForm siteKey={siteKey} host={host} />
        </div>

        <section className="mt-12" aria-labelledby="cara-pakai">
          <h2 id="cara-pakai" className="text-center text-xl font-extrabold text-slate-900 dark:text-white">
            Cara pakainya mudah
          </h2>
          <ol className="mt-6 grid gap-4 sm:grid-cols-3">
            {STEPS.map((step, i) => (
              <li key={step.title} className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-white/10 dark:bg-[#111114]">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-red-600 text-sm font-bold text-white">{i + 1}</span>
                <h3 className="mt-3 text-sm font-bold text-slate-900 dark:text-white">{step.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-12 rounded-3xl bg-gradient-to-br from-red-800 via-red-900 to-red-950 p-6 text-white sm:p-8" aria-labelledby="kenapa">
          <h2 id="kenapa" className="text-xl font-extrabold">
            Kenapa tautan pendek?
          </h2>
          <ul className="mt-5 space-y-4">
            {BENEFITS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex items-start gap-3.5">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10">
                  <Icon size={18} />
                </span>
                <span>
                  <span className="block text-sm font-bold">{title}</span>
                  <span className="block text-sm leading-relaxed text-red-100/80">{text}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>

        <p className="mt-8 flex items-start justify-center gap-2 text-center text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          <ShieldCheck size={14} className="mt-0.5 shrink-0 text-emerald-600" aria-hidden />
          Tautan yang menyesatkan atau melanggar dapat dinonaktifkan oleh pengurus.
        </p>
      </div>
    </div>
  );
}

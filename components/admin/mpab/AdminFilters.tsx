"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Search, X } from "lucide-react";

import { Select } from "@/components/ui/Select";

const LEVELS = [{ value: "", label: "Semua jenjang" }, ...["S1", "S2", "D1", "D2", "D3", "Kejuruan"].map((v) => ({ value: v, label: v }))];
const EMAIL = [
  { value: "", label: "Semua status email" },
  { value: "SENT", label: "Terkirim" },
  { value: "PENDING", label: "Menunggu" },
  { value: "FAILED", label: "Gagal" },
];

export function AdminFilters({ q, level, email }: { q: string; level: string; email: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const [text, setText] = useState(q);

  const go = (next: { q?: string; level?: string; email?: string }) => {
    const merged = { q: text, level, email, ...next };
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(merged)) if (v) params.set(k, v);
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  };

  const active = !!(q || level || email);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        go({});
      }}
      className="flex flex-wrap items-center gap-2.5"
      role="search"
    >
      <div className="relative min-w-[240px] flex-1">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden />
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-label="Cari pendaftar"
          placeholder="Cari nama, email, HP, kampus, atau NIK 16 digit"
          className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-10 text-sm outline-none transition focus:border-red-500 focus:ring-2 focus:ring-red-500/20 dark:border-white/10 dark:bg-[#161619] dark:text-slate-100"
        />
        {text && (
          <button
            type="button"
            aria-label="Hapus kata kunci"
            onClick={() => {
              setText("");
              go({ q: "" });
            }}
            className="absolute right-2.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10"
          >
            <X size={14} />
          </button>
        )}
      </div>
      <Select size="sm" value={level} onChange={(v) => go({ level: v })} options={LEVELS} className="w-44" ariaLabel="Filter jenjang pendidikan" />
      <Select size="sm" value={email} onChange={(v) => go({ email: v })} options={EMAIL} className="w-52" ariaLabel="Filter status email" />
      <button type="submit" className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200">
        Cari
      </button>
      {active && (
        <button
          type="button"
          onClick={() => {
            setText("");
            router.push(pathname);
          }}
          className="text-sm font-semibold text-red-600 hover:underline dark:text-rose-400"
        >
          Reset
        </button>
      )}
    </form>
  );
}

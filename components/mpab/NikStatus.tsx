"use client";

import { CheckCircle2, Circle, Loader2, TriangleAlert, XCircle } from "lucide-react";

import { PROVINCE_NAMES, nikMatches, parseNik } from "@/lib/mpab/nik";

// Panel status NIK yang bereaksi LANGSUNG saat pendaftar mengetik: provinsi, tanggal lahir &
// jenis kelamin yang terbaca dari NIK, kecocokannya dengan isian lain, dan ketersediaannya.
// Semua pemeriksaan lokal memakai fungsi yang sama dengan validasi server (lib/mpab/nik.ts).

export type DupState = "idle" | "checking" | "taken" | "free";
type RowState = "ok" | "bad" | "warn" | "wait" | "loading";
type Row = { state: RowState; text: string };

const MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

function rowsFor(nik: string, gender: string, birthDate: string, dup: DupState): Row[] {
  const n = nik.length;
  const rows: Row[] = [];

  rows.push(n === 16 ? { state: "ok", text: "16 digit lengkap" } : { state: "wait", text: `${n}/16 digit` });

  if (n < 2) rows.push({ state: "wait", text: "Provinsi dari 2 digit pertama" });
  else {
    const name = PROVINCE_NAMES[nik.slice(0, 2)];
    rows.push(name ? { state: "ok", text: `Provinsi: ${name}` } : { state: "bad", text: "Kode provinsi tidak dikenal" });
  }

  if (n < 12) rows.push({ state: "wait", text: "Tanggal lahir & jenis kelamin dari digit 7–12" });
  else {
    const rawDay = Number(nik.slice(6, 8));
    const month = Number(nik.slice(8, 10));
    const female = rawDay > 40;
    const day = female ? rawDay - 40 : rawDay;
    if (day < 1 || day > 31 || month < 1 || month > 12) rows.push({ state: "bad", text: "Tanggal lahir pada NIK tidak valid" });
    else rows.push({ state: "ok", text: `Lahir ${day} ${MONTHS[month - 1]} ’${nik.slice(10, 12)} · ${female ? "Wanita" : "Pria"}` });
  }

  const parsed = n === 16 ? parseNik(nik) : null;
  if (parsed?.ok) {
    if (!gender && !birthDate) rows.push({ state: "wait", text: "Isi jenis kelamin & tanggal lahir untuk verifikasi" });
    else if (!gender || !birthDate) rows.push({ state: "wait", text: "Lengkapi jenis kelamin & tanggal lahir" });
    else if (nikMatches(nik, gender, birthDate)) rows.push({ state: "ok", text: "Sesuai jenis kelamin & tanggal lahir" });
    else rows.push({ state: "warn", text: "Tidak sesuai jenis kelamin / tanggal lahir yang diisi" });

    if (dup === "checking") rows.push({ state: "loading", text: "Memeriksa ketersediaan…" });
    else if (dup === "taken") rows.push({ state: "bad", text: "NIK ini sudah terdaftar" });
    else if (dup === "free") rows.push({ state: "ok", text: "NIK belum terdaftar" });
  } else if (n === 16) {
    rows.push({ state: "bad", text: "NIK tidak valid" });
  }

  return rows;
}

const ICON: Record<RowState, React.ReactNode> = {
  ok: <CheckCircle2 size={16} className="text-emerald-600 dark:text-emerald-400" />,
  bad: <XCircle size={16} className="text-rose-600 dark:text-rose-400" />,
  warn: <TriangleAlert size={16} className="text-amber-600 dark:text-amber-400" />,
  wait: <Circle size={16} className="text-slate-300 dark:text-slate-600" />,
  loading: <Loader2 size={16} className="animate-spin text-red-500" />,
};

const TEXT: Record<RowState, string> = {
  ok: "text-slate-700 dark:text-slate-200",
  bad: "font-semibold text-rose-700 dark:text-rose-300",
  warn: "text-amber-800 dark:text-amber-200",
  wait: "text-slate-400 dark:text-slate-500",
  loading: "text-slate-500 dark:text-slate-400",
};

export function NikStatus({ nik, gender, birthDate, dup }: { nik: string; gender: string; birthDate: string; dup: DupState }) {
  if (!nik) return null;
  const rows = rowsFor(nik, gender, birthDate, dup);
  const hasBad = rows.some((r) => r.state === "bad");
  const allOk = nik.length === 16 && rows.every((r) => r.state === "ok");

  return (
    <div className={`animate-pop mt-3 rounded-2xl border p-3.5 transition-colors ${hasBad ? "border-rose-200 bg-rose-50/60 dark:border-rose-500/25 dark:bg-rose-500/5" : allOk ? "border-emerald-200 bg-emerald-50/60 dark:border-emerald-500/25 dark:bg-emerald-500/5" : "border-slate-200 bg-slate-50/70 dark:border-white/10 dark:bg-white/[0.03]"}`}>
      {/* 16 batang: satu per digit yang sudah diketik */}
      <div className="mb-3 flex gap-1" aria-hidden>
        {Array.from({ length: 16 }, (_, i) => (
          <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors duration-200 ${i < nik.length ? (hasBad ? "bg-rose-500" : allOk ? "bg-emerald-500" : "bg-red-500") : "bg-slate-200 dark:bg-white/10"}`} />
        ))}
      </div>
      <ul className="space-y-1.5" aria-live="polite" aria-label="Status NIK">
        {rows.map((r, i) => (
          <li key={i} className="flex items-start gap-2 text-xs leading-relaxed">
            <span className="mt-0.5 shrink-0" aria-hidden>
              {ICON[r.state]}
            </span>
            <span className={TEXT[r.state]}>{r.text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

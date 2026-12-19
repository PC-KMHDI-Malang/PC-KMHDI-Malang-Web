"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";

// Kalender buatan sendiri pengganti <input type="date"> bawaan browser. Nilainya string
// "YYYY-MM-DD" (sama dengan input bawaan), jadi validasi di server tidak berubah.
// Tiga tampilan: hari → bulan → tahun (memilih tahun lahir tidak perlu menekan "bulan sebelumnya"
// puluhan kali). Keyboard: panah menggeser tanggal, PageUp/PageDown ganti bulan, Esc menutup.

const MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const DOW = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

const pad = (n: number) => String(n).padStart(2, "0");
const iso = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;
const daysIn = (y: number, m: number) => new Date(y, m + 1, 0).getDate();

type Ymd = { y: number; m: number; d: number };

function parse(v: string): Ymd | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  return match ? { y: Number(match[1]), m: Number(match[2]) - 1, d: Number(match[3]) } : null;
}

function shift(c: Ymd, days: number): Ymd {
  const d = new Date(c.y, c.m, c.d + days);
  return { y: d.getFullYear(), m: d.getMonth(), d: d.getDate() };
}

function shiftMonth(c: Ymd, months: number): Ymd {
  const total = c.y * 12 + c.m + months;
  const y = Math.floor(total / 12);
  const m = total - y * 12;
  return { y, m, d: Math.min(c.d, daysIn(y, m)) };
}

type Props = {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
  placeholder?: string;
  invalid?: boolean;
  describedBy?: string;
  /** Tahun yang ditampilkan lebih dulu saat belum ada nilai (mis. tahun lahir umum). */
  initialYear?: number;
};

export function DatePicker({ id, value, onChange, min = "1900-01-01", max, placeholder = "Pilih tanggal", invalid, describedBy, initialYear }: Props) {
  const today = new Date();
  const todayIso = iso(today.getFullYear(), today.getMonth(), today.getDate());
  const upper = max ?? todayIso;

  const [open, setOpen] = useState(false);
  const [view, setView] = useState<"days" | "months" | "years">("days");
  const [cursor, setCursor] = useState<Ymd>({ y: today.getFullYear(), m: today.getMonth(), d: today.getDate() });
  const [yearStart, setYearStart] = useState(today.getFullYear() - 5);
  // Posisi popover dihitung saat dibuka dari ruang yang tersedia di layar: rata kiri/kanan agar
  // tidak keluar dari layar, dan ke atas bila ruang di bawah tidak cukup.
  const [align, setAlign] = useState<"left" | "right">("left");
  const [dropUp, setDropUp] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const wantFocus = useRef(false);

  const selected = parse(value);
  const clamp = (c: Ymd): Ymd => {
    const s = iso(c.y, c.m, c.d);
    const bound = s < min ? parse(min) : s > upper ? parse(upper) : null;
    return bound ?? c;
  };

  const openCalendar = () => {
    const start = selected ?? (initialYear ? { y: initialYear, m: 0, d: 1 } : { y: today.getFullYear(), m: today.getMonth(), d: today.getDate() });
    const c = clamp(start);
    setCursor(c);
    setYearStart(c.y - 5);
    setView("days");
    wantFocus.current = true;
    const rect = button.current?.getBoundingClientRect();
    if (rect) {
      const width = Math.min(320, window.innerWidth - 32);
      setAlign(rect.left + width > window.innerWidth - 16 && rect.right - width >= 16 ? "right" : "left");
      const below = window.innerHeight - rect.bottom;
      setDropUp(below < 370 && rect.top > below);
    }
    setOpen(true);
  };

  const close = (refocus = true) => {
    setOpen(false);
    if (refocus) button.current?.focus();
  };

  const pick = (c: Ymd) => {
    onChange(iso(c.y, c.m, c.d));
    close();
  };

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  // Setelah kursor tanggal bergeser lewat keyboard, fokus ikut pindah ke tombol tanggalnya.
  useEffect(() => {
    if (!open || view !== "days" || !wantFocus.current) return;
    grid.current?.querySelector<HTMLElement>(`[data-day="${iso(cursor.y, cursor.m, cursor.d)}"]`)?.focus();
    wantFocus.current = false;
  }, [open, view, cursor]);

  const moveCursor = (next: Ymd) => {
    wantFocus.current = true;
    setCursor(clamp(next));
  };

  const onGridKey = (e: React.KeyboardEvent) => {
    const moves: Record<string, () => Ymd> = {
      ArrowLeft: () => shift(cursor, -1),
      ArrowRight: () => shift(cursor, 1),
      ArrowUp: () => shift(cursor, -7),
      ArrowDown: () => shift(cursor, 7),
      PageUp: () => shiftMonth(cursor, e.shiftKey ? -12 : -1),
      PageDown: () => shiftMonth(cursor, e.shiftKey ? 12 : 1),
      Home: () => ({ ...cursor, d: 1 }),
      End: () => ({ ...cursor, d: daysIn(cursor.y, cursor.m) }),
    };
    if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if (moves[e.key]) {
      e.preventDefault();
      moveCursor(moves[e.key]());
    }
  };

  const offset = (new Date(cursor.y, cursor.m, 1).getDay() + 6) % 7; // pekan dimulai Senin
  const cells: (number | null)[] = [...Array(offset).fill(null), ...Array.from({ length: daysIn(cursor.y, cursor.m) }, (_, i) => i + 1)];
  const minY = Number(min.slice(0, 4));
  const maxY = Number(upper.slice(0, 4));
  const prevDisabled = iso(cursor.y, cursor.m, 1) <= min;
  const nextDisabled = iso(cursor.y, cursor.m, daysIn(cursor.y, cursor.m)) >= upper;

  const navBtn = "flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 disabled:opacity-30 disabled:hover:bg-transparent dark:text-slate-400 dark:hover:bg-white/10";
  const label = selected ? `${selected.d} ${MONTHS[selected.m]} ${selected.y}` : "";

  return (
    <div ref={root} className="relative">
      <button
        ref={button}
        id={id}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-describedby={describedBy}
        onClick={() => (open ? close(false) : openCalendar())}
        className={`flex w-full items-center justify-between gap-3 rounded-xl border bg-white px-4 py-3 text-left text-sm outline-none transition focus-visible:border-red-500 focus-visible:ring-2 focus-visible:ring-red-500/25 dark:bg-[#161619] ${
          invalid ? "border-rose-400 dark:border-rose-500/60" : open ? "border-red-500 ring-2 ring-red-500/20" : "border-slate-200 hover:border-slate-300 dark:border-white/10 dark:hover:border-white/20"
        }`}
      >
        <span className={label ? "text-slate-900 dark:text-slate-100" : "text-slate-400 dark:text-slate-500"}>{label || placeholder}</span>
        <CalendarDays size={16} className={open ? "text-red-500" : "text-slate-400"} aria-hidden />
      </button>

      {open && (
        <div role="dialog" aria-label="Pilih tanggal" onKeyDown={(e) => e.key === "Escape" && (e.preventDefault(), close())} className={`absolute z-50 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 bg-white p-3 shadow-2xl shadow-slate-900/10 dark:border-white/10 dark:bg-[#111114] dark:shadow-black/40 ${align === "right" ? "right-0" : "left-0"} ${dropUp ? "bottom-full mb-2 animate-pop-up" : "top-full mt-2 animate-pop"}`}>
          <div className="mb-2 flex items-center justify-between gap-1">
            <button type="button" aria-label={view === "years" ? "Rentang tahun sebelumnya" : "Bulan sebelumnya"} disabled={view === "years" ? yearStart <= minY : prevDisabled} onClick={() => (view === "years" ? setYearStart((y) => y - 12) : view === "months" ? setCursor(shiftMonth(cursor, -12)) : setCursor(shiftMonth(cursor, -1)))} className={navBtn}>
              <ChevronLeft size={18} />
            </button>
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => setView(view === "months" ? "days" : "months")} aria-label="Pilih bulan" className="rounded-xl px-2.5 py-1.5 text-sm font-bold text-slate-900 transition hover:bg-slate-100 dark:text-white dark:hover:bg-white/10">
                {MONTHS[cursor.m]}
              </button>
              <button
                type="button"
                onClick={() => {
                  setYearStart(cursor.y - 5);
                  setView(view === "years" ? "days" : "years");
                }}
                aria-label="Pilih tahun"
                className="rounded-xl px-2.5 py-1.5 text-sm font-bold text-red-600 transition hover:bg-red-50 dark:text-rose-400 dark:hover:bg-white/10"
              >
                {cursor.y}
              </button>
            </div>
            <button type="button" aria-label={view === "years" ? "Rentang tahun berikutnya" : "Bulan berikutnya"} disabled={view === "years" ? yearStart + 11 >= maxY : nextDisabled} onClick={() => (view === "years" ? setYearStart((y) => y + 12) : view === "months" ? setCursor(shiftMonth(cursor, 12)) : setCursor(shiftMonth(cursor, 1)))} className={navBtn}>
              <ChevronRight size={18} />
            </button>
          </div>

          {view === "days" && (
            <div ref={grid} onKeyDown={onGridKey}>
              <div className="mb-1 grid grid-cols-7 text-center text-[11px] font-bold uppercase tracking-wide text-slate-400">
                {DOW.map((d) => (
                  <span key={d} className="py-1.5">
                    {d}
                  </span>
                ))}
              </div>
              <div role="grid" aria-label={`${MONTHS[cursor.m]} ${cursor.y}`} className="grid grid-cols-7 gap-y-1">
                {cells.map((day, i) => {
                  if (day === null) return <span key={`b${i}`} />;
                  const s = iso(cursor.y, cursor.m, day);
                  const disabled = s < min || s > upper;
                  const isSel = s === value;
                  const isToday = s === todayIso;
                  return (
                    <button
                      key={s}
                      type="button"
                      data-day={s}
                      disabled={disabled}
                      tabIndex={day === cursor.d ? 0 : -1}
                      aria-pressed={isSel}
                      aria-label={`${day} ${MONTHS[cursor.m]} ${cursor.y}`}
                      onClick={() => pick({ y: cursor.y, m: cursor.m, d: day })}
                      className={`mx-auto flex h-9 w-9 items-center justify-center rounded-full text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-red-500/50 ${
                        isSel
                          ? "bg-gradient-to-br from-red-600 to-rose-600 font-bold text-white shadow-md shadow-red-600/25"
                          : disabled
                            ? "cursor-not-allowed text-slate-300 dark:text-slate-700"
                            : `text-slate-700 hover:bg-red-50 dark:text-slate-200 dark:hover:bg-white/10 ${isToday ? "font-bold text-red-600 ring-1 ring-red-300 dark:text-rose-400 dark:ring-rose-500/40" : ""}`
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
              {todayIso >= min && todayIso <= upper && (
                <button type="button" onClick={() => pick({ y: today.getFullYear(), m: today.getMonth(), d: today.getDate() })} className="mt-2 w-full rounded-xl py-2 text-xs font-bold text-red-600 transition hover:bg-red-50 dark:text-rose-400 dark:hover:bg-white/10">
                  Hari ini
                </button>
              )}
            </div>
          )}

          {view === "months" && (
            <div className="grid grid-cols-3 gap-1.5">
              {MONTHS.map((name, m) => {
                const first = iso(cursor.y, m, 1);
                const disabled = iso(cursor.y, m, daysIn(cursor.y, m)) < min || first > upper;
                return (
                  <button
                    key={name}
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      setCursor(clamp({ y: cursor.y, m, d: Math.min(cursor.d, daysIn(cursor.y, m)) }));
                      setView("days");
                    }}
                    className={`rounded-xl py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-30 ${m === cursor.m ? "bg-red-50 text-red-600 dark:bg-white/10 dark:text-rose-400" : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/10"}`}
                  >
                    {name.slice(0, 3)}
                  </button>
                );
              })}
            </div>
          )}

          {view === "years" && (
            <div className="grid grid-cols-3 gap-1.5">
              {Array.from({ length: 12 }, (_, i) => yearStart + i).map((y) => {
                const disabled = y < minY || y > maxY;
                return (
                  <button
                    key={y}
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      setCursor(clamp({ y, m: cursor.m, d: Math.min(cursor.d, daysIn(y, cursor.m)) }));
                      setView("months");
                    }}
                    className={`rounded-xl py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-30 ${y === cursor.y ? "bg-red-50 text-red-600 dark:bg-white/10 dark:text-rose-400" : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/10"}`}
                  >
                    {y}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";

import { searchOptions } from "@/lib/mpab/campus";

// Kolom isian dengan daftar saran yang bisa dicari ("tinggal pilih"). Nilainya TEKS BEBAS: pengguna
// bisa memilih dari daftar atau mengetik sendiri bila yang dicari tidak ada. Pola WAI-ARIA
// "editable combobox with list autocomplete"; keyboard: ↑ ↓ memilih, Enter mengambil, Esc menutup.

type Props = {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
  placeholder?: string;
  invalid?: boolean;
  describedBy?: string;
  labelledBy?: string;
  maxLength?: number;
  autoComplete?: string;
};

export function Combobox({ id, value, onChange, options, placeholder, invalid, describedBy, labelledBy, maxLength, autoComplete = "off" }: Props) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [dropUp, setDropUp] = useState(false);
  // Selama daftar dibuka lewat panah (bukan mengetik), tampilkan SEMUA saran, bukan hanya yang cocok dengan nilai terpilih.
  const [browse, setBrowse] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const uid = useId();

  const { items, total } = searchOptions(browse ? "" : value, options);

  const show = (asBrowse: boolean) => {
    const rect = input.current?.getBoundingClientRect();
    if (rect) setDropUp(window.innerHeight - rect.bottom < 300 && rect.top > window.innerHeight - rect.bottom);
    setBrowse(asBrowse);
    setOpen(true);
  };

  const choose = (name: string) => {
    onChange(name);
    setOpen(false);
    setActive(-1);
    input.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  useEffect(() => {
    if (open && active >= 0) list.current?.querySelector<HTMLElement>(`[data-i="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) show(true);
      setActive((a) => Math.min(items.length - 1, a + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (open) setActive((a) => Math.max(-1, a - 1));
    } else if (e.key === "Enter" && open && active >= 0 && items[active]) {
      e.preventDefault(); // jangan kirim formulir; ini hanya memilih saran
      choose(items[active]);
    } else if (e.key === "Escape" && open) {
      e.preventDefault();
      setOpen(false);
    } else if (e.key === "Tab") {
      setOpen(false);
    }
  };

  return (
    <div ref={root} className="relative">
      <input
        ref={input}
        id={id}
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls={`${uid}-list`}
        aria-autocomplete="list"
        aria-activedescendant={open && active >= 0 ? `${uid}-o${active}` : undefined}
        aria-labelledby={labelledBy}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        autoComplete={autoComplete}
        maxLength={maxLength}
        placeholder={placeholder}
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setActive(-1);
          show(false);
        }}
        onFocus={() => show(false)}
        onKeyDown={onKeyDown}
        className={`w-full rounded-xl border bg-white py-3 pl-4 pr-11 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-red-500 focus:ring-2 focus:ring-red-500/20 dark:bg-[#161619] dark:text-slate-100 dark:placeholder:text-slate-500 ${
          invalid ? "border-rose-400 dark:border-rose-500/60" : "border-slate-200 hover:border-slate-300 dark:border-white/10 dark:hover:border-white/20"
        }`}
      />
      <button
        type="button"
        tabIndex={-1}
        aria-label="Tampilkan daftar pilihan"
        onPointerDown={(e) => e.preventDefault()}
        onClick={() => (open ? setOpen(false) : (input.current?.focus(), show(true)))}
        className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-white/10"
      >
        <ChevronDown size={16} className={`transition-transform duration-200 ${open ? "rotate-180 text-red-500" : ""}`} aria-hidden />
      </button>

      {open && (
        <ul
          ref={list}
          id={`${uid}-list`}
          role="listbox"
          className={`absolute z-50 max-h-64 w-full overflow-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xl shadow-slate-900/10 dark:border-white/10 dark:bg-[#111114] dark:shadow-black/40 ${dropUp ? "bottom-full mb-2 animate-pop-up" : "top-full mt-2 animate-pop"}`}
        >
          {items.length === 0 ? (
            <li role="presentation" className="flex items-start gap-2.5 px-3 py-3 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              <Search size={14} className="mt-0.5 shrink-0" aria-hidden />
              <span>
                Tidak ada di daftar. <strong className="text-slate-700 dark:text-slate-200">&ldquo;{value.trim()}&rdquo;</strong> akan digunakan apa adanya.
              </span>
            </li>
          ) : (
            items.map((name, i) => (
              <li
                key={name}
                id={`${uid}-o${i}`}
                data-i={i}
                role="option"
                aria-selected={name === value}
                onPointerDown={(e) => e.preventDefault()}
                onClick={() => choose(name)}
                onMouseEnter={() => setActive(i)}
                className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm ${i === active ? "bg-red-50 dark:bg-white/5" : ""} ${name === value ? "font-semibold text-red-600 dark:text-rose-400" : "text-slate-700 dark:text-slate-200"}`}
              >
                <span className="truncate">{name}</span>
                {name === value && <Check size={15} className="shrink-0" aria-hidden />}
              </li>
            ))
          )}
          {total > items.length && (
            <li role="presentation" className="px-3 pb-1.5 pt-2 text-[11px] text-slate-400">
              {total - items.length} hasil lain, ketik untuk mempersempit.
            </li>
          )}
        </ul>
      )}
    </div>
  );
}

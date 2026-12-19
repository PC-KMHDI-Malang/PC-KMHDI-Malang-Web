"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

// Dropdown buatan sendiri pengganti <select> bawaan browser (tampilannya tidak bisa diubah dan
// berbeda di tiap perangkat). Mengikuti pola WAI-ARIA "select-only combobox": tombol + listbox,
// bisa dioperasikan penuh dengan keyboard (↑ ↓ Home End Enter Spasi Esc, ketik huruf awal).

export type SelectOption = { value: string; label: string };

type Props = {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  invalid?: boolean;
  describedBy?: string;
  labelledBy?: string;
  /** Untuk Select tanpa label terlihat (mis. filter di toolbar). */
  ariaLabel?: string;
  disabled?: boolean;
  className?: string;
  /** "sm" untuk filter/toolbar yang lebih ringkas. */
  size?: "md" | "sm";
};

export function Select({ id, value, onChange, options, placeholder = "Pilih…", invalid, describedBy, labelledBy, ariaLabel, disabled, className = "", size = "md" }: Props) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [dropUp, setDropUp] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const typed = useRef({ text: "", at: 0 });
  const uid = useId();

  const selected = options.findIndex((o) => o.value === value);

  const openList = () => {
    if (disabled) return;
    const rect = button.current?.getBoundingClientRect();
    // Tidak cukup ruang di bawah → daftar dibuka ke atas.
    if (rect) setDropUp(window.innerHeight - rect.bottom < 280 && rect.top > window.innerHeight - rect.bottom);
    setActive(selected >= 0 ? selected : 0);
    setOpen(true);
  };

  const close = (refocus = true) => {
    setOpen(false);
    if (refocus) button.current?.focus();
  };

  const choose = (index: number) => {
    onChange(options[index].value);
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

  useEffect(() => {
    if (open) list.current?.querySelector<HTMLElement>(`[data-i="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    const key = e.key;
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(key)) {
        e.preventDefault();
        openList();
      }
      return;
    }
    if (key === "Escape") {
      e.preventDefault();
      close();
    } else if (key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(options.length - 1, a + 1));
    } else if (key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (key === "Home") {
      e.preventDefault();
      setActive(0);
    } else if (key === "End") {
      e.preventDefault();
      setActive(options.length - 1);
    } else if (key === "Enter" || key === " ") {
      e.preventDefault();
      choose(active);
    } else if (key === "Tab") {
      setOpen(false);
    } else if (key.length === 1 && !e.ctrlKey && !e.metaKey) {
      // Ketik huruf awal untuk melompat ke opsi.
      const now = Date.now();
      typed.current.text = now - typed.current.at > 600 ? key.toLowerCase() : typed.current.text + key.toLowerCase();
      typed.current.at = now;
      const hit = options.findIndex((o) => o.label.toLowerCase().startsWith(typed.current.text));
      if (hit >= 0) setActive(hit);
    }
  };

  const pad = size === "sm" ? "px-3.5 py-2.5" : "px-4 py-3";

  return (
    <div ref={root} className={`relative ${className}`}>
      <button
        ref={button}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${uid}-list`}
        aria-activedescendant={open ? `${uid}-o${active}` : undefined}
        aria-labelledby={labelledBy}
        aria-label={labelledBy ? undefined : ariaLabel}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        disabled={disabled}
        onClick={() => (open ? close(false) : openList())}
        onKeyDown={onKeyDown}
        className={`flex w-full items-center justify-between gap-3 rounded-xl border bg-white text-left text-sm outline-none transition focus-visible:border-red-500 focus-visible:ring-2 focus-visible:ring-red-500/25 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#161619] ${pad} ${
          invalid ? "border-rose-400 dark:border-rose-500/60" : open ? "border-red-500 ring-2 ring-red-500/20" : "border-slate-200 hover:border-slate-300 dark:border-white/10 dark:hover:border-white/20"
        }`}
      >
        <span className={selected >= 0 ? "truncate text-slate-900 dark:text-slate-100" : "truncate text-slate-400 dark:text-slate-500"}>{selected >= 0 ? options[selected].label : placeholder}</span>
        <ChevronDown size={16} className={`shrink-0 text-slate-400 transition-transform duration-200 ${open ? "rotate-180 text-red-500" : ""}`} aria-hidden />
      </button>

      {open && (
        <ul
          ref={list}
          id={`${uid}-list`}
          role="listbox"
          aria-labelledby={labelledBy}
          aria-label={labelledBy ? undefined : ariaLabel}
          className={`absolute z-50 max-h-64 w-full min-w-[10rem] overflow-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xl shadow-slate-900/10 dark:border-white/10 dark:bg-[#111114] dark:shadow-black/40 ${
            dropUp ? "bottom-full mb-2 animate-pop-up" : "top-full mt-2 animate-pop"
          }`}
        >
          {options.map((o, i) => (
            <li
              key={o.value || `__${i}`}
              id={`${uid}-o${i}`}
              data-i={i}
              role="option"
              aria-selected={i === selected}
              // pointerdown dicegah supaya fokus tidak lepas dari tombol sebelum pilihan terjadi.
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => choose(i)}
              onMouseEnter={() => setActive(i)}
              className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm ${
                i === active ? "bg-red-50 dark:bg-white/5" : ""
              } ${i === selected ? "font-semibold text-red-600 dark:text-rose-400" : "text-slate-700 dark:text-slate-200"}`}
            >
              <span className="truncate">{o.label}</span>
              {i === selected && <Check size={15} className="shrink-0" aria-hidden />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

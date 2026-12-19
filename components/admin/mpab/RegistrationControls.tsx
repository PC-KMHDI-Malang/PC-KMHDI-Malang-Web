"use client";

import { useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { Loader2, Lock, SlidersHorizontal, Unlock, X } from "lucide-react";
import { toast } from "sonner";

import { saveClosedMessageAction, setRegistrationOpenAction } from "@/app/admin/mpab/actions";
import { useModalTransition } from "@/components/ui/useModalTransition";

// Baris status pendaftaran: saklar buka/tutup + tombol Pengaturan (pesan yang dilihat pengunjung
// saat formulir ditutup dipindah ke dialog supaya halaman tidak penuh).

function SettingsDialog({ isOpen, onClose, message }: { isOpen: boolean; onClose: () => void; message: string }) {
  const { isRendered, isVisible } = useModalTransition(isOpen);
  const [text, setText] = useState(message);
  const [pending, start] = useTransition();

  if (!isRendered) return null;

  const save = () =>
    start(async () => {
      const res = await saveClosedMessageAction(text);
      if (res.ok) {
        toast.success(res.message);
        onClose();
      } else toast.error(res.error);
    });

  return createPortal(
    <div className="fixed inset-y-0 left-0 right-0 z-[100] flex items-center justify-center p-4 md:left-64">
      <div className={`absolute inset-0 bg-slate-900/40 backdrop-blur-md transition-opacity duration-300 ${isVisible ? "opacity-100" : "opacity-0"}`} onClick={pending ? undefined : onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="mpab-settings-title"
        className={`relative w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl transition-all duration-300 dark:border-white/10 dark:bg-[#111114] ${isVisible ? "translate-y-0 scale-100 opacity-100" : "translate-y-4 scale-95 opacity-0"}`}
      >
        <button type="button" onClick={onClose} disabled={pending} aria-label="Tutup" className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-slate-50 text-slate-500 transition hover:bg-slate-100 dark:bg-white/5 dark:text-slate-400 dark:hover:bg-white/10">
          <X size={17} />
        </button>
        <div className="mb-5 flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-red-50 text-red-600 dark:bg-rose-500/10 dark:text-rose-400">
            <SlidersHorizontal size={20} />
          </span>
          <div>
            <h2 id="mpab-settings-title" className="text-lg font-extrabold text-slate-900 dark:text-white">
              Pengaturan Pendaftaran
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Pesan ini tampil di formulir saat pendaftaran ditutup.</p>
          </div>
        </div>

        <label htmlFor="closed-message" className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
          Pesan saat ditutup
        </label>
        <textarea
          id="closed-message"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={500}
          rows={4}
          className="w-full resize-y rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-red-500 focus:ring-2 focus:ring-red-500/20 dark:border-white/10 dark:bg-[#161619] dark:text-slate-100"
        />
        <p className="mt-1 text-right text-[11px] tabular-nums text-slate-400">{text.length}/500</p>

        <div className="mt-5 flex justify-end gap-3">
          <button type="button" onClick={onClose} disabled={pending} className="rounded-xl bg-slate-50 px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10">
            Batal
          </button>
          <button type="button" onClick={save} disabled={pending || text.trim() === message} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-red-600/20 transition hover:brightness-110 disabled:opacity-50">
            {pending && <Loader2 size={15} className="animate-spin" />} Simpan
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export function RegistrationControls({ open, message }: { open: boolean; message: string }) {
  const [pending, start] = useTransition();
  const [settings, setSettings] = useState(false);

  const toggle = () =>
    start(async () => {
      const res = await setRegistrationOpenAction(!open);
      if (res.ok) toast.success(res.message);
      else toast.error(res.error);
    });

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-white/10 dark:bg-[#161619]">
      <div className="flex items-center gap-3.5">
        <span className={`flex h-11 w-11 items-center justify-center rounded-2xl transition-colors ${open ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400" : "bg-slate-100 text-slate-500 dark:bg-white/5 dark:text-slate-400"}`}>
          {open ? <Unlock size={20} /> : <Lock size={20} />}
        </span>
        <div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">Pendaftaran {open ? "dibuka" : "ditutup"}</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">{open ? "Formulir aku.kmhdimalang.org menerima pendaftar." : "Pengunjung hanya melihat pesan penutupan."}</p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button
            type="button"
            role="switch"
            aria-checked={open}
            aria-label="Pendaftaran dibuka"
            onClick={toggle}
            disabled={pending}
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full outline-none transition-colors duration-300 focus-visible:ring-2 focus-visible:ring-red-500/50 focus-visible:ring-offset-2 disabled:opacity-60 dark:focus-visible:ring-offset-[#161619] ${open ? "bg-emerald-500" : "bg-slate-300 dark:bg-white/15"}`}
          >
            <span className={`flex h-5 w-5 items-center justify-center rounded-full bg-white shadow-md transition-transform duration-300 ${open ? "translate-x-6" : "translate-x-1"}`}>
              {pending && <Loader2 size={12} className="animate-spin text-slate-500" />}
            </span>
          </button>
        <button type="button" onClick={() => setSettings(true)} aria-label="Pengaturan pendaftaran" title="Pengaturan" className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-50 active:scale-95 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5">
          <SlidersHorizontal size={18} />
        </button>
      </div>

      <SettingsDialog key={String(settings)} isOpen={settings} onClose={() => setSettings(false)} message={message} />
    </div>
  );
}

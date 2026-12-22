"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, Pencil, Trash2, X } from "lucide-react";
import { toast } from "sonner";

import { deleteRegistrantsAction } from "@/app/admin/mpab/actions";
import { ConfirmModal } from "@/components/ui/ConfirmModal";

export type Row = {
  id: string;
  code: string;
  fullName: string;
  nickname: string;
  email: string;
  phone: string;
  university: string;
  educationLevel: string;
  major: string;
  emailStatus: "SENT" | "PENDING" | "FAILED";
  nikMismatch: boolean;
  createdAt: string;
};

const BADGE = {
  SENT: ["Terkirim", "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"],
  PENDING: ["Menunggu", "bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300"],
  FAILED: ["Gagal", "bg-rose-100 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300"],
} as const;

const GRADIENTS = ["from-red-500 to-rose-600", "from-orange-500 to-red-600", "from-rose-500 to-pink-600", "from-amber-500 to-orange-600", "from-fuchsia-500 to-rose-600"];

function Avatar({ name }: { name: string }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");
  const g = GRADIENTS[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % GRADIENTS.length];
  return <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br text-sm font-bold text-white ${g}`}>{initials || "?"}</span>;
}

const fmt = (iso: string) => new Date(iso).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "medium", timeStyle: "short" });

export function RegistrantTable({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirm, setConfirm] = useState<string[] | null>(null);
  const [pending, start] = useTransition();
  const allRef = useRef<HTMLInputElement>(null);

  const allSelected = rows.length > 0 && rows.every((r) => selected.has(r.id));
  const someSelected = selected.size > 0 && !allSelected;

  useEffect(() => {
    if (allRef.current) allRef.current.indeterminate = someSelected;
  }, [someSelected]);

  const toggle = (id: string) =>
    setSelected((s) => {
      const next = new Set(s);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const remove = () => {
    if (!confirm) return;
    const ids = confirm;
    start(async () => {
      const res = await deleteRegistrantsAction(ids);
      if (res.ok) {
        toast.success(res.message);
        setSelected(new Set());
        router.refresh();
      } else toast.error(res.error);
      setConfirm(null);
    });
  };

  const target = confirm ? rows.filter((r) => confirm.includes(r.id)) : [];
  const confirmTitle = target.length === 1 ? `Hapus ${target[0].fullName}?` : `Hapus ${confirm?.length ?? 0} pendaftar?`;

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-white/10 dark:bg-[#161619]">
      {selected.size > 0 && (
        <div className="animate-pop flex flex-wrap items-center justify-between gap-3 border-b border-red-100 bg-red-50 px-4 py-2.5 dark:border-rose-500/20 dark:bg-rose-500/10">
          <span className="text-sm font-bold text-red-700 dark:text-rose-300">{selected.size} pendaftar dipilih</span>
          <div className="flex gap-2">
            <button type="button" onClick={() => setSelected(new Set())} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-white/70 dark:text-slate-300 dark:hover:bg-white/10">
              <X size={13} /> Batal pilih
            </button>
            <button type="button" onClick={() => setConfirm([...selected])} className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-red-700">
              <Trash2 size={13} /> Hapus terpilih
            </button>
          </div>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-400">
            <tr>
              <th className="w-12 px-4 py-3">
                <input ref={allRef} type="checkbox" checked={allSelected} onChange={() => setSelected(allSelected ? new Set() : new Set(rows.map((r) => r.id)))} aria-label="Pilih semua pendaftar di halaman ini" className="h-4 w-4 cursor-pointer accent-red-600" />
              </th>
              <th className="px-3 py-3">Pendaftar</th>
              <th className="px-3 py-3">Kampus</th>
              <th className="px-3 py-3">Kontak</th>
              <th className="px-3 py-3">Email</th>
              <th className="px-3 py-3">Daftar</th>
              <th className="w-32 px-3 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-white/5">
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-14 text-center text-slate-500">
                  Belum ada pendaftar yang cocok.
                </td>
              </tr>
            )}
            {rows.map((r) => (
              <tr key={r.id} className={`transition-colors ${selected.has(r.id) ? "bg-red-50/60 dark:bg-rose-500/5" : "hover:bg-slate-50 dark:hover:bg-white/[0.03]"}`}>
                <td className="px-4 py-3">
                  <input type="checkbox" checked={selected.has(r.id)} onChange={() => toggle(r.id)} aria-label={`Pilih ${r.fullName}`} className="h-4 w-4 cursor-pointer accent-red-600" />
                </td>
                <td className="px-3 py-3">
                  <div className="flex items-center gap-3">
                    <Avatar name={r.fullName} />
                    <div className="min-w-0">
                      <Link href={`/admin/mpab/${r.id}`} className="block truncate font-bold text-slate-900 hover:text-red-600 dark:text-white dark:hover:text-rose-400">
                        {r.fullName}
                      </Link>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] text-slate-400">{r.code}</span>
                        {r.nikMismatch && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">NIK tidak cocok</span>}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-3 text-slate-700 dark:text-slate-300">
                  <div className="max-w-[200px] truncate">{r.university}</div>
                  <div className="text-xs text-slate-400">
                    {r.educationLevel} · {r.major}
                  </div>
                </td>
                <td className="px-3 py-3 text-slate-700 dark:text-slate-300">
                  {r.phone}
                  <div className="max-w-[190px] truncate text-xs text-slate-400">{r.email}</div>
                </td>
                <td className="px-3 py-3">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${BADGE[r.emailStatus][1]}`}>{BADGE[r.emailStatus][0]}</span>
                </td>
                <td className="whitespace-nowrap px-3 py-3 text-xs text-slate-500">{fmt(r.createdAt)}</td>
                <td className="px-3 py-3">
                  <div className="flex justify-end gap-1">
                    <button type="button" onClick={() => setConfirm([r.id])} aria-label={`Hapus ${r.fullName}`} className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10">
                      <Trash2 size={16} />
                    </button>
                    <Link href={`/admin/mpab/${r.id}/edit`} aria-label={`Edit ${r.fullName}`} className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10">
                      <Pencil size={16} />
                    </Link>
                    <Link href={`/admin/mpab/${r.id}`} aria-label={`Lihat detail ${r.fullName}`} className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10">
                      <ChevronRight size={18} />
                    </Link>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ConfirmModal
        isOpen={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={remove}
        isLoading={pending}
        title={confirmTitle}
        description="Data pendaftar beserta fotonya akan dihapus permanen dan tidak bisa dikembalikan."
        confirmText="Ya, hapus"
      />
    </div>
  );
}

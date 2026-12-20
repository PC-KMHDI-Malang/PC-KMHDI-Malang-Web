"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, ExternalLink, Trash2 } from "lucide-react";

import { deleteLinkAction, setLinkActiveAction } from "@/app/admin/link/actions";
import type { ShortLinkRow } from "@/lib/shortlinkStore";

export function LinkTable({ rows, origin }: { rows: ShortLinkRow[]; origin: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [copied, setCopied] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function run(fn: () => Promise<{ ok: true } | { ok: false; error: string }>) {
    setError(null);
    start(async () => {
      const res = await fn();
      if (!res.ok) setError(res.error);
      router.refresh();
    });
  }

  async function copy(code: string) {
    try {
      await navigator.clipboard.writeText(`${origin}/${code}`);
      setCopied(code);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      /* clipboard tidak tersedia */
    }
  }

  if (rows.length === 0) {
    return <p className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500 dark:border-white/10 dark:text-slate-400">Belum ada tautan pendek.</p>;
  }

  return (
    <div>
      {error && <p role="alert" className="mb-3 rounded-xl bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">{error}</p>}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-white/10">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:bg-white/5 dark:text-slate-400">
            <tr>
              <th className="px-4 py-3">Kode</th>
              <th className="px-4 py-3">Tujuan</th>
              <th className="px-4 py-3 text-right">Klik</th>
              <th className="px-4 py-3">Dibuat</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-white/5">
            {rows.map((r) => (
              <tr key={r.id} className={r.active ? "" : "opacity-60"}>
                <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">/{r.code}</td>
                <td className="max-w-[260px] px-4 py-3">
                  <a href={r.url} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex max-w-full items-center gap-1 text-slate-600 hover:text-red-600 dark:text-slate-300 dark:hover:text-rose-400">
                    <span className="truncate">{r.url}</span>
                    <ExternalLink size={13} className="shrink-0" />
                  </a>
                </td>
                <td className="px-4 py-3 text-right tabular-nums">{r.clicks}</td>
                <td className="whitespace-nowrap px-4 py-3 text-slate-500 dark:text-slate-400">{new Date(r.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}</td>
                <td className="px-4 py-3">
                  <button type="button" disabled={pending} onClick={() => run(() => setLinkActiveAction(r.id, !r.active))} className={`rounded-full px-3 py-1 text-xs font-bold ${r.active ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400" : "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300"}`}>
                    {r.active ? "Aktif" : "Nonaktif"}
                  </button>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right">
                  <button type="button" onClick={() => copy(r.code)} aria-label="Salin tautan" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10">
                    {copied === r.code ? <Check size={16} /> : <Copy size={16} />}
                  </button>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => confirm(`Hapus tautan /${r.code}?`) && run(() => deleteLinkAction(r.id))}
                    aria-label="Hapus tautan"
                    className="rounded-lg p-2 text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
                  >
                    <Trash2 size={16} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

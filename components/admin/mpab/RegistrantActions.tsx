"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, Mail, MessageCircle, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { deleteRegistrantAction, resendEmailAction, revealNikAction } from "@/app/admin/mpab/actions";
import { ConfirmModal } from "@/components/ui/ConfirmModal";

export function RevealNik({ id, last4 }: { id: string; last4: string }) {
  const [nik, setNik] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const reveal = () =>
    start(async () => {
      const res = await revealNikAction(id);
      if (res.ok) setNik(res.nik);
      else toast.error(res.error);
    });

  return (
    <span className="inline-flex items-center gap-2">
      <span className="font-mono tracking-wide">{nik ?? `•••• •••• •••• ${last4}`}</span>
      <button
        type="button"
        onClick={nik ? () => setNik(null) : reveal}
        disabled={pending}
        aria-label={nik ? "Sembunyikan NIK" : "Tampilkan NIK (pembukaan tercatat di audit)"}
        title={nik ? "Sembunyikan NIK" : "Tampilkan NIK (tercatat di audit)"}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-60 dark:hover:bg-rose-500/10 dark:hover:text-rose-300"
      >
        {pending ? <Loader2 size={16} className="animate-spin" /> : nik ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </span>
  );
}

export function RegistrantActions({ id, name, phone }: { id: string; name: string; phone: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [confirm, setConfirm] = useState(false);

  const resend = () =>
    start(async () => {
      const res = await resendEmailAction(id);
      if (res.ok) toast.success(res.message);
      else toast.error(res.error);
      router.refresh();
    });

  const remove = () =>
    start(async () => {
      const res = await deleteRegistrantAction(id);
      if (res.ok) {
        toast.success(res.message);
        router.push("/admin/mpab");
      } else {
        toast.error(res.error);
        setConfirm(false);
      }
    });

  const btn = "inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition disabled:opacity-60";
  return (
    <div className="flex flex-wrap gap-2">
      {/^\d{8,15}$/.test(phone) && (
        <a href={`https://wa.me/${phone}`} target="_blank" rel="noopener noreferrer" className={`${btn} border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-500/30 dark:text-emerald-300 dark:hover:bg-emerald-500/10`}>
          <MessageCircle size={15} /> WhatsApp
        </a>
      )}
      <Link href={`/admin/mpab/${id}/edit`} className={`${btn} border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/5`}>
        <Pencil size={15} /> Edit data
      </Link>
      <button type="button" onClick={resend} disabled={pending} className={`${btn} border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/5`}>
        {pending && !confirm ? <Loader2 size={15} className="animate-spin" /> : <Mail size={15} />} Kirim ulang email
      </button>
      <button type="button" onClick={() => setConfirm(true)} disabled={pending} className={`${btn} border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-500/30 dark:hover:bg-rose-500/10`}>
        <Trash2 size={15} /> Hapus
      </button>

      <ConfirmModal isOpen={confirm} onClose={() => setConfirm(false)} onConfirm={remove} isLoading={pending} title={`Hapus ${name}?`} description="Data pendaftar beserta fotonya akan dihapus permanen dan tidak bisa dikembalikan." confirmText="Ya, hapus" />
    </div>
  );
}

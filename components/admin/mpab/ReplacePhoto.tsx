"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Upload, UserRound } from "lucide-react";
import { toast } from "sonner";

import { replaceRegistrantPhotoAction } from "@/app/admin/mpab/actions";
import { MAX_PHOTO_BYTES } from "@/lib/mpab/format";

export function ReplacePhoto({ id, currentUrl }: { id: string; currentUrl: string | null }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const onPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return setPreview(null);
    if (file.size > MAX_PHOTO_BYTES) {
      toast.error("Ukuran foto maksimal 2 MB");
      e.target.value = "";
      return setPreview(null);
    }
    setPreview(URL.createObjectURL(file));
  };

  const upload = () => {
    const file = inputRef.current?.files?.[0];
    if (!file) return toast.error("Pilih file foto terlebih dahulu");
    const fd = new FormData();
    fd.set("photo", file);
    start(async () => {
      const res = await replaceRegistrantPhotoAction(id, fd);
      if (res.ok) {
        toast.success(res.message);
        if (inputRef.current) inputRef.current.value = "";
        setPreview(null);
        router.refresh();
      } else toast.error(res.error);
    });
  };

  const shown = preview ?? currentUrl;
  return (
    <section className="rounded-2xl border border-slate-200 bg-white dark:border-white/10 dark:bg-[#161619]">
      <h2 className="border-b border-slate-100 px-5 py-3.5 text-sm font-bold text-slate-900 dark:border-white/5 dark:text-white">Foto</h2>
      <div className="flex flex-wrap items-center gap-5 p-5">
        <div className="h-36 w-28 shrink-0 overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 dark:border-white/10 dark:bg-white/5">
          {shown ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={shown} alt="Foto pendaftar" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-1.5 text-xs text-slate-400"><UserRound size={28} aria-hidden />Tanpa foto</div>
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-3">
          <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={onPick} className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3.5 file:py-2 file:text-sm file:font-semibold file:text-slate-700 hover:file:bg-slate-200 dark:text-slate-300 dark:file:bg-white/10 dark:file:text-slate-200" />
          <p className="text-xs text-slate-400">JPG, PNG, atau WebP, maksimal 2 MB. Foto langsung diganti saat tombol diklik, terpisah dari tombol &ldquo;Simpan perubahan&rdquo;.</p>
          <button type="button" onClick={upload} disabled={pending || !preview} className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-red-700 disabled:opacity-50">
            {pending ? <Loader2 size={15} className="animate-spin" /> : <Upload size={15} />} Unggah foto baru
          </button>
        </div>
      </div>
    </section>
  );
}

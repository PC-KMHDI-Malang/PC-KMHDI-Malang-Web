"use client";

import { useState, useTransition } from "react";
import { Check, Copy, Dices, Link2, Loader2, RotateCcw } from "lucide-react";

import { createLinkAction } from "@/app/(shortner)/shortner/actions";
import { Confetti, Mascot, type MascotMood } from "@/components/mpab/Mascot";
import { Turnstile } from "@/components/mpab/Turnstile";
import { randomCode } from "@/lib/shortlink";

const inputCls =
  "w-full rounded-xl border bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-red-500 focus:ring-2 focus:ring-red-500/20 dark:bg-[#161619] dark:text-slate-100 dark:placeholder:text-slate-500";
const borderCls = (bad: boolean) => (bad ? "border-rose-400 dark:border-rose-500/60" : "border-slate-200 hover:border-slate-300 dark:border-white/10 dark:hover:border-white/20");
const btnCls = "inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 px-7 py-3 text-sm font-bold text-white shadow-lg shadow-red-600/25 transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60";

export function ShortnerForm({ siteKey, host }: { siteKey: string; host: string }) {
  const [url, setUrl] = useState("");
  const [code, setCode] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [token, setToken] = useState("");
  const [tsKey, setTsKey] = useState(0);
  const [error, setError] = useState<{ message: string; field?: "url" | "code" } | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();
  const [focus, setFocus] = useState<"idle" | "url" | "code">("idle");

  const mood: MascotMood = result ? "success" : pending ? "typing" : error ? "error" : focus !== "idle" ? "typing" : "idle";
  const bubble = result
    ? "Selesai! Tautanmu sudah pendek."
    : pending
      ? "Memendekkan tautan…"
      : error
        ? "Mohon periksa isian yang ditandai."
        : focus === "code"
          ? "Pilih kode yang mudah diingat."
          : focus === "url"
            ? "Tempel tautan panjangmu di sini."
            : "Yuk, pendekkan tautanmu.";

  const header = (
    <div className="mb-6 flex items-end gap-3" aria-hidden="true">
      <Mascot mood={mood} className="w-20 shrink-0 text-slate-900 sm:w-24 dark:text-white" />
      <p key={bubble} className="animate-pop relative mb-3 rounded-2xl rounded-bl-md bg-red-50 px-4 py-2.5 text-sm font-medium text-red-900 dark:bg-white/5 dark:text-slate-100">
        {bubble}
      </p>
    </div>
  );

  function reset() {
    setUrl("");
    setCode("");
    setResult(null);
    setError(null);
    setCopied(false);
    setToken("");
    setTsKey((k) => k + 1);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (siteKey && !token) return setError({ message: "Selesaikan verifikasi keamanan terlebih dahulu." });
    const fd = new FormData();
    fd.set("url", url);
    fd.set("code", code);
    fd.set("website", honeypot);
    fd.set("cf-turnstile-response", token);
    start(async () => {
      const res = await createLinkAction(fd);
      if (res.ok) return setResult(res.shortUrl);
      setError({ message: res.error, field: res.field });
      // Token Turnstile hanya berlaku sekali: minta yang baru setelah percobaan gagal.
      setToken("");
      setTsKey((k) => k + 1);
    });
  }

  async function copy() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard tidak tersedia: pengguna bisa menyalin manual dari kotak di atas */
    }
  }

  if (result) {
    return (
      <div className="relative text-center" role="status">
        <Confetti />
        <div className="relative">{header}</div>
        <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">Tautan pendek siap dipakai</h2>
        <div className="mx-auto mt-5 flex max-w-md items-center gap-2 rounded-2xl border border-red-100 bg-gradient-to-br from-red-50 to-rose-50 p-2 pl-4 dark:border-rose-900/30 dark:from-[#1a1214] dark:to-[#1a1214]">
          <input readOnly value={result} onFocus={(e) => e.currentTarget.select()} aria-label="Tautan pendek" className="min-w-0 flex-1 bg-transparent text-sm font-bold text-red-700 outline-none dark:text-rose-300" />
          <button type="button" onClick={copy} className={`${btnCls} shrink-0 px-4 py-2.5`}>
            {copied ? <Check size={16} /> : <Copy size={16} />}
            {copied ? "Tersalin" : "Salin"}
          </button>
        </div>
        <button type="button" onClick={reset} className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 transition hover:text-red-600 dark:text-slate-300 dark:hover:text-rose-400">
          <RotateCcw size={15} /> Buat tautan lain
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      {header}
      <div>
        <label htmlFor="sl-url" className="mb-1.5 block text-sm font-bold text-slate-800 dark:text-slate-200">
          Tautan panjang
        </label>
        <input id="sl-url" type="url" inputMode="url" autoComplete="off" placeholder="https://contoh.com/halaman-yang-sangat-panjang" value={url} onChange={(e) => setUrl(e.target.value)} onFocus={() => setFocus("url")} onBlur={() => setFocus("idle")} className={`${inputCls} ${borderCls(error?.field === "url")}`} aria-invalid={error?.field === "url"} />
        {error?.field === "url" && <p className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">{error.message}</p>}
      </div>

      <div>
        <label htmlFor="sl-code" className="mb-1.5 block text-sm font-bold text-slate-800 dark:text-slate-200">
          Kode tautan <span className="font-medium text-slate-400">(opsional)</span>
        </label>
        <div className={`flex items-center overflow-hidden rounded-xl border bg-white transition focus-within:border-red-500 focus-within:ring-2 focus-within:ring-red-500/20 dark:bg-[#161619] ${borderCls(error?.field === "code")}`}>
          <span className="select-none whitespace-nowrap pl-4 text-sm text-slate-400">{host}/</span>
          <input id="sl-code" type="text" autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={40} placeholder="kode-kustom" value={code} onChange={(e) => setCode(e.target.value.toLowerCase())} onFocus={() => setFocus("code")} onBlur={() => setFocus("idle")} className="min-w-0 flex-1 bg-transparent py-3 pr-4 text-sm font-semibold text-slate-900 outline-none placeholder:font-normal placeholder:text-slate-400 dark:text-slate-100" aria-invalid={error?.field === "code"} />
          <button type="button" onClick={() => setCode(randomCode())} className="mr-1.5 inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-red-50 px-3 py-2 text-xs font-bold text-red-700 transition hover:bg-red-100 dark:bg-white/10 dark:text-rose-300 dark:hover:bg-white/15" aria-label="Buat kode acak">
            <Dices size={15} />
            Acak
          </button>
        </div>
        {error?.field === "code" ? (
          <p className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">{error.message}</p>
        ) : (
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            {code.trim() ? (
              <>
                Hasil: <strong className="text-red-600 dark:text-rose-400">{host}/{code.trim()}</strong>
              </>
            ) : (
              "Ketik sendiri, atau tekan Acak untuk kode otomatis."
            )}
          </p>
        )}
      </div>

      {/* Honeypot: disembunyikan dari manusia; bot yang mengisinya dianggap spam. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
        </label>
      </div>

      {siteKey && <Turnstile key={tsKey} siteKey={siteKey} onToken={(t) => setToken(t ?? "")} />}

      {error && !error.field && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
          {error.message}
        </p>
      )}

      <button type="submit" disabled={pending} className={`${btnCls} w-full py-3.5`}>
        {pending ? <Loader2 size={16} className="animate-spin" /> : <Link2 size={16} />}
        {pending ? "Memendekkan…" : "Pendekkan tautan"}
      </button>
    </form>
  );
}

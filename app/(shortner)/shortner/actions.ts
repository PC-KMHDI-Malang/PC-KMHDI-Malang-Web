"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

import { hashIp } from "@/lib/mpab/crypto";
import { checkLinkAttempt, clientIp, turnstileOk } from "@/lib/mpab/limits";
import { codeProblem, normalizeCode, targetProblem } from "@/lib/shortlink";
import { createShortLink } from "@/lib/shortlinkStore";
import { absoluteUrl, siteConfig } from "@/lib/site";

// Pembuatan tautan pendek terbuka untuk umum (tanpa login), jadi Server Action ini adalah
// endpoint HTTP publik: semua validasi diulang di sini. Urutan: honeypot → validasi → batas
// laju → Turnstile → simpan.

export type CreateLinkResult = { ok: true; shortUrl: string } | { ok: false; error: string; field?: "url" | "code" };

function ownHosts(): string[] {
  const host = new URL(siteConfig.url).hostname.toLowerCase();
  return Array.from(new Set([host, host.replace(/^www\./, "")]));
}

export async function createLinkAction(fd: FormData): Promise<CreateLinkResult> {
  const str = (k: string) => {
    const v = fd.get(k);
    return typeof v === "string" ? v : "";
  };

  // Honeypot: bot diberi "sukses" palsu supaya tidak tahu ia ketahuan.
  if (str("website")) return { ok: true, shortUrl: absoluteUrl("/ok") };

  const url = str("url").trim();
  const urlErr = targetProblem(url, ownHosts());
  if (urlErr) return { ok: false, error: urlErr, field: "url" };

  const rawCode = str("code");
  const code = rawCode.trim() ? normalizeCode(rawCode) : null;
  if (code) {
    const codeErr = codeProblem(code);
    if (codeErr) return { ok: false, error: codeErr, field: "code" };
  }

  const ip = clientIp(await headers());
  if (!(await checkLinkAttempt(ip))) return { ok: false, error: "Terlalu banyak percobaan. Coba lagi nanti." };
  if (!(await turnstileOk(str("cf-turnstile-response") || null, ip))) {
    return { ok: false, error: "Verifikasi keamanan gagal. Muat ulang halaman lalu coba lagi." };
  }

  const res = await createShortLink({ code, url, ipHash: ip ? hashIp(ip) : null });
  if (!res.ok) {
    return res.error === "taken" ? { ok: false, error: "Kode ini sudah dipakai", field: "code" } : { ok: false, error: "Terjadi kesalahan di server. Coba lagi beberapa saat lagi." };
  }

  // Halaman artikel di root di-cache: bersihkan supaya alamat baru ini tidak tertahan 404 lama.
  revalidatePath(`/${res.code}`);
  return { ok: true, shortUrl: absoluteUrl(`/${res.code}`) };
}

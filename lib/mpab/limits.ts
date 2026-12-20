import { clientIpFrom } from "@/lib/loginRateLimit";
import { hashIp } from "@/lib/mpab/crypto";
import { supabaseAdmin } from "@/lib/supabase";

// Pembatas laju & anti-spam untuk formulir publik (tanpa login). Hitungannya di tabel
// MpabAttempt, bukan memori, karena aplikasi serverless: tiap request bisa dilayani instance
// berbeda. Kalau tabel tidak terbaca (mis. migrasi 040 belum dijalankan), pembatas dilewati dan
// dicatat di log — pendaftaran jangan sampai mati total karena itu. Pengaman utamanya tetap
// honeypot, Turnstile, dan constraint unik di database.

const HOUR = 60 * 60 * 1000;
const intEnv = (name: string, fallback: number) => {
  const n = Number(process.env[name]);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

const MAX_OK_PER_IP_HOUR = () => intEnv("MPAB_MAX_PER_IP", 5);
const MAX_TRIES_PER_IP_HOUR = () => intEnv("MPAB_MAX_ATTEMPTS_PER_IP", 20);
const MAX_GLOBAL_PER_MINUTE = () => intEnv("MPAB_MAX_PER_MINUTE", 40);
const MAX_CHECKS_PER_IP_10MIN = 60;

export type LimitResult = { allowed: true; attemptId: string | null; ipHash: string | null } | { allowed: false; reason: "ip" | "busy" };

export function clientIp(headers: Headers): string | null {
  return clientIpFrom(headers);
}

function since(ms: number): string {
  return new Date(Date.now() - ms).toISOString();
}

async function count(build: (q: ReturnType<typeof base>) => ReturnType<typeof base>): Promise<number> {
  const { count: n, error } = await build(base());
  if (error) throw new Error(error.message);
  return n ?? 0;
}
const base = () => supabaseAdmin.from("MpabAttempt").select("id", { count: "exact", head: true });

/** Dipanggil sebelum memproses pengiriman. Mencatat percobaan dan memutuskan boleh/tidak. */
export async function checkAndRecordAttempt(ip: string | null): Promise<LimitResult> {
  const ipHash = ip ? hashIp(ip) : null;
  try {
    if (ipHash) {
      const [ok, tries] = await Promise.all([
        count((q) => q.eq("ipHash", ipHash).eq("kind", "submit").eq("ok", true).gte("createdAt", since(HOUR))),
        count((q) => q.eq("ipHash", ipHash).eq("kind", "submit").gte("createdAt", since(HOUR))),
      ]);
      if (ok >= MAX_OK_PER_IP_HOUR() || tries >= MAX_TRIES_PER_IP_HOUR()) return { allowed: false, reason: "ip" };
    }
    const lastMinute = await count((q) => q.eq("kind", "submit").gte("createdAt", since(60 * 1000)));
    if (lastMinute >= MAX_GLOBAL_PER_MINUTE()) return { allowed: false, reason: "busy" };

    const { data } = await supabaseAdmin.from("MpabAttempt").insert({ ipHash: ipHash ?? "unknown", kind: "submit", ok: false }).select("id").single();

    // Pembersihan acak (±2%) supaya tabel tidak menumpuk tanpa perlu cron.
    if (Math.random() < 0.02) {
      void supabaseAdmin.from("MpabAttempt").delete().lt("createdAt", since(24 * HOUR));
    }
    return { allowed: true, attemptId: data?.id ?? null, ipHash };
  } catch (err) {
    console.error("Pembatas MPAB tidak aktif:", err instanceof Error ? err.message : err);
    return { allowed: true, attemptId: null, ipHash };
  }
}

export async function markAttemptOk(attemptId: string | null): Promise<void> {
  if (!attemptId) return;
  await supabaseAdmin.from("MpabAttempt").update({ ok: true }).eq("id", attemptId);
}

/** Pembatas untuk pengecekan dini "email/NIK sudah terdaftar" (bisa dipakai menebak data orang lain). */
export async function allowCheck(ip: string | null): Promise<boolean> {
  if (!ip) return true;
  try {
    const ipHash = hashIp(ip);
    const n = await count((q) => q.eq("ipHash", ipHash).eq("kind", "check").gte("createdAt", since(10 * 60 * 1000)));
    if (n >= MAX_CHECKS_PER_IP_10MIN) return false;
    await supabaseAdmin.from("MpabAttempt").insert({ ipHash, kind: "check", ok: true });
    return true;
  } catch {
    return true;
  }
}

/** Pembatas pembuatan tautan pendek (/shortner): maksimal LINK_MAX_PER_IP (default 10) per IP per jam. */
export async function checkLinkAttempt(ip: string | null): Promise<boolean> {
  if (!ip) return true;
  try {
    const ipHash = hashIp(ip);
    const n = await count((q) => q.eq("ipHash", ipHash).eq("kind", "link").gte("createdAt", since(HOUR)));
    if (n >= intEnv("LINK_MAX_PER_IP", 10)) return false;
    await supabaseAdmin.from("MpabAttempt").insert({ ipHash, kind: "link", ok: true });
    return true;
  } catch {
    return true;
  }
}

/** Verifikasi token Cloudflare Turnstile. Tanpa TURNSTILE_SECRET_KEY, pemeriksaan dilewati. */
export async function turnstileOk(token: string | null, ip: string | null): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  if (!token) return false;
  try {
    const body = new URLSearchParams({ secret, response: token });
    if (ip) body.set("remoteip", ip);
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body, signal: AbortSignal.timeout(8000) });
    const json = (await res.json()) as { success?: boolean };
    return json.success === true;
  } catch {
    return false;
  }
}

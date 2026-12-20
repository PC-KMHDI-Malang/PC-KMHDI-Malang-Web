import { normalizeCode, randomCode } from "@/lib/shortlink";
import { supabaseAdmin } from "@/lib/supabase";

export type ShortLinkRow = { id: string; code: string; url: string; clicks: number; active: boolean; createdAt: string };

const TABLE = "ShortLink";

async function newsSlugExists(code: string): Promise<boolean> {
  const { data } = await supabaseAdmin.from("News").select("id").eq("slug", code).maybeSingle();
  return !!data;
}

export async function createShortLink(input: { code: string | null; url: string; ipHash: string | null }): Promise<{ ok: true; code: string } | { ok: false; error: "taken" | "server" }> {
  const explicit = input.code ? normalizeCode(input.code) : null;
  if (explicit && (await newsSlugExists(explicit))) return { ok: false, error: "taken" };

  for (let attempt = 0; attempt < (explicit ? 1 : 5); attempt++) {
    const code = explicit ?? randomCode();
    if (!explicit && (await newsSlugExists(code))) continue;
    const { error } = await supabaseAdmin.from(TABLE).insert({ code, url: input.url, ipHash: input.ipHash });
    if (!error) return { ok: true, code };
    if (error.code === "23505") {
      if (explicit) return { ok: false, error: "taken" };
      continue;
    }
    console.error("ShortLink: gagal menyimpan", error.message);
    return { ok: false, error: "server" };
  }
  return { ok: false, error: explicit ? "taken" : "server" };
}

/** Ringan (tanpa menaikkan klik): dipakai halaman artikel untuk memutuskan redirect. */
export async function findActiveShortLinkCode(code: string): Promise<boolean> {
  const { data } = await supabaseAdmin.from(TABLE).select("id").eq("code", normalizeCode(code)).eq("active", true).maybeSingle();
  return !!data;
}

/** Aktif atau tidak — dipakai saat membuat slug artikel supaya tidak bentrok. */
export async function shortLinkCodeExists(code: string): Promise<boolean> {
  const { data } = await supabaseAdmin.from(TABLE).select("id").eq("code", normalizeCode(code)).maybeSingle();
  return !!data;
}

/** URL tujuan bila tautan aktif, sambil menaikkan hitungan klik. */
export async function resolveAndCount(code: string): Promise<string | null> {
  const { data } = await supabaseAdmin.from(TABLE).select("id, url, clicks").eq("code", normalizeCode(code)).eq("active", true).maybeSingle();
  if (!data) return null;
  await supabaseAdmin.from(TABLE).update({ clicks: data.clicks + 1 }).eq("id", data.id);
  return data.url;
}

export async function listShortLinks(limit: number, offset: number): Promise<{ rows: ShortLinkRow[]; total: number }> {
  const { data, count } = await supabaseAdmin
    .from(TABLE)
    .select("id, code, url, clicks, active, createdAt", { count: "exact" })
    .order("createdAt", { ascending: false })
    .range(offset, offset + limit - 1);
  return { rows: (data ?? []) as ShortLinkRow[], total: count ?? 0 };
}

export async function getShortLinkCode(id: string): Promise<string | null> {
  const { data } = await supabaseAdmin.from(TABLE).select("code").eq("id", id).maybeSingle();
  return data?.code ?? null;
}

export async function setShortLinkActive(id: string, active: boolean): Promise<void> {
  const { error } = await supabaseAdmin.from(TABLE).update({ active }).eq("id", id);
  if (error) throw new Error(error.message);
}

export async function deleteShortLink(id: string): Promise<void> {
  const { error } = await supabaseAdmin.from(TABLE).delete().eq("id", id);
  if (error) throw new Error(error.message);
}

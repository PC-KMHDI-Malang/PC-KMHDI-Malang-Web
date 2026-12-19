import { nikIndex } from "@/lib/mpab/crypto";
import { supabaseAdmin } from "@/lib/supabase";

// Kueri daftar pendaftar untuk panel admin dan ekspor Excel. Hanya dipanggil dari kode server
// yang sudah memeriksa role ADMIN.

export const PAGE_SIZE = 20;

export const LIST_COLUMNS = "id, number, fullName, nickname, gender, email, phone, university, faculty, major, educationLevel, entryYear, emailStatus, nikMismatch, photoUrl, createdAt";

export type ListFilters = { q?: string; level?: string; email?: string };

export function mpabCode(number: number): string {
  return `MPAB-2026-${String(number).padStart(4, "0")}`;
}

// Karakter yang punya arti khusus di filter PostgREST (.or) dibuang dari kata kunci pencarian.
function safeTerm(q: string): string {
  return q.replace(/[,()%*\\:"']/g, " ").trim().slice(0, 60);
}

// Tipe minimal yang dibutuhkan filter; query Supabase asli bertipe sangat dalam, jadi dilonggarkan di sini.
type Filterable = { eq(column: string, value: unknown): Filterable; or(filters: string): Filterable };

/** Menerapkan filter ke query apa pun atas MpabRegistrant (daftar maupun ekspor). */
export function applyFilters<T extends object>(query: T, filters: ListFilters): T {
  let q = query as unknown as Filterable;
  const term = safeTerm(filters.q ?? "");
  if (term) {
    // 16 digit = pencarian NIK utuh, lewat hash (NIK tidak pernah dicari dalam bentuk polos).
    if (/^\d{16}$/.test(term.replace(/\s/g, ""))) {
      try {
        q = q.eq("nikHash", nikIndex(term.replace(/\s/g, "")));
      } catch {
        // NIK_ENC_KEY belum diisi: pencarian NIK tidak tersedia.
      }
    } else {
      const like = `%${term}%`;
      q = q.or(["fullName", "nickname", "email", "phone", "university", "faculty", "major"].map((c) => `${c}.ilike.${like}`).join(","));
    }
  }
  if (filters.level && ["S1", "S2", "D1", "D2", "D3", "Kejuruan"].includes(filters.level)) q = q.eq("educationLevel", filters.level);
  if (filters.email && ["PENDING", "SENT", "FAILED"].includes(filters.email)) q = q.eq("emailStatus", filters.email);
  return q as unknown as T;
}

export async function loadStats(): Promise<{ total: number; emailFailed: number; emailPending: number; mismatch: number }> {
  const head = () => supabaseAdmin.from("MpabRegistrant").select("id", { count: "exact", head: true });
  const [total, failed, pending, mismatch] = await Promise.all([
    head(),
    head().eq("emailStatus", "FAILED"),
    head().eq("emailStatus", "PENDING"),
    head().eq("nikMismatch", true),
  ]);
  return { total: total.count ?? 0, emailFailed: failed.count ?? 0, emailPending: pending.count ?? 0, mismatch: mismatch.count ?? 0 };
}

import { supabaseAdmin } from "@/lib/supabase";

export type MpabState = { open: boolean; closedMessage: string };

const DEFAULT_CLOSED = "Pendaftaran MPAB 2026 belum dibuka atau sudah ditutup. Pantau terus informasi dari PC KMHDI Malang.";

/**
 * Status buka/tutup pendaftaran. Kalau tabel belum ada (migrasi 040 belum dijalankan), dianggap
 * TUTUP: formulir yang tidak bisa menyimpan data lebih buruk daripada formulir yang tertutup.
 */
export async function getMpabState(): Promise<MpabState> {
  const { data, error } = await supabaseAdmin.from("MpabSetting").select("key, value").in("key", ["registration_open", "closed_message"]);
  if (error || !data) return { open: false, closedMessage: DEFAULT_CLOSED };
  const map = new Map(data.map((r) => [r.key as string, r.value as string]));
  return { open: map.get("registration_open") === "true", closedMessage: map.get("closed_message") || DEFAULT_CLOSED };
}

export async function setMpabOpen(open: boolean): Promise<void> {
  const { error } = await supabaseAdmin.from("MpabSetting").upsert({ key: "registration_open", value: open ? "true" : "false" }, { onConflict: "key" });
  if (error) throw new Error(error.message);
}

export async function setMpabClosedMessage(message: string): Promise<void> {
  const { error } = await supabaseAdmin.from("MpabSetting").upsert({ key: "closed_message", value: message.trim().slice(0, 500) || DEFAULT_CLOSED }, { onConflict: "key" });
  if (error) throw new Error(error.message);
}

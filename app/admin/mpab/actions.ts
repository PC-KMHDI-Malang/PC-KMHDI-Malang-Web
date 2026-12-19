"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "@/lib/guard";
import { decryptText } from "@/lib/mpab/crypto";
import { sendRegistrationEmail } from "@/lib/mpab/email";
import { deleteRegistrantPhoto } from "@/lib/mpab/photo";
import { setMpabClosedMessage, setMpabOpen } from "@/lib/mpab/settings";
import { errorMessage } from "@/lib/errors";
import { supabaseAdmin } from "@/lib/supabase";

// Semua action di sini menulis/membaca data pendaftar, jadi masing-masing memeriksa sesi ADMIN
// sendiri (Server Action adalah endpoint HTTP publik — lihat lib/guard.ts).

type Result = { ok: true; message?: string } | { ok: false; error: string };

const isUuid = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v);

export async function setRegistrationOpenAction(open: boolean): Promise<Result> {
  try {
    await requireAdmin();
    await setMpabOpen(open);
    revalidatePath("/admin/mpab");
    return { ok: true, message: open ? "Pendaftaran dibuka." : "Pendaftaran ditutup." };
  } catch (err) {
    return { ok: false, error: errorMessage(err, "Gagal mengubah status pendaftaran") };
  }
}

export async function saveClosedMessageAction(message: string): Promise<Result> {
  try {
    await requireAdmin();
    await setMpabClosedMessage(String(message ?? ""));
    revalidatePath("/admin/mpab");
    return { ok: true, message: "Pesan disimpan." };
  } catch (err) {
    return { ok: false, error: errorMessage(err, "Gagal menyimpan pesan") };
  }
}

/** Membuka NIK utuh. Dicatat ke MpabAudit SEBELUM NIK dikembalikan; kalau pencatatan gagal, NIK tidak dibuka. */
export async function revealNikAction(id: string): Promise<{ ok: true; nik: string } | { ok: false; error: string }> {
  try {
    const session = await requireAdmin();
    if (!isUuid(id)) return { ok: false, error: "ID tidak valid" };
    const { data, error } = await supabaseAdmin.from("MpabRegistrant").select("nikEnc").eq("id", id).maybeSingle();
    if (error || !data) return { ok: false, error: "Pendaftar tidak ditemukan" };

    const audit = await supabaseAdmin.from("MpabAudit").insert({ action: "REVEAL_NIK", registrantId: id, actorEmail: session.user.email ?? null });
    if (audit.error) return { ok: false, error: "Gagal mencatat audit, NIK tidak dibuka." };

    return { ok: true, nik: decryptText(data.nikEnc) };
  } catch (err) {
    return { ok: false, error: errorMessage(err, "Gagal membuka NIK") };
  }
}

export async function resendEmailAction(id: string): Promise<Result> {
  try {
    await requireAdmin();
    if (!isUuid(id)) return { ok: false, error: "ID tidak valid" };
    const res = await sendRegistrationEmail(id);
    revalidatePath("/admin/mpab");
    revalidatePath(`/admin/mpab/${id}`);
    return res.ok ? { ok: true, message: "Email terkirim." } : { ok: false, error: res.error ?? "Gagal mengirim email" };
  } catch (err) {
    return { ok: false, error: errorMessage(err, "Gagal mengirim email") };
  }
}

export async function deleteRegistrantAction(id: string): Promise<Result> {
  try {
    const session = await requireAdmin();
    if (!isUuid(id)) return { ok: false, error: "ID tidak valid" };
    const { data } = await supabaseAdmin.from("MpabRegistrant").select("photoUrl").eq("id", id).maybeSingle();
    if (!data) return { ok: false, error: "Pendaftar tidak ditemukan" };

    const { error } = await supabaseAdmin.from("MpabRegistrant").delete().eq("id", id);
    if (error) throw error;
    await deleteRegistrantPhoto(data.photoUrl);
    await supabaseAdmin.from("MpabAudit").insert({ action: "DELETE", registrantId: id, actorEmail: session.user.email ?? null });
    revalidatePath("/admin/mpab");
    return { ok: true, message: "Pendaftar dihapus." };
  } catch (err) {
    return { ok: false, error: errorMessage(err, "Gagal menghapus pendaftar") };
  }
}

/** Hapus banyak pendaftar sekaligus (maks. 200 per permintaan). Foto ikut dihapus dan tiap penghapusan tercatat. */
export async function deleteRegistrantsAction(ids: string[]): Promise<Result> {
  try {
    const session = await requireAdmin();
    const unique = Array.from(new Set(Array.isArray(ids) ? ids : [])).filter(isUuid);
    if (unique.length === 0) return { ok: false, error: "Tidak ada pendaftar yang dipilih" };
    if (unique.length > 200) return { ok: false, error: "Maksimal 200 pendaftar per penghapusan" };

    const { data } = await supabaseAdmin.from("MpabRegistrant").select("id, photoUrl").in("id", unique);
    const found = data ?? [];
    if (found.length === 0) return { ok: false, error: "Pendaftar tidak ditemukan" };

    const { error } = await supabaseAdmin.from("MpabRegistrant").delete().in("id", found.map((r) => r.id));
    if (error) throw error;
    await Promise.all(found.map((r) => deleteRegistrantPhoto(r.photoUrl)));
    await supabaseAdmin.from("MpabAudit").insert(found.map((r) => ({ action: "DELETE", registrantId: r.id, actorEmail: session.user.email ?? null })));
    revalidatePath("/admin/mpab");
    return { ok: true, message: `${found.length} pendaftar dihapus.` };
  } catch (err) {
    return { ok: false, error: errorMessage(err, "Gagal menghapus pendaftar") };
  }
}

"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "@/lib/guard";
import { decryptText, encryptText, nikIndex } from "@/lib/mpab/crypto";
import { sendRegistrationEmail } from "@/lib/mpab/email";
import { cleanSocialId, normalizePhone } from "@/lib/mpab/format";
import { nikMatches, parseNik } from "@/lib/mpab/nik";
import { editSchema, fieldErrors } from "@/lib/mpab/schema";
import { deleteRegistrantPhoto, PhotoError, saveRegistrantPhoto } from "@/lib/mpab/photo";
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
    return { ok: true, message: open ? "Pendataan dibuka." : "Pendataan ditutup." };
  } catch (err) {
    return { ok: false, error: errorMessage(err, "Gagal mengubah status pendataan") };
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

export type UpdateResult = { ok: true; message?: string } | { ok: false; error: string; fieldErrors?: Record<string, string> };

/** Ubah data pendaftar. NIK kosong = tidak diubah. Foto tidak ikut diubah di sini. */
export async function updateRegistrantAction(id: string, values: Record<string, unknown>): Promise<UpdateResult> {
  try {
    const session = await requireAdmin();
    if (!isUuid(id)) return { ok: false, error: "ID tidak valid" };

    const errors = fieldErrors(editSchema, values);
    if (Object.keys(errors).length) return { ok: false, error: "Periksa kembali isian yang bertanda merah", fieldErrors: errors };
    const p = editSchema.parse(values);

    const { data: current } = await supabaseAdmin.from("MpabRegistrant").select("id, nikEnc, gender, birthDate, email").eq("id", id).maybeSingle();
    if (!current) return { ok: false, error: "Pendaftar tidak ditemukan" };

    const patch: Record<string, unknown> = {
      fullName: p.fullName,
      nickname: p.nickname,
      gender: p.gender,
      birthPlace: p.birthPlace,
      birthDate: p.birthDate,
      maritalStatus: p.maritalStatus,
      domicileAddress: p.domicileAddress,
      ktpAddress: p.ktpAddress,
      phone: normalizePhone(p.phone),
      email: p.email,
      landline: normalizePhone(p.landline),
      university: p.university,
      faculty: p.faculty,
      major: p.major,
      educationLevel: p.educationLevel,
      entryYear: Number(p.entryYear),
      hobby: p.hobby,
      orgExperience: p.orgExperience,
      motivation: p.motivation,
      facebookId: cleanSocialId(p.facebookId),
      instagramId: cleanSocialId(p.instagramId),
      emergencyName: p.emergencyName,
      emergencyPhone: normalizePhone(p.emergencyPhone),
    };

    // NIK efektif: yang baru kalau diisi, kalau tidak yang lama (didekripsi) — dipakai menghitung ulang penanda ketidakcocokan.
    let nik = p.nik;
    if (nik) {
      const dup = await supabaseAdmin.from("MpabRegistrant").select("id").eq("nikHash", nikIndex(nik)).neq("id", id).limit(1);
      if (dup.data?.length) return { ok: false, error: "NIK ini sudah dipakai pendaftar lain", fieldErrors: { nik: "NIK ini sudah terdaftar" } };
      patch.nikEnc = encryptText(nik);
      patch.nikHash = nikIndex(nik);
      patch.nikLast4 = nik.slice(-4);
    } else {
      nik = decryptText(current.nikEnc);
    }
    patch.nikMismatch = parseNik(nik).ok && !nikMatches(nik, p.gender, p.birthDate);

    if (p.email !== String(current.email).toLowerCase()) {
      const dup = await supabaseAdmin.from("MpabRegistrant").select("id").eq("email", p.email).neq("id", id).limit(1);
      if (dup.data?.length) return { ok: false, error: "Email ini sudah dipakai pendaftar lain", fieldErrors: { email: "Email ini sudah terdaftar" } };
    }

    const { error } = await supabaseAdmin.from("MpabRegistrant").update(patch).eq("id", id);
    if (error) {
      if (error.code === "23505") return { ok: false, error: "NIK atau email sudah dipakai pendaftar lain" };
      throw error;
    }
    await supabaseAdmin.from("MpabAudit").insert({ action: p.nik ? "EDIT_WITH_NIK" : "EDIT", registrantId: id, actorEmail: session.user.email ?? null });
    revalidatePath("/admin/mpab");
    revalidatePath(`/admin/mpab/${id}`);
    return { ok: true, message: "Data pendaftar diperbarui." };
  } catch (err) {
    return { ok: false, error: errorMessage(err, "Gagal menyimpan perubahan") };
  }
}

/** Ganti foto pendaftar. Foto lama dihapus setelah yang baru tersimpan. */
export async function replaceRegistrantPhotoAction(id: string, formData: FormData): Promise<Result> {
  try {
    const session = await requireAdmin();
    if (!isUuid(id)) return { ok: false, error: "ID tidak valid" };
    const photo = formData.get("photo");
    if (!(photo instanceof File) || photo.size === 0) return { ok: false, error: "Pilih file foto terlebih dahulu" };

    const { data } = await supabaseAdmin.from("MpabRegistrant").select("photoUrl").eq("id", id).maybeSingle();
    if (!data) return { ok: false, error: "Pendaftar tidak ditemukan" };

    let photoUrl: string;
    try {
      photoUrl = await saveRegistrantPhoto(photo);
    } catch (err) {
      if (err instanceof PhotoError) return { ok: false, error: err.code === "size" ? "Ukuran foto maksimal 2 MB" : "Foto harus berformat JPG, PNG, atau WebP" };
      throw err;
    }

    const { error } = await supabaseAdmin.from("MpabRegistrant").update({ photoUrl }).eq("id", id);
    if (error) {
      await deleteRegistrantPhoto(photoUrl);
      throw error;
    }
    await deleteRegistrantPhoto(data.photoUrl);
    await supabaseAdmin.from("MpabAudit").insert({ action: "REPLACE_PHOTO", registrantId: id, actorEmail: session.user.email ?? null });
    revalidatePath(`/admin/mpab/${id}`);
    return { ok: true, message: "Foto diperbarui." };
  } catch (err) {
    return { ok: false, error: errorMessage(err, "Gagal mengganti foto") };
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

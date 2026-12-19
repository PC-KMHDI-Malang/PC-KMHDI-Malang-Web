"use server";

import { after } from "next/server";
import { headers } from "next/headers";

import { encryptText, hashIp, isCryptoConfigured, nikIndex } from "@/lib/mpab/crypto";
import { sendRegistrationEmail } from "@/lib/mpab/email";
import { cleanSocialId, MAX_PHOTO_BYTES, normalizePhone } from "@/lib/mpab/format";
import { allowCheck, checkAndRecordAttempt, clientIp, markAttemptOk, turnstileOk } from "@/lib/mpab/limits";
import { nikMatches, parseNik } from "@/lib/mpab/nik";
import { deleteRegistrantPhoto, PhotoError, saveRegistrantPhoto } from "@/lib/mpab/photo";
import { fieldErrors, firstStepWithError, registerSchema } from "@/lib/mpab/schema";
import { getMpabState } from "@/lib/mpab/settings";
import { supabaseAdmin } from "@/lib/supabase";

// Pendaftaran publik (tanpa login). Urutan pemeriksaan meniru registerMember di PEMIRA:
// honeypot → pendaftaran buka → validasi zod + foto + NIK → pembatas laju → Turnstile →
// duplikat → simpan foto → insert → email (setelah respons).
// Server Action adalah endpoint HTTP publik, jadi SEMUA validasi diulang di sini — validasi di
// browser hanya untuk kenyamanan.

export type RegisterResult =
  | { ok: true; number: number; email: string }
  | { ok: false; errors: Record<string, string>; step: number };

const GENERIC = "Terjadi kesalahan di server. Coba lagi beberapa saat lagi.";

function fail(errors: Record<string, string>): RegisterResult {
  return { ok: false, errors, step: firstStepWithError(errors) };
}

function str(fd: FormData, key: string): string {
  const v = fd.get(key);
  return typeof v === "string" ? v : "";
}

/** Cek dini "sudah terdaftar?" saat pengguna masih mengisi (bukan gerbang — server tetap cek ulang). */
export async function checkTaken(input: { email?: string; nik?: string }): Promise<{ email?: boolean; nik?: boolean }> {
  const ip = clientIp(await headers());
  // Melebihi batas = jawab kosong diam-diam, supaya endpoint ini tidak bisa dipakai menebak data orang lain.
  if (!(await allowCheck(ip))) return {};

  const out: { email?: boolean; nik?: boolean } = {};
  try {
    const email = (input.email ?? "").trim().toLowerCase();
    if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 200) {
      const { data } = await supabaseAdmin.from("MpabRegistrant").select("id").eq("email", email).limit(1);
      out.email = !!data?.length;
    }
    const nik = (input.nik ?? "").trim();
    if (/^\d{16}$/.test(nik) && isCryptoConfigured()) {
      const { data } = await supabaseAdmin.from("MpabRegistrant").select("id").eq("nikHash", nikIndex(nik)).limit(1);
      out.nik = !!data?.length;
    }
  } catch {
    return {};
  }
  return out;
}

export async function registerMpab(fd: FormData): Promise<RegisterResult> {
  // 1. Honeypot: kolom tersembunyi yang tidak pernah diisi manusia. Bot diberi "sukses" palsu
  // supaya tidak tahu ia ketahuan.
  if (str(fd, "website")) return { ok: true, number: 0, email: str(fd, "email") };

  // 2. Pendaftaran harus sedang dibuka.
  const state = await getMpabState();
  if (!state.open) return fail({ form: state.closedMessage });

  if (!isCryptoConfigured()) {
    console.error("MPAB: NIK_ENC_KEY belum diisi/valid — pendaftaran ditolak.");
    return fail({ form: GENERIC });
  }

  // 3. Validasi: skema zod penuh + foto + NIK.
  const raw = {
    nik: str(fd, "nik"),
    fullName: str(fd, "fullName"),
    nickname: str(fd, "nickname"),
    gender: str(fd, "gender"),
    birthPlace: str(fd, "birthPlace"),
    birthDate: str(fd, "birthDate"),
    maritalStatus: str(fd, "maritalStatus"),
    domicileAddress: str(fd, "domicileAddress"),
    ktpAddress: str(fd, "ktpAddress"),
    phone: str(fd, "phone"),
    email: str(fd, "email"),
    landline: str(fd, "landline"),
    university: str(fd, "university"),
    faculty: str(fd, "faculty"),
    major: str(fd, "major"),
    educationLevel: str(fd, "educationLevel"),
    entryYear: str(fd, "entryYear"),
    hobby: str(fd, "hobby"),
    orgExperience: str(fd, "orgExperience"),
    motivation: str(fd, "motivation"),
    facebookId: str(fd, "facebookId"),
    instagramId: str(fd, "instagramId"),
    emergencyName: str(fd, "emergencyName"),
    emergencyPhone: str(fd, "emergencyPhone"),
    consent: str(fd, "consent") === "on",
  };
  const errors = fieldErrors(registerSchema, raw);
  const photo = fd.get("photo");
  const hasPhoto = photo instanceof File && photo.size > 0;
  if (hasPhoto && photo.size > MAX_PHOTO_BYTES) errors.photo = "Ukuran foto maksimal 2 MB";
  if (Object.keys(errors).length) return fail(errors);

  const parsed = registerSchema.parse(raw);

  // 4. Pembatas laju per IP + global.
  const h = await headers();
  const ip = clientIp(h);
  const limit = await checkAndRecordAttempt(ip);
  if (!limit.allowed) {
    return fail({ form: limit.reason === "busy" ? "Server sedang ramai. Coba lagi sebentar lagi." : "Terlalu banyak percobaan dari jaringan ini. Coba lagi dalam beberapa saat." });
  }

  // 5. Turnstile.
  if (!(await turnstileOk(str(fd, "cf-turnstile-response") || null, ip))) {
    return fail({ form: "Verifikasi keamanan gagal. Muat ulang halaman lalu coba lagi." });
  }

  // 6. Duplikat (lapisan ke-2; lapisan ke-3 adalah constraint unik di database).
  const nikHash = nikIndex(parsed.nik);
  const [byEmail, byNik] = await Promise.all([
    supabaseAdmin.from("MpabRegistrant").select("id").eq("email", parsed.email).limit(1),
    supabaseAdmin.from("MpabRegistrant").select("id").eq("nikHash", nikHash).limit(1),
  ]);
  if (byEmail.error || byNik.error) {
    console.error("MPAB: gagal cek duplikat", byEmail.error?.message ?? byNik.error?.message);
    return fail({ form: GENERIC });
  }
  const dup: Record<string, string> = {};
  if (byEmail.data?.length) dup.email = "Email ini sudah terdaftar";
  if (byNik.data?.length) dup.nik = "NIK ini sudah terdaftar";
  if (Object.keys(dup).length) return fail(dup);

  // 7. Foto (opsional) ke bucket privat.
  let photoUrl: string | null = null;
  if (hasPhoto) {
    try {
      photoUrl = await saveRegistrantPhoto(photo);
    } catch (err) {
      if (err instanceof PhotoError) return fail({ photo: err.code === "size" ? "Ukuran foto maksimal 2 MB" : "Foto harus berformat JPG, PNG, atau WebP" });
      console.error("MPAB: gagal menyimpan foto", err instanceof Error ? err.message : err);
      return fail({ form: GENERIC });
    }
  }

  // 8. Simpan. NIK hanya masuk dalam bentuk terenkripsi + hash + 4 digit terakhir.
  const { data, error } = await supabaseAdmin
    .from("MpabRegistrant")
    .insert({
      nikEnc: encryptText(parsed.nik),
      nikHash,
      nikLast4: parsed.nik.slice(-4),
      nikMismatch: !nikMatches(parsed.nik, parsed.gender, parsed.birthDate) && parseNik(parsed.nik).ok,
      fullName: parsed.fullName,
      nickname: parsed.nickname,
      gender: parsed.gender,
      birthPlace: parsed.birthPlace,
      birthDate: parsed.birthDate,
      maritalStatus: parsed.maritalStatus,
      domicileAddress: parsed.domicileAddress,
      ktpAddress: parsed.ktpAddress,
      phone: normalizePhone(parsed.phone),
      email: parsed.email,
      landline: normalizePhone(parsed.landline),
      university: parsed.university,
      faculty: parsed.faculty,
      major: parsed.major,
      educationLevel: parsed.educationLevel,
      entryYear: Number(parsed.entryYear),
      hobby: parsed.hobby,
      orgExperience: parsed.orgExperience,
      motivation: parsed.motivation,
      facebookId: cleanSocialId(parsed.facebookId),
      instagramId: cleanSocialId(parsed.instagramId),
      emergencyName: parsed.emergencyName,
      emergencyPhone: normalizePhone(parsed.emergencyPhone),
      photoUrl,
      ipHash: limit.ipHash ?? (ip ? hashIp(ip) : null),
    })
    .select("id, number")
    .single();

  if (error || !data) {
    await deleteRegistrantPhoto(photoUrl);
    // 23505 = pelanggaran unique: dua pendaftaran identik masuk nyaris bersamaan.
    if (error?.code === "23505") {
      const msg = `${error.message} ${error.details ?? ""}`;
      return fail(msg.includes("nikHash") ? { nik: "NIK ini sudah terdaftar" } : { email: "Email ini sudah terdaftar" });
    }
    console.error("MPAB: gagal menyimpan pendaftar", error?.message);
    return fail({ form: GENERIC });
  }

  await markAttemptOk(limit.attemptId);
  // Email dikirim SETELAH respons — pendaftar tidak menunggu Resend.
  after(async () => {
    await sendRegistrationEmail(data.id);
  });

  return { ok: true, number: data.number, email: parsed.email };
}

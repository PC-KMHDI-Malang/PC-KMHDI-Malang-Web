import { z } from "zod";

import { birthDateProblem, EDUCATION_LEVELS, entryYearProblem, GENDERS, MARITAL_OPTIONS, normalizePhone } from "@/lib/mpab/format";
import { parseNik } from "@/lib/mpab/nik";

// Skema formulir MPAB. Dipecah per step supaya browser bisa memvalidasi step yang sedang diisi,
// sementara server memvalidasi semuanya sekaligus (registerSchema). Pesan galat sudah berupa
// kalimat Indonesia siap tampil.

// Karakter kontrol (null byte dll.) ditolak: Postgres menolaknya dan di Excel/email bisa merusak tampilan.
// Baris baru dan tab tetap boleh untuk kolom alamat/esai.
const NO_CONTROL = /^[^\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]*$/;

const text = (label: string, min: number, max: number) =>
  z
    .string()
    .trim()
    .regex(NO_CONTROL, `${label} mengandung karakter yang tidak diperbolehkan`)
    .min(min, min <= 1 ? `${label} wajib diisi` : `${label} minimal ${min} karakter`)
    .max(max, `${label} maksimal ${max} karakter`);

const phone = (label: string) => z.string().trim().refine((v) => normalizePhone(v) !== null, `${label} tidak valid (contoh: 081234567890)`);

export const step1Schema = z.object({
  nik: z
    .string()
    .trim()
    .regex(/^\d{16}$/, "NIK harus 16 digit angka")
    .refine((v) => parseNik(v).ok, "NIK tidak valid, periksa kembali sesuai KTP"),
  fullName: text("Nama lengkap", 2, 120),
  nickname: text("Nama panggilan", 1, 50),
  gender: z.enum(GENDERS, { error: "Pilih jenis kelamin" }),
  birthPlace: text("Tempat kelahiran", 2, 100),
  birthDate: z
    .string()
    .trim()
    .refine((v) => /^\d{4}-\d{2}-\d{2}$/.test(v), "Tanggal lahir wajib diisi")
    .refine((v) => !/^\d{4}-\d{2}-\d{2}$/.test(v) || birthDateProblem(v) !== "Tanggal lahir tidak valid", "Tanggal lahir tidak valid")
    .refine((v) => birthDateProblem(v) !== "Umur harus 16–60 tahun", "Umur harus 16–60 tahun"),
  maritalStatus: z.enum(MARITAL_OPTIONS, { error: "Pilih status perkawinan" }),
});

export const step2Schema = z.object({
  domicileAddress: text("Alamat domisili", 5, 300),
  ktpAddress: text("Alamat KTP", 5, 300),
  phone: phone("Nomor HP"),
  email: z.string().trim().toLowerCase().min(1, "Email wajib diisi").email("Format email tidak valid").max(200, "Email terlalu panjang"),
  landline: phone("Nomor telepon"),
});

export const step3Schema = z.object({
  university: text("Perguruan tinggi", 2, 150),
  faculty: text("Fakultas", 2, 100),
  major: text("Jurusan", 2, 100),
  educationLevel: z.enum(EDUCATION_LEVELS, { error: "Pilih jenjang pendidikan" }),
  entryYear: z.string().trim().refine((v) => !entryYearProblem(v), "Tahun masuk tidak valid (contoh: 2024)"),
});

export const step4Schema = z.object({
  hobby: text("Hobby", 2, 200),
  orgExperience: text("Pengalaman organisasi", 2, 1000),
  motivation: text("Tujuan bergabung", 5, 1000),
  facebookId: text("ID Facebook", 2, 100),
  instagramId: text("ID Instagram", 2, 100),
  emergencyName: text("Nama kontak darurat", 2, 150),
  emergencyPhone: phone("Telepon darurat"),
});

export const consentSchema = z.object({
  consent: z.literal(true, { error: "Centang pernyataan ini untuk melanjutkan" }),
});

export const registerSchema = z.object({
  ...step1Schema.shape,
  ...step2Schema.shape,
  ...step3Schema.shape,
  ...step4Schema.shape,
  ...consentSchema.shape,
});

export type RegisterInput = z.infer<typeof registerSchema>;

/** Skema edit oleh admin: sama dengan pendaftaran, tanpa persetujuan; NIK boleh kosong (= tidak diubah). */
export const editSchema = z.object({
  ...registerSchema.shape,
  nik: z.union([z.literal(""), step1Schema.shape.nik]),
}).omit({ consent: true });

export type EditInput = z.infer<typeof editSchema>;

export const STEP_SCHEMAS = [step1Schema, step2Schema, step3Schema, step4Schema, consentSchema] as const;

/** Nomor step (1–5) tempat tiap field berada — dipakai untuk melompat ke step yang bermasalah. */
export const STEP_OF: Record<string, number> = {
  ...Object.fromEntries(Object.keys(step1Schema.shape).map((k) => [k, 1])),
  ...Object.fromEntries(Object.keys(step2Schema.shape).map((k) => [k, 2])),
  ...Object.fromEntries(Object.keys(step3Schema.shape).map((k) => [k, 3])),
  ...Object.fromEntries(Object.keys(step4Schema.shape).map((k) => [k, 4])),
  photo: 4,
  consent: 5,
};

/** Peta nama field → pesan galat pertama. Objek kosong berarti valid. */
export function fieldErrors(schema: z.ZodType, values: unknown): Record<string, string> {
  const result = schema.safeParse(values);
  if (result.success) return {};
  const errors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!(key in errors)) errors[key] = issue.message;
  }
  return errors;
}

/** Step terkecil yang punya galat (untuk lompat otomatis); 1 kalau tidak ada yang cocok. */
export function firstStepWithError(errors: Record<string, string>): number {
  const steps = Object.keys(errors).map((k) => STEP_OF[k] ?? 5);
  return steps.length ? Math.min(...steps) : 1;
}

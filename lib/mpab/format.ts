// Fungsi murni untuk formulir MPAB — dipakai browser (validasi per step) DAN server (gerbang
// sebenarnya), jadi tidak boleh meng-import apa pun yang khusus server.

export const MIN_AGE = 16;
export const MAX_AGE = 60;
export const MIN_ENTRY_YEAR = 2000;

/**
 * Nomor telepon → bentuk 62xxxxxxxxxx. Menerima "0812-3456-7890", "+62 812…", "812…", atau nomor
 * telepon rumah ("0341 123456"). Mengembalikan null kalau bukan nomor yang masuk akal.
 */
export function normalizePhone(input: string): string | null {
  const digits = input.trim().replace(/[\s().-]/g, "").replace(/^\+/, "");
  if (!/^\d+$/.test(digits)) return null;
  let n = digits;
  if (n.startsWith("0")) n = `62${n.slice(1)}`;
  else if (n.startsWith("8")) n = `62${n}`;
  if (!n.startsWith("62")) return null;
  if (n.length < 9 || n.length > 15) return null;
  return n;
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

export function todayIso(now: Date = new Date()): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function ageOn(birth: { y: number; m: number; d: number }, now: Date): number {
  let age = now.getFullYear() - birth.y;
  const beforeBirthday = now.getMonth() + 1 < birth.m || (now.getMonth() + 1 === birth.m && now.getDate() < birth.d);
  if (beforeBirthday) age -= 1;
  return age;
}

/** Tanggal lahir "YYYY-MM-DD" → kunci galat, atau null kalau valid. */
export function birthDateProblem(value: string, now: Date = new Date()): "Tanggal lahir tidak valid" | "Umur harus 16–60 tahun" | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return "Tanggal lahir tidak valid";
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const date = new Date(Date.UTC(y, m - 1, d));
  // Date menggulung "31 Februari" jadi Maret — dicek balik supaya tanggal fiktif ditolak.
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return "Tanggal lahir tidak valid";
  if (y < 1900 || value > todayIso(now)) return "Tanggal lahir tidak valid";
  const age = ageOn({ y, m, d }, now);
  if (age < MIN_AGE || age > MAX_AGE) return "Umur harus 16–60 tahun";
  return null;
}

export function entryYearProblem(value: string, now: Date = new Date()): boolean {
  if (!/^\d{4}$/.test(value)) return true;
  const year = Number(value);
  return year < MIN_ENTRY_YEAR || year > now.getFullYear();
}

/** ID media sosial: buang "@" di depan dan URL profil, sisakan username-nya. */
export function cleanSocialId(input: string): string {
  return input
    .trim()
    .replace(/^https?:\/\/(www\.)?(facebook|fb|instagram)\.com\//i, "")
    .replace(/^@+/, "")
    .replace(/\/+$/, "");
}

export const MARITAL_OPTIONS = ["Single", "Married", "Widower", "Divorced"] as const;
export const EDUCATION_LEVELS = ["S1", "S2", "D1", "D2", "D3", "Kejuruan"] as const;
export const GENDERS = ["MALE", "FEMALE"] as const;

export const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

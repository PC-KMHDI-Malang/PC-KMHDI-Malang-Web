// Pemeriksaan NIK (16 digit). Murni — aman di-import komponen client.
//
// Susunan NIK: PPKKCC DDMMYY SSSS
//   PP = kode provinsi, KK = kabupaten/kota, CC = kecamatan,
//   DD = tanggal lahir (perempuan: ditambah 40), MM = bulan, YY = dua digit tahun, SSSS = urutan.

// Kode provinsi yang dipakai di NIK (Kemendagri) beserta namanya, untuk ditampilkan langsung
// saat pendaftar mengetik.
export const PROVINCE_NAMES: Record<string, string> = {
  "11": "Aceh", "12": "Sumatera Utara", "13": "Sumatera Barat", "14": "Riau", "15": "Jambi", "16": "Sumatera Selatan",
  "17": "Bengkulu", "18": "Lampung", "19": "Kep. Bangka Belitung", "21": "Kep. Riau",
  "31": "DKI Jakarta", "32": "Jawa Barat", "33": "Jawa Tengah", "34": "DI Yogyakarta", "35": "Jawa Timur", "36": "Banten",
  "51": "Bali", "52": "Nusa Tenggara Barat", "53": "Nusa Tenggara Timur",
  "61": "Kalimantan Barat", "62": "Kalimantan Tengah", "63": "Kalimantan Selatan", "64": "Kalimantan Timur", "65": "Kalimantan Utara",
  "71": "Sulawesi Utara", "72": "Sulawesi Tengah", "73": "Sulawesi Selatan", "74": "Sulawesi Tenggara", "75": "Gorontalo", "76": "Sulawesi Barat",
  "81": "Maluku", "82": "Maluku Utara",
  "91": "Papua", "92": "Papua Barat", "93": "Papua Selatan", "94": "Papua Tengah", "95": "Papua Pegunungan", "96": "Papua Barat Daya",
};

export type ParsedNik = { ok: true; gender: "MALE" | "FEMALE"; day: number; month: number; year2: number } | { ok: false };

export function parseNik(nik: string): ParsedNik {
  if (!/^\d{16}$/.test(nik)) return { ok: false };
  if (!(nik.slice(0, 2) in PROVINCE_NAMES)) return { ok: false };

  const rawDay = Number(nik.slice(6, 8));
  const month = Number(nik.slice(8, 10));
  const year2 = Number(nik.slice(10, 12));
  const female = rawDay > 40;
  const day = female ? rawDay - 40 : rawDay;
  if (day < 1 || day > 31 || month < 1 || month > 12) return { ok: false };

  return { ok: true, gender: female ? "FEMALE" : "MALE", day, month, year2 };
}

/**
 * Apakah jenis kelamin & tanggal lahir yang diisi cocok dengan isi NIK? Hanya dipakai sebagai
 * penanda untuk admin (kolom nikMismatch) — ketidakcocokan TIDAK menolak pendaftaran, karena NIK
 * lama atau salah catat di KTP memang ada.
 */
export function nikMatches(nik: string, gender: string, birthDate: string): boolean {
  const parsed = parseNik(nik);
  if (!parsed.ok) return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDate);
  if (!match) return false;
  return parsed.gender === gender && parsed.day === Number(match[3]) && parsed.month === Number(match[2]) && parsed.year2 === Number(match[1]) % 100;
}

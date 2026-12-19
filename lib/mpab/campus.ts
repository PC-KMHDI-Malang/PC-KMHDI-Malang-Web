// Data pilihan untuk kolom Perguruan Tinggi / Fakultas / Jurusan di formulir MPAB.
// Murni data + fungsi pencarian (aman dipakai komponen client). Daftar ini hanya SARAN untuk
// mempercepat pengisian: kolomnya tetap menerima teks bebas, jadi kampus/fakultas/jurusan yang
// belum tercantum tetap bisa diisi, dan server memvalidasinya sebagai teks biasa.

// Kampus di Malang Raya ditaruh paling atas (peserta MPAB PC KMHDI Malang kebanyakan dari sini).
const MALANG = [
  "Universitas Brawijaya",
  "Universitas Negeri Malang",
  "UIN Maulana Malik Ibrahim Malang",
  "Politeknik Negeri Malang",
  "Universitas Muhammadiyah Malang",
  "Universitas Islam Malang",
  "Institut Teknologi Nasional Malang",
  "Universitas Merdeka Malang",
  "Universitas Kanjuruhan Malang",
  "Universitas Tribhuwana Tunggadewi",
  "Universitas Widyagama Malang",
  "Universitas Gajayana Malang",
  "Universitas Wisnuwardhana Malang",
  "Universitas Ma Chung",
  "Universitas Katolik Widya Karya Malang",
  "Institut Teknologi dan Bisnis Asia Malang",
  "STIE Malangkucecwara",
  "Politeknik Kesehatan Kemenkes Malang",
  "Universitas Islam Raden Rahmat Malang",
  "Institut Sains dan Teknologi Terpadu Surabaya",
];

const REST = [
  // PTN & PTKN — Jawa
  "Universitas Indonesia", "Institut Teknologi Bandung", "Universitas Gadjah Mada", "Institut Pertanian Bogor", "Universitas Airlangga",
  "Institut Teknologi Sepuluh Nopember", "Universitas Diponegoro", "Universitas Padjadjaran", "Universitas Sebelas Maret", "Universitas Negeri Yogyakarta",
  "Universitas Pendidikan Indonesia", "Universitas Negeri Jakarta", "Universitas Negeri Surabaya", "Universitas Negeri Semarang", "Universitas Jember",
  "Universitas Trunojoyo Madura", "Universitas Jenderal Soedirman", "Universitas Sultan Ageng Tirtayasa", "Universitas Siliwangi", "Universitas Singaperbangsa Karawang",
  "UPN Veteran Jawa Timur", "UPN Veteran Yogyakarta", "UPN Veteran Jakarta", "Universitas Terbuka", "Institut Seni Indonesia Yogyakarta",
  "Institut Seni Indonesia Surakarta", "Politeknik Elektronika Negeri Surabaya", "Politeknik Perkapalan Negeri Surabaya", "Politeknik Negeri Jakarta", "Politeknik Negeri Bandung",
  "Politeknik Negeri Semarang", "Politeknik Negeri Jember", "Politeknik Negeri Banyuwangi", "Politeknik Negeri Madiun",
  "UIN Syarif Hidayatullah Jakarta", "UIN Sunan Kalijaga Yogyakarta", "UIN Sunan Ampel Surabaya", "UIN Sunan Gunung Djati Bandung", "UIN Walisongo Semarang",
  "UIN Prof. K.H. Saifuddin Zuhri Purwokerto", "UIN Raden Mas Said Surakarta", "UIN Salatiga", "UIN Kiai Haji Achmad Siddiq Jember", "UIN Sayyid Ali Rahmatullah Tulungagung",
  // PTN & PTKN — luar Jawa
  "Universitas Udayana", "Universitas Pendidikan Ganesha", "Institut Seni Indonesia Denpasar", "Politeknik Negeri Bali", "Universitas Mataram", "UIN Mataram",
  "Universitas Nusa Cendana", "Universitas Hasanuddin", "Universitas Negeri Makassar", "UIN Alauddin Makassar", "Universitas Sam Ratulangi", "Universitas Negeri Manado",
  "Universitas Tadulako", "Universitas Halu Oleo", "Universitas Sumatera Utara", "Universitas Negeri Medan", "UIN Sumatera Utara", "Universitas Andalas",
  "Universitas Negeri Padang", "UIN Imam Bonjol Padang", "Universitas Riau", "UIN Sultan Syarif Kasim Riau", "Universitas Jambi", "Universitas Sriwijaya",
  "UIN Raden Fatah Palembang", "Universitas Bengkulu", "Universitas Lampung", "UIN Raden Intan Lampung", "Universitas Syiah Kuala", "UIN Ar-Raniry Banda Aceh",
  "Universitas Malikussaleh", "Universitas Mulawarman", "Institut Teknologi Kalimantan", "Universitas Lambung Mangkurat", "UIN Antasari Banjarmasin", "Universitas Palangka Raya",
  "Universitas Tanjungpura", "Universitas Pattimura", "Universitas Khairun", "Universitas Cenderawasih", "Universitas Papua", "Institut Teknologi Sumatera",
  // Perguruan tinggi Hindu
  "Universitas Hindu Negeri I Gusti Bagus Sugriwa Denpasar", "Universitas Hindu Negeri Mpu Kuturan Singaraja", "Institut Agama Hindu Negeri Tampaksiring", "IAHN Gde Pudja Mataram",
  "Universitas Hindu Indonesia", "Universitas Dwijendra", "Universitas Mahendradatta", "Universitas Mahasaraswati Denpasar", "Universitas Warmadewa", "Universitas Ngurah Rai",
  "Universitas Pendidikan Nasional", "Universitas Triatma Mulya", "Institut Teknologi dan Bisnis STIKOM Bali",
  // PTS — Jawa Timur
  "Universitas Muhammadiyah Surabaya", "Universitas Muhammadiyah Jember", "Universitas Muhammadiyah Sidoarjo", "Universitas Muhammadiyah Gresik", "Universitas Surabaya",
  "Universitas Kristen Petra", "Universitas Katolik Widya Mandala Surabaya", "Universitas Ciputra", "Universitas Dr. Soetomo", "Universitas 17 Agustus 1945 Surabaya",
  "Universitas Narotama", "Universitas Wijaya Kusuma Surabaya", "Universitas Hang Tuah", "Universitas Bhayangkara Surabaya", "Universitas Islam Lamongan",
  "Universitas Kadiri", "Universitas Nusantara PGRI Kediri", "Universitas Pesantren Tinggi Darul Ulum", "Universitas Hasyim Asy'ari", "Universitas Yudharta Pasuruan",
  "Universitas Islam Balitar", "Universitas Panca Marga", "Universitas Merdeka Pasuruan", "Universitas Islam Majapahit",
  // PTS — nasional
  "Universitas Bina Nusantara", "Universitas Trisakti", "Universitas Tarumanagara", "Universitas Pelita Harapan", "Universitas Telkom", "Universitas Islam Indonesia",
  "Universitas Muhammadiyah Yogyakarta", "Universitas Muhammadiyah Surakarta", "Universitas Muhammadiyah Jakarta", "Universitas Muhammadiyah Prof. Dr. Hamka", "Universitas Atma Jaya Yogyakarta",
  "Universitas Katolik Parahyangan", "Universitas Kristen Satya Wacana", "Universitas Sanata Dharma", "Universitas Gunadarma", "Universitas Mercu Buana",
  "Universitas Pancasila", "Universitas Islam Bandung", "Universitas Islam Sultan Agung", "Universitas Dian Nuswantoro", "Universitas Ahmad Dahlan",
  "Universitas Mercubuana Yogyakarta", "Universitas Kristen Duta Wacana", "Universitas Respati Yogyakarta", "Universitas Janabadra",
];

export const UNIVERSITIES: string[] = [...MALANG, ...REST];

// Fakultas → program studi yang lazim di bawahnya. Nama fakultas berbeda-beda antar kampus, jadi
// ini pendekatan umum; yang tidak cocok tetap bisa diketik langsung.
const FACULTY_MAP: Record<string, string[]> = {
  "Ekonomi dan Bisnis": ["Akuntansi", "Manajemen", "Ekonomi Pembangunan", "Ilmu Ekonomi", "Ekonomi Islam", "Bisnis Digital", "Kewirausahaan", "Ekonomi Syariah"],
  Hukum: ["Ilmu Hukum", "Hukum Pidana", "Hukum Perdata", "Hukum Tata Negara", "Hukum Bisnis"],
  Teknik: ["Teknik Sipil", "Teknik Mesin", "Teknik Elektro", "Teknik Industri", "Teknik Kimia", "Teknik Informatika", "Arsitektur", "Teknik Lingkungan", "Perencanaan Wilayah dan Kota", "Teknik Geologi", "Teknik Perkapalan", "Teknik Pertambangan", "Teknik Pengairan", "Teknik Material"],
  "Ilmu Komputer": ["Informatika", "Ilmu Komputer", "Sistem Informasi", "Teknik Komputer", "Teknologi Informasi", "Sains Data", "Teknik Informatika"],
  "Matematika dan Ilmu Pengetahuan Alam": ["Matematika", "Fisika", "Kimia", "Biologi", "Statistika", "Aktuaria", "Geofisika", "Instrumentasi"],
  "Sains dan Teknologi": ["Teknik Informatika", "Sistem Informasi", "Matematika", "Biologi", "Kimia", "Fisika", "Teknik Arsitektur", "Agroteknologi"],
  Kedokteran: ["Pendidikan Dokter", "Ilmu Gizi", "Kebidanan", "Keperawatan", "Farmasi"],
  "Kedokteran Gigi": ["Pendidikan Dokter Gigi", "Kesehatan Gigi"],
  "Kedokteran Hewan": ["Pendidikan Dokter Hewan"],
  Farmasi: ["Farmasi", "Farmasi Klinis"],
  "Ilmu Kesehatan": ["Keperawatan", "Kebidanan", "Gizi", "Fisioterapi", "Analis Kesehatan", "Kesehatan Masyarakat", "Radiologi", "Rekam Medis"],
  "Kesehatan Masyarakat": ["Kesehatan Masyarakat", "Gizi", "Kesehatan Lingkungan", "Keselamatan dan Kesehatan Kerja", "Epidemiologi"],
  Pertanian: ["Agroteknologi", "Agroekoteknologi", "Agribisnis", "Ilmu Tanah", "Proteksi Tanaman", "Teknologi Hasil Pertanian", "Ilmu dan Teknologi Pangan"],
  Peternakan: ["Peternakan", "Teknologi Hasil Ternak", "Nutrisi dan Makanan Ternak"],
  "Perikanan dan Ilmu Kelautan": ["Budidaya Perairan", "Manajemen Sumberdaya Perairan", "Ilmu Kelautan", "Teknologi Hasil Perikanan"],
  Kehutanan: ["Kehutanan", "Konservasi Sumberdaya Hutan", "Teknologi Hasil Hutan"],
  "Teknologi Pertanian": ["Teknik Pertanian", "Teknologi Industri Pertanian", "Teknologi Pangan", "Keteknikan Pertanian"],
  "Ilmu Sosial dan Ilmu Politik": ["Ilmu Politik", "Sosiologi", "Ilmu Administrasi Publik", "Ilmu Administrasi Bisnis", "Ilmu Komunikasi", "Hubungan Internasional", "Ilmu Pemerintahan", "Kesejahteraan Sosial", "Antropologi Sosial"],
  "Ilmu Administrasi": ["Administrasi Publik", "Administrasi Bisnis", "Perpajakan", "Perencanaan Kota"],
  "Ilmu Budaya": ["Sastra Inggris", "Sastra Indonesia", "Sastra Jepang", "Sastra Arab", "Sastra Jawa", "Ilmu Sejarah", "Antropologi", "Arkeologi", "Ilmu Perpustakaan"],
  "Keguruan dan Ilmu Pendidikan": ["Pendidikan Guru Sekolah Dasar", "Pendidikan Guru PAUD", "Pendidikan Bahasa Inggris", "Pendidikan Matematika", "Pendidikan Bahasa dan Sastra Indonesia", "Pendidikan Biologi", "Pendidikan Fisika", "Pendidikan Kimia", "Pendidikan Sejarah", "Pendidikan Geografi", "Pendidikan Ekonomi", "Pendidikan Pancasila dan Kewarganegaraan", "Bimbingan dan Konseling", "Pendidikan Jasmani"],
  "Ilmu Pendidikan": ["Pendidikan Guru Sekolah Dasar", "Pendidikan Guru PAUD", "Pendidikan Luar Sekolah", "Teknologi Pendidikan", "Bimbingan dan Konseling", "Pendidikan Khusus"],
  Psikologi: ["Psikologi"],
  "Ilmu Keolahragaan": ["Ilmu Keolahragaan", "Pendidikan Kepelatihan Olahraga", "Pendidikan Jasmani, Kesehatan, dan Rekreasi"],
  "Seni dan Desain": ["Desain Komunikasi Visual", "Desain Interior", "Desain Produk", "Seni Rupa", "Seni Musik", "Film dan Televisi"],
  Filsafat: ["Filsafat"],
  Vokasi: ["Akuntansi", "Administrasi Bisnis", "Teknologi Informasi", "Perbankan dan Keuangan", "Manajemen Perhotelan", "Teknik Mesin", "Teknik Elektronika"],
  "Tarbiyah dan Keguruan": ["Pendidikan Agama Islam", "Pendidikan Guru Madrasah Ibtidaiyah", "Manajemen Pendidikan Islam", "Pendidikan Bahasa Arab", "Pendidikan Islam Anak Usia Dini"],
  Syariah: ["Hukum Keluarga Islam", "Hukum Ekonomi Syariah", "Hukum Tata Negara", "Perbandingan Mazhab"],
  "Ushuluddin dan Filsafat": ["Ilmu Al-Qur'an dan Tafsir", "Studi Agama-Agama", "Aqidah dan Filsafat Islam", "Ilmu Hadis"],
  "Dakwah dan Komunikasi": ["Komunikasi dan Penyiaran Islam", "Bimbingan dan Konseling Islam", "Manajemen Dakwah"],
  "Dharma Acarya": ["Pendidikan Agama Hindu", "Filsafat Agama Hindu", "Ilmu Komunikasi Hindu", "Pariwisata Budaya Hindu"],
  "Brahma Widya": ["Teologi Hindu", "Filsafat Hindu", "Pendidikan Agama Hindu", "Yoga dan Kesehatan"],
};

const FACULTY_PREFIX = /^\s*(fakultas|fak\.?)\s+/i;
const norm = (s: string) => s.toLowerCase().replace(FACULTY_PREFIX, "").replace(/[^a-z0-9]+/g, " ").trim();

export const FACULTIES: string[] = Object.keys(FACULTY_MAP).map((name) => `Fakultas ${name}`);

const ALL_MAJORS: string[] = Array.from(new Set(Object.values(FACULTY_MAP).flat())).sort((a, b) => a.localeCompare(b, "id"));

/** Jurusan yang lazim di fakultas tersebut; bila fakultas belum dikenal, semua jurusan. */
export function majorsFor(faculty: string): string[] {
  const key = Object.keys(FACULTY_MAP).find((name) => norm(name) === norm(faculty));
  return key ? FACULTY_MAP[key] : ALL_MAJORS;
}

/**
 * Mencari saran: semua kata kunci harus ada di nama (tanpa peduli huruf besar/kecil & tanda baca).
 * Urutan: diawali kata kunci → awal kata cocok → sisanya; urutan asli dipertahankan di tiap
 * kelompok (jadi kampus Malang tetap di atas).
 */
export function searchOptions(query: string, options: string[], limit = 60): { items: string[]; total: number } {
  const q = norm(query);
  if (!q) return { items: options.slice(0, limit), total: options.length };
  const tokens = q.split(" ");
  const ranked: { name: string; rank: number; i: number }[] = [];
  options.forEach((name, i) => {
    const n = norm(name);
    if (!tokens.every((t) => n.includes(t))) return;
    const rank = n.startsWith(q) ? 0 : n.split(" ").some((w) => w.startsWith(tokens[0])) ? 1 : 2;
    ranked.push({ name, rank, i });
  });
  ranked.sort((a, b) => a.rank - b.rank || a.i - b.i);
  return { items: ranked.slice(0, limit).map((r) => r.name), total: ranked.length };
}

# Pemendek Tautan (kmhdimalang.org/kode) — Rancangan

## Tujuan
Tautan panjang (formulir, dokumen) bisa dibagikan sebagai tautan pendek di WhatsApp/Instagram.
Siapa saja boleh membuat tautan tanpa login (keputusan pemilik).

## Bukan tujuan
- Tidak ada akun/login untuk pembuat; pembuat tidak bisa mengubah/menghapus tautannya sendiri.
- Tidak ada analitik rinci (hanya jumlah klik).

## Anti-tujuan
Domain organisasi tidak boleh jadi sarana phishing/spam yang mudah.

## Pendekatan (dipilih pemilik, final)
Alamat pendek langsung di root: `kmhdimalang.org/kode`. (Sempat dipertimbangkan `s.kmhdimalang.org/kode`
dan `/s/kode`; pemilik akhirnya memilih root.)

## Perilaku
- `/shortner` (publik): form URL tujuan + kode kustom (opsional; kosong = acak 5 karakter), pratinjau
  `kmhdimalang.org/kode`, tombol salin.
- `/[slug]` (root, halaman artikel): cari artikel dulu; bila tidak ada, cari tautan pendek aktif →
  redirect ke `/api/go/[kode]` (route tanpa cache: menaikkan klik lalu 307 ke tujuan). Tidak ada → 404 seperti biasa.
- `/admin/link` (ADMIN): daftar, klik, nonaktifkan/aktifkan, hapus.

## Aturan & pengaman
- Kode: `[a-z0-9-]`, 2–40 karakter, tidak diawali/diakhiri `-`, unik (tidak peka huruf besar/kecil).
- Ditolak: kode yang sama dengan slug artikel; nama rute sistem (admin, api, login, berita, e-book, galeri,
  mitra, profil, profile, program, informasi-akun, buku, shortner, agenda, kas, dashboard, daftar, s, dll.).
- Pembuatan/pengeditan slug artikel melewati kode tautan pendek yang sudah ada (ditambah -2, -3, ...).
- Tujuan: hanya `http(s)`, maksimal 2000 karakter, tidak boleh mengarah ke domain sendiri
  (kmhdimalang.org dan subdomainnya).
- Turnstile + batas per IP pada pembuatan (tabel `MpabAttempt` dipakai ulang dengan `kind = 'link'`).
- Halaman artikel di-cache 1 jam: setelah tautan dibuat/dinonaktifkan/dihapus, `revalidatePath("/kode")`.
- Redirect 307 (tujuan bisa diubah).
- Risiko diketahui: `kmhdimalang.org/apapun` terlihat resmi, jadi rawan disalahgunakan; admin perlu memeriksa daftar.

## Data (migrasi 041)
Tabel `ShortLink`: id, code (unik, huruf kecil), url, clicks, active, ipHash, createdAt. RLS aktif;
akses lewat service role.

## Diserahkan ke pembangun
Detail UI, teks pesan galat, dan nilai batas persisnya (default: 10 tautan/jam/IP).

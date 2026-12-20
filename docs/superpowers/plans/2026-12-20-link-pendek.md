# Pemendek Tautan Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Siapa saja bisa membuat tautan pendek di `kmhdimalang.org/shortner`; hasilnya `kmhdimalang.org/kode` (di root) yang mengalihkan ke tujuan dan menghitung klik; ADMIN mengelola di `/admin/link`.

**Architecture:** Fungsi murni (validasi kode/URL, pembuat kode acak) di `lib/shortlink.ts` diuji dengan `node:test`. Akses data tipis di `lib/shortlinkStore.ts` (Supabase service role). Pembuatan lewat Server Action publik yang mengulang pola formulir MPAB (Turnstile + batas laju lewat `MpabAttempt`). Di root, halaman artikel `app/(public)/[slug]/page.tsx` yang tidak menemukan artikel mencari tautan pendek lalu redirect ke route handler `/api/go/[code]` yang tidak di-cache (menghitung klik).

**Tech Stack:** Next.js 16 App Router, Supabase (`supabaseAdmin`), Tailwind, `node:test`, komponen `components/mpab/Turnstile.tsx`.

**Spec:** `docs/superpowers/specs/2026-12-20-link-pendek-design.md`

## Global Constraints

- Alamat pendek: `kmhdimalang.org/kode` (pakai `absoluteUrl(`/${code}`)` dari `lib/site.ts`, bukan host tertulis).
- Kode tidak boleh sama dengan slug artikel (tabel `News`) atau nama rute sistem (`RESERVED_CODES`); slug artikel baru tidak boleh sama dengan kode tautan.
- Kode: `^[a-z0-9]([a-z0-9-]*[a-z0-9])?$`, panjang 2–40, selalu disimpan huruf kecil. Acak = 5 karakter dari `abcdefghjkmnpqrstuvwxyz23456789`.
- URL tujuan: hanya `http:`/`https:`, ≤ 2000 karakter, host bukan `kmhdimalang.org` / `*.kmhdimalang.org` / host dari `siteConfig.url`.
- Redirect 307. Batas pembuatan default 10 tautan/jam/IP, env `LINK_MAX_PER_IP` mengubahnya.
- Tabel bernama PascalCase (`"ShortLink"`), kolom camelCase, RLS aktif, migrasi bernomor `041_...sql`.
- Teks UI dalam Bahasa Indonesia.

## Review Focus

- URL tanpa skema ("google.com") → ditolak dengan pesan jelas (bukan diam-diam ditambah `https://`).
- URL `javascript:`/`data:`/`ftp:` → ditolak.
- Kode `admin`, `berita`, `shortner` (rute sistem) → ditolak; kode yang sama dengan slug artikel yang ada → ditolak; artikel baru berjudul sama dengan kode tautan → slug-nya jadi `kode-2`.
- Kode `Admin` / `MPAB` huruf besar → dinormalkan ke huruf kecil; `mpab` dan `MPAB` dianggap sama (bentrok → "sudah dipakai").
- Dua orang membuat kode sama bersamaan → constraint unik database menang, pesan "sudah dipakai" (bukan 500).
- Tautan baru langsung bisa dibuka walau alamat itu pernah 404 ter-cache (revalidate); kode tidak ada/nonaktif → 404 biasa, tidak error.

---

### Task 1: Fungsi murni validasi & kode acak

**Files:**
- Create: `lib/shortlink.ts`
- Create: `tests/shortlink.test.ts`
- Modify: `package.json` (tambah `tests/shortlink.test.ts` ke skrip `test`)

**Interfaces:**
- Produces:
  - `normalizeCode(raw: string): string` — trim + huruf kecil.
  - `codeProblem(code: string): string | null` — pesan galat Indonesia, `null` bila valid (aturan Kode di Global Constraints).
  - `targetProblem(raw: string, ownHosts: string[]): string | null` — `null` bila valid; `ownHosts` = host yang dilarang (huruf kecil), cocok persis atau sebagai akhiran `.host`.
  - `randomCode(rng?: () => number): string` — 5 karakter dari alfabet di atas; `rng` default `Math.random`.
  - `RESERVED_CODES: ReadonlySet<string>` (admin, api, login, berita, e-book, galeri, mitra, profil, profile, program, informasi-akun, buku, shortner, agenda, kas, dashboard, daftar, s, sitemap, robots, opengraph-image, favicon) — `codeProblem` mengembalikan string untuk semuanya.
  - `MAX_URL_LENGTH = 2000`.

- [ ] **Step 1: Tulis tes gagal** di `tests/shortlink.test.ts` (gaya `node:test`, impor `@/lib/shortlink`):
  - `normalizeCode("  MPAB ") === "mpab"`.
  - `codeProblem`: `"admin"`, `"shortner"`, `"berita"` → string; `"mpab"`, `"proposal-2026"`, `"a1"` → `null`; `"a"`, `"-ab"`, `"ab-"`, `"a b"`, `"a_b"`, `"x".repeat(41)`, `""` → string.
  - `targetProblem("https://docs.google.com/forms/x", ["kmhdimalang.org"])` → `null`; `"http://a.co"` → `null`.
  - `targetProblem` mengembalikan string untuk: `"google.com"`, `"javascript:alert(1)"`, `"ftp://a.co/x"`, `"data:text/html,x"`, `"https://kmhdimalang.org/a"`, `"https://www.kmhdimalang.org/a"`, `"https://x.kmhdimalang.org/a"`, `"https://a.co/" + "x".repeat(2000)`; dan `"https://notkmhdimalang.org/a"` → `null` (akhiran harus berbatas titik).
  - `randomCode(() => 0)` panjang 5 dan semua karakternya ada di alfabet; `randomCode()` dipanggil 200× tidak pernah mengandung `0`, `o`, `1`, `l`, `i`.
- [ ] **Step 2: Jalankan tes, harus gagal** — `npm test` → gagal karena `lib/shortlink.ts` belum ada.
- [ ] **Step 3: Implementasikan** semua fungsi di atas di `lib/shortlink.ts` (pakai `new URL()` untuk URL; tolak bila `URL` melempar galat).
- [ ] **Step 4: Jalankan tes** — `npm test` → semua lulus.
- [ ] **Step 5: Commit** — `git add lib/shortlink.ts tests/shortlink.test.ts package.json && git commit -m "feat(link): validasi kode dan URL tautan pendek"`

---

### Task 2: Migrasi tabel & lapisan data

**Files:**
- Create: `supabase/migrations/041_create_short_link.sql`
- Create: `lib/shortlinkStore.ts`

**Interfaces:**
- Consumes: `supabaseAdmin` (`lib/supabase`), `normalizeCode`, `randomCode` (Task 1).
- Produces (`lib/shortlinkStore.ts`):
  - `type ShortLinkRow = { id: string; code: string; url: string; clicks: number; active: boolean; createdAt: string }`
  - `createShortLink(input: { code: string | null; url: string; ipHash: string | null }): Promise<{ ok: true; code: string } | { ok: false; error: "taken" | "server" }>` — `code` null → acak, ulang maks 5× bila bentrok; kode eksplisit yang sama dengan slug di tabel `News` atau melanggar unik (`23505`) → `"taken"`.
  - `findActiveShortLinkCode(code: string): Promise<boolean>` — ringan (tanpa menaikkan klik), dipakai halaman artikel.
  - `shortLinkCodeExists(code: string): Promise<boolean>` — aktif atau tidak, dipakai pembuatan slug artikel.
  - `resolveAndCount(code: string): Promise<string | null>` — URL tujuan bila `active`, lalu menaikkan `clicks`; `null` bila tidak ada/nonaktif.
  - `listShortLinks(limit: number, offset: number): Promise<{ rows: ShortLinkRow[]; total: number }>` (terbaru dulu).
  - `setShortLinkActive(id: string, active: boolean): Promise<void>`, `deleteShortLink(id: string): Promise<void>`.

- [ ] **Step 1: Tulis migrasi**: `"ShortLink"` dengan `id UUID PK DEFAULT gen_random_uuid()`, `code TEXT NOT NULL`, `url TEXT NOT NULL`, `clicks INTEGER NOT NULL DEFAULT 0`, `active BOOLEAN NOT NULL DEFAULT TRUE`, `ipHash TEXT`, `createdAt TIMESTAMPTZ NOT NULL DEFAULT NOW()`; indeks unik `CREATE UNIQUE INDEX "ShortLink_code_key" ON "ShortLink" (lower("code"))`; `ALTER TABLE ... ENABLE ROW LEVEL SECURITY` (gaya sama dengan `040_create_mpab_tables.sql`).
- [ ] **Step 2: Implementasikan `lib/shortlinkStore.ts`** dengan antarmuka di atas. Kenaikan klik: `update({ clicks: row.clicks + 1 })` cukup (ketepatan penuh bukan syarat); simpan `code` hasil `normalizeCode`.
- [ ] **Step 3: Verifikasi tipe** — `npx tsc --noEmit -p .` → tanpa galat.
- [ ] **Step 4: Minta pemilik menjalankan migrasi 041** di Supabase (SQL editor), lalu cek: skrip sekali pakai `select('*').limit(1)` pada `ShortLink` → tanpa galat.
- [ ] **Step 5: Commit** — `git add supabase/migrations/041_create_short_link.sql lib/shortlinkStore.ts && git commit -m "feat(link): tabel ShortLink dan lapisan data"`

---

### Task 3: Redirect di root (`/[kode]` → `/api/go/[kode]`)

**Files:**
- Create: `app/api/go/[code]/route.ts`
- Modify: `app/(public)/[slug]/page.tsx` (cabang artikel-tidak-ditemukan, sekitar baris 86)
- Modify: `lib/slug.ts` (`generateUniqueNewsSlug` melewati kode tautan pendek)

**Interfaces:**
- Consumes: `resolveAndCount`, `findActiveShortLinkCode`, `shortLinkCodeExists` (Task 2).
- Produces: `GET /api/go/[code]` → 307 ke tujuan (`Cache-Control: no-store`, `dynamic = "force-dynamic"`), atau 307 ke `/shortner` bila tidak ada/nonaktif.

- [ ] **Step 1: Implementasikan route `/api/go/[code]`** (`/api` sudah dikecualikan matcher middleware).
- [ ] **Step 2: Di `[slug]/page.tsx`**, sebelum `notFound()` saat `news` kosong: `if (await findActiveShortLinkCode(slug)) redirect(`/api/go/${slug}`)` (`redirect` dari `next/navigation`).
- [ ] **Step 3: Di `generateUniqueNewsSlug`**, kandidat yang `shortLinkCodeExists` diperlakukan seperti bentrok (lanjut ke `-2`, `-3`).
- [ ] **Step 4: Verifikasi** — `npx tsc --noEmit -p .`; `npm run dev`; sisipkan baris `ShortLink` (`code='tes'`, `url='https://example.com'`); `curl -sI localhost:3000/tes` → `307` ke `/api/go/tes`; `curl -sI localhost:3000/api/go/tes` → `307` ke `https://example.com/`, `clicks` = 1; `/tidakada` → 404; artikel yang ada tetap terbuka. Hapus baris uji.
- [ ] **Step 5: Commit** — `git add "app/api/go" "app/(public)/[slug]/page.tsx" lib/slug.ts && git commit -m "feat(link): tautan pendek di root dengan hitungan klik"`

---

### Task 4: Halaman publik `/shortner` + Server Action

**Files:**
- Create: `app/(public)/shortner/page.tsx`
- Create: `app/(public)/shortner/actions.ts`
- Create: `components/shortner/ShortnerForm.tsx` (client)
- Modify: `lib/mpab/limits.ts` (tambah `checkLinkAttempt`)
- Modify: `tests/shortlink.test.ts` tidak perlu; logika murni sudah teruji di Task 1.

**Interfaces:**
- Consumes: `codeProblem`, `targetProblem`, `normalizeCode`, `SHORT_PATH` (Task 1); `createShortLink` (Task 2); `turnstileOk`, `clientIp` (`lib/mpab/limits.ts`); `hashIp` (`lib/mpab/crypto`); `absoluteUrl`, `siteConfig` (`lib/site`); komponen `Turnstile`.
- Produces:
  - `checkLinkAttempt(ip: string | null): Promise<boolean>` di `lib/mpab/limits.ts` — menghitung baris `MpabAttempt` `kind = 'link'` per `ipHash` 1 jam terakhir terhadap `LINK_MAX_PER_IP` (default 10); bila boleh, mencatat satu baris `kind='link'`; galat DB → `true` (sama seperti pembatas lain).
  - `createLinkAction(fd: FormData): Promise<{ ok: true; shortUrl: string } | { ok: false; error: string; field?: "url" | "code" }>` — urutan: honeypot (`website` terisi → balas sukses palsu `{ok:true, shortUrl: absoluteUrl("/ok")}`) → validasi → `checkLinkAttempt` → `turnstileOk(fd "cf-turnstile-response")` → `createShortLink` → `revalidatePath(`/${code}`)` lalu `shortUrl = absoluteUrl(`/${code}`)`. `ownHosts` = host dari `siteConfig.url` tanpa `www.` ditambah dirinya.

- [ ] **Step 1: Tambah `checkLinkAttempt`** (pola sama dengan `allowCheck`).
- [ ] **Step 2: Implementasikan `createLinkAction`** (`"use server"`), pesan galat: skema salah → "Tautan harus diawali http:// atau https://"; kode bentrok atau kode rute sistem (`codeProblem`) → `{field:"code", error:...}` ("Kode ini sudah dipakai" / pesan dari `codeProblem`); terlalu sering → "Terlalu banyak percobaan. Coba lagi nanti."; Turnstile gagal → "Verifikasi keamanan gagal. Muat ulang halaman lalu coba lagi."
- [ ] **Step 3: Implementasikan `ShortnerForm`** (client): kolom URL, kolom kode (awalan statis `kmhdimalang.org/`), kolom honeypot `website` tersembunyi seperti di `MpabStepper`, `<Turnstile>` bila `NEXT_PUBLIC_TURNSTILE_SITE_KEY` ada (ikuti cara `MpabStepper` membaca site key), hasil sukses menampilkan `shortUrl` + tombol Salin (`navigator.clipboard.writeText`) dan tombol "Buat lagi".
- [ ] **Step 4: Buat `page.tsx`** (server) dengan metadata (`title: "Pemendek Tautan"`, deskripsi, `alternates.canonical: "/shortner"`) dan mengisi `siteKey`; desain disesuaikan dengan halaman publik situs: baca `app/(public)/mitra/page.tsx` dan `app/(public)/profil/page.tsx` serta komponen form `components/mpab/MpabStepper.tsx`, lalu pakai ulang pola header/judul halaman, lebar kontainer, palet merah (red-600→rose), `rounded-3xl` kartu, gaya input (`rounded-xl border ... focus:ring-red-500/20`), tombol gradien merah, dan varian mode gelap (`dark:`) yang sama; tampilan ponsel diutamakan.
- [ ] **Step 5: Verifikasi** — `npx tsc --noEmit -p .` bersih; di `npm run dev` buat tautan (`https://example.com`, kode `contoh-uji`) → muncul `…/contoh-uji`; buka → ke example.com; buat lagi kode yang sama → "Kode ini sudah dipakai"; URL `google.com` → pesan skema. Hapus baris uji.
- [ ] **Step 6: Commit** — `git add "app/(public)/shortner" components/shortner lib/mpab/limits.ts && git commit -m "feat(link): halaman publik pemendek tautan"`

---

### Task 5: Pengelolaan di `/admin/link`

**Files:**
- Create: `app/admin/link/page.tsx`
- Create: `app/admin/link/actions.ts`
- Create: `components/admin/link/LinkTable.tsx` (client)
- Modify: `components/admin/SidebarNav.tsx` (item "Tautan Pendek" di blok `role === "ADMIN"`, ikon `Link2` dari `lucide-react`, `href: "/admin/link"`)

**Interfaces:**
- Consumes: `listShortLinks`, `setShortLinkActive`, `deleteShortLink`, `ShortLinkRow` (Task 2); `requireAdmin` (`lib/guard`); `auth`.
- Produces: `setLinkActiveAction(id: string, active: boolean)` dan `deleteLinkAction(id: string)`, keduanya mengembalikan `{ ok: true } | { ok: false; error: string }`, memanggil `requireAdmin()` di awal, membaca `code` barisnya, lalu `revalidatePath("/admin/link")` dan `revalidatePath(`/${code}`)`; `id` divalidasi bentuk UUID.

- [ ] **Step 1: `actions.ts`** mengikuti pola `app/admin/mpab/actions.ts` (try/catch + `errorMessage`).
- [ ] **Step 2: `page.tsx`** (`dynamic = "force-dynamic"`, tolak non-ADMIN seperti `app/admin/mpab/page.tsx`): tabel kode (tautan ke `/kode`), tujuan (dipotong), klik, tanggal, status; halaman 50 baris lewat `?page=`.
- [ ] **Step 3: `LinkTable`**: tombol Salin, Aktif/Nonaktifkan, Hapus (dengan `confirm()`), memanggil action lalu `router.refresh()`.
- [ ] **Step 4: Tambah item sidebar.**
- [ ] **Step 5: Verifikasi** — `npx tsc --noEmit -p .` bersih; login sebagai ADMIN di dev: daftar tampil, nonaktifkan lalu buka `/kode` → 404; aktifkan lagi → ke tujuan; hapus → hilang.
- [ ] **Step 6: Jalankan `npm test` dan `npm run lint`** → lulus.
- [ ] **Step 7: Commit** — `git add app/admin/link components/admin/link components/admin/SidebarNav.tsx && git commit -m "feat(link): pengelolaan tautan pendek di admin"`

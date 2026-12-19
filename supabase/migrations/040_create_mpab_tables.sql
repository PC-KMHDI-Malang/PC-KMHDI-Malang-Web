-- Migration 040: Pendaftaran MPAB 2026 (aku.kmhdimalang.org).
--
-- Semua tabel hanya boleh disentuh service role di server (RLS aktif TANPA policy), karena berisi
-- data pribadi pendaftar (NIK, alamat, kontak). NIK tidak disimpan polos: "nikEnc" berisi hasil
-- enkripsi AES-256-GCM, "nikHash" (HMAC) dipakai untuk mendeteksi duplikat tanpa membuka NIK.

CREATE TABLE IF NOT EXISTS "MpabRegistrant" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "number" INTEGER GENERATED ALWAYS AS IDENTITY,

  -- Identitas
  "nikEnc" TEXT NOT NULL,
  "nikHash" TEXT NOT NULL,
  "nikLast4" TEXT NOT NULL,
  -- true kalau jenis kelamin / tanggal lahir yang diisi tidak cocok dengan isi NIK. Hanya penanda
  -- untuk admin, tidak menolak pendaftaran.
  "nikMismatch" BOOLEAN NOT NULL DEFAULT FALSE,
  "fullName" TEXT NOT NULL,
  "nickname" TEXT NOT NULL,
  "gender" TEXT NOT NULL,
  "birthPlace" TEXT NOT NULL,
  "birthDate" DATE NOT NULL,
  "maritalStatus" TEXT NOT NULL,

  -- Kontak & alamat
  "domicileAddress" TEXT NOT NULL,
  "ktpAddress" TEXT NOT NULL,
  "phone" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "landline" TEXT NOT NULL,

  -- Pendidikan
  "university" TEXT NOT NULL,
  "faculty" TEXT NOT NULL,
  "major" TEXT NOT NULL,
  "educationLevel" TEXT NOT NULL,
  "entryYear" INTEGER NOT NULL,

  -- Profil & kontak darurat
  "hobby" TEXT NOT NULL,
  "orgExperience" TEXT NOT NULL,
  "motivation" TEXT NOT NULL,
  "facebookId" TEXT NOT NULL,
  "instagramId" TEXT NOT NULL,
  "emergencyName" TEXT NOT NULL,
  "emergencyPhone" TEXT NOT NULL,
  -- Bentuk "r2-private://mpab-photos/<uuid>.jpg" (atau URL Supabase kalau R2 belum dikonfigurasi).
  "photoUrl" TEXT,

  -- Jejak pendaftaran
  "ipHash" TEXT,
  "consentAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "emailStatus" TEXT NOT NULL DEFAULT 'PENDING',
  "emailSentAt" TIMESTAMPTZ,
  "emailError" TEXT,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT "MpabRegistrant_gender_check" CHECK ("gender" IN ('MALE', 'FEMALE')),
  CONSTRAINT "MpabRegistrant_marital_check" CHECK ("maritalStatus" IN ('Single', 'Married', 'Widower', 'Divorced')),
  CONSTRAINT "MpabRegistrant_level_check" CHECK ("educationLevel" IN ('S1', 'S2', 'D1', 'D2', 'D3', 'Kejuruan')),
  CONSTRAINT "MpabRegistrant_emailStatus_check" CHECK ("emailStatus" IN ('PENDING', 'SENT', 'FAILED'))
);

-- Unik = pengaman terakhir kalau dua pendaftaran identik masuk bersamaan (race condition).
CREATE UNIQUE INDEX IF NOT EXISTS "MpabRegistrant_number_key" ON "MpabRegistrant" ("number");
CREATE UNIQUE INDEX IF NOT EXISTS "MpabRegistrant_nikHash_key" ON "MpabRegistrant" ("nikHash");
CREATE UNIQUE INDEX IF NOT EXISTS "MpabRegistrant_email_key" ON "MpabRegistrant" (LOWER("email"));
CREATE INDEX IF NOT EXISTS "MpabRegistrant_createdAt_idx" ON "MpabRegistrant" ("createdAt" DESC);
CREATE INDEX IF NOT EXISTS "MpabRegistrant_emailStatus_idx" ON "MpabRegistrant" ("emailStatus");

-- Catatan percobaan untuk pembatas laju. Di database (bukan memori) karena aplikasi serverless.
-- kind: 'submit' = percobaan mengirim formulir, 'check' = pengecekan dini email/NIK sudah terdaftar.
CREATE TABLE IF NOT EXISTS "MpabAttempt" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "ipHash" TEXT NOT NULL,
  "kind" TEXT NOT NULL DEFAULT 'submit',
  "ok" BOOLEAN NOT NULL DEFAULT FALSE,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS "MpabAttempt_ip_idx" ON "MpabAttempt" ("ipHash", "createdAt" DESC);
CREATE INDEX IF NOT EXISTS "MpabAttempt_createdAt_idx" ON "MpabAttempt" ("createdAt");

-- Pengaturan kecil (buka/tutup pendaftaran + pesan saat ditutup).
CREATE TABLE IF NOT EXISTS "MpabSetting" (
  "key" TEXT PRIMARY KEY,
  "value" TEXT NOT NULL
);
INSERT INTO "MpabSetting" ("key", "value") VALUES
  ('registration_open', 'true'),
  ('closed_message', 'Pendaftaran MPAB 2026 belum dibuka atau sudah ditutup. Pantau terus informasi dari PC KMHDI Malang.')
ON CONFLICT ("key") DO NOTHING;

-- Riwayat tindakan admin yang menyentuh data sensitif (mis. membuka NIK).
CREATE TABLE IF NOT EXISTS "MpabAudit" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "action" TEXT NOT NULL,
  "registrantId" UUID,
  "actorEmail" TEXT,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS "MpabAudit_createdAt_idx" ON "MpabAudit" ("createdAt" DESC);

-- Tanpa policy: hanya service role di server yang boleh membaca/menulis.
ALTER TABLE "MpabRegistrant" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "MpabAttempt" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "MpabSetting" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "MpabAudit" ENABLE ROW LEVEL SECURITY;

-- Bucket foto pendaftar, PRIVAT. Dipakai hanya bila R2 belum dikonfigurasi (kalau R2 aktif, foto
-- masuk bucket R2 privat dan baris ini tidak berpengaruh). Jangan pernah dijadikan public:
-- isinya foto wajah orang yang diunggah tanpa login.
INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES ('mpab-photos', 'mpab-photos', FALSE, 2097152)
ON CONFLICT (id) DO UPDATE SET public = FALSE;

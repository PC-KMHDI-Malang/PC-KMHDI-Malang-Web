-- Tautan pendek: kmhdimalang.org/<code> → url. Dibuat publik (tanpa login) lewat /shortner,
-- dikelola ADMIN di /admin/link. Akses hanya lewat service role (RLS aktif tanpa policy).
CREATE TABLE IF NOT EXISTS "ShortLink" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "code" TEXT NOT NULL,
  "url" TEXT NOT NULL,
  "clicks" INTEGER NOT NULL DEFAULT 0,
  "active" BOOLEAN NOT NULL DEFAULT TRUE,
  "ipHash" TEXT,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Kode tidak peka huruf besar/kecil.
CREATE UNIQUE INDEX IF NOT EXISTS "ShortLink_code_key" ON "ShortLink" (lower("code"));
CREATE INDEX IF NOT EXISTS "ShortLink_createdAt_idx" ON "ShortLink" ("createdAt" DESC);

ALTER TABLE "ShortLink" ENABLE ROW LEVEL SECURITY;

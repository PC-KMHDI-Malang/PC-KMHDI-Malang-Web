import { createCipheriv, createDecipheriv, createHmac, hkdfSync, randomBytes } from "crypto";

// Perlindungan NIK pendaftar MPAB.
//   - Enkripsi (AES-256-GCM)  → NIK utuh hanya bisa dibuka admin lewat tombol "Buka NIK" (tercatat).
//   - Hash (HMAC-SHA256)      → mendeteksi NIK ganda tanpa perlu membuka NIK siapa pun.
// Dua kunci diturunkan dari satu NIK_ENC_KEY lewat HKDF, jadi kunci enkripsi dan kunci hash
// tidak pernah sama. Kalau NIK_ENC_KEY hilang, semua NIK yang sudah tersimpan tidak bisa dibuka
// lagi — simpan cadangannya terpisah dari database.

const VERSION = 1;

function masterKey(): Buffer {
  const raw = process.env.NIK_ENC_KEY;
  if (!raw) throw new Error("NIK_ENC_KEY belum diisi");
  const key = Buffer.from(raw, "base64");
  if (key.length !== 32) throw new Error("NIK_ENC_KEY harus 32 byte (base64). Buat dengan: openssl rand -base64 32");
  return key;
}

function derive(info: string): Buffer {
  return Buffer.from(hkdfSync("sha256", masterKey(), Buffer.alloc(0), info, 32));
}

export function isCryptoConfigured(): boolean {
  try {
    masterKey();
    return true;
  } catch {
    return false;
  }
}

/** Bentuk hasil: base64([versi 1B][nonce 12B][ciphertext][tag 16B]). */
export function encryptText(plain: string): string {
  const nonce = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", derive("mpab-nik-enc"), nonce);
  const body = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return Buffer.concat([Buffer.from([VERSION]), nonce, body, cipher.getAuthTag()]).toString("base64");
}

export function decryptText(payload: string): string {
  const buf = Buffer.from(payload, "base64");
  if (buf.length < 1 + 12 + 16 || buf[0] !== VERSION) throw new Error("Format data terenkripsi tidak dikenal");
  const nonce = buf.subarray(1, 13);
  const tag = buf.subarray(buf.length - 16);
  const body = buf.subarray(13, buf.length - 16);
  const decipher = createDecipheriv("aes-256-gcm", derive("mpab-nik-enc"), nonce);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(body), decipher.final()]).toString("utf8");
}

/** Sidik NIK untuk pengecekan duplikat. Deterministik, tidak bisa dibalik tanpa kuncinya. */
export function nikIndex(nik: string): string {
  return createHmac("sha256", derive("mpab-nik-idx")).update(nik).digest("hex");
}

/** IP disimpan sebagai sidik HMAC, bukan alamat aslinya. */
export function hashIp(ip: string): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET belum diisi");
  return createHmac("sha256", secret).update(`mpab-ip:${ip}`).digest("hex");
}

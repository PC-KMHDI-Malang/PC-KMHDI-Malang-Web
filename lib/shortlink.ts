// Aturan murni tautan pendek (tanpa akses database) — mudah diuji.

export const MAX_URL_LENGTH = 2000;
const CODE_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789"; // tanpa 0/o/1/l/i supaya tidak membingungkan
const CODE_RE = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/;

// Kode tautan pendek hidup di root ("/kode"), jadi tidak boleh sama dengan rute sistem — rute
// statis selalu menang atas [slug], dan tautannya akan "hilang" diam-diam.
export const RESERVED_CODES: ReadonlySet<string> = new Set([
  "admin", "api", "login", "berita", "e-book", "galeri", "mitra", "profil", "profile", "program",
  "informasi-akun", "buku", "shortner", "agenda", "kas", "dashboard", "daftar", "s",
  "sitemap", "robots", "opengraph-image", "favicon",
]);

export function normalizeCode(raw: string): string {
  return raw.trim().toLowerCase();
}

export function codeProblem(code: string): string | null {
  if (code.length < 2 || code.length > 40) return "Kode harus 2–40 karakter";
  if (!CODE_RE.test(code)) return "Kode hanya boleh huruf kecil, angka, dan tanda hubung (tidak diawali/diakhiri tanda hubung)";
  if (RESERVED_CODES.has(code)) return "Kode ini tidak bisa dipakai";
  return null;
}

export function targetProblem(raw: string, ownHosts: string[]): string | null {
  if (raw.length > MAX_URL_LENGTH) return `Tautan terlalu panjang (maksimal ${MAX_URL_LENGTH} karakter)`;
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return "Tautan harus diawali http:// atau https://";
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return "Tautan harus diawali http:// atau https://";
  const host = url.hostname.toLowerCase();
  if (ownHosts.some((h) => host === h || host.endsWith(`.${h}`))) return "Tautan ke situs ini tidak perlu dipendekkan";
  return null;
}

export function randomCode(rng: () => number = Math.random): string {
  let out = "";
  for (let i = 0; i < 5; i++) out += CODE_ALPHABET[Math.floor(rng() * CODE_ALPHABET.length)];
  return out;
}

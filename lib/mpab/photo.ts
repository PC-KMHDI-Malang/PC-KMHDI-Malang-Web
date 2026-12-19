import { deleteFromBucketByUrl, uploadToBucket } from "@/lib/storage";
import { MPAB_PHOTO_BUCKET } from "@/lib/uploadLimits";
import { MAX_PHOTO_BYTES } from "@/lib/mpab/format";

// Foto pendaftar. Jenis file ditentukan dari ISI file (magic bytes), bukan dari Content-Type atau
// nama file kiriman — keduanya bisa dipalsukan oleh siapa saja karena formulir ini publik.

export class PhotoError extends Error {
  constructor(public code: "size" | "format") {
    super(code);
  }
}

function sniff(bytes: Uint8Array): { type: "image/jpeg" | "image/png" | "image/webp"; ext: "jpg" | "png" | "webp" } | null {
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { type: "image/jpeg", ext: "jpg" };
  if (bytes.length > 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return { type: "image/png", ext: "png" };
  // WebP: "RIFF" .... "WEBP"
  if (bytes.length > 12 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) {
    return { type: "image/webp", ext: "webp" };
  }
  return null;
}

/** Memvalidasi lalu menyimpan foto ke bucket privat. Mengembalikan URL tersimpan (bukan URL publik). */
export async function saveRegistrantPhoto(file: File): Promise<string> {
  if (file.size > MAX_PHOTO_BYTES) throw new PhotoError("size");
  const buffer = new Uint8Array(await file.arrayBuffer());
  if (buffer.length > MAX_PHOTO_BYTES) throw new PhotoError("size");
  const kind = sniff(buffer);
  if (!kind) throw new PhotoError("format");

  // File dibuat ulang dengan tipe & ekstensi hasil pemeriksaan isi, bukan milik kiriman.
  const clean = new File([buffer as BlobPart], `foto.${kind.ext}`, { type: kind.type });
  return uploadToBucket(MPAB_PHOTO_BUCKET, clean);
}

export async function deleteRegistrantPhoto(url: string | null | undefined): Promise<void> {
  try {
    await deleteFromBucketByUrl(MPAB_PHOTO_BUCKET, url);
  } catch (err) {
    console.error("Gagal menghapus foto MPAB:", err instanceof Error ? err.message : err);
  }
}

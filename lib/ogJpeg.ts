import sharp from "sharp";
import type { ImageResponse } from "next/og";

// ImageResponse hanya bisa menghasilkan PNG. Untuk cover berupa foto, PNG 1080×1080 bisa 1–2 MB,
// padahal WhatsApp/Facebook membuang og:image yang terlalu besar (WhatsApp ±300 KB) sehingga
// kartu pratinjau tampil tanpa gambar. Hasil render dikodekan ulang ke JPEG (±100–200 KB).
export async function toJpegResponse(image: ImageResponse, quality = 80): Promise<Response> {
  const png = Buffer.from(await image.arrayBuffer());
  const jpeg = await sharp(png).jpeg({ quality, mozjpeg: true }).toBuffer();
  return new Response(new Uint8Array(jpeg), {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "public, immutable, no-transform, max-age=31536000",
    },
  });
}

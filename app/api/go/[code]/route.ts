import { NextRequest, NextResponse } from "next/server";
import { resolveAndCount } from "@/lib/shortlinkStore";

// Tujuan akhir tautan pendek (kmhdimalang.org/kode). Halaman artikel di root meng-cache hasilnya,
// jadi redirect ke sini dulu supaya setiap klik tetap terhitung. Tanpa cache sama sekali.
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const target = await resolveAndCount(code);
  const res = NextResponse.redirect(target ?? new URL("/shortner", request.url), 307);
  res.headers.set("Cache-Control", "no-store");
  return res;
}

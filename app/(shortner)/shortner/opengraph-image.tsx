import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const alt = "Link Shortner — Tautan pendek, lebih mudah dibuka | PC KMHDI Malang";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Kartu pratinjau tautan khusus halaman /shortner (WhatsApp, Instagram, Facebook, dll.).
// Gayanya mengikuti kartu halaman pendaftaran (app/(aku)/daftar/opengraph-image.tsx).
export default async function OpengraphImage() {
  // Logo dibaca sebagai PNG karena satori (renderer next/og) tidak bisa membaca WebP.
  const logo = await readFile(join(process.cwd(), "public", "image", "logo-192.png"));
  const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;
  // Font bawaan renderer hanya satu bobot tipis, jadi font situs dimuat dari file lokal
  // (Plus Jakarta Sans, lisensi OFL) supaya judul benar-benar tebal.
  const fontDir = join(process.cwd(), "assets", "fonts");
  const [medium, extraBold] = await Promise.all([readFile(join(fontDir, "PlusJakartaSans-Medium.woff")), readFile(join(fontDir, "PlusJakartaSans-ExtraBold.woff"))]);

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: "0 90px",
        fontFamily: "Jakarta",
        backgroundColor: "#0a0a0a",
        backgroundImage: "radial-gradient(ellipse 60% 70% at 90% 60%, rgba(220,38,38,0.55), transparent 70%), radial-gradient(ellipse 55% 50% at 5% 0%, rgba(153,27,27,0.6), transparent 70%)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center" }}>
        <img src={logoSrc} width={64} height={64} alt="" style={{ objectFit: "contain" }} />
        <div style={{ display: "flex", fontSize: 30, fontWeight: 800, color: "#ffffff", marginLeft: 18 }}>PC KMHDI Malang</div>
      </div>

      <div style={{ display: "flex", fontSize: 120, fontWeight: 800, color: "#ffffff", letterSpacing: -4, lineHeight: 1.05, marginTop: 40 }}>Link Shortner</div>
      <div style={{ display: "flex", fontSize: 38, fontWeight: 500, color: "rgba(255,255,255,0.85)", marginTop: 14 }}>Tautan pendek, lebih mudah dibuka.</div>
      <div style={{ display: "flex", width: 120, height: 6, backgroundColor: "#dc2626", borderRadius: 3, marginTop: 30 }} />

      {/* Tautan panjang → tautan pendek */}
      <div style={{ display: "flex", alignItems: "center", marginTop: 34 }}>
        <div style={{ display: "flex", fontSize: 24, color: "rgba(255,255,255,0.45)", textDecoration: "line-through", whiteSpace: "nowrap" }}>docs.google.com/forms/d/e/1FAIpQ…</div>
        <div style={{ display: "flex", fontSize: 38, color: "#fbbf24", margin: "0 24px", flexShrink: 0 }}>→</div>
        <div style={{ display: "flex", fontSize: 30, fontWeight: 800, color: "#ffffff", backgroundColor: "#dc2626", padding: "10px 26px", borderRadius: 999, whiteSpace: "nowrap" }}>kmhdimalang.org/linkmu</div>
      </div>
    </div>,
    {
      ...size,
      fonts: [
        { name: "Jakarta", data: medium, weight: 500, style: "normal" },
        { name: "Jakarta", data: extraBold, weight: 800, style: "normal" },
      ],
    },
  );
}

import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const alt = "Pendaftaran MPAB 2026 — PC KMHDI Malang";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Kartu pratinjau tautan khusus aku.kmhdimalang.org (WhatsApp, Instagram, Facebook, dll.).
// Maskot digambar ulang sebagai SVG statis (pose sukses): versi komponen (components/mpab/Mascot)
// mengatur lengannya lewat CSS, yang tidak didukung renderer gambar ini.

const SKIN = "#fdd9b5";
const INK = "#7c2d12";

function mascotSvg(): string {
  const eyes = [79, 121]
    .map((cx) => `<ellipse cx="${cx}" cy="97" rx="10.5" ry="11.5" fill="#fff"/><circle cx="${cx}" cy="96" r="6" fill="#1f1720"/><circle cx="${cx + 2}" cy="93" r="1.8" fill="#fff"/>`)
    .join("");
  const confetti = [
    [18, 40, "#fbbf24", 10, 10, 20], [176, 30, "#fb7185", 8, 14, -30], [8, 100, "#fff", 7, 7, 0], [190, 96, "#fbbf24", 9, 9, 40],
    [30, 14, "#fb7185", 7, 12, 60], [160, 10, "#fff", 8, 8, 15], [4, 150, "#fbbf24", 7, 11, -20], [194, 150, "#fb7185", 8, 8, 30],
  ]
    .map(([x, y, fill, w, h, r]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fill}" transform="rotate(${r} ${x} ${y})"/>`)
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-10 0 220 212" width="520" height="503">
  ${confetti}
  <path d="M42 212 C42 168 66 148 100 148 C134 148 158 168 158 212 Z" fill="#dc2626"/>
  <path d="M80 150 L100 176 L120 150 Z" fill="#fff"/>
  <rect x="88" y="128" width="24" height="26" rx="10" fill="${SKIN}"/>
  <circle cx="54" cy="94" r="8" fill="${SKIN}"/><circle cx="146" cy="94" r="8" fill="${SKIN}"/>
  <circle cx="100" cy="88" r="47" fill="${SKIN}"/>
  <path d="M53 84 C50 48 76 34 100 34 C124 34 150 48 147 84 C137 67 120 59 100 59 C80 59 63 67 53 84 Z" fill="#2a1b1b"/>
  <path d="M54 72 C76 61 124 61 146 72 L147 82 C124 71 76 71 53 82 Z" fill="#b91c1c"/>
  <path d="M143 70 L160 62 L156 80 Z" fill="#dc2626"/>
  <circle cx="68" cy="113" r="7" fill="#fb7185" opacity="0.4"/><circle cx="132" cy="113" r="7" fill="#fb7185" opacity="0.4"/>
  ${eyes}
  <path d="M68 82 Q79 74 90 82 M110 82 Q121 74 132 82" stroke="#2a1b1b" stroke-width="3" stroke-linecap="round" fill="none"/>
  <path d="M82 117 Q100 143 118 117 Z" fill="${INK}"/><path d="M92 130 Q100 137 108 130 Q100 126 92 130 Z" fill="#fb7185"/>
  <path d="M60 160 C38 152 30 128 36 108" stroke="#dc2626" stroke-width="17" stroke-linecap="round" fill="none"/>
  <path d="M140 160 C162 152 170 128 164 108" stroke="#dc2626" stroke-width="17" stroke-linecap="round" fill="none"/>
  <circle cx="36" cy="102" r="10" fill="${SKIN}"/><circle cx="164" cy="102" r="10" fill="${SKIN}"/>
</svg>`;
}

export default async function OpengraphImage() {
  // Logo dibaca sebagai PNG karena satori (renderer next/og) tidak bisa membaca WebP.
  const logo = await readFile(join(process.cwd(), "public", "image", "logo-192.png"));
  const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;
  const mascotSrc = `data:image/svg+xml;base64,${Buffer.from(mascotSvg()).toString("base64")}`;

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 40px 0 80px",
        backgroundColor: "#0a0a0a",
        backgroundImage: "radial-gradient(ellipse 60% 70% at 85% 55%, rgba(220,38,38,0.55), transparent 70%), radial-gradient(ellipse 55% 50% at 5% 0%, rgba(153,27,27,0.6), transparent 70%)",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", maxWidth: 600 }}>
        <div style={{ display: "flex", alignItems: "center" }}>
          <img src={logoSrc} width={64} height={64} alt="" style={{ objectFit: "contain" }} />
          <div style={{ display: "flex", fontSize: 30, fontWeight: 700, color: "#ffffff", marginLeft: 18 }}>PC KMHDI Malang</div>
        </div>

        <div style={{ display: "flex", fontSize: 34, fontWeight: 600, color: "rgba(255,255,255,0.8)", marginTop: 56 }}>Pendaftaran</div>
        <div style={{ display: "flex", fontSize: 108, fontWeight: 800, color: "#fbbf24", letterSpacing: -3, lineHeight: 1.05 }}>MPAB 2026</div>
        <div style={{ display: "flex", width: 120, height: 6, backgroundColor: "#dc2626", borderRadius: 3, marginTop: 30 }} />
        <div style={{ display: "flex", fontSize: 28, color: "rgba(255,255,255,0.82)", marginTop: 26 }}>Masa Penerimaan Anggota Baru</div>

        <div style={{ display: "flex", marginTop: 34 }}>
          <div style={{ display: "flex", fontSize: 26, fontWeight: 700, color: "#ffffff", backgroundColor: "#dc2626", padding: "10px 26px", borderRadius: 999 }}>aku.kmhdimalang.org</div>
        </div>
      </div>

      {/* alignSelf flex-end: badan maskot menyentuh tepi bawah kartu (tidak melayang). */}
      <img src={mascotSrc} width={520} height={503} alt="" style={{ alignSelf: "flex-end" }} />
    </div>,
    size,
  );
}

// Maskot pendaftaran: karakter SVG buatan sendiri (tanpa library/gambar), bergerak lewat CSS.
// Ekspresinya mengikuti `mood`; posisi tangan & animasinya didefinisikan di app/globals.css
// (blok ".mascot") dan otomatis diam untuk pengguna yang memilih mengurangi gerakan.
// Murni dekoratif, jadi disembunyikan dari pembaca layar.

export type MascotMood = "idle" | "typing" | "cover" | "error" | "success" | "sleep";

// Bentuk lengan per ekspresi. Ditulis juga sebagai atribut `d` (bukan hanya lewat CSS `d: path()` di
// globals.css) karena Safari/iOS tidak mendukung properti CSS `d` — tanpa ini lengan diam di posisi
// awal sementara tangannya pindah, jadi terlihat terputus di ponsel. Browser yang mendukung CSS `d`
// tetap memakai CSS-nya (nilainya sama) sehingga perpindahannya halus.
const ARMS: Record<string, { l: string; r: string }> = {
  rest: { l: "M60 160 C44 172 40 188 44 202", r: "M140 160 C156 172 160 188 156 202" },
  idle: { l: "M60 160 C44 172 40 188 44 202", r: "M140 160 C157 150 163 134 161 119" },
  cover: { l: "M60 160 C50 140 58 112 80 96", r: "M140 160 C150 140 142 112 120 96" },
  success: { l: "M60 160 C38 152 30 128 36 108", r: "M140 160 C162 152 170 128 164 108" },
};

const SKIN = "#fdd9b5";
const INK = "#7c2d12";

export function Mascot({ mood = "idle", look = { x: 0, y: 0 }, className = "" }: { mood?: MascotMood; look?: { x: number; y: number }; className?: string }) {
  const sleeping = mood === "sleep";
  const arms = ARMS[mood] ?? ARMS.rest;
  const pupil = { transform: `translate(${look.x * 3.5}px, ${look.y * 3}px)` };

  return (
    <svg viewBox="0 0 200 212" className={`mascot ${className}`} data-mood={mood} aria-hidden="true" focusable="false">
      <ellipse cx="100" cy="206" rx="46" ry="5" fill="currentColor" opacity="0.08" />

      <g className="mascot-bob">
        {/* badan: jaket merah KMHDI + kerah putih */}
        <path d="M42 212 C42 168 66 148 100 148 C134 148 158 168 158 212 Z" fill="#dc2626" />
        <path d="M80 150 L100 176 L120 150 Z" fill="#ffffff" />
        <path d="M100 176 L100 212" stroke="#b91c1c" strokeWidth="2" />

        {/* leher & kepala */}
        <rect x="88" y="128" width="24" height="26" rx="10" fill={SKIN} />
        <circle cx="54" cy="94" r="8" fill={SKIN} />
        <circle cx="146" cy="94" r="8" fill={SKIN} />
        <circle cx="100" cy="88" r="47" fill={SKIN} />

        {/* rambut + ikat kepala (udeng) merah */}
        <path d="M53 84 C50 48 76 34 100 34 C124 34 150 48 147 84 C137 67 120 59 100 59 C80 59 63 67 53 84 Z" fill="#2a1b1b" />
        <path d="M54 72 C76 61 124 61 146 72 L147 82 C124 71 76 71 53 82 Z" fill="#b91c1c" />
        <path d="M143 70 L160 62 L156 80 Z" fill="#dc2626" />

        {/* pipi */}
        <circle cx="68" cy="113" r="7" fill="#fb7185" opacity="0.38" />
        <circle cx="132" cy="113" r="7" fill="#fb7185" opacity="0.38" />

        {/* mata */}
        {sleeping ? (
          <g stroke={INK} strokeWidth="3" strokeLinecap="round" fill="none">
            <path d="M68 98 Q79 106 90 98" />
            <path d="M110 98 Q121 106 132 98" />
          </g>
        ) : (
          <g>
            {[79, 121].map((cx) => (
              <g key={cx} className="mascot-eye">
                <ellipse cx={cx} cy="97" rx="10.5" ry="11.5" fill="#ffffff" />
                <circle cx={cx} cy="98" r="6" fill="#1f1720" className="mascot-pupil" style={pupil} />
                <circle cx={cx + 2} cy="95" r="1.8" fill="#ffffff" />
              </g>
            ))}
          </g>
        )}

        {/* alis */}
        {mood === "error" && (
          <g stroke="#2a1b1b" strokeWidth="3" strokeLinecap="round">
            <path d="M68 80 L88 86" />
            <path d="M132 80 L112 86" />
          </g>
        )}
        {mood === "success" && (
          <g stroke="#2a1b1b" strokeWidth="3" strokeLinecap="round" fill="none">
            <path d="M68 82 Q79 74 90 82" />
            <path d="M110 82 Q121 74 132 82" />
          </g>
        )}

        {/* mulut */}
        {mood === "success" ? (
          <g>
            <path d="M82 117 Q100 143 118 117 Z" fill={INK} />
            <path d="M92 130 Q100 137 108 130 Q100 126 92 130 Z" fill="#fb7185" />
          </g>
        ) : mood === "error" ? (
          <path d="M90 126 Q100 117 110 126" stroke={INK} strokeWidth="3" strokeLinecap="round" fill="none" />
        ) : sleeping ? (
          <ellipse cx="100" cy="124" rx="4" ry="3" fill={INK} />
        ) : mood === "cover" ? (
          <path d="M92 121 Q100 125 108 121" stroke={INK} strokeWidth="3" strokeLinecap="round" fill="none" />
        ) : (
          <path d="M87 118 Q100 130 113 118" stroke={INK} strokeWidth="3" strokeLinecap="round" fill="none" />
        )}

        {mood === "error" && <path d="M148 62 C148 62 140 74 140 80 A8 8 0 0 0 156 80 C156 74 148 62 148 62 Z" fill="#38bdf8" className="mascot-sweat" />}

        {/* lengan & tangan (bentuk/posisinya diatur CSS menurut mood) */}
        <g className="mascot-limbs">
          <path className="arm arm-l" d={arms.l} />
          <g className="arm-r-g">
            <path className="arm arm-r" d={arms.r} />
          </g>
          <circle className="hand hand-l" r="10" fill={SKIN} />
          <g className="hand-r-g">
            <circle className="hand hand-r" r="10" fill={SKIN} />
          </g>
        </g>
      </g>

      {sleeping && (
        <g fill="currentColor" opacity="0.45" fontWeight="800" fontFamily="Arial, sans-serif">
          <text x="140" y="56" fontSize="20" className="mascot-z mascot-z1">
            Z
          </text>
          <text x="156" y="38" fontSize="15" className="mascot-z mascot-z2">
            Z
          </text>
          <text x="168" y="24" fontSize="11" className="mascot-z mascot-z3">
            Z
          </text>
        </g>
      )}
    </svg>
  );
}

const CONFETTI = [
  ["8%", "#dc2626", 0], ["18%", "#f59e0b", 0.15], ["28%", "#10b981", 0.05], ["38%", "#e11d48", 0.3], ["48%", "#3b82f6", 0.1], ["58%", "#f59e0b", 0.25],
  ["68%", "#dc2626", 0.02], ["78%", "#10b981", 0.2], ["88%", "#e11d48", 0.12], ["13%", "#3b82f6", 0.4], ["33%", "#dc2626", 0.35], ["53%", "#10b981", 0.45],
  ["73%", "#f59e0b", 0.38], ["93%", "#3b82f6", 0.28],
] as const;

/** Confetti jatuh sekali saat pendaftaran berhasil. Dekoratif; diam jika gerakan dikurangi. */
export function Confetti() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-full overflow-hidden">
      {CONFETTI.map(([left, color, delay], i) => (
        <span key={i} className="confetti-piece" style={{ left, backgroundColor: color, animationDelay: `${delay}s`, width: i % 2 ? 8 : 6, height: i % 3 ? 12 : 8, borderRadius: i % 4 === 0 ? 9999 : 2 }} />
      ))}
    </div>
  );
}

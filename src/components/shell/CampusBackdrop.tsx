/**
 * Illustrated school campus behind the glass workspace (no photos, no external
 * assets). Drawn once, blurred and darkened so foreground panels stay legible.
 */
export function CampusBackdrop() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden>
      <svg
        viewBox="0 0 1600 900"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full scale-105"
        style={{ filter: "blur(5px) saturate(1.1)" }}
      >
        <defs>
          <linearGradient id="bd-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#6FA8DC" />
            <stop offset="0.55" stopColor="#BFD9EE" />
            <stop offset="1" stopColor="#E7EFE3" />
          </linearGradient>
          <pattern id="bd-brick" width="30" height="14" patternUnits="userSpaceOnUse">
            <rect width="30" height="14" fill="#A85A42" />
            <path d="M0 7 H30 M0 14 H30 M15 0 V7 M0 7 V14" stroke="#C9A58C" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="1600" height="900" fill="url(#bd-sky)" />
        <circle cx="1280" cy="140" r="70" fill="#FFF6D8" opacity="0.6" />
        {/* trees behind */}
        {[80, 230, 1360, 1520, 640, 980].map((x, i) => (
          <circle key={x} cx={x} cy={360 - (i % 2) * 30} r={130 - (i % 3) * 20} fill={i % 2 ? "#4E7B45" : "#5F8F4E"} />
        ))}
        {/* school block */}
        <rect x="260" y="250" width="1080" height="330" fill="url(#bd-brick)" />
        <rect x="240" y="236" width="1120" height="22" fill="#E3D2B5" />
        <rect x="700" y="180" width="200" height="80" fill="url(#bd-brick)" />
        <path d="M690 182 H910 L800 130 Z" fill="#C9B28E" />
        {Array.from({ length: 3 }).map((_, row) =>
          Array.from({ length: 14 }).map((__, col) => (
            <rect key={`${row}-${col}`} x={300 + col * 74} y={285 + row * 95} width="44" height="56" rx="3" fill="#F3EBDD" opacity="0.85" />
          )),
        )}
        <rect x="760" y="480" width="80" height="100" fill="#5A3A2A" />
        {/* field */}
        <rect x="0" y="580" width="1600" height="320" fill="#6E9A4F" />
        <path d="M0 640 Q800 600 1600 640" stroke="#E8F0DA" strokeWidth="4" fill="none" opacity="0.6" />
        <rect x="80" y="520" width="6" height="140" fill="#D9D9D9" />
        <rect x="56" y="510" width="54" height="34" fill="#F1F1F1" opacity="0.8" />
        <rect x="1514" y="520" width="6" height="140" fill="#D9D9D9" />
        <rect x="1490" y="510" width="54" height="34" fill="#F1F1F1" opacity="0.8" />
        {/* children on the field */}
        {[320, 420, 560, 1040, 1180, 1290].map((x, i) => (
          <g key={x} opacity="0.75">
            <circle cx={x} cy={688 + (i % 2) * 18} r="9" fill="#3B2A1E" />
            <rect x={x - 9} y={698 + (i % 2) * 18} width="18" height="26" rx="5" fill={i % 2 ? "#1E3A8A" : "#F8FAFC"} />
          </g>
        ))}
        {/* bus */}
        <g transform="translate(1100 520)">
          <rect width="230" height="70" rx="10" fill="#F5B301" />
          {Array.from({ length: 5 }).map((_, i) => (
            <rect key={i} x={14 + i * 42} y="12" width="32" height="24" rx="3" fill="#BFD9EE" />
          ))}
          <circle cx="45" cy="72" r="14" fill="#1F2937" />
          <circle cx="185" cy="72" r="14" fill="#1F2937" />
        </g>
        {/* foreground trees */}
        <circle cx="-20" cy="200" r="220" fill="#3E6B3A" />
        <circle cx="1640" cy="160" r="230" fill="#3E6B3A" />
      </svg>
      <div className="absolute inset-0 bg-gradient-to-b from-[#0B1324]/75 via-[#0B1324]/65 to-[#0B1324]/85" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(59,130,246,0.18),transparent_60%)]" />
    </div>
  );
}

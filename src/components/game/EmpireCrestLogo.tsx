/**
 * Regal inline SVG emblem logo for "Empire of Crowns: Desert Siege RTS".
 * Colors: Royal Gold (#F5A623), Deep Navy (#0F1E36), Cream Ivory (#FAF8F3).
 * Zero external image assets.
 */
export function EmpireCrestLogo({
  className = 'h-16 w-16',
  showWordmark = false,
}: {
  className?: string;
  showWordmark?: boolean;
}) {
  return (
    <div className={`inline-flex flex-col items-center ${showWordmark ? 'gap-1.5' : ''}`}>
      <svg viewBox="0 0 96 104" className={className} aria-hidden="true">
        <defs>
          <linearGradient id="eoc-gold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFE182" />
            <stop offset="50%" stopColor="#F5A623" />
            <stop offset="100%" stopColor="#B87308" />
          </linearGradient>
          <linearGradient id="eoc-navy" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1B355E" />
            <stop offset="100%" stopColor="#0A1527" />
          </linearGradient>
          <linearGradient id="eoc-steel" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FAF8F3" />
            <stop offset="55%" stopColor="#CBD5E1" />
            <stop offset="100%" stopColor="#64748B" />
          </linearGradient>
        </defs>

        {/* Desert Sun Rays behind crest */}
        <g stroke="#F5A623" strokeWidth="2" strokeLinecap="round" opacity="0.65">
          <line x1="48" y1="2" x2="48" y2="10" />
          <line x1="25" y1="10" x2="30" y2="17" />
          <line x1="71" y1="10" x2="66" y2="17" />
          <line x1="11" y1="30" x2="18" y2="33" />
          <line x1="85" y1="30" x2="78" y2="33" />
        </g>

        {/* Crossed Swords behind shield */}
        <g>
          {/* Left sword */}
          <path
            d="M12 88 L76 22 L80 26 L16 92 Z"
            fill="url(#eoc-steel)"
            stroke="#0F1E36"
            strokeWidth="1.2"
          />
          <rect x="13" y="75" width="16" height="4" rx="1.5" transform="rotate(45 21 77)" fill="url(#eoc-gold)" />
          <circle cx="10" cy="92" r="3" fill="url(#eoc-gold)" />
          {/* Right sword */}
          <path
            d="M84 88 L20 22 L16 26 L80 92 Z"
            fill="url(#eoc-steel)"
            stroke="#0F1E36"
            strokeWidth="1.2"
          />
          <rect x="67" y="75" width="16" height="4" rx="1.5" transform="rotate(-45 75 77)" fill="url(#eoc-gold)" />
          <circle cx="86" cy="92" r="3" fill="url(#eoc-gold)" />
        </g>

        {/* Royal Shield Body */}
        <path
          d="M48 24 L76 32 V56 C76 74 63 87 48 95 C33 87 20 74 20 56 V32 Z"
          fill="url(#eoc-navy)"
          stroke="url(#eoc-gold)"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        {/* Inner Shield Trim */}
        <path
          d="M48 29 L71 35.5 V55.5 C71 70.5 60 81.5 48 88.5 C36 81.5 25 70.5 25 55.5 V35.5 Z"
          fill="none"
          stroke="#FAF8F3"
          strokeWidth="1"
          opacity="0.35"
        />

        {/* Desert Horizon Sun inside Shield */}
        <circle cx="48" cy="54" r="14" fill="#F5A623" opacity="0.22" />
        <path d="M26 68 Q48 58 70 68 C67 76 58 83 48 88 C38 83 29 76 26 68 Z" fill="#F5A623" opacity="0.22" />

        {/* Fortress Battlement Silhouette inside Shield */}
        <path
          d="M34 74 V50 H39 V54 H43 V46 H53 V54 H57 V50 H62 V74 Z"
          fill="#FAF8F3"
        />
        {/* Fortress Arched Gate */}
        <path d="M44 74 V64 A4 4 0 0 1 52 64 V74 Z" fill="#0F1E36" />
        {/* Fortress Gold Band */}
        <rect x="34" y="56" width="28" height="2.6" fill="#F5A623" />

        {/* Regal Golden Crown atop Shield */}
        <path
          d="M28 29 L24 14 L38 22 L48 8 L58 22 L72 14 L68 29 Z"
          fill="url(#eoc-gold)"
          stroke="#0F1E36"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        {/* Crown Band & Jewels */}
        <rect x="28" y="25" width="40" height="5" rx="1.2" fill="#B87308" stroke="#0F1E36" strokeWidth="1" />
        <circle cx="48" cy="27.5" r="2" fill="#FAF8F3" />
        <circle cx="37" cy="27.5" r="1.4" fill="#0F1E36" />
        <circle cx="59" cy="27.5" r="1.4" fill="#0F1E36" />
        <circle cx="48" cy="7.5" r="2.1" fill="#FFE182" stroke="#0F1E36" strokeWidth="0.9" />
      </svg>

      {showWordmark && (
        <div className="text-center leading-tight">
          <p className="font-serif text-xs font-extrabold uppercase tracking-[0.2em] text-[#FAF8F3]">
            Empire of <span className="text-[#F5A623]">Crowns</span>
          </p>
          <p className="font-mono text-[8.5px] uppercase tracking-[0.24em] text-[#E6C98C]">
            Desert Siege RTS
          </p>
        </div>
      )}
    </div>
  );
}

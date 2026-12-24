/**
 * Lightweight inline SVG isometric low-poly desert castle diorama.
 * Zero external image requests — scales crisply at any resolution.
 */
export function CastlePreviewSvg() {
  return (
    <svg
      viewBox="0 0 360 270"
      role="img"
      aria-label="Stylized low-poly desert fortress illustration"
      className="h-auto w-full select-none"
    >
      <defs>
        <linearGradient id="sc-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#14294A" />
          <stop offset="65%" stopColor="#1B355E" />
          <stop offset="100%" stopColor="#283F5E" />
        </linearGradient>
        <radialGradient id="sc-sun-glow" cx="52%" cy="54%" r="44%">
          <stop offset="0%" stopColor="#F5A623" stopOpacity="0.48" />
          <stop offset="55%" stopColor="#F5A623" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#F5A623" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="sc-sand-top" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#EED49F" />
          <stop offset="100%" stopColor="#D7B271" />
        </linearGradient>
        <linearGradient id="sc-water" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#4FA3BD" />
          <stop offset="100%" stopColor="#2D7893" />
        </linearGradient>
      </defs>

      {/* Atmospheric backdrop */}
      <rect width="360" height="270" rx="18" fill="url(#sc-sky)" />
      <rect width="360" height="270" rx="18" fill="url(#sc-sun-glow)" />

      {/* Sun disc & distant low-poly horizon */}
      <circle cx="186" cy="112" r="34" fill="#F5A623" fillOpacity="0.88" />
      <polygon points="0,152 62,126 118,148 176,120 248,148 312,124 360,145 360,180 0,180" fill="#1D3354" fillOpacity="0.72" />
      <polygon points="36,158 98,134 156,154 222,130 286,156 340,140 360,152 360,185 0,185" fill="#2A3E59" fillOpacity="0.55" />

      {/* Subtle faceted clouds */}
      <g fill="#E9EEF6" fillOpacity="0.78">
        <polygon points="62,74 78,64 98,66 108,74" />
        <polygon points="264,62 280,52 302,54 312,62" />
      </g>

      {/* Hexagonal isometric desert plinth */}
      <polygon points="180,104 318,162 278,224 82,224 42,162" fill="url(#sc-sand-top)" />
      <polygon points="42,162 82,224 82,240 42,176" fill="#A6824B" />
      <polygon points="82,224 278,224 278,240 82,240" fill="#8D6C3B" />
      <polygon points="278,224 318,162 318,176 278,240" fill="#785B31" />

      {/* Subtle dune facet shading */}
      <polygon points="180,104 318,162 252,188 184,154" fill="#E3BE7C" fillOpacity="0.55" />
      <polygon points="212,190 278,224 318,162 254,186" fill="#CFA45E" fillOpacity="0.6" />

      {/* Desert path leading from gate */}
      <polygon points="200,174 224,166 254,224 224,224" fill="#F4E2BC" fillOpacity="0.85" />

      {/* Oasis pond & boulders on left side */}
      <ellipse cx="108" cy="192" rx="34" ry="15" fill="#6AA166" />
      <ellipse cx="107" cy="193" rx="26" ry="11" fill="url(#sc-water)" />
      <polygon points="78,184 90,176 100,185 92,192 78,191" fill="#8C8F96" />
      <polygon points="78,184 90,176 92,192 78,191" fill="#6E7279" />
      <polygon points="264,184 278,175 288,186 276,193" fill="#9A9EA6" />
      <polygon points="278,175 288,186 276,193" fill="#737882" />

      {/* Low-poly palm trees */}
      {[
        {x: 84, y: 174, s: 0.95},
        {x: 126, y: 178, s: 0.8},
        {x: 68, y: 162, s: 0.72},
      ].map((p, i) => (
        <g key={i} transform={`translate(${p.x}, ${p.y}) scale(${p.s})`}>
          <polygon points="-2.5,0 2.5,0 1.4,-24 -1.4,-24" fill="#7C522E" />
          <polygon points="0,-28 -16,-20 -3,-22" fill="#3B8249" />
          <polygon points="0,-28 16,-20 3,-22" fill="#2E6B3A" />
          <polygon points="0,-28 -11,-31 -2,-23" fill="#4E9C5C" />
          <polygon points="0,-28 12,-31 2,-23" fill="#408A4F" />
          <polygon points="0,-28 -4,-12 4,-12" fill="#296034" />
        </g>
      ))}

      {/* Ground shadow under castle */}
      <polygon points="122,158 182,126 254,158 210,186 146,184" fill="#8C6B3A" fillOpacity="0.32" />

      {/* Back curtain wall */}
      <polygon points="138,142 184,120 228,142 228,162 184,140 138,162" fill="#C9AE82" />

      {/* Central Citadel Keep */}
      <g>
        <polygon points="154,100 184,84 214,100 214,148 184,162 154,148" fill="#E3CCA0" />
        <polygon points="184,84 214,100 214,148 184,162" fill="#C6AB7B" />
        <polygon points="154,100 184,84 214,100 184,116" fill="#F0DFBC" />
        {/* Citadel battlement rim */}
        <polygon points="151,98 184,81 217,98 184,115" fill="none" stroke="#F5A623" strokeWidth="2.5" strokeLinejoin="round" />
        {/* Narrow arched windows */}
        <rect x="166" y="114" width="5" height="9" rx="2.5" fill="#182C4A" />
        <rect x="195" y="114" width="5" height="9" rx="2.5" fill="#182C4A" />
        <rect x="195" y="130" width="5" height="8" rx="2.5" fill="#182C4A" />
        {/* Main Flagpole & Fluttering Amber Banner */}
        <line x1="184" y1="90" x2="184" y2="50" stroke="#4D331E" strokeWidth="2.4" strokeLinecap="round" />
        <polygon points="184,52 216,58 208,64 216,70 184,68" fill="#F5A623" />
      </g>

      {/* Left Front Turret */}
      <g>
        <polygon points="124,122 142,113 160,122 160,168 142,177 124,168" fill="#E6D0A7" />
        <polygon points="142,113 160,122 160,168 142,177" fill="#C4A879" />
        <polygon points="124,122 142,113 160,122 142,131" fill="#F3E4C6" />
        <rect x="124" y="129" width="36" height="4" fill="#F5A623" fillOpacity="0.9" />
        <line x1="142" y1="116" x2="142" y2="94" stroke="#4D331E" strokeWidth="2" />
        <polygon points="142,95 160,99 142,105" fill="#F5A623" />
      </g>

      {/* Right Front Turret */}
      <g>
        <polygon points="214,124 232,115 250,124 250,170 232,179 214,170" fill="#E0C89B" />
        <polygon points="232,115 250,124 250,170 232,179" fill="#B89B6B" />
        <polygon points="214,124 232,115 250,124 232,133" fill="#EFE0C0" />
        <rect x="214" y="131" width="36" height="4" fill="#F5A623" fillOpacity="0.9" />
        <line x1="232" y1="118" x2="232" y2="96" stroke="#4D331E" strokeWidth="2" />
        <polygon points="232,97 250,101 232,107" fill="#F5A623" />
      </g>

      {/* Front Curtain Wall + Arched Timber Gate */}
      <polygon points="160,146 214,146 214,174 160,174" fill="#DEC596" />
      <polygon points="160,146 214,146 214,151 160,151" fill="#F5A623" />
      <path d="M180,174 L180,162 A7,7 0 0,1 194,162 L194,174 Z" fill="#4A301B" />
      {/* Wall Merlons */}
      <g fill="#F0DFBC">
        <rect x="163" y="140" width="8" height="6" />
        <rect x="176" y="140" width="8" height="6" />
        <rect x="190" y="140" width="8" height="6" />
        <rect x="203" y="140" width="8" height="6" />
      </g>

      {/* Tiny warm campfire glow + marching defender silhouettes */}
      <circle cx="152" cy="196" r="4" fill="#F5A623" fillOpacity="0.4" />
      <circle cx="152" cy="196" r="2" fill="#FFD166" />
      <rect x="214" y="188" width="4" height="7" rx="1" fill="#0F1E36" />
      <circle cx="216" cy="186" r="2" fill="#EAD0B0" />
      <rect x="230" y="198" width="4" height="7" rx="1" fill="#0F1E36" />
      <circle cx="232" cy="196" r="2" fill="#EAD0B0" />
    </svg>
  );
}

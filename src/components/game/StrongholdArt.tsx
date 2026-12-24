/**
 * Custom inline SVG illustrations for Empire of Crowns (Stronghold Crusader Extreme style).
 * Zero external image assets.
 */

export function DesertKnightHeroSvg({className = 'h-full w-full'}: {className?: string}) {
  return (
    <svg
      viewBox="0 0 360 320"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Desert Knight before arched fortress gateway"
    >
      <defs>
        <linearGradient id="shSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1D2B44" />
          <stop offset="48%" stopColor="#7C4D2B" />
          <stop offset="82%" stopColor="#D99B4E" />
          <stop offset="100%" stopColor="#F4C97A" />
        </linearGradient>
        <radialGradient id="shSun" cx="0.52" cy="0.46" r="0.38">
          <stop offset="0%" stopColor="#FFF0B8" stopOpacity="0.95" />
          <stop offset="45%" stopColor="#F5A623" stopOpacity="0.48" />
          <stop offset="100%" stopColor="#F5A623" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="shStone" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#DEC28E" />
          <stop offset="55%" stopColor="#B8935B" />
          <stop offset="100%" stopColor="#7E5F34" />
        </linearGradient>
        <linearGradient id="shStoneDark" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#9E7C48" />
          <stop offset="100%" stopColor="#5C4424" />
        </linearGradient>
        <linearGradient id="shCape" x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0%" stopColor="#B91C1C" />
          <stop offset="65%" stopColor="#7F1D1D" />
          <stop offset="100%" stopColor="#450A0A" />
        </linearGradient>
        <linearGradient id="shArmor" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F1F5F9" />
          <stop offset="45%" stopColor="#94A3B8" />
          <stop offset="100%" stopColor="#334155" />
        </linearGradient>
        <linearGradient id="shGold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="50%" stopColor="#F5A623" />
          <stop offset="100%" stopColor="#92400E" />
        </linearGradient>
      </defs>

      {/* Dramatic Desert Sunset Sky */}
      <rect width="360" height="320" rx="14" fill="url(#shSky)" />
      <circle cx="186" cy="146" r="118" fill="url(#shSun)" />
      <circle cx="186" cy="138" r="44" fill="#FDE68A" opacity="0.28" />

      {/* Distant Desert Dunes */}
      <path d="M0 245 Q90 210 180 238 T360 222 L360 320 L0 320 Z" fill="#8C6239" opacity="0.55" />

      {/* Monumental Fortress Towers & Battlements */}
      <rect x="44" y="54" width="66" height="220" fill="url(#shStoneDark)" />
      <rect x="250" y="54" width="66" height="220" fill="url(#shStoneDark)" />
      <rect x="92" y="92" width="176" height="184" fill="url(#shStone)" />

      {/* Masonry Mortar Lines */}
      <g stroke="#4E381D" strokeWidth="1" opacity="0.4">
        <line x1="44" y1="88" x2="110" y2="88" />
        <line x1="44" y1="126" x2="110" y2="126" />
        <line x1="44" y1="168" x2="110" y2="168" />
        <line x1="250" y1="88" x2="316" y2="88" />
        <line x1="250" y1="126" x2="316" y2="126" />
        <line x1="250" y1="168" x2="316" y2="168" />
        <line x1="92" y1="118" x2="268" y2="118" />
        <line x1="92" y1="148" x2="268" y2="148" />
      </g>

      {/* Crenellations */}
      <g fill="#E6CFA0" stroke="#5A4223" strokeWidth="1">
        <rect x="40" y="42" width="18" height="16" />
        <rect x="68" y="42" width="18" height="16" />
        <rect x="96" y="42" width="18" height="16" />
        <rect x="246" y="42" width="18" height="16" />
        <rect x="274" y="42" width="18" height="16" />
        <rect x="302" y="42" width="18" height="16" />
        <rect x="116" y="80" width="20" height="14" />
        <rect x="150" y="80" width="20" height="14" />
        <rect x="190" y="80" width="20" height="14" />
        <rect x="224" y="80" width="20" height="14" />
      </g>

      {/* Banners flanking the gateway */}
      <path d="M77 98 L77 170 L66 158 L55 170 L55 98 Z" fill="#991B1B" stroke="#F5A623" strokeWidth="1.5" />
      <path d="M305 98 L305 170 L294 158 L283 170 L283 98 Z" fill="#0F1E36" stroke="#F5A623" strokeWidth="1.5" />
      <circle cx="66" cy="126" r="5" fill="#F5A623" />
      <circle cx="294" cy="126" r="5" fill="#F5A623" />

      {/* Arched Fortress Gateway */}
      <path d="M126 274 L126 172 Q180 112 234 172 L234 274 Z" fill="#1C140C" stroke="#5C4424" strokeWidth="5" />
      <path d="M138 274 L138 178 Q180 128 222 178 L222 274 Z" fill="#2B1C10" opacity="0.65" />
      {/* Raised Portcullis Bars */}
      <g stroke="#64748B" strokeWidth="2.4" opacity="0.85">
        <line x1="150" y1="152" x2="150" y2="196" />
        <line x1="168" y1="142" x2="168" y2="196" />
        <line x1="186" y1="138" x2="186" y2="196" />
        <line x1="204" y1="142" x2="204" y2="196" />
        <line x1="136" y1="176" x2="224" y2="176" />
      </g>

      {/* Warm desert dust foreground */}
      <path d="M0 268 Q180 250 360 272 L360 320 L0 320 Z" fill="#46321E" />

      {/* Standing Desert Knight / Lord Silhouette + Detail */}
      {/* Flowing Crimson Cape */}
      <path d="M154 152 L118 268 Q166 280 218 268 L206 152 Z" fill="url(#shCape)" />
      {/* Broad Sword resting diagonally */}
      <line x1="226" y1="126" x2="204" y2="268" stroke="url(#shArmor)" strokeWidth="4.5" strokeLinecap="round" />
      <line x1="212" y1="166" x2="236" y2="162" stroke="url(#shGold)" strokeWidth="4.5" strokeLinecap="round" />
      <circle cx="228" cy="126" r="4" fill="url(#shGold)" />

      {/* Knight Armored Torso & Pauldrons */}
      <path d="M152 150 Q180 138 208 150 L214 218 L148 218 Z" fill="url(#shArmor)" stroke="#1E293B" strokeWidth="1.5" />
      <ellipse cx="146" cy="158" rx="18" ry="12" fill="url(#shArmor)" stroke="#1E293B" strokeWidth="1.2" />
      <ellipse cx="214" cy="158" rx="18" ry="12" fill="url(#shArmor)" stroke="#1E293B" strokeWidth="1.2" />
      {/* Surcoat Cross Accent */}
      <rect x="174" y="152" width="12" height="58" fill="#0F1E36" />
      <rect x="160" y="170" width="40" height="10" fill="#0F1E36" />
      <rect x="176" y="154" width="8" height="54" fill="url(#shGold)" />
      <rect x="162" y="172" width="36" height="6" fill="url(#shGold)" />

      {/* Armored Legs */}
      <rect x="155" y="216" width="20" height="56" rx="4" fill="#475569" stroke="#1E293B" strokeWidth="1.2" />
      <rect x="185" y="216" width="20" height="56" rx="4" fill="#334155" stroke="#1E293B" strokeWidth="1.2" />

      {/* Kite Shield on Left Arm */}
      <path
        d="M126 172 L162 172 L162 216 Q144 246 126 216 Z"
        fill="#0F1E36"
        stroke="url(#shGold)"
        strokeWidth="3"
      />
      <path d="M144 182 L149 194 L144 220 L139 194 Z" fill="url(#shGold)" />

      {/* Knight Crowned Great Helm */}
      <path d="M164 114 Q180 100 196 114 L196 144 Q180 152 164 144 Z" fill="url(#shArmor)" stroke="#1E293B" strokeWidth="1.4" />
      <rect x="167" y="124" width="26" height="5" rx="1.5" fill="#0F172A" />
      {/* Golden Crown */}
      <path
        d="M162 114 L165 100 L173 108 L180 96 L187 108 L195 100 L198 114 Z"
        fill="url(#shGold)"
        stroke="#78350F"
        strokeWidth="1.2"
      />

      {/* Bottom Stone Ledge with Golden Ledger & Royal Key */}
      <rect x="0" y="274" width="360" height="46" fill="#2A1F14" />
      <line x1="0" y1="274" x2="360" y2="274" stroke="#C99A4E" strokeWidth="2.2" />

      {/* Open Golden Ledger */}
      <g transform="translate(22, 266)">
        <path d="M0 10 L46 4 L46 38 L0 44 Z" fill="#F7EED4" stroke="#8C5B1A" strokeWidth="1.8" />
        <path d="M46 4 L92 10 L92 44 L46 38 Z" fill="#E9D6AE" stroke="#8C5B1A" strokeWidth="1.8" />
        <line x1="10" y1="18" x2="38" y2="14" stroke="#8C5B1A" strokeWidth="1.4" opacity="0.6" />
        <line x1="10" y1="26" x2="38" y2="22" stroke="#8C5B1A" strokeWidth="1.4" opacity="0.6" />
        <line x1="54" y1="14" x2="82" y2="18" stroke="#8C5B1A" strokeWidth="1.4" opacity="0.6" />
        <line x1="54" y1="22" x2="82" y2="26" stroke="#8C5B1A" strokeWidth="1.4" opacity="0.6" />
        {/* Wax Seal */}
        <circle cx="72" cy="34" r="5" fill="#DC2626" />
      </g>

      {/* Ornate Royal Key */}
      <g transform="translate(252, 286)">
        <circle cx="14" cy="12" r="10" fill="none" stroke="url(#shGold)" strokeWidth="4.2" />
        <circle cx="14" cy="12" r="3" fill="url(#shGold)" />
        <rect x="24" y="9.5" width="52" height="5" rx="2" fill="url(#shGold)" />
        <rect x="58" y="14" width="5" height="9" fill="url(#shGold)" />
        <rect x="68" y="14" width="5" height="12" fill="url(#shGold)" />
      </g>

      {/* Decorative Corner Frame */}
      <rect
        x="4"
        y="4"
        width="352"
        height="312"
        rx="12"
        fill="none"
        stroke="#C99A4E"
        strokeWidth="2.5"
        opacity="0.7"
      />
    </svg>
  );
}

/**
 * Compact hooded Scribe Advisor peeking over the open Royal Ledger book in the bottom HUD.
 */
export function ScribeAdvisorSvg({className = 'h-11 w-10'}: {className?: string}) {
  return (
    <svg
      viewBox="0 0 44 52"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Hooded Cloak */}
      <path d="M8 50 Q8 28 22 24 Q36 28 36 50 Z" fill="#3B2A1A" stroke="#8C6D46" strokeWidth="1.2" />
      {/* Hood */}
      <path d="M11 26 Q11 5 22 3 Q33 5 33 26 Q22 31 11 26 Z" fill="#4A3520" stroke="#A68251" strokeWidth="1.2" />
      {/* Face in shadow */}
      <ellipse cx="22" cy="18" rx="7.5" ry="8.5" fill="#1F160E" />
      {/* Bearded chin & warm cheeks */}
      <ellipse cx="22" cy="18.5" rx="5.5" ry="5.5" fill="#D8B38B" />
      <path d="M17 20 Q22 27 27 20 Q25 26 22 28 Q19 26 17 20 Z" fill="#CBD5E1" />
      {/* Eyes */}
      <circle cx="19.8" cy="17.2" r="1.05" fill="#1E293B" />
      <circle cx="24.2" cy="17.2" r="1.05" fill="#1E293B" />
      {/* Quill Pen */}
      <path d="M31 40 L41 18" stroke="#F5E6C4" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M35 28 Q42 22 41 15 Q35 20 35 28 Z" fill="#F5A623" />
      {/* Parchment trim collar */}
      <path d="M14 29 Q22 34 30 29" stroke="#F5A623" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

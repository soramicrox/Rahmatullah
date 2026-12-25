import type {FactionId} from './isoData';

export type BannerSymbolId =
  | 'crown'
  | 'lion'
  | 'fleur'
  | 'crescent'
  | 'eagle'
  | 'maltese'
  | 'templar'
  | 'stag'
  | 'dragon'
  | 'tower'
  | 'skull'
  | 'tree';

export const BANNER_CATALOG: ReadonlyArray<{
  id: BannerSymbolId;
  label: string;
  defaultColor: string;
  symbolColor: string;
}> = [
  {id: 'crown', label: 'Crown', defaultColor: '#1E3A70', symbolColor: '#F5C84C'},
  {id: 'lion', label: 'Lion', defaultColor: '#8B1E1E', symbolColor: '#F5EFE0'},
  {id: 'fleur', label: 'Fleur-de-lis', defaultColor: '#1F3B68', symbolColor: '#F3EEE0'},
  {id: 'crescent', label: 'Crescent', defaultColor: '#1E5631', symbolColor: '#F5EFE0'},
  {id: 'eagle', label: 'Eagle', defaultColor: '#D4A017', symbolColor: '#1A140C'},
  {id: 'maltese', label: 'Maltese Cross', defaultColor: '#56295E', symbolColor: '#F5EFE0'},
  {id: 'templar', label: 'Templar Cross', defaultColor: '#D8CFC0', symbolColor: '#8E1D1D'},
  {id: 'stag', label: 'Stag', defaultColor: '#1E462C', symbolColor: '#F2ECE0'},
  {id: 'dragon', label: 'Dragon', defaultColor: '#7F1D1D', symbolColor: '#F3BE47'},
  {id: 'tower', label: 'Tower', defaultColor: '#1E4074', symbolColor: '#F3EFE4'},
  {id: 'skull', label: 'Skull', defaultColor: '#1C1B19', symbolColor: '#EDE6D4'},
  {id: 'tree', label: 'Tree', defaultColor: '#1F4D2A', symbolColor: '#EDE8DC'},
] as const;

export const BANNER_COLORS: ReadonlyArray<{hex: string; name: string}> = [
  {hex: '#1E3A70', name: 'Royal Navy'},
  {hex: '#8B1E1E', name: 'Crimson'},
  {hex: '#1E5631', name: 'Emerald'},
  {hex: '#B8860B', name: 'Imperial Gold'},
  {hex: '#56295E', name: 'Royal Purple'},
  {hex: '#1C1B19', name: 'Obsidian'},
  {hex: '#0F626E', name: 'Desert Teal'},
  {hex: '#6C4B2C', name: 'Bronze'},
] as const;

export type KingdomCardId =
  | 'royal_empire'
  | 'holy_order'
  | 'sultanate'
  | 'desert_khanate'
  | 'merchant_guild';

export interface KingdomCardDef {
  id: KingdomCardId;
  engineFactionId: FactionId;
  name: string;
  motto: string;
  bannerSymbol: BannerSymbolId | 'camel' | 'scales';
  bannerColor: string;
  symbolColor: string;
  accentTop: string;
  accentBottom: string;
  lore: string;
  features: [string, string, string];
  headgear: 'crown' | 'helmet' | 'turban' | 'wrap' | 'hood';
  cloakHex: string;
}

export const FIVE_KINGDOMS: readonly KingdomCardDef[] = [
  {
    id: 'royal_empire',
    engineFactionId: 'aurelian',
    name: 'Royal Empire',
    motto: 'The Crown Endures',
    bannerSymbol: 'crown',
    bannerColor: '#1E3A70',
    symbolColor: '#F5C84C',
    accentTop: '#31548C',
    accentBottom: '#132442',
    lore: 'A mighty empire, ruled by the royal house. With a strong army, vast resources, and noble legitimacy, the Empire expands its dominion across the desert lands.',
    features: ['Strong Economy', 'Elite Royal Army', 'Advanced Architecture'],
    headgear: 'crown',
    cloakHex: '#1C366B',
  },
  {
    id: 'holy_order',
    engineFactionId: 'ironcrest',
    name: 'Holy Order',
    motto: 'Steel & Sacred Oath',
    bannerSymbol: 'eagle',
    bannerColor: '#E0D6C4',
    symbolColor: '#1D1812',
    accentTop: '#5E5346',
    accentBottom: '#2B241C',
    lore: 'Disciplined warden knights sworn to hold every mountain pass and bastion. Their heavy masonry and armored vanguard shatter any siege.',
    features: ['Fortified Masonry', 'Armored Vanguard', 'Resilient Keep'],
    headgear: 'helmet',
    cloakHex: '#EFE8D8',
  },
  {
    id: 'sultanate',
    engineFactionId: 'verdant',
    name: 'Sultanate',
    motto: 'Grace of the Oasis',
    bannerSymbol: 'crescent',
    bannerColor: '#1C532E',
    symbolColor: '#F2E5B8',
    accentTop: '#2E6A44',
    accentBottom: '#112E1D',
    lore: 'Masters of desert waterworks, orchards, and swift cavalry. Where others see barren dunes, the Sultanate raises flourishing cities.',
    features: ['Oasis Prosperity', 'Swift Desert Bowmen', 'Rapid Growth'],
    headgear: 'turban',
    cloakHex: '#1B5A32',
  },
  {
    id: 'desert_khanate',
    engineFactionId: 'ashen',
    name: 'Desert Khanate',
    motto: 'Fury of the Dunes',
    bannerSymbol: 'camel',
    bannerColor: '#8B221B',
    symbolColor: '#F4E5C8',
    accentTop: '#8C3228',
    accentBottom: '#3D1410',
    lore: 'Relentless raiders hardened by sun and fire. Their warbands strike fast from hidden camps and crush walls under blazing siege engines.',
    features: ['Fierce Raiders', 'Flame & Siege Focus', 'Aggressive Start'],
    headgear: 'wrap',
    cloakHex: '#8E2119',
  },
  {
    id: 'merchant_guild',
    engineFactionId: 'aurelian',
    name: 'The Merchant Guild',
    motto: 'Coin Rules Empires',
    bannerSymbol: 'scales',
    bannerColor: '#4E2A69',
    symbolColor: '#F4C852',
    accentTop: '#6A3D82',
    accentBottom: '#2B163A',
    lore: 'Wealthy syndicate lords who command trade caravans and hire legions of veteran mercenaries. Their vaults turn gold straight into victory.',
    features: ['Golden Market Rates', 'Mercenary Mastery', 'Rich Treasury'],
    headgear: 'hood',
    cloakHex: '#25202E',
  },
] as const;

export function getKingdomById(id: KingdomCardId): KingdomCardDef {
  return FIVE_KINGDOMS.find((k) => k.id === id) ?? FIVE_KINGDOMS[0];
}

export function getKingdomByFactionId(factionId: FactionId): KingdomCardDef {
  return FIVE_KINGDOMS.find((k) => k.engineFactionId === factionId) ?? FIVE_KINGDOMS[0];
}

/** Crisp SVG Heraldic Symbol Paths centered around (32, 34) in a 64×80 viewBox */
function HeraldicGlyph({symbol, color}: {symbol: BannerSymbolId | 'camel' | 'scales'; color: string}) {
  switch (symbol) {
    case 'crown':
      return (
        <g fill={color} stroke="#2C1A06" strokeWidth="1.2" strokeLinejoin="round">
          <path d="M16 42 L13 24 L23 31 L32 19 L41 31 L51 24 L48 42 Z" />
          <rect x="16" y="43" width="32" height="5" rx="1.2" />
          <circle cx="13" cy="23" r="2.2" />
          <circle cx="32" cy="17.5" r="2.5" />
          <circle cx="51" cy="23" r="2.2" />
          <circle cx="24" cy="45.5" r="1.2" fill="#2C1A06" />
          <circle cx="32" cy="45.5" r="1.4" fill="#A6251C" />
          <circle cx="40" cy="45.5" r="1.2" fill="#2C1A06" />
        </g>
      );
    case 'lion':
      return (
        <g fill={color} stroke="rgba(0,0,0,0.28)" strokeWidth="0.8">
          <path d="M24 20 C27 16 35 16 37 21 C40 20 43 22 41 26 C44 28 43 32 39 33 C42 36 41 42 38 47 L43 51 L38 52 L34 45 L30 52 L25 51 L29 45 C24 44 20 40 20 35 C20 32 22 29 25 28 C21 26 21 22 24 20 Z" />
          <path d="M39 27 C46 25 49 32 45 38 C43 41 44 43 47 44 C43 46 39 42 40 37 C42 33 41 30 39 27 Z" />
          <circle cx="31" cy="23" r="1.3" fill="#2C1A06" />
        </g>
      );
    case 'fleur':
      return (
        <g fill={color} stroke="rgba(0,0,0,0.25)" strokeWidth="0.8">
          <path d="M32 16 C36 22 38 28 34 36 L30 36 C26 28 28 22 32 16 Z" />
          <path d="M30 36 C22 34 16 28 19 23 C22 20 27 25 29 33 Z" />
          <path d="M34 36 C42 34 48 28 45 23 C42 20 37 25 35 33 Z" />
          <rect x="20" y="36" width="24" height="4" rx="1.5" />
          <path d="M29 40 L26 49 L32 52 L38 49 L35 40 Z" />
        </g>
      );
    case 'crescent':
      return (
        <g fill={color}>
          <path d="M38 19 A15 15 0 1 0 38 49 A11.5 11.5 0 1 1 38 19 Z" />
          <path d="M40 28 L41.7 32.3 L46.2 32.6 L42.8 35.6 L43.9 40 L40 37.6 L36.1 40 L37.2 35.6 L33.8 32.6 L38.3 32.3 Z" opacity="0.92" />
        </g>
      );
    case 'eagle':
      return (
        <g fill={color}>
          <path d="M32 17 L36 20 L34 25 L48 20 L52 28 L45 30 L49 35 L39 36 L36 42 L43 49 L37 51 L32 45 L27 51 L21 49 L28 42 L25 36 L15 35 L19 30 L12 28 L16 20 L30 25 L28 20 Z" />
          <circle cx="32" cy="21" r="1.3" fill="#F5EFE0" opacity="0.4" />
        </g>
      );
    case 'maltese':
      return (
        <g fill={color}>
          <path d="M32 32 L22 17 L32 21 L42 17 Z" />
          <path d="M32 32 L47 22 L43 32 L47 42 Z" />
          <path d="M32 32 L42 47 L32 43 L22 47 Z" />
          <path d="M32 32 L17 42 L21 32 L17 22 Z" />
        </g>
      );
    case 'templar':
      return (
        <g fill={color}>
          <path d="M26 17 H38 L36 29 H47 V41 L36 39 V51 H28 V39 L17 41 V29 H28 Z" />
        </g>
      );
    case 'stag':
      return (
        <g fill={color} stroke={color} strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M26 30 L21 20 M21 20 L16 17 M21 20 L23 14 M24 25 L17 23" fill="none" strokeWidth="2.1" />
          <path d="M38 30 L43 20 M43 20 L48 17 M43 20 L41 14 M40 25 L47 23" fill="none" strokeWidth="2.1" />
          <path d="M25 29 L39 29 L37 42 L32 51 L27 42 Z" />
          <circle cx="29" cy="36" r="1.2" fill="#13261A" stroke="none" />
          <circle cx="35" cy="36" r="1.2" fill="#13261A" stroke="none" />
        </g>
      );
    case 'dragon':
      return (
        <g fill={color} stroke="#2E0808" strokeWidth="0.9">
          <path d="M23 19 L31 15 L36 22 L30 26 L44 26 L49 34 L41 37 L42 46 L35 51 L29 45 L25 49 L22 41 L27 36 L19 32 L25 27 Z" />
          <path d="M36 28 L46 21 L44 30 Z" opacity="0.9" />
          <circle cx="28" cy="21" r="1.4" fill="#2E0808" />
        </g>
      );
    case 'tower':
      return (
        <g fill={color} stroke="rgba(0,0,0,0.28)" strokeWidth="0.9">
          <path d="M20 18 H25 V23 H29 V18 H35 V23 H39 V18 H44 V27 L41 29 V49 H23 V29 L20 27 Z" />
          <rect x="29" y="38" width="6" height="11" rx="3" fill="#12284A" />
          <rect x="26" y="29" width="3" height="5" fill="#12284A" />
          <rect x="35" y="29" width="3" height="5" fill="#12284A" />
        </g>
      );
    case 'skull':
      return (
        <g fill={color}>
          <path d="M18 46 L46 32 M46 46 L18 32" stroke={color} strokeWidth="3.6" strokeLinecap="round" />
          <path d="M21 28 C21 19 43 19 43 28 C43 34 39 36 39 40 H25 C25 36 21 34 21 28 Z" />
          <circle cx="27" cy="29" r="3" fill="#151412" />
          <circle cx="37" cy="29" r="3" fill="#151412" />
          <path d="M31 33 L32 36 L33 33 Z" fill="#151412" />
          <rect x="28" y="38" width="1.6" height="3" fill="#151412" />
          <rect x="31.2" y="38" width="1.6" height="3" fill="#151412" />
          <rect x="34.4" y="38" width="1.6" height="3" fill="#151412" />
        </g>
      );
    case 'tree':
      return (
        <g fill={color}>
          <rect x="29.5" y="38" width="5" height="12" rx="1" />
          <path d="M24 51 Q32 46 40 51 Z" />
          <circle cx="32" cy="24" r="7.5" />
          <circle cx="24" cy="30" r="6.5" />
          <circle cx="40" cy="30" r="6.5" />
          <circle cx="26" cy="22" r="4.8" />
          <circle cx="38" cy="22" r="4.8" />
          <circle cx="32" cy="32" r="6.5" />
        </g>
      );
    case 'camel':
      return (
        <g fill={color} stroke="rgba(0,0,0,0.25)" strokeWidth="0.7">
          <path d="M16 47 V35 C16 31 19 29 22 30 C24 25 29 24 31 28 C33 23 39 23 41 29 L46 27 L49 23 L52 24 L50 28 C48 31 45 34 44 37 V47 H40 V38 H37 V47 H34 V38 H25 V47 H22 V38 H19 V47 Z" />
        </g>
      );
    case 'scales':
      return (
        <g fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M32 18 V49 M24 49 H40" />
          <path d="M16 25 H48" />
          <path d="M19 25 L14 36 H24 Z" strokeWidth="1.8" />
          <path d="M45 25 L40 36 H50 Z" strokeWidth="1.8" />
          <path d="M14 36 A5 4 0 0 0 24 36 Z" fill={color} />
          <path d="M40 36 A5 4 0 0 0 50 36 Z" fill={color} />
          <circle cx="32" cy="18" r="2.5" fill={color} />
        </g>
      );
  }
}

/** Hanging Swallowtail Heraldic Banner (used in Create Profile 6x2 grid & large live Preview) */
export function HeraldicBannerSvg({
  symbol,
  colorHex,
  symbolColor,
  className = 'h-16 w-12',
  detailed = false,
}: {
  symbol: BannerSymbolId | 'camel' | 'scales';
  colorHex: string;
  symbolColor?: string;
  className?: string;
  detailed?: boolean;
}) {
  const autoSym =
    symbolColor ??
    (colorHex.toLowerCase() === '#d4a017' || colorHex.toLowerCase() === '#e0d6c4' || colorHex.toLowerCase() === '#d8cfc0'
      ? '#1D160F'
      : colorHex.toLowerCase() === '#1e3a70' && symbol === 'crown'
        ? '#F5C84C'
        : '#F4EDE0');
  const gradId = `bgrad-${symbol}-${colorHex.replace('#', '')}-${detailed ? 'd' : 's'}`;

  return (
    <svg viewBox="0 0 64 88" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="rgba(0,0,0,0.28)" />
          <stop offset="28%" stopColor="rgba(255,255,255,0.12)" />
          <stop offset="72%" stopColor="rgba(0,0,0,0.06)" />
          <stop offset="100%" stopColor="rgba(0,0,0,0.34)" />
        </linearGradient>
      </defs>
      {/* Crossbar Pole */}
      <rect x="3" y="4" width="58" height="4.5" rx="2" fill="#B68A3E" stroke="#3D260A" strokeWidth="1" />
      <circle cx="4" cy="6.2" r="3" fill="#F0C764" stroke="#3D260A" strokeWidth="0.9" />
      <circle cx="60" cy="6.2" r="3" fill="#F0C764" stroke="#3D260A" strokeWidth="0.9" />
      {detailed && (
        <path d="M29 0 L32 4 L35 0 Z" fill="#F0C764" stroke="#3D260A" strokeWidth="0.8" />
      )}
      {/* Banner Cloth */}
      <path
        d="M10 8.5 H54 V62 L32 79 L10 62 Z"
        fill={colorHex}
        stroke="#C99A44"
        strokeWidth={detailed ? '2.6' : '2'}
      />
      <path d="M10 8.5 H54 V62 L32 79 L10 62 Z" fill={`url(#${gradId})`} />
      {/* Inner Gold Stitch Border */}
      <path
        d="M14.5 12 H49.5 V59.5 L32 73.5 L14.5 59.5 Z"
        fill="none"
        stroke="#E9C36B"
        strokeOpacity="0.65"
        strokeWidth="1.2"
        strokeDasharray={detailed ? '3 1.5' : undefined}
      />
      {/* Fringe dots on detailed preview */}
      {detailed && (
        <path
          d="M12 63 L14 68 L17 67 L20 72 L24 72 L28 77 L32 82 L36 77 L40 72 L44 72 L47 67 L50 68 L52 63"
          fill="none"
          stroke="#DFB354"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      )}
      <HeraldicGlyph symbol={symbol} color={autoSym} />
    </svg>
  );
}

/** Compact Heraldic Shield Badge (used in Skirmish Setup Player 1..8 rows) */
export function BannerShieldSvg({
  symbol,
  colorHex,
  symbolColor,
  className = 'h-7 w-6',
  disabled = false,
}: {
  symbol: BannerSymbolId | 'camel' | 'scales';
  colorHex: string;
  symbolColor?: string;
  className?: string;
  disabled?: boolean;
}) {
  if (disabled) {
    return (
      <svg viewBox="0 0 64 72" className={className} aria-hidden="true">
        <path
          d="M8 6 H56 V36 C56 54 42 64 32 69 C22 64 8 54 8 36 Z"
          fill="#9E8B6C"
          fillOpacity="0.45"
          stroke="#756146"
          strokeWidth="2.5"
        />
      </svg>
    );
  }
  const autoSym =
    symbolColor ??
    (colorHex.toLowerCase() === '#e0d6c4' || colorHex.toLowerCase() === '#d4a017'
      ? '#1D160F'
      : '#F5EFE0');
  return (
    <svg viewBox="0 0 64 72" className={className} aria-hidden="true">
      <path
        d="M8 6 H56 V36 C56 54 42 64 32 69 C22 64 8 54 8 36 Z"
        fill={colorHex}
        stroke="#D4A64A"
        strokeWidth="3.2"
      />
      <g transform="translate(0, -1) scale(0.96) translate(1.3, 0)">
        <HeraldicGlyph symbol={symbol} color={autoSym} />
      </g>
    </svg>
  );
}

/** Tasteful Illustrated-Style Medieval Commander Card Portrait (for the 5 Factions in Lord Selection) */
export function LordCardPortraitSvg({
  kingdom,
  className = 'h-full w-full',
}: {
  kingdom: KingdomCardDef;
  className?: string;
}) {
  const gId = `lp-${kingdom.id}`;
  return (
    <svg viewBox="0 0 120 148" className={className} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={`${gId}-bg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={kingdom.accentTop} />
          <stop offset="68%" stopColor={kingdom.accentBottom} />
          <stop offset="100%" stopColor="#0E0A07" />
        </linearGradient>
        <radialGradient id={`${gId}-glow`} cx="50%" cy="32%" r="46%">
          <stop offset="0%" stopColor="#FFE6A8" stopOpacity="0.28" />
          <stop offset="100%" stopColor="transparent" />
        </radialGradient>
        <linearGradient id={`${gId}-steel`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#D7DEE6" />
          <stop offset="50%" stopColor="#7C8592" />
          <stop offset="100%" stopColor="#2F343D" />
        </linearGradient>
        <linearGradient id={`${gId}-gold`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FCE49C" />
          <stop offset="55%" stopColor="#D49A2A" />
          <stop offset="100%" stopColor="#7A4C08" />
        </linearGradient>
      </defs>
      {/* Background gradient & subtle light halo */}
      <rect width="120" height="148" fill={`url(#${gId}-bg)`} />
      <rect width="120" height="148" fill={`url(#${gId}-glow)`} />
      {/* Subtle architectural arch hint behind portrait */}
      <path d="M12 148 V48 C12 20 108 20 108 48 V148" fill="none" stroke="#F4D382" strokeOpacity="0.14" strokeWidth="2" />

      {/* Shoulders & Armored Cloak */}
      <path
        d="M8 148 L18 108 C24 94 38 89 60 89 C82 89 96 94 102 108 L112 148 Z"
        fill={kingdom.cloakHex}
        stroke="#0E0A07"
        strokeWidth="1.5"
      />
      {/* Mail / Pauldrons */}
      <path
        d="M24 106 C34 94 86 94 96 106 L102 148 H18 Z"
        fill={`url(#${gId}-steel)`}
        opacity="0.72"
      />
      {/* Cloak sash & gold trim */}
      <path d="M36 92 L58 148 H74 L84 92 Z" fill={kingdom.cloakHex} />
      <path d="M36 92 L58 148 M84 92 L74 148" stroke="#E5B958" strokeWidth="2" strokeOpacity="0.82" />
      <circle cx="60" cy="108" r="6" fill={`url(#${gId}-gold)`} stroke="#3D2406" strokeWidth="1.2" />

      {/* Neck & Face */}
      <rect x="51" y="75" width="18" height="20" rx="5" fill="#C48F68" />
      <path d="M41 52 C41 38 79 38 79 52 V67 C79 81 69 89 60 89 C51 89 41 81 41 67 Z" fill="#DDA980" stroke="#4D2E16" strokeWidth="1" />
      {/* Noble Beard & Facial Shading */}
      <path d="M42 64 C44 79 52 88 60 88 C68 88 76 79 78 64 C74 71 67 74 60 74 C53 74 46 71 42 64 Z" fill="#2A1C12" />
      <path d="M51 66 C54 63 66 63 69 66" fill="none" stroke="#2A1C12" strokeWidth="3.2" strokeLinecap="round" />
      {/* Eyes & Brow */}
      <path d="M47 56 H55 M65 56 H73" stroke="#23170F" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="51" cy="59.5" r="1.6" fill="#1C120B" />
      <circle cx="69" cy="59.5" r="1.6" fill="#1C120B" />
      <path d="M60 58 V65 L57 66.5" fill="none" stroke="#9B6743" strokeWidth="1.3" strokeLinecap="round" />

      {/* Distinct Headgear per Faction */}
      {kingdom.headgear === 'crown' && (
        <g>
          <path d="M36 47 C36 28 84 28 84 47 V52 H36 Z" fill="#1B3669" stroke="#C99A44" strokeWidth="1" />
          <path
            d="M36 44 L34 26 L46 34 L60 18 L74 34 L86 26 L84 44 Z"
            fill={`url(#${gId}-gold)`}
            stroke="#442907"
            strokeWidth="1.2"
          />
          <circle cx="60" cy="39" r="3" fill="#B5211D" stroke="#442907" strokeWidth="0.7" />
        </g>
      )}
      {kingdom.headgear === 'helmet' && (
        <g>
          <path d="M37 52 C37 22 83 22 83 52 L85 68 H78 L76 50 H44 L42 68 H35 Z" fill={`url(#${gId}-steel)`} stroke="#232830" strokeWidth="1.2" />
          <path d="M60 22 V50" stroke="#E5B958" strokeWidth="3.2" />
          <path d="M39 48 H81" stroke="#E5B958" strokeWidth="2.4" />
          <rect x="58" y="48" width="4" height="15" rx="1" fill="#9FA8B5" stroke="#232830" strokeWidth="0.8" />
        </g>
      )}
      {kingdom.headgear === 'turban' && (
        <g>
          <path d="M29 46 C29 19 91 19 91 46 C91 55 83 58 78 52 H42 C37 58 29 55 29 46 Z" fill="#EFE8D4" stroke="#8C7B5C" strokeWidth="1.2" />
          <path d="M32 39 Q60 28 88 39 M31 46 Q60 36 89 46" fill="none" stroke="#C6B592" strokeWidth="1.8" />
          <circle cx="60" cy="33" r="4.8" fill="#1C5B33" stroke="#E5B958" strokeWidth="1.5" />
          <path d="M60 28 L63 18 L66 28 Z" fill="#F2EAD4" />
        </g>
      )}
      {kingdom.headgear === 'wrap' && (
        <g>
          <path d="M30 47 C30 22 90 22 90 47 L88 58 H79 C76 48 44 48 41 58 H32 Z" fill="#8C231B" stroke="#3D100C" strokeWidth="1.2" />
          <path d="M32 38 Q60 26 88 38 M34 45 Q60 35 86 45" fill="none" stroke="#E5B958" strokeWidth="2" strokeOpacity="0.8" />
          <circle cx="60" cy="40" r="3.6" fill="#E5B958" stroke="#442907" strokeWidth="0.8" />
        </g>
      )}
      {kingdom.headgear === 'hood' && (
        <g>
          <path d="M26 98 L35 34 C41 18 79 18 85 34 L94 98 L81 94 L77 48 C70 40 50 40 43 48 L39 94 Z" fill="#1F1B29" stroke="#C99A44" strokeWidth="1.2" />
          <path d="M40 44 Q60 28 80 44" fill="none" stroke="#D9A944" strokeWidth="1.5" strokeOpacity="0.7" />
        </g>
      )}
    </svg>
  );
}

/** Ornate Gold Corner Filigree SVG Overlay */
export function CornerOrnaments({className = ''}: {className?: string}) {
  const cornerPath =
    'M2 2 H40 L34 8 H14 C10 8 8 10 8 14 V34 L2 40 Z M12 12 C22 12 24 20 18 24 C14 27 11 22 15 19 M12 12 C12 22 20 24 24 18';
  return (
    <div className={`pointer-events-none absolute inset-0 z-20 overflow-hidden ${className}`} aria-hidden="true">
      <svg viewBox="0 0 48 48" className="absolute left-0 top-0 h-9 w-9 sm:h-12 sm:w-12">
        <path d={cornerPath} fill="#D8A748" stroke="#3D260A" strokeWidth="1.2" fillOpacity="0.92" />
        <circle cx="10" cy="10" r="2.2" fill="#FFF0B2" />
      </svg>
      <svg viewBox="0 0 48 48" className="absolute right-0 top-0 h-9 w-9 -scale-x-100 sm:h-12 sm:w-12">
        <path d={cornerPath} fill="#D8A748" stroke="#3D260A" strokeWidth="1.2" fillOpacity="0.92" />
        <circle cx="10" cy="10" r="2.2" fill="#FFF0B2" />
      </svg>
      <svg viewBox="0 0 48 48" className="absolute bottom-0 left-0 h-9 w-9 -scale-y-100 sm:h-12 sm:w-12">
        <path d={cornerPath} fill="#D8A748" stroke="#3D260A" strokeWidth="1.2" fillOpacity="0.92" />
        <circle cx="10" cy="10" r="2.2" fill="#FFF0B2" />
      </svg>
      <svg viewBox="0 0 48 48" className="absolute bottom-0 right-0 h-9 w-9 -scale-x-100 -scale-y-100 sm:h-12 sm:w-12">
        <path d={cornerPath} fill="#D8A748" stroke="#3D260A" strokeWidth="1.2" fillOpacity="0.92" />
        <circle cx="10" cy="10" r="2.2" fill="#FFF0B2" />
      </svg>
    </div>
  );
}

/** Ornate Golden Carved Title Logo: "EMPIRE of CROWNS" + Citadel Skyline + Crown */
export function EmpireTitleLogo({
  subtitle,
  compact = false,
  className = '',
}: {
  subtitle?: string;
  compact?: boolean;
  className?: string;
}) {
  return (
    <div className={`relative flex flex-col items-center select-none ${className}`}>
      <svg
        viewBox="0 0 380 154"
        className={compact ? 'h-14 w-auto sm:h-20' : 'h-20 w-auto sm:h-28 md:h-32'}
        role="img"
        aria-label="Empire of Crowns"
      >
        <defs>
          <linearGradient id="eoc-logo-gold" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFF5C2" />
            <stop offset="38%" stopColor="#F5C04B" />
            <stop offset="72%" stopColor="#C9881B" />
            <stop offset="100%" stopColor="#7C4B09" />
          </linearGradient>
          <linearGradient id="eoc-sky-sil" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3B2E1E" />
            <stop offset="100%" stopColor="#120C06" />
          </linearGradient>
          <filter id="eoc-shadow" x="-10%" y="-10%" width="120%" height="130%">
            <feDropShadow dx="0" dy="3" stdDeviation="2.8" floodColor="#090502" floodOpacity="0.9" />
          </filter>
        </defs>

        {/* Distant Fortress Skyline Silhouette */}
        <path
          d="M52 72 L52 56 L62 56 L62 49 L70 49 L70 55 L86 55 L86 42 L95 36 L104 42 L104 55 L118 55 L118 46 L132 46 L132 52 L146 52 L146 39 L154 39 L154 28 L162 28 L162 42 L218 42 L218 28 L226 28 L226 39 L236 39 L236 52 L252 52 L252 44 L268 44 L268 55 L284 55 L284 37 L294 31 L304 37 L304 55 L318 55 L318 49 L328 49 L328 72 Z"
          fill="url(#eoc-sky-sil)"
          opacity="0.9"
        />

        {/* Golden Crown Crest */}
        <g transform="translate(158, 6)" filter="url(#eoc-shadow)">
          <path
            d="M8 31 L3 10 L17 20 L32 3 L47 20 L61 10 L56 31 Z"
            fill="url(#eoc-logo-gold)"
            stroke="#2B1904"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <rect x="8" y="32" width="48" height="6" rx="2" fill="url(#eoc-logo-gold)" stroke="#2B1904" strokeWidth="1.6" />
          <circle cx="3" cy="8.5" r="3" fill="#FFE898" stroke="#2B1904" strokeWidth="1.2" />
          <circle cx="32" cy="3" r="3.4" fill="#FFE898" stroke="#2B1904" strokeWidth="1.2" />
          <circle cx="61" cy="8.5" r="3" fill="#FFE898" stroke="#2B1904" strokeWidth="1.2" />
          <circle cx="32" cy="35" r="2.2" fill="#B5221C" />
          <circle cx="20" cy="35" r="1.6" fill="#234F99" />
          <circle cx="44" cy="35" r="1.6" fill="#234F99" />
        </g>

        {/* Horizontal Bronze Divider Wings */}
        <path d="M18 82 H362 L374 85 L362 88 H18 L6 85 Z" fill="#2B1C0E" stroke="#C99A44" strokeWidth="1.4" />

        {/* Carved Gold Text: EMPIRE of */}
        <text
          x="190"
          y="78"
          textAnchor="middle"
          fill="url(#eoc-logo-gold)"
          stroke="#251404"
          strokeWidth="4.2"
          paintOrder="stroke"
          filter="url(#eoc-shadow)"
          style={{fontFamily: "'Cinzel', Georgia, serif", fontSize: '42px', fontWeight: 800, letterSpacing: '3px'}}
        >
          EMPIRE <tspan fontStyle="italic" fontSize="29" fontWeight="700">of</tspan>
        </text>

        {/* Carved Gold Text: CROWNS */}
        <text
          x="190"
          y="130"
          textAnchor="middle"
          fill="url(#eoc-logo-gold)"
          stroke="#251404"
          strokeWidth="5"
          paintOrder="stroke"
          filter="url(#eoc-shadow)"
          style={{fontFamily: "'Cinzel', Georgia, serif", fontSize: '56px', fontWeight: 800, letterSpacing: '4px'}}
        >
          CROWNS
        </text>

        {/* Bottom Crest Diamond Finial */}
        <path d="M118 138 H262 L248 142 H200 L190 152 L180 142 H132 Z" fill="url(#eoc-logo-gold)" stroke="#2B1904" strokeWidth="1.4" />
      </svg>

      {subtitle && (
        <div className="eoc-ribbon-dark -mt-1.5 rounded-full px-4 py-0.5 sm:px-5 sm:py-1">
          <p className="eoc-font-display text-[9px] font-bold tracking-[0.2em] text-[#F5D88D] sm:text-[11px]">
            {subtitle}
          </p>
        </div>
      )}
    </div>
  );
}

/** Notched Header Plaque ("Select Game Mode", "Create Profile", "Lord Selection", "Map Selection", "Skirmish Setup", "Options") */
export function OrnateHeaderPlaque({
  title,
  dark = false,
  className = '',
}: {
  title: string;
  dark?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`relative inline-flex items-center justify-center rounded-md px-5 py-1 sm:px-8 sm:py-1.5 ${
        dark ? 'eoc-ribbon-dark border-2 border-[#C89D4D]' : 'eoc-gold-plaque'
      } ${className}`}
    >
      <span
        aria-hidden="true"
        className={`absolute -left-2 h-3 w-3 rotate-45 border ${
          dark ? 'border-[#C89D4D] bg-[#1F170F]' : 'border-[#6C4A1D] bg-[#C9A056]'
        }`}
      />
      <span
        aria-hidden="true"
        className={`absolute -right-2 h-3 w-3 rotate-45 border ${
          dark ? 'border-[#C89D4D] bg-[#1F170F]' : 'border-[#6C4A1D] bg-[#C9A056]'
        }`}
      />
      <span
        className={`eoc-font-display text-xs font-extrabold tracking-wide sm:text-lg ${
          dark ? 'text-[#F5DFAA]' : 'text-[#241506]'
        }`}
      >
        {title}
      </span>
    </div>
  );
}

/**
 * Self-contained Atmospheric Desert Citadel Backdrop (100% layered SVG gradients — zero external images!)
 * Captures sunlit desert sky, layered mountain ridges, golden-domed fortress skyline, arched bridge,
 * shimmering river, palm silhouettes, foreground parapet wall & royal navy/gold waving banners.
 */
export function DesertCitadelBackdrop({
  framed = false,
  dim = false,
  variant = 'citadel',
}: {
  framed?: boolean;
  dim?: boolean;
  variant?: 'loading' | 'menu' | 'citadel';
}) {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none" aria-hidden="true">
      <svg
        viewBox="0 0 1440 810"
        className="h-full w-full object-cover"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <linearGradient id="dc-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#355F96" />
            <stop offset="36%" stopColor="#6D97C2" />
            <stop offset="64%" stopColor="#C8B79D" />
            <stop offset="100%" stopColor="#E6C694" />
          </linearGradient>
          <radialGradient id="dc-sun" cx="68%" cy="28%" r="34%">
            <stop offset="0%" stopColor="#FFF7D4" stopOpacity="0.88" />
            <stop offset="45%" stopColor="#F5CF82" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#F5CF82" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="dc-mtn-far" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#92A1B6" />
            <stop offset="100%" stopColor="#BFA88B" />
          </linearGradient>
          <linearGradient id="dc-mtn-mid" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#9E8267" />
            <stop offset="100%" stopColor="#7C5E43" />
          </linearGradient>
          <linearGradient id="dc-stone" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#E4CB9E" />
            <stop offset="55%" stopColor="#C19E6E" />
            <stop offset="100%" stopColor="#8E6C42" />
          </linearGradient>
          <linearGradient id="dc-stone-dark" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#B99667" />
            <stop offset="100%" stopColor="#6E4E2D" />
          </linearGradient>
          <linearGradient id="dc-dome" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFF0A8" />
            <stop offset="42%" stopColor="#E5A931" />
            <stop offset="100%" stopColor="#87540B" />
          </linearGradient>
          <linearGradient id="dc-river" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#467E9E" />
            <stop offset="50%" stopColor="#69A2BA" />
            <stop offset="100%" stopColor="#2B5269" />
          </linearGradient>
          <linearGradient id="dc-parapet" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#B59164" />
            <stop offset="100%" stopColor="#4C351E" />
          </linearGradient>
          <radialGradient id="dc-vignette" cx="50%" cy="48%" r="72%">
            <stop offset="0%" stopColor="rgba(0,0,0,0)" />
            <stop offset="100%" stopColor="rgba(16,10,5,0.52)" />
          </radialGradient>
        </defs>

        {/* Sky & Warm Sun Glow */}
        <rect width="1440" height="810" fill="url(#dc-sky)" />
        <rect width="1440" height="810" fill="url(#dc-sun)" />

        {/* Soft Sunlit Clouds */}
        <g fill="#FFF9EA" opacity="0.58">
          <ellipse cx="260" cy="148" rx="140" ry="26" />
          <ellipse cx="340" cy="134" rx="90" ry="24" />
          <ellipse cx="890" cy="112" rx="125" ry="22" />
          <ellipse cx="1180" cy="160" rx="150" ry="28" />
          <ellipse cx="1270" cy="140" rx="85" ry="22" />
          <ellipse cx="620" cy="186" rx="110" ry="18" opacity="0.5" />
        </g>

        {/* Distant Desert Birds */}
        <g fill="none" stroke="#2F2316" strokeWidth="1.8" strokeLinecap="round" opacity="0.55">
          <path d="M770 165 Q776 158 782 165 Q788 158 794 165" />
          <path d="M812 192 Q816 187 821 192 Q826 187 830 192" />
          <path d="M742 208 Q747 202 752 208 Q757 202 762 208" />
          <path d="M1240 218 Q1246 210 1252 218 Q1258 210 1264 218" />
        </g>

        {/* Far & Mid Mountain Ridges */}
        <path
          d="M0 440 L120 350 L250 385 L390 305 L540 375 L700 295 L860 365 L1030 285 L1210 345 L1350 280 L1440 330 V810 H0 Z"
          fill="url(#dc-mtn-far)"
          opacity="0.72"
        />
        <path
          d="M0 485 L160 405 L310 435 L470 370 L640 420 L800 355 L970 408 L1130 345 L1310 388 L1440 348 V810 H0 Z"
          fill="url(#dc-mtn-mid)"
          opacity="0.55"
        />

        {/* Desert Valley Plain */}
        <path d="M0 510 Q380 465 740 505 T1440 480 V810 H0 Z" fill="#C9A572" />

        {/* GRAND GOLDEN-DOMED CITADEL (Right Skyline, matching all 8 mockups!) */}
        <g transform="translate(690, 145)">
          {/* Outer Citadel Terrace */}
          <path d="M0 385 L20 275 L590 250 L640 385 Z" fill="url(#dc-stone-dark)" />
          {/* Grand Keep Walls */}
          <rect x="82" y="215" width="445" height="175" fill="url(#dc-stone)" stroke="#6D4F2C" strokeWidth="1.5" />
          {/* Crenellations */}
          <path
            d="M82 215 H527 V204 H512 V215 H492 V204 H476 V215 H454 V204 H438 V215 H416 V204 H400 V215 H378 V204 H362 V215 H340 V204 H324 V215 H302 V204 H286 V215 H264 V204 H248 V215 H226 V204 H210 V215 H188 V204 H172 V215 H150 V204 H134 V215 H112 V204 H96 V215 H82 Z"
            fill="#E8CFA0"
          />
          {/* Corner Towers */}
          <rect x="44" y="185" width="66" height="205" fill="url(#dc-stone)" stroke="#6D4F2C" strokeWidth="1.4" />
          <rect x="498" y="175" width="70" height="215" fill="url(#dc-stone)" stroke="#6D4F2C" strokeWidth="1.4" />
          <rect x="148" y="148" width="295" height="110" fill="#DAC092" stroke="#6D4F2C" strokeWidth="1.4" />
          {/* Great Golden Dome */}
          <ellipse cx="322" cy="148" rx="68" ry="62" fill="url(#dc-dome)" stroke="#70440A" strokeWidth="1.5" />
          <path d="M322 72 V88" stroke="#FCE59B" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="322" cy="70" r="4" fill="#FCE59B" />
          {/* Tall Minaret Spire */}
          <rect x="438" y="54" width="24" height="165" fill="url(#dc-stone)" stroke="#6D4F2C" strokeWidth="1.3" />
          <rect x="432" y="92" width="36" height="8" fill="#8C673D" />
          <path d="M438 54 Q450 28 462 54 Z" fill="url(#dc-dome)" />
          <line x1="450" y1="16" x2="450" y2="34" stroke="#FCE59B" strokeWidth="2.5" />
          {/* Secondary Domes & Arches */}
          <ellipse cx="215" cy="150" rx="28" ry="26" fill="#C9A472" stroke="#6D4F2C" strokeWidth="1.2" />
          <path d="M276 390 V318 C276 286 332 286 332 318 V390 Z" fill="#2A1D12" />
          {/* Dark Arched Windows */}
          {[120, 152, 184, 232, 378, 412, 446].map((x) => (
            <rect key={x} x={x} y={248} width="10" height="18" rx="5" fill="#46321D" opacity="0.72" />
          ))}
          {[175, 205, 235, 265, 365, 395].map((x) => (
            <rect key={x} x={x} y={175} width="8" height="14" rx="4" fill="#46321D" opacity="0.6" />
          ))}
          {/* Royal Navy Hanging Banners on Citadel */}
          <g>
            <path d="M180 264 H206 V336 L193 324 L180 336 Z" fill="#1E3A70" stroke="#D7A74A" strokeWidth="1.5" />
            <circle cx="193" cy="296" r="5" fill="#F2C655" opacity="0.85" />
            <path d="M402 256 H428 V328 L415 316 L402 328 Z" fill="#1E3A70" stroke="#D7A74A" strokeWidth="1.5" />
            <circle cx="415" cy="288" r="5" fill="#F2C655" opacity="0.85" />
          </g>
        </g>

        {/* Distant Desert Town Tier (Left/Center) */}
        <g fill="#C9A87B" stroke="#7A5B37" strokeWidth="0.9" opacity="0.88">
          <rect x="60" y="458" width="90" height="82" />
          <rect x="132" y="438" width="68" height="102" />
          <rect x="218" y="468" width="110" height="72" />
          <rect x="348" y="448" width="76" height="92" />
          <rect x="444" y="462" width="128" height="78" />
          <rect x="590" y="452" width="92" height="88" />
        </g>

        {/* Shimmering Oasis River & Stone Arch Bridge */}
        <path d="M520 620 Q820 560 1120 580 L1440 625 V810 H520 Z" fill="url(#dc-river)" />
        <g fill="url(#dc-stone-dark)" stroke="#533A20" strokeWidth="1.5">
          <path d="M540 545 H990 V608 H945 C930 562 840 562 825 608 H710 C695 562 605 562 590 608 H540 Z" />
        </g>
        {/* River Sun Shimmer */}
        <g stroke="#EBF9FF" strokeWidth="2" strokeLinecap="round" opacity="0.38">
          <line x1="760" y1="650" x2="880" y2="650" />
          <line x1="920" y1="680" x2="1050" y2="680" />
          <line x1="690" y1="712" x2="810" y2="712" />
          <line x1="1010" y1="735" x2="1170" y2="735" />
        </g>

        {/* Oasis Palm Trees */}
        {[
          {x: 615, y: 585, s: 1.0},
          {x: 660, y: 602, s: 0.78},
          {x: 1095, y: 558, s: 1.05},
          {x: 1142, y: 575, s: 0.8},
          {x: 1320, y: 585, s: 1.15},
        ].map((p, idx) => (
          <g key={idx} transform={`translate(${p.x}, ${p.y}) scale(${p.s})`}>
            <path d="M0 0 Q-5 -32 2 -68" fill="none" stroke="#5A3C20" strokeWidth="6" strokeLinecap="round" />
            <g fill="#2F5A2A" stroke="#1A3516" strokeWidth="0.9">
              <path d="M2 -68 Q-28 -78 -44 -58 Q-18 -64 2 -62 Z" />
              <path d="M2 -68 Q30 -80 48 -56 Q20 -64 2 -62 Z" />
              <path d="M2 -68 Q-22 -96 -6 -108 Q-4 -84 2 -68 Z" />
              <path d="M2 -68 Q26 -96 42 -88 Q20 -78 2 -68 Z" />
              <path d="M2 -68 Q-36 -56 -40 -34 Q-16 -50 2 -62 Z" />
            </g>
          </g>
        ))}

        {/* Waving Royal Navy Crown Flag (Left or Right accent) */}
        {(variant === 'menu' || variant === 'loading') && (
          <g transform={variant === 'menu' ? 'translate(1250, 92)' : 'translate(34, 170)'}>
            <rect x="0" y="0" width="8" height="440" fill="#4A3219" stroke="#1F1308" strokeWidth="1.2" />
            <circle cx="4" cy="0" r="8" fill="#E6B344" stroke="#3E270B" strokeWidth="1.2" />
            <path
              d="M8 24 Q72 8 136 32 Q180 46 218 22 L202 102 L222 162 Q170 176 112 150 Q62 132 8 158 Z"
              fill="#193366"
              stroke="#D5A645"
              strokeWidth="3"
            />
            <g transform="translate(65, 62) scale(1.1)" fill="#EFC24F" stroke="#2D1C06" strokeWidth="1">
              <path d="M10 34 L4 12 L20 22 L32 6 L44 22 L60 12 L54 34 Z" />
              <rect x="10" y="36" width="44" height="6" rx="1.5" />
            </g>
          </g>
        )}

        {/* Foreground Stone Parapet Wall (bottom grounding matching mockups) */}
        <path
          d="M0 720 H1440 V810 H0 Z"
          fill="url(#dc-parapet)"
          stroke="#3E2914"
          strokeWidth="2"
        />
        <g fill="#C9A576" opacity="0.6">
          {[0, 140, 290, 440, 610, 790, 960, 1120, 1290].map((x) => (
            <rect key={x} x={x} y="720" width="126" height="16" stroke="#53391E" strokeWidth="1" />
          ))}
        </g>

        {/* Subtle warm atmospheric dim for readability behind heavy parchment panels */}
        {dim && <rect width="1440" height="810" fill="rgba(18, 12, 6, 0.34)" />}
        <rect width="1440" height="810" fill="url(#dc-vignette)" />
      </svg>

      {framed && (
        <div className="pointer-events-none absolute inset-0 border-[3px] border-[#C99B48]/90 shadow-[inset_0_0_24px_rgba(0,0,0,0.6)]">
          <CornerOrnaments />
        </div>
      )}
    </div>
  );
}

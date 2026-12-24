import type {AiLordId} from './isoData';

/**
 * Hand-crafted inline SVG portraits for the 6 original AI Lords and the Player Crown crest.
 * Zero external image assets.
 */
export function LordPortraitSvg({
  lordId,
  accentHex = '#F5A623',
  className = 'h-10 w-10',
}: {
  lordId: AiLordId | 'player';
  accentHex?: string;
  className?: string;
}) {
  if (lordId === 'player') {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
        <defs>
          <linearGradient id="pl-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1B3258" />
            <stop offset="100%" stopColor="#0E1C33" />
          </linearGradient>
        </defs>
        <rect width="48" height="48" rx="9" fill="url(#pl-bg)" />
        <rect x="2" y="2" width="44" height="44" rx="7" fill="none" stroke={accentHex} strokeWidth="1.6" />
        {/* Cape & shoulders */}
        <path d="M8 44 Q11 31 24 31 Q37 31 40 44 Z" fill={accentHex} />
        <path d="M12 44 Q15 33 24 33 Q33 33 36 44 Z" fill="#CBD5E1" />
        {/* Helmet/Face */}
        <ellipse cx="24" cy="24" rx="8.5" ry="9" fill="#E8C79F" />
        <path d="M15.5 23 Q24 14 32.5 23 L31 18 Q24 11 17 18 Z" fill="#94A3B8" />
        {/* Crown */}
        <polygon points="15,17 17,9 21,14 24,7 27,14 31,9 33,17" fill="#F5A623" stroke="#78350F" strokeWidth="0.8" />
        {/* Eyes & beard */}
        <circle cx="21" cy="24" r="1.1" fill="#1E293B" />
        <circle cx="27" cy="24" r="1.1" fill="#1E293B" />
        <path d="M17 26 Q24 34 31 26 L29 31 Q24 35 19 31 Z" fill="#3B2A1E" />
      </svg>
    );
  }

  switch (lordId) {
    case 'the_jackal':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect width="48" height="48" rx="9" fill="#3A2818" />
          <rect x="2" y="2" width="44" height="44" rx="7" fill="none" stroke="#D97706" strokeWidth="1.4" />
          <path d="M6 45 Q12 31 24 31 Q36 31 42 45 Z" fill="#78502C" />
          <path d="M11 45 Q18 35 24 35 Q30 35 37 45 Z" fill="#4A321D" />
          {/* Desert hood/headwrap */}
          <path d="M13 22 Q24 6 35 22 L38 35 Q24 38 10 35 Z" fill="#A07549" />
          <ellipse cx="24" cy="24" rx="8" ry="8.5" fill="#C9986B" />
          {/* Face wrap */}
          <path d="M15 26 Q24 22 33 26 L32 34 Q24 36 16 34 Z" fill="#523722" />
          {/* Sly narrow eyes */}
          <path d="M18 22 L22 23.2 M30 22 L26 23.2" stroke="#1C140D" strokeWidth="2" strokeLinecap="round" />
          <circle cx="20.2" cy="22.8" r="1" fill="#FBBF24" />
          <circle cx="27.8" cy="22.8" r="1" fill="#FBBF24" />
        </svg>
      );
    case 'emir_tariq':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect width="48" height="48" rx="9" fill="#133A3A" />
          <rect x="2" y="2" width="44" height="44" rx="7" fill="none" stroke="#14B8A6" strokeWidth="1.4" />
          <path d="M7 45 Q12 31 24 31 Q36 31 41 45 Z" fill="#0F766E" />
          <path d="M14 45 Q24 33 34 45 Z" fill="#FDE68A" />
          <ellipse cx="24" cy="25" rx="8.2" ry="8.5" fill="#C99567" />
          {/* Grand Turban */}
          <path d="M11 21 Q12 8 24 8 Q36 8 37 21 Q24 18 11 21 Z" fill="#F5F0E1" />
          <path d="M14 14 Q24 19 34 14" stroke="#0F766E" strokeWidth="2.5" fill="none" />
          <circle cx="24" cy="13.5" r="2.6" fill="#F59E0B" />
          <path d="M24 9 L24 4" stroke="#FDE68A" strokeWidth="2" strokeLinecap="round" />
          {/* Eyes & sharp beard */}
          <circle cx="20.5" cy="24" r="1.2" fill="#1E293B" />
          <circle cx="27.5" cy="24" r="1.2" fill="#1E293B" />
          <path d="M17 28 Q24 35 31 28 L27 33 Q24 36 21 33 Z" fill="#1E1610" />
        </svg>
      );
    case 'kaelen_mason':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect width="48" height="48" rx="9" fill="#273240" />
          <rect x="2" y="2" width="44" height="44" rx="7" fill="none" stroke="#94A3B8" strokeWidth="1.4" />
          <path d="M6 45 Q11 31 24 31 Q37 31 42 45 Z" fill="#475569" />
          <path d="M14 45 L18 33 L24 38 L30 33 L34 45 Z" fill="#F59E0B" />
          <ellipse cx="24" cy="24" rx="8.6" ry="9" fill="#E3BE96" />
          {/* Architect cap / hood */}
          <path d="M14 19 Q24 9 34 19 L34 14 Q24 8 14 14 Z" fill="#334155" />
          <rect x="14" y="17" width="20" height="3.2" rx="1" fill="#F59E0B" />
          {/* Bushy eyebrows & greying beard */}
          <path d="M18 22.5 H22 M26 22.5 H30" stroke="#475569" strokeWidth="2" strokeLinecap="round" />
          <circle cx="20.5" cy="24.5" r="1.1" fill="#0F172A" />
          <circle cx="27.5" cy="24.5" r="1.1" fill="#0F172A" />
          <path d="M16 28 Q24 37 32 28 Q30 35 24 36 Q18 35 16 28 Z" fill="#94A3B8" />
        </svg>
      );
    case 'lord_vane':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect width="48" height="48" rx="9" fill="#16294B" />
          <rect x="2" y="2" width="44" height="44" rx="7" fill="none" stroke="#3B82F6" strokeWidth="1.4" />
          <path d="M5 45 Q11 30 24 30 Q37 30 43 45 Z" fill="#1D4ED8" />
          <path d="M12 45 L14 33 H34 L36 45 Z" fill="#CBD5E1" />
          {/* Great Steel Helm */}
          <path d="M14 31 V18 Q24 8 34 18 V31 L24 35 Z" fill="#94A3B8" stroke="#334155" strokeWidth="1.2" />
          <path d="M15 22 H33" stroke="#0F172A" strokeWidth="3.2" />
          <path d="M24 14 V33" stroke="#475569" strokeWidth="2" />
          <rect x="21" y="9" width="6" height="4" fill="#F59E0B" />
          <path d="M24 22 L19 22" stroke="#38BDF8" strokeWidth="1.5" />
          <path d="M24 22 L29 22" stroke="#38BDF8" strokeWidth="1.5" />
        </svg>
      );
    case 'lady_valeria':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect width="48" height="48" rx="9" fill="#35184F" />
          <rect x="2" y="2" width="44" height="44" rx="7" fill="none" stroke="#A855F7" strokeWidth="1.4" />
          <path d="M7 45 Q12 31 24 31 Q36 31 41 45 Z" fill="#7E22CE" />
          <path d="M15 45 L24 33 L33 45 Z" fill="#FDE047" />
          {/* Flowing hair */}
          <path d="M13 20 Q24 9 35 20 L37 36 H11 Z" fill="#5B2C16" />
          <ellipse cx="24" cy="24" rx="7.6" ry="8.4" fill="#F2D0B1" />
          {/* Solar Diadem */}
          <polygon points="15,17 20,14 24,8 28,14 33,17 24,15" fill="#FDE047" stroke="#92400E" strokeWidth="0.8" />
          <circle cx="24" cy="13" r="1.8" fill="#A855F7" />
          <circle cx="21" cy="23.5" r="1.1" fill="#1E293B" />
          <circle cx="27" cy="23.5" r="1.1" fill="#1E293B" />
          <path d="M21 28 Q24 30 27 28" stroke="#9F3A3A" strokeWidth="1.3" fill="none" strokeLinecap="round" />
        </svg>
      );
    case 'malakor':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect width="48" height="48" rx="9" fill="#2A0F14" />
          <rect x="2" y="2" width="44" height="44" rx="7" fill="none" stroke="#EF4444" strokeWidth="1.6" />
          <path d="M5 45 Q10 29 24 29 Q38 29 43 45 Z" fill="#7F1D1D" />
          <polygon points="9,34 15,28 21,35" fill="#374151" />
          <polygon points="39,34 33,28 27,35" fill="#374151" />
          {/* Horned Obsidian Helm */}
          <path d="M16 18 L9 7 L18 14 Z" fill="#9CA3AF" />
          <path d="M32 18 L39 7 L30 14 Z" fill="#9CA3AF" />
          <path d="M14 30 V19 Q24 10 34 19 V30 L24 36 Z" fill="#1F2937" stroke="#991B1B" strokeWidth="1.2" />
          {/* Glowing crimson eyes */}
          <polygon points="17,22 22,23.5 18,25" fill="#EF4444" />
          <polygon points="31,22 26,23.5 30,25" fill="#EF4444" />
          <path d="M20 29 H28" stroke="#EF4444" strokeWidth="1.4" />
        </svg>
      );
  }
}

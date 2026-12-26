import type {AiLordId} from './isoData';
import {EXTRACTED_LORD_AVATAR_URLS, EXTRACTED_LORD_PORTRAIT_URLS} from './extractedAssets';

const LORD_LABELS: Record<AiLordId | 'player', string> = {
  player: 'Royal Commander',
  emir_tariq: 'Emir Tariq',
  the_jackal: 'The Jackal',
  kaelen_mason: 'Kaelen',
  lord_vane: 'Lord Vane',
  lady_valeria: 'Sir Valen',
  malakor: 'Malakor',
  baron_vess: 'Baron Vess',
  brother_cain: 'Brother Cain',
  duke_merek: 'Duke Merek',
  matron_sera: 'Lady Sera',
  warden_holt: 'Sir Holt',
  sheik_darin: 'The Shade',
  general_korr: 'Iron Korr',
  abbot_orren: 'Abbot Orren',
  grand_vizier: 'Grand Vizier',
  dread_caldrin: 'King Caldrin',
};

/**
 * Displays the actual extracted painted medieval portraits & compact avatars from the
 * original Empire of Crowns UI designs. Zero generic inline SVG cartoon faces.
 */
export function LordPortraitSvg({
  lordId,
  accentHex = '#C99A44',
  className = 'h-10 w-10',
  variant = 'avatar',
}: {
  lordId: AiLordId | 'player';
  accentHex?: string;
  className?: string;
  variant?: 'avatar' | 'portrait';
}) {
  const src =
    variant === 'portrait'
      ? EXTRACTED_LORD_PORTRAIT_URLS[lordId]
      : EXTRACTED_LORD_AVATAR_URLS[lordId];

  return (
    <img
      src={src}
      alt={LORD_LABELS[lordId]}
      draggable={false}
      loading="lazy"
      decoding="async"
      style={{borderColor: accentHex}}
      className={`block shrink-0 rounded-[4px] border bg-[#140E08] object-cover object-top select-none ${className}`}
    />
  );
}

import type {BuildingType, ExtremePowerId, UnitType} from './isoData';

/**
 * Miniature inline SVG isometric icons for all 19 Stronghold buildings, 10 units & 4 Extreme powers.
 */
export function IsoBuildingIcon({type}: {type: BuildingType}) {
  switch (type) {
    case 'wall':
      return (
        <svg viewBox="0 0 36 30" className="h-6 w-7" aria-hidden="true">
          <polygon points="4,16 18,9 32,16 18,23" fill="#E8D2A6" />
          <polygon points="4,16 18,23 18,29 4,22" fill="#C4A673" />
          <polygon points="18,23 32,16 32,22 18,29" fill="#9E8254" />
          <rect x="8" y="11" width="5" height="4" fill="#F0DFBA" />
          <rect x="16" y="7" width="5" height="4" fill="#F0DFBA" />
          <rect x="24" y="11" width="5" height="4" fill="#F0DFBA" />
        </svg>
      );
    case 'gatehouse':
      return (
        <svg viewBox="0 0 36 30" className="h-6 w-7" aria-hidden="true">
          <polygon points="5,13 18,6 31,13 31,26 18,29 5,26" fill="#DEC492" />
          <polygon points="18,6 31,13 31,26 18,29" fill="#B59663" />
          <path d="M13,27 V18 a5,5 0 0 1 10,0 v9 z" fill="#472E1A" />
          <polygon points="5,13 18,6 31,13 18,19" fill="#F0DFBA" />
        </svg>
      );
    case 'watchtower':
      return (
        <svg viewBox="0 0 36 30" className="h-6 w-7" aria-hidden="true">
          <polygon points="11,9 18,5 25,9 25,26 18,29 11,26" fill="#DFC798" />
          <polygon points="18,5 25,9 25,26 18,29" fill="#B69868" />
          <polygon points="9,8 18,3 27,8 18,13" fill="#F0DFBA" />
          <rect x="15" y="1" width="3" height="6" rx="1" fill="#F5A623" />
        </svg>
      );
    case 'bastion':
      return (
        <svg viewBox="0 0 36 30" className="h-6 w-7" aria-hidden="true">
          <polygon points="6,10 18,4 30,10 30,25 18,29 6,25" fill="#E4CCA0" />
          <polygon points="18,4 30,10 30,25 18,29" fill="#B09060" />
          <polygon points="5,9 18,2 31,9 18,15" fill="#F3E4C4" />
          <rect x="6" y="14" width="24" height="2.5" fill="#F5A623" />
        </svg>
      );
    case 'stockpile':
      return (
        <svg viewBox="0 0 36 30" className="h-6 w-7" aria-hidden="true">
          <polygon points="3,18 18,11 33,18 18,26" fill="#9E7647" />
          <rect x="8" y="13" width="8" height="4.5" fill="#8C5E35" />
          <rect x="18" y="10" width="8" height="6" fill="#A9ACB3" />
          <rect x="13" y="17" width="8" height="4.5" fill="#475569" />
        </svg>
      );
    case 'woodcutter':
      return (
        <svg viewBox="0 0 36 30" className="h-6 w-7" aria-hidden="true">
          <polygon points="6,16 17,10 27,16 27,25 17,28 6,25" fill="#A06B3E" />
          <polygon points="4,16 17,6 29,16 17,18" fill="#6B4423" />
          <rect x="22" y="20" width="9" height="3" rx="1" fill="#8C5E35" />
          <rect x="23" y="17" width="8" height="3" rx="1" fill="#704926" />
        </svg>
      );
    case 'quarry':
      return (
        <svg viewBox="0 0 36 30" className="h-6 w-7" aria-hidden="true">
          <polygon points="4,18 18,12 32,18 18,27" fill="#7D7F85" />
          <polygon points="10,13 18,9 24,13 24,21 18,24 10,21" fill="#BCC0C7" />
          <line x1="25" y1="20" x2="25" y2="6" stroke="#5C3B20" strokeWidth="2.5" />
          <line x1="16" y1="7" x2="27" y2="7" stroke="#8C5E35" strokeWidth="2" />
        </svg>
      );
    case 'ironmine':
      return (
        <svg viewBox="0 0 36 30" className="h-6 w-7" aria-hidden="true">
          <polygon points="4,18 18,11 32,18 18,27" fill="#3B4252" />
          <polygon points="12,16 18,12 24,16 18,21" fill="#1F2937" />
          <path d="M12 18 L18 5 L24 18" fill="none" stroke="#8C5E35" strokeWidth="2.2" />
          <circle cx="22" cy="21" r="2.6" fill="#60A5FA" />
        </svg>
      );
    case 'marketplace':
      return (
        <svg viewBox="0 0 36 30" className="h-6 w-7" aria-hidden="true">
          <polygon points="4,19 18,12 32,19 18,27" fill="#C49A6C" />
          <polygon points="6,14 18,6 30,14 18,19" fill="#DC2626" />
          <path d="M12,11 L12,17 M18,7 L18,18 M24,11 L24,17" stroke="#FEF3C7" strokeWidth="2.4" />
          <circle cx="13" cy="22" r="2.2" fill="#F5A623" />
          <circle cx="23" cy="22" r="2.2" fill="#F5A623" />
        </svg>
      );
    case 'granary':
      return (
        <svg viewBox="0 0 36 30" className="h-6 w-7" aria-hidden="true">
          <polygon points="6,16 18,10 30,16 30,24 18,28 6,24" fill="#9A683B" />
          <polygon points="4,16 18,7 32,16 18,20" fill="#D9B97E" />
          <circle cx="14" cy="21" r="2.6" fill="#EF4444" />
          <circle cx="22" cy="21" r="2.6" fill="#EAB308" />
        </svg>
      );
    case 'orchard':
      return (
        <svg viewBox="0 0 36 30" className="h-6 w-7" aria-hidden="true">
          <polygon points="3,18 18,10 33,18 18,27" fill="#6F9A49" />
          <circle cx="12" cy="14" r="5" fill="#3F7A38" />
          <circle cx="24" cy="14" r="5" fill="#356B2E" />
          <circle cx="11" cy="13" r="1.4" fill="#EF4444" />
          <circle cx="14" cy="15" r="1.3" fill="#EF4444" />
          <circle cx="23" cy="12" r="1.4" fill="#EF4444" />
          <circle cx="26" cy="15" r="1.3" fill="#EF4444" />
        </svg>
      );
    case 'farm':
      return (
        <svg viewBox="0 0 36 30" className="h-6 w-7" aria-hidden="true">
          <polygon points="3,17 18,9 33,17 18,26" fill="#6F9A49" />
          <polygon points="8,16 18,11 28,16 18,22" fill="#E8BD4A" />
          <path d="M11,16 l14,-4 M12,19 l14,-4" stroke="#B68A20" strokeWidth="1.4" />
        </svg>
      );
    case 'windmill':
      return (
        <svg viewBox="0 0 36 30" className="h-6 w-7" aria-hidden="true">
          <polygon points="12,26 15,10 21,10 24,26" fill="#DFC798" />
          <circle cx="18" cy="11" r="2.2" fill="#5C3B20" />
          <path d="M18,11 L10,3 M18,11 L26,3 M18,11 L10,19 M18,11 L26,19" stroke="#F5E6C4" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );
    case 'bakery':
      return (
        <svg viewBox="0 0 36 30" className="h-6 w-7" aria-hidden="true">
          <polygon points="6,16 18,10 30,16 30,26 18,29 6,26" fill="#D9A875" />
          <ellipse cx="18" cy="13" rx="9" ry="5" fill="#B85C38" />
          <path d="M14,26 v-6 a4,4 0 0 1 8,0 v6 z" fill="#F5A623" />
        </svg>
      );
    case 'hovel':
      return (
        <svg viewBox="0 0 36 30" className="h-6 w-7" aria-hidden="true">
          <polygon points="7,15 18,10 29,15 29,25 18,29 7,25" fill="#E3CCA0" />
          <polygon points="5,15 18,7 31,15 18,18" fill="#B57B4C" />
          <rect x="15" y="20" width="6" height="7" fill="#5C3B20" />
        </svg>
      );
    case 'sanctuary':
      return (
        <svg viewBox="0 0 36 30" className="h-6 w-7" aria-hidden="true">
          <polygon points="6,18 18,12 30,18 30,26 18,29 6,26" fill="#EBD8B2" />
          <ellipse cx="18" cy="13" rx="8" ry="8" fill="#F5A623" />
          <circle cx="18" cy="4" r="1.8" fill="#FFE082" />
          <ellipse cx="15" cy="11" rx="2.5" ry="4" fill="#FFD166" fillOpacity="0.65" />
        </svg>
      );
    case 'armory':
      return (
        <svg viewBox="0 0 36 30" className="h-6 w-7" aria-hidden="true">
          <polygon points="4,16 18,9 32,16 32,26 18,29 4,26" fill="#525C6D" />
          <polygon points="18,9 32,16 32,26 18,29" fill="#374151" />
          <polygon points="4,16 18,7 32,16 18,19" fill="#94A3B8" />
          <path d="M12,26 v-7 l6,-3 l6,3 v7 z" fill="#1E293B" />
          <line x1="14" y1="24" x2="22" y2="18" stroke="#F5A623" strokeWidth="1.8" />
          <line x1="22" y1="24" x2="14" y2="18" stroke="#E2E8F0" strokeWidth="1.8" />
        </svg>
      );
    case 'fletcher':
      return (
        <svg viewBox="0 0 36 30" className="h-6 w-7" aria-hidden="true">
          <polygon points="5,16 18,9 30,16 30,26 18,29 5,26" fill="#B58454" />
          <polygon points="4,16 18,6 32,16 18,18" fill="#4D7C3F" />
          <path d="M11,24 Q18,12 11,12" fill="none" stroke="#FDE047" strokeWidth="2" />
          <circle cx="24" cy="21" r="4" fill="#FAF8F3" stroke="#DC2626" strokeWidth="1.5" />
          <circle cx="24" cy="21" r="1.5" fill="#DC2626" />
        </svg>
      );
    case 'poleturner':
      return (
        <svg viewBox="0 0 36 30" className="h-6 w-7" aria-hidden="true">
          <polygon points="5,16 18,9 30,16 30,26 18,29 5,26" fill="#A06B3E" />
          <polygon points="4,16 18,7 32,16 18,19" fill="#784E29" />
          <line x1="10" y1="26" x2="22" y2="10" stroke="#F3E5C5" strokeWidth="2" />
          <line x1="15" y1="27" x2="27" y2="11" stroke="#F3E5C5" strokeWidth="2" />
          <polygon points="24,8 20,10 23,12" fill="#CBD5E1" />
        </svg>
      );
    case 'blacksmith':
      return (
        <svg viewBox="0 0 36 30" className="h-6 w-7" aria-hidden="true">
          <polygon points="5,16 18,9 31,16 31,26 18,29 5,26" fill="#475569" />
          <polygon points="18,9 31,16 31,26 18,29" fill="#1E293B" />
          <path d="M11,27 v-7 a4,4 0 0 1 8,0 v7 z" fill="#F97316" />
          <circle cx="15" cy="22" r="2.2" fill="#FDE047" />
          <rect x="21" y="20" width="8" height="3.5" rx="1" fill="#CBD5E1" />
        </svg>
      );
    case 'barracks':
      return (
        <svg viewBox="0 0 36 30" className="h-6 w-7" aria-hidden="true">
          <polygon points="5,14 18,7 31,14 31,26 18,29 5,26" fill="#D5C29E" />
          <polygon points="4,14 18,5 32,14 18,18" fill="#A62B3A" />
          <path d="M14,27 v-7 h8 v7 z" fill="#472E1A" />
        </svg>
      );
    case 'mercenary':
      return (
        <svg viewBox="0 0 36 30" className="h-6 w-7" aria-hidden="true">
          <polygon points="4,22 18,5 32,22 18,27" fill="#B91C1C" />
          <polygon points="10,22 18,5 26,22" fill="#F59E0B" />
          <polygon points="15,24 18,15 21,24" fill="#291A10" />
          <circle cx="18" cy="4" r="2" fill="#FDE047" />
        </svg>
      );
    case 'workshop':
      return (
        <svg viewBox="0 0 36 30" className="h-6 w-7" aria-hidden="true">
          <polygon points="4,18 18,11 32,18 18,26" fill="#8C6B46" />
          <line x1="9" y1="20" x2="22" y2="8" stroke="#5C3B20" strokeWidth="3" strokeLinecap="round" />
          <circle cx="13" cy="21" r="4" fill="#4A321D" />
          <circle cx="23" cy="21" r="4" fill="#4A321D" />
          <circle cx="23" cy="9" r="3" fill="#B6BAC2" />
        </svg>
      );
  }
}

export function IsoUnitIcon({type}: {type: UnitType}) {
  switch (type) {
    case 'lord':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
          <polygon points="3,18 5,7 9,12 12,5 15,12 19,7 21,18" fill="#F5A623" />
        </svg>
      );
    case 'archer':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
          <path d="M7 3c7 2 11 7 11 9s-4 7-11 9" fill="none" stroke="#C48F52" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="7" y1="3" x2="7" y2="21" stroke="#E5E7EB" strokeWidth="1.2" />
          <line x1="4" y1="12" x2="19" y2="12" stroke="#F5A623" strokeWidth="2" />
        </svg>
      );
    case 'spearman':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
          <line x1="4" y1="20" x2="17" y2="7" stroke="#8C5E35" strokeWidth="2.4" strokeLinecap="round" />
          <polygon points="21,3 14,5 19,10" fill="#CBD5E1" />
        </svg>
      );
    case 'swordsman':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
          <path d="M17 3l4 4-9 9-4-4 9-9z" fill="#CBD5E1" />
          <path d="M6 14l4 4-3 3-4-4 3-3z" fill="#F5A623" />
        </svg>
      );
    case 'knight':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
          <path d="M12 2L4 6v6c0 5 3.5 9 8 10 4.5-1 8-5 8-10V6l-8-4z" fill="#94A3B8" stroke="#F5A623" strokeWidth="1.5" />
          <path d="M12 5v14M7 10h10" stroke="#1E293B" strokeWidth="1.8" />
        </svg>
      );
    case 'desert_bowman':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
          <path d="M6 3c8 3 12 6 12 9s-4 6-12 9" fill="none" stroke="#F59E0B" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="6" y1="3" x2="6" y2="21" stroke="#FEF3C7" strokeWidth="1.2" />
          <line x1="3" y1="12" x2="20" y2="12" stroke="#14B8A6" strokeWidth="2" />
        </svg>
      );
    case 'raider':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
          <path d="M18 3c-2 6-5 10-12 13l3 3c7-3 11-8 11-16h-2z" fill="#E2E8F0" />
          <path d="M5 17l3 3-2 2-3-3 2-2z" fill="#D97706" />
        </svg>
      );
    case 'fire_thrower':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
          <path d="M12 2c2 5 6 7 6 12a6 6 0 1 1-12 0c0-3 2-5 3-7 0 2 2 2 3 0V2z" fill="#F97316" />
          <path d="M12 9c1.5 2.5 3 3.5 3 6a3 3 0 1 1-6 0c0-2 1.5-3.5 3-6z" fill="#FDE047" />
        </svg>
      );
    case 'assassin':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
          <path d="M12 3L4 17l8 4 8-4L12 3z" fill="#1F2937" stroke="#9CA3AF" strokeWidth="1.2" />
          <path d="M8 12h8" stroke="#EF4444" strokeWidth="1.8" />
        </svg>
      );
    case 'catapult':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
          <rect x="4" y="13" width="16" height="4" rx="1" fill="#8C5E35" />
          <line x1="7" y1="14" x2="18" y2="6" stroke="#C48F52" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="18" cy="6" r="2.6" fill="#CBD5E1" />
          <circle cx="7" cy="18" r="2.8" fill="#4A321D" />
          <circle cx="17" cy="18" r="2.8" fill="#4A321D" />
        </svg>
      );
    case 'ram':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
          <polygon points="3,15 8,7 19,7 22,15" fill="#784E29" stroke="#C48F52" strokeWidth="1" />
          <line x1="2" y1="14" x2="21" y2="14" stroke="#E5B94C" strokeWidth="2.5" />
          <circle cx="7" cy="18" r="2.5" fill="#374151" />
          <circle cx="17" cy="18" r="2.5" fill="#374151" />
        </svg>
      );
  }
}

export function ExtremePowerIcon({id}: {id: ExtremePowerId}) {
  switch (id) {
    case 'arrow_volley':
      return (
        <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
          <path d="M4 5l12 12M9 3l12 12M3 10l12 12" stroke="#FDE047" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'boulder_strike':
      return (
        <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
          <circle cx="12" cy="12" r="7" fill="#94A3B8" stroke="#F97316" strokeWidth="2" />
          <circle cx="9.5" cy="9.5" r="2" fill="#E2E8F0" />
        </svg>
      );
    case 'reinforcements':
      return (
        <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
          <path d="M12 3v18M6 9l6-6 6 6" fill="none" stroke="#60A5FA" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="6" y="16" width="12" height="4" rx="1" fill="#60A5FA" />
        </svg>
      );
    case 'field_heal':
      return (
        <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
          <path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6V3z" fill="#34D399" />
        </svg>
      );
  }
}

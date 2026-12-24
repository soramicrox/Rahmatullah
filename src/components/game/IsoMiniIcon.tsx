import type {BuildingType, UnitType} from './isoData';

/**
 * Miniature inline SVG isometric icons for Stronghold-style bottom HUD buttons.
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
          <rect x="9" y="12" width="7" height="5" fill="#8C5E35" />
          <rect x="18" y="10" width="8" height="6" fill="#A9ACB3" />
          <rect x="13" y="16" width="8" height="5" fill="#E5B94C" />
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
    case 'barracks':
      return (
        <svg viewBox="0 0 36 30" className="h-6 w-7" aria-hidden="true">
          <polygon points="5,14 18,7 31,14 31,26 18,29 5,26" fill="#D5C29E" />
          <polygon points="4,14 18,5 32,14 18,18" fill="#A62B3A" />
          <path d="M14,27 v-7 h8 v7 z" fill="#472E1A" />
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
    case 'swordsman':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
          <path d="M17 3l4 4-9 9-4-4 9-9z" fill="#CBD5E1" />
          <path d="M6 14l4 4-3 3-4-4 3-3z" fill="#F5A623" />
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
    case 'pikeman':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
          <line x1="4" y1="20" x2="17" y2="7" stroke="#8C5E35" strokeWidth="2.4" strokeLinecap="round" />
          <polygon points="21,3 14,5 19,10" fill="#CBD5E1" />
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
  }
}

export interface SurfaceProfile {
  bodyId: string;
  skyColor: string;
  fogColor: string;
  fogDensity: number;
  groundTint: string;
  lowColor: string;
  midColor: string;
  peakColor: string;
  rockColor: string;
  waterColor?: string;
  waterLevel?: number;
  isLava?: boolean;
  hasTrees?: boolean;
  hasCrystals?: boolean;
  gravityG: number;
  craterStrength: number;
  hillHeight: number;
  hasStars: boolean;
  showEarthInSky?: boolean;
}

export const SURFACE_PROFILES: Record<string, SurfaceProfile> = {
  // Sector 01: Realistic Rocky Solar System Worlds (No Earth surface!)
  moon: {
    bodyId: 'moon',
    skyColor: '#02040A',
    fogColor: '#090D16',
    fogDensity: 0.0014,
    groundTint: '#CBD5E1',
    lowColor: '#64748B',
    midColor: '#94A3B8',
    peakColor: '#E2E8F0',
    rockColor: '#475569',
    gravityG: 0.16,
    craterStrength: 7.5,
    hillHeight: 16,
    hasStars: true,
    showEarthInSky: true,
  },
  mars: {
    bodyId: 'mars',
    skyColor: '#7C321B',
    fogColor: '#9A4326',
    fogDensity: 0.0026,
    groundTint: '#D96B43',
    lowColor: '#7C2D12',
    midColor: '#C25938',
    peakColor: '#EA906C',
    rockColor: '#5C1E0B',
    gravityG: 0.38,
    craterStrength: 2.8,
    hillHeight: 22,
    hasStars: false,
  },
  mercury: {
    bodyId: 'mercury',
    skyColor: '#03050C',
    fogColor: '#111827',
    fogDensity: 0.0015,
    groundTint: '#94A3B8',
    lowColor: '#475569',
    midColor: '#64748B',
    peakColor: '#CBD5E1',
    rockColor: '#334155',
    gravityG: 0.38,
    craterStrength: 8.5,
    hillHeight: 14,
    hasStars: true,
  },

  // Sector 02: Uncharted Fantasy Exoplanets!
  'elysia-prime': {
    bodyId: 'elysia-prime',
    skyColor: '#4B96E8',
    fogColor: '#BCE4FA',
    fogDensity: 0.0018,
    groundTint: '#6CC43B',
    lowColor: '#D6C296',
    midColor: '#6CC43B',
    peakColor: '#94A3B8',
    rockColor: '#57534E',
    waterColor: '#2584D4',
    waterLevel: -2.2,
    hasTrees: true,
    gravityG: 0.85,
    craterStrength: 0,
    hillHeight: 24,
    hasStars: false,
  },
  'nyxia-crystal': {
    bodyId: 'nyxia-crystal',
    skyColor: '#1E0B36',
    fogColor: '#4C1D95',
    fogDensity: 0.0022,
    groundTint: '#4C1D95',
    lowColor: '#1E1B4B',
    midColor: '#5B21B6',
    peakColor: '#38BDF8',
    rockColor: '#312E81',
    waterColor: '#06B6D4',
    waterLevel: -3.8,
    hasCrystals: true,
    gravityG: 0.62,
    craterStrength: 2.0,
    hillHeight: 20,
    hasStars: true,
  },
  pyroclast: {
    bodyId: 'pyroclast',
    skyColor: '#2A0A04',
    fogColor: '#7C2D12',
    fogDensity: 0.0028,
    groundTint: '#292524',
    lowColor: '#1C1917',
    midColor: '#292524',
    peakColor: '#57534E',
    rockColor: '#1C1917',
    waterColor: '#F97316',
    waterLevel: -3.4,
    isLava: true,
    gravityG: 1.15,
    craterStrength: 4.5,
    hillHeight: 26,
    hasStars: false,
  },
};

export function isBodyLandable(bodyId: string): boolean {
  return bodyId in SURFACE_PROFILES;
}

export interface CharacterDef {
  id: string;
  name: string;
  role: string;
  path: string;
}

export const CHARACTER_CATALOG: CharacterDef[] = [
  {id: 'aether', name: 'Aether', role: 'Astral Exo-Unit', path: '/Character/Aether.glb'},
];

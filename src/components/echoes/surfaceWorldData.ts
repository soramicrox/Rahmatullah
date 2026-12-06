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
  hasTrees?: boolean;
  gravityG: number;
  craterStrength: number;
  hillHeight: number;
  hasStars: boolean;
  showEarthInSky?: boolean;
}

export const SURFACE_PROFILES: Record<string, SurfaceProfile> = {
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
  earth: {
    bodyId: 'earth',
    skyColor: '#3B82D6',
    fogColor: '#8BC4F9',
    fogDensity: 0.0018,
    groundTint: '#5E9F69',
    lowColor: '#D6C296', // Sandy shoreline
    midColor: '#4D8B55', // Lush grassy plains
    peakColor: '#94A3B8', // Rocky mountain ridges
    rockColor: '#57534E',
    waterColor: '#1D6FA5',
    waterLevel: -3.6,
    hasTrees: true,
    gravityG: 1.0,
    craterStrength: 0,
    hillHeight: 24,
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
  venus: {
    bodyId: 'venus',
    skyColor: '#926018',
    fogColor: '#B47B26',
    fogDensity: 0.0046,
    groundTint: '#D99B26',
    lowColor: '#78350F',
    midColor: '#B45309',
    peakColor: '#F59E0B',
    rockColor: '#451A03',
    gravityG: 0.9,
    craterStrength: 1.5,
    hillHeight: 20,
    hasStars: false,
  },
  'voyager-signal': {
    bodyId: 'voyager-signal',
    skyColor: '#020612',
    fogColor: '#0B172A',
    fogDensity: 0.0022,
    groundTint: '#BAE6FD',
    lowColor: '#0369A1',
    midColor: '#7DD3FC',
    peakColor: '#F0F9FF',
    rockColor: '#0284C7',
    gravityG: 0.12,
    craterStrength: 4.0,
    hillHeight: 18,
    hasStars: true,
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

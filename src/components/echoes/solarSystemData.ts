export type SectorId = 'solar' | 'exo';

export interface CelestialBodyDef {
  id: string;
  sector: SectorId;
  name: string;
  classification: string;
  distanceAU: string;
  position: [number, number, number];
  radius: number;
  temperature: string;
  sizeLabel: string;
  composition: string;
  description: string;
  texturePath?: string;
  ringTexturePath?: string;
  exoPalette?: [string, string, string];
  atmosphereColor?: string;
  isSun?: boolean;
  isStarColor?: string;
  isEarth?: boolean;
  isMoon?: boolean;
  hasRing?: boolean;
  isAnomaly?: boolean;
  isWormhole?: boolean;
}

export const SOLAR_SYSTEM_BODIES: CelestialBodyDef[] = [
  {
    id: 'sol',
    sector: 'solar',
    name: 'Sol (The Sun)',
    classification: 'G2V Yellow Dwarf Star',
    distanceAU: '0.00 AU',
    position: [0, 0, 0],
    radius: 1850,
    temperature: '5,500°C (Photosphere)',
    sizeLabel: '1,392,700 km',
    composition: '73% Hydrogen, 25% Helium, 2% Heavy Elements',
    description: 'Colossal radiant plasma star anchoring the entire Solar System.',
    atmosphereColor: '#FFB020',
    isSun: true,
  },
  {
    id: 'mercury',
    sector: 'solar',
    name: 'Mercury',
    classification: 'Terrestrial Planet',
    distanceAU: '0.39 AU',
    position: [5200, 180, -3400],
    radius: 26,
    temperature: '-180°C to 430°C',
    sizeLabel: '4,879 km',
    composition: 'Metallic Iron Core, Silicate Mantle & Cratered Crust',
    description: 'Smallest and innermost planet, scarred by ancient impact basins.',
    texturePath: '/textures/mercury.jpg',
  },
  {
    id: 'venus',
    sector: 'solar',
    name: 'Venus',
    classification: 'Terrestrial Planet',
    distanceAU: '0.72 AU',
    position: [-8600, -260, 5800],
    radius: 52,
    temperature: '465°C (Surface)',
    sizeLabel: '12,104 km',
    composition: '96.5% CO2, 3.5% N2, Sulfuric Acid Cloud Decks',
    description: 'Shrouded in thick golden super-rotating clouds with a runaway greenhouse climate.',
    texturePath: '/textures/venus.jpg',
    atmosphereColor: '#FBBF24',
  },
  {
    id: 'earth',
    sector: 'solar',
    name: 'Earth (Terra)',
    classification: 'Protected Biosphere • Orbital Only',
    distanceAU: '1.00 AU',
    position: [14200, 0, 8400],
    radius: 68,
    temperature: '15°C (Mean)',
    sizeLabel: '12,742 km',
    composition: '78% N2, 21% O2, Liquid H2O & Silicate Crust',
    description: 'Homeworld of humanity. Landing restricted—orbital observation & scan active.',
    texturePath: '/textures/earth_day.jpg',
    atmosphereColor: '#60B6FF',
    isEarth: true,
  },
  {
    id: 'moon',
    sector: 'solar',
    name: 'The Moon (Luna)',
    classification: 'Natural Satellite',
    distanceAU: '1.00 AU',
    position: [14480, 38, 8240],
    radius: 18,
    temperature: '-130°C to 120°C',
    sizeLabel: '3,474 km',
    composition: 'Anorthosite Highlands, Basalt Maria, Silicate Regolith',
    description: "Earth's tidally locked natural satellite marked by bright highlands and dark maria.",
    texturePath: '/textures/moon.jpg',
    isMoon: true,
  },
  {
    id: 'mars',
    sector: 'solar',
    name: 'Mars',
    classification: 'Terrestrial Planet',
    distanceAU: '1.52 AU',
    position: [21200, -320, -11200],
    radius: 42,
    temperature: '-63°C (Average)',
    sizeLabel: '6,779 km',
    composition: '95% CO2 Thin Air, Iron Oxide Dust & Polar Water Ice',
    description: 'The Red Planet—home to Olympus Mons, Valles Marineris, and ancient riverbeds.',
    texturePath: '/textures/mars.jpg',
    atmosphereColor: '#F97316',
  },
  {
    id: 'jupiter',
    sector: 'solar',
    name: 'Jupiter',
    classification: 'Gas Giant',
    distanceAU: '5.20 AU',
    position: [-31500, 650, -24500],
    radius: 155,
    temperature: '-110°C (Cloud Tops)',
    sizeLabel: '139,820 km',
    composition: '90% Molecular Hydrogen, 10% Helium, Ammonia Clouds',
    description: 'Largest planet in the Solar System, famous for turbulent bands and the Great Red Spot.',
    texturePath: '/textures/jupiter.jpg',
    atmosphereColor: '#FDBA74',
  },
  {
    id: 'saturn',
    sector: 'solar',
    name: 'Saturn',
    classification: 'Ringed Gas Giant',
    distanceAU: '9.58 AU',
    position: [42000, 850, 34000],
    radius: 128,
    temperature: '-140°C (Cloud Tops)',
    sizeLabel: '116,460 km',
    composition: '96% Hydrogen, 3% Helium & Water-Ice Ring System',
    description: 'Jewel of the Solar System encircled by vast concentric rings of ice and rock.',
    texturePath: '/textures/saturn.jpg',
    ringTexturePath: '/textures/saturn_ring.png',
    atmosphereColor: '#FDE68A',
    hasRing: true,
  },
  {
    id: 'uranus',
    sector: 'solar',
    name: 'Uranus',
    classification: 'Ice Giant',
    distanceAU: '19.2 AU',
    position: [-56000, -900, 42000],
    radius: 82,
    temperature: '-195°C (Cloud Tops)',
    sizeLabel: '50,724 km',
    composition: 'Hydrogen, Helium, Methane Ice & Water-Ammonia Mantle',
    description: 'Pale cyan ice giant rotating on a dramatic 98-degree axial tilt.',
    texturePath: '/textures/uranus.jpg',
    atmosphereColor: '#67E8F9',
  },
  {
    id: 'neptune',
    sector: 'solar',
    name: 'Neptune',
    classification: 'Ice Giant',
    distanceAU: '30.1 AU',
    position: [68000, -650, -51000],
    radius: 78,
    temperature: '-200°C (Cloud Tops)',
    sizeLabel: '49,244 km',
    composition: 'Hydrogen, Helium, Methane & Superionic Ice Mantle',
    description: 'Deep cobalt outer ice giant swept by supersonic winds.',
    texturePath: '/textures/neptune.jpg',
    atmosphereColor: '#3B82F6',
  },
  {
    id: 'kuiper-wormhole',
    sector: 'solar',
    name: 'Kuiper Wormhole Gate',
    classification: 'Interstellar Einstein-Rosen Bridge',
    distanceAU: '38.4 AU',
    position: [-78000, 1200, -60000],
    radius: 42,
    temperature: 'Space-Time Anomaly',
    sizeLabel: '84 km Aperture',
    composition: 'Gravitational Singularity Gateway to Sector 02',
    description: 'Fly close or engage gateway to cross into uncharted Deep Space Exoplanets.',
    atmosphereColor: '#A855F7',
    isWormhole: true,
  },
];

export const EXOPLANET_SECTOR_BODIES: CelestialBodyDef[] = [
  {
    id: 'vega-prime-star',
    sector: 'exo',
    name: 'Vega-IX (Blue Supergiant)',
    classification: 'B-Type Luminous Blue Star',
    distanceAU: '0.00 LY',
    position: [0, 0, 0],
    radius: 1650,
    temperature: '14,200°C (Photosphere)',
    sizeLabel: '3,850,000 km',
    composition: 'Ionized Hydrogen, Helium & Stellar Plasma',
    description: 'Blazing blue-white supergiant illuminating the Carina Nebula sector.',
    atmosphereColor: '#38BDF8',
    isSun: true,
    isStarColor: '#38BDF8',
  },
  {
    id: 'elysia-prime',
    sector: 'exo',
    name: 'Elysia Prime',
    classification: 'Ancient Sanctuary Exoplanet',
    distanceAU: '4.2 LY',
    position: [11800, 120, 7600],
    radius: 82,
    temperature: '19°C (Temperate)',
    sizeLabel: '14,900 km',
    composition: 'Oxygen-Rich Air, Emerald Meadows & Ancient Ruins',
    description: 'Lush uncharted world filled with forgotten stone keeps, lakes, and dense flora.',
    exoPalette: ['#2563EB', '#4D9E3A', '#F8FAFC'],
    atmosphereColor: '#67E8F9',
  },
  {
    id: 'nyxia-crystal',
    sector: 'exo',
    name: 'Nyxia Crystal',
    classification: 'Bioluminescent Crystal World',
    distanceAU: '7.8 LY',
    position: [-16500, -380, 12400],
    radius: 64,
    temperature: '-24°C (Aurora Night)',
    sizeLabel: '11,200 km',
    composition: 'Neon Methane Mist, Quartz Silicates & Crystal Flora',
    description: 'Twilight exoplanet glowing with magenta-cyan crystal spires and aurora skies.',
    exoPalette: ['#4C1D95', '#06B6D4', '#F472B6'],
    ringTexturePath: '/textures/saturn_ring.png',
    atmosphereColor: '#C084FC',
    hasRing: true,
  },
  {
    id: 'pyroclast',
    sector: 'exo',
    name: 'Pyroclast IV',
    classification: 'Volcanic Magma Exoplanet',
    distanceAU: '11.4 LY',
    position: [22400, 420, -16800],
    radius: 56,
    temperature: '680°C (Magma Crust)',
    sizeLabel: '9,840 km',
    composition: 'Basalt Obsidian Plates & Molten Silicate Rivers',
    description: 'Tectonically violent world fractured by glowing rivers of liquid magma.',
    exoPalette: ['#1C1917', '#EA580C', '#FACC15'],
    atmosphereColor: '#FB923C',
  },
  {
    id: 'ancient-halo-gate',
    sector: 'exo',
    name: 'Solar Return Wormhole',
    classification: 'Return Space-Time Aperture',
    distanceAU: '15.2 LY',
    position: [-26500, 620, -21000],
    radius: 42,
    temperature: 'Space-Time Anomaly',
    sizeLabel: '84 km Aperture',
    composition: 'Stabilized Wormhole Anchor back to Solar System',
    description: 'Return portal linking Deep Space Sector 02 back to Earth & the Solar System.',
    atmosphereColor: '#38BDF8',
    isWormhole: true,
  },
];

export const ALL_CELESTIAL_BODIES: CelestialBodyDef[] = [
  ...SOLAR_SYSTEM_BODIES,
  ...EXOPLANET_SECTOR_BODIES,
];

export function getBodiesForSector(sector: SectorId): CelestialBodyDef[] {
  return sector === 'exo' ? EXOPLANET_SECTOR_BODIES : SOLAR_SYSTEM_BODIES;
}

export const DISCOVERY_STORAGE_KEY = 'echoes_of_the_void_codex_nasa_v1';

export function loadDiscoveredIds(): string[] {
  try {
    const raw = window.localStorage.getItem(DISCOVERY_STORAGE_KEY);
    if (!raw) return ['earth', 'sol'];
    const parsed = JSON.parse(raw) as string[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : ['earth', 'sol'];
  } catch {
    return ['earth', 'sol'];
  }
}

export function saveDiscoveredId(id: string): string[] {
  const current = loadDiscoveredIds();
  if (!current.includes(id)) {
    const next = [...current, id];
    try {
      window.localStorage.setItem(DISCOVERY_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
    return next;
  }
  return current;
}

export interface VoidSavePoint {
  mode: 'Free Roam' | 'Expedition';
  sector: SectorId;
  phase: 'playing' | 'surface';
  bodyId?: string;
  shipPos?: [number, number, number];
  shipQuat?: [number, number, number, number];
  surfaceXZ?: [number, number];
  timestamp: number;
}

const SAVE_POINT_KEY = 'echoes_of_the_void_savepoint_v1';

export function loadVoidSavePoint(): VoidSavePoint | null {
  try {
    const raw = window.localStorage.getItem(SAVE_POINT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as VoidSavePoint;
    return {...parsed, sector: parsed.sector ?? 'solar'};
  } catch {
    return null;
  }
}

export function saveVoidSavePoint(data: VoidSavePoint) {
  try {
    window.localStorage.setItem(SAVE_POINT_KEY, JSON.stringify(data));
  } catch {
    // Ignore
  }
}

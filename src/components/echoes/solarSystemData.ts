export interface CelestialBodyDef {
  id: string;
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
  atmosphereColor?: string;
  isSun?: boolean;
  isEarth?: boolean;
  isMoon?: boolean;
  hasRing?: boolean;
  isAnomaly?: boolean;
}

export const SOLAR_SYSTEM_BODIES: CelestialBodyDef[] = [
  {
    id: 'sol',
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
    name: 'Earth (Terra)',
    classification: 'Terrestrial Biosphere',
    distanceAU: '1.00 AU',
    position: [14200, 0, 8400],
    radius: 68,
    temperature: '15°C (Mean)',
    sizeLabel: '12,742 km',
    composition: '78% N2, 21% O2, Liquid H2O & Silicate Crust',
    description: 'Homeworld of humanity with rich oceans, swirling weather systems, and active cities.',
    texturePath: '/textures/earth_day.jpg',
    atmosphereColor: '#60B6FF',
    isEarth: true,
  },
  {
    id: 'moon',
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
    id: 'voyager-signal',
    name: 'Deep Space Beacon (Kuiper Edge)',
    classification: 'Unidentified Probe Signal',
    distanceAU: '38.4 AU',
    position: [-78000, 1200, -60000],
    radius: 16,
    temperature: '-230°C (Ambient)',
    sizeLabel: '1.4 km Relay',
    composition: 'Gold-Plated Alloy & Resonant Deep-Space Beacon',
    description: 'Faint telemetry relay echoing from the outer edge of the Solar System.',
    atmosphereColor: '#22D3EE',
    isAnomaly: true,
  },
];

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
    return JSON.parse(raw) as VoidSavePoint;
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

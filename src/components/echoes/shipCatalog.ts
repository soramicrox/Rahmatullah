export interface ShipDefinition {
  id: string;
  name: string;
  path: string;
  shipClass: string;
  propulsion: string;
  defaultYawDeg: number;
}

export const SHIP_CATALOG: ShipDefinition[] = [
  {
    id: 'hyperion',
    name: 'Hyperion',
    path: '/Spaceship/Hyperion.glb',
    shipClass: 'Orbital Interceptor',
    propulsion: 'Dual Emissive Plasma',
    defaultYawDeg: 0,
  },
  {
    id: 'void-walker',
    name: 'Void Walker',
    path: '/Spaceship/Void%20Walker.glb',
    shipClass: 'Heavy Split-Wing',
    propulsion: 'Quad Wing Array',
    defaultYawDeg: 0,
  },
  {
    id: 'eclipse',
    name: 'Eclipse',
    path: '/Spaceship/Eclipse.glb',
    shipClass: 'Stealth Recon',
    propulsion: 'Silent Void Drive',
    defaultYawDeg: 180,
  },
  {
    id: 'chronos',
    name: 'Chronos',
    path: '/Spaceship/Chronos.glb',
    shipClass: 'Expedition Frigate',
    propulsion: 'Sensor Thruster Array',
    defaultYawDeg: 180,
  },
];

export interface ShipLivery {
  id: string;
  label: string;
  teamTag: string;
  primaryHex: string | null;
  secondaryHex: string;
  accentHex: string;
  numberTag: string;
  sponsors: [string, string];
}

export const SHIP_LIVERIES: ShipLivery[] = [
  {
    id: 'original',
    label: 'Factory Stock',
    teamTag: 'Standard Issue',
    primaryHex: null,
    secondaryHex: '#94A3B8',
    accentHex: '#38BDF8',
    numberTag: 'TERRA',
    sponsors: ['ORBITAL', 'FLEET'],
  },
  {
    id: 'apex',
    label: 'Apex Carbon',
    teamTag: 'Carbon • Amber • White',
    primaryHex: '#1F2937',
    secondaryHex: '#FF7A00',
    accentHex: '#F8FAFC',
    numberTag: 'MK-IV',
    sponsors: ['AEGIS AERO', 'ION TECH'],
  },
  {
    id: 'scuderia',
    label: 'Scuderia Void',
    teamTag: 'Crimson • Silver • Dark',
    primaryHex: '#C81E2B',
    secondaryHex: '#E2E8F0',
    accentHex: '#FFB020',
    numberTag: 'SOL-1',
    sponsors: ['SOLARIS', 'EOV WORKS'],
  },
  {
    id: 'nebula',
    label: 'Nebula Works',
    teamTag: 'Obsidian • Teal • Ice',
    primaryHex: '#111827',
    secondaryHex: '#06D6A0',
    accentHex: '#F1F5F9',
    numberTag: 'DEEP',
    sponsors: ['VOID LABS', 'MACH-9'],
  },
  {
    id: 'cobalt',
    label: 'Cobalt Bull',
    teamTag: 'Navy • Volt • Red',
    primaryHex: '#172554',
    secondaryHex: '#FACC15',
    accentHex: '#EF4444',
    numberTag: 'ORBIT',
    sponsors: ['TERRA-01', 'VORTEX'],
  },
  {
    id: 'martini',
    label: 'Arctic Heritage',
    teamTag: 'Pearl • Azure • Red',
    primaryHex: '#EEF4FA',
    secondaryHex: '#2563EB',
    accentHex: '#EF4444',
    numberTag: 'EXP-1',
    sponsors: ['TULLZSH', 'ASTRAL'],
  },
];

export interface ExperienceModePreview {
  readonly index: string;
  readonly title: string;
  readonly subtitle: string;
  readonly description: string;
  readonly highlights: ReadonlyArray<string>;
  readonly imageSrc: string;
  readonly imageAlt: string;
  readonly specimenLabel: string;
}

export interface TechnicalCapabilityItem {
  readonly index: string;
  readonly title: string;
  readonly summary: string;
}

export interface TextureSpecimen {
  readonly label: string;
  readonly detail: string;
  readonly src: string;
  readonly alt: string;
}

export const EXPERIENCE_MODES: ReadonlyArray<ExperienceModePreview> = [
  {
    index: '01',
    title: 'Galaxy Exploration',
    subtitle: '3D Milky Way Representation',
    description:
      'Explore a three-dimensional representation of the Milky Way, discover stellar systems, and navigate through the galaxy.',
    highlights: [
      'Spiral starfield distribution',
      'Free orbital camera & zoom',
      'Solar System reference marker',
    ],
    imageSrc: '/textures/space/milky_way_2k.jpg',
    imageAlt: 'Milky Way panoramic texture rendered inside the Galaxy Exploration mode',
    specimenLabel: 'MILKY WAY / GALACTIC DISK',
  },
  {
    index: '02',
    title: 'Solar System Sandbox',
    subtitle: 'Interactive N-Body Physics',
    description:
      'Explore planetary systems, experiment with gravitational interactions, and manipulate celestial objects in an interactive physics environment.',
    highlights: [
      'Planetary orbits & inspector',
      'Object spawning & collision effects',
      'Real-time time & gravity controls',
    ],
    imageSrc: '/textures/space/saturn_2k.jpg',
    imageAlt: 'Saturn surface map used inside the Solar System Sandbox mode',
    specimenLabel: 'SOLAR SYSTEM / N-BODY SANDBOX',
  },
] as const;

export const TECHNICAL_CAPABILITIES: ReadonlyArray<TechnicalCapabilityItem> = [
  {
    index: '01',
    title: 'Three.js and WebGL rendering',
    summary:
      'Real-time 3D scene graph, camera rigs, orbital controls, starfield geometry, and DPR-aware WebGL canvas management.',
  },
  {
    index: '02',
    title: 'Custom Newtonian N-Body gravity simulation',
    summary:
      'Mutual gravitational force integration governing planetary trajectories, rogue bodies, black holes, and orbital stability.',
  },
  {
    index: '03',
    title: 'Custom GLSL shaders',
    summary:
      'Dedicated vertex and fragment shader materials for stellar corona radiance, atmospheric scattering rims, and nebula depth.',
  },
  {
    index: '04',
    title: 'Procedural and real planetary texture pipelines',
    summary:
      'Equirectangular 2K planetary maps paired with procedural ring, cloud, surface, and fallback canvas texture generators.',
  },
  {
    index: '05',
    title: 'Orbital mechanics and collision systems',
    summary:
      'Keplerian initial conditions, orbital path trails, mutual impact detection, accretion absorption, and fragmentation debris.',
  },
  {
    index: '06',
    title: 'Interactive simulation controls',
    summary:
      'Time-scale stepping, gravity strength tuning, camera target tracking, object creation tools, and toggleable simulation HUD.',
  },
  {
    index: '07',
    title: 'Procedural Web Audio synthesis',
    summary:
      'Browser-native Web Audio API synthesizer generating ambient space drones, mode transition cues, and kinetic interaction soundscapes.',
  },
] as const;

export const SHOWCASE_SPECIMENS: ReadonlyArray<TextureSpecimen> = [
  {
    label: 'Galactic Panorama',
    detail: 'Milky Way 2K Texture Map',
    src: '/textures/space/milky_way_2k.jpg',
    alt: 'Equirectangular Milky Way galaxy texture used in the 3D simulator',
  },
  {
    label: 'Terrestrial World',
    detail: 'Earth Day 2K Surface Map',
    src: '/textures/space/earth_day_2k.jpg',
    alt: 'Earth planetary surface texture used in the Solar System simulation',
  },
  {
    label: 'Stellar Photosphere',
    detail: 'Solar 2K Surface Map',
    src: '/textures/space/sun_2k.jpg',
    alt: 'Solar photosphere texture used for stars in the simulation',
  },
  {
    label: 'Deep Sky Nebula',
    detail: 'Orion Nebula Asset',
    src: '/textures/space/nebula_orion.jpg',
    alt: 'Orion Nebula astronomical texture asset inside the galaxy scene',
  },
] as const;

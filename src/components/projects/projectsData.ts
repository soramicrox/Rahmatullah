import type {NavSection} from '../../types/navigation';

export interface RoadmapStep {
  step: string;
  title: string;
  status: 'Completed' | 'In Progress' | 'Planned';
  description: string;
}

export interface OtherProjectItem {
  id: string;
  number: string;
  badge: string;
  title: string;
  description: string;
  tags: string[];
  status: 'live' | 'planned';
  actionLabel?: string;
  targetSection?: NavSection;
}

export interface GddHighlight {
  code: string;
  title: string;
  summary: string;
}

export const FLAGSHIP_PROJECT = {
  badge: 'PLAYABLE 3D WEBGL • v1.0 SOLAR SYSTEM',
  title: 'Echoes of the Void',
  tagline: 'Explore the Unknown. Discover the Infinite.',
  description:
    'A playable 3D space exploration experience built directly for the web. Launch through a real asset-loading sequence into a NASA-textured orbital menu, customize 4 GLB vessels with multi-tone liveries, and pilot freely across 11 Solar System bodies.',
  tags: ['Three.js WebGL', 'NASA Textures', '4 GLB Ships', 'Flight & Photo Mode'],
  specs: [
    {label: 'Engine', value: 'Three.js WebGL'},
    {label: 'Fleet', value: '4 GLB + Liveries'},
    {label: 'Map 01', value: '11 NASA Bodies'},
  ],
} as const;

export const GDD_HIGHLIGHTS: GddHighlight[] = [
  {
    code: '01',
    title: 'Opening & Loading Sequence',
    summary:
      'Fullscreen landscape gateway triggered by LAUNCH with real THREE.LoadingManager progress, moving starfield, and MP3 space ambience.',
  },
  {
    code: '02',
    title: 'NASA Earth Main Menu & Hangar',
    summary:
      'Day-twilight-night NASA Earth with Rayleigh scattering, distance-LOD Sun, 4 interactive GLB ships, and multi-tone aerospace liveries.',
  },
  {
    code: '03',
    title: 'Solar System Flight & Living Space',
    summary:
      'Full 6DOF touch/keyboard flight across Sol to Neptune with InstancedMesh asteroid belt, satellites, comets, and uncatchable hyperdrive vessels.',
  },
  {
    code: '04',
    title: 'Scanner, Warp & Photo Mode',
    summary:
      'Proximity telemetry scanner unlocking NASA planetary data in Codex, instant hyperdrive Warp, 3 camera views, and PNG Photo Mode capture.',
  },
];

export const OTHER_PROJECTS: OtherProjectItem[] = [
  {
    id: 'portfolio-lab',
    number: '02',
    badge: 'LIVE • BUILT IN TERMUX',
    title: 'Editorial Portfolio & Interactive Lab',
    description:
      'A responsive personal web space featuring an editorial design system and six interactive browser experiments—built, styled, and deployed directly from Termux.',
    tags: ['React 19', 'TypeScript', 'Tailwind v4', 'Motion'],
    status: 'live',
    actionLabel: 'Open Playground',
    targetSection: 'Playground',
  },
  {
    id: 'next-build',
    number: '03',
    badge: 'PLANNED • IN IDEATION',
    title: 'IT Workflow & Web Utility Tools',
    description:
      'Upcoming lightweight web utility focused on practical troubleshooting documentation, hardware logs, and Supabase-backed persistence.',
    tags: ['IT Support', 'Supabase', 'Web Tools'],
    status: 'planned',
  },
];

export const VOID_ROADMAP: RoadmapStep[] = [
  {
    step: '01',
    title: 'Game Opening & UI Architecture (GDD v0.2)',
    status: 'Completed',
    description:
      'Designed fullscreen entry flow, loading screen telemetry, translucent orbital menu composition, and 4-category Systems matrix.',
  },
  {
    step: '02',
    title: '3D Orbital Main Menu, 4 GLB Ships & Liveries',
    status: 'Completed',
    description:
      'Integrated NASA Blue Marble day/night shaders, real MP3 spatial audio, 4 swappable GLB spacecraft, and multi-tone aerospace liveries.',
  },
  {
    step: '03',
    title: 'Solar System Free Roam, Scanner & Photo Mode',
    status: 'Completed',
    description:
      'Built playable 11-body Solar System, InstancedMesh asteroid belt, multi-touch camera gestures, gapless boost audio, Warp, and PNG capture.',
  },
  {
    step: '04',
    title: 'Planetary Surface Landing & Expedition Storyline',
    status: 'In Progress',
    description:
      'Planned walkable lunar/Martian landing zones using character avatars alongside guided multi-step Expedition beacon missions.',
  },
];

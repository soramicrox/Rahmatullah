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
  badge: 'FLAGSHIP PROJECT • v0.2 CONCEPT',
  title: 'Echoes of the Void',
  tagline: 'Explore the Unknown. Discover the Infinite.',
  description:
    'A cinematic 3D space exploration experience built for the web. Designed to open like a true PC title—moving from a dedicated launch sequence and loading screen into an atmospheric orbital main menu.',
  tags: ['Space Exploration', 'Three.js / WebGL', 'Cinematic UI', 'In Development'],
  specs: [
    {label: 'Genre', value: 'Space Exploration'},
    {label: 'Concept', value: 'v0.2 Front-End'},
    {label: 'Modes', value: 'Free Roam & Expedition'},
  ],
} as const;

export const GDD_HIGHLIGHTS: GddHighlight[] = [
  {
    code: '01',
    title: 'Opening & Loading Flow',
    summary:
      'Triggered from the Projects LAUNCH button into a dedicated space loading screen with ship flyby animation, progress telemetry, and seamless transition.',
  },
  {
    code: '02',
    title: 'Cinematic Orbital Main Menu',
    summary:
      'Large rotating Earth curving on the left, angled starship with visible cockpit astronaut, distant Sun behind a translucent right-hand glass menu.',
  },
  {
    code: '03',
    title: 'Exploration Modes',
    summary:
      'Two core modes planned: Free Roam (unrestricted solar system sandbox) and Expedition (planetary scanning, ice moons, and signal investigations).',
  },
  {
    code: '04',
    title: 'Systems, HUD & Photo Mode',
    summary:
      'Spacecraft-inspired Settings (Graphics, Audio, Controls, HUD), Cockpit/Third-Person/Free camera views, Scanner telemetry, and minimal Photo Mode.',
  },
];

export const OTHER_PROJECTS: OtherProjectItem[] = [
  {
    id: 'portfolio-lab',
    number: '02',
    badge: 'LIVE • BUILT IN TERMUX',
    title: 'Editorial Portfolio & Interactive Lab',
    description:
      'A responsive personal web space featuring an editorial design system and six interactive browser experiments—built and maintained directly from Termux.',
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
      'Upcoming lightweight web utility focused on practical troubleshooting notes, structured documentation, and Supabase-backed persistence.',
    tags: ['IT Support', 'Supabase', 'Web Tools'],
    status: 'planned',
  },
];

export const VOID_ROADMAP: RoadmapStep[] = [
  {
    step: '01',
    title: 'Game Opening & Main Menu GDD (v0.2)',
    status: 'Completed',
    description:
      'Defined visual composition, opening sequence, transparent HUD navigation, exploration modes, and system settings architecture.',
  },
  {
    step: '02',
    title: '3D Loading Screen & Orbital Main Menu',
    status: 'In Progress',
    description:
      'Implementing WebGL Earth rotation, atmospheric glow, starship orbit scene, ambient audio trigger, and functional Systems menu.',
  },
  {
    step: '03',
    title: 'Free Roam Flight, Scanner & Photo Mode',
    status: 'Planned',
    description:
      'Adding spacecraft controls (keyboard & touch), planetary telemetry scanner, warp navigation, and cinematic Photo Mode.',
  },
];

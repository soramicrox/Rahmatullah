import {
  BookOpen,
  Compass,
  Eye,
  Globe,
  RefreshCw,
  ServerCog,
} from 'lucide-react';

export const EDUCATION_RECORD = {
  degree: 'B.S. in Information Systems',
  graduation: 'Graduated 2023',
} as const;

export const BACKGROUND_STORY =
  'I studied Information Systems (graduated 2023) and started out fixing laptops and phones for people around me. Since then I’ve worked in equipment administration on a Trans Sulawesi road project and in hands-on IT Support—and I spend my free time building small web prototypes with AI tools.';

export const WORK_EXPERIENCE = [
  {
    company: 'PT. Aplikanusa Lintasarta',
    role: 'IT Support',
    period: 'Aug 2025 – Aug 2026',
    description:
      'Handled device troubleshooting, supported daily user operations, and kept hardware and software running smoothly.',
    isCurrent: true,
  },
  {
    company: 'PT. Bumi Karsa',
    role: 'Equipment Administration',
    period: 'Nov 2023 – Jul 2025',
    description:
      'Managed equipment administration for the Trans Sulawesi Road Repair Project (Kalukku – Topoyo), including documentation, equipment records, and project coordination.',
    isCurrent: false,
  },
] as const;

export const WHAT_I_DO = [
  {
    index: '01',
    title: 'IT Support',
    description:
      'Setting up devices, troubleshooting hardware and software issues, and keeping day-to-day equipment working reliably.',
    icon: ServerCog,
  },
  {
    index: '02',
    title: 'AI-Assisted Prototyping',
    description:
      'Turning ideas into responsive web apps, mini utilities, and UI prototypes using React, TypeScript, and AI workflows.',
    icon: Globe,
  },
] as const;

export const APPROACH_PRINCIPLES = [
  {
    number: '01',
    title: 'Curiosity',
    description: 'Always willing to explore and learn something new.',
    icon: Compass,
  },
  {
    number: '02',
    title: 'Attention to Detail',
    description: 'Valuing quality and thoughtful execution.',
    icon: Eye,
  },
  {
    number: '03',
    title: 'Adaptability',
    description: 'Open to new tools, ideas, and challenges.',
    icon: RefreshCw,
  },
  {
    number: '04',
    title: 'Continuous Learning',
    description: 'Committed to developing knowledge and abilities.',
    icon: BookOpen,
  },
] as const;

export const A_FEW_THINGS = [
  'I enjoy tracking down small technical issues that save people real time during their workday.',
  'From equipment logs to web repos, I like keeping systems, files, and records tidy and predictable.',
  'I learn best by building or fixing something directly—then refining it step by step.',
] as const;

export const EXPLORING_SUMMARY =
  'Right now I’m focusing on AI-assisted prototyping, relational database basics with Supabase/PostgreSQL, cleaner Git workflows, and everyday command-line work in Termux—alongside practical IT Support troubleshooting.';

export const EXPLORING_THREADS = [
  'AI-assisted web prototyping',
  'Supabase & PostgreSQL basics',
  'Git & GitHub workflows',
  'Termux (CLI basics) & IT Support',
] as const;

export const BEYOND_WORK_TEXT =
  'Outside of work, I like trying out new AI tools and picking up small practical skills on my own each day.';

export const LOOKING_FOR_TEXT =
  'I’m open to IT Support roles and straightforward web projects. I work well with a team and learn best from real, hands-on problems.';

export async function copyEmailText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = value;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const copied = document.execCommand('copy');
      document.body.removeChild(textarea);
      return copied;
    } catch {
      return false;
    }
  }
}

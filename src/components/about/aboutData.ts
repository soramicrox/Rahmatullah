import {
  BookOpen,
  Compass,
  Eye,
  Globe,
  RefreshCw,
  ServerCog,
} from 'lucide-react';

export const EDUCATION_RECORD = {
  degree: "Bachelor's Degree in Information Systems",
  graduation: 'Graduated 2023',
} as const;

export const BACKGROUND_STORY =
  'My interest in IT Support started from fixing laptops and phones for friends and family, which eventually grew into my professional career. Today, I combine hands-on technical troubleshooting with building digital products and experimenting with AI.';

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
      'Hardware and software troubleshooting, installation, and daily device maintenance.',
    icon: ServerCog,
  },
  {
    index: '02',
    title: 'AI-Assisted Web & Workflow Design',
    description:
      'Designing interfaces, structured prompts, and building web apps/prototypes using AI tools, GitHub, and Supabase basics.',
    icon: Globe,
  },
] as const;

export const APPROACH_PRINCIPLES = [
  {
    number: '01',
    title: 'Curiosity',
    description: 'Always testing how tools, apps, and systems actually work.',
    icon: Compass,
  },
  {
    number: '02',
    title: 'Attention to Detail',
    description: 'Caring about layout, proportion, and consistency—not just getting things to run.',
    icon: Eye,
  },
  {
    number: '03',
    title: 'Adaptability',
    description: 'Comfortable learning new tools and workflows as projects evolve.',
    icon: RefreshCw,
  },
  {
    number: '04',
    title: 'Systems Thinking',
    description: 'Looking at how parts connect together instead of fixing things in isolation.',
    icon: BookOpen,
  },
] as const;

export const A_FEW_THINGS = [
  'I learn best by getting hands-on with tools and devices, not just reading theory.',
  'Good technical skills should always go hand in hand with clear, patient communication.',
] as const;

export const EXPLORING_SUMMARY =
  "I'm currently digging deeper into AI-assisted web development, relational database basics with Supabase, and project management with GitHub—while tinkering with CLI basics in Termux and sharpening my IT Support troubleshooting.";

export const EXPLORING_THREADS = [
  'AI-assisted web development & workflows',
  'Database basics with Supabase',
  'Git & GitHub project workflows',
  'Termux (CLI basics) & IT troubleshooting',
] as const;

export const BEYOND_WORK_TEXT =
  'Outside of technical work, I enjoy exploring new AI tools, tinkering with mobile/CLI environments like Termux, and writing long-form fiction—focusing on worldbuilding, timelines, and keeping complex lore consistent across chapters.';

export const LOOKING_FOR_TEXT =
  "I'm open to opportunities in IT Support, technical operations, and AI-assisted digital product or web projects. I enjoy working in a team and learning from real-world challenges.";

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

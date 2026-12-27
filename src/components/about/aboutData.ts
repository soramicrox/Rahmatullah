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
  'I graduated in Information Systems in 2023. My path into IT Support started simply—fixing laptops and phones for friends and family—until troubleshooting became what I do every day at work.';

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
      'Setting up devices, tracking down hardware and software issues, and keeping everyday equipment reliable.',
    icon: ServerCog,
  },
  {
    index: '02',
    title: 'AI-Assisted Web Development',
    description:
      'Building portfolio sites and simple landing pages with AI tools, Supabase, and GitHub.',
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
  'I enjoy fixing technical issues that take real friction out of someone’s workday.',
  'I learn fastest by getting my hands on a device or tool and figuring out how it works—not just reading about it.',
  'Good technical work goes hand in hand with clear, patient communication.',
] as const;

export const EXPLORING_SUMMARY =
  'Right now I’m spending time building websites with AI tools, learning how to use Supabase for databases, and managing projects on GitHub—while continuing to sharpen my day-to-day IT Support troubleshooting.';

export const EXPLORING_THREADS = [
  'Building websites with AI tools',
  'Using Supabase for databases',
  'Managing projects with GitHub',
  'Day-to-day IT Support troubleshooting',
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

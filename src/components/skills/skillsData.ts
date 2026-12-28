import {
  BookOpen,
  Bot,
  Briefcase,
  Compass,
  Cpu,
  Database,
  Eye,
  FileText,
  Film,
  GitBranch,
  Layers,
  MessageSquare,
  Palette,
  RefreshCw,
  ServerCog,
  Table,
  Terminal,
  type LucideIcon,
} from 'lucide-react';

export interface SkillItem {
  name: string;
  level: 'Familiar' | 'Intermediate' | 'Proficient';
  dots: number;
  description: string;
}

export interface SkillGroup {
  id: 'tech' | 'creative' | 'professional';
  index: string;
  title: string;
  icon: LucideIcon;
  skills: SkillItem[];
}

export interface ToolItem {
  name: string;
  icon: LucideIcon;
}

export interface ToolCluster {
  id: string;
  title: string;
  tools: ToolItem[];
}

export const CORE_SPECIALTY = {
  id: 'it-support' as const,
  label: 'Core Specialty',
  title: 'IT Support',
  level: 'Proficient' as const,
  dots: 5,
  description:
    'Installation, hardware and software troubleshooting, and device maintenance.',
  icon: ServerCog,
};

export const SKILL_GROUPS: SkillGroup[] = [
  {
    id: 'tech',
    index: '01',
    title: 'Technology & Digital',
    icon: Cpu,
    skills: [
      {
        name: 'AI Workflow & Prompt Engineering',
        level: 'Proficient',
        dots: 5,
        description:
          'Designing structured prompts, context management, multi-agent workflows, and evaluating AI outputs.',
      },
      {
        name: 'Office & Workspace',
        level: 'Proficient',
        dots: 5,
        description:
          'Microsoft Office and Google Workspace for documentation and administration.',
      },
      {
        name: 'AI-Assisted Web Development',
        level: 'Intermediate',
        dots: 3,
        description:
          'Building responsive web apps and prototypes using React, TypeScript, HTML/CSS/JS with AI tools.',
      },
      {
        name: 'Git & GitHub',
        level: 'Intermediate',
        dots: 3,
        description: 'Managing repositories, commits, and project versions.',
      },
      {
        name: 'Database & API Basics',
        level: 'Intermediate',
        dots: 3,
        description:
          'Understanding relational database concepts (Supabase/PostgreSQL) and basic API integration.',
      },
    ],
  },
  {
    id: 'creative',
    index: '02',
    title: 'Creative',
    icon: Palette,
    skills: [
      {
        name: 'Graphic Design',
        level: 'Intermediate',
        dots: 3,
        description: 'Simple visuals and layouts for social media and web.',
      },
      {
        name: 'Photo Editing',
        level: 'Intermediate',
        dots: 3,
        description: 'Retouching, cropping, and color adjustments.',
      },
      {
        name: 'Video Editing',
        level: 'Intermediate',
        dots: 3,
        description: 'Cutting and pacing short-form videos.',
      },
    ],
  },
  {
    id: 'professional',
    index: '03',
    title: 'Communication & Professional',
    icon: Briefcase,
    skills: [
      {
        name: 'Teamwork',
        level: 'Proficient',
        dots: 5,
        description: 'Working alongside others to keep tasks moving.',
      },
      {
        name: 'Problem Solving',
        level: 'Intermediate',
        dots: 3,
        description: 'Narrowing down issues and fixing them practically.',
      },
      {
        name: 'Administration',
        level: 'Intermediate',
        dots: 3,
        description: 'Keeping records, spreadsheets, and docs in order.',
      },
    ],
  },
];

export const TOOL_CLUSTERS: ToolCluster[] = [
  {
    id: 'web-ai',
    title: 'Web & AI Workflow',
    tools: [
      {name: 'GitHub', icon: GitBranch},
      {name: 'Supabase', icon: Database},
      {name: 'Gemini', icon: Bot},
      {name: 'ChatGPT', icon: MessageSquare},
      {name: 'Termux (CLI basics)', icon: Terminal},
    ],
  },
  {
    id: 'visual-media',
    title: 'Visual & Media',
    tools: [
      {name: 'Canva', icon: Palette},
      {name: 'CapCut', icon: Film},
    ],
  },
  {
    id: 'productivity',
    title: 'Productivity & Office',
    tools: [
      {name: 'Microsoft Word', icon: FileText},
      {name: 'Excel', icon: Table},
      {name: 'Google Workspace', icon: Layers},
    ],
  },
];

export const HOW_I_WORK_PRINCIPLES = [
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

export const CURRENTLY_LEARNING = [
  {
    index: '01',
    name: 'Supabase',
    focus: 'Going deeper into databases & backend basics',
  },
  {
    index: '02',
    name: 'Website Development',
    focus: 'Building cleaner, better-structured websites',
  },
] as const;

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

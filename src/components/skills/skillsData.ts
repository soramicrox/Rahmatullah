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
        name: 'Website Development',
        level: 'Intermediate',
        dots: 3,
        description:
          'Building portfolio websites and landing pages with AI tools.',
      },
      {
        name: 'GitHub',
        level: 'Intermediate',
        dots: 3,
        description: 'Storing and managing website projects.',
      },
      {
        name: 'Supabase',
        level: 'Familiar',
        dots: 2,
        description:
          'Basic understanding of databases and authentication for websites.',
      },
      {
        name: 'AI Tools',
        level: 'Proficient',
        dots: 5,
        description:
          'Using Gemini and ChatGPT to help build websites, designs, and content.',
      },
      {
        name: 'Microsoft Office / Google Workspace',
        level: 'Proficient',
        dots: 5,
        description:
          'Creating documents, spreadsheets, and presentations for administrative work.',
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
        description:
          'Creating simple visuals and layouts for content.',
      },
      {
        name: 'Photo Editing',
        level: 'Intermediate',
        dots: 3,
        description: 'Editing photos for content and visual needs.',
      },
      {
        name: 'Video Editing',
        level: 'Intermediate',
        dots: 3,
        description: 'Editing short videos for content.',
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
        description:
          'Collaborating with others to get tasks done.',
      },
      {
        name: 'Problem Solving',
        level: 'Intermediate',
        dots: 3,
        description: 'Finding practical solutions to technical issues.',
      },
      {
        name: 'Administration',
        level: 'Intermediate',
        dots: 3,
        description: 'Keeping documents and records organized.',
      },
    ],
  },
];

// Grouped strictly from the 9 existing tools without adding new tools or proficiency claims
export const TOOL_CLUSTERS: ToolCluster[] = [
  {
    id: 'web-ai',
    title: 'Web & AI Workflow',
    tools: [
      {name: 'GitHub', icon: GitBranch},
      {name: 'Supabase', icon: Database},
      {name: 'Gemini', icon: Bot},
      {name: 'ChatGPT', icon: MessageSquare},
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

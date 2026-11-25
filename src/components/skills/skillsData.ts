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
    'Instalasi, troubleshooting hardware & software, dan perawatan perangkat.',
  icon: ServerCog,
};

export const SKILL_GROUPS: SkillGroup[] = [
  {
    id: 'tech',
    index: '01',
    title: 'Teknologi & Digital',
    icon: Cpu,
    skills: [
      {
        name: 'Website Development',
        level: 'Intermediate',
        dots: 3,
        description:
          'Membuat website portfolio dan landing page menggunakan AI tools.',
      },
      {
        name: 'GitHub',
        level: 'Intermediate',
        dots: 3,
        description: 'Menyimpan dan mengelola proyek website.',
      },
      {
        name: 'Supabase',
        level: 'Familiar',
        dots: 2,
        description:
          'Memahami dasar database dan autentikasi untuk website.',
      },
      {
        name: 'AI Tools',
        level: 'Proficient',
        dots: 5,
        description:
          'Menggunakan Gemini, ChatGPT untuk membantu membuat website, desain, dan konten.',
      },
      {
        name: 'Microsoft Office / Google Workspace',
        level: 'Proficient',
        dots: 5,
        description:
          'Membuat dokumen, spreadsheet, dan presentasi untuk kebutuhan administrasi.',
      },
    ],
  },
  {
    id: 'creative',
    index: '02',
    title: 'Kreatif',
    icon: Palette,
    skills: [
      {
        name: 'Desain Grafis',
        level: 'Intermediate',
        dots: 3,
        description:
          'Membuat desain sederhana untuk konten dan kebutuhan visual.',
      },
      {
        name: 'Editing Foto',
        level: 'Intermediate',
        dots: 3,
        description: 'Mengedit foto untuk konten dan keperluan visual.',
      },
      {
        name: 'Editing Video',
        level: 'Intermediate',
        dots: 3,
        description: 'Mengedit video pendek untuk konten.',
      },
    ],
  },
  {
    id: 'professional',
    index: '03',
    title: 'Komunikasi & Profesional',
    icon: Briefcase,
    skills: [
      {
        name: 'Kerja Tim',
        level: 'Proficient',
        dots: 5,
        description:
          'Bekerja sama dalam kelompok untuk menyelesaikan tugas.',
      },
      {
        name: 'Problem Solving',
        level: 'Intermediate',
        dots: 3,
        description: 'Mencari solusi saat menghadapi kendala teknis.',
      },
      {
        name: 'Administrasi',
        level: 'Intermediate',
        dots: 3,
        description: 'Mengelola dokumen dan data secara rapi.',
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
    focus: 'Memperdalam database & backend',
  },
  {
    index: '02',
    name: 'Website Development',
    focus: 'Memperdalam membuat website yang lebih rapi',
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

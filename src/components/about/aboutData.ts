import {
  BookOpen,
  Compass,
  Eye,
  Globe,
  RefreshCw,
  ServerCog,
} from 'lucide-react';

export const EDUCATION_RECORD = {
  degree: 'S1 Sistem Informasi',
  graduation: 'Lulus 2023',
} as const;

export const BACKGROUND_STORY =
  'Saya lulusan S1 Sistem Informasi (lulus 2023). Ketertarikan saya pada IT Support berawal dari kebiasaan membantu teman dan keluarga memperbaiki Laptop dan Ponsel, hingga akhirnya menjadi pekerjaan profesional saya.';

export const WORK_EXPERIENCE = [
  {
    company: 'PT. Aplikanusa Lintasarta',
    role: 'IT Support',
    period: 'Agustus 2025 - Agustus 2026',
    description:
      'Bertugas sebagai IT Support, menangani troubleshooting perangkat, mendukung operasional pengguna, dan menjaga perangkat tetap berjalan dengan baik.',
    isCurrent: true,
  },
  {
    company: 'PT. Bumi Karsa',
    role: 'Administrasi Peralatan',
    period: 'November 2023 - Juli 2025',
    description:
      'Mengelola administrasi peralatan pada Proyek Perbaikan Jalan Trans Sulawesi, Kalukku - Topoyo. Mengelola dokumen, data peralatan, dan koordinasi administrasi proyek.',
    isCurrent: false,
  },
] as const;

export const WHAT_I_DO = [
  {
    index: '01',
    title: 'IT Support',
    description:
      'Instalasi, troubleshooting hardware & software, dan perawatan perangkat.',
    icon: ServerCog,
  },
  {
    index: '02',
    title: 'AI-Assisted Web Development',
    description:
      'Membuat website portfolio dan landing page menggunakan AI tools, Supabase, dan GitHub.',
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
  'Saya suka memecahkan masalah teknis yang membuat pekerjaan orang lain menjadi lebih mudah.',
  'Saya senang mempelajari cara kerja perangkat dan tools baru secara langsung, bukan hanya dari teori.',
  'Saya percaya skill teknis yang baik harus disertai dengan komunikasi yang jelas dan sabar.',
] as const;

export const EXPLORING_SUMMARY =
  'Saat ini saya sedang mendalami pembuatan website dengan bantuan AI, penggunaan Supabase untuk database, dan pengelolaan proyek dengan GitHub. Saya juga terus mengasah kemampuan troubleshooting di bidang IT Support.';

export const EXPLORING_THREADS = [
  'Pembuatan website dengan bantuan AI',
  'Penggunaan Supabase untuk database',
  'Pengelolaan proyek dengan GitHub',
  'Troubleshooting di bidang IT Support',
] as const;

export const BEYOND_WORK_TEXT =
  'Di luar pekerjaan teknis, saya senang mengeksplorasi tools AI terbaru dan belajar hal baru secara mandiri setiap hari.';

export const LOOKING_FOR_TEXT =
  'Saya terbuka untuk kesempatan di bidang IT Support dan proyek pembuatan website sederhana. Saya senang bekerja dalam tim dan belajar dari pengalaman nyata.';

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

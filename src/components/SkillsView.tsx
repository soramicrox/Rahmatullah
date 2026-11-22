import {useState} from 'react';
import {motion} from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Check,
  Compass,
  Copy,
  Cpu,
  Eye,
  Mail,
  Palette,
  RefreshCw,
  ServerCog,
  Sparkles,
} from 'lucide-react';
import type {NavSection} from '../types/navigation';

interface SkillsViewProps {
  onSelectSection: (section: NavSection) => void;
}

interface SkillItem {
  name: string;
  level: 'Familiar' | 'Intermediate' | 'Proficient';
  dots: number;
  description: string;
}

interface SkillGroup {
  title: string;
  icon: typeof Cpu;
  skills: SkillItem[];
}

const EASE_OUT_CUBIC = [0.16, 1, 0.3, 1] as const;

const SKILL_GROUPS: SkillGroup[] = [
  {
    title: 'Teknologi & Digital',
    icon: Cpu,
    skills: [
      {
        name: 'Website Development',
        level: 'Intermediate',
        dots: 3,
        description: 'Membuat website portfolio dan landing page menggunakan AI tools.',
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
        description: 'Memahami dasar database dan autentikasi untuk website.',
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
    title: 'Kreatif',
    icon: Palette,
    skills: [
      {
        name: 'Desain Grafis',
        level: 'Intermediate',
        dots: 3,
        description: 'Membuat desain sederhana untuk konten dan kebutuhan visual.',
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
    title: 'Komunikasi & Profesional',
    icon: Briefcase,
    skills: [
      {
        name: 'Kerja Tim',
        level: 'Proficient',
        dots: 5,
        description: 'Bekerja sama dalam kelompok untuk menyelesaikan tugas.',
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

const TOOLS_AND_TECH = [
  'GitHub',
  'Supabase',
  'Gemini',
  'ChatGPT',
  'Canva',
  'CapCut',
  'Microsoft Word',
  'Excel',
  'Google Workspace',
] as const;

const PRINCIPLES = [
  {
    title: 'Curiosity',
    description: 'Always willing to explore and learn something new.',
    icon: Compass,
  },
  {
    title: 'Attention to Detail',
    description: 'Valuing quality and thoughtful execution.',
    icon: Eye,
  },
  {
    title: 'Adaptability',
    description: 'Open to new tools, ideas, and challenges.',
    icon: RefreshCw,
  },
  {
    title: 'Continuous Learning',
    description: 'Committed to developing knowledge and abilities.',
    icon: BookOpen,
  },
] as const;

const CURRENTLY_LEARNING = [
  {
    name: 'Supabase',
    focus: 'Memperdalam database & backend',
  },
  {
    name: 'Website Development',
    focus: 'Memperdalam membuat website yang lebih rapi',
  },
] as const;

function LevelDots({
  filled,
  total = 5,
  inverted = false,
}: {
  filled: number;
  total?: number;
  inverted?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-1" aria-hidden="true">
      {Array.from({length: total}).map((_, idx) => {
        const isFilled = idx < filled;
        return (
          <span
            key={idx}
            className={`h-2 w-2 rounded-full transition-colors ${
              inverted
                ? isFilled
                  ? 'bg-white'
                  : 'bg-white/25'
                : isFilled
                  ? 'bg-[#28018a]'
                  : 'bg-[#dfe4ec]'
            }`}
          />
        );
      })}
    </span>
  );
}

export function SkillsView({onSelectSection}: SkillsViewProps) {
  const [showContactCard, setShowContactCard] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const contactEmail = 'rahmatullah.surel@gmail.com';
  const gmailComposeUrl =
    'https://mail.google.com/mail/?view=cm&fs=1&to=rahmatullah.surel@gmail.com&su=Kerja%20Sama%20-%20Portfolio';

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(contactEmail);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 1800);
    } catch {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = contactEmail;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        if (document.execCommand('copy')) {
          setCopiedEmail(true);
          window.setTimeout(() => setCopiedEmail(false), 1800);
        }
        document.body.removeChild(textarea);
      } catch {
        setCopiedEmail(false);
      }
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-6 sm:px-12 lg:px-16">
      {/* 1. Header */}
      <motion.section
        aria-label="Skills introduction"
        initial={{opacity: 0, y: 12}}
        animate={{opacity: 1, y: 0}}
        transition={{duration: 0.4, ease: EASE_OUT_CUBIC}}
        className="pt-5 pb-12 sm:pt-28 sm:pb-16 lg:pt-32"
      >
        <div className="max-w-2xl">
          <div aria-hidden="true" className="mb-5 h-[2px] w-10 bg-[#0f2447] sm:mb-8" />
          <h1 className="font-[var(--font-display)] text-[clamp(2.2rem,4.4vw,3.6rem)] font-bold leading-[1.1] tracking-[-0.025em] text-[#0f2447] text-balance">
            Skills &amp; Capabilities
          </h1>
          <p className="mt-5 max-w-[50ch] text-lg leading-[1.65] text-[#2a3240] sm:text-xl">
            The abilities I&apos;ve developed, the tools I work with, and the knowledge
            I&apos;m continuously building.
          </p>
        </div>
      </motion.section>

      {/* 2. Core Competencies */}
      <section aria-label="Core Competencies" className="pb-16 sm:pb-20">
        <div className="mb-7">
          <h2 className="font-[var(--font-display)] text-2xl font-bold tracking-[-0.02em] text-[#0f2447]">
            Core Competencies
          </h2>
        </div>

        {/* Featured Specialist Card */}
        <article className="mb-6 rounded-2xl bg-[#0f2447] p-6 text-white shadow-[0_14px_34px_rgba(15,36,71,0.16)] sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] bg-white/12 text-white">
                  <ServerCog className="h-5 w-5" strokeWidth={1.75} />
                </span>
                <span className="text-xs font-semibold tracking-[0.06em] text-white/75 uppercase">
                  Core Specialty
                </span>
              </div>
              <h3 className="mt-4 font-[var(--font-display)] text-2xl font-bold tracking-[-0.015em] text-white sm:text-[1.7rem]">
                IT Support
              </h3>
              <p className="mt-2.5 text-sm leading-[1.65] text-white/85 sm:text-base">
                Instalasi, troubleshooting hardware &amp; software, dan perawatan perangkat.
              </p>
            </div>

            <div className="flex shrink-0 flex-col items-start gap-2 rounded-xl border border-white/15 bg-white/8 px-4 py-3 sm:items-end">
              <span className="text-sm font-semibold text-white">Proficient</span>
              <LevelDots filled={5} total={5} inverted />
            </div>
          </div>
        </article>

        {/* 3 Competency Category Cards */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {SKILL_GROUPS.map((group) => {
            const GroupIcon = group.icon;
            return (
              <article
                key={group.title}
                className="flex min-w-0 flex-col rounded-2xl border border-[#dfe4ec] bg-white p-6 shadow-[0_2px_14px_rgba(15,36,71,0.03)]"
              >
                <div className="flex items-center justify-between gap-3 border-b border-[#eef1f5] pb-4">
                  <h3 className="font-[var(--font-display)] text-lg font-semibold text-[#0f2447]">
                    {group.title}
                  </h3>
                  <GroupIcon
                    className="h-4 w-4 shrink-0 text-[#28018a]"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </div>

                <ul className="mt-4 divide-y divide-[#eef1f5]">
                  {group.skills.map((skill) => (
                    <li
                      key={skill.name}
                      className="py-3.5 first:pt-1 last:pb-0"
                    >
                      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                        <span className="text-sm font-medium text-[#1e2430]">
                          {skill.name}
                        </span>
                        <div className="flex shrink-0 items-center gap-2.5">
                          <span className="text-xs font-medium text-[#4b5565]">
                            {skill.level}
                          </span>
                          <LevelDots filled={skill.dots} total={5} />
                        </div>
                      </div>
                      <p className="mt-1.5 text-xs leading-[1.6] text-[#4b5565]">
                        {skill.description}
                      </p>
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      </section>

      {/* 3. Tools & Technologies */}
      <section
        aria-label="Tools and Technologies"
        className="border-t border-[#dfe4ec] py-14 sm:py-16"
      >
        <div className="max-w-3xl">
          <h2 className="font-[var(--font-display)] text-2xl font-bold tracking-[-0.02em] text-[#0f2447]">
            Tools &amp; Technologies
          </h2>
          <div className="mt-6 flex flex-wrap gap-2.5">
            {TOOLS_AND_TECH.map((tool) => (
              <span
                key={tool}
                className="inline-flex items-center rounded-[11px] border border-[#dfe4ec] bg-white px-4 py-2 text-sm font-medium text-[#0f2447] shadow-[0_1px_4px_rgba(15,36,71,0.03)]"
              >
                {tool}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* 4. How I Work */}
      <section
        aria-label="How I Work"
        className="border-t border-[#dfe4ec] py-14 sm:py-16"
      >
        <div className="max-w-2xl">
          <h2 className="font-[var(--font-display)] text-2xl font-bold tracking-[-0.02em] text-[#0f2447]">
            How I Work
          </h2>
          <p className="mt-2.5 text-base leading-[1.6] text-[#4b5565]">
            The principles behind the way I approach work and learning.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {PRINCIPLES.map((item) => {
            const PrincipleIcon = item.icon;
            return (
              <article
                key={item.title}
                className="flex min-w-0 flex-col rounded-2xl border border-[#dfe4ec] bg-white p-6 shadow-[0_2px_14px_rgba(15,36,71,0.03)]"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-[11px] bg-[#f7f8fa] text-[#28018a]">
                  <PrincipleIcon className="h-5 w-5" strokeWidth={1.75} />
                </span>
                <h3 className="mt-4 font-[var(--font-display)] text-base font-semibold text-[#0f2447]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-[1.6] text-[#4b5565]">
                  {item.description}
                </p>
              </article>
            );
          })}
        </div>
      </section>

      {/* 5. Currently Learning */}
      <section
        aria-label="Currently Learning"
        className="border-t border-[#dfe4ec] py-14 sm:py-16"
      >
        <div className="max-w-3xl">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-5 w-5 text-[#28018a]" strokeWidth={1.75} />
            <h2 className="font-[var(--font-display)] text-2xl font-bold tracking-[-0.02em] text-[#0f2447]">
              Currently Learning
            </h2>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
            {CURRENTLY_LEARNING.map((item) => (
              <article
                key={item.name}
                className="rounded-2xl border border-[#dfe4ec] bg-white p-6 shadow-[0_2px_14px_rgba(15,36,71,0.03)]"
              >
                <h3 className="font-[var(--font-display)] text-lg font-semibold text-[#0f2447]">
                  {item.name}
                </h3>
                <p className="mt-1.5 text-sm leading-[1.6] text-[#4b5565]">{item.focus}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Closing CTA */}
      <section
        aria-label="Next steps"
        className="border-t border-[#dfe4ec] py-14 sm:py-20"
      >
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-[#dfe4ec] bg-white p-6 sm:flex-row sm:items-center sm:p-8">
          <div>
            <h2 className="font-[var(--font-display)] text-xl font-bold tracking-[-0.015em] text-[#0f2447] sm:text-2xl">
              Interested in working together?
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#4b5565] sm:text-base">
              Explore selected builds or reach out directly for collaborations and IT
              support.
            </p>
          </div>

          <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
            <button
              type="button"
              onClick={() => onSelectSection('Projects')}
              className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-[11px] bg-[#28018a] px-5 py-2.5 text-sm font-medium whitespace-nowrap text-white transition-all duration-[250ms] ease-out hover:bg-[#1e016b] sm:flex-initial"
            >
              <span>View My Projects</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              onClick={() => setShowContactCard((prev) => !prev)}
              aria-expanded={showContactCard}
              className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-[11px] border border-[#dfe4ec] bg-[#f7f8fa] px-5 py-2.5 text-sm font-medium whitespace-nowrap text-[#0f2447] transition-all duration-[250ms] ease-out hover:border-[#28018a] hover:bg-[#28018a] hover:text-white sm:flex-initial"
            >
              <Mail className="h-4 w-4" strokeWidth={1.75} />
              <span>Contact Me</span>
            </button>
          </div>
        </div>

        {showContactCard && (
          <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-[#28018a]/25 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#4b5565]">Direct Email</p>
              <a
                href={`mailto:${contactEmail}?subject=Kerja%20Sama%20-%20Portfolio`}
                className="mt-0.5 inline-block break-all text-base font-semibold text-[#0f2447] underline decoration-[#28018a]/35 underline-offset-4 transition-colors hover:text-[#28018a]"
              >
                {contactEmail}
              </a>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={gmailComposeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-[11px] bg-[#28018a] px-4 py-2 text-xs font-medium whitespace-nowrap text-white transition-all duration-[250ms] ease-out hover:bg-[#1e016b]"
              >
                <Mail className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Send Email</span>
              </a>
              <button
                type="button"
                onClick={handleCopyEmail}
                aria-live="polite"
                className="inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-[11px] border border-[#dfe4ec] bg-[#f7f8fa] px-3.5 py-2 text-xs font-medium whitespace-nowrap text-[#0f2447] transition-all duration-[250ms] ease-out hover:border-[#28018a] hover:bg-[#28018a] hover:text-white"
              >
                {copiedEmail ? (
                  <>
                    <Check className="h-3.5 w-3.5" strokeWidth={2} />
                    <span>Email copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

import {useState} from 'react';
import {motion} from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Check,
  Compass,
  Copy,
  Eye,
  Globe,
  GraduationCap,
  HeartHandshake,
  Layers,
  Mail,
  RefreshCw,
  ServerCog,
  Sparkles,
} from 'lucide-react';
import type {NavSection} from '../types/navigation';

interface AboutViewProps {
  onSelectSection: (section: NavSection) => void;
}

const EASE_OUT_CUBIC = [0.16, 1, 0.3, 1] as const;

const WORK_EXPERIENCE = [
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

const WHAT_I_DO = [
  {
    title: 'IT Support',
    description:
      'Instalasi, troubleshooting hardware & software, dan perawatan perangkat.',
    icon: ServerCog,
  },
  {
    title: 'AI-Assisted Web Development',
    description:
      'Membuat website portfolio dan landing page menggunakan AI tools, Supabase, dan GitHub.',
    icon: Globe,
  },
] as const;

const APPROACH_PRINCIPLES = [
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

const A_FEW_THINGS = [
  'Saya suka memecahkan masalah teknis yang membuat pekerjaan orang lain menjadi lebih mudah.',
  'Saya senang mempelajari cara kerja perangkat dan tools baru secara langsung, bukan hanya dari teori.',
  'Saya percaya skill teknis yang baik harus disertai dengan komunikasi yang jelas dan sabar.',
] as const;

export function AboutView({onSelectSection}: AboutViewProps) {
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
        aria-label="About introduction"
        initial={{opacity: 0, y: 12}}
        animate={{opacity: 1, y: 0}}
        transition={{duration: 0.4, ease: EASE_OUT_CUBIC}}
        className="pt-5 pb-12 sm:pt-28 sm:pb-16 lg:pt-32"
      >
        <div className="max-w-3xl">
          <div aria-hidden="true" className="mb-5 h-[2px] w-10 bg-[#0f2447] sm:mb-8" />
          <h1 className="font-[var(--font-display)] text-[clamp(2.2rem,4.4vw,3.6rem)] font-bold leading-[1.1] tracking-[-0.025em] text-[#0f2447] text-balance">
            A Little More About Me
          </h1>
          <p className="mt-5 max-w-[60ch] text-lg leading-[1.65] text-[#2a3240] sm:text-xl">
            I&apos;m someone who enjoys learning, exploring new possibilities, and
            discovering how things work. I believe that personal growth comes from
            curiosity, experience, and the willingness to step beyond what is familiar.
          </p>
        </div>
      </motion.section>

      {/* 2. My Background */}
      <section
        aria-label="My Background"
        className="border-t border-[#dfe4ec] py-14 sm:py-16"
      >
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-4">
            <div className="flex items-center gap-2.5">
              <GraduationCap className="h-5 w-5 text-[#28018a]" strokeWidth={1.75} />
              <h2 className="font-[var(--font-display)] text-2xl font-bold tracking-[-0.02em] text-[#0f2447]">
                My Background
              </h2>
            </div>
            <p className="mt-2 text-sm font-medium text-[#4b5565]">
              S1 Sistem Informasi · Lulus 2023
            </p>
          </div>

          <div className="lg:col-span-8">
            <div className="rounded-2xl border border-[#dfe4ec] bg-white p-6 shadow-[0_2px_14px_rgba(15,36,71,0.03)] sm:p-8">
              <p className="text-base leading-[1.75] text-[#1e2430] sm:text-[17px]">
                Saya lulusan S1 Sistem Informasi (lulus 2023). Ketertarikan saya pada IT
                Support berawal dari kebiasaan membantu teman dan keluarga memperbaiki
                Laptop dan Ponsel, hingga akhirnya menjadi pekerjaan profesional saya.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Work Experience Timeline */}
      <section
        aria-label="Work Experience"
        className="border-t border-[#dfe4ec] py-14 sm:py-16"
      >
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-4">
            <div className="flex items-center gap-2.5">
              <Briefcase className="h-5 w-5 text-[#28018a]" strokeWidth={1.75} />
              <h2 className="font-[var(--font-display)] text-2xl font-bold tracking-[-0.02em] text-[#0f2447]">
                Work Experience
              </h2>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-[#4b5565]">
              Perjalanan pengalaman kerja profesional dan kontribusi langsung di lapangan.
            </p>
          </div>

          <div className="lg:col-span-8">
            <ol className="relative space-y-6 before:absolute before:top-3 before:bottom-3 before:left-[11px] before:w-[2px] before:bg-[#dfe4ec]">
              {WORK_EXPERIENCE.map((job) => (
                <li key={job.company} className="relative pl-9 sm:pl-10">
                  <span
                    aria-hidden="true"
                    className={`absolute top-6 left-0 flex h-6 w-6 items-center justify-center rounded-full border-2 ${
                      job.isCurrent
                        ? 'border-[#28018a] bg-[#28018a]'
                        : 'border-[#0f2447] bg-white'
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        job.isCurrent ? 'bg-white' : 'bg-[#0f2447]'
                      }`}
                    />
                  </span>

                  <article className="rounded-2xl border border-[#dfe4ec] bg-white p-6 shadow-[0_2px_14px_rgba(15,36,71,0.03)]">
                    <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                      <h3 className="font-[var(--font-display)] text-lg font-bold text-[#0f2447]">
                        {job.company}
                      </h3>
                      <span className="text-xs font-medium text-[#28018a] sm:shrink-0 sm:text-sm">
                        {job.period}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-[#1e2430]">{job.role}</p>
                    <p className="mt-3 text-sm leading-[1.7] text-[#4b5565]">
                      {job.description}
                    </p>
                  </article>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* 4. What I Do */}
      <section
        aria-label="What I Do"
        className="border-t border-[#dfe4ec] py-14 sm:py-16"
      >
        <h2 className="font-[var(--font-display)] text-2xl font-bold tracking-[-0.02em] text-[#0f2447]">
          What I Do
        </h2>

        <div className="mt-7 grid grid-cols-1 gap-6 md:grid-cols-2">
          {WHAT_I_DO.map((item) => {
            const Icon = item.icon;
            return (
              <article
                key={item.title}
                className="flex min-w-0 flex-col rounded-2xl border border-[#dfe4ec] bg-white p-6 shadow-[0_2px_14px_rgba(15,36,71,0.03)] sm:p-7"
              >
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-[11px] bg-[#f7f8fa] text-[#28018a]">
                  <Icon className="h-5 w-5" strokeWidth={1.75} />
                </span>
                <h3 className="mt-4 font-[var(--font-display)] text-lg font-bold text-[#0f2447]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-[1.65] text-[#4b5565] sm:text-[15px]">
                  {item.description}
                </p>
              </article>
            );
          })}
        </div>
      </section>

      {/* 5. My Approach */}
      <section
        aria-label="My Approach"
        className="border-t border-[#dfe4ec] py-14 sm:py-16"
      >
        <h2 className="font-[var(--font-display)] text-2xl font-bold tracking-[-0.02em] text-[#0f2447]">
          My Approach
        </h2>

        <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {APPROACH_PRINCIPLES.map((item) => {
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

      {/* A Few Things About Me */}
      <section
        aria-label="A Few Things About Me"
        className="border-t border-[#dfe4ec] py-14 sm:py-16"
      >
        <h2 className="font-[var(--font-display)] text-2xl font-bold tracking-[-0.02em] text-[#0f2447]">
          A Few Things About Me
        </h2>

        <div className="mt-7 grid grid-cols-1 gap-5 md:grid-cols-3">
          {A_FEW_THINGS.map((point, index) => (
            <article
              key={point}
              className="flex min-w-0 flex-col rounded-2xl border border-[#dfe4ec] bg-white p-6 shadow-[0_2px_14px_rgba(15,36,71,0.03)]"
            >
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#f7f8fa] font-mono text-xs font-semibold text-[#28018a] tabular-nums">
                0{index + 1}
              </span>
              <p className="mt-4 text-sm leading-[1.7] text-[#2a3240] sm:text-[15px]">
                {point}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Currently Exploring */}
      <section
        aria-label="Currently Exploring"
        className="border-t border-[#dfe4ec] py-14 sm:py-16"
      >
        <article className="rounded-2xl border border-[#dfe4ec] bg-white p-6 shadow-[0_2px_14px_rgba(15,36,71,0.03)] sm:p-8">
          <div className="flex items-center gap-2.5">
            <Layers className="h-5 w-5 text-[#28018a]" strokeWidth={1.75} />
            <h2 className="font-[var(--font-display)] text-xl font-bold tracking-[-0.015em] text-[#0f2447] sm:text-2xl">
              Currently Exploring
            </h2>
          </div>
          <p className="mt-3 max-w-[68ch] text-sm leading-[1.75] text-[#2a3240] sm:text-[15px]">
            Saat ini saya sedang mendalami pembuatan website dengan bantuan AI, penggunaan
            Supabase untuk database, dan pengelolaan proyek dengan GitHub. Saya juga terus
            mengasah kemampuan troubleshooting di bidang IT Support.
          </p>
        </article>
      </section>

      {/* 6. Beyond Work & 7. What I'm Looking For */}
      <section
        aria-label="Beyond Work and Looking For"
        className="border-t border-[#dfe4ec] py-14 sm:py-16"
      >
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <article className="rounded-2xl border border-[#dfe4ec] bg-white p-6 shadow-[0_2px_14px_rgba(15,36,71,0.03)] sm:p-7">
            <div className="flex items-center gap-2.5">
              <Sparkles className="h-5 w-5 text-[#28018a]" strokeWidth={1.75} />
              <h2 className="font-[var(--font-display)] text-xl font-bold tracking-[-0.015em] text-[#0f2447]">
                Beyond Work
              </h2>
            </div>
            <p className="mt-3 text-sm leading-[1.7] text-[#2a3240] sm:text-[15px]">
              Di luar pekerjaan teknis, saya senang mengeksplorasi tools AI terbaru dan
              belajar hal baru secara mandiri setiap hari.
            </p>
          </article>

          <article className="rounded-2xl border border-[#dfe4ec] bg-white p-6 shadow-[0_2px_14px_rgba(15,36,71,0.03)] sm:p-7">
            <div className="flex items-center gap-2.5">
              <HeartHandshake className="h-5 w-5 text-[#28018a]" strokeWidth={1.75} />
              <h2 className="font-[var(--font-display)] text-xl font-bold tracking-[-0.015em] text-[#0f2447]">
                What I&apos;m Looking For
              </h2>
            </div>
            <p className="mt-3 text-sm leading-[1.7] text-[#2a3240] sm:text-[15px]">
              Saya terbuka untuk kesempatan di bidang IT Support dan proyek pembuatan
              website sederhana. Saya senang bekerja dalam tim dan belajar dari pengalaman
              nyata.
            </p>
          </article>
        </div>
      </section>

      {/* 8. CTA */}
      <section aria-label="Contact call to action" className="border-t border-[#dfe4ec] py-14 sm:py-20">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-[#dfe4ec] bg-white p-6 sm:flex-row sm:items-center sm:p-8">
          <div>
            <h2 className="font-[var(--font-display)] text-xl font-bold tracking-[-0.015em] text-[#0f2447] sm:text-2xl">
              Let&apos;s connect and collaborate
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#4b5565] sm:text-base">
              See what I&apos;ve been building or reach out directly via email.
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

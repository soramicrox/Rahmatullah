import {useCallback, useState} from 'react';
import {motion} from 'motion/react';
import {
  ArrowRight,
  Clock,
  Code2,
  Cpu,
  Layers,
  Play,
  Smartphone,
  Target,
  Trophy,
  UserCheck,
} from 'lucide-react';
import type {NavSection} from '../types/navigation';
import {
  formatDuration,
  loadGameStats,
  type LocalGameStats,
} from './game/gameData';
import {CastlePreviewSvg} from './game/CastlePreviewSvg';
import {GameModal} from './game/GameModal';
import '../styles/projects/projects.css';

interface ProjectsViewProps {
  onSelectSection?: (section: NavSection) => void;
}

const EASE_OUT_CUBIC = [0.16, 1, 0.3, 1] as const;
const GITHUB_REPO_URL = 'https://github.com/soramicrox/Rahmatullah';

const CASE_STUDY_ANCHORS = [
  {index: '01', label: 'Ringkasan & Tujuan Proyek', targetId: 'case-summary'},
  {index: '02', label: 'Apa yang Saya Kerjakan', targetId: 'case-role'},
  {index: '03', label: 'Teknologi & Optimasi Mobile', targetId: 'case-tech'},
] as const;

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Konsep Gameplay & Struktur Fitur',
    desc: 'Merancang alur permainan strategi benteng (ekonomi, pertahanan dinding, rekrutmen pasukan, dan AI gelombang musuh) agar seru sekaligus ringkas untuk sesi web & mobile.',
  },
  {
    step: '02',
    title: 'Arsitektur Kode & AI-Assisted Development',
    desc: 'Memecah aplikasi ke modul terstruktur (engine 3D, data konfigurasi, HUD, dan lobby fullscreen) menggunakan alur pengembangan berbantuan AI yang terarah.',
  },
  {
    step: '03',
    title: 'Desain Antarmuka Responsif',
    desc: 'Menyesuaikan palet warna, tipografi, tombol sentuh, serta mode landscape otomatis agar konsisten dengan portofolio dan nyaman dimainkan di layar ponsel.',
  },
  {
    step: '04',
    title: 'Debugging, Uji Mobile & Deployment',
    desc: 'Menguji performa WebGL di perangkat mobile, memperbaiki kendala memori/orientasi layar, serta menyiapkan build otomatis melalui GitHub & Vercel.',
  },
] as const;

const OPTIMIZATION_ITEMS = [
  {
    title: 'Aset 3D Prosedural via Kode',
    desc: 'Benteng, pohon palem, batu, dinding, dan pasukan dibangun langsung dari geometri low-poly sederhana—tanpa mengunduh file model 3D (.glb) yang berat.',
  },
  {
    title: 'Dynamic Lazy-Loading Engine',
    desc: 'Library @babylonjs/core hanya diunduh ketika tombol Masuk & Mainkan Game diklik, sehingga halaman utama portofolio tetap terbuka instan.',
  },
  {
    title: 'Instancing & Frozen Matrices',
    desc: 'Tile tanah dan properti berulang digambar ulang dengan GPU instancing serta matrix statis dibekukan untuk menekan beban CPU di ponsel.',
  },
  {
    title: 'Pre-Warming Shader & Layar Penuh',
    desc: 'Layar loading benar-benar menunggu scene siap dan merender 2 frame awal sebelum menampilkan lobby agar transisi masuk ke pertempuran mulus.',
  },
] as const;

const TECH_STACK = [
  {name: 'Babylon.js', role: 'Mesin render 3D WebGL & bayangan ringan'},
  {name: 'React & TypeScript', role: 'State permainan, lobby, dan HUD responsif'},
  {name: 'Tailwind CSS', role: 'Sistem desain portofolio & tata letak mobile'},
  {name: 'LocalStorage', role: 'Menyimpan rekor kemenangan & preferensi grafis'},
] as const;

export function ProjectsView({onSelectSection}: ProjectsViewProps) {
  const [isGameOpen, setIsGameOpen] = useState(false);
  const [stats, setStats] = useState<LocalGameStats>(() => loadGameStats());

  const refreshStats = useCallback(() => {
    setStats(loadGameStats());
  }, []);

  const scrollToTarget = (targetId: string) => {
    const target = document.getElementById(targetId);
    if (target) {
      target.scrollIntoView({behavior: 'smooth', block: 'start'});
    }
  };

  // Trigger fullscreen & landscape orientation lock synchronously inside user gesture
  const handleLaunchGame = async () => {
    setIsGameOpen(true);

    try {
      const el = document.documentElement;
      if (!document.fullscreenElement && typeof el.requestFullscreen === 'function') {
        await el.requestFullscreen();
      }
    } catch {
      // Fallback for browsers without Fullscreen API (e.g., iOS Safari)
    }

    try {
      const orientation = screen.orientation as unknown as {
        lock?: (type: string) => Promise<void>;
      };
      if (orientation && typeof orientation.lock === 'function') {
        await orientation.lock('landscape');
      }
    } catch {
      // Fallback handled by portrait rotation guard inside GameModal
    }
  };

  return (
    <div className="projects-page-root">
      {/* Subtle architectural atmosphere matching Skills & About */}
      <div
        aria-hidden="true"
        className="projects-page-grid pointer-events-none absolute inset-x-0 top-0 h-[720px]"
      />
      <div
        aria-hidden="true"
        className="projects-page-glow pointer-events-none absolute inset-0"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-6 sm:px-12 lg:px-16">
        {/* Quiet editorial index bar */}
        <motion.div
          initial={{opacity: 0, y: 8}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.4, ease: EASE_OUT_CUBIC}}
          className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-[var(--color-border)] pt-5 pb-4 text-xs font-medium text-[var(--color-text-muted)] sm:pt-24 sm:pb-4 lg:pt-28"
        >
          <div className="flex items-center gap-2.5">
            <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-[var(--color-amber)]" />
            <span className="font-mono tracking-[0.06em] text-[var(--color-navy)]">
              FEATURED PROJECTS / 003
            </span>
          </div>

          <span className="text-xs text-[var(--color-text-muted)]">
            Interactive 3D RTS &amp; Case Study
          </span>
        </motion.div>

        {/* Page Hero Header */}
        <motion.section
          aria-label="Projects introduction"
          initial={{opacity: 0, y: 14}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.45, ease: EASE_OUT_CUBIC}}
          className="pt-10 pb-12 sm:pt-14 sm:pb-14 lg:pt-16"
        >
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <div aria-hidden="true" className="mb-6 flex items-center gap-2 sm:mb-7">
                <span className="h-[2px] w-10 bg-[var(--color-navy)]" />
                <span className="h-[2px] w-3 bg-[var(--color-amber)]" />
              </div>

              <h1 className="font-[var(--font-display)] text-[clamp(2.25rem,4.6vw,3.9rem)] font-bold leading-[1.08] tracking-[-0.028em] text-[var(--color-navy)] text-balance">
                Sand &amp; Crown<span className="text-[var(--color-amber)]">.</span>
              </h1>
              <p className="mt-5 max-w-[56ch] text-base leading-[1.7] text-[var(--color-text-secondary)] sm:text-lg lg:text-[1.15rem]">
                Studi kasus aplikasi web 3D interaktif yang menggabungkan desain pengalaman
                pengguna, arsitektur kode modern, dan optimasi performa untuk perangkat mobile.
              </p>
            </div>

            <nav
              aria-label="Case study sections"
              className="border-t border-[var(--color-border)] pt-5 lg:col-span-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8"
            >
              <ul className="space-y-2.5">
                {CASE_STUDY_ANCHORS.map((anchor) => (
                  <li key={anchor.targetId}>
                    <button
                      type="button"
                      onClick={() => scrollToTarget(anchor.targetId)}
                      className="group flex w-full cursor-pointer items-center justify-between gap-3 py-1 text-left text-sm font-medium text-[var(--color-navy)]"
                    >
                      <span className="flex items-center gap-2.5">
                        <span className="font-mono text-xs font-semibold text-[var(--color-navy)] tabular-nums">
                          {anchor.index}
                        </span>
                        <span className="transition-[text-decoration-color] group-hover:underline group-hover:decoration-[var(--color-amber)] group-hover:decoration-2 group-hover:underline-offset-4">
                          {anchor.label}
                        </span>
                      </span>
                      <span
                        aria-hidden="true"
                        className="h-[1px] w-5 bg-[var(--color-border)] transition-all duration-200 group-hover:w-8 group-hover:bg-[var(--color-amber)]"
                      />
                    </button>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </motion.section>

        {/* Architectural section divider */}
        <div aria-hidden="true" className="relative flex items-center justify-center">
          <div className="h-[1px] w-full bg-[var(--color-border)]" />
          <span className="absolute flex h-5 w-5 items-center justify-center bg-[var(--color-linen)]">
            <span className="h-1.5 w-1.5 rotate-45 border border-[var(--color-navy)]/50 bg-[var(--color-amber)]" />
          </span>
        </div>

        {/* COMPACT DEEP NAVY HERO SHOWCASE CARD */}
        <motion.section
          aria-label="Project showcase launcher"
          initial={{opacity: 0, y: 16}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.5, delay: 0.08, ease: EASE_OUT_CUBIC}}
          className="pt-10 pb-14 sm:pt-12 sm:pb-16"
        >
          <div className="relative overflow-hidden rounded-3xl border border-[#0F1E36] bg-[#0F1E36] text-[#FAF8F3] shadow-[0_22px_58px_rgba(15,30,54,0.22)]">
            <div
              aria-hidden="true"
              className="launcher-grid-pattern pointer-events-none absolute inset-0 opacity-65"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[#F5A623]/12 blur-3xl"
            />

            <div className="relative z-10 grid grid-cols-1 items-center gap-8 p-6 sm:p-8 lg:grid-cols-12 lg:gap-10 lg:p-10">
              {/* Left Column: Title, Summary, Metadata Badges, 2 Buttons */}
              <div className="lg:col-span-7">
                <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#F5A623]">
                  <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-[#F5A623]" />
                  <span>Featured Showcase</span>
                </div>

                <h2 className="mt-3 font-[var(--font-display)] text-2xl font-bold tracking-[-0.025em] text-[#FAF8F3] sm:text-3xl lg:text-[2.35rem]">
                  Sand &amp; Crown: 3D Web RTS
                </h2>

                <p className="mt-3.5 max-w-[56ch] text-sm leading-[1.72] text-slate-300 sm:text-base">
                  Game strategi real-time 3D bertema benteng gurun yang dibangun ringan langsung
                  di browser tanpa perlu unduhan aset berat. Pemain dapat membangun ekonomi,
                  memperkuat pertahanan, dan memimpin pasukan melawan AI dalam mode layar penuh
                  yang dioptimalkan untuk desktop maupun mobile landscape.
                </p>

                {/* Quick Metadata Tags */}
                <div className="mt-5 flex flex-wrap gap-2">
                  <span className="inline-flex items-center rounded-lg border border-[#F5A623]/35 bg-[#F5A623]/12 px-2.5 py-1 text-[11px] font-medium text-[#F5A623]">
                    Role: Solo Creator &amp; AI-Assisted Dev
                  </span>
                  <span className="inline-flex items-center rounded-lg border border-white/15 bg-white/7 px-2.5 py-1 text-[11px] font-medium text-slate-200">
                    Tech: Babylon.js, React, Tailwind
                  </span>
                  <span className="inline-flex items-center rounded-lg border border-white/15 bg-white/7 px-2.5 py-1 text-[11px] font-medium text-slate-200">
                    Platform: Web &amp; Mobile Landscape
                  </span>
                </div>

                {/* ONLY 2 Action Buttons */}
                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => void handleLaunchGame()}
                    className="group inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2.5 rounded-[12px] bg-[#F5A623] px-6 py-3 text-sm font-bold whitespace-nowrap text-[#0F1E36] shadow-[0_10px_28px_rgba(245,166,35,0.34)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#FFB73B] sm:text-[15px]"
                  >
                    <Play
                      className="h-4 w-4 fill-[#0F1E36] transition-transform group-hover:scale-110"
                      strokeWidth={2}
                    />
                    <span>Masuk &amp; Mainkan Game</span>
                  </button>

                  <a
                    href={GITHUB_REPO_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[12px] border border-white/22 bg-white/7 px-5 py-3 text-sm font-semibold whitespace-nowrap text-[#FAF8F3] transition-colors hover:border-[#F5A623]/60 hover:bg-white/14"
                  >
                    <Code2 className="h-4 w-4 text-[#F5A623]" strokeWidth={2} />
                    <span>Source Code</span>
                  </a>
                </div>
              </div>

              {/* Right Column: Inline SVG Low-Poly Castle Preview + Local Stats Badge */}
              <div className="relative lg:col-span-5">
                <div className="overflow-hidden rounded-2xl border border-white/12 bg-[#0B172B] p-2 shadow-[0_14px_38px_rgba(0,0,0,0.35)]">
                  <CastlePreviewSvg />
                  <div className="mt-2 flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0F1E36]/95 px-3.5 py-2.5 text-xs">
                    <div className="flex items-center gap-2 text-slate-200">
                      <Trophy className="h-3.5 w-3.5 text-[#F5A623]" strokeWidth={2} />
                      <span className="font-mono tabular-nums">
                        <strong className="text-[#FAF8F3]">{stats.matchesWon}</strong>{' '}
                        Matches Won
                      </span>
                    </div>
                    <span className="text-white/20">|</span>
                    <div className="flex items-center gap-1.5 text-slate-200">
                      <Clock className="h-3.5 w-3.5 text-[#F5A623]" strokeWidth={2} />
                      <span className="font-mono tabular-nums">
                        {stats.fastestVictorySeconds !== null
                          ? formatDuration(stats.fastestVictorySeconds)
                          : '—'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.section>

        {/* HRD-FRIENDLY PORTFOLIO CASE STUDY CARDS */}
        <section
          aria-label="Portfolio case study"
          className="space-y-6 pb-16 sm:space-y-8 sm:pb-24"
        >
          {/* 01 · Ringkasan & Tujuan Proyek */}
          <article
            id="case-summary"
            className="scroll-mt-24 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[0_6px_24px_rgba(20,33,61,0.04)] sm:p-8 lg:p-10"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--color-border)] pb-4">
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs font-bold text-[var(--color-navy)] tabular-nums">
                  01
                </span>
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-amber)]" />
                <h2 className="font-[var(--font-display)] text-xl font-bold tracking-[-0.02em] text-[var(--color-navy)] sm:text-2xl">
                  Ringkasan &amp; Tujuan Proyek
                </h2>
              </div>
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--color-text-muted)]">
                <Target className="h-3.5 w-3.5" strokeWidth={1.75} />
                Project Goal
              </span>
            </div>

            <div className="mt-5 space-y-4 text-sm leading-[1.76] text-[var(--color-text-secondary)] sm:text-base">
              <p>
                Proyek ini dibuat untuk membuktikan bahwa aplikasi web 3D yang kompleks—seperti
                game strategi real-time dengan ekonomi, pembangunan benteng, pertempuran AI, dan
                HUD interaktif—dapat berjalan cepat dan ringan langsung di browser ponsel tanpa
                instalasi maupun aset berukuran besar.
              </p>
              <p>
                Seluruh mekanisme inti dirancang ulang dari nol dengan dunia, nama kerajaan, dan
                visual low-poly orisinal agar aman dari sisi hak cipta, tetap selaras dengan
                estetika editorial portofolio, serta menyimpan riwayat permainan secara lokal di
                perangkat pengguna.
              </p>
            </div>
          </article>

          {/* 02 · Apa yang Saya Kerjakan (Role & Workflow) */}
          <article
            id="case-role"
            className="scroll-mt-24 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[0_6px_24px_rgba(20,33,61,0.04)] sm:p-8 lg:p-10"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--color-border)] pb-4">
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs font-bold text-[var(--color-navy)] tabular-nums">
                  02
                </span>
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-amber)]" />
                <h2 className="font-[var(--font-display)] text-xl font-bold tracking-[-0.02em] text-[var(--color-navy)] sm:text-2xl">
                  Apa yang Saya Kerjakan (Role &amp; Workflow)
                </h2>
              </div>
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--color-text-muted)]">
                <UserCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
                End-to-End Ownership
              </span>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
              {WORKFLOW_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="rounded-xl border border-[var(--color-border)] bg-[var(--color-linen)]/50 p-4.5"
                >
                  <div className="flex items-center gap-2 font-mono text-[11px] font-bold text-[var(--color-navy)] tabular-nums">
                    <span className="h-1.5 w-1.5 rotate-45 bg-[var(--color-amber)]" />
                    <span>TAHAP {item.step}</span>
                  </div>
                  <h3 className="mt-2 font-[var(--font-display)] text-base font-bold text-[var(--color-navy)]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--color-text-secondary)]">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </article>

          {/* 03 · Teknologi & Optimasi Performa Mobile */}
          <article
            id="case-tech"
            className="scroll-mt-24 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[0_6px_24px_rgba(20,33,61,0.04)] sm:p-8 lg:p-10"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--color-border)] pb-4">
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs font-bold text-[var(--color-navy)] tabular-nums">
                  03
                </span>
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-amber)]" />
                <h2 className="font-[var(--font-display)] text-xl font-bold tracking-[-0.02em] text-[var(--color-navy)] sm:text-2xl">
                  Teknologi &amp; Optimasi Performa Mobile
                </h2>
              </div>
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--color-text-muted)]">
                <Cpu className="h-3.5 w-3.5" strokeWidth={1.75} />
                Stack &amp; Engineering
              </span>
            </div>

            <p className="mt-5 max-w-[74ch] text-sm leading-[1.72] text-[var(--color-text-secondary)] sm:text-base">
              Tantangan utama proyek web 3D adalah menjaga kecepatan akses awal dan kelancaran
              frame rate di ponsel. Berikut pendekatan praktis yang diterapkan agar aplikasi tetap
              ringan bagi pengguna:
            </p>

            <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:col-span-8">
                {OPTIMIZATION_ITEMS.map((item) => (
                  <div
                    key={item.title}
                    className="rounded-xl border border-[var(--color-border)] bg-[var(--color-linen)]/45 p-4"
                  >
                    <h3 className="flex items-center gap-2 font-[var(--font-display)] text-[15px] font-bold text-[var(--color-navy)]">
                      <Smartphone
                        className="h-4 w-4 shrink-0 text-[var(--color-amber)]"
                        strokeWidth={2}
                      />
                      <span>{item.title}</span>
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[var(--color-text-secondary)]">
                      {item.desc}
                    </p>
                  </div>
                ))}
              </div>

              <div className="flex flex-col gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-linen)]/35 p-4 lg:col-span-4">
                <p className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.06em] text-[var(--color-navy)]">
                  <Layers className="h-3.5 w-3.5 text-[var(--color-amber)]" strokeWidth={2} />
                  <span>Tech Stack</span>
                </p>
                <ul className="divide-y divide-[var(--color-border)]">
                  {TECH_STACK.map((stack) => (
                    <li key={stack.name} className="py-2.5 first:pt-1 last:pb-1">
                      <p className="font-[var(--font-display)] text-sm font-bold text-[var(--color-navy)]">
                        {stack.name}
                      </p>
                      <p className="text-xs leading-relaxed text-[var(--color-text-muted)]">
                        {stack.role}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </article>

          {/* Editorial Next-Steps Strip */}
          {onSelectSection && (
            <div className="flex flex-col items-start justify-between gap-5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[0_6px_24px_rgba(20,33,61,0.04)] sm:flex-row sm:items-center sm:p-8">
              <div>
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--color-text-muted)]">
                  Langkah Selanjutnya
                </p>
                <h3 className="mt-1 font-[var(--font-display)] text-xl font-bold text-[var(--color-navy)]">
                  Tertarik mengenal kemampuan dan latar belakang saya?
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onSelectSection('Skills')}
                  className="group inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[11px] bg-[var(--color-amber)] px-5 py-2.5 text-sm font-semibold text-[var(--color-navy)] shadow-[0_6px_18px_rgba(20,33,61,0.14)] transition-all hover:-translate-y-0.5 hover:bg-[var(--color-amber-hover)]"
                >
                  <span>Lihat Skills</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                    strokeWidth={1.85}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => onSelectSection('About')}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[11px] bg-[var(--color-navy)] px-5 py-2.5 text-sm font-medium text-[var(--color-linen)] transition-colors hover:bg-[var(--color-navy-hover)]"
                >
                  <span>Tentang Saya</span>
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Fullscreen Game Modal (Loading -> In-Game Lobby -> Live 3D Battle) */}
      {isGameOpen && (
        <GameModal
          onClose={() => {
            setIsGameOpen(false);
            refreshStats();
          }}
          onStatsUpdated={refreshStats}
        />
      )}
    </div>
  );
}

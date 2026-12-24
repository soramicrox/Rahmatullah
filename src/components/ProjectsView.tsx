import {useRef, useState} from 'react';
import {flushSync} from 'react-dom';
import {motion} from 'motion/react';
import {
  ArrowRight,
  Cpu,
  Layers,
  Play,
  Smartphone,
  Target,
  UserCheck,
} from 'lucide-react';
import type {NavSection} from '../types/navigation';
import {CastlePreviewSvg} from './game/CastlePreviewSvg';
import {EmpireCrestLogo} from './game/EmpireCrestLogo';
import {IsoGameModal} from './game/IsoGameModal';
import '../styles/projects/projects.css';

interface ProjectsViewProps {
  onSelectSection?: (section: NavSection) => void;
}

const EASE_OUT_CUBIC = [0.16, 1, 0.3, 1] as const;

const CASE_STUDY_ANCHORS = [
  {index: '01', label: 'Ringkasan & Tujuan Proyek', targetId: 'case-summary'},
  {index: '02', label: 'Apa yang Saya Kerjakan', targetId: 'case-role'},
  {index: '03', label: 'Teknologi & Optimasi Mobile', targetId: 'case-tech'},
] as const;

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Konsep Gameplay & Rantai Produksi Armory',
    desc: 'Merancang alur permainan strategi klasik (ekonomi Popularity, pajak emas, variasi pangan, rantai senjata Stockpile → Fletcher/Poleturner/Blacksmith → Armory, dinding auto-connect, gatehouse beranimasi, dan pasukan kepung Catapult/Battering Ram).',
  },
  {
    step: '02',
    title: 'Arsitektur Engine & AI-Assisted Development',
    desc: 'Memecah aplikasi ke modul terstruktur (IsoCrusaderEngine, IsoSpriteAtlas, SoundFX Web Audio, konfigurasi peta/faksi, Stronghold-style HUD, dan lobby fullscreen) menggunakan alur pengembangan berbantuan AI yang terarah.',
  },
  {
    step: '03',
    title: 'Desain Antarmuka Batu, Perkamen & Audio Prosedural',
    desc: 'Menghadirkan HUD bawah ala strategi klasik dengan tab Armory, Marketplace senjata, ikon isometrik mini, minimap interaktif, Royal Ledger, serta efek suara prosedural Web Audio tanpa file MP3/WAV.',
  },
  {
    step: '04',
    title: 'AI Benteng Perimeter, Uji Mobile & Deployment',
    desc: 'Membangun AI Lords yang mendirikan benteng persegi lengkap dengan gatehouse dan menara pemanah, meluncurkan gelombang kepung terkoordinasi, serta menyiapkan build ringan otomatis melalui GitHub & Vercel.',
  },
] as const;

const OPTIMIZATION_ITEMS = [
  {
    title: 'Tekstur Batu & Audio 100% Prosedural',
    desc: 'Seluruh tile gurun, oasis, air, rak senjata Armory, gatehouse, dan arsitektur benteng digenerate prosedural bersama synthesizer efek suara Web Audio API—nol aset gambar maupun file audio eksternal.',
  },
  {
    title: 'Sprite Atlas Cache di Offscreen Canvas',
    desc: 'Selama layar loading 0%→100%, engine memanggang dan menyimpan variasi tekstur ke offscreen canvas sehingga tiap frame pertempuran cukup memanggil drawImage berkecepatan tinggi.',
  },
  {
    title: 'Dynamic Lazy-Loading & Painter Sorting',
    desc: 'Modul engine isometrik baru diunduh saat tombol Masuk & Mainkan Game diklik, lalu objek diurutkan dengan painter’s algorithm agar kedalaman visual rapi tanpa overhead WebGL.',
  },
  {
    title: 'DPR-Aware & Stabil di 100+ Unit',
    desc: 'Resolusi canvas dikalibrasi otomatis (maks. 2x DPR) dengan batching AI, auto-connecting wall bitmask, dan kontrol layar sentuh responsif untuk pengalaman mobile landscape yang mulus.',
  },
] as const;

const TECH_STACK = [
  {name: '2D Isometric Canvas Engine', role: 'HTML5 Canvas 2D, painter’s algorithm & animasi pertempuran'},
  {name: 'Procedural Atlas & Web Audio', role: 'Tekstur batu/senjata offscreen & SFX ter-sintesis tanpa file eksternal'},
  {name: 'React & TypeScript', role: 'State permainan, Armory/Market HUD, lobby & Royal Ledger'},
  {name: 'Tailwind CSS', role: 'Sistem desain portofolio & tata letak responsif mobile'},
] as const;

export function ProjectsView({onSelectSection}: ProjectsViewProps) {
  const [isGameOpen, setIsGameOpen] = useState(false);
  const modalRef = useRef<HTMLDivElement | null>(null);

  const scrollToTarget = (targetId: string) => {
    const target = document.getElementById(targetId);
    if (target) {
      target.scrollIntoView({behavior: 'smooth', block: 'start'});
    }
  };

  // Mount portal synchronously inside click gesture, then requestFullscreen on the modal container
  const handleLaunchGame = async () => {
    flushSync(() => {
      setIsGameOpen(true);
    });

    try {
      const el = modalRef.current ?? document.documentElement;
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
      // Fallback handled by portrait rotation guard inside IsoGameModal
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
            Interactive 2D Isometric RTS &amp; Case Study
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
                Empire of Crowns<span className="text-[var(--color-amber)]">.</span>
              </h1>
              <p className="mt-5 max-w-[56ch] text-base leading-[1.7] text-[var(--color-text-secondary)] sm:text-lg lg:text-[1.15rem]">
                Studi kasus game Desert Siege RTS isometrik 2D berbasis web yang memadukan rantai
                produksi senjata Armory, mesin kepung, efek suara Web Audio prosedural, dan
                optimasi performa ringan untuk mobile.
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
                  Empire of Crowns: Desert Siege RTS
                </h2>

                <p className="mt-3.5 max-w-[56ch] text-sm leading-[1.72] text-slate-300 sm:text-base">
                  Game strategi real-time isometrik 2D bertema pengepungan gurun dengan tekstur batu
                  pasir, rak senjata Armory, dan efek suara Web Audio prosedural—tanpa aset gambar
                  maupun audio eksternal. Pemain mengelola rantai produksi senjata, membangun
                  gatehouse beranimasi, dan menghadapi gelombang kepung Catapult &amp; Battering Ram
                  dari AI Lords di desktop maupun mobile landscape.
                </p>

                {/* Quick Metadata Tags */}
                <div className="mt-5 flex flex-wrap gap-2">
                  <span className="inline-flex items-center rounded-lg border border-[#F5A623]/35 bg-[#F5A623]/12 px-2.5 py-1 text-[11px] font-medium text-[#F5A623]">
                    Role: Solo Creator &amp; AI-Assisted Dev
                  </span>
                  <span className="inline-flex items-center rounded-lg border border-white/15 bg-white/7 px-2.5 py-1 text-[11px] font-medium text-slate-200">
                    Tech: 2D Isometric Canvas, Procedural Textures &amp; Web Audio, React, Tailwind
                  </span>
                  <span className="inline-flex items-center rounded-lg border border-white/15 bg-white/7 px-2.5 py-1 text-[11px] font-medium text-slate-200">
                    Platform: Web &amp; Mobile Landscape
                  </span>
                </div>

                {/* Primary Action Button */}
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
                </div>
              </div>

              {/* Right Column: Royal Crest Emblem + Clean Inline SVG Isometric Castle Preview */}
              <div className="relative lg:col-span-5">
                <div className="overflow-hidden rounded-2xl border border-white/12 bg-[#0B172B] p-2 shadow-[0_14px_38px_rgba(0,0,0,0.35)]">
                  <div className="relative">
                    <div className="pointer-events-none absolute top-2 left-2 z-10 flex items-center gap-2 rounded-xl border border-[#F5A623]/35 bg-[#0F1E36]/88 px-2 py-1 backdrop-blur-[2px]">
                      <EmpireCrestLogo className="h-8 w-8 shrink-0" />
                      <div className="leading-tight">
                        <p className="font-serif text-[10px] font-extrabold tracking-wide text-[#FAF8F3]">
                          EMPIRE OF CROWNS
                        </p>
                        <p className="font-mono text-[8px] font-semibold uppercase tracking-[0.12em] text-[#F5A623]">
                          Extreme Edition
                        </p>
                      </div>
                    </div>
                    <CastlePreviewSvg />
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
                Proyek ini dibuat untuk membuktikan bahwa game strategi real-time yang kaya
                detail—mulai dari ekonomi Popularity, pembangunan dinding dan menara pertahanan,
                pertempuran pasukan besar, hingga minimap interaktif—dapat berjalan mulus langsung
                di browser ponsel menggunakan HTML5 Canvas 2D tanpa instalasi maupun file aset
                gambar yang berat.
              </p>
              <p>
                Seluruh mekanisme inti dirancang ulang dari nol dengan dunia, nama kerajaan, dan
                arsitektur batu pasir isometrik prosedural yang orisinal agar aman dari sisi hak
                cipta, bebas risiko error WebGL di perangkat lawas, serta menyimpan riwayat
                kemenangan secara lokal di perangkat pengguna.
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
              Tantangan utama game strategi isometrik di browser adalah menjaga ketajaman visual
              arsitektur sekaligus kelancaran frame rate di ponsel. Berikut pendekatan teknis yang
              diterapkan agar aplikasi tetap ringan dan responsif:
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

      {/* Fullscreen Game Modal Portal (Atlas Loading -> In-Game Lobby -> Live 2D Isometric Battle) */}
      {isGameOpen && (
        <IsoGameModal
          ref={modalRef}
          onClose={() => setIsGameOpen(false)}
        />
      )}
    </div>
  );
}

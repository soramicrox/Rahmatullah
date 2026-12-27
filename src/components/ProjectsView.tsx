import {useRef, useState} from 'react';
import {flushSync} from 'react-dom';
import {motion} from 'motion/react';
import {
  ArrowRight,
  AudioLines,
  Code2,
  Cpu,
  LayoutGrid,
  Play,
} from 'lucide-react';
import type {NavSection} from '../types/navigation';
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

const PROJECT_INFO_ITEMS = [
  {
    label: 'Peran',
    value: 'Solo Creator & AI-Assisted Dev',
  },
  {
    label: 'Genre',
    value: '2D Isometric Desert Siege RTS',
  },
  {
    label: 'Platform',
    value: 'Web & Mobile Landscape',
  },
  {
    label: 'Teknologi & Metode',
    value: '2D Isometric Canvas, Procedural Textures & Web Audio, React, Tailwind',
  },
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
    index: '01',
    title: 'Tekstur Batu & Audio 100% Prosedural',
    desc: 'Seluruh tile gurun, oasis, air, rak senjata Armory, gatehouse, dan arsitektur benteng digenerate prosedural bersama synthesizer efek suara Web Audio API—nol aset gambar maupun file audio eksternal.',
  },
  {
    index: '02',
    title: 'Sprite Atlas Cache di Offscreen Canvas',
    desc: 'Selama layar loading 0%→100%, engine memanggang dan menyimpan variasi tekstur ke offscreen canvas sehingga tiap frame pertempuran cukup memanggil drawImage berkecepatan tinggi.',
  },
  {
    index: '03',
    title: 'Dynamic Lazy-Loading & Painter Sorting',
    desc: 'Modul engine isometrik baru diunduh saat tombol Masuk & Mainkan Game diklik, lalu objek diurutkan dengan painter’s algorithm agar kedalaman visual rapi tanpa overhead WebGL.',
  },
  {
    index: '04',
    title: 'DPR-Aware & Stabil di 100+ Unit',
    desc: 'Resolusi canvas dikalibrasi otomatis (maks. 2x DPR) dengan batching AI, auto-connecting wall bitmask, dan kontrol layar sentuh responsif untuk pengalaman mobile landscape yang mulus.',
  },
] as const;

const TECH_STACK = [
  {
    name: '2D Isometric Canvas Engine',
    role: 'HTML5 Canvas 2D, painter’s algorithm & animasi pertempuran',
    icon: Cpu,
  },
  {
    name: 'Procedural Atlas & Web Audio',
    role: 'Tekstur batu/senjata offscreen & SFX ter-sintesis tanpa file eksternal',
    icon: AudioLines,
  },
  {
    name: 'React & TypeScript',
    role: 'State permainan, Armory/Market HUD, lobby & Royal Ledger',
    icon: Code2,
  },
  {
    name: 'Tailwind CSS',
    role: 'Sistem desain portofolio & tata letak responsif mobile',
    icon: LayoutGrid,
  },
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
    <div className="projects-page-root bg-[var(--color-linen)]">
      {/* Subtle architectural atmosphere */}
      <div
        aria-hidden="true"
        className="projects-page-grid pointer-events-none absolute inset-x-0 top-0 h-[620px]"
      />
      <div
        aria-hidden="true"
        className="projects-page-glow pointer-events-none absolute inset-0"
      />

      <div className="relative z-10 mx-auto max-w-6xl px-6 sm:px-10 lg:px-12">
        {/* Quiet Editorial Index Bar */}
        <motion.div
          initial={{opacity: 0, y: 6}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.35, ease: EASE_OUT_CUBIC}}
          className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-[var(--color-border)] pt-6 pb-4 text-xs text-[var(--color-text-secondary)] sm:pt-24 lg:pt-28"
        >
          <div className="flex items-center gap-3">
            <span aria-hidden="true" className="h-[2px] w-4 bg-[var(--color-amber)]" />
            <span className="font-mono font-medium tracking-[0.06em] text-[var(--color-navy)] tabular-nums">
              Featured Project / 003
            </span>
          </div>
          <span className="font-medium text-[var(--color-text-secondary)]">
            Interactive 2D Isometric RTS &amp; Case Study
          </span>
        </motion.div>

        {/* OPEN EDITORIAL PROJECT INTRODUCTION (Replaces boxed dark showcase card) */}
        <motion.header
          aria-label="Featured project introduction"
          initial={{opacity: 0, y: 12}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.42, ease: EASE_OUT_CUBIC}}
          className="grid grid-cols-1 gap-10 py-10 sm:py-14 lg:grid-cols-12 lg:items-center lg:gap-12 lg:py-16"
        >
          {/* Left: Primary Title, Honest Status, Description & Prototype Action */}
          <div className="lg:col-span-7">
            <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
              <span className="inline-flex items-center gap-2 border border-[#B9851C]/45 bg-[var(--color-amber-soft)] px-2.5 py-1 text-[11px] font-semibold tracking-[0.04em] text-[#7D5508] uppercase">
                <span aria-hidden="true" className="h-1.5 w-1.5 bg-[#B9851C]" />
                In Development
              </span>
              <span aria-hidden="true" className="text-[var(--color-border-strong)]">
                /
              </span>
              <span className="text-[var(--color-text-secondary)]">
                Case Study
              </span>
            </div>

            <h1 className="mt-5 font-[var(--font-display)] text-[clamp(2.35rem,4.7vw,3.9rem)] font-bold leading-[1.04] tracking-[-0.032em] text-[var(--color-navy)] text-balance">
              Empire of Crowns<span className="text-[var(--color-amber)]">.</span>
            </h1>
            <p className="mt-2 font-[var(--font-display)] text-lg font-medium tracking-[-0.012em] text-[var(--color-text-secondary)] sm:text-xl">
              Desert Siege RTS
            </p>

            <p className="mt-5 max-w-[56ch] text-[15.5px] leading-[1.76] text-[var(--color-text-secondary)] sm:text-[16.5px]">
              Game strategi real-time isometrik 2D bertema pengepungan gurun dengan tekstur batu
              pasir, rak senjata Armory, dan efek suara Web Audio prosedural—tanpa aset gambar
              maupun audio eksternal. Pemain mengelola rantai produksi senjata, membangun
              gatehouse beranimasi, dan menghadapi gelombang kepung Catapult &amp; Battering Ram
              dari AI Lords di desktop maupun mobile landscape.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
              <button
                type="button"
                onClick={() => void handleLaunchGame()}
                className="group inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2.5 whitespace-nowrap rounded-[11px] bg-[var(--color-navy)] px-6 py-3 text-sm font-semibold text-[var(--color-linen)] shadow-[0_8px_22px_rgba(20,33,61,0.16)] transition-[background-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:bg-[var(--color-navy-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-amber)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-linen)] sm:text-[15px]"
              >
                <Play
                  className="h-4 w-4 fill-[var(--color-amber)] text-[var(--color-amber)] transition-transform duration-150 group-hover:scale-105"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>Explore Prototype</span>
              </button>

              <span className="text-xs font-medium text-[var(--color-text-muted)]">
                Interactive web prototype · Active build
              </span>
            </div>
          </div>

          {/* Right: Borderless Compact Concept Visual (Transparent PNG) */}
          <figure className="mx-auto w-full max-w-[480px] lg:col-span-5 lg:ml-auto lg:mr-0 lg:max-w-none">
            <div className="flex w-full items-center justify-center">
              <picture className="flex w-full justify-center">
                <source
                  type="image/webp"
                  srcSet="/assets/aistudio/empire-fortress-preview-400w.webp 400w, /assets/aistudio/empire-fortress-preview-600w.webp 600w"
                  sizes="(max-width: 639px) calc(100vw - 48px), (max-width: 1023px) 480px, 465px"
                />
                <img
                  src="/assets/aistudio/1000330314_b12cef3a.png"
                  alt="Empire of Crowns desert fortress concept visual"
                  width={600}
                  height={338}
                  loading="eager"
                  decoding="async"
                  fetchPriority="high"
                  referrerPolicy="no-referrer"
                  className="aspect-[600/338] h-auto w-full max-w-[480px] object-contain lg:max-w-none lg:origin-center lg:scale-[1.12]"
                />
              </picture>
            </div>

            <figcaption className="mt-6 flex items-center justify-between gap-4 px-1 lg:mt-9">
              <div className="flex min-w-0 items-center gap-2.5">
                <EmpireCrestLogo className="h-7 w-7 shrink-0" />
                <div className="min-w-0 leading-tight">
                  <p className="truncate font-[var(--font-display)] text-xs font-bold tracking-[0.02em] text-[var(--color-navy)]">
                    Empire of Crowns
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">
                    Desert fortress illustration
                  </p>
                </div>
              </div>

              <span className="shrink-0 font-mono text-[11px] font-semibold tracking-[0.04em] text-[#8F630E]">
                Concept Visual
              </span>
            </figcaption>
          </figure>
        </motion.header>

        {/* METADATA LEDGER — Unboxed Horizontal Hairline Grid */}
        <motion.section
          aria-label="Project information"
          initial={{opacity: 0, y: 8}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.4, delay: 0.05, ease: EASE_OUT_CUBIC}}
          className="border-y border-[var(--color-border)]"
        >
          <dl className="grid grid-cols-1 divide-y divide-[var(--color-border)] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-12">
            {PROJECT_INFO_ITEMS.map((item, idx) => (
              <div
                key={item.label}
                className={`py-5 sm:py-6 ${
                  idx === 0
                    ? 'lg:col-span-3 lg:pr-6'
                    : idx === 1
                      ? 'sm:border-l sm:border-[var(--color-border)] sm:pl-6 lg:col-span-3 lg:pr-6'
                      : idx === 2
                        ? 'sm:border-t sm:border-[var(--color-border)] lg:col-span-2 lg:border-t-0 lg:border-l lg:px-6'
                        : 'sm:border-t sm:border-l sm:border-[var(--color-border)] sm:pl-6 lg:col-span-4 lg:border-t-0'
                }`}
              >
                <dt className="text-xs font-semibold tracking-[0.02em] text-[var(--color-text-muted)]">
                  {item.label}
                </dt>
                <dd className="mt-1.5 font-[var(--font-display)] text-sm font-semibold leading-snug text-[var(--color-navy)] sm:text-[15px]">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </motion.section>

        {/* COMPACT HORIZONTAL CASE STUDY ANCHOR NAVIGATION */}
        <nav
          aria-label="Case study sections"
          className="border-b border-[var(--color-border)]"
        >
          <ul className="flex items-center gap-6 overflow-x-auto sm:gap-9 lg:gap-12 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {CASE_STUDY_ANCHORS.map((anchor) => (
              <li key={anchor.targetId} className="shrink-0">
                <button
                  type="button"
                  onClick={() => scrollToTarget(anchor.targetId)}
                  className="group flex min-h-[48px] cursor-pointer items-center gap-2.5 py-3 text-sm font-medium whitespace-nowrap text-[var(--color-text-secondary)] transition-colors duration-150 hover:text-[var(--color-navy)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-amber)]"
                >
                  <span className="font-mono text-xs font-semibold text-[#9A6B12] tabular-nums">
                    {anchor.index}
                  </span>
                  <span className="transition-[text-decoration-color] group-hover:underline group-hover:decoration-[var(--color-amber)] group-hover:decoration-2 group-hover:underline-offset-4">
                    {anchor.label}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </nav>

        {/* EDITORIAL CASE STUDY BODY */}
        <div className="pt-14 sm:pt-16 lg:pt-20">
          {/* 01. Ringkasan & Tujuan Proyek — Open Two-Column Composition */}
          <section
            id="case-summary"
            aria-label="Ringkasan dan Tujuan Proyek"
            className="scroll-mt-24 pb-14 sm:pb-16 lg:pb-20"
          >
            <motion.div
              initial={{opacity: 0, y: 12}}
              whileInView={{opacity: 1, y: 0}}
              viewport={{once: true, amount: 0.2}}
              transition={{duration: 0.45, ease: EASE_OUT_CUBIC}}
              className="grid grid-cols-1 gap-7 lg:grid-cols-12 lg:gap-12"
            >
              <div className="lg:col-span-4">
                <p className="inline-flex items-center gap-2.5 text-xs font-semibold tracking-[0.02em] text-[var(--color-text-secondary)]">
                  <span aria-hidden="true" className="h-[1.5px] w-6 bg-[var(--color-amber)]" />
                  <span className="font-mono text-[var(--color-navy)] tabular-nums">01</span>
                  <span aria-hidden="true">·</span>
                  <span>Project Goal</span>
                </p>
                <h2 className="mt-2.5 font-[var(--font-display)] text-[1.6875rem] font-bold leading-[1.18] tracking-[-0.025em] text-[var(--color-navy)] text-balance sm:text-[2rem]">
                  Ringkasan &amp; Tujuan Proyek
                </h2>
              </div>

              <div className="space-y-5 text-[15.5px] leading-[1.82] text-[var(--color-text-secondary)] sm:text-[16.5px] lg:col-span-8 lg:max-w-[64ch]">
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
            </motion.div>
          </section>

          {/* 02. Development Process — Numbered Editorial Timeline (No 4 oversized cards) */}
          <section
            id="case-role"
            aria-label="Apa yang Saya Kerjakan"
            className="scroll-mt-24 border-t border-[var(--color-border)] py-14 sm:py-16 lg:py-20"
          >
            <div className="grid grid-cols-1 gap-4 pb-8 lg:grid-cols-12 lg:items-end lg:gap-12">
              <div className="lg:col-span-8">
                <p className="inline-flex items-center gap-2.5 text-xs font-semibold tracking-[0.02em] text-[var(--color-text-secondary)]">
                  <span aria-hidden="true" className="h-[1.5px] w-6 bg-[var(--color-amber)]" />
                  <span className="font-mono text-[var(--color-navy)] tabular-nums">02</span>
                  <span aria-hidden="true">·</span>
                  <span>Development Process</span>
                </p>
                <h2 className="mt-2.5 font-[var(--font-display)] text-[1.6875rem] font-bold leading-[1.18] tracking-[-0.025em] text-[var(--color-navy)] sm:text-[2rem]">
                  Apa yang Saya Kerjakan
                </h2>
              </div>
              <p className="text-sm font-medium text-[var(--color-text-muted)] lg:col-span-4 lg:justify-self-end lg:text-right">
                4 tahapan pengembangan terstruktur
              </p>
            </div>

            <motion.ol
              initial={{opacity: 0, y: 12}}
              whileInView={{opacity: 1, y: 0}}
              viewport={{once: true, amount: 0.1}}
              transition={{duration: 0.45, ease: EASE_OUT_CUBIC}}
              className="divide-y divide-[var(--color-border)] border-y border-[var(--color-border)]"
            >
              {WORKFLOW_STEPS.map((item) => (
                <li
                  key={item.step}
                  className="group grid grid-cols-1 gap-4 py-7 sm:py-8 lg:grid-cols-12 lg:items-baseline lg:gap-8"
                >
                  <div className="flex items-baseline gap-3 lg:col-span-2">
                    <span className="font-[var(--font-display)] text-[1.75rem] font-bold leading-none tracking-[-0.03em] text-[var(--color-navy)] tabular-nums transition-colors duration-200 group-hover:text-[#9A6B12] sm:text-[2rem]">
                      {item.step}
                    </span>
                    <span className="font-mono text-xs font-medium text-[var(--color-text-muted)] lg:hidden">
                      Tahap {item.step}
                    </span>
                  </div>

                  <h3 className="font-[var(--font-display)] text-[1.125rem] font-bold leading-[1.35] tracking-[-0.015em] text-[var(--color-navy)] sm:text-[1.1875rem] lg:col-span-4">
                    {item.title}
                  </h3>

                  <p className="max-w-[58ch] text-[15px] leading-[1.76] text-[var(--color-text-secondary)] sm:text-[15.5px] lg:col-span-6">
                    {item.desc}
                  </p>
                </li>
              ))}
            </motion.ol>
          </section>

          {/* 03. Technology & Performance — Open Grid + Single Contrasting Tech Stack Band */}
          <section
            id="case-tech"
            aria-label="Teknologi dan Optimasi Performa Mobile"
            className="scroll-mt-24 border-t border-[var(--color-border)] py-14 sm:py-16 lg:py-20"
          >
            <div className="grid grid-cols-1 gap-5 pb-10 lg:grid-cols-12 lg:items-end lg:gap-12">
              <div className="lg:col-span-6">
                <p className="inline-flex items-center gap-2.5 text-xs font-semibold tracking-[0.02em] text-[var(--color-text-secondary)]">
                  <span aria-hidden="true" className="h-[1.5px] w-6 bg-[var(--color-amber)]" />
                  <span className="font-mono text-[var(--color-navy)] tabular-nums">03</span>
                  <span aria-hidden="true">·</span>
                  <span>Stack &amp; Engineering</span>
                </p>
                <h2 className="mt-2.5 font-[var(--font-display)] text-[1.6875rem] font-bold leading-[1.18] tracking-[-0.025em] text-[var(--color-navy)] sm:text-[2rem]">
                  Teknologi &amp; Optimasi Performa Mobile
                </h2>
              </div>

              <p className="max-w-[54ch] text-[15px] leading-[1.72] text-[var(--color-text-secondary)] lg:col-span-6 lg:justify-self-end">
                Tantangan utama game strategi isometrik di browser adalah menjaga ketajaman visual
                arsitektur sekaligus kelancaran frame rate di ponsel. Berikut pendekatan teknis yang
                diterapkan agar aplikasi tetap ringan dan responsif:
              </p>
            </div>

            {/* 4 Optimization Topics — Unboxed Hairline Editorial Grid */}
            <motion.div
              initial={{opacity: 0, y: 12}}
              whileInView={{opacity: 1, y: 0}}
              viewport={{once: true, amount: 0.1}}
              transition={{duration: 0.45, ease: EASE_OUT_CUBIC}}
              className="grid grid-cols-1 border-b border-[var(--color-border)] sm:grid-cols-2 sm:gap-x-10 lg:gap-x-14"
            >
              {OPTIMIZATION_ITEMS.map((item) => (
                <article
                  key={item.title}
                  className="border-t border-[var(--color-border)] py-7 sm:py-8"
                >
                  <p className="font-mono text-xs font-semibold tracking-[0.04em] text-[#9A6B12] tabular-nums">
                    Optimasi {item.index}
                  </p>
                  <h3 className="mt-2.5 font-[var(--font-display)] text-[1.0625rem] font-bold leading-[1.35] tracking-[-0.012em] text-[var(--color-navy)] sm:text-[1.125rem]">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 max-w-[52ch] text-[15px] leading-[1.74] text-[var(--color-text-secondary)]">
                    {item.desc}
                  </p>
                </article>
              ))}
            </motion.div>

            {/* Tech Stack — Single Deep Navy Horizontal Ledger with Genuine Icons */}
            <aside
              aria-label="Tech Stack"
              className="mt-10 rounded-2xl bg-[#0F1E36] p-7 text-[#F7F4EE] sm:p-9"
            >
              <div className="flex flex-col gap-1 border-b border-white/12 pb-5 sm:flex-row sm:items-baseline sm:justify-between">
                <h3 className="font-[var(--font-display)] text-lg font-bold tracking-[-0.015em] text-[#FAF8F3]">
                  Tech Stack
                </h3>
                <p className="font-mono text-xs text-[#E0AA3E]">
                  Core Architecture &amp; Tooling
                </p>
              </div>

              <ul className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-7">
                {TECH_STACK.map((stack) => {
                  const Icon = stack.icon;
                  return (
                    <li key={stack.name} className="flex flex-col gap-3">
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-white/12 bg-white/[0.06] text-[#E0AA3E]">
                        <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
                      </span>
                      <div>
                        <p className="font-[var(--font-display)] text-sm font-semibold leading-snug text-[#FAF8F3]">
                          {stack.name}
                        </p>
                        <p className="mt-1.5 text-[13px] leading-[1.62] text-[#C8D2E1]">
                          {stack.role}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </aside>
          </section>

          {/* 04. Honest Development Documentation Notice (Ready for future real screenshots) */}
          <section
            aria-label="Development documentation status"
            className="border-t border-[var(--color-border)] py-12 sm:py-14"
          >
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-baseline lg:gap-12">
              <div className="lg:col-span-4">
                <p className="inline-flex items-center gap-2.5 text-xs font-semibold tracking-[0.02em] text-[var(--color-text-secondary)]">
                  <span aria-hidden="true" className="h-[1.5px] w-6 bg-[var(--color-amber)]" />
                  <span>Visual Documentation</span>
                </p>
                <h2 className="mt-2 font-[var(--font-display)] text-lg font-bold tracking-[-0.015em] text-[var(--color-navy)]">
                  Screenshots &amp; Media
                </h2>
              </div>

              <p className="max-w-[60ch] text-[15px] leading-[1.74] text-[var(--color-text-secondary)] lg:col-span-8">
                Proyek ini masih berada dalam tahap pengembangan aktif sehingga tangkapan layar
                gameplay final belum dipublikasikan. Ilustrasi benteng gurun di bagian atas
                merupakan <span className="font-semibold text-[var(--color-navy)]">Concept Visual</span>,
                dan prototipe web interaktif yang sedang dikembangkan dapat dicoba langsung melalui
                tombol <span className="font-semibold text-[var(--color-navy)]">Explore Prototype</span>.
              </p>
            </div>
          </section>

          {/* Closing Lightweight Editorial CTA */}
          {onSelectSection && (
            <section
              aria-label="Next steps"
              className="flex flex-col items-start justify-between gap-6 border-t border-[var(--color-border)] pt-12 pb-16 sm:flex-row sm:items-center sm:pt-14 sm:pb-24"
            >
              <div>
                <p className="text-xs font-semibold tracking-[0.04em] text-[#9A6B12]">
                  Langkah Selanjutnya
                </p>
                <h2 className="mt-1.5 font-[var(--font-display)] text-[1.375rem] font-bold leading-snug tracking-[-0.02em] text-[var(--color-navy)] sm:text-[1.625rem]">
                  Tertarik mengenal kemampuan dan latar belakang saya?
                </h2>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onSelectSection('Skills')}
                  className="group inline-flex min-h-[46px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-[11px] bg-[var(--color-amber)] px-5 py-2.5 text-sm font-semibold text-[var(--color-navy)] shadow-[0_6px_18px_rgba(20,33,61,0.12)] transition-[background-color,transform] duration-150 hover:-translate-y-0.5 hover:bg-[var(--color-amber-hover)]"
                >
                  <span>Lihat Skills</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                    strokeWidth={1.85}
                    aria-hidden="true"
                  />
                </button>
                <button
                  type="button"
                  onClick={() => onSelectSection('About')}
                  className="inline-flex min-h-[46px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-[11px] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-5 py-2.5 text-sm font-semibold text-[var(--color-navy)] transition-colors duration-150 hover:border-[var(--color-navy)] hover:bg-[var(--color-navy)] hover:text-[var(--color-linen)]"
                >
                  <span>Tentang Saya</span>
                </button>
              </div>
            </section>
          )}
        </div>
      </div>

      {/* Fullscreen Game Modal Portal — completely untouched */}
      {isGameOpen && (
        <IsoGameModal
          ref={modalRef}
          onClose={() => setIsGameOpen(false)}
        />
      )}
    </div>
  );
}

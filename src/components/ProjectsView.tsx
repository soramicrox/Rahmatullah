import {useRef, useState} from 'react';
import {flushSync} from 'react-dom';
import {motion} from 'motion/react';
import {ArrowRight, Play} from 'lucide-react';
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
    <div className="projects-page-root bg-[var(--color-linen)]">
      <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-10 lg:px-12">
        {/* Quiet Editorial Index Header */}
        <motion.div
          initial={{opacity: 0, y: 8}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.35, ease: EASE_OUT_CUBIC}}
          className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-[var(--color-border)] pt-6 pb-4 text-xs text-[var(--color-text-muted)] sm:pt-24 lg:pt-28"
        >
          <span className="font-mono font-medium tracking-[0.08em] text-[var(--color-navy)] tabular-nums">
            Featured Projects / 003
          </span>
          <span>Interactive 2D Isometric RTS &amp; Case Study</span>
        </motion.div>

        {/* Page Intro & Quiet Chapter Index */}
        <motion.section
          aria-label="Projects introduction"
          initial={{opacity: 0, y: 12}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.4, ease: EASE_OUT_CUBIC}}
          className="pt-10 pb-10 sm:pt-14 sm:pb-12 lg:pt-16"
        >
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end lg:gap-12">
            <div className="lg:col-span-7">
              <div aria-hidden="true" className="mb-5 h-[2px] w-12 bg-[#C89426]" />
              <h1 className="font-[var(--font-display)] text-[clamp(2.35rem,4.9vw,4.15rem)] font-bold leading-[1.06] tracking-[-0.03em] text-[var(--color-navy)] text-balance">
                Empire of Crowns<span className="text-[#C89426]">.</span>
              </h1>
              <p className="mt-5 max-w-[54ch] text-[15px] leading-[1.75] text-[var(--color-text-secondary)] sm:text-[17px]">
                Studi kasus game Desert Siege RTS isometrik 2D berbasis web yang memadukan rantai
                produksi senjata Armory, mesin kepung, efek suara Web Audio prosedural, dan
                optimasi performa ringan untuk mobile.
              </p>
            </div>

            <nav
              aria-label="Case study sections"
              className="border-t border-[var(--color-border)] pt-5 lg:col-span-5 lg:border-t-0 lg:border-l lg:border-[var(--color-border)] lg:pt-0 lg:pl-10"
            >
              <p className="mb-3 text-xs font-medium tracking-[0.06em] text-[var(--color-text-muted)]">
                Daftar Isi Studi Kasus
              </p>
              <ul className="divide-y divide-[var(--color-border)]">
                {CASE_STUDY_ANCHORS.map((anchor) => (
                  <li key={anchor.targetId}>
                    <button
                      type="button"
                      onClick={() => scrollToTarget(anchor.targetId)}
                      className="group flex w-full cursor-pointer items-center justify-between gap-4 py-2.5 text-left text-sm font-medium text-[var(--color-navy)] transition-colors duration-150 hover:text-[#9F7114] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C89426]"
                    >
                      <span className="flex items-baseline gap-3">
                        <span className="font-mono text-xs font-semibold text-[#A57516] tabular-nums">
                          {anchor.index}
                        </span>
                        <span className="transition-[text-decoration-color] group-hover:underline group-hover:decoration-[#C89426] group-hover:underline-offset-4">
                          {anchor.label}
                        </span>
                      </span>
                      <ArrowRight
                        className="h-3.5 w-3.5 shrink-0 text-[var(--color-navy)]/40 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[#C89426]"
                        strokeWidth={1.85}
                      />
                    </button>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </motion.section>

        {/* 1. HERO SHOWCASE: Balanced Editorial Split (Deep Navy + Ivory Gold Accent) */}
        <motion.section
          aria-label="Project showcase launcher"
          initial={{opacity: 0, y: 14}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.45, delay: 0.06, ease: EASE_OUT_CUBIC}}
          className="pb-6 sm:pb-8"
        >
          <div className="overflow-hidden rounded-2xl border border-[#1E3150] bg-[#0F1E36] text-[#F7F4EE] shadow-[0_18px_48px_rgba(15,30,54,0.16)]">
            <div className="grid grid-cols-1 items-center gap-8 p-7 sm:p-10 lg:grid-cols-12 lg:gap-12 lg:p-12">
              {/* Left Column: Dominant Heading, Description & Refined Primary Action */}
              <div className="flex flex-col justify-center lg:col-span-7">
                <p className="font-mono text-xs font-medium tracking-[0.1em] text-[#E0AA3E]">
                  Featured Showcase
                </p>

                <h2 className="mt-3.5 font-[var(--font-display)] text-[clamp(1.75rem,3vw,2.55rem)] font-bold leading-[1.14] tracking-[-0.025em] text-[#FAF8F3] text-balance">
                  Empire of Crowns: Desert Siege RTS
                </h2>

                <div aria-hidden="true" className="mt-5 h-[1px] w-16 bg-[#D49C2A]/75" />

                <p className="mt-5 max-w-[54ch] text-[15px] leading-[1.78] text-[#D8DFEA]">
                  Game strategi real-time isometrik 2D bertema pengepungan gurun dengan tekstur batu
                  pasir, rak senjata Armory, dan efek suara Web Audio prosedural—tanpa aset gambar
                  maupun audio eksternal. Pemain mengelola rantai produksi senjata, membangun
                  gatehouse beranimasi, dan menghadapi gelombang kepung Catapult &amp; Battering Ram
                  dari AI Lords di desktop maupun mobile landscape.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => void handleLaunchGame()}
                    className="group inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2.5 whitespace-nowrap rounded-lg border border-[#E5B853] bg-[#DFAA38] px-7 py-3 text-sm font-semibold tracking-[0.01em] text-[#0F1E36] transition-[background-color,border-color,transform] duration-150 hover:-translate-y-0.5 hover:border-[#F2CC74] hover:bg-[#EBB949] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2CC74] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0F1E36] sm:text-[15px]"
                  >
                    <Play
                      className="h-4 w-4 fill-[#0F1E36] transition-transform duration-150 group-hover:scale-105"
                      strokeWidth={2}
                    />
                    <span>Masuk &amp; Mainkan Game</span>
                  </button>
                </div>
              </div>

              {/* Right Column: Original Unobstructed Isometric Castle Preview + Solid Editorial Caption Bar */}
              <div className="lg:col-span-5">
                <figure className="overflow-hidden rounded-xl border border-[#2C4164] bg-[#0B172B] shadow-[0_12px_30px_rgba(4,10,22,0.32)]">
                  <div className="p-2.5 pb-0">
                    <CastlePreviewSvg />
                  </div>
                  <figcaption className="flex items-center gap-3 border-t border-[#1F3252] bg-[#0B172B] px-4 py-3">
                    <EmpireCrestLogo className="h-9 w-9 shrink-0" />
                    <div className="min-w-0 leading-tight">
                      <p className="truncate font-serif text-xs font-bold tracking-[0.08em] text-[#FAF8F3]">
                        EMPIRE OF CROWNS
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] font-medium tracking-[0.06em] text-[#E0AA3E]">
                        Extreme Edition
                      </p>
                    </div>
                  </figcaption>
                </figure>
              </div>
            </div>
          </div>
        </motion.section>

        {/* 2. PROJECT INFORMATION: Clean Unboxed Editorial Metadata Ledger */}
        <motion.section
          aria-label="Project information"
          initial={{opacity: 0, y: 10}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.4, delay: 0.1, ease: EASE_OUT_CUBIC}}
          className="border-y border-[var(--color-border-strong)]/60 bg-[var(--color-surface)]/70"
        >
          <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12">
            {PROJECT_INFO_ITEMS.map((item, idx) => (
              <div
                key={item.label}
                className={`px-6 py-5 sm:px-7 sm:py-6 ${
                  idx === 0
                    ? 'lg:col-span-3'
                    : idx === 1
                      ? 'border-t border-[var(--color-border)] sm:border-t-0 sm:border-l lg:col-span-3'
                      : idx === 2
                        ? 'border-t border-[var(--color-border)] lg:col-span-2 lg:border-t-0 lg:border-l'
                        : 'border-t border-[var(--color-border)] sm:border-l lg:col-span-4 lg:border-t-0'
                }`}
              >
                <dt className="font-mono text-[11px] font-medium tracking-[0.08em] text-[#9A6E14]">
                  {item.label}
                </dt>
                <dd className="mt-1.5 font-[var(--font-display)] text-sm font-semibold leading-snug text-[var(--color-navy)] sm:text-[15px]">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </motion.section>

        {/* CASE STUDY SECTIONS */}
        <section
          aria-label="Portfolio case study"
          className="space-y-8 pt-12 pb-20 sm:space-y-12 sm:pt-16 sm:pb-28"
        >
          {/* 3. Ringkasan & Tujuan Proyek */}
          <article
            id="case-summary"
            className="scroll-mt-24 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-7 shadow-[0_6px_22px_rgba(20,33,61,0.035)] sm:p-10 lg:p-12"
          >
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
              <div className="lg:col-span-4">
                <p className="font-mono text-xs font-semibold tracking-[0.1em] text-[#A57516] tabular-nums">
                  01 / Project Goal
                </p>
                <h2 className="mt-2.5 font-[var(--font-display)] text-2xl font-bold leading-[1.2] tracking-[-0.02em] text-[var(--color-navy)] text-balance sm:text-[1.75rem]">
                  Ringkasan &amp; Tujuan Proyek
                </h2>
                <div aria-hidden="true" className="mt-4 h-[2px] w-10 bg-[#C89426]" />
              </div>

              <div className="space-y-5 text-[15px] leading-[1.82] text-[var(--color-text-secondary)] sm:text-base lg:col-span-8 lg:max-w-[66ch]">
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
            </div>
          </article>

          {/* 4. Workflow & Development Process */}
          <article
            id="case-role"
            className="scroll-mt-24 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-7 shadow-[0_6px_22px_rgba(20,33,61,0.035)] sm:p-10 lg:p-12"
          >
            <div className="flex flex-col gap-3 border-b border-[var(--color-border)] pb-6 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="font-mono text-xs font-semibold tracking-[0.1em] text-[#A57516] tabular-nums">
                  02 / End-to-End Ownership
                </p>
                <h2 className="mt-2 font-[var(--font-display)] text-2xl font-bold leading-[1.2] tracking-[-0.02em] text-[var(--color-navy)] sm:text-[1.75rem]">
                  Apa yang Saya Kerjakan (Role &amp; Workflow)
                </h2>
              </div>
              <p className="text-xs text-[var(--color-text-muted)]">
                4 tahapan pengembangan terstruktur
              </p>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:gap-6">
              {WORKFLOW_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="group flex h-full flex-col rounded-xl border border-[var(--color-border)] bg-[var(--color-linen)]/45 p-6 transition-[border-color,background-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-[#C89426]/65 hover:bg-[#FAF7F1] hover:shadow-[0_12px_26px_rgba(20,33,61,0.06)] sm:p-7"
                >
                  <div className="flex items-baseline justify-between gap-4 border-b border-[var(--color-border)] pb-4">
                    <span className="font-[var(--font-display)] text-3xl font-bold leading-none tracking-[-0.03em] text-[var(--color-navy)] tabular-nums transition-colors duration-200 group-hover:text-[#9F7114]">
                      {item.step}
                    </span>
                    <span className="font-mono text-[11px] font-medium tracking-[0.08em] text-[var(--color-text-muted)]">
                      Tahap {item.step}
                    </span>
                  </div>
                  <h3 className="mt-5 font-[var(--font-display)] text-[17px] font-bold leading-[1.35] text-[var(--color-navy)]">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-[1.75] text-[var(--color-text-secondary)] sm:text-[15px]">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </article>

          {/* 5. Technology & Performance */}
          <article
            id="case-tech"
            className="scroll-mt-24 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-7 shadow-[0_6px_22px_rgba(20,33,61,0.035)] sm:p-10 lg:p-12"
          >
            <div className="flex flex-col gap-3 border-b border-[var(--color-border)] pb-6 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="font-mono text-xs font-semibold tracking-[0.1em] text-[#A57516] tabular-nums">
                  03 / Stack &amp; Engineering
                </p>
                <h2 className="mt-2 font-[var(--font-display)] text-2xl font-bold leading-[1.2] tracking-[-0.02em] text-[var(--color-navy)] sm:text-[1.75rem]">
                  Teknologi &amp; Optimasi Performa Mobile
                </h2>
              </div>
              <p className="text-xs text-[var(--color-text-muted)]">
                Arsitektur ringan untuk mobile &amp; desktop
              </p>
            </div>

            <p className="mt-6 max-w-[68ch] text-[15px] leading-[1.78] text-[var(--color-text-secondary)] sm:text-base">
              Tantangan utama game strategi isometrik di browser adalah menjaga ketajaman visual
              arsitektur sekaligus kelancaran frame rate di ponsel. Berikut pendekatan teknis yang
              diterapkan agar aplikasi tetap ringan dan responsif:
            </p>

            <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch lg:gap-7">
              {/* Optimization Cards */}
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:col-span-8">
                {OPTIMIZATION_ITEMS.map((item) => (
                  <div
                    key={item.title}
                    className="flex h-full flex-col rounded-xl border border-[var(--color-border)] bg-[var(--color-linen)]/45 p-5 transition-[border-color,background-color,box-shadow] duration-200 hover:border-[#C89426]/60 hover:bg-[#FAF7F1] hover:shadow-[0_10px_22px_rgba(20,33,61,0.05)] sm:p-6"
                  >
                    <p className="font-mono text-[11px] font-semibold tracking-[0.08em] text-[#A57516] tabular-nums">
                      Optimasi {item.index}
                    </p>
                    <h3 className="mt-2 font-[var(--font-display)] text-base font-bold leading-[1.35] text-[var(--color-navy)]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-[1.74] text-[var(--color-text-secondary)]">
                      {item.desc}
                    </p>
                  </div>
                ))}
              </div>

              {/* Contrasting Deep Navy Tech Stack Ledger */}
              <aside
                aria-label="Tech Stack"
                className="flex flex-col rounded-xl border border-[#1E3150] bg-[#0F1E36] p-6 text-[#F7F4EE] sm:p-7 lg:col-span-4"
              >
                <div className="border-b border-white/12 pb-4">
                  <p className="font-mono text-[11px] font-medium tracking-[0.1em] text-[#E0AA3E]">
                    Kategori Teknologi
                  </p>
                  <h3 className="mt-1 font-[var(--font-display)] text-lg font-bold text-[#FAF8F3]">
                    Tech Stack
                  </h3>
                </div>
                <ul className="flex flex-1 flex-col justify-between divide-y divide-white/10">
                  {TECH_STACK.map((stack) => (
                    <li key={stack.name} className="py-4 first:pt-5 last:pb-1">
                      <p className="font-[var(--font-display)] text-sm font-semibold leading-snug text-[#FAF8F3]">
                        {stack.name}
                      </p>
                      <p className="mt-1 text-xs leading-[1.65] text-[#BFC9DA]">
                        {stack.role}
                      </p>
                    </li>
                  ))}
                </ul>
              </aside>
            </div>
          </article>

          {/* Editorial Next-Steps Strip */}
          {onSelectSection && (
            <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-7 shadow-[0_6px_22px_rgba(20,33,61,0.035)] sm:flex-row sm:items-center sm:p-10">
              <div>
                <p className="font-mono text-[11px] font-medium tracking-[0.08em] text-[#A57516]">
                  Langkah Selanjutnya
                </p>
                <h3 className="mt-1.5 font-[var(--font-display)] text-xl font-bold leading-snug text-[var(--color-navy)] sm:text-2xl">
                  Tertarik mengenal kemampuan dan latar belakang saya?
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => onSelectSection('Skills')}
                  className="group inline-flex min-h-[44px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border border-[#C89426] bg-[#DFAA38] px-5 py-2.5 text-sm font-semibold text-[#0F1E36] transition-[background-color,transform] duration-150 hover:-translate-y-0.5 hover:bg-[#EBB949]"
                >
                  <span>Lihat Skills</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                    strokeWidth={1.85}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => onSelectSection('About')}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border border-[#1E3150] bg-[#0F1E36] px-5 py-2.5 text-sm font-medium text-[#FAF8F3] transition-colors duration-150 hover:bg-[#1A2F50]"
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

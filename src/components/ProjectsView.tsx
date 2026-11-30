import {useEffect, useRef, useState} from 'react';
import {motion, useScroll, useTransform} from 'motion/react';
import {Orbit, Rocket, Sun} from 'lucide-react';
import {SpaceEmulatorModal} from './space/SpaceEmulatorModal';
import {spaceAudio} from './space/spaceAudio';
import {
  EXPERIENCE_MODES,
  SHOWCASE_SPECIMENS,
  TECHNICAL_CAPABILITIES,
} from './projects/projectsData';
import {
  useAdaptiveStickyPanel,
  useEditorialViewport,
} from '../hooks/useEditorialLayout';
import '../styles/projects/projects.css';

const EASE_OUT_CUBIC = [0.16, 1, 0.3, 1] as const;

const PROJECT_ANCHORS = [
  {index: '01', label: 'Flagship Simulator', targetId: 'projects-flagship'},
  {index: '02', label: 'Explore the Experience', targetId: 'projects-experience'},
  {index: '03', label: 'Technical Overview', targetId: 'projects-technical'},
] as const;

interface ProjectsViewProps {
  onEmulatorOpenChange?: (isOpen: boolean) => void;
}

export function ProjectsView({onEmulatorOpenChange}: ProjectsViewProps) {
  const [isEmulatorOpen, setIsEmulatorOpen] = useState(false);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const flagshipVisualRef = useRef<HTMLDivElement | null>(null);
  const experienceRef = useRef<HTMLElement | null>(null);
  const desktopContextRef = useRef<HTMLElement | null>(null);
  const mobileContextRef = useRef<HTMLDivElement | null>(null);

  const metrics = useEditorialViewport();
  const desktopSticky = useAdaptiveStickyPanel(desktopContextRef, metrics, {
    mode: 'desktop',
    maxHeightRatio: 0.88,
    minRemainingHeight: 60,
    minViewportHeight: 540,
  });
  const mobileSticky = useAdaptiveStickyPanel(mobileContextRef, metrics, {
    mode: 'compact',
    maxHeightRatio: 0.22,
    minRemainingHeight: 380,
    minViewportHeight: 600,
  });

  const {scrollYProgress: rootProgress} = useScroll({
    target: rootRef,
    offset: ['start start', 'end start'],
  });
  const {scrollYProgress: flagshipProgress} = useScroll({
    target: flagshipVisualRef,
    offset: ['start end', 'end start'],
  });
  const {scrollYProgress: experienceProgress} = useScroll({
    target: experienceRef,
    offset: ['start end', 'end start'],
  });

  const gridY = useTransform(
    rootProgress,
    (p) => Math.round(p * 16 * metrics.parallaxScale * 100) / 100,
  );
  const glowY = useTransform(
    rootProgress,
    (p) => Math.round(p * 10 * metrics.parallaxScale * 100) / 100,
  );
  const primaryPlateImgY = useTransform(
    flagshipProgress,
    (p) => Math.round((0.5 - p) * 16 * metrics.parallaxScale * 100) / 100,
  );
  const secondarySwatchFactor =
    metrics.tier === 'mobile' ? 0 : metrics.parallaxScale;
  const swatchEvenY = useTransform(
    flagshipProgress,
    (p) => Math.round((0.5 - p) * 8 * secondarySwatchFactor * 100) / 100,
  );
  const swatchOddY = useTransform(
    flagshipProgress,
    (p) => Math.round((p - 0.5) * 6 * secondarySwatchFactor * 100) / 100,
  );
  const modeImgY = useTransform(
    experienceProgress,
    (p) => Math.round((0.5 - p) * 14 * metrics.parallaxScale * 100) / 100,
  );

  useEffect(() => {
    return () => {
      onEmulatorOpenChange?.(false);
    };
  }, [onEmulatorOpenChange]);

  const handleLaunchSimulator = () => {
    spaceAudio.initAndEnter();
    setIsEmulatorOpen(true);
    onEmulatorOpenChange?.(true);
  };

  const handleCloseSimulator = () => {
    setIsEmulatorOpen(false);
    onEmulatorOpenChange?.(false);
  };

  const scrollToTarget = (targetId: string) => {
    const target = document.getElementById(targetId);
    if (target) {
      target.scrollIntoView({behavior: 'smooth', block: 'start'});
    }
  };

  return (
    <>
      <div ref={rootRef} className="projects-editorial-root bg-[var(--color-background)] text-[var(--color-text-primary)]">
        {/* Subtle architectural atmosphere scoped to Projects */}
        <motion.div
          aria-hidden="true"
          style={{y: gridY}}
          className="projects-editorial-grid pointer-events-none absolute inset-x-0 top-0 h-[760px] will-change-transform"
        />
        <motion.div
          aria-hidden="true"
          style={{y: glowY}}
          className="projects-editorial-glow pointer-events-none absolute inset-0 will-change-transform"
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
                PROJECTS / 003
              </span>
            </div>

            <span className="text-xs text-[var(--color-text-muted)]">
              Flagship Interactive Showcase
            </span>
          </motion.div>

          {/* SECTION 01 — MOBILE & TABLET PORTRAIT INTRODUCTION */}
          <motion.section
            aria-label="Projects editorial introduction"
            initial={{opacity: 0, y: 14}}
            animate={{opacity: 1, y: 0}}
            transition={{duration: 0.45, ease: EASE_OUT_CUBIC}}
            className="pt-8 pb-8 sm:pt-12 sm:pb-10 lg:hidden"
          >
            <div aria-hidden="true" className="mb-5 flex items-center gap-2">
              <span className="h-[2px] w-10 bg-[var(--color-navy)]" />
              <span className="h-[2px] w-3 bg-[var(--color-amber)]" />
            </div>

            <h1 className="font-[var(--font-display)] text-[clamp(2.15rem,4.7vw,3.4rem)] font-bold leading-[1.07] tracking-[-0.028em] text-[var(--color-navy)] text-balance">
              Selected Works<span className="text-[var(--color-amber)]">.</span>
            </h1>

            <p className="mt-2.5 font-[var(--font-display)] text-lg font-semibold tracking-[-0.015em] text-[var(--color-text-muted)] sm:text-xl">
              Ideas into Digital Experiences.
            </p>

            <p className="mt-4 max-w-[58ch] text-base leading-[1.7] text-[var(--color-text-secondary)]">
              A collection of digital creations, technical experiments, and interactive
              experiences built through curiosity and continuous exploration.
            </p>

            <nav
              aria-label="Projects page sections"
              className="mt-6 border-t border-[var(--color-border)] pt-4"
            >
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-4">
                {PROJECT_ANCHORS.map((anchor) => (
                  <li key={anchor.targetId}>
                    <button
                      type="button"
                      onClick={() => scrollToTarget(anchor.targetId)}
                      className="group flex w-full cursor-pointer items-center justify-between gap-2 py-1 text-left text-xs font-medium text-[var(--color-navy)] transition-colors hover:text-[var(--color-navy)] sm:text-sm"
                    >
                      <span className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-[var(--color-navy)] tabular-nums">
                          {anchor.index}
                        </span>
                        <span className="transition-[text-decoration-color] group-hover:underline group-hover:decoration-[var(--color-amber)] group-hover:decoration-2 group-hover:underline-offset-4">
                          {anchor.label}
                        </span>
                      </span>
                      <span
                        aria-hidden="true"
                        className="h-[1px] w-4 bg-[var(--color-border)] transition-all duration-200 group-hover:w-6 group-hover:bg-[var(--color-amber)]"
                      />
                    </button>
                  </li>
                ))}
              </ul>
            </nav>
          </motion.section>

          {/* EDITORIAL TWO-COLUMN PINNED SHOWCASE (Desktop sticky left / Mobile compact top-pinned) */}
          <div className="grid grid-cols-1 gap-8 pt-2 pb-12 lg:grid-cols-12 lg:items-start lg:gap-12 lg:pt-14 lg:pb-16">
            {/* DESKTOP & TABLET LANDSCAPE — SIDE-BY-SIDE STICKY CONTEXT PANEL */}
            <aside
              ref={desktopContextRef}
              aria-label="Projects context panel"
              style={
                desktopSticky.isPinned
                  ? {top: `${desktopSticky.stickyTopOffset}px`}
                  : undefined
              }
              className={`hidden lg:col-span-5 lg:block ${
                desktopSticky.isPinned ? 'lg:sticky' : ''
              }`}
            >
              <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]/92 p-7 shadow-[0_6px_24px_rgba(20,33,61,0.045)] backdrop-blur-sm xl:p-8">
                <div aria-hidden="true" className="mb-5 flex items-center gap-2">
                  <span className="h-[2px] w-10 bg-[var(--color-navy)]" />
                  <span className="h-[2px] w-3 bg-[var(--color-amber)]" />
                </div>

                <h1 className="font-[var(--font-display)] text-[clamp(2.2rem,3.4vw,3.15rem)] font-bold leading-[1.07] tracking-[-0.028em] text-[var(--color-navy)] text-balance">
                  Selected Works<span className="text-[var(--color-amber)]">.</span>
                </h1>

                <p className="mt-2 font-[var(--font-display)] text-base font-semibold tracking-[-0.015em] text-[var(--color-text-muted)] xl:text-lg">
                  Ideas into Digital Experiences.
                </p>

                <p className="mt-4 text-sm leading-[1.7] text-[var(--color-text-secondary)] xl:text-[15px]">
                  A collection of digital creations, technical experiments, and interactive
                  experiences built through curiosity and continuous exploration.
                </p>

                <div className="mt-6">
                  <button
                    type="button"
                    onClick={handleLaunchSimulator}
                    className="group inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-[11px] bg-[var(--color-amber)] px-6 py-3 text-sm font-semibold whitespace-nowrap text-[var(--color-navy)] shadow-[0_10px_24px_rgba(20,33,61,0.16)] transition-[background-color,transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:bg-[var(--color-amber-hover)] hover:shadow-[0_14px_28px_rgba(20,33,61,0.22)]"
                  >
                    <Rocket
                      className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      strokeWidth={1.85}
                      aria-hidden="true"
                    />
                    <span>Launch Universe Simulator</span>
                  </button>
                  <p className="mt-2.5 text-xs leading-relaxed text-[var(--color-text-muted)]">
                    Opens the interactive 3D simulator with mode selection for Galaxy
                    Exploration and Solar System N-Body physics.
                  </p>
                </div>

                <nav
                  aria-label="Projects section navigation"
                  className="mt-6 border-t border-[var(--color-border)] pt-5"
                >
                  <ul className="space-y-2">
                    {PROJECT_ANCHORS.map((anchor) => (
                      <li key={anchor.targetId}>
                        <button
                          type="button"
                          onClick={() => scrollToTarget(anchor.targetId)}
                          className="group flex w-full cursor-pointer items-center justify-between gap-3 py-1 text-left text-sm font-medium text-[var(--color-navy)] transition-colors hover:text-[var(--color-navy)]"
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
            </aside>

            {/* RIGHT DETAIL COLUMN (And Mobile Compact Top-Pinned Context) */}
            <div className="min-w-0 lg:col-span-7">
              {/* MOBILE & TABLET PORTRAIT — COMPACT TOP-PINNED CONTEXT */}
              <div
                ref={mobileContextRef}
                data-pinned={mobileSticky.isPinned ? 'true' : 'false'}
                style={
                  mobileSticky.isPinned
                    ? {top: `${mobileSticky.stickyTopOffset}px`}
                    : undefined
                }
                className={`z-30 mb-6 rounded-xl border border-[var(--color-border)] bg-[var(--color-linen)]/95 px-4 py-2.5 shadow-[0_6px_20px_rgba(20,33,61,0.07)] backdrop-blur-md lg:hidden ${
                  mobileSticky.isPinned ? 'sticky' : 'relative'
                }`}
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                  <div className="min-w-0">
                    <p className="truncate font-[var(--font-display)] text-sm font-bold tracking-[-0.015em] text-[var(--color-navy)]">
                      Interactive Space Physics Simulator
                    </p>
                    <p className="truncate text-xs text-[var(--color-text-muted)]">
                      3D Milky Way &amp; Solar System N-Body Simulation
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleLaunchSimulator}
                    className="inline-flex min-h-[40px] w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-[var(--color-amber)] px-4 py-2 text-xs font-semibold whitespace-nowrap text-[var(--color-navy)] shadow-[0_4px_12px_rgba(20,33,61,0.14)] transition-colors duration-200 hover:bg-[var(--color-amber-hover)] sm:w-auto"
                  >
                    <Rocket className="h-3.5 w-3.5 shrink-0" strokeWidth={1.85} aria-hidden="true" />
                    <span>Launch Universe Simulator</span>
                  </button>
                </div>
              </div>

              {/* SECTION 02 — FLAGSHIP PROJECT DETAIL */}
              <section
                id="projects-flagship"
                aria-label="Flagship Project: Interactive Space Physics Simulator"
                className="scroll-mt-36 pb-14 sm:scroll-mt-40 sm:pb-16 lg:scroll-mt-24"
              >
                <article className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[0_8px_28px_rgba(20,33,61,0.045)] sm:p-8 lg:p-10">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[var(--color-amber)]" />
                      <span className="font-mono text-xs font-semibold tracking-[0.06em] text-[var(--color-navy)] uppercase tabular-nums">
                        01 / Flagship Project
                      </span>
                    </div>

                    <h2 className="mt-3 font-[var(--font-display)] text-[clamp(1.65rem,3vw,2.35rem)] font-bold leading-[1.12] tracking-[-0.025em] text-[var(--color-navy)] text-balance">
                      Interactive Space Physics Simulator
                    </h2>

                    <p className="mt-2.5 font-[var(--font-display)] text-base font-medium leading-[1.5] text-[var(--color-text-muted)] sm:text-lg">
                      Explore galaxies. Build planetary systems. Experiment with gravity.
                    </p>

                    <p className="mt-4 max-w-[62ch] text-sm leading-[1.75] text-[var(--color-text-secondary)] sm:text-base">
                      An interactive space simulation experience that brings together 3D
                      visualization, gravitational physics, and creative experimentation.
                      Explore the Milky Way, construct planetary systems, manipulate celestial
                      objects, and discover the dynamics of an evolving universe.
                    </p>

                    {/* Flagship Launch Button preserved cleanly inside article for small viewports when sticky falls back */}
                    <div className="mt-6 lg:hidden">
                      <button
                        type="button"
                        onClick={handleLaunchSimulator}
                        className="group inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-[11px] bg-[var(--color-amber)] px-6 py-3 text-sm font-semibold whitespace-nowrap text-[var(--color-navy)] shadow-[0_10px_24px_rgba(20,33,61,0.16)] transition-[background-color,transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:bg-[var(--color-amber-hover)] sm:w-auto sm:px-7 sm:text-[15px]"
                      >
                        <Rocket
                          className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                          strokeWidth={1.85}
                          aria-hidden="true"
                        />
                        <span>Launch Universe Simulator</span>
                      </button>
                    </div>
                  </div>

                  {/* Authentic Simulator Texture & Environment Showcase with Controlled Parallax */}
                  <div
                    ref={flagshipVisualRef}
                    className="mt-7 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-3 sm:p-4"
                  >
                    {/* Primary Genuine Asset Plate */}
                    <div className="relative overflow-hidden rounded-lg border border-[var(--color-navy)]/18 bg-[#14213D]">
                      <div className="aspect-[16/10] w-full overflow-hidden">
                        <motion.img
                          style={{y: primaryPlateImgY}}
                          src={SHOWCASE_SPECIMENS[0].src}
                          alt={SHOWCASE_SPECIMENS[0].alt}
                          loading="eager"
                          referrerPolicy="no-referrer"
                          className="h-full w-full scale-[1.06] object-cover opacity-90 will-change-transform"
                        />
                      </div>
                      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-t border-[#F1ECE3]/15 bg-[#14213D] px-4 py-2.5 text-[#F1ECE3]">
                        <span className="font-mono text-[11px] font-semibold tracking-[0.06em] text-[var(--color-amber)] uppercase">
                          Three.js / WebGL Texture Pipeline
                        </span>
                        <span className="text-[11px] text-[#F1ECE3]/80">
                          2K Galactic &amp; Planetary Assets
                        </span>
                      </div>
                    </div>

                    {/* Secondary Genuine Asset Plates */}
                    <div className="mt-3 grid grid-cols-3 gap-2.5 sm:gap-3">
                      {SHOWCASE_SPECIMENS.slice(1).map((specimen, idx) => (
                        <motion.div
                          key={specimen.label}
                          style={{y: idx === 1 ? swatchOddY : swatchEvenY}}
                          className="overflow-hidden rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] will-change-transform"
                        >
                          <div className="aspect-[16/10] w-full overflow-hidden bg-[#14213D]">
                            <img
                              src={specimen.src}
                              alt={specimen.alt}
                              loading="lazy"
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <div className="px-2.5 py-2">
                            <p className="truncate text-[11px] font-semibold text-[var(--color-navy)]">
                              {specimen.label}
                            </p>
                            <p className="truncate text-[10px] text-[var(--color-text-muted)]">
                              {specimen.detail}
                            </p>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                </article>
              </section>

              {/* SECTION 03 — EXPLORE THE EXPERIENCE */}
              <section
                ref={experienceRef}
                id="projects-experience"
                aria-label="Explore the Experience"
                className="scroll-mt-36 border-t border-[var(--color-border)] pt-12 pb-14 sm:scroll-mt-40 sm:pt-14 sm:pb-16 lg:scroll-mt-24"
              >
                <div className="max-w-2xl">
                  <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold tracking-[0.06em] text-[var(--color-navy)] uppercase">
                    <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[var(--color-amber)]" />
                    02 / Simulation Modes
                  </span>
                  <h2 className="mt-1.5 font-[var(--font-display)] text-2xl font-bold tracking-[-0.02em] text-[var(--color-navy)] sm:text-[1.85rem]">
                    Explore the Experience
                  </h2>
                  <p className="mt-2.5 text-sm leading-[1.7] text-[var(--color-text-muted)] sm:text-base">
                    Two integrated 3D simulation modes inside the Universe Simulator, designed
                    for spatial exploration and gravitational experimentation.
                  </p>
                </div>

                <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
                  {EXPERIENCE_MODES.map((item, idx) => {
                    const ModeIcon = idx === 0 ? Orbit : Sun;
                    return (
                      <motion.article
                        key={item.index}
                        initial={{opacity: 0, y: 12}}
                        whileInView={{opacity: 1, y: 0}}
                        viewport={{once: true, amount: 0.15}}
                        transition={{duration: 0.45, delay: idx * 0.06, ease: EASE_OUT_CUBIC}}
                        className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[0_2px_14px_rgba(20,33,61,0.035)]"
                      >
                        {/* Visual Specimen Header with inner image parallax */}
                        <div className="relative aspect-[16/8] w-full overflow-hidden border-b border-[var(--color-border)] bg-[#14213D]">
                          <motion.img
                            style={{y: modeImgY}}
                            src={item.imageSrc}
                            alt={item.imageAlt}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="h-full w-full scale-[1.06] object-cover opacity-90 will-change-transform"
                          />
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#14213D]/85 via-[#14213D]/25 to-transparent"
                          />
                          <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-3 px-5 py-3 text-[#F1ECE3]">
                            <span className="font-mono text-[11px] font-medium tracking-[0.06em] text-[#F1ECE3]/85 uppercase">
                              {item.specimenLabel}
                            </span>
                            <span className="font-mono text-xs font-semibold text-[var(--color-amber)] tabular-nums">
                              MODE {item.index}
                            </span>
                          </div>
                        </div>

                        {/* Card Body */}
                        <div className="flex flex-1 flex-col justify-between p-6 sm:p-7">
                          <div>
                            <div className="flex items-center justify-between gap-3">
                              <span className="font-mono text-xs font-semibold tracking-[0.04em] text-[var(--color-text-muted)] uppercase">
                                {item.subtitle}
                              </span>
                              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[var(--color-border)] bg-[var(--color-surface-muted)] text-[var(--color-navy)]">
                                <ModeIcon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                              </span>
                            </div>

                            <h3 className="mt-3 font-[var(--font-display)] text-xl font-bold tracking-[-0.015em] text-[var(--color-navy)]">
                              {item.title}
                            </h3>

                            <p className="mt-3 text-sm leading-[1.72] text-[var(--color-text-secondary)] sm:text-[15px]">
                              {item.description}
                            </p>
                          </div>

                          <div className="mt-6 border-t border-[var(--color-border)] pt-4">
                            <p className="text-xs leading-relaxed font-medium text-[var(--color-text-muted)]">
                              {item.highlights.join(' · ')}
                            </p>
                          </div>
                        </div>
                      </motion.article>
                    );
                  })}
                </div>
              </section>

              {/* SECTION 04 — TECHNICAL OVERVIEW */}
              <section
                id="projects-technical"
                aria-label="Technical Overview"
                className="scroll-mt-36 border-t border-[var(--color-border)] pt-12 pb-6 sm:scroll-mt-40 sm:pt-14 sm:pb-8 lg:scroll-mt-24"
              >
                <div>
                  <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold tracking-[0.06em] text-[var(--color-navy)] uppercase">
                    <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[var(--color-amber)]" />
                    03 / Architecture &amp; Systems
                  </span>
                  <h2 className="mt-1.5 font-[var(--font-display)] text-2xl font-bold tracking-[-0.02em] text-[var(--color-navy)] sm:text-[1.85rem]">
                    Technical Overview
                  </h2>
                  <p className="mt-3 max-w-[60ch] text-sm leading-[1.7] text-[var(--color-text-muted)] sm:text-base">
                    Core rendering, physics, texture, and audio subsystems powering the
                    Interactive Space Physics Simulator directly in the browser.
                  </p>
                </div>

                <div className="mt-8 overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[0_2px_14px_rgba(20,33,61,0.035)]">
                  <ul className="divide-y divide-[var(--color-border)]">
                    {TECHNICAL_CAPABILITIES.map((cap, idx) => (
                      <motion.li
                        key={cap.index}
                        initial={{opacity: 0, y: 8}}
                        whileInView={{opacity: 1, y: 0}}
                        viewport={{once: true, amount: 0.1}}
                        transition={{duration: 0.35, delay: idx * 0.03, ease: EASE_OUT_CUBIC}}
                        className="grid grid-cols-1 gap-2 px-5 py-4 transition-colors duration-150 hover:bg-[var(--color-linen)]/65 sm:grid-cols-12 sm:items-baseline sm:gap-4 sm:px-7 sm:py-5"
                      >
                        <div className="flex items-baseline gap-3 sm:col-span-5">
                          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[var(--color-navy)] tabular-nums">
                            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[var(--color-amber)]" />
                            {cap.index}
                          </span>
                          <h3 className="font-[var(--font-display)] text-sm font-bold text-[var(--color-navy)] sm:text-[15px]">
                            {cap.title}
                          </h3>
                        </div>
                        <p className="text-xs leading-[1.68] text-[var(--color-text-muted)] sm:col-span-7 sm:text-sm">
                          {cap.summary}
                        </p>
                      </motion.li>
                    ))}
                  </ul>
                </div>
              </section>
            </div>
          </div>

          {/* SECTION 05 — DEVELOPMENT PHILOSOPHY (Outside sticky boundary so pinned panel stops cleanly above it) */}
          <section
            aria-label="Development Philosophy"
            className="border-t border-[var(--color-border)] pt-12 pb-16 sm:pt-14 sm:pb-24"
          >
            <motion.div
              initial={{opacity: 0, y: 12}}
              whileInView={{opacity: 1, y: 0}}
              viewport={{once: true, amount: 0.2}}
              transition={{duration: 0.45, ease: EASE_OUT_CUBIC}}
              className="rounded-2xl bg-[var(--color-navy)] px-6 py-10 text-[var(--color-linen)] shadow-[0_14px_34px_rgba(20,33,61,0.16)] sm:px-10 sm:py-12 lg:px-12 lg:py-14"
            >
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
                <div className="lg:col-span-8">
                  <span className="font-mono text-xs font-semibold tracking-[0.08em] text-[var(--color-amber)] uppercase">
                    04 / Development Philosophy
                  </span>
                  <h2 className="mt-3 font-[var(--font-display)] text-2xl font-bold leading-[1.18] tracking-[-0.02em] text-[var(--color-linen)] text-balance sm:text-[2rem]">
                    Built through curiosity. Refined through experimentation.
                  </h2>
                  <p className="mt-4 max-w-[58ch] text-sm leading-[1.75] text-[#F1ECE3]/85 sm:text-base">
                    Exploring the possibilities of interactive technology through simulation,
                    visualization, and creative engineering.
                  </p>
                </div>

                <div className="flex lg:col-span-4 lg:justify-end">
                  <button
                    type="button"
                    onClick={handleLaunchSimulator}
                    className="inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-[11px] bg-[var(--color-amber)] px-5 py-2.5 text-sm font-semibold whitespace-nowrap text-[var(--color-navy)] shadow-[0_8px_20px_rgba(0,0,0,0.2)] transition-[background-color,transform] duration-200 ease-out hover:-translate-y-0.5 hover:bg-[var(--color-amber-hover)] sm:w-auto"
                  >
                    <Rocket className="h-4 w-4 shrink-0" strokeWidth={1.85} aria-hidden="true" />
                    <span>Launch Universe Simulator</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </section>
        </div>
      </div>

      {isEmulatorOpen && <SpaceEmulatorModal onClose={handleCloseSimulator} />}
    </>
  );
}

import {useEffect, useState} from 'react';
import {motion} from 'motion/react';
import {Orbit, Rocket, Sun} from 'lucide-react';
import {SpaceEmulatorModal} from './space/SpaceEmulatorModal';
import {spaceAudio} from './space/spaceAudio';
import {
  EXPERIENCE_MODES,
  SHOWCASE_SPECIMENS,
  TECHNICAL_CAPABILITIES,
} from './projects/projectsData';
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
      <div className="projects-editorial-root bg-[#f7f8fa] text-[#1e2430]">
      {/* Subtle architectural atmosphere scoped to Projects */}
      <div
        aria-hidden="true"
        className="projects-editorial-grid pointer-events-none absolute inset-x-0 top-0 h-[760px]"
      />
      <div
        aria-hidden="true"
        className="projects-editorial-glow pointer-events-none absolute inset-0"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-6 sm:px-12 lg:px-16">
        {/* Quiet editorial index bar */}
        <motion.div
          initial={{opacity: 0, y: 8}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.4, ease: EASE_OUT_CUBIC}}
          className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-[#dfe4ec]/90 pt-5 pb-4 text-xs font-medium text-[#4b5565] sm:pt-24 sm:pb-4 lg:pt-28"
        >
          <div className="flex items-center gap-2.5">
            <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-[#0f2447]" />
            <span className="font-mono tracking-[0.06em] text-[#0f2447]">
              PROJECTS / 003
            </span>
          </div>

          <span className="text-xs text-[#4b5565]">
            Flagship Interactive Showcase
          </span>
        </motion.div>

        {/* SECTION 01 — EDITORIAL INTRODUCTION */}
        <motion.section
          aria-label="Projects editorial introduction"
          initial={{opacity: 0, y: 14}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.45, ease: EASE_OUT_CUBIC}}
          className="pt-10 pb-12 sm:pt-14 sm:pb-16 lg:pt-16"
        >
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <div aria-hidden="true" className="mb-6 flex items-center gap-2 sm:mb-7">
                <span className="h-[2px] w-10 bg-[#0f2447]" />
                <span className="h-[2px] w-3 bg-[#4b5565]" />
              </div>

              <h1 className="font-[var(--font-display)] text-[clamp(2.35rem,4.7vw,4rem)] font-bold leading-[1.07] tracking-[-0.028em] text-[#0f2447] text-balance">
                Selected Works.
              </h1>

              <p className="mt-3 font-[var(--font-display)] text-lg font-semibold tracking-[-0.015em] text-[#4b5565] sm:text-xl lg:text-[1.35rem]">
                Ideas into Digital Experiences.
              </p>

              <p className="mt-5 max-w-[58ch] text-base leading-[1.72] text-[#1e2430] sm:text-lg">
                A collection of digital creations, technical experiments, and interactive
                experiences built through curiosity and continuous exploration.
              </p>
            </div>

            {/* Quiet section index navigation */}
            <nav
              aria-label="Projects page sections"
              className="border-t border-[#dfe4ec] pt-5 lg:col-span-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8"
            >
              <ul className="space-y-2.5">
                {PROJECT_ANCHORS.map((anchor) => (
                  <li key={anchor.targetId}>
                    <button
                      type="button"
                      onClick={() => scrollToTarget(anchor.targetId)}
                      className="group flex w-full cursor-pointer items-center justify-between gap-3 py-1 text-left text-sm font-medium text-[#0f2447] transition-colors hover:text-[#4b5565]"
                    >
                      <span className="flex items-center gap-2.5">
                        <span className="font-mono text-xs font-semibold text-[#0f2447] tabular-nums">
                          {anchor.index}
                        </span>
                        <span>{anchor.label}</span>
                      </span>
                      <span
                        aria-hidden="true"
                        className="h-[1px] w-5 bg-[#dfe4ec] transition-all duration-200 group-hover:w-8 group-hover:bg-[#0f2447]"
                      />
                    </button>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </motion.section>

        {/* Architectural transition divider */}
        <div aria-hidden="true" className="relative flex items-center justify-center">
          <div className="h-[1px] w-full bg-[#dfe4ec]" />
          <span className="absolute flex h-5 w-5 items-center justify-center bg-[#f7f8fa]">
            <span className="h-1.5 w-1.5 rotate-45 border border-[#0f2447]/65 bg-[#f7f8fa]" />
          </span>
        </div>

        {/* SECTION 02 — FLAGSHIP PROJECT */}
        <section
          id="projects-flagship"
          aria-label="Flagship Project: Interactive Space Physics Simulator"
          className="scroll-mt-24 pt-12 pb-16 sm:pt-16 sm:pb-20"
        >
          <motion.article
            initial={{opacity: 0, y: 14}}
            whileInView={{opacity: 1, y: 0}}
            viewport={{once: true, amount: 0.12}}
            transition={{duration: 0.45, ease: EASE_OUT_CUBIC}}
            className="rounded-2xl border border-[#dfe4ec] bg-white p-6 shadow-[0_8px_28px_rgba(15,36,71,0.04)] sm:p-8 lg:p-12"
          >
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
              {/* Left Column: Narrative & Launch Action */}
              <div className="lg:col-span-6">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-xs font-semibold tracking-[0.06em] text-[#0f2447] uppercase tabular-nums">
                    01 / Flagship Project
                  </span>
                </div>

                <h2 className="mt-4 font-[var(--font-display)] text-[clamp(1.75rem,3.1vw,2.65rem)] font-bold leading-[1.12] tracking-[-0.025em] text-[#0f2447] text-balance">
                  Interactive Space Physics Simulator
                </h2>

                <p className="mt-3 font-[var(--font-display)] text-base font-medium leading-[1.5] text-[#4b5565] sm:text-lg">
                  Explore galaxies. Build planetary systems. Experiment with gravity.
                </p>

                <p className="mt-5 max-w-[54ch] text-sm leading-[1.75] text-[#1e2430] sm:text-base">
                  An interactive space simulation experience that brings together 3D
                  visualization, gravitational physics, and creative experimentation.
                  Explore the Milky Way, construct planetary systems, manipulate celestial
                  objects, and discover the dynamics of an evolving universe.
                </p>

                {/* Primary Launch Action */}
                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={handleLaunchSimulator}
                    className="group inline-flex min-h-[50px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-[11px] bg-[#0f2447] px-6 py-3 text-sm font-semibold whitespace-nowrap text-white shadow-[0_10px_24px_rgba(15,36,71,0.18)] transition-[background-color,transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:bg-[#173566] hover:shadow-[0_14px_28px_rgba(15,36,71,0.24)] sm:w-auto sm:px-7 sm:text-[15px]"
                  >
                    <Rocket
                      className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      strokeWidth={1.85}
                      aria-hidden="true"
                    />
                    <span>Launch Universe Simulator</span>
                  </button>
                </div>

                <p className="mt-4 text-xs leading-relaxed text-[#4b5565]">
                  Opens the interactive 3D simulator with mode selection for Galaxy
                  Exploration and Solar System N-Body physics.
                </p>
              </div>

              {/* Right Column: Authentic Simulator Texture & Environment Showcase */}
              <div className="lg:col-span-6">
                <div className="rounded-xl border border-[#dfe4ec] bg-[#eef1f5] p-3 sm:p-4">
                  {/* Primary Genuine Asset Plate */}
                  <div className="relative overflow-hidden rounded-lg border border-[#0f2447]/15 bg-[#0f2447]">
                    <div className="aspect-[16/10] w-full overflow-hidden">
                      <img
                        src={SHOWCASE_SPECIMENS[0].src}
                        alt={SHOWCASE_SPECIMENS[0].alt}
                        loading="eager"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover opacity-90"
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#0f2447] px-4 py-2.5 text-white">
                      <span className="font-mono text-[11px] font-medium tracking-[0.06em] text-white/85 uppercase">
                        Three.js / WebGL Texture Pipeline
                      </span>
                      <span className="text-[11px] text-white/75">
                        2K Galactic &amp; Planetary Assets
                      </span>
                    </div>
                  </div>

                  {/* Secondary Genuine Asset Plates */}
                  <div className="mt-3 grid grid-cols-3 gap-2.5 sm:gap-3">
                    {SHOWCASE_SPECIMENS.slice(1).map((specimen) => (
                      <div
                        key={specimen.label}
                        className="overflow-hidden rounded-lg border border-[#dfe4ec] bg-white"
                      >
                        <div className="aspect-[16/10] w-full overflow-hidden bg-[#0f2447]">
                          <img
                            src={specimen.src}
                            alt={specimen.alt}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="px-2.5 py-2">
                          <p className="truncate text-[11px] font-semibold text-[#0f2447]">
                            {specimen.label}
                          </p>
                          <p className="truncate text-[10px] text-[#4b5565]">
                            {specimen.detail}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </motion.article>
        </section>

        {/* SECTION 03 — EXPLORE THE EXPERIENCE */}
        <section
          id="projects-experience"
          aria-label="Explore the Experience"
          className="scroll-mt-24 border-t border-[#dfe4ec] pt-12 pb-16 sm:pt-14 sm:pb-20"
        >
          <div className="max-w-2xl">
            <span className="font-mono text-xs font-semibold tracking-[0.06em] text-[#0f2447] uppercase">
              02 / Simulation Modes
            </span>
            <h2 className="mt-1.5 font-[var(--font-display)] text-2xl font-bold tracking-[-0.02em] text-[#0f2447] sm:text-[1.85rem]">
              Explore the Experience
            </h2>
            <p className="mt-2.5 text-sm leading-[1.7] text-[#4b5565] sm:text-base">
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
                  className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[#dfe4ec] bg-white shadow-[0_2px_14px_rgba(15,36,71,0.03)]"
                >
                  {/* Visual Specimen Header */}
                  <div className="relative aspect-[16/8] w-full overflow-hidden border-b border-[#dfe4ec] bg-[#0f2447]">
                    <img
                      src={item.imageSrc}
                      alt={item.imageAlt}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover opacity-90"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0f2447]/80 via-[#0f2447]/20 to-transparent"
                    />
                    <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-3 px-5 py-3 text-white">
                      <span className="font-mono text-[11px] font-medium tracking-[0.06em] text-white/85 uppercase">
                        {item.specimenLabel}
                      </span>
                      <span className="font-mono text-xs font-semibold text-white tabular-nums">
                        MODE {item.index}
                      </span>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="flex flex-1 flex-col justify-between p-6 sm:p-7">
                    <div>
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-mono text-xs font-semibold tracking-[0.04em] text-[#4b5565] uppercase">
                          {item.subtitle}
                        </span>
                        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[#dfe4ec] bg-[#eef1f5] text-[#0f2447]">
                          <ModeIcon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                        </span>
                      </div>

                      <h3 className="mt-3 font-[var(--font-display)] text-xl font-bold tracking-[-0.015em] text-[#0f2447]">
                        {item.title}
                      </h3>

                      <p className="mt-3 text-sm leading-[1.72] text-[#1e2430] sm:text-[15px]">
                        {item.description}
                      </p>
                    </div>

                    <div className="mt-6 border-t border-[#eef1f5] pt-4">
                      <p className="text-xs leading-relaxed font-medium text-[#4b5565]">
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
          className="scroll-mt-24 border-t border-[#dfe4ec] pt-12 pb-16 sm:pt-14 sm:pb-20"
        >
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-4">
              <span className="font-mono text-xs font-semibold tracking-[0.06em] text-[#0f2447] uppercase">
                03 / Architecture &amp; Systems
              </span>
              <h2 className="mt-1.5 font-[var(--font-display)] text-2xl font-bold tracking-[-0.02em] text-[#0f2447] sm:text-[1.85rem]">
                Technical Overview
              </h2>
              <p className="mt-3 text-sm leading-[1.7] text-[#4b5565] sm:text-base">
                Core rendering, physics, texture, and audio subsystems powering the
                Interactive Space Physics Simulator directly in the browser.
              </p>
            </div>

            <div className="lg:col-span-8">
              <div className="overflow-hidden rounded-2xl border border-[#dfe4ec] bg-white shadow-[0_2px_14px_rgba(15,36,71,0.03)]">
                <ul className="divide-y divide-[#dfe4ec]">
                  {TECHNICAL_CAPABILITIES.map((cap, idx) => (
                    <motion.li
                      key={cap.index}
                      initial={{opacity: 0, y: 8}}
                      whileInView={{opacity: 1, y: 0}}
                      viewport={{once: true, amount: 0.1}}
                      transition={{duration: 0.35, delay: idx * 0.03, ease: EASE_OUT_CUBIC}}
                      className="grid grid-cols-1 gap-2 px-5 py-4 transition-colors duration-150 hover:bg-[#f7f8fa] sm:grid-cols-12 sm:items-baseline sm:gap-4 sm:px-7 sm:py-5"
                    >
                      <div className="flex items-baseline gap-3 sm:col-span-5">
                        <span className="font-mono text-xs font-semibold text-[#0f2447] tabular-nums">
                          {cap.index}
                        </span>
                        <h3 className="font-[var(--font-display)] text-sm font-bold text-[#0f2447] sm:text-[15px]">
                          {cap.title}
                        </h3>
                      </div>
                      <p className="text-xs leading-[1.68] text-[#4b5565] sm:col-span-7 sm:text-sm">
                        {cap.summary}
                      </p>
                    </motion.li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 05 — DEVELOPMENT PHILOSOPHY */}
        <section
          aria-label="Development Philosophy"
          className="border-t border-[#dfe4ec] pt-12 pb-16 sm:pt-14 sm:pb-24"
        >
          <motion.div
            initial={{opacity: 0, y: 12}}
            whileInView={{opacity: 1, y: 0}}
            viewport={{once: true, amount: 0.2}}
            transition={{duration: 0.45, ease: EASE_OUT_CUBIC}}
            className="rounded-2xl bg-[#0f2447] px-6 py-10 text-white shadow-[0_14px_34px_rgba(15,36,71,0.14)] sm:px-10 sm:py-12 lg:px-12 lg:py-14"
          >
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
              <div className="lg:col-span-8">
                <span className="font-mono text-xs font-medium tracking-[0.08em] text-white/70 uppercase">
                  04 / Development Philosophy
                </span>
                <h2 className="mt-3 font-[var(--font-display)] text-2xl font-bold leading-[1.18] tracking-[-0.02em] text-white text-balance sm:text-[2rem]">
                  Built through curiosity. Refined through experimentation.
                </h2>
                <p className="mt-4 max-w-[58ch] text-sm leading-[1.75] text-white/85 sm:text-base">
                  Exploring the possibilities of interactive technology through simulation,
                  visualization, and creative engineering.
                </p>
              </div>

              <div className="flex lg:col-span-4 lg:justify-end">
                <button
                  type="button"
                  onClick={handleLaunchSimulator}
                  className="inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-[11px] border border-white/25 bg-white px-5 py-2.5 text-sm font-semibold whitespace-nowrap text-[#0f2447] transition-[background-color,transform] duration-200 ease-out hover:-translate-y-0.5 hover:bg-[#eef1f5] sm:w-auto"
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

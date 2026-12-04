import {useEffect, useRef, useState} from 'react';
import {motion, useScroll, useSpring, useTransform} from 'motion/react';
import {
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  Clock,
  Compass,
  Layers,
  Terminal,
} from 'lucide-react';
import {useEditorialViewport} from '../hooks/useEditorialLayout';
import type {NavSection} from '../types/navigation';
import {OTHER_PROJECTS, VOID_ROADMAP} from './projects/projectsData';
import {VoidShowcaseCard} from './projects/VoidShowcaseCard';
import {VoidModal} from './projects/VoidModal';
import {EchoesExperience, enterGameFullscreen} from './echoes/EchoesExperience';
import '../styles/projects/projects.css';

const EASE_OUT_CUBIC = [0.16, 1, 0.3, 1] as const;

interface ProjectsViewProps {
  onSelectSection?: (section: NavSection) => void;
}

export function ProjectsView({onSelectSection}: ProjectsViewProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const heroRef = useRef<HTMLElement | null>(null);
  const dividerRef = useRef<HTMLDivElement | null>(null);
  const roadmapRef = useRef<HTMLElement | null>(null);
  const {parallaxScale} = useEditorialViewport();

  const [activeModal, setActiveModal] = useState<'gdd' | 'launch' | null>(null);
  const [isGameLaunched, setIsGameLaunched] = useState(false);

  const handleLaunchGame = async () => {
    await enterGameFullscreen();
    setIsGameLaunched(true);
  };

  const {scrollYProgress: rootProgress} = useScroll({
    target: rootRef,
    offset: ['start start', 'end end'],
  });
  const {scrollYProgress: heroProgress} = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const {scrollYProgress: dividerProgress} = useScroll({
    target: dividerRef,
    offset: ['start end', 'end start'],
  });
  const {scrollYProgress: roadmapProgress} = useScroll({
    target: roadmapRef,
    offset: ['start 75%', 'end 65%'],
  });

  const smoothRootProgress = useSpring(rootProgress, {stiffness: 160, damping: 24});
  const roadmapLineScale = useSpring(
    useTransform(roadmapProgress, [0, 1], [0.05, 1]),
    {stiffness: 140, damping: 22},
  );

  const gridY = useTransform(
    rootProgress,
    (p) => Math.round(p * 22 * parallaxScale * 100) / 100,
  );
  const glowY = useTransform(
    rootProgress,
    (p) => Math.round(p * 14 * parallaxScale * 100) / 100,
  );
  const heroHairlineY = useTransform(
    heroProgress,
    (p) => Math.round(-p * 10 * parallaxScale * 100) / 100,
  );
  const dividerOrnamentY = useTransform(
    dividerProgress,
    (p) => Math.round((0.5 - p) * 14 * parallaxScale * 100) / 100,
  );

  useEffect(() => {
    if (!activeModal) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setActiveModal(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeModal]);

  const scrollToElement = (id: string) => {
    document.getElementById(id)?.scrollIntoView({behavior: 'smooth', block: 'start'});
  };

  const navigateTo = (section: NavSection) => {
    if (onSelectSection) {
      onSelectSection(section);
    } else {
      window.location.hash = `#${section.toLowerCase()}`;
    }
  };

  const completedCount = VOID_ROADMAP.filter((r) => r.status === 'Completed').length;

  return (
    <div
      ref={rootRef}
      className="projects-editorial-root relative flex-1 bg-[var(--color-background)] text-[var(--color-text-primary)]"
    >
      {/* Subtle Top Scroll Progress Line */}
      <motion.div
        aria-hidden="true"
        style={{scaleX: smoothRootProgress}}
        className="fixed inset-x-0 top-0 z-40 h-[2.5px] origin-left bg-gradient-to-r from-[var(--color-navy)] via-[var(--color-amber)] to-[var(--color-amber)]"
      />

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

      <div className="relative z-10 mx-auto max-w-7xl px-6 pb-20 sm:px-12 lg:px-16">
        {/* Editorial index bar */}
        <motion.div
          initial={{opacity: 0, y: 8}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.4, ease: EASE_OUT_CUBIC}}
          className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-[var(--color-border)] pt-5 pb-4 text-xs font-medium text-[var(--color-text-muted)] sm:pt-24 sm:pb-4 lg:pt-28"
        >
          <div className="flex items-center gap-2.5">
            <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-[var(--color-amber)]" />
            <span className="font-mono tracking-[0.06em] text-[var(--color-navy)]">
              SELECTED WORKS / 003
            </span>
          </div>
          <span className="font-mono text-xs text-[var(--color-text-muted)] tabular-nums">
            Interactive 3D Flagship &amp; Web Builds
          </span>
        </motion.div>

        {/* Hero Introduction */}
        <motion.section
          ref={heroRef}
          aria-label="Projects introduction"
          initial={{opacity: 0, y: 14}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.45, ease: EASE_OUT_CUBIC}}
          className="pt-10 pb-12 sm:pt-14 sm:pb-16 lg:pt-16"
        >
          <div className="grid grid-cols-1 items-end gap-10 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <motion.div
                style={{y: heroHairlineY}}
                aria-hidden="true"
                className="mb-6 flex items-center gap-2 will-change-transform sm:mb-7"
              >
                <span className="h-[2px] w-10 bg-[var(--color-navy)]" />
                <span className="h-[2px] w-3 bg-[var(--color-amber)]" />
              </motion.div>

              <h1 className="font-[var(--font-display)] text-[clamp(2.25rem,4.6vw,3.9rem)] font-bold leading-[1.08] tracking-[-0.028em] text-[var(--color-navy)] text-balance">
                Projects &amp; Creations<span className="text-[var(--color-amber)]">.</span>
              </h1>

              <p className="mt-5 max-w-[56ch] text-base leading-[1.7] text-[var(--color-text-secondary)] sm:text-lg lg:text-[1.15rem]">
                A curated showcase of interactive web applications and real-time 3D experiences—crafted
                from early design documents to playable browser builds.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => scrollToElement('flagship-showcase')}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[11px] bg-[var(--color-amber)] px-5 py-2.5 text-sm font-semibold whitespace-nowrap text-[var(--color-navy)] shadow-[0_6px_18px_rgba(20,33,61,0.14)] transition-[background-color,transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:bg-[var(--color-amber-hover)] hover:shadow-[0_10px_24px_rgba(20,33,61,0.18)]"
                >
                  <span>Explore Flagship</span>
                  <ArrowDown className="h-4 w-4" strokeWidth={1.85} />
                </button>

                <button
                  type="button"
                  onClick={() => scrollToElement('projects-roadmap')}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[11px] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-5 py-2.5 text-sm font-semibold whitespace-nowrap text-[var(--color-navy)] transition-[background-color,border-color,transform] duration-200 ease-out hover:-translate-y-0.5 hover:border-[var(--color-navy)]/35 hover:bg-[var(--color-surface-muted)]/60"
                >
                  <span>Development Log</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-4">
              <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]/85 p-5 shadow-[0_4px_20px_rgba(20,33,61,0.03)]">
                <p className="font-mono text-[11px] tracking-[0.08em] text-[var(--color-text-muted)] uppercase">
                  Directory Index
                </p>
                <ul className="mt-3 divide-y divide-[var(--color-border)]">
                  {[
                    {num: '01', label: 'Echoes of the Void', tag: 'Live 3D', target: 'flagship-showcase'},
                    {num: '02', label: 'Other Builds & Lab', tag: 'Archive', target: 'other-builds'},
                    {num: '03', label: 'Development Roadmap', tag: 'v1.0', target: 'projects-roadmap'},
                  ].map((item) => (
                    <li key={item.num}>
                      <button
                        type="button"
                        onClick={() => scrollToElement(item.target)}
                        className="flex w-full cursor-pointer items-center justify-between py-2.5 text-left text-sm transition-colors hover:text-[var(--color-navy)]"
                      >
                        <span className="flex items-center gap-2.5 font-medium text-[var(--color-navy)]">
                          <span className="font-mono text-xs text-[var(--color-amber)]">{item.num}</span>
                          {item.label}
                        </span>
                        <span className="font-mono text-[11px] text-[var(--color-text-muted)]">
                          {item.tag}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </motion.section>

        {/* Architectural transition divider */}
        <div ref={dividerRef} aria-hidden="true" className="relative flex items-center justify-center">
          <div className="h-[1px] w-full bg-[var(--color-border)]" />
          <motion.span
            style={{y: dividerOrnamentY}}
            className="absolute flex h-5 w-5 items-center justify-center bg-[var(--color-linen)] will-change-transform"
          >
            <span className="h-1.5 w-1.5 rotate-45 border border-[var(--color-navy)]/50 bg-[var(--color-amber)]" />
          </motion.span>
        </div>

        {/* Section 1: Flagship Project Showcase (3D Tilt + Scroll Parallax) */}
        <section id="flagship-showcase" className="scroll-mt-24 pt-12 sm:pt-16">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-[var(--color-amber)]" />
                <span className="font-mono text-xs tracking-[0.06em] text-[var(--color-text-muted)] uppercase">
                  Primary Interactive Project
                </span>
              </div>
              <h2 className="mt-1.5 font-[var(--font-display)] text-2xl font-bold tracking-[-0.02em] text-[var(--color-navy)] sm:text-3xl">
                Flagship Experience
              </h2>
            </div>
            <span className="font-mono text-xs text-[var(--color-text-muted)]">
              01 / Playable 3D Space Build
            </span>
          </div>

          <VoidShowcaseCard
            onLaunch={handleLaunchGame}
            onOpenGdd={() => setActiveModal('gdd')}
          />
        </section>

        {/* Section 2: Other Works & Builds */}
        <section id="other-builds" className="scroll-mt-24 pt-14 sm:pt-16">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-[var(--color-amber)]" />
                <span className="font-mono text-xs tracking-[0.06em] text-[var(--color-text-muted)] uppercase">
                  Additional Works
                </span>
              </div>
              <h2 className="mt-1.5 font-[var(--font-display)] text-2xl font-bold tracking-[-0.02em] text-[var(--color-navy)] sm:text-3xl">
                Other Builds &amp; Lab
              </h2>
            </div>
            <span className="font-mono text-xs text-[var(--color-text-muted)]">
              02 Cards • Balanced Archive
            </span>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {OTHER_PROJECTS.map((project, idx) => {
              const isPlanned = project.status === 'planned';
              return (
                <motion.article
                  key={project.id}
                  initial={{opacity: 0, y: 18}}
                  whileInView={{opacity: 1, y: 0}}
                  viewport={{once: true, amount: 0.1}}
                  transition={{duration: 0.45, delay: idx * 0.08, ease: EASE_OUT_CUBIC}}
                  className={`flex flex-col justify-between rounded-2xl p-6 transition-[border-color,transform,box-shadow] duration-200 sm:p-7 ${
                    isPlanned
                      ? 'border border-dashed border-[var(--color-border-strong)] bg-[var(--color-surface)]/50'
                      : 'border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[0_8px_28px_rgba(20,33,61,0.05)] hover:-translate-y-1 hover:border-[var(--color-navy)]/30 hover:shadow-[0_14px_34px_rgba(20,33,61,0.09)]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono text-xs tracking-[0.05em] text-[var(--color-text-muted)]">
                        {project.number} · {project.badge}
                      </span>
                      {isPlanned ? (
                        <Layers className="h-4 w-4 text-[var(--color-text-muted)]" />
                      ) : (
                        <Terminal className="h-4 w-4 text-[var(--color-navy)]" />
                      )}
                    </div>

                    <h3 className="mt-3 font-[var(--font-display)] text-xl font-bold tracking-[-0.015em] text-[var(--color-navy)]">
                      {project.title}
                    </h3>

                    <p className="mt-2.5 text-sm leading-[1.68] text-[var(--color-text-secondary)]">
                      {project.description}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-2">
                      {project.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-2.5 py-1 text-xs font-medium text-[var(--color-navy)]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  {project.actionLabel && project.targetSection && (
                    <div className="mt-6 border-t border-[var(--color-border)] pt-4">
                      <button
                        type="button"
                        onClick={() => navigateTo(project.targetSection!)}
                        className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-[var(--color-navy)] transition-colors hover:text-[var(--color-amber-hover)]"
                      >
                        <span>{project.actionLabel}</span>
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </motion.article>
              );
            })}
          </div>
        </section>

        {/* Section 3: Pinned Sticky Roadmap with Scroll-Drawn Progress Line */}
        <section
          ref={roadmapRef}
          id="projects-roadmap"
          className="mt-14 scroll-mt-24 border-t border-[var(--color-border)] pt-12 sm:mt-16 sm:pt-14"
        >
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Pinned Left Column on Desktop */}
            <div className="lg:sticky lg:top-28 lg:col-span-4 lg:self-start">
              <div className="flex items-center gap-2">
                <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-[var(--color-amber)]" />
                <span className="font-mono text-xs tracking-[0.06em] text-[var(--color-text-muted)] uppercase">
                  Iterative Process
                </span>
              </div>
              <h2 className="mt-2 font-[var(--font-display)] text-2xl font-bold tracking-[-0.02em] text-[var(--color-navy)]">
                Echoes of the Void Roadmap
              </h2>
              <p className="mt-2.5 text-sm leading-[1.68] text-[var(--color-text-secondary)]">
                Built iteratively—from front-end visual architecture into a full Solar System 3D
                flight experience directly from Termux.
              </p>

              <div className="mt-5 inline-flex items-center gap-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2 font-mono text-xs text-[var(--color-navy)]">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <span>
                  {completedCount} / {VOID_ROADMAP.length} Milestones Shipped
                </span>
              </div>
            </div>

            {/* Right Column: Scroll-Animated Vertical Timeline + Milestone Cards */}
            <div className="relative pl-6 lg:col-span-8 lg:pl-8">
              {/* Background static track + animated amber scroll progress line */}
              <div
                aria-hidden="true"
                className="absolute top-2 bottom-2 left-1.5 w-[2px] rounded-full bg-[var(--color-border)]"
              />
              <motion.div
                aria-hidden="true"
                style={{scaleY: roadmapLineScale}}
                className="absolute top-2 bottom-2 left-1.5 w-[2px] origin-top rounded-full bg-[var(--color-amber)]"
              />

              <div className="space-y-4">
                {VOID_ROADMAP.map((item, idx) => (
                  <motion.div
                    key={item.step}
                    initial={{opacity: 0, x: 14}}
                    whileInView={{opacity: 1, x: 0}}
                    viewport={{once: true, amount: 0.1}}
                    transition={{duration: 0.4, delay: idx * 0.06, ease: EASE_OUT_CUBIC}}
                    className="relative flex flex-col gap-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[0_4px_18px_rgba(20,33,61,0.03)] sm:flex-row sm:items-start sm:justify-between sm:gap-6 sm:p-6"
                  >
                    {/* Timeline Node Dot */}
                    <span
                      aria-hidden="true"
                      className={`absolute top-6 -left-[25px] h-3 w-3 rounded-full border-2 border-[var(--color-linen)] lg:-left-[33px] ${
                        item.status === 'Completed'
                          ? 'bg-emerald-500'
                          : item.status === 'In Progress'
                            ? 'bg-[var(--color-amber)]'
                            : 'bg-[var(--color-border-strong)]'
                      }`}
                    />

                    <div className="flex items-start gap-3.5">
                      <span className="mt-0.5 font-mono text-xs font-semibold text-[var(--color-amber)]">
                        {item.step}
                      </span>
                      <div>
                        <h3 className="text-sm font-bold text-[var(--color-navy)] sm:text-base">
                          {item.title}
                        </h3>
                        <p className="mt-1 text-sm leading-[1.6] text-[var(--color-text-secondary)]">
                          {item.description}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`inline-flex shrink-0 items-center gap-1.5 self-start rounded-full px-2.5 py-1 font-mono text-[11px] font-medium ${
                        item.status === 'Completed'
                          ? 'bg-emerald-500/12 text-emerald-800'
                          : item.status === 'In Progress'
                            ? 'bg-[var(--color-amber-soft)] text-[var(--color-navy)]'
                            : 'bg-[var(--color-surface-muted)] text-[var(--color-text-muted)]'
                      }`}
                    >
                      {item.status === 'Completed' ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : item.status === 'In Progress' ? (
                        <Compass className="h-3.5 w-3.5" />
                      ) : (
                        <Clock className="h-3.5 w-3.5" />
                      )}
                      {item.status}
                    </span>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Closing Collaboration Card */}
        <section className="mt-14 sm:mt-16">
          <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:flex-row sm:items-center sm:p-8">
            <div>
              <div className="flex items-center gap-2">
                <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-[var(--color-amber)]" />
                <span className="font-mono text-xs tracking-[0.06em] text-[var(--color-text-muted)] uppercase">
                  Explore Further
                </span>
              </div>
              <h2 className="mt-1.5 font-[var(--font-display)] text-xl font-bold text-[var(--color-navy)] sm:text-2xl">
                Want to try the live browser experiments?
              </h2>
              <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
                Check out the interactive modules in Playground or learn more about my background.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => navigateTo('Playground')}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[11px] bg-[var(--color-amber)] px-5 py-2.5 text-sm font-semibold text-[var(--color-navy)] transition-colors hover:bg-[var(--color-amber-hover)]"
              >
                <span>Open Playground</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => navigateTo('About')}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[11px] bg-[var(--color-navy)] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--color-navy-hover)]"
              >
                <span>About Me</span>
              </button>
            </div>
          </div>
        </section>
      </div>

      {isGameLaunched && <EchoesExperience onExit={() => setIsGameLaunched(false)} />}

      <VoidModal
        mode={activeModal}
        onClose={() => setActiveModal(null)}
        onSwitchMode={(nextMode) => setActiveModal(nextMode)}
      />
    </div>
  );
}

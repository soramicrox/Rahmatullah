import {useRef, useState} from 'react';
import {AnimatePresence, motion, useScroll, useTransform} from 'motion/react';
import {ArrowDown, ChevronLeft, ChevronRight, LayoutGrid, Maximize2} from 'lucide-react';
import {EXPERIMENTS, type ExperimentId} from './playground/types';
import {
  QrCodeGeneratorLab,
  type QrCodeLabState,
} from './playground/QrCodeGeneratorLab';
import {
  BarcodeGeneratorLab,
  type BarcodeLabState,
} from './playground/BarcodeGeneratorLab';
import {ColorPlaygroundLab} from './playground/ColorPlaygroundLab';
import {TypographyLab, type TypographyLabState} from './playground/TypographyLab';
import {TimeClockLab} from './playground/TimeClockLab';
import {Cube3DLab, type Cube3DState} from './playground/Cube3DLab';
import {
  InteractiveVisualsLab,
  type InteractiveVisualsState,
} from './playground/InteractiveVisualsLab';
import {ToyToolsLab, type ToyToolsState} from './playground/ToyToolsLab';
import {useEditorialViewport} from '../hooks/useEditorialLayout';
import '../styles/playground/playground.css';

const EASE_OUT_CUBIC = [0.16, 1, 0.3, 1] as const;

const CURRENTLY_EXPLORING = [
  'Exploring modern interface design',
  'Experimenting with interactive web',
  'Learning new digital tools',
] as const;

export function PlaygroundView() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const heroRef = useRef<HTMLElement | null>(null);
  const dividerRef = useRef<HTMLDivElement | null>(null);
  const {parallaxScale} = useEditorialViewport();

  const {scrollYProgress: rootProgress} = useScroll({
    target: rootRef,
    offset: ['start start', 'end start'],
  });
  const {scrollYProgress: heroProgress} = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const {scrollYProgress: dividerProgress} = useScroll({
    target: dividerRef,
    offset: ['start end', 'end start'],
  });

  const gridY = useTransform(
    rootProgress,
    (p) => Math.round(p * 16 * parallaxScale * 100) / 100,
  );
  const glowY = useTransform(
    rootProgress,
    (p) => Math.round(p * 10 * parallaxScale * 100) / 100,
  );
  const heroHairlineY = useTransform(
    heroProgress,
    (p) => Math.round(-p * 8 * parallaxScale * 100) / 100,
  );
  const dividerOrnamentY = useTransform(
    dividerProgress,
    (p) => Math.round((0.5 - p) * 12 * parallaxScale * 100) / 100,
  );

  const [activeId, setActiveId] = useState<ExperimentId>('qrcode');
  const [viewMode, setViewMode] = useState<'focused' | 'all'>('focused');

  // Preserved states for all eight experiments across mode/tab switches
  const [qrState, setQrState] = useState<QrCodeLabState>({
    text: 'https://github.com/soramicrox',
    fgColor: '#14213D',
    bgColor: '#FFFFFF',
    size: 256,
    errorCorrectionLevel: 'M',
  });
  const [barcodeState, setBarcodeState] = useState<BarcodeLabState>({
    value: 'EOC-2026-01',
    format: 'CODE128',
    barWidth: 2,
    barHeight: 88,
    fgColor: '#14213D',
    bgColor: '#FFFFFF',
    displayValue: true,
  });
  const [color, setColor] = useState<string>('#28018a');
  const [typography, setTypography] = useState<TypographyLabState>({
    fontIndex: 0,
    fontSize: 24,
    fontWeight: 600,
    sampleText: 'Clarity through type.',
  });
  const [is24Hour, setIs24Hour] = useState<boolean>(true);
  const [cubeState, setCubeState] = useState<Cube3DState>(() => ({
    rotation: {x: -22, y: 34},
    autoSpin:
      typeof window !== 'undefined'
        ? !window.matchMedia('(prefers-reduced-motion: reduce)').matches
        : true,
  }));
  const [visualsState, setVisualsState] = useState<InteractiveVisualsState>({
    offset: {x: 0, y: 0},
    pulseCount: 0,
  });
  const [toyState, setToyState] = useState<ToyToolsState>({
    word: 'Quiet Prism',
    history: ['Kinetic Grid', 'Crisp Orbit'],
  });

  const activeIndex = EXPERIMENTS.findIndex((item) => item.id === activeId);
  const activeMeta = EXPERIMENTS[activeIndex >= 0 ? activeIndex : 0];

  const handleExploreClick = () => {
    const target = document.getElementById('playground-experiments');
    if (target) {
      target.scrollIntoView({behavior: 'smooth', block: 'start'});
    }
  };

  const handleStepExperiment = (direction: -1 | 1) => {
    const nextIndex =
      (activeIndex + direction + EXPERIMENTS.length) % EXPERIMENTS.length;
    setActiveId(EXPERIMENTS[nextIndex].id);
  };

  const renderExperiment = (id: ExperimentId, layout: 'focused' | 'grid') => {
    switch (id) {
      case 'qrcode':
        return (
          <QrCodeGeneratorLab
            state={qrState}
            onChange={setQrState}
            layout={layout}
          />
        );
      case 'barcode':
        return (
          <BarcodeGeneratorLab
            state={barcodeState}
            onChange={setBarcodeState}
            layout={layout}
          />
        );
      case 'color':
        return (
          <ColorPlaygroundLab
            color={color}
            onChangeColor={setColor}
            layout={layout}
          />
        );
      case 'typography':
        return (
          <TypographyLab
            state={typography}
            onChange={setTypography}
            layout={layout}
          />
        );
      case 'clock':
        return (
          <TimeClockLab
            is24Hour={is24Hour}
            onChangeIs24Hour={setIs24Hour}
            layout={layout}
          />
        );
      case 'cube3d':
        return (
          <Cube3DLab
            state={cubeState}
            onChange={setCubeState}
            layout={layout}
          />
        );
      case 'visuals':
        return (
          <InteractiveVisualsLab
            state={visualsState}
            onChange={setVisualsState}
            layout={layout}
          />
        );
      case 'toytools':
        return (
          <ToyToolsLab
            state={toyState}
            onChange={setToyState}
            layout={layout}
          />
        );
    }
  };

  return (
    <div ref={rootRef} className="playground-lab-root">
      {/* Subtle laboratory atmosphere scoped to Playground */}
      <motion.div
        aria-hidden="true"
        style={{y: gridY}}
        className="playground-lab-grid pointer-events-none absolute inset-x-0 top-0 h-[720px] will-change-transform"
      />
      <motion.div
        aria-hidden="true"
        style={{y: glowY}}
        className="playground-lab-glow pointer-events-none absolute inset-0 will-change-transform"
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
              EXPERIMENTAL SPACE / 002
            </span>
          </div>

          <span className="font-mono text-xs text-[var(--color-text-muted)] tabular-nums">
            08 Interactive Experiments
          </span>
        </motion.div>

        {/* Playground Introduction */}
        <motion.section
          ref={heroRef}
          aria-label="Playground introduction"
          initial={{opacity: 0, y: 14}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.45, ease: EASE_OUT_CUBIC}}
          className="pt-10 pb-12 sm:pt-14 sm:pb-16 lg:pt-16"
        >
          <div className="grid grid-cols-1 items-end gap-8 lg:grid-cols-12">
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
                A Space to Experiment<span className="text-[var(--color-amber)]">.</span>
              </h1>
              <p className="mt-5 max-w-[56ch] text-base leading-[1.7] text-[var(--color-text-secondary)] sm:text-lg lg:text-[1.15rem]">
                A collection of interactive experiments, creative tools, and digital
                explorations. Built out of curiosity, driven by experimentation.
              </p>
            </div>

            <div className="flex lg:col-span-4 lg:justify-end">
              <button
                type="button"
                onClick={handleExploreClick}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[11px] bg-[var(--color-amber)] px-5 py-2.5 text-sm font-semibold whitespace-nowrap text-[var(--color-navy)] shadow-[0_6px_18px_rgba(20,33,61,0.14)] transition-[background-color,transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:bg-[var(--color-amber-hover)] hover:shadow-[0_10px_24px_rgba(20,33,61,0.18)]"
              >
                <span>Explore the Playground</span>
                <ArrowDown className="h-4 w-4" strokeWidth={1.85} />
              </button>
            </div>
          </div>
        </motion.section>

        {/* Architectural transition divider */}
        <div
          ref={dividerRef}
          aria-hidden="true"
          className="relative flex items-center justify-center"
        >
          <div className="h-[1px] w-full bg-[var(--color-border)]" />
          <motion.span
            style={{y: dividerOrnamentY}}
            className="absolute flex h-5 w-5 items-center justify-center bg-[var(--color-linen)] will-change-transform"
          >
            <span className="h-1.5 w-1.5 rotate-45 border border-[var(--color-navy)]/50 bg-[var(--color-amber)]" />
          </motion.span>
        </div>

        {/* Experiment Laboratory */}
        <section
          id="playground-experiments"
          aria-label="Interactive experiments"
          className="scroll-mt-24 pt-12 pb-16 sm:pt-14 sm:pb-24"
        >
          {/* Workspace Header & Layout Mode Switcher */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-[var(--font-display)] text-xl font-bold tracking-[-0.02em] text-[var(--color-navy)] sm:text-2xl">
                Interactive Laboratory
              </h2>
              <p className="mt-1 text-sm text-[var(--color-text-muted)]">
                {viewMode === 'focused' ? (
                  <>
                    Active module:{' '}
                    <span className="font-mono font-semibold text-[var(--color-navy)] tabular-nums">
                      {activeMeta.number}
                    </span>{' '}
                    <span className="font-medium text-[var(--color-navy)] underline decoration-[var(--color-amber)] decoration-2 underline-offset-4">
                      {activeMeta.title}
                    </span>
                  </>
                ) : (
                  'Viewing all eight interactive modules simultaneously.'
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {viewMode === 'focused' && (
                <div className="inline-flex items-center gap-1 rounded-[11px] border border-[var(--color-border)] bg-[var(--color-surface)] p-1">
                  <button
                    type="button"
                    onClick={() => handleStepExperiment(-1)}
                    aria-label="Previous experiment"
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] text-[var(--color-navy)] transition-colors hover:bg-[var(--color-hover)]"
                  >
                    <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                  <span className="px-2 font-mono text-xs font-medium text-[var(--color-text-muted)] tabular-nums">
                    {activeMeta.number} / 08
                  </span>
                  <button
                    type="button"
                    onClick={() => handleStepExperiment(1)}
                    aria-label="Next experiment"
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] text-[var(--color-navy)] transition-colors hover:bg-[var(--color-hover)]"
                  >
                    <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                </div>
              )}

              <div
                role="group"
                aria-label="Experiment display mode"
                className="inline-flex rounded-[11px] border border-[var(--color-border)] bg-[var(--color-surface)] p-1"
              >
                <button
                  type="button"
                  onClick={() => setViewMode('focused')}
                  aria-pressed={viewMode === 'focused'}
                  className={`inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-[8px] px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors duration-200 ${
                    viewMode === 'focused'
                      ? 'bg-[var(--color-amber)] font-semibold text-[var(--color-navy)]'
                      : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-hover)] hover:text-[var(--color-navy)]'
                  }`}
                >
                  <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Focused</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('all')}
                  aria-pressed={viewMode === 'all'}
                  className={`inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-[8px] px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors duration-200 ${
                    viewMode === 'all'
                      ? 'bg-[var(--color-amber)] font-semibold text-[var(--color-navy)]'
                      : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-hover)] hover:text-[var(--color-navy)]'
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>All (8)</span>
                </button>
              </div>
            </div>
          </div>

          {/* Compact 8-Experiment Index Selector */}
          {viewMode === 'focused' && (
            <div
              role="tablist"
              aria-label="Select an experiment"
              className="mt-6 grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4"
            >
              {EXPERIMENTS.map((exp) => {
                const Icon = exp.icon;
                const isSelected = exp.id === activeId;
                return (
                  <button
                    key={exp.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setActiveId(exp.id)}
                    className={`group flex min-h-[68px] cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-left transition-all duration-200 sm:min-h-[82px] sm:gap-3.5 sm:p-4 ${
                      isSelected
                        ? 'border-[var(--color-navy)] bg-[var(--color-surface)] shadow-[0_8px_24px_rgba(20,33,61,0.09)]'
                        : 'border-[var(--color-border)] bg-[var(--color-surface)]/75 hover:border-[var(--color-navy)]/35 hover:bg-[var(--color-surface)]'
                    }`}
                  >
                    <span
                      className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] transition-colors duration-200 sm:h-9 sm:w-9 sm:rounded-[10px] ${
                        isSelected
                          ? 'bg-[var(--color-amber)] text-[var(--color-navy)]'
                          : 'bg-[var(--color-surface-muted)] text-[var(--color-navy)] group-hover:bg-[var(--color-navy)] group-hover:text-[var(--color-linen)]'
                      }`}
                    >
                      <Icon className="h-4 w-4" strokeWidth={1.75} />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-mono text-[10px] font-semibold text-[var(--color-navy)]/75 tabular-nums sm:text-[11px]">
                          {exp.number}
                          <span className="hidden sm:inline"> · {exp.category}</span>
                        </span>
                      </div>
                      <p className="mt-0.5 truncate font-[var(--font-display)] text-xs font-semibold text-[var(--color-navy)] sm:text-sm">
                        <span className="sm:hidden">{exp.shortTitle}</span>
                        <span className="hidden sm:inline">{exp.title}</span>
                      </p>
                      <p className="mt-0.5 hidden text-xs text-[var(--color-text-muted)] sm:line-clamp-1 sm:block">
                        {exp.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Active Workbench Stage OR Full 8-Module Grid */}
          {viewMode === 'focused' ? (
            <div className="mt-6" role="tabpanel" aria-label={activeMeta.title}>
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeId}
                  initial={{opacity: 0, y: 10}}
                  animate={{opacity: 1, y: 0}}
                  exit={{opacity: 0, y: -6}}
                  transition={{duration: 0.2, ease: EASE_OUT_CUBIC}}
                >
                  {renderExperiment(activeId, 'focused')}
                </motion.div>
              </AnimatePresence>
            </div>
          ) : (
            <div className="mt-7 grid grid-cols-1 gap-6 md:grid-cols-2">
              {EXPERIMENTS.map((exp) => (
                <div key={exp.id}>{renderExperiment(exp.id, 'grid')}</div>
              ))}
            </div>
          )}
        </section>

        {/* Currently Exploring Section */}
        <section
          aria-label="Currently Exploring"
          className="border-t border-[var(--color-border)] py-14 sm:py-20"
        >
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-[var(--color-navy)]">
                <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-[var(--color-amber)]" />
                Ongoing Focus
              </span>
              <h2 className="mt-2 font-[var(--font-display)] text-2xl font-bold tracking-[-0.02em] text-[var(--color-navy)]">
                Currently Exploring
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--color-text-muted)]">
                Ideas don&apos;t always need to be finished to be worth exploring.
              </p>
            </div>

            <div className="lg:col-span-8">
              <ul className="divide-y divide-[var(--color-border)] border-y border-[var(--color-border)]">
                {CURRENTLY_EXPLORING.map((topic, index) => (
                  <li
                    key={topic}
                    className="flex items-center justify-between gap-4 py-4.5 text-[15px] font-medium text-[var(--color-navy)] sm:text-base"
                  >
                    <div className="flex items-center gap-4">
                      <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-[var(--color-navy)] tabular-nums">
                        <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[var(--color-amber)]" />
                        0{index + 1}
                      </span>
                      <span>{topic}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

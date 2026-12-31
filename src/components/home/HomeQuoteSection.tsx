import {motion} from 'motion/react';
import {ArrowRight, Gamepad2, SlidersHorizontal} from 'lucide-react';

const EASE_OUT_CUBIC = [0.16, 1, 0.3, 1] as const;

const CURRENT_WORKS = [
  {
    index: '01',
    title: 'Next Game Project',
    description: 'Clean slate — a brand-new browser game concept is currently being planned.',
    href: '#projects',
    ctaLabel: 'View Projects',
    icon: Gamepad2,
  },
  {
    index: '02',
    title: 'Interactive Playground',
    description: '8 mini web utilities including QR & Barcode Generators.',
    href: '#playground',
    ctaLabel: 'Open Playground',
    icon: SlidersHorizontal,
  },
] as const;

export function HomeQuoteSection() {
  return (
    <section
      id="currently-building"
      aria-label="Currently Building"
      className="scroll-mt-24 pt-12 pb-16 sm:pt-16 sm:pb-24 lg:pt-20 lg:pb-28"
    >
      <motion.div
        initial={{opacity: 0, y: 18}}
        whileInView={{opacity: 1, y: 0}}
        viewport={{once: true, amount: 0.2}}
        transition={{duration: 0.55, ease: EASE_OUT_CUBIC}}
        className="relative mx-auto max-w-5xl rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]/95 p-6 shadow-[0_8px_30px_rgba(20,33,61,0.04)] transition-[border-color,box-shadow] duration-200 ease-out hover:border-[var(--color-navy)]/30 hover:shadow-[0_14px_38px_rgba(20,33,61,0.07)] sm:p-8 lg:p-10"
      >
        {/* Subtle corner hairlines */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-3 left-3 h-3 w-3 border-t border-l border-[var(--color-amber)]/75"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-3 bottom-3 h-3 w-3 border-r border-b border-[var(--color-amber)]/75"
        />

        {/* Compact card header */}
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--color-border)] pb-4 sm:pb-5">
          <div className="flex items-center gap-2.5">
            <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-[var(--color-amber)]" />
            <h2 className="font-[var(--font-display)] text-lg font-bold tracking-[-0.02em] text-[var(--color-navy)] sm:text-xl">
              Currently Building
            </h2>
          </div>
          <span className="font-mono text-xs text-[var(--color-text-muted)] tabular-nums">
            02 Active Works
          </span>
        </div>

        {/* Two featured works side by side on desktop */}
        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-0 md:divide-x md:divide-[var(--color-border)]">
          {CURRENT_WORKS.map((work, idx) => {
            const Icon = work.icon;
            return (
              <div
                key={work.index}
                className={`flex flex-col justify-between gap-5 ${
                  idx === 0
                    ? 'border-b border-[var(--color-border)] pb-6 md:border-b-0 md:pr-8 md:pb-0'
                    : 'md:pl-8'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-xs font-semibold text-[var(--color-navy)]/75 tabular-nums">
                      {work.index}
                    </span>
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-[9px] border border-[var(--color-border)] bg-[var(--color-linen)] text-[var(--color-navy)]">
                      <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                    </span>
                  </div>

                  <h3 className="mt-3.5 font-[var(--font-display)] text-xl font-bold tracking-[-0.018em] text-[var(--color-navy)]">
                    {work.title}
                  </h3>
                  <p className="mt-1.5 max-w-[40ch] text-sm leading-[1.68] text-[var(--color-text-secondary)] sm:text-[15px]">
                    {work.description}
                  </p>
                </div>

                <div>
                  <a
                    href={work.href}
                    onClick={() => window.scrollTo({top: 0, behavior: 'smooth'})}
                    className="group inline-flex min-h-[42px] items-center gap-2 rounded-[10px] bg-[var(--color-navy)] px-4 py-2 text-xs font-semibold whitespace-nowrap text-[var(--color-linen)] transition-[background-color,transform] duration-200 ease-out hover:-translate-y-0.5 hover:bg-[var(--color-navy-hover)] sm:text-sm"
                  >
                    <span>{work.ctaLabel}</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                      strokeWidth={1.85}
                      aria-hidden="true"
                    />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </motion.div>
    </section>
  );
}

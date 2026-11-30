import {motion} from 'motion/react';
import {ArrowLeft} from 'lucide-react';
import type {NavSection} from '../types/navigation';

interface SectionPlaceholderProps {
  section: Exclude<NavSection, 'Home'>;
  onBackHome: () => void;
}

const SECTION_SUMMARIES: Record<Exclude<NavSection, 'Home'>, string> = {
  Playground: 'Small experiments, interactive sketches, and ideas in progress will live here.',
  Projects: 'Selected websites and personal builds will be shared here soon.',
  Skills: 'Tools, languages, and web fundamentals I work with every day.',
  About: 'A closer look at my background, process, and what I am learning next.',
};

export function SectionPlaceholder({section, onBackHome}: SectionPlaceholderProps) {
  return (
    <motion.section
      key={section}
      initial={{opacity: 0, y: 10}}
      animate={{opacity: 1, y: 0}}
      transition={{duration: 0.35, ease: [0.16, 1, 0.3, 1]}}
      aria-label={section}
      className="mx-auto max-w-7xl px-6 pt-5 pb-20 sm:px-12 sm:pt-28 sm:pb-28 lg:px-16 lg:pt-32"
    >
      <div className="max-w-xl">
        <div aria-hidden="true" className="mb-6 flex items-center gap-2">
          <span className="h-[2px] w-8 bg-[var(--color-navy)]" />
          <span className="h-[2px] w-2.5 bg-[var(--color-amber)]" />
        </div>
        <h1 className="font-[var(--font-display)] text-3xl font-bold tracking-[-0.02em] text-[var(--color-navy)] sm:text-4xl">
          {section}
        </h1>
        <p className="mt-4 text-base leading-[1.65] text-[var(--color-text-secondary)] sm:text-lg">
          {SECTION_SUMMARIES[section]}
        </p>
        <button
          type="button"
          onClick={onBackHome}
          className="mt-8 inline-flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-[11px] bg-[var(--color-amber)] px-4 py-2.5 text-[15px] font-semibold text-[var(--color-navy)] transition-colors duration-[250ms] ease-out hover:bg-[var(--color-amber-hover)]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
          <span>Back to Home</span>
        </button>
      </div>
    </motion.section>
  );
}

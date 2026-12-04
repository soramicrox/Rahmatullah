import {useState} from 'react';
import {motion} from 'motion/react';
import {CORE_SPECIALTY, SKILL_GROUPS} from './skillsData';

const EASE_OUT_CUBIC = [0.16, 1, 0.3, 1] as const;

type DomainFilter = 'all' | 'it-support' | 'tech' | 'creative' | 'professional';

const FILTER_OPTIONS: ReadonlyArray<{id: DomainFilter; label: string}> = [
  {id: 'all', label: 'All Capabilities'},
  {id: 'it-support', label: 'IT Support'},
  {id: 'tech', label: 'Teknologi & Digital'},
  {id: 'creative', label: 'Kreatif'},
  {id: 'professional', label: 'Komunikasi & Profesional'},
];

function LevelDots({
  filled,
  total = 5,
  inverted = false,
}: {
  filled: number;
  total?: number;
  inverted?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-1" aria-hidden="true">
      {Array.from({length: total}).map((_, idx) => {
        const isFilled = idx < filled;
        return (
          <span
            key={idx}
            className={`h-1.5 w-1.5 rounded-full transition-colors ${
              inverted
                ? isFilled
                  ? 'bg-[var(--color-amber)]'
                  : 'bg-[#F1ECE3]/25'
                : isFilled
                  ? 'bg-[var(--color-amber)] ring-1 ring-[var(--color-navy)]/30'
                  : 'bg-[var(--color-border)]'
            }`}
          />
        );
      })}
    </span>
  );
}

export function CapabilityMapSection() {
  const [filter, setFilter] = useState<DomainFilter>('all');

  const SpecialtyIcon = CORE_SPECIALTY.icon;
  const showSpecialty = filter === 'all' || filter === 'it-support';
  const visibleGroups = SKILL_GROUPS.filter(
    (g) => filter === 'all' || filter === g.id,
  );

  const techGroup = visibleGroups.find((g) => g.id === 'tech');
  const secondaryGroups = visibleGroups.filter((g) => g.id !== 'tech');

  return (
    <section
      id="skills-competencies"
      aria-label="Core Competencies"
      className="scroll-mt-24 pt-12 pb-16 sm:pt-14 sm:pb-20"
    >
      {/* Header & Interactive Domain Filter */}
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-[var(--color-navy)]">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[var(--color-amber)]" />
            Capability Overview
          </span>
          <h2 className="mt-1.5 font-[var(--font-display)] text-2xl font-bold tracking-[-0.02em] text-[var(--color-navy)] sm:text-[1.75rem]">
            Core Competencies
          </h2>
        </div>

        <div
          role="group"
          aria-label="Filter capability domains"
          className="flex flex-wrap gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-1"
        >
          {FILTER_OPTIONS.map((option) => {
            const isSelected = filter === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setFilter(option.id)}
                aria-pressed={isSelected}
                className={`min-h-[36px] cursor-pointer rounded-[8px] px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors duration-200 ${
                  isSelected
                    ? 'bg-[var(--color-amber)] font-semibold text-[var(--color-navy)]'
                    : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-hover)] hover:text-[var(--color-navy)]'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Section 02: Core Specialty Spotlight (IT Support) */}
      {showSpecialty && (
        <motion.article
          initial={{opacity: 0, y: 12}}
          whileInView={{opacity: 1, y: 0}}
          viewport={{once: true, amount: 0.05}}
          transition={{duration: 0.45, ease: EASE_OUT_CUBIC}}
          className="relative mt-7 overflow-hidden rounded-2xl bg-[var(--color-navy)] p-6 text-[var(--color-linen)] shadow-[0_14px_34px_rgba(20,33,61,0.16)] sm:p-8 lg:p-10"
        >
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-8">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] border border-[var(--color-amber)]/35 bg-[#F1ECE3]/10 text-[var(--color-amber)]">
                  <SpecialtyIcon className="h-5 w-5" strokeWidth={1.75} />
                </span>
                <span className="font-mono text-xs font-semibold tracking-[0.06em] text-[var(--color-amber)] uppercase">
                  {CORE_SPECIALTY.label}
                </span>
              </div>

              <h3 className="mt-5 font-[var(--font-display)] text-2xl font-bold tracking-[-0.02em] text-[var(--color-linen)] sm:text-[1.9rem]">
                {CORE_SPECIALTY.title}
              </h3>
              <p className="mt-2.5 max-w-[54ch] text-sm leading-[1.7] text-[#F1ECE3]/85 sm:text-base">
                {CORE_SPECIALTY.description}
              </p>
            </div>

            <div className="flex flex-col items-start gap-2 rounded-xl border border-[#F1ECE3]/15 bg-[#F1ECE3]/8 px-5 py-4 lg:col-span-4 lg:items-end">
              <span className="text-xs font-medium text-[#F1ECE3]/75">Capability Level</span>
              <div className="flex items-center gap-3">
                <span className="text-sm font-semibold text-[var(--color-linen)]">
                  {CORE_SPECIALTY.level}
                </span>
                <LevelDots filled={CORE_SPECIALTY.dots} total={5} inverted />
              </div>
            </div>
          </div>
        </motion.article>
      )}

      {/* Section 03: Technical Capabilities (Asymmetric Editorial Layout) */}
      <div className="mt-6 space-y-6">
        {techGroup && (
          <motion.article
            initial={{opacity: 0, y: 12}}
            whileInView={{opacity: 1, y: 0}}
            viewport={{once: true, amount: 0.05}}
            transition={{duration: 0.45, ease: EASE_OUT_CUBIC}}
            className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[0_2px_14px_rgba(20,33,61,0.035)] transition-colors duration-200 hover:border-[var(--color-navy)]/30 sm:p-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-border)] pb-5">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[var(--color-navy)] tabular-nums">
                  <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[var(--color-amber)]" />
                  {techGroup.index}
                </span>
                <h3 className="font-[var(--font-display)] text-lg font-bold text-[var(--color-navy)] sm:text-xl">
                  {techGroup.title}
                </h3>
              </div>
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] bg-[var(--color-linen)] text-[var(--color-navy)]">
                <techGroup.icon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </span>
            </div>

            <ul className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-x-8 md:gap-y-5">
              {techGroup.skills.map((skill) => (
                <li
                  key={skill.name}
                  className="flex flex-col justify-between rounded-xl border border-[var(--color-border)] bg-[var(--color-linen)]/75 p-4 transition-colors duration-200 hover:border-[var(--color-navy)]/30 hover:bg-[var(--color-surface)]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[var(--color-navy)]">
                      {skill.name}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-[var(--color-text-muted)]">
                        {skill.level}
                      </span>
                      <LevelDots filled={skill.dots} total={5} />
                    </div>
                  </div>
                  <p className="mt-2 text-xs leading-[1.65] text-[var(--color-text-muted)] sm:text-[13px]">
                    {skill.description}
                  </p>
                </li>
              ))}
            </ul>
          </motion.article>
        )}

        {secondaryGroups.length > 0 && (
          <div
            className={`grid grid-cols-1 gap-6 ${
              secondaryGroups.length > 1 ? 'lg:grid-cols-2' : ''
            }`}
          >
            {secondaryGroups.map((group) => {
              const GroupIcon = group.icon;
              return (
                <motion.article
                  key={group.title}
                  initial={{opacity: 0, y: 12}}
                  whileInView={{opacity: 1, y: 0}}
                  viewport={{once: true, amount: 0.05}}
                  transition={{duration: 0.45, ease: EASE_OUT_CUBIC}}
                  className="flex min-w-0 flex-col rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[0_2px_14px_rgba(20,33,61,0.035)] transition-colors duration-200 hover:border-[var(--color-navy)]/30 sm:p-7"
                >
                  <div className="flex items-center justify-between gap-3 border-b border-[var(--color-border)] pb-4">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[var(--color-navy)] tabular-nums">
                        <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[var(--color-amber)]" />
                        {group.index}
                      </span>
                      <h3 className="font-[var(--font-display)] text-lg font-bold text-[var(--color-navy)]">
                        {group.title}
                      </h3>
                    </div>
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] bg-[var(--color-linen)] text-[var(--color-navy)]">
                      <GroupIcon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                    </span>
                  </div>

                  <ul className="mt-4 divide-y divide-[var(--color-border)]">
                    {group.skills.map((skill) => (
                      <li key={skill.name} className="py-4 first:pt-1 last:pb-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-[var(--color-navy)]">
                            {skill.name}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-medium text-[var(--color-text-muted)]">
                              {skill.level}
                            </span>
                            <LevelDots filled={skill.dots} total={5} />
                          </div>
                        </div>
                        <p className="mt-1.5 text-xs leading-[1.65] text-[var(--color-text-muted)] sm:text-[13px]">
                          {skill.description}
                        </p>
                      </li>
                    ))}
                  </ul>
                </motion.article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

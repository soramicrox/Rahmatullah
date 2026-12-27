import {useState} from 'react';
import {motion} from 'motion/react';
import {CORE_SPECIALTY, SKILL_GROUPS, type SkillItem} from './skillsData';

const EASE_OUT_CUBIC = [0.16, 1, 0.3, 1] as const;

type DomainFilter = 'all' | 'it-support' | 'tech' | 'creative' | 'professional';
type SkillLevel = SkillItem['level'];

const FILTER_OPTIONS: ReadonlyArray<{id: DomainFilter; label: string}> = [
  {id: 'all', label: 'All Capabilities'},
  {id: 'it-support', label: 'IT Support'},
  {id: 'tech', label: 'Technology & Digital'},
  {id: 'creative', label: 'Creative'},
  {id: 'professional', label: 'Communication & Professional'},
];

const LEVEL_RANK: Record<SkillLevel, 1 | 2 | 3> = {
  Familiar: 1,
  Intermediate: 2,
  Proficient: 3,
};

const LEVEL_LEGEND: ReadonlyArray<{level: SkillLevel; rank: 1 | 2 | 3}> = [
  {level: 'Familiar', rank: 1},
  {level: 'Intermediate', rank: 2},
  {level: 'Proficient', rank: 3},
];

function ProficiencyScale({
  level,
  inverted = false,
}: {
  level: SkillLevel;
  inverted?: boolean;
}) {
  const filled = LEVEL_RANK[level];

  return (
    <div
      className="flex shrink-0 items-center gap-3"
      aria-label={`Proficiency level: ${level}`}
    >
      <span
        className={`text-xs tracking-[0.01em] whitespace-nowrap ${
          inverted
            ? 'font-semibold text-[var(--color-linen)]'
            : level === 'Proficient'
              ? 'font-semibold text-[var(--color-navy)]'
              : level === 'Intermediate'
                ? 'font-medium text-[var(--color-text-secondary)]'
                : 'font-normal text-[var(--color-text-muted)]'
        }`}
      >
        {level}
      </span>

      <span className="inline-flex items-center gap-1" aria-hidden="true">
        {([1, 2, 3] as const).map((step) => {
          const active = step <= filled;
          return (
            <span
              key={step}
              className={`h-[3px] w-4 rounded-full transition-colors ${
                inverted
                  ? active
                    ? 'bg-[var(--color-amber)]'
                    : 'bg-[#F1ECE3]/25'
                  : active
                    ? level === 'Proficient'
                      ? 'bg-[var(--color-navy)]'
                      : level === 'Intermediate'
                        ? 'bg-[var(--color-navy)]/75'
                        : 'bg-[var(--color-navy)]/45'
                    : 'bg-[var(--color-border-strong)]/60'
              }`}
            />
          );
        })}
      </span>
    </div>
  );
}

function EditorialSkillRow({
  skill,
  prominent = false,
}: {
  skill: SkillItem;
  prominent?: boolean;
}) {
  const isProficient = skill.level === 'Proficient';
  const isFamiliar = skill.level === 'Familiar';

  return (
    <li
      className={`group grid grid-cols-1 gap-2 border-b border-[var(--color-border)] py-5 first:pt-0 last:border-b-0 last:pb-0 sm:grid-cols-12 sm:items-baseline sm:gap-6 ${
        prominent ? 'sm:py-6' : 'sm:py-4.5'
      }`}
    >
      <div className="sm:col-span-8">
        <div className="flex items-baseline gap-2.5">
          <h4
            className={`font-[var(--font-display)] tracking-[-0.012em] ${
              prominent
                ? isProficient
                  ? 'text-lg font-bold text-[var(--color-navy)]'
                  : isFamiliar
                    ? 'text-[15px] font-medium text-[var(--color-navy)]/85'
                    : 'text-base font-semibold text-[var(--color-navy)]'
                : isProficient
                  ? 'text-[15px] font-semibold text-[var(--color-navy)]'
                  : 'text-[15px] font-medium text-[var(--color-navy)]/90'
            }`}
          >
            {skill.name}
          </h4>
        </div>
        <p
          className={`mt-1.5 max-w-[56ch] text-sm leading-[1.68] ${
            isFamiliar ? 'text-[var(--color-text-muted)]' : 'text-[var(--color-text-secondary)]'
          }`}
        >
          {skill.description}
        </p>
      </div>

      <div className="pt-1 sm:col-span-4 sm:flex sm:justify-end sm:pt-0">
        <ProficiencyScale level={skill.level} />
      </div>
    </li>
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
  const supportingGroups = visibleGroups.filter((g) => g.id !== 'tech');

  return (
    <section
      id="skills-competencies"
      aria-label="Core Competencies"
      className="scroll-mt-24 pt-12 pb-16 sm:pt-16 sm:pb-22"
    >
      {/* Section Header + Scale Legend */}
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <span className="font-mono text-xs font-semibold tracking-[0.06em] text-[var(--color-navy)]/75 uppercase">
            01 · Capability Overview
          </span>
          <h2 className="mt-2 font-[var(--font-display)] text-2xl font-bold tracking-[-0.025em] text-[var(--color-navy)] sm:text-[2rem]">
            Core Competencies
          </h2>
        </div>

        {/* Quiet 3-tier proficiency legend */}
        <div
          aria-label="Proficiency scale legend"
          className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[var(--color-border)] pt-3 text-xs text-[var(--color-text-muted)] lg:border-t-0 lg:pt-0"
        >
          <span className="font-mono text-[11px] uppercase tracking-[0.05em] text-[var(--color-text-muted)]">
            Scale:
          </span>
          {LEVEL_LEGEND.map((item) => (
            <span key={item.level} className="inline-flex items-center gap-2">
              <span className="inline-flex items-center gap-0.5" aria-hidden="true">
                {([1, 2, 3] as const).map((step) => (
                  <span
                    key={step}
                    className={`h-[3px] w-2.5 rounded-full ${
                      step <= item.rank
                        ? item.rank === 3
                          ? 'bg-[var(--color-navy)]'
                          : item.rank === 2
                            ? 'bg-[var(--color-navy)]/75'
                            : 'bg-[var(--color-navy)]/45'
                        : 'bg-[var(--color-border-strong)]/60'
                    }`}
                  />
                ))}
              </span>
              <span
                className={
                  item.rank === 3
                    ? 'font-semibold text-[var(--color-navy)]'
                    : item.rank === 2
                      ? 'font-medium text-[var(--color-text-secondary)]'
                      : 'text-[var(--color-text-muted)]'
                }
              >
                {item.level}
              </span>
            </span>
          ))}
        </div>
      </div>

      {/* Editorial Underline Filter Navigation */}
      <div
        role="group"
        aria-label="Filter capability domains"
        className="mt-7 flex flex-wrap gap-x-6 gap-y-2 border-b border-[var(--color-border)]"
      >
        {FILTER_OPTIONS.map((option) => {
          const isSelected = filter === option.id;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => setFilter(option.id)}
              aria-pressed={isSelected}
              className={`relative -mb-[1px] cursor-pointer border-b-2 pb-3 text-sm whitespace-nowrap transition-colors duration-200 ${
                isSelected
                  ? 'border-[var(--color-amber)] font-semibold text-[var(--color-navy)]'
                  : 'border-transparent font-medium text-[var(--color-text-muted)] hover:border-[var(--color-border-strong)] hover:text-[var(--color-navy)]'
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      {/* Core Specialty Feature Band — Single Dominant Anchor */}
      {showSpecialty && (
        <motion.article
          initial={{opacity: 0, y: 12}}
          whileInView={{opacity: 1, y: 0}}
          viewport={{once: true, amount: 0.08}}
          transition={{duration: 0.45, ease: EASE_OUT_CUBIC}}
          className="mt-10 rounded-2xl bg-[var(--color-navy)] px-6 py-8 text-[var(--color-linen)] shadow-[0_14px_34px_rgba(20,33,61,0.14)] sm:px-10 sm:py-10 lg:px-12 lg:py-12"
        >
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center lg:gap-10">
            <div className="lg:col-span-8">
              <div className="flex items-center gap-3">
                <SpecialtyIcon
                  className="h-5 w-5 text-[var(--color-amber)]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span className="font-mono text-xs font-semibold tracking-[0.08em] text-[var(--color-amber)] uppercase">
                  {CORE_SPECIALTY.label}
                </span>
              </div>

              <h3 className="mt-4 font-[var(--font-display)] text-3xl font-bold tracking-[-0.025em] text-[var(--color-linen)] sm:text-[2.25rem]">
                {CORE_SPECIALTY.title}
              </h3>
              <p className="mt-3 max-w-[54ch] text-base leading-[1.72] text-[#F1ECE3]/85">
                {CORE_SPECIALTY.description}
              </p>
            </div>

            <div className="flex flex-col items-start gap-2.5 border-t border-[#F1ECE3]/15 pt-5 lg:col-span-4 lg:items-end lg:border-t-0 lg:border-l lg:pt-0 lg:pl-10">
              <span className="font-mono text-[11px] tracking-[0.06em] text-[#F1ECE3]/65 uppercase">
                Capability Level
              </span>
              <ProficiencyScale level={CORE_SPECIALTY.level} inverted />
            </div>
          </div>
        </motion.article>
      )}

      {/* Primary Technical Group — Open Editorial Ledger */}
      {techGroup && (
        <motion.div
          initial={{opacity: 0, y: 12}}
          whileInView={{opacity: 1, y: 0}}
          viewport={{once: true, amount: 0.08}}
          transition={{duration: 0.45, ease: EASE_OUT_CUBIC}}
          className={`grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12 ${
            showSpecialty
              ? 'mt-12 border-t border-[var(--color-border)] pt-10'
              : 'mt-10'
          }`}
        >
          <div className="lg:col-span-4">
            <div className="flex items-center gap-2.5 text-[var(--color-navy)]">
              <span className="font-mono text-xs font-semibold tabular-nums text-[var(--color-navy)]/75">
                {techGroup.index}
              </span>
              <span aria-hidden="true" className="h-[1px] w-4 bg-[var(--color-amber)]" />
              <techGroup.icon className="h-4 w-4 text-[var(--color-navy)]" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <h3 className="mt-3 font-[var(--font-display)] text-xl font-bold tracking-[-0.02em] text-[var(--color-navy)] sm:text-2xl">
              {techGroup.title}
            </h3>
            <p className="mt-2 font-mono text-xs text-[var(--color-text-muted)] tabular-nums">
              {String(techGroup.skills.length).padStart(2, '0')} capabilities
            </p>
          </div>

          <ul className="lg:col-span-8">
            {techGroup.skills.map((skill) => (
              <EditorialSkillRow key={skill.name} skill={skill} prominent />
            ))}
          </ul>
        </motion.div>
      )}

      {/* Supporting Competency Groups — Lighter Open Split */}
      {supportingGroups.length > 0 && (
        <div
          className={`${
            showSpecialty || techGroup
              ? 'mt-12 border-t border-[var(--color-border)] pt-10'
              : 'mt-10'
          } ${
            supportingGroups.length > 1
              ? 'grid grid-cols-1 gap-12 lg:grid-cols-2 lg:gap-16'
              : 'max-w-3xl'
          }`}
        >
          {supportingGroups.map((group) => {
            const GroupIcon = group.icon;
            return (
              <motion.div
                key={group.title}
                initial={{opacity: 0, y: 12}}
                whileInView={{opacity: 1, y: 0}}
                viewport={{once: true, amount: 0.08}}
                transition={{duration: 0.45, ease: EASE_OUT_CUBIC}}
                className="min-w-0"
              >
                <div className="mb-6 flex items-baseline justify-between gap-4 border-b border-[var(--color-navy)]/20 pb-3.5">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-xs font-semibold tabular-nums text-[var(--color-navy)]/75">
                      {group.index}
                    </span>
                    <span aria-hidden="true" className="h-[1px] w-3.5 bg-[var(--color-amber)]" />
                    <h3 className="font-[var(--font-display)] text-lg font-bold tracking-[-0.015em] text-[var(--color-navy)]">
                      {group.title}
                    </h3>
                  </div>
                  <GroupIcon
                    className="h-4 w-4 shrink-0 text-[var(--color-navy)]/75"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </div>

                <ul>
                  {group.skills.map((skill) => (
                    <EditorialSkillRow key={skill.name} skill={skill} />
                  ))}
                </ul>
              </motion.div>
            );
          })}
        </div>
      )}
    </section>
  );
}

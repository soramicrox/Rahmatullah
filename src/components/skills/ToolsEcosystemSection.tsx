import {motion} from 'motion/react';
import {TOOL_CLUSTERS} from './skillsData';

const EASE_OUT_CUBIC = [0.16, 1, 0.3, 1] as const;

export function ToolsEcosystemSection() {
  return (
    <section
      id="skills-tools"
      aria-label="Tools and Technologies"
      className="scroll-mt-24 border-t border-[var(--color-border)] py-14 sm:py-18"
    >
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-4">
          <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-[var(--color-navy)]">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[var(--color-amber)]" />
            Working Stack
          </span>
          <h2 className="mt-1.5 font-[var(--font-display)] text-2xl font-bold tracking-[-0.02em] text-[var(--color-navy)]">
            Tools &amp; Technologies
          </h2>
          <p className="mt-2.5 text-sm leading-[1.65] text-[var(--color-text-muted)]">
            Everyday tools used across web builds, visual editing, and administrative work.
          </p>
        </div>

        <motion.div
          initial={{opacity: 0, y: 12}}
          whileInView={{opacity: 1, y: 0}}
          viewport={{once: true, amount: 0.2}}
          transition={{duration: 0.45, ease: EASE_OUT_CUBIC}}
          className="space-y-4 lg:col-span-8"
        >
          {TOOL_CLUSTERS.map((cluster) => (
            <div
              key={cluster.id}
              className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[0_2px_12px_rgba(20,33,61,0.03)] sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] pb-3">
                <h3 className="font-[var(--font-display)] text-sm font-semibold text-[var(--color-navy)]">
                  {cluster.title}
                </h3>
                <span className="font-mono text-[11px] text-[var(--color-text-muted)] tabular-nums">
                  {String(cluster.tools.length).padStart(2, '0')} tools
                </span>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {cluster.tools.map((tool) => {
                  const ToolIcon = tool.icon;
                  return (
                    <div
                      key={tool.name}
                      className="group flex items-center gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-linen)]/75 px-3.5 py-2.5 transition-colors duration-200 hover:border-[var(--color-navy)]/35 hover:bg-[var(--color-surface)]"
                    >
                      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-[var(--color-surface)] text-[var(--color-navy)] shadow-[0_1px_3px_rgba(20,33,61,0.06)] transition-colors duration-200 group-hover:bg-[var(--color-amber)] group-hover:text-[var(--color-navy)]">
                        <ToolIcon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                      </span>
                      <span className="text-sm font-medium text-[var(--color-navy)]">
                        {tool.name}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

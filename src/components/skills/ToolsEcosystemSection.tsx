import {motion} from 'motion/react';
import {TOOL_CLUSTERS} from './skillsData';

const EASE_OUT_CUBIC = [0.16, 1, 0.3, 1] as const;

export function ToolsEcosystemSection() {
  return (
    <section
      id="skills-tools"
      aria-label="Tools and Technologies"
      className="scroll-mt-24 border-t border-[var(--color-border)] py-16 sm:py-22"
    >
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-4">
          <span className="font-mono text-xs font-semibold tracking-[0.06em] text-[var(--color-navy)]/75 uppercase">
            02 · Working Stack
          </span>
          <h2 className="mt-2 font-[var(--font-display)] text-2xl font-bold tracking-[-0.025em] text-[var(--color-navy)] sm:text-[2rem]">
            Tools &amp; Technologies
          </h2>
          <p className="mt-3 max-w-[34ch] text-sm leading-[1.7] text-[var(--color-text-secondary)]">
            Everyday tools used across web builds, visual editing, and administrative work.
          </p>
        </div>

        <motion.div
          initial={{opacity: 0, y: 12}}
          whileInView={{opacity: 1, y: 0}}
          viewport={{once: true, amount: 0.15}}
          transition={{duration: 0.45, ease: EASE_OUT_CUBIC}}
          className="divide-y divide-[var(--color-border)] border-y border-[var(--color-border)] lg:col-span-8"
        >
          {TOOL_CLUSTERS.map((cluster) => (
            <div
              key={cluster.id}
              className="grid grid-cols-1 gap-4 py-6 sm:grid-cols-12 sm:items-start sm:gap-6 sm:py-7"
            >
              <div className="sm:col-span-4">
                <h3 className="font-[var(--font-display)] text-sm font-semibold text-[var(--color-navy)]">
                  {cluster.title}
                </h3>
                <span className="mt-1 block font-mono text-[11px] text-[var(--color-text-muted)] tabular-nums">
                  {String(cluster.tools.length).padStart(2, '0')} tools
                </span>
              </div>

              <ul className="grid grid-cols-1 gap-x-6 gap-y-3 sm:col-span-8 sm:grid-cols-2">
                {cluster.tools.map((tool) => {
                  const ToolIcon = tool.icon;
                  return (
                    <li
                      key={tool.name}
                      className="flex items-center gap-3 text-[15px] font-medium text-[var(--color-navy)]"
                    >
                      <ToolIcon
                        className="h-4 w-4 shrink-0 text-[var(--color-navy)]/70"
                        strokeWidth={1.7}
                        aria-hidden="true"
                      />
                      <span>{tool.name}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

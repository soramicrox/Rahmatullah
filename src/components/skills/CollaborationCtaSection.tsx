import {useState} from 'react';
import {motion, useReducedMotion} from 'motion/react';
import {ArrowRight, Check, Copy, Mail} from 'lucide-react';
import type {NavSection} from '../../types/navigation';
import {copyEmailText} from './skillsData';

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

interface CollaborationCtaSectionProps {
  onSelectSection: (section: NavSection) => void;
}

export function CollaborationCtaSection({
  onSelectSection,
}: CollaborationCtaSectionProps) {
  const [showContactCard, setShowContactCard] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  const contactEmail = 'rahmatullah.surel@gmail.com';
  const gmailComposeUrl =
    'https://mail.google.com/mail/?view=cm&fs=1&to=rahmatullah.surel@gmail.com&su=Kerja%20Sama%20-%20Portfolio';

  const handleCopyEmail = async () => {
    const ok = await copyEmailText(contactEmail);
    if (ok) {
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 1800);
    }
  };

  return (
    <section
      aria-label="Next steps"
      className="border-t border-[var(--color-border)] py-12 sm:py-16"
    >
      <motion.div
        initial={prefersReducedMotion ? false : {opacity: 0, y: 10}}
        whileInView={{opacity: 1, y: 0}}
        viewport={{once: true, amount: 0.05}}
        transition={{duration: prefersReducedMotion ? 0 : 0.28, ease: EASE_OUT}}
        className="flex flex-col items-start justify-between gap-8 sm:flex-row sm:items-end"
      >
        <div className="max-w-xl">
          <span className="font-mono text-xs font-semibold tracking-[0.06em] text-[var(--color-navy)]/75 uppercase">
            Collaboration
          </span>
          <h2 className="mt-2 font-[var(--font-display)] text-2xl font-bold tracking-[-0.02em] text-[var(--color-navy)] sm:text-[1.75rem]">
            Interested in working together?
          </h2>
          <p className="mt-2.5 text-sm leading-[1.7] text-[var(--color-text-secondary)] sm:text-base">
            Explore selected builds or reach out directly for collaborations and IT
            support.
          </p>
        </div>

        <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
          <button
            type="button"
            onClick={() => onSelectSection('Projects')}
            className="group inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-[11px] bg-[var(--color-amber)] px-5 py-2.5 text-sm font-semibold whitespace-nowrap text-[var(--color-navy)] shadow-[0_6px_18px_rgba(20,33,61,0.12)] transition-[background-color,transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:bg-[var(--color-amber-hover)] sm:flex-initial"
          >
            <span>View My Projects</span>
            <ArrowRight
              className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
              strokeWidth={1.75}
            />
          </button>
          <button
            type="button"
            onClick={() => setShowContactCard((prev) => !prev)}
            aria-expanded={showContactCard}
            className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-[11px] bg-[var(--color-navy)] px-5 py-2.5 text-sm font-medium whitespace-nowrap text-[var(--color-linen)] transition-colors duration-200 ease-out hover:bg-[var(--color-navy-hover)] sm:flex-initial"
          >
            <Mail className="h-4 w-4" strokeWidth={1.75} />
            <span>Contact Me</span>
          </button>
        </div>
      </motion.div>

      {showContactCard && (
        <div className="mt-8 flex flex-col gap-4 border-t border-[var(--color-border)] pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="font-mono text-[11px] tracking-[0.05em] text-[var(--color-text-muted)] uppercase">
              Direct Email
            </p>
            <a
              href={`mailto:${contactEmail}?subject=Kerja%20Sama%20-%20Portfolio`}
              className="mt-1 inline-block break-all text-base font-semibold text-[var(--color-navy)] underline decoration-[var(--color-amber)] decoration-2 underline-offset-4 transition-colors hover:text-[var(--color-navy-hover)]"
            >
              {contactEmail}
            </a>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href={gmailComposeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-[11px] bg-[var(--color-amber)] px-4 py-2 text-xs font-semibold whitespace-nowrap text-[var(--color-navy)] transition-colors duration-200 hover:bg-[var(--color-amber-hover)]"
            >
              <Mail className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Send Email</span>
            </a>
            <button
              type="button"
              onClick={handleCopyEmail}
              aria-live="polite"
              className="inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-[11px] border border-[var(--color-border-strong)] bg-[var(--color-linen)] px-3.5 py-2 text-xs font-medium whitespace-nowrap text-[var(--color-navy)] transition-colors duration-200 hover:border-[var(--color-navy)] hover:bg-[var(--color-navy)] hover:text-[var(--color-linen)]"
            >
              {copiedEmail ? (
                <>
                  <Check className="h-3.5 w-3.5" strokeWidth={2} />
                  <span>Email copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

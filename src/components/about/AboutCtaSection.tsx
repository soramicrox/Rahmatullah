import {useState} from 'react';
import {motion, useReducedMotion} from 'motion/react';
import {ArrowRight, Check, Copy, Mail} from 'lucide-react';
import type {NavSection} from '../../types/navigation';
import {copyEmailText} from './aboutData';

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

interface AboutCtaSectionProps {
  onSelectSection: (section: NavSection) => void;
}

export function AboutCtaSection({onSelectSection}: AboutCtaSectionProps) {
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
      aria-label="Contact call to action"
      className="border-t border-[var(--color-border)] py-10 sm:py-12 lg:py-14"
    >
      <motion.div
        initial={prefersReducedMotion ? false : {opacity: 0, y: 10}}
        whileInView={{opacity: 1, y: 0}}
        viewport={{once: true, amount: 0.05}}
        transition={{duration: prefersReducedMotion ? 0 : 0.28, ease: EASE_OUT}}
        className="flex flex-col items-start justify-between gap-7 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[0_6px_24px_rgba(20,33,61,0.035)] sm:p-8 lg:flex-row lg:items-center lg:gap-10 lg:p-9"
      >
        <div className="max-w-xl">
          <p className="about-chapter-kicker">
            <span className="about-chapter-kicker-rule" aria-hidden="true" />
            <span>Get in Touch</span>
          </p>
          <h2 className="mt-2.5 font-[var(--font-display)] text-[1.5rem] font-bold tracking-[-0.022em] text-[var(--color-navy)] text-balance sm:text-[1.75rem]">
            Let&apos;s connect and collaborate
          </h2>
          <p className="mt-2 text-[15.5px] leading-[1.68] text-[var(--color-text-secondary)]">
            See what I&apos;ve been building or reach out directly via email.
          </p>
        </div>

        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={() => onSelectSection('Projects')}
            className="group inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-[11px] bg-[var(--color-amber)] px-6 py-2.5 text-sm font-semibold whitespace-nowrap text-[var(--color-navy)] shadow-[0_6px_18px_rgba(20,33,61,0.12)] transition-[background-color,transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:bg-[var(--color-amber-hover)]"
          >
            <span>View My Projects</span>
            <ArrowRight
              className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </button>
          <button
            type="button"
            onClick={() => setShowContactCard((prev) => !prev)}
            aria-expanded={showContactCard}
            className="inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-[11px] bg-[var(--color-navy)] px-6 py-2.5 text-sm font-medium whitespace-nowrap text-[var(--color-linen)] transition-colors duration-200 ease-out hover:bg-[var(--color-navy-hover)]"
          >
            <Mail className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Contact Me</span>
          </button>
        </div>
      </motion.div>

      {showContactCard && (
        <div className="mt-4 flex flex-col gap-4 rounded-2xl border border-[var(--color-border-strong)] bg-[var(--color-surface)] p-6 shadow-[0_4px_18px_rgba(20,33,61,0.045)] sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[var(--color-text-muted)]">Direct Email</p>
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
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-[11px] bg-[var(--color-amber)] px-4 py-2 text-xs font-semibold whitespace-nowrap text-[var(--color-navy)] transition-colors duration-200 hover:bg-[var(--color-amber-hover)]"
            >
              <Mail className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
              <span>Send Email</span>
            </a>
            <button
              type="button"
              onClick={handleCopyEmail}
              aria-live="polite"
              className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-[11px] border border-[var(--color-border-strong)] bg-[var(--color-linen)] px-4 py-2 text-xs font-medium whitespace-nowrap text-[var(--color-navy)] transition-colors duration-200 hover:border-[var(--color-navy)] hover:bg-[var(--color-navy)] hover:text-[var(--color-linen)]"
            >
              {copiedEmail ? (
                <>
                  <Check className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                  <span>Email copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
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

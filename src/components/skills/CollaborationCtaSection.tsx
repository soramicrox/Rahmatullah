import {useState} from 'react';
import {ArrowRight, Check, Copy, Mail} from 'lucide-react';
import type {NavSection} from '../../types/navigation';
import {copyEmailText} from './skillsData';

interface CollaborationCtaSectionProps {
  onSelectSection: (section: NavSection) => void;
}

export function CollaborationCtaSection({
  onSelectSection,
}: CollaborationCtaSectionProps) {
  const [showContactCard, setShowContactCard] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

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
      className="border-t border-[var(--color-border)] py-14 sm:py-20"
    >
      <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[0_6px_24px_rgba(20,33,61,0.04)] sm:flex-row sm:items-center sm:p-8 lg:p-10">
        <div className="max-w-xl">
          <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-[var(--color-navy)]">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[var(--color-amber)]" />
            Collaboration
          </span>
          <h2 className="mt-1.5 font-[var(--font-display)] text-xl font-bold tracking-[-0.015em] text-[var(--color-navy)] sm:text-2xl">
            Interested in working together?
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--color-text-muted)] sm:text-base">
            Explore selected builds or reach out directly for collaborations and IT
            support.
          </p>
        </div>

        <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
          <button
            type="button"
            onClick={() => onSelectSection('Projects')}
            className="group inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-[11px] bg-[var(--color-amber)] px-5 py-2.5 text-sm font-semibold whitespace-nowrap text-[var(--color-navy)] shadow-[0_6px_18px_rgba(20,33,61,0.14)] transition-[background-color,transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:bg-[var(--color-amber-hover)] sm:flex-initial"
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
      </div>

      {showContactCard && (
        <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-[var(--color-border-strong)] bg-[var(--color-surface)] p-5 shadow-[0_4px_18px_rgba(20,33,61,0.05)] sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[var(--color-text-muted)]">Direct Email</p>
            <a
              href={`mailto:${contactEmail}?subject=Kerja%20Sama%20-%20Portfolio`}
              className="mt-0.5 inline-block break-all text-base font-semibold text-[var(--color-navy)] underline decoration-[var(--color-amber)] decoration-2 underline-offset-4 transition-colors hover:text-[var(--color-navy-hover)]"
            >
              {contactEmail}
            </a>
          </div>
          <div className="flex flex-wrap items-center gap-2">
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

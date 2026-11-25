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
      className="border-t border-[#dfe4ec] py-14 sm:py-20"
    >
      <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-[#dfe4ec] bg-white p-6 shadow-[0_6px_24px_rgba(15,36,71,0.03)] sm:flex-row sm:items-center sm:p-8 lg:p-10">
        <div className="max-w-xl">
          <span className="font-mono text-xs font-semibold text-[#28018a]">
            Collaboration
          </span>
          <h2 className="mt-1.5 font-[var(--font-display)] text-xl font-bold tracking-[-0.015em] text-[#0f2447] sm:text-2xl">
            Interested in working together?
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#4b5565] sm:text-base">
            Explore selected builds or reach out directly for collaborations and IT
            support.
          </p>
        </div>

        <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
          <button
            type="button"
            onClick={() => onSelectSection('Projects')}
            className="group inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-[11px] bg-[#28018a] px-5 py-2.5 text-sm font-medium whitespace-nowrap text-white shadow-[0_6px_18px_rgba(40,1,138,0.18)] transition-[background-color,transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:bg-[#1e016b] sm:flex-initial"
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
            className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-[11px] border border-[#dfe4ec] bg-[#f7f8fa] px-5 py-2.5 text-sm font-medium whitespace-nowrap text-[#0f2447] transition-colors duration-200 ease-out hover:border-[#28018a] hover:bg-[#28018a] hover:text-white sm:flex-initial"
          >
            <Mail className="h-4 w-4" strokeWidth={1.75} />
            <span>Contact Me</span>
          </button>
        </div>
      </div>

      {showContactCard && (
        <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-[#28018a]/25 bg-white p-5 shadow-[0_4px_18px_rgba(40,1,138,0.05)] sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#4b5565]">Direct Email</p>
            <a
              href={`mailto:${contactEmail}?subject=Kerja%20Sama%20-%20Portfolio`}
              className="mt-0.5 inline-block break-all text-base font-semibold text-[#0f2447] underline decoration-[#28018a]/35 underline-offset-4 transition-colors hover:text-[#28018a]"
            >
              {contactEmail}
            </a>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={gmailComposeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-[11px] bg-[#28018a] px-4 py-2 text-xs font-medium whitespace-nowrap text-white transition-colors duration-200 hover:bg-[#1e016b]"
            >
              <Mail className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Send Email</span>
            </a>
            <button
              type="button"
              onClick={handleCopyEmail}
              aria-live="polite"
              className="inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-[11px] border border-[#dfe4ec] bg-[#f7f8fa] px-3.5 py-2 text-xs font-medium whitespace-nowrap text-[#0f2447] transition-colors duration-200 hover:border-[#28018a] hover:bg-[#28018a] hover:text-white"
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

import {useEffect, useState} from 'react';
import {Clock} from 'lucide-react';

interface TimeClockLabProps {
  is24Hour: boolean;
  onChangeIs24Hour: (next: boolean) => void;
  layout?: 'focused' | 'grid';
}

export function TimeClockLab({
  is24Hour,
  onChangeIs24Hour,
  layout = 'focused',
}: TimeClockLabProps) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const rawHours = now.getHours();
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');
  const period = rawHours >= 12 ? 'PM' : 'AM';
  const displayHours = is24Hour
    ? String(rawHours).padStart(2, '0')
    : String(rawHours % 12 || 12).padStart(2, '0');

  const currentSecond = now.getSeconds();
  const secondProgress = ((currentSecond + 1) / 60) * 100;
  const formattedDate = now.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  const isFocused = layout === 'focused';

  return (
    <article
      className={`flex min-w-0 flex-col justify-between rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[0_2px_16px_rgba(20,33,61,0.04)] transition-colors duration-200 hover:border-[var(--color-navy)]/35 ${
        isFocused ? 'p-5 sm:p-8' : 'p-6'
      }`}
    >
      <div className={isFocused ? 'grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8' : 'space-y-4'}>
        {/* Clock stage */}
        <div className={isFocused ? 'lg:col-span-7' : ''}>
          {!isFocused && (
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <span className="font-mono text-[11px] font-semibold text-[var(--color-navy)]/75 tabular-nums">
                  03 · Chronometry
                </span>
                <h3 className="mt-0.5 font-[var(--font-display)] text-lg font-semibold text-[var(--color-navy)]">
                  Time &amp; Clock Experiment
                </h3>
              </div>
              <Clock className="h-4 w-4 shrink-0 text-[var(--color-navy)]" strokeWidth={1.75} />
            </div>
          )}

          <div
            className={`playground-stage-grid flex flex-col justify-between rounded-xl border border-[var(--color-border)] bg-[var(--color-linen)] text-center ${
              isFocused ? 'min-h-[220px] p-6 sm:min-h-[260px] sm:p-7' : 'px-4 py-6'
            }`}
          >
            <div className="flex items-center justify-between text-[11px] font-medium text-[var(--color-text-muted)]">
              <span>{formattedDate}</span>
              <span className="font-mono tabular-nums">
                {is24Hour ? '24-Hour Format' : '12-Hour Format'}
              </span>
            </div>

            <div className="my-auto py-4">
              <div className="inline-flex items-baseline justify-center gap-2">
                <span
                  className={`font-mono font-bold tracking-tight text-[var(--color-navy)] tabular-nums ${
                    isFocused ? 'text-4xl sm:text-5xl' : 'text-3xl sm:text-4xl'
                  }`}
                >
                  {displayHours}:{minutes}
                  <span className="text-[var(--color-navy)]/70">:{seconds}</span>
                </span>
                {!is24Hour && (
                  <span className="rounded-md bg-[var(--color-navy)] px-1.5 py-0.5 font-mono text-xs font-semibold tracking-wide text-[var(--color-amber)] sm:text-sm">
                    {period}
                  </span>
                )}
              </div>

              <div className="mx-auto mt-5 max-w-[260px]">
                <div
                  aria-hidden="true"
                  className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-navy)]/15"
                >
                  <div
                    className="h-full rounded-full bg-[var(--color-amber)] transition-all duration-300 ease-out"
                    style={{width: `${secondProgress}%`}}
                  />
                </div>
                <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-[var(--color-text-muted)] tabular-nums">
                  <span>00s</span>
                  <span>{String(currentSecond).padStart(2, '0')}s / 60s</span>
                  <span>59s</span>
                </div>
              </div>
            </div>

            <div className="border-t border-[var(--color-border)] pt-2.5 text-[11px] text-[var(--color-text-muted)]">
              Synchronized to local system clock
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className={isFocused ? 'flex flex-col justify-between lg:col-span-5' : ''}>
          <div>
            {isFocused && (
              <div className="mb-5 border-b border-[var(--color-border)] pb-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-[var(--color-navy)]/75 tabular-nums">
                    Experiment 03 · Chronometry
                  </span>
                  <Clock className="h-4 w-4 text-[var(--color-navy)]" strokeWidth={1.75} />
                </div>
                <h3 className="mt-1.5 font-[var(--font-display)] text-xl font-bold text-[var(--color-navy)]">
                  Time &amp; Clock Experiment
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-[var(--color-text-muted)]">
                  Live digital timepiece with ticking seconds and format switching.
                </p>
              </div>
            )}

            {!isFocused && (
              <p className="mb-3 text-sm leading-relaxed text-[var(--color-text-muted)]">
                Live digital timepiece with ticking seconds and format switching.
              </p>
            )}

            {isFocused && (
              <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-linen)] p-4">
                <div className="flex items-center justify-between text-xs text-[var(--color-text-muted)]">
                  <span>Cycle Progress</span>
                  <span className="font-mono font-semibold text-[var(--color-navy)] tabular-nums">
                    {Math.round(secondProgress)}%
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[var(--color-text-muted)]">
                  Switch between standard 12-hour meridiem notation and 24-hour timekeeping.
                </p>
              </div>
            )}
          </div>

          <div className="mt-5 flex items-center justify-between gap-3 border-t border-[var(--color-border)] pt-4">
            <span className="text-xs font-medium text-[var(--color-text-muted)]">Clock format</span>
            <div className="inline-flex rounded-[11px] border border-[var(--color-border)] bg-[var(--color-linen)] p-1">
              <button
                type="button"
                onClick={() => onChangeIs24Hour(false)}
                aria-pressed={!is24Hour}
                className={`min-h-[36px] cursor-pointer rounded-[9px] px-3.5 py-1 text-xs font-medium whitespace-nowrap transition-colors duration-200 ${
                  !is24Hour
                    ? 'bg-[var(--color-amber)] font-semibold text-[var(--color-navy)]'
                    : 'text-[var(--color-navy)] hover:bg-[var(--color-navy)] hover:text-[var(--color-linen)]'
                }`}
              >
                12H
              </button>
              <button
                type="button"
                onClick={() => onChangeIs24Hour(true)}
                aria-pressed={is24Hour}
                className={`min-h-[36px] cursor-pointer rounded-[9px] px-3.5 py-1 text-xs font-medium whitespace-nowrap transition-colors duration-200 ${
                  is24Hour
                    ? 'bg-[var(--color-amber)] font-semibold text-[var(--color-navy)]'
                    : 'text-[var(--color-navy)] hover:bg-[var(--color-navy)] hover:text-[var(--color-linen)]'
                }`}
              >
                24H
              </button>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

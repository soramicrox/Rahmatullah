import {useEffect, useRef, useState} from 'react';
import {FlaskConical, Home, Rocket, User, Wrench, type LucideIcon} from 'lucide-react';
import {NAV_ITEMS, type NavSection} from '../types/navigation';

interface TopNavProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
}

const NAV_ICONS: Record<NavSection, LucideIcon> = {
  Home,
  Playground: FlaskConical,
  Projects: Rocket,
  Skills: Wrench,
  About: User,
};

export function TopNav({activeSection, onSelectSection}: TopNavProps) {
  const [pressedSection, setPressedSection] = useState<NavSection | null>(null);
  const activeIndex = Math.max(0, NAV_ITEMS.indexOf(activeSection));
  const prevIndexRef = useRef<number>(activeIndex);
  const pillRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const prevIndex = prevIndexRef.current;
    prevIndexRef.current = activeIndex;
    if (prevIndex === activeIndex) return;

    const pillEl = pillRef.current;
    if (!pillEl || typeof window === 'undefined') return;

    const isMobileViewport = window.matchMedia('(max-width: 639px)').matches;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!isMobileViewport || prefersReducedMotion) return;

    const delta = activeIndex - prevIndex;
    const movingRight = delta > 0;
    const stretchScale = Math.min(1.16, 1.08 + (Math.abs(delta) - 1) * 0.025);

    pillEl.getAnimations().forEach((anim) => anim.cancel());
    pillEl.style.transformOrigin = movingRight ? 'right center' : 'left center';
    pillEl.animate(
      [
        {transform: 'scaleX(1)', easing: 'cubic-bezier(0.22, 1, 0.36, 1)'},
        {transform: `scaleX(${stretchScale})`, offset: 0.35, easing: 'cubic-bezier(0.22, 1, 0.36, 1)'},
        {transform: 'scaleX(0.985)', offset: 0.78, easing: 'cubic-bezier(0.22, 1, 0.36, 1)'},
        {transform: 'scaleX(1)'},
      ],
      {
        duration: 440,
        easing: 'linear',
      },
    );
  }, [activeIndex]);

  return (
    <header className="relative z-40 w-full border-b border-[var(--color-border)] bg-[var(--color-linen)] sm:fixed sm:inset-x-0 sm:top-0 sm:bg-[#F1ECE3]/92 sm:backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-1.5 sm:px-12 lg:px-16">
        <nav aria-label="Main navigation" className="py-1.5 sm:py-3.5">
          <div className="relative sm:static">
            {/* Subtle mobile column hairlines positioned behind the sliding active pill */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 inset-y-2.5 z-0 grid grid-cols-5 sm:hidden"
            >
              {NAV_ITEMS.map((item, index) => (
                <div
                  key={item}
                  className={index > 0 ? 'border-l border-[var(--color-border)]' : undefined}
                />
              ))}
            </div>

            {/* Single fluid morphing active pill indicator for mobile */}
            <div
              aria-hidden="true"
              data-active-pressed={pressedSection === activeSection ? 'true' : undefined}
              className="mobile-nav-pill-track pointer-events-none absolute top-0.5 bottom-0.5 left-0 z-10 flex w-1/5 px-[3px] sm:hidden"
              style={{transform: `translate3d(${activeIndex * 100}%, 0, 0)`}}
            >
              <span
                ref={pillRef}
                className="mobile-nav-pill-surface h-full w-full rounded-[11px] border-b-2 border-[var(--color-amber)] bg-[var(--color-navy)] shadow-[0_2px_10px_rgba(20,33,61,0.22)]"
              />
            </div>

            <ul className="relative z-20 grid w-full grid-cols-5 sm:static sm:flex sm:flex-nowrap sm:items-center sm:justify-start sm:gap-2">
              {NAV_ITEMS.map((item) => {
                const isActive = activeSection === item;
                const isPressed = pressedSection === item;
                const Icon = NAV_ICONS[item];

                return (
                  <li key={item} className="min-w-0 sm:shrink-0">
                    <a
                      href={`#${item.toLowerCase()}`}
                      onClick={(e) => {
                        e.preventDefault();
                        setPressedSection(null);
                        onSelectSection(item);
                      }}
                      onPointerDown={() => setPressedSection(item)}
                      onPointerUp={() => setPressedSection(null)}
                      onPointerLeave={() => setPressedSection(null)}
                      onPointerCancel={() => setPressedSection(null)}
                      data-pressed={isPressed ? 'true' : undefined}
                      aria-current={isActive ? 'page' : undefined}
                      className={`mobile-nav-link group relative flex min-h-[48px] w-full touch-manipulation flex-col items-center justify-center gap-1 rounded-[11px] px-0.5 py-1.5 text-[10.5px] leading-tight tracking-[-0.015em] whitespace-nowrap min-[390px]:text-[11px] sm:inline-flex sm:min-h-0 sm:w-auto sm:flex-row sm:justify-start sm:gap-2 sm:px-4 sm:py-2 sm:text-[15px] sm:leading-normal sm:font-medium sm:tracking-[-0.01em] sm:transition-all sm:duration-[250ms] sm:ease-out ${
                        isActive
                          ? 'font-semibold text-[var(--color-linen)] sm:border-b-2 sm:border-[var(--color-amber)] sm:bg-[var(--color-navy)] sm:font-medium sm:text-[var(--color-linen)] sm:shadow-[0_4px_12px_rgba(20,33,61,0.16)]'
                          : 'font-medium text-[var(--color-navy)] hover:text-[var(--color-navy)] sm:hover:bg-[var(--color-hover)] sm:hover:text-[var(--color-navy)]'
                      }`}
                    >
                      <Icon
                        aria-hidden="true"
                        strokeWidth={1.75}
                        className={`mobile-nav-icon h-[17px] w-[17px] shrink-0 sm:h-[17px] sm:w-[17px] sm:transition-colors sm:duration-[250ms] sm:ease-out ${
                          isActive
                            ? 'mobile-nav-icon-active text-[var(--color-linen)] sm:text-[var(--color-linen)]'
                            : 'text-[var(--color-navy)] sm:text-[var(--color-navy)]'
                        }`}
                      />
                      <span
                        className={`mobile-nav-label whitespace-nowrap sm:truncate ${
                          isActive
                            ? 'mobile-nav-label-active text-[var(--color-linen)] sm:text-[var(--color-linen)]'
                            : 'text-[var(--color-navy)] sm:text-inherit'
                        }`}
                      >
                        {item}
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        </nav>
      </div>
    </header>
  );
}


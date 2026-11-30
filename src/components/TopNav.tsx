import {useState, type CSSProperties} from 'react';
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

const NAV_ICON_TILTS: Record<NavSection, string> = {
  Home: '0deg',
  Playground: '-6deg',
  Projects: '-6deg',
  Skills: '-6deg',
  About: '0deg',
};

export function TopNav({activeSection, onSelectSection}: TopNavProps) {
  const [pressedSection, setPressedSection] = useState<NavSection | null>(null);
  const activeIndex = Math.max(0, NAV_ITEMS.indexOf(activeSection));

  return (
    <header className="relative z-40 w-full border-b border-[#34435E] bg-[#0D1930] sm:fixed sm:inset-x-0 sm:top-0 sm:border-[#dfe4ec]/80 sm:bg-[#f7f8fa]/90 sm:backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-1.5 sm:px-12 lg:px-16">
        <nav aria-label="Main navigation" className="py-1 sm:py-3.5">
          <div className="relative sm:static">
            <ul className="grid w-full grid-cols-5 sm:flex sm:flex-nowrap sm:items-center sm:justify-start sm:gap-2">
              {NAV_ITEMS.map((item, index) => {
                const isActive = activeSection === item;
                const isPressed = pressedSection === item;
                const Icon = NAV_ICONS[item];

                return (
                  <li key={item} className="relative min-w-0 sm:static sm:shrink-0">
                    {index > 0 && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute top-2.5 bottom-3 left-0 w-px bg-[#34435E]/55 sm:hidden"
                      />
                    )}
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
                      className={`mobile-nav-link group relative flex min-h-[48px] w-full touch-manipulation flex-col items-center justify-center gap-1 rounded-[10px] px-0.5 pt-1.5 pb-2 text-[10.5px] leading-tight font-medium tracking-[-0.015em] whitespace-nowrap focus-visible:outline-[#91B8F2] min-[390px]:text-[11px] sm:inline-flex sm:min-h-0 sm:w-auto sm:flex-row sm:justify-start sm:gap-2 sm:rounded-[11px] sm:px-4 sm:py-2 sm:text-[15px] sm:leading-normal sm:tracking-[-0.01em] sm:transition-all sm:duration-[250ms] sm:ease-out sm:focus-visible:outline-[#28018a] ${
                        isActive
                          ? 'text-[#F2F5FC] sm:bg-[#28018a] sm:text-[#FFFFFF]'
                          : 'text-[#AAB9D0] hover:text-[#F2F5FC] sm:text-[#2a3240] sm:hover:bg-[#28018a] sm:hover:text-[#FFFFFF]'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`mobile-nav-pill pointer-events-none absolute inset-x-[3px] top-0.5 bottom-1 rounded-[10px] bg-[#263D63] sm:hidden ${
                          isActive ? 'mobile-nav-pill-active' : ''
                        }`}
                      />
                      <Icon
                        aria-hidden="true"
                        strokeWidth={1.75}
                        style={{'--icon-tilt': NAV_ICON_TILTS[item]} as CSSProperties}
                        className={`mobile-nav-icon relative z-10 h-[17px] w-[17px] shrink-0 sm:h-[17px] sm:w-[17px] sm:transition-colors sm:duration-[250ms] sm:ease-out ${
                          isActive
                            ? 'mobile-nav-icon-active text-[#F2F5FC] sm:text-[#FFFFFF]'
                            : 'text-[#AAB9D0] group-hover:text-[#F2F5FC] sm:text-[#28018a] sm:group-hover:text-[#FFFFFF]'
                        }`}
                      />
                      <span
                        className={`mobile-nav-label relative z-10 whitespace-nowrap sm:truncate ${
                          isActive
                            ? 'text-[#F2F5FC] opacity-100 sm:text-[#FFFFFF]'
                            : 'text-[#AAB9D0] opacity-90 group-hover:text-[#F2F5FC] group-hover:opacity-100 sm:text-inherit sm:opacity-100'
                        }`}
                      >
                        {item}
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>

            <div
              aria-hidden="true"
              className="mobile-nav-indicator-track pointer-events-none absolute right-auto bottom-0 left-0 z-20 flex w-1/5 justify-center sm:hidden"
              style={{transform: `translate3d(${activeIndex * 100}%, 0, 0)`}}
            >
              <span className="mobile-nav-indicator-bar h-[2.5px] w-7 rounded-full bg-[#91B8F2]" />
            </div>
          </div>
        </nav>
      </div>
    </header>
  );
}


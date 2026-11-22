import {Fragment} from 'react';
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
  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-[#dfe4ec]/80 bg-[#f7f8fa]/90 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-2.5 sm:px-12 lg:px-16">
        <nav aria-label="Main navigation" className="py-2.5 sm:py-3.5">
          <ul className="flex flex-wrap items-center justify-center gap-1.5 sm:flex-nowrap sm:justify-start sm:gap-2">
            {NAV_ITEMS.map((item, index) => {
              const isActive = activeSection === item;
              const Icon = NAV_ICONS[item];

              return (
                <Fragment key={item}>
                  <li className="shrink-0">
                    <a
                      href={`#${item.toLowerCase()}`}
                      onClick={(e) => {
                        e.preventDefault();
                        onSelectSection(item);
                      }}
                      aria-current={isActive ? 'page' : undefined}
                      className={`group inline-flex shrink-0 items-center gap-1.5 rounded-[11px] px-2.5 py-1.5 text-[12.5px] font-medium tracking-[-0.01em] whitespace-nowrap transition-all duration-[250ms] ease-out sm:gap-2 sm:px-4 sm:py-2 sm:text-[15px] ${
                        isActive
                          ? 'bg-[#28018a] text-[#FFFFFF]'
                          : 'text-[#2a3240] hover:bg-[#28018a] hover:text-[#FFFFFF]'
                      }`}
                    >
                      <Icon
                        aria-hidden="true"
                        strokeWidth={1.75}
                        className={`h-3.5 w-3.5 shrink-0 transition-colors duration-[250ms] ease-out sm:h-[17px] sm:w-[17px] ${
                          isActive
                            ? 'text-[#FFFFFF]'
                            : 'text-[#28018a] group-hover:text-[#FFFFFF]'
                        }`}
                      />
                      <span>{item}</span>
                    </a>
                  </li>
                  {index === 2 && (
                    <li
                      aria-hidden="true"
                      className="h-0 basis-full -my-[3px] sm:hidden"
                    />
                  )}
                </Fragment>
              );
            })}
          </ul>
        </nav>
      </div>
    </header>
  );
}

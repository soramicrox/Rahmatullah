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
    <header className="relative z-40 w-full border-b border-[#dfe4ec] bg-white sm:fixed sm:inset-x-0 sm:top-0 sm:border-[#dfe4ec]/80 sm:bg-[#f7f8fa]/90 sm:backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-1 sm:px-12 lg:px-16">
        <nav aria-label="Main navigation" className="py-1 sm:py-3.5">
          <ul className="grid w-full grid-cols-5 sm:flex sm:flex-nowrap sm:items-center sm:justify-start sm:gap-2">
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item;
              const Icon = NAV_ICONS[item];

              return (
                <li key={item} className="min-w-0 sm:shrink-0">
                  <a
                    href={`#${item.toLowerCase()}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onSelectSection(item);
                    }}
                    aria-current={isActive ? 'page' : undefined}
                    className={`group flex w-full flex-col items-center justify-center gap-0.5 px-0.5 py-1.5 text-[10.5px] leading-tight font-medium tracking-[-0.01em] whitespace-nowrap transition-all duration-[250ms] ease-out sm:inline-flex sm:w-auto sm:flex-row sm:justify-start sm:gap-2 sm:rounded-[11px] sm:px-4 sm:py-2 sm:text-[15px] sm:leading-normal ${
                      isActive
                        ? 'text-[#28018a] sm:bg-[#28018a] sm:text-[#FFFFFF]'
                        : 'text-[#4b5565] hover:text-[#28018a] sm:text-[#2a3240] sm:hover:bg-[#28018a] sm:hover:text-[#FFFFFF]'
                    }`}
                  >
                    <Icon
                      aria-hidden="true"
                      strokeWidth={1.75}
                      className={`h-4 w-4 shrink-0 transition-colors duration-[250ms] ease-out sm:h-[17px] sm:w-[17px] ${
                        isActive
                          ? 'text-[#28018a] sm:text-[#FFFFFF]'
                          : 'text-[#4b5565] group-hover:text-[#28018a] sm:text-[#28018a] sm:group-hover:text-[#FFFFFF]'
                      }`}
                    />
                    <span className="truncate">{item}</span>
                    <span
                      aria-hidden="true"
                      className={`mt-0.5 h-[2px] w-4 rounded-full bg-[#28018a] transition-opacity duration-[250ms] ease-out sm:hidden ${
                        isActive ? 'opacity-100' : 'opacity-0'
                      }`}
                    />
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </header>
  );
}

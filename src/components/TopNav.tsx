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
    <header className="fixed inset-x-0 top-0 z-40 sm:border-b sm:border-[#dfe4ec]/80 sm:bg-[#f7f8fa]/90 sm:backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-3 sm:px-12 lg:px-16">
        <nav aria-label="Main navigation" className="pt-3 pb-0 sm:py-3.5">
          <ul className="mx-auto grid w-full max-w-[360px] grid-cols-6 gap-[5px] rounded-full bg-white px-3.5 py-2 shadow-[0_6px_24px_rgba(15,36,71,0.08)] ring-1 ring-[#dfe4ec]/80 sm:mx-0 sm:flex sm:max-w-none sm:flex-nowrap sm:items-center sm:justify-start sm:gap-2 sm:rounded-none sm:bg-transparent sm:p-0 sm:shadow-none sm:ring-0">
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item;
              const Icon = NAV_ICONS[item];
              const isSecondRowFirst = item === 'Skills';

              return (
                <li
                  key={item}
                  className={`col-span-2 sm:col-span-1 sm:shrink-0 ${
                    isSecondRowFirst ? 'col-start-2 sm:col-start-auto' : ''
                  }`}
                >
                  <a
                    href={`#${item.toLowerCase()}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onSelectSection(item);
                    }}
                    aria-current={isActive ? 'page' : undefined}
                    className={`group inline-flex h-9 w-full items-center justify-center gap-1 rounded-full px-1.5 text-[11.5px] font-medium tracking-[-0.01em] whitespace-nowrap transition-all duration-[250ms] ease-out sm:h-auto sm:w-auto sm:justify-start sm:gap-2 sm:rounded-[11px] sm:px-4 sm:py-2 sm:text-[15px] ${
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
              );
            })}
          </ul>
        </nav>
      </div>
    </header>
  );
}

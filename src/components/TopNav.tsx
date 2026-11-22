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
      <div className="mx-auto max-w-7xl px-6 sm:px-12 lg:px-16">
        <nav
          aria-label="Main navigation"
          className="overflow-x-auto py-3.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          <ul className="flex flex-nowrap items-center gap-1.5 sm:gap-2">
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item;
              const Icon = NAV_ICONS[item];

              return (
                <li key={item} className="shrink-0">
                  <a
                    href={`#${item.toLowerCase()}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onSelectSection(item);
                    }}
                    aria-current={isActive ? 'page' : undefined}
                    className={`group inline-flex shrink-0 items-center gap-2 rounded-[11px] px-4 py-2 text-[15px] font-medium tracking-[-0.01em] whitespace-nowrap transition-all duration-[250ms] ease-out ${
                      isActive
                        ? 'bg-[#28018a] text-[#FFFFFF]'
                        : 'text-[#2a3240] hover:bg-[#28018a] hover:text-[#FFFFFF]'
                    }`}
                  >
                    <Icon
                      aria-hidden="true"
                      strokeWidth={1.75}
                      className={`h-[17px] w-[17px] shrink-0 transition-colors duration-[250ms] ease-out ${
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

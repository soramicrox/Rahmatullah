import {useEffect, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {NAV_ITEMS, type NavSection} from '../types/navigation';

interface DrawerMenuProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
}

const EASE_OUT_CUBIC = [0.16, 1, 0.3, 1] as const;

export function DrawerMenu({activeSection, onSelectSection}: DrawerMenuProps) {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const handleSelect = (section: NavSection) => {
    onSelectSection(section);
    setIsOpen(false);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-controls="navigation-drawer"
        aria-label={isOpen ? 'Close navigation menu' : 'Open navigation menu'}
        className="fixed top-5 left-5 z-50 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-[11px] p-2.5 text-[#0f2447] transition-all duration-[250ms] ease-out hover:bg-[#28018a] hover:text-[#FFFFFF] sm:top-7 sm:left-8"
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.85"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <line x1="3" y1="6.5" x2="21" y2="6.5" />
          <line x1="3" y1="12" x2="21" y2="12" />
          <line x1="3" y1="17.5" x2="21" y2="17.5" />
        </svg>
      </button>

      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              key="drawer-backdrop"
              initial={{opacity: 0}}
              animate={{opacity: 1}}
              exit={{opacity: 0}}
              transition={{duration: 0.2, ease: 'easeOut'}}
              onClick={() => setIsOpen(false)}
              aria-hidden="true"
              className="fixed inset-0 z-30 bg-[#0f2447]/15 backdrop-blur-[2px]"
            />

            <motion.aside
              key="drawer-panel"
              id="navigation-drawer"
              aria-label="Main navigation"
              initial={{x: '-100%'}}
              animate={{x: 0}}
              exit={{x: '-100%'}}
              transition={{duration: 0.28, ease: EASE_OUT_CUBIC}}
              className="fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-[#dfe4ec] bg-[#f7f8fa] px-7 pt-24 pb-10 shadow-xl sm:w-80 sm:px-9 sm:pt-28"
            >
              <nav aria-label="Site sections">
                <ul className="flex flex-col gap-1.5">
                  {NAV_ITEMS.map((item) => {
                    const isActive = activeSection === item;
                    return (
                      <li key={item}>
                        <a
                          href={`#${item.toLowerCase()}`}
                          onClick={(e) => {
                            e.preventDefault();
                            handleSelect(item);
                          }}
                          aria-current={isActive ? 'page' : undefined}
                          className={`group flex min-h-[48px] items-center gap-3.5 rounded-[11px] px-4 py-2.5 text-lg font-medium tracking-[-0.01em] whitespace-nowrap transition-all duration-[250ms] ease-out ${
                            isActive
                              ? 'bg-[#28018a] text-[#FFFFFF]'
                              : 'text-[#4b5565] hover:bg-[#28018a] hover:text-[#FFFFFF]'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className={`h-[1.5px] transition-all duration-[250ms] ease-out ${
                              isActive
                                ? 'w-5 bg-[#FFFFFF] opacity-100'
                                : 'w-0 bg-[#FFFFFF] opacity-0 group-hover:w-3 group-hover:opacity-90'
                            }`}
                          />
                          <span>{item}</span>
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </nav>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

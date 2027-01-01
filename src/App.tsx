import {useCallback, useEffect, useState} from 'react';
import {MotionConfig} from 'motion/react';
import {TopNav} from './components/TopNav';
import {HomeView} from './components/HomeView';
import {PlaygroundView} from './components/PlaygroundView';
import {ProjectsView} from './components/ProjectsView';
import {GameView} from './components/GameView';
import {SkillsView} from './components/SkillsView';
import {AboutView} from './components/AboutView';
import {SectionPlaceholder} from './components/SectionPlaceholder';
import {Footer} from './components/Footer';
import {NAV_ITEMS, type NavSection} from './types/navigation';

function getSectionFromHash(): NavSection {
  const hash = window.location.hash.replace('#', '').toLowerCase();
  const matched = NAV_ITEMS.find((item) => item.toLowerCase() === hash);
  return matched ?? 'Home';
}

function isGameHash(): boolean {
  return window.location.hash.replace('#', '').toLowerCase() === 'game';
}

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>(() =>
    isGameHash() ? 'Projects' : getSectionFromHash(),
  );
  const [isGameOpen, setIsGameOpen] = useState<boolean>(() => isGameHash());

  const exitBrowserFullscreen = useCallback(() => {
    try {
      screen.orientation?.unlock?.();
    } catch {
      // Ignore browsers without orientation unlock.
    }
    if (document.fullscreenElement === document.documentElement) {
      void document.exitFullscreen().catch(() => undefined);
    }
  }, []);

  useEffect(() => {
    const handleHashChange = () => {
      if (isGameHash()) {
        setActiveSection('Projects');
        setIsGameOpen(true);
      } else {
        setIsGameOpen(false);
        exitBrowserFullscreen();
        setActiveSection(getSectionFromHash());
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [exitBrowserFullscreen]);

  const handleSelectSection = (section: NavSection) => {
    setIsGameOpen(false);
    exitBrowserFullscreen();
    setActiveSection(section);
    const nextHash = `#${section.toLowerCase()}`;
    if (window.location.hash !== nextHash) {
      window.history.pushState(null, '', nextHash);
    }
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const handleEnterGame = async () => {
    setIsGameOpen(true);
    if (window.location.hash !== '#game') {
      window.history.pushState(null, '', '#game');
    }

    try {
      if (
        !document.fullscreenElement &&
        typeof document.documentElement.requestFullscreen === 'function'
      ) {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // Fixed fullscreen shell still covers the viewport if browser blocks fullscreen.
    }

    try {
      const orientation = screen.orientation as unknown as {
        lock?: (type: string) => Promise<void>;
      };
      if (orientation?.lock) {
        await orientation.lock('landscape');
      }
    } catch {
      // CSS landscape shell handles mobile portrait browsers without orientation lock.
    }
  };

  const handleCloseGame = useCallback(() => {
    setIsGameOpen(false);
    exitBrowserFullscreen();
    setActiveSection('Projects');
    if (window.location.hash !== '#projects') {
      window.history.replaceState(null, '', '#projects');
    }
  }, [exitBrowserFullscreen]);

  return (
    <MotionConfig reducedMotion="user">
      {isGameOpen ? (
        <GameView onClose={handleCloseGame} />
      ) : (
        <div className="flex min-h-screen flex-col bg-[var(--color-background)] text-[var(--color-text-primary)]">
          <TopNav activeSection={activeSection} onSelectSection={handleSelectSection} />

          <main className="flex flex-1 flex-col">
            {activeSection === 'Home' ? (
              <HomeView />
            ) : activeSection === 'Playground' ? (
              <PlaygroundView />
            ) : activeSection === 'Projects' ? (
              <ProjectsView onEnterGame={() => void handleEnterGame()} />
            ) : activeSection === 'Skills' ? (
              <SkillsView onSelectSection={handleSelectSection} />
            ) : activeSection === 'About' ? (
              <AboutView onSelectSection={handleSelectSection} />
            ) : (
              <SectionPlaceholder
                section={activeSection}
                onBackHome={() => handleSelectSection('Home')}
              />
            )}
          </main>

          <Footer />
        </div>
      )}
    </MotionConfig>
  );
}

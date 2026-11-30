import {useEffect, useState} from 'react';
import {MotionConfig} from 'motion/react';
import {TopNav} from './components/TopNav';
import {HomeView} from './components/HomeView';
import {PlaygroundView} from './components/PlaygroundView';
import {ProjectsView} from './components/ProjectsView';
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

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>(() => getSectionFromHash());
  const [isEmulatorOpen, setIsEmulatorOpen] = useState(false);

  useEffect(() => {
    const handleHashChange = () => {
      setActiveSection(getSectionFromHash());
      setIsEmulatorOpen(false);
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const handleSelectSection = (section: NavSection) => {
    setIsEmulatorOpen(false);
    setActiveSection(section);
    const nextHash = `#${section.toLowerCase()}`;
    if (window.location.hash !== nextHash) {
      window.history.pushState(null, '', nextHash);
    }
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen flex-col bg-[var(--color-background)] text-[var(--color-text-primary)]">
        {!isEmulatorOpen && (
          <TopNav activeSection={activeSection} onSelectSection={handleSelectSection} />
        )}

        <main className="flex flex-1 flex-col">
          {activeSection === 'Home' ? (
            <HomeView />
          ) : activeSection === 'Playground' ? (
            <PlaygroundView />
          ) : activeSection === 'Projects' ? (
            <ProjectsView onEmulatorOpenChange={setIsEmulatorOpen} />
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
    </MotionConfig>
  );
}

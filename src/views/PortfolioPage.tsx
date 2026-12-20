'use client';

import React, { useEffect, useState } from 'react';
import { SectionId } from '../types';
import { usePortfolio } from '../context/PortfolioContext';
import { SECTIONS_META } from '../data/sectionsMeta';
import { loadLocalTerminalPrefs, saveLocalTerminalPrefs } from '../services/themeStorage';
import { DesktopShell } from '../components/desktop/DesktopShell';
import { BottomDock } from '../components/desktop/BottomDock';
import { TerminalWindow } from '../components/terminal/TerminalWindow';
import { LoadingSpinner } from '../components/ui';

const INITIAL_BOOT_MIN_MS = 1800;
const INITIAL_BOOT_FADE_MS = 500;
let hasCompletedInitialBoot = false;

export const PortfolioPage: React.FC = () => {
  const { data, isLoading } = usePortfolio();
  const [terminalMinimized, setTerminalMinimized] = useState(false);
  const [bootPhase, setBootPhase] = useState<'booting' | 'fading' | 'done'>(() =>
    hasCompletedInitialBoot ? 'done' : 'booting'
  );
  const [minBootElapsed, setMinBootElapsed] = useState(() => hasCompletedInitialBoot);

  const [activeSection, setActiveSection] = useState<SectionId>('about');

  useEffect(() => {
    if (bootPhase !== 'booting') return;
    const timer = window.setTimeout(() => {
      setMinBootElapsed(true);
    }, INITIAL_BOOT_MIN_MS);
    return () => window.clearTimeout(timer);
  }, [bootPhase]);

  useEffect(() => {
    if (bootPhase !== 'booting') return;
    if (!isLoading && minBootElapsed) {
      hasCompletedInitialBoot = true;
      setBootPhase('fading');
    }
  }, [bootPhase, isLoading, minBootElapsed]);

  useEffect(() => {
    if (bootPhase !== 'fading') return;
    const timer = window.setTimeout(() => {
      setBootPhase('done');
    }, INITIAL_BOOT_FADE_MS);
    return () => window.clearTimeout(timer);
  }, [bootPhase]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requestedSection = params.get('section') as SectionId | null;
    const isValidRequested =
      Boolean(requestedSection) && SECTIONS_META.some((s) => s.id === requestedSection);

    if (isValidRequested && requestedSection) {
      setActiveSection(requestedSection);
      setTerminalMinimized(false);
      saveLocalTerminalPrefs({ lastSection: requestedSection });
      params.delete('section');
      const nextSearch = params.toString();
      const cleanUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
      window.history.replaceState(null, '', cleanUrl);
      return;
    }

    const prefs = loadLocalTerminalPrefs();
    if (prefs.lastSection) {
      setActiveSection(prefs.lastSection);
    }
  }, []);

  // Ensure activeSection is always a visible section
  useEffect(() => {
    const visible = data.config.visibleSections;
    if (visible[activeSection] === false) {
      const firstVisible = SECTIONS_META.find((s) => visible[s.id] !== false);
      if (firstVisible) setActiveSection(firstVisible.id);
    }
  }, [activeSection, data.config.visibleSections]);

  const handleSelectSection = (section: SectionId) => {
    if (data.config.visibleSections[section] === false) return;
    setActiveSection(section);
    setTerminalMinimized(false);
    saveLocalTerminalPrefs({ lastSection: section });
  };

  const handleDockSelectSection = (section: SectionId) => {
    if (data.config.visibleSections[section] === false) return;
    if (activeSection === section) {
      setTerminalMinimized((prev) => !prev);
      return;
    }
    setActiveSection(section);
    setTerminalMinimized(false);
    saveLocalTerminalPrefs({ lastSection: section });
  };

  return (
    <>
      {bootPhase !== 'done' && (
        <LoadingSpinner
          fullScreen
          variant="terminal"
          label="Booting Portfolio OS..."
          fadingOut={bootPhase === 'fading'}
        />
      )}
      <DesktopShell
        terminalMinimized={terminalMinimized}
        onRestoreTerminal={() => setTerminalMinimized(false)}
      >
        <TerminalWindow
          activeSection={activeSection}
          onSelectSection={handleSelectSection}
          minimized={terminalMinimized}
          onMinimize={() => setTerminalMinimized(true)}
          onRestore={() => setTerminalMinimized(false)}
        />
      </DesktopShell>
      <BottomDock
        activeSection={activeSection}
        visibleSections={data.config.visibleSections}
        onSelectSection={handleDockSelectSection}
        terminalMinimized={terminalMinimized}
      />
    </>
  );
};

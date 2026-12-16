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

export const PortfolioPage: React.FC = () => {
  const { data, isLoading } = usePortfolio();
  const [terminalMinimized, setTerminalMinimized] = useState(false);

  const [activeSection, setActiveSection] = useState<SectionId>('about');

  useEffect(() => {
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
      {isLoading && <LoadingSpinner fullScreen variant="terminal" label="Booting Portfolio OS..." />}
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

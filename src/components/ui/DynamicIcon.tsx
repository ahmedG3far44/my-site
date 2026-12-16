'use client';

import React from 'react';
import {
  Terminal,
  Code2,
  Cpu,
  Layout,
  Server,
  Database,
  Globe,
  Sparkles,
  Rocket,
  Layers,
  Shield,
  Command,
  Wrench,
  Cloud,
} from 'lucide-react';

const ICON_MAP: Record<string, React.FC<{ className?: string }>> = {
  Terminal,
  Code2,
  Cpu,
  Layout,
  Server,
  Database,
  Globe,
  Sparkles,
  Rocket,
  Layers,
  Shield,
  Command,
  Wrench,
  Cloud,
};

export const AVAILABLE_ICON_NAMES = Object.keys(ICON_MAP);

export const DynamicIcon: React.FC<{ name: string; className?: string }> = ({
  name,
  className = 'h-4 w-4',
}) => {
  const IconComp = ICON_MAP[name] || Terminal;
  return <IconComp className={className} />;
};

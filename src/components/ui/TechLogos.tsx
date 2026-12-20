'use client';

import React from 'react';

export interface TechLogoSpec {
  name: string;
  color: string;
  renderSvg: (className?: string) => React.ReactNode;
}

export const TECH_LOGOS: TechLogoSpec[] = [
  {
    name: 'React',
    color: '#61dafb',
    renderSvg: (cls) => (
      <svg viewBox="0 0 24 24" fill="none" className={cls}>
        <circle cx="12" cy="12" r="2.1" fill="currentColor" />
        <ellipse cx="12" cy="12" rx="9.5" ry="3.8" stroke="currentColor" strokeWidth="1.4" />
        <ellipse
          cx="12"
          cy="12"
          rx="9.5"
          ry="3.8"
          stroke="currentColor"
          strokeWidth="1.4"
          transform="rotate(60 12 12)"
        />
        <ellipse
          cx="12"
          cy="12"
          rx="9.5"
          ry="3.8"
          stroke="currentColor"
          strokeWidth="1.4"
          transform="rotate(120 12 12)"
        />
      </svg>
    ),
  },
  {
    name: 'Next.js',
    color: '#f8fafc',
    renderSvg: (cls) => (
      <svg viewBox="0 0 24 24" fill="none" className={cls}>
        <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeWidth="1.6" />
        <path
          d="M8.5 16V8.5L16.8 18.5M15.5 8.5V13.2"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    name: 'TypeScript',
    color: '#3178c6',
    renderSvg: (cls) => (
      <svg viewBox="0 0 24 24" fill="none" className={cls}>
        <rect x="3" y="3" width="18" height="18" rx="3" stroke="currentColor" strokeWidth="1.6" />
        <path
          d="M6.5 11.5H11.5M9 11.5V17.5M17.2 12.6C16.7 12 15.9 11.7 15 11.7C13.8 11.7 13.1 12.3 13.1 13.1C13.1 14 13.9 14.3 15.2 14.7C16.5 15.1 17.4 15.6 17.4 16.7C17.4 17.7 16.4 18.4 15 18.4C13.9 18.4 13 18 12.5 17.3"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    name: 'Node.js',
    color: '#68a063',
    renderSvg: (cls) => (
      <svg viewBox="0 0 24 24" fill="none" className={cls}>
        <path
          d="M12 2.5L20 7.1V16.9L12 21.5L4 16.9V7.1L12 2.5Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M9.5 14.5V9.5L14.5 14.5V9.5"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    name: 'Express',
    color: '#e2e8f0',
    renderSvg: (cls) => (
      <svg viewBox="0 0 24 24" fill="none" className={cls}>
        <path
          d="M4 15.5V8.5H9.5M4 12H8.5M4 15.5H9.5M13 9.5L19.5 15.5M19.5 9.5L13 15.5"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    name: 'Docker',
    color: '#2496ed',
    renderSvg: (cls) => (
      <svg viewBox="0 0 24 24" fill="none" className={cls}>
        <path
          d="M4.5 13H19.5C19.2 16.8 16.2 19 11.8 19C7.3 19 4.5 16.6 4.5 13Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <rect x="6.5" y="9.5" width="2.5" height="2.2" fill="currentColor" rx="0.4" />
        <rect x="10" y="9.5" width="2.5" height="2.2" fill="currentColor" rx="0.4" />
        <rect x="13.5" y="9.5" width="2.5" height="2.2" fill="currentColor" rx="0.4" />
        <rect x="10" y="6.5" width="2.5" height="2.2" fill="currentColor" rx="0.4" />
        <path d="M19.5 12.2C20.5 11.7 21.4 12.1 21.5 12.9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    name: 'Nginx',
    color: '#009639',
    renderSvg: (cls) => (
      <svg viewBox="0 0 24 24" fill="none" className={cls}>
        <path
          d="M12 2.5L20 7.1V16.9L12 21.5L4 16.9V7.1L12 2.5Z"
          stroke="currentColor"
          strokeWidth="1.6"
        />
        <path
          d="M9 15.5V8.5L15 15.5V8.5"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    name: 'Git',
    color: '#f05032',
    renderSvg: (cls) => (
      <svg viewBox="0 0 24 24" fill="none" className={cls}>
        <rect
          x="12"
          y="2.5"
          width="13.4"
          height="13.4"
          rx="2"
          transform="rotate(45 12 2.5)"
          stroke="currentColor"
          strokeWidth="1.6"
        />
        <circle cx="12" cy="9" r="1.4" fill="currentColor" />
        <circle cx="12" cy="15.5" r="1.4" fill="currentColor" />
        <circle cx="15.5" cy="12" r="1.4" fill="currentColor" />
        <path d="M12 10.4V14.1M12.9 9.8L14.6 11.2" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    ),
  },
  {
    name: 'GitHub',
    color: '#f8fafc',
    renderSvg: (cls) => (
      <svg viewBox="0 0 24 24" fill="currentColor" className={cls}>
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M12 2.5C6.75 2.5 2.5 6.75 2.5 12c0 4.2 2.72 7.75 6.5 9 .47.09.65-.2.65-.46v-1.6c-2.64.57-3.2-1.12-3.2-1.12-.43-1.1-1.06-1.4-1.06-1.4-.86-.59.07-.58.07-.58.95.07 1.46.98 1.46.98.85 1.45 2.22 1.03 2.76.79.09-.61.33-1.03.6-1.27-2.11-.24-4.33-1.05-4.33-4.69 0-1.04.37-1.88.98-2.55-.1-.24-.42-1.21.09-2.52 0 0 .8-.26 2.61.97a9.1 9.1 0 0 1 4.76 0c1.81-1.23 2.61-.97 2.61-.97.52 1.31.19 2.28.09 2.52.61.67.98 1.51.98 2.55 0 3.65-2.22 4.45-4.34 4.68.34.3.65.88.65 1.77v2.62c0 .26.17.56.66.46 3.77-1.26 6.49-4.81 6.49-9 0-5.25-4.25-9.5-9.5-9.5Z"
        />
      </svg>
    ),
  },
  {
    name: 'AWS',
    color: '#ff9900',
    renderSvg: (cls) => (
      <svg viewBox="0 0 24 24" fill="none" className={cls}>
        <path
          d="M6.5 13.5L8.2 8.5L9.9 13.5M7 12H9.4M11.6 8.5L12.7 13.5L14 9.5L15.3 13.5L16.4 8.5"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M5 16.5C8.5 19 15.5 19 19 16.5M17.5 15.5L19.5 16.3L18.5 18.2"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    name: 'Linux',
    color: '#fcc624',
    renderSvg: (cls) => (
      <svg viewBox="0 0 24 24" fill="none" className={cls}>
        <path
          d="M12 3.5C9.8 3.5 8.5 5.2 8.5 7.5C8.5 9.2 7.2 11.2 6.8 13.8C6.5 15.8 7.8 18.5 12 18.5C16.2 18.5 17.5 15.8 17.2 13.8C16.8 11.2 15.5 9.2 15.5 7.5C15.5 5.2 14.2 3.5 12 3.5Z"
          stroke="currentColor"
          strokeWidth="1.6"
        />
        <circle cx="10.6" cy="7.2" r="0.8" fill="currentColor" />
        <circle cx="13.4" cy="7.2" r="0.8" fill="currentColor" />
        <path d="M10.8 9.2H13.2L12 10.4L10.8 9.2Z" fill="currentColor" />
        <path d="M8.5 19.5L10.5 18.5M15.5 19.5L13.5 18.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    name: 'CI/CD',
    color: '#38bdf8',
    renderSvg: (cls) => (
      <svg viewBox="0 0 24 24" fill="none" className={cls}>
        <path
          d="M17.5 8A6.5 6.5 0 0 0 6.2 9.5M6.5 16A6.5 6.5 0 0 0 17.8 14.5"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        <path
          d="M17.5 4.5V8H14M6.5 19.5V16H10"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="12" cy="12" r="2" fill="currentColor" />
      </svg>
    ),
  },
  {
    name: 'MongoDB',
    color: '#47a248',
    renderSvg: (cls) => (
      <svg viewBox="0 0 24 24" fill="none" className={cls}>
        <path
          d="M12 3C12 3 17 7.5 17 13C17 16.5 14.8 18.8 12 20C9.2 18.8 7 16.5 7 13C7 7.5 12 3 12 3Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path d="M12 8.5V21" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    name: 'PostgreSQL',
    color: '#336791',
    renderSvg: (cls) => (
      <svg viewBox="0 0 24 24" fill="none" className={cls}>
        <ellipse cx="12" cy="7" rx="6.5" ry="3" stroke="currentColor" strokeWidth="1.6" />
        <path
          d="M5.5 7V17C5.5 18.7 8.4 20 12 20C15.6 20 18.5 18.7 18.5 17V7"
          stroke="currentColor"
          strokeWidth="1.6"
        />
        <path d="M5.5 12C5.5 13.7 8.4 15 12 15C15.6 15 18.5 13.7 18.5 12" stroke="currentColor" strokeWidth="1.4" />
      </svg>
    ),
  },
  {
    name: 'MySQL',
    color: '#00a8e8',
    renderSvg: (cls) => (
      <svg viewBox="0 0 24 24" fill="none" className={cls}>
        <ellipse cx="12" cy="6.5" rx="7" ry="2.8" stroke="currentColor" strokeWidth="1.6" />
        <path
          d="M5 6.5V17.5C5 19.1 8.1 20.3 12 20.3C15.9 20.3 19 19.1 19 17.5V6.5"
          stroke="currentColor"
          strokeWidth="1.6"
        />
        <path
          d="M8.5 15V10.8L12 13.5L15.5 10.8V15"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    name: 'Prisma',
    color: '#818cf8',
    renderSvg: (cls) => (
      <svg viewBox="0 0 24 24" fill="none" className={cls}>
        <path
          d="M11.6 3.2L4.2 15.8C3.9 16.3 4.1 17 4.6 17.3L9.8 20.5C10.3 20.8 11 20.8 11.5 20.6L19.4 18.1C20 17.9 20.3 17.2 20 16.6L13.4 3.3C13 2.5 12 2.5 11.6 3.2Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path d="M12.3 4.2L10.6 20.2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    name: 'Mongoose',
    color: '#f87171',
    renderSvg: (cls) => (
      <svg viewBox="0 0 24 24" fill="none" className={cls}>
        <rect x="3.5" y="4.5" width="17" height="15" rx="3.5" stroke="currentColor" strokeWidth="1.6" />
        <path
          d="M7 15.5V9L12 13.5L17 9V15.5"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    name: 'Redis',
    color: '#dc382d',
    renderSvg: (cls) => (
      <svg viewBox="0 0 24 24" fill="none" className={cls}>
        <path d="M12 4L20 8L12 12L4 8L12 4Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M4 12L12 16L20 12M4 16L12 20L20 16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    name: 'TailwindCSS',
    color: '#38bdf8',
    renderSvg: (cls) => (
      <svg viewBox="0 0 24 24" fill="none" className={cls}>
        <path
          d="M6.5 10.5C7.3 7.5 9.1 6.5 12 7.5C13.8 8.1 14.9 9.5 16.5 9.3C17.8 9.1 18.7 8.3 19.3 7.2M4.7 16.5C5.5 13.5 7.3 12.5 10.2 13.5C12 14.1 13.1 15.5 14.7 15.3C16 15.1 16.9 14.3 17.5 13.2"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    name: 'Codex',
    color: '#10b981',
    renderSvg: (cls) => (
      <svg viewBox="0 0 24 24" fill="none" className={cls}>
        <path
          d="M12 3.2L19.6 7.6V16.4L12 20.8L4.4 16.4V7.6L12 3.2Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M9.2 10L7.2 12L9.2 14M14.8 10L16.8 12L14.8 14M12.7 9.2L11.3 14.8"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    name: 'Claude Code',
    color: '#d97757',
    renderSvg: (cls) => (
      <svg viewBox="0 0 24 24" fill="none" className={cls}>
        <path
          d="M12 3.2V20.8M3.2 12H20.8M5.8 5.8L18.2 18.2M18.2 5.8L5.8 18.2"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        <circle cx="12" cy="12" r="2.2" fill="currentColor" />
      </svg>
    ),
  },
  {
    name: 'Antigravity',
    color: '#38bdf8',
    renderSvg: (cls) => (
      <svg viewBox="0 0 24 24" fill="none" className={cls}>
        <path
          d="M12 3.5L19 19.5L12 15.8L5 19.5L12 3.5Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <ellipse
          cx="12"
          cy="12.5"
          rx="8.5"
          ry="2.6"
          stroke="currentColor"
          strokeWidth="1.3"
          transform="rotate(-14 12 12.5)"
        />
      </svg>
    ),
  },
  {
    name: 'OpenCode',
    color: '#a78bfa',
    renderSvg: (cls) => (
      <svg viewBox="0 0 24 24" fill="none" className={cls}>
        <rect
          x="3.2"
          y="4.5"
          width="17.6"
          height="15"
          rx="3"
          stroke="currentColor"
          strokeWidth="1.6"
        />
        <path
          d="M7.5 10L10 12L7.5 14M12 14.2H16.5"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
];

export const ALL_TECH_TOOL_NAMES = TECH_LOGOS.map((t) => t.name);

export const TechBadge: React.FC<{ name: string; logoUrl?: string; compact?: boolean }> = ({
  name,
  logoUrl,
  compact = false,
}) => {
  const spec = TECH_LOGOS.find((t) => t.name.toLowerCase() === name.toLowerCase());
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-lg border border-white/10 bg-white/[0.045] font-mono whitespace-nowrap transition hover:border-white/25 hover:bg-white/[0.09] ${
        compact ? 'gap-1 px-2 py-1 text-[10.5px] leading-none' : 'gap-1.5 px-2.5 py-1.5 text-[11px]'
      }`}
    >
      {logoUrl ? (
        <img
          src={logoUrl}
          alt={name}
          className={`${compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} shrink-0 rounded-sm object-contain`}
        />
      ) : spec ? (
        <span style={{ color: spec.color }} className="shrink-0">
          {spec.renderSvg(compact ? 'h-3 w-3' : 'h-3.5 w-3.5')}
        </span>
      ) : null}
      <span>{name}</span>
    </span>
  );
};

'use client';

import React from 'react';

interface LoadingSpinnerProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  label?: string;
  fullScreen?: boolean;
  variant?: 'default' | 'admin' | 'terminal';
  fadingOut?: boolean;
  className?: string;
}

const sizeClasses: Record<NonNullable<LoadingSpinnerProps['size']>, string> = {
  xs: 'h-3.5 w-3.5 border-2',
  sm: 'h-4 w-4 border-2',
  md: 'h-6 w-6 border-2',
  lg: 'h-10 w-10 border-[3px]',
};

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  size = 'md',
  label,
  fullScreen = false,
  variant = 'default',
  fadingOut = false,
  className = '',
}) => {
  const spinner = (
    <div className={`inline-flex items-center gap-2.5 ${className}`} role="status" aria-live="polite">
      <span
        className={`inline-block animate-spin rounded-full border-current border-t-transparent ${sizeClasses[size]}`}
      />
      {label && <span className="text-sm font-medium opacity-85">{label}</span>}
    </div>
  );

  if (fullScreen) {
    if (variant === 'terminal') {
      return (
        <div
          className={`fixed inset-0 z-[100] flex flex-col items-center justify-center select-none transition-opacity duration-500 ease-out ${
            fadingOut ? 'pointer-events-none opacity-0' : 'opacity-100'
          }`}
          style={{
            backgroundColor: '#000000',
            color: '#ffffff',
          }}
          role="status"
          aria-live="polite"
          aria-label={label || 'Booting Portfolio OS...'}
        >
          <div className="flex flex-col items-center justify-center px-6">
            {/* Fixed-color Windows 11 4-pane blue logo */}
            <svg
              className="h-[76px] w-[76px] sm:h-[88px] sm:w-[88px]"
              viewBox="0 0 88 88"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <defs>
                <linearGradient
                  id="win11-boot-logo-blue"
                  x1="0"
                  y1="0"
                  x2="88"
                  y2="88"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop offset="0%" stopColor="#35B8F6" />
                  <stop offset="52%" stopColor="#0078D4" />
                  <stop offset="100%" stopColor="#005FB8" />
                </linearGradient>
              </defs>
              <rect x="0" y="0" width="42" height="42" fill="url(#win11-boot-logo-blue)" />
              <rect x="46" y="0" width="42" height="42" fill="url(#win11-boot-logo-blue)" />
              <rect x="0" y="46" width="42" height="42" fill="url(#win11-boot-logo-blue)" />
              <rect x="46" y="46" width="42" height="42" fill="url(#win11-boot-logo-blue)" />
            </svg>

            {/* Fixed-color Windows 11 Fluent ProgressRing spinner */}
            <div className="mt-20 flex flex-col items-center sm:mt-24">
              <svg
                className="win11-spinner-svg h-10 w-10"
                viewBox="0 0 44 44"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <circle
                  className="win11-spinner-circle"
                  cx="22"
                  cy="22"
                  r="18"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                />
              </svg>

              <p
                className="mt-5 font-sans text-[13px] font-normal tracking-[0.015em]"
                style={{ color: 'rgba(255, 255, 255, 0.82)' }}
              >
                {label || 'Booting Portfolio OS...'}
              </p>
            </div>
          </div>
        </div>
      );
    }

    if (variant === 'admin') {
      return (
        <div
          className="admin-shell fixed inset-0 z-50 flex items-center justify-center backdrop-blur-md"
          style={{
            backgroundColor: 'var(--admin-bg)',
            color: 'var(--admin-text)',
          }}
          role="status"
          aria-live="polite"
        >
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at top, color-mix(in srgb, var(--admin-primary) 16%, transparent), transparent 55%)',
            }}
          />
          <div
            className="relative z-10 flex flex-col items-center gap-3.5 rounded-2xl border px-8 py-6 shadow-2xl"
            style={{
              backgroundColor: 'var(--admin-card)',
              borderColor: 'var(--admin-border)',
            }}
          >
            <span
              className="h-9 w-9 animate-spin rounded-full border-[3px] border-t-transparent"
              style={{
                borderColor: 'var(--admin-primary)',
                borderTopColor: 'transparent',
              }}
            />
            <p
              className="font-mono text-xs tracking-wider"
              style={{ color: 'var(--admin-muted)' }}
            >
              {label || 'Verifying authorization...'}
            </p>
          </div>
        </div>
      );
    }

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md">
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-white/10 bg-slate-900/90 px-8 py-6 text-sky-400 shadow-2xl">
          <span className="h-9 w-9 animate-spin rounded-full border-[3px] border-sky-400 border-t-transparent" />
          <p className="font-mono text-xs tracking-wider text-slate-300">
            {label || 'Initializing workspace...'}
          </p>
        </div>
      </div>
    );
  }

  return spinner;
};

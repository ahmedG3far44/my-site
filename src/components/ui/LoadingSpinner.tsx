'use client';

import React from 'react';

interface LoadingSpinnerProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  label?: string;
  fullScreen?: boolean;
  variant?: 'default' | 'admin' | 'terminal';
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
          className="fixed inset-0 z-50 flex items-center justify-center backdrop-blur-md"
          style={{
            backgroundColor: 'rgba(var(--terminal-bg-rgb), 0.78)',
            color: 'var(--terminal-text)',
          }}
          role="status"
          aria-live="polite"
        >
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at center, color-mix(in srgb, var(--terminal-accent) 16%, transparent), transparent 60%)',
            }}
          />
          <div className="terminal-surface relative z-10 flex flex-col items-center gap-3.5 px-8 py-6">
            <span
              className="h-9 w-9 animate-spin rounded-full border-[3px] border-t-transparent"
              style={{
                borderColor: 'var(--terminal-accent)',
                borderTopColor: 'transparent',
              }}
            />
            <p
              className="font-mono text-xs tracking-wider opacity-90"
              style={{ color: 'var(--terminal-text)' }}
            >
              {label || 'Booting Portfolio OS...'}
            </p>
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

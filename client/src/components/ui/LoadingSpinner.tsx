import React from 'react';

interface LoadingSpinnerProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  label?: string;
  fullScreen?: boolean;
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

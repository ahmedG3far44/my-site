'use client';

import React from 'react';
import { LoadingSpinner } from './LoadingSpinner';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'accent';
  size?: 'xs' | 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  loadingText?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const variantMap: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary:
    'btn-primary bg-sky-500 text-slate-950 hover:bg-sky-400 active:bg-sky-600 shadow-sm shadow-sky-500/20 border border-sky-400/50 font-semibold',
  accent:
    'terminal-accent-bg text-slate-950 hover:brightness-110 active:brightness-95 font-semibold border border-white/15',
  secondary:
    'btn-secondary bg-slate-800 text-slate-100 hover:bg-slate-700 active:bg-slate-800 border border-slate-700',
  outline:
    'btn-outline bg-transparent text-slate-200 hover:bg-white/10 border border-white/15 hover:border-white/30',
  ghost:
    'btn-ghost bg-transparent text-slate-300 hover:bg-white/10 hover:text-white border border-transparent',
  danger:
    'btn-danger bg-rose-500/15 text-rose-300 hover:bg-rose-600 hover:text-white border border-rose-500/45 hover:border-rose-400',
};

const sizeMap: Record<NonNullable<ButtonProps['size']>, string> = {
  xs: 'px-2.5 py-1 text-xs rounded-md gap-1.5',
  sm: 'px-3 py-1.5 text-xs rounded-lg gap-1.5',
  md: 'px-4 py-2 text-sm rounded-lg gap-2',
  lg: 'px-5 py-2.5 text-sm rounded-xl gap-2',
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  loadingText,
  leftIcon,
  rightIcon,
  disabled,
  className = '',
  children,
  type = 'button',
  ...rest
}) => {
  const isDisabled = disabled || isLoading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={isLoading}
      className={`inline-flex items-center justify-center font-medium transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/70 disabled:cursor-not-allowed disabled:opacity-55 ${variantMap[variant]} ${sizeMap[size]} ${className}`}
      {...rest}
    >
      {isLoading ? (
        <>
          <LoadingSpinner size="xs" />
          <span>{loadingText || children}</span>
        </>
      ) : (
        <>
          {leftIcon && <span className="shrink-0">{leftIcon}</span>}
          <span>{children}</span>
          {rightIcon && <span className="shrink-0">{rightIcon}</span>}
        </>
      )}
    </button>
  );
};

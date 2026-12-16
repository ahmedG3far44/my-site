'use client';

import React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'admin' | 'terminal' | 'glass';
  padding?: 'none' | 'sm' | 'md' | 'lg';
  hoverable?: boolean;
}

const variantClasses: Record<NonNullable<CardProps['variant']>, string> = {
  admin: 'admin-card-flat bg-slate-900/80 border border-slate-800/90 rounded-xl',
  terminal: 'bg-white/[0.035] border border-white/10 rounded-xl backdrop-blur-sm',
  glass: 'bg-slate-900/55 border border-white/12 rounded-2xl backdrop-blur-xl shadow-xl',
};

const paddingClasses: Record<NonNullable<CardProps['padding']>, string> = {
  none: '',
  sm: 'p-3.5',
  md: 'p-5',
  lg: 'p-6',
};

export const Card: React.FC<CardProps> = ({
  variant = 'admin',
  padding = 'md',
  hoverable = false,
  className = '',
  children,
  ...rest
}) => {
  return (
    <div
      className={`${variantClasses[variant]} ${paddingClasses[padding]} ${
        hoverable
          ? 'transition-all duration-200 hover:-translate-y-0.5 hover:border-white/25 hover:bg-white/[0.06]'
          : ''
      } ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
};

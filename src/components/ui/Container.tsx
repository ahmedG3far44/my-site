'use client';

import React from 'react';

interface ContainerProps extends React.HTMLAttributes<HTMLDivElement> {
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
}

const sizeClasses: Record<NonNullable<ContainerProps['size']>, string> = {
  sm: 'max-w-2xl',
  md: 'max-w-4xl',
  lg: 'max-w-6xl',
  xl: 'max-w-7xl',
  full: 'max-w-full',
};

export const Container: React.FC<ContainerProps> = ({
  size = 'xl',
  className = '',
  children,
  ...rest
}) => {
  return (
    <div className={`mx-auto w-full px-4 sm:px-6 ${sizeClasses[size]} ${className}`} {...rest}>
      {children}
    </div>
  );
};

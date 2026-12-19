'use client';

import React from 'react';
import { AuthProvider } from '@/context/AuthContext';
import { AdminThemeProvider } from '@/context/AdminThemeContext';
import { PortfolioProvider } from '@/context/PortfolioContext';
import type { PortfolioBundle } from '@/types';

export function Providers({
  children,
  initialData,
}: {
  children: React.ReactNode;
  initialData?: PortfolioBundle;
}) {
  return (
    <AuthProvider>
      <AdminThemeProvider>
        <PortfolioProvider initialData={initialData}>{children}</PortfolioProvider>
      </AdminThemeProvider>
    </AuthProvider>
  );
}

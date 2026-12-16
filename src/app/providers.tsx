'use client';

import React from 'react';
import { AuthProvider } from '@/context/AuthContext';
import { AdminThemeProvider } from '@/context/AdminThemeContext';
import { PortfolioProvider } from '@/context/PortfolioContext';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <AdminThemeProvider>
        <PortfolioProvider>{children}</PortfolioProvider>
      </AdminThemeProvider>
    </AuthProvider>
  );
}

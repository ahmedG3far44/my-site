import { Suspense } from 'react';
import type { Metadata } from 'next';
import { AdminLoginPage } from '@/views/admin/AdminLoginPage';
import { LoadingSpinner } from '@/components/ui';
import { env } from '@/config/env';

export const metadata: Metadata = {
  title: 'Admin Login',
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLoginRoutePage() {
  const isDevelopment = process.env.NODE_ENV === 'development';
  const devCredentials = isDevelopment
    ? {
        email: env.ADMIN_EMAIL,
        password: env.ADMIN_PASSWORD,
      }
    : null;

  return (
    <Suspense
      fallback={<LoadingSpinner fullScreen variant="admin" label="Loading Admin Login..." />}
    >
      <AdminLoginPage devCredentials={devCredentials} />
    </Suspense>
  );
}

import { Suspense } from 'react';
import { AdminLoginPage } from '@/views/admin/AdminLoginPage';
import { LoadingSpinner } from '@/components/ui';

export default function AdminLoginRoutePage() {
  return (
    <Suspense
      fallback={<LoadingSpinner fullScreen variant="admin" label="Loading Admin Login..." />}
    >
      <AdminLoginPage />
    </Suspense>
  );
}

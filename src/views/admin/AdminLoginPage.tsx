'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { z } from 'zod';
import { Lock, Terminal, ArrowLeft, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ApiError } from '../../services/api';
import { Button, Card, ErrorMessage, Input, LoadingSpinner } from '../../components/ui';

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid admin email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const AdminLoginPage: React.FC = () => {
  const { isAuthenticated, isLoading, login } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const fromParam = searchParams.get('from');
  const from = fromParam && fromParam.startsWith('/') ? fromParam : '/admin';

  const [email, setEmail] = useState('admin@terminal.dev');
  const [password, setPassword] = useState('Admin@123456');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace(from);
    }
  }, [from, isAuthenticated, isLoading, router]);

  if (isLoading || isAuthenticated) {
    return <LoadingSpinner fullScreen variant="admin" label="Verifying JWT session..." />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setError(null);
    setFieldErrors({});

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || 'form');
        if (!next[key]) next[key] = issue.message;
      }
      setFieldErrors(next);
      setError('Please fix the highlighted login fields.');
      return;
    }

    setIsSubmitting(true);
    try {
      await login(parsed.data.email, parsed.data.password);
      router.replace(from);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      } else {
        setError(err instanceof Error ? err.message : 'Authentication failed.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="admin-shell relative flex min-h-screen items-center justify-center bg-slate-950 px-4 py-12">
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at top, color-mix(in srgb, var(--admin-primary) 16%, transparent), transparent 55%)',
        }}
      />

      <div className="relative z-10 w-full max-w-md space-y-5">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-sky-400/35 bg-sky-500/15 text-sky-400 shadow-lg shadow-sky-500/10">
            <Terminal className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-white">
            Admin CMS Sign In
          </h1>
          <p className="mt-1 font-mono text-xs text-slate-400">
            JWT Access + Refresh Cookie Authentication
          </p>
        </div>

        <Card variant="admin" padding="lg">
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <ErrorMessage
              message={error}
              fieldErrors={fieldErrors}
              onClose={() => setError(null)}
            />

            <Input
              label="Admin Email"
              type="email"
              required
              autoComplete="email"
              value={email}
              readOnly={isSubmitting}
              disabled={isSubmitting}
              error={fieldErrors.email}
              onChange={(e) => {
                setEmail(e.target.value);
                setFieldErrors((f) => ({ ...f, email: '' }));
              }}
            />

            <Input
              label="Password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              readOnly={isSubmitting}
              disabled={isSubmitting}
              error={fieldErrors.password}
              onChange={(e) => {
                setPassword(e.target.value);
                setFieldErrors((f) => ({ ...f, password: '' }));
              }}
            />

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full"
              isLoading={isSubmitting}
              loadingText="Authenticating..."
              leftIcon={<Lock className="h-4 w-4" />}
            >
              Sign In to Dashboard
            </Button>
          </form>

          <div className="mt-5 rounded-xl border border-slate-800 bg-slate-950/70 p-3 font-mono text-[11px] text-slate-400">
            <div className="flex items-center gap-1.5 font-semibold text-sky-400">
              <ShieldCheck className="h-3.5 w-3.5" />
              Default Seeded Admin Credentials
            </div>
            <p className="mt-1">
              Email: <code className="text-slate-200">admin@terminal.dev</code>
            </p>
            <p>
              Pass: <code className="text-slate-200">Admin@123456</code>
            </p>
          </div>
        </Card>

        <div className="text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 transition hover:text-sky-300"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Return to Desktop Terminal Portfolio
          </Link>
        </div>
      </div>
    </div>
  );
};

'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import { z } from 'zod';
import {
  CheckCircle2,
  Quote,
  Send,
  UploadCloud,
  X,
  AlertTriangle,
  Sparkles,
  MessageSquareHeart,
  Terminal,
} from 'lucide-react';
import { api, ApiError } from '../services/api';
import { uploadPublicTestimonialAvatar } from '../services/cloudinary';
import { ACCEPT_IMAGE_FILES, validateMediaFile } from '../utils/mediaValidation';
import { TestimonialType } from '../types';
import {
  Button,
  Card,
  ErrorMessage,
  Input,
  LoadingSpinner,
  Textarea,
} from '../components/ui';

const publicTestimonialSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name (at least 2 characters)').max(100),
  role: z.string().trim().min(2, 'Please enter your role or title').max(100),
  company: z.string().trim().min(1, 'Please enter your company or organization').max(100),
  type: z.enum(['recommendation', 'feedback']),
  quote: z
    .string()
    .trim()
    .min(10, 'Please write at least 10 characters of feedback')
    .max(1500, 'Maximum 1500 characters'),
  avatarUrl: z.string().trim().default(''),
});

interface InviteContext {
  token: string;
  label: string;
  ownerName: string;
  ownerTitle: string;
  ownerAvatar: string;
}

export const PublicTestimonialPage: React.FC = () => {
  const params = useParams<{ token?: string }>();
  const token = typeof params?.token === 'string' ? params.token : '';

  const [checkingInvite, setCheckingInvite] = useState(true);
  const [inviteInfo, setInviteInfo] = useState<InviteContext | null>(null);
  const [inviteInvalidReason, setInviteInvalidReason] = useState<string | null>(null);

  const [form, setForm] = useState<{
    name: string;
    role: string;
    company: string;
    type: TestimonialType;
    quote: string;
    avatarUrl: string;
  }>({
    name: '',
    role: '',
    company: '',
    type: 'recommendation',
    quote: '',
    avatarUrl: '',
  });

  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submittedDone, setSubmittedDone] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      setCheckingInvite(true);
      setInviteInvalidReason(null);
      try {
        const res = await api.get<{ success: boolean; data: InviteContext }>(
          `/testimonials/invite/${token}`,
          { skipAuthRefresh: true }
        );
        if (mounted && res.success && res.data) {
          setInviteInfo(res.data);
        }
      } catch (err) {
        if (mounted) {
          setInviteInvalidReason(
            err instanceof Error
              ? err.message
              : 'This invitation link is invalid or has already been used.'
          );
        }
      } finally {
        if (mounted) setCheckingInvite(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [token]);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || isUploadingAvatar || isSubmitting) return;

    setError(null);
    const validationErr = validateMediaFile(file, 'image');
    if (validationErr) {
      setError(validationErr);
      e.target.value = '';
      return;
    }

    setIsUploadingAvatar(true);
    setUploadProgress(8);
    try {
      const uploaded = await uploadPublicTestimonialAvatar(file, (pct) =>
        setUploadProgress(pct)
      );
      setForm((prev) => ({ ...prev, avatarUrl: uploaded.url }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload profile photo.');
    } finally {
      setIsUploadingAvatar(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || isUploadingAvatar || !inviteInfo) return;

    setError(null);
    setFieldErrors({});

    const parsed = publicTestimonialSchema.safeParse(form);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || 'form');
        if (!next[key]) next[key] = issue.message;
      }
      setFieldErrors(next);
      setError('Please complete the highlighted fields before submitting.');
      return;
    }

    setIsSubmitting(true);
    try {
      await api.post(`/testimonials/public/${token}`, parsed.data, {
        skipAuthRefresh: true,
      });
      setSubmittedDone(true);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      } else {
        setError(err instanceof Error ? err.message : 'Submission failed. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const previewInitials = (form.name.trim() || 'Your Name')
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const renderPreviewCard = () => (
    <Card variant="admin" padding="lg" className="flex flex-col border-slate-800">
      <div className="flex items-center justify-between gap-2">
        <Quote className="h-5 w-5 text-sky-400 opacity-75" />
        <span className="rounded-full border border-sky-400/35 bg-sky-500/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold capitalize text-sky-300">
          {form.type === 'feedback' ? 'Feedback' : 'Recommendation'}
        </span>
      </div>

      <blockquote className="mt-4 min-h-[96px] flex-1 text-sm leading-relaxed text-slate-200">
        &ldquo;
        {form.quote.trim() ||
          `Write your ${form.type} here — this live card shows exactly how it will appear on ${
            inviteInfo?.ownerName || 'the'
          }'s portfolio.`}
        &rdquo;
      </blockquote>

      <div className="mt-5 flex items-center gap-3 border-t border-slate-800 pt-4">
        {form.avatarUrl ? (
          <img
            src={form.avatarUrl}
            alt={form.name || 'Preview avatar'}
            className="h-11 w-11 rounded-full border border-slate-700 object-cover"
          />
        ) : (
          <div className="flex h-11 w-11 items-center justify-center rounded-full border border-sky-400/35 bg-sky-500/15 font-mono text-xs font-bold text-sky-300">
            {previewInitials}
          </div>
        )}
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-white">
            {form.name.trim() || 'Your Name'}
          </p>
          <p className="truncate text-xs text-slate-400">
            {form.role.trim() || 'Engineering Manager / Client'} ·{' '}
            <span className="text-sky-400">{form.company.trim() || 'Company'}</span>
          </p>
        </div>
      </div>
    </Card>
  );

  // Loading Invite Check
  if (checkingInvite) {
    return <LoadingSpinner fullScreen variant="admin" label="Verifying invitation link..." />;
  }

  // Invalid / Expired / Already Used Invite Link
  if (inviteInvalidReason || !inviteInfo) {
    return (
      <div className="admin-shell relative flex min-h-screen items-center justify-center bg-slate-950 px-4 py-12 text-slate-100">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at top, color-mix(in srgb, var(--admin-primary) 16%, transparent), transparent 55%)',
          }}
        />
        <Card variant="admin" padding="lg" className="relative z-10 w-full max-w-md text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-400/30 bg-amber-500/15 text-amber-300">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-white">Link Unavailable</h1>
          <p className="mt-2 text-sm text-slate-400">
            {inviteInvalidReason || 'This testimonial invitation link is no longer active.'}
          </p>
          <p className="mt-4 font-mono text-xs text-slate-500">
            You can safely close this browser tab.
          </p>
        </Card>
      </div>
    );
  }

  // Submitted Successfully Confirmation Screen
  if (submittedDone) {
    return (
      <div className="admin-shell relative flex min-h-screen items-center justify-center bg-slate-950 px-4 py-12 text-slate-100">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at top, color-mix(in srgb, var(--admin-primary) 16%, transparent), transparent 55%)',
          }}
        />

        <div className="relative z-10 w-full max-w-xl space-y-6">
          <Card variant="admin" padding="lg" className="text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-400/35 bg-emerald-500/15 text-emerald-400 shadow-lg shadow-emerald-500/10">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <h1 className="mt-4 text-2xl font-bold text-white">
              Thank You, {form.name.trim()}!
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Your {form.type} for{' '}
              <strong className="text-sky-300">{inviteInfo.ownerName}</strong> has been submitted
              successfully.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 font-mono text-xs font-medium text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              All done — you can safely close this tab now.
            </div>
          </Card>

          <div className="space-y-2">
            <p className="text-center font-mono text-[11px] uppercase tracking-wider text-slate-400">
              Your Submitted Card
            </p>
            {renderPreviewCard()}
          </div>
        </div>
      </div>
    );
  }

  // Main Public Feedback Form + Live Side-by-Side Preview Card
  const isBusy = isSubmitting || isUploadingAvatar;

  return (
    <div className="admin-shell relative min-h-screen bg-slate-950 px-4 py-8 text-slate-100 sm:px-6 lg:py-12">
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(circle at top, color-mix(in srgb, var(--admin-primary) 16%, transparent), transparent 55%)',
        }}
      />

      <div className="relative z-10 mx-auto max-w-5xl space-y-6">
        {/* Top Personalized Header */}
        <div className="flex flex-col items-start justify-between gap-4 border-b border-slate-800 pb-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3.5">
            {inviteInfo.ownerAvatar ? (
              <img
                src={inviteInfo.ownerAvatar}
                alt={inviteInfo.ownerName}
                className="h-12 w-12 rounded-2xl border border-sky-400/35 object-cover"
              />
            ) : (
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-sky-400/35 bg-sky-500/15 text-sky-400">
                <Terminal className="h-6 w-6" />
              </span>
            )}
            <div>
              <p className="font-mono text-xs text-sky-400">// TESTIMONIAL_INVITATION</p>
              <h1 className="text-xl font-bold text-white sm:text-2xl">
                Write a Recommendation or Feedback for {inviteInfo.ownerName}
              </h1>
              <p className="text-xs text-slate-400">{inviteInfo.ownerTitle}</p>
            </div>
          </div>
        </div>

        {/* 2-Column Layout: Form on Left + Live Preview Card on Right */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* LEFT: Client Submission Form */}
          <Card variant="admin" padding="lg" className="lg:col-span-7">
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <ErrorMessage
                message={error}
                fieldErrors={fieldErrors}
                onClose={() => setError(null)}
              />

              {/* Feedback Type Toggle */}
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">
                  Type of Submission <span className="text-rose-400">*</span>
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => setForm((p) => ({ ...p, type: 'recommendation' }))}
                    className={`flex items-center justify-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition ${
                      form.type === 'recommendation'
                        ? 'border-sky-400 bg-sky-500/20 text-sky-200 ring-1 ring-sky-400/40'
                        : 'border-slate-800 bg-slate-950/70 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                    }`}
                  >
                    <Sparkles className="h-4 w-4" />
                    Recommendation
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => setForm((p) => ({ ...p, type: 'feedback' }))}
                    className={`flex items-center justify-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition ${
                      form.type === 'feedback'
                        ? 'border-sky-400 bg-sky-500/20 text-sky-200 ring-1 ring-sky-400/40'
                        : 'border-slate-800 bg-slate-950/70 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                    }`}
                  >
                    <MessageSquareHeart className="h-4 w-4" />
                    Feedback
                  </button>
                </div>
              </div>

              <Input
                label="Your Full Name"
                required
                placeholder="e.g. Maya Chen"
                value={form.name}
                readOnly={isSubmitting}
                disabled={isSubmitting}
                error={fieldErrors.name}
                onChange={(e) => {
                  setForm((p) => ({ ...p, name: e.target.value }));
                  setFieldErrors((fe) => ({ ...fe, name: '' }));
                }}
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Your Role / Title"
                  required
                  placeholder="e.g. Engineering Manager / CTO"
                  value={form.role}
                  readOnly={isSubmitting}
                  disabled={isSubmitting}
                  error={fieldErrors.role}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, role: e.target.value }));
                    setFieldErrors((fe) => ({ ...fe, role: '' }));
                  }}
                />
                <Input
                  label="Company / Organization"
                  required
                  placeholder="e.g. Acme Tech"
                  value={form.company}
                  readOnly={isSubmitting}
                  disabled={isSubmitting}
                  error={fieldErrors.company}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, company: e.target.value }));
                    setFieldErrors((fe) => ({ ...fe, company: '' }));
                  }}
                />
              </div>

              {/* Profile Image Upload (Public, Validated, Prevents Submit While Uploading) */}
              <div className="space-y-2">
                <label className="block text-xs font-medium text-slate-300">
                  Profile Photo (Optional)
                </label>
                <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3">
                  {form.avatarUrl ? (
                    <div className="relative">
                      <img
                        src={form.avatarUrl}
                        alt="Uploaded profile"
                        className="h-12 w-12 rounded-full border border-slate-700 object-cover"
                      />
                      {!isBusy && (
                        <button
                          type="button"
                          onClick={() => setForm((p) => ({ ...p, avatarUrl: '' }))}
                          aria-label="Remove profile photo"
                          className="absolute -top-1 -right-1 rounded-full bg-slate-900 p-0.5 text-slate-300 ring-1 ring-slate-700 hover:bg-rose-500 hover:text-white"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="flex h-12 w-12 items-center justify-center rounded-full border border-dashed border-slate-700 bg-slate-900 font-mono text-xs text-slate-400">
                      {previewInitials}
                    </div>
                  )}

                  <div className="min-w-0 flex-1 space-y-1">
                    <input
                      ref={avatarInputRef}
                      type="file"
                      accept={ACCEPT_IMAGE_FILES}
                      disabled={isBusy}
                      onChange={handleAvatarChange}
                      className="hidden"
                    />
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={isBusy}
                      isLoading={isUploadingAvatar}
                      loadingText={`Uploading ${uploadProgress}%...`}
                      leftIcon={<UploadCloud className="h-4 w-4" />}
                      onClick={() => avatarInputRef.current?.click()}
                    >
                      {form.avatarUrl ? 'Replace Photo' : 'Upload Profile Photo'}
                    </Button>
                    <p className="font-mono text-[10px] text-slate-500">
                      PNG / GIF ≤ 5 MB · JPEG / WebP ≤ 3 MB
                    </p>
                  </div>
                </div>

                {isUploadingAvatar && (
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full bg-sky-400 transition-all duration-150"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                )}
              </div>

              <Textarea
                label={`Your ${form.type === 'feedback' ? 'Feedback' : 'Recommendation'}`}
                required
                rows={5}
                placeholder={`Share your experience working with ${inviteInfo.ownerName}...`}
                value={form.quote}
                readOnly={isSubmitting}
                disabled={isSubmitting}
                error={fieldErrors.quote}
                helperText={`${form.quote.length} / 1500 characters`}
                onChange={(e) => {
                  setForm((p) => ({ ...p, quote: e.target.value }));
                  setFieldErrors((fe) => ({ ...fe, quote: '' }));
                }}
              />

              <div className="flex items-center justify-end pt-2">
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  disabled={isBusy}
                  isLoading={isSubmitting}
                  loadingText="Submitting..."
                  leftIcon={<Send className="h-4 w-4" />}
                >
                  {isUploadingAvatar
                    ? 'Waiting for Photo Upload...'
                    : `Submit ${form.type === 'feedback' ? 'Feedback' : 'Recommendation'}`}
                </Button>
              </div>
            </form>
          </Card>

          {/* RIGHT: Sticky Live Testimonial Card Preview */}
          <div className="space-y-3 lg:sticky lg:top-8 lg:col-span-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                <span className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Live Card Preview
                </span>
              </div>
              <span className="font-mono text-[10px] text-slate-500">Updates as you type</span>
            </div>

            {renderPreviewCard()}
          </div>
        </div>
      </div>
    </div>
  );
};

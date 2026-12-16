'use client';

import React, { useEffect, useState } from 'react';
import {
  Mail,
  Plus,
  Save,
  Trash2,
  CheckCheck,
  Inbox,
  Clock,
  Reply,
  MailOpen,
  User,
} from 'lucide-react';
import { z } from 'zod';
import { usePortfolio } from '../../context/PortfolioContext';
import { ContactInfoData, ContactMessageItem } from '../../types';
import { api, ApiError } from '../../services/api';
import {
  Button,
  Card,
  ErrorMessage,
  Input,
  LoadingSpinner,
  SuccessMessage,
  Toggle,
} from '../ui';

const contactFormSchema = z.object({
  email: z.string().trim().email('Valid email required'),
  phone: z.string().trim().default(''),
  location: z.string().trim().min(2, 'Location is required'),
  availabilityText: z.string().trim().min(2, 'Availability text is required'),
  available: z.boolean(),
  responseTime: z.string().trim().default(''),
  socials: z
    .array(
      z.object({
        platform: z.string().trim().min(1),
        label: z.string().trim().min(1),
        url: z.string().trim().url('Must be a valid URL'),
      })
    )
    .default([]),
});

export const ContactManager: React.FC = () => {
  const { data, reloadPortfolio } = usePortfolio();
  const [tab, setTab] = useState<'settings' | 'inbox'>('settings');
  const [inboxFilter, setInboxFilter] = useState<'all' | 'unread' | 'read'>('all');
  const [form, setForm] = useState<ContactInfoData>(data.contact);
  const [messages, setMessages] = useState<ContactMessageItem[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(true);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    setForm(data.contact);
  }, [data.contact]);

  const fetchMessages = async () => {
    setLoadingMessages(true);
    try {
      const res = await api.get<{ success: boolean; data: ContactMessageItem[] }>(
        '/contact/messages'
      );
      setMessages(res.data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load messages.');
    } finally {
      setLoadingMessages(false);
    }
  };

  useEffect(() => {
    fetchMessages();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setError(null);
    setSuccess(null);
    setFieldErrors({});

    const cleanedSocials = (form.socials || []).filter(
      (s) => s.platform.trim() && s.label.trim() && s.url.trim()
    );
    const parsed = contactFormSchema.safeParse({ ...form, socials: cleanedSocials });

    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join('.') || 'form';
        if (!next[key]) next[key] = issue.message;
      }
      setFieldErrors(next);
      setError('Please fix the highlighted contact fields.');
      return;
    }

    setIsSubmitting(true);
    try {
      await api.put('/contact', parsed.data);
      await reloadPortfolio();
      setSuccess('Contact details updated.');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      } else {
        setError(err instanceof Error ? err.message : 'Save failed.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleRead = async (msg: ContactMessageItem) => {
    if (busyId) return;
    setBusyId(msg._id);
    try {
      await api.patch(`/contact/messages/${msg._id}/read`, { read: !msg.read });
      setMessages((prev) =>
        prev.map((m) => (m._id === msg._id ? { ...m, read: !m.read } : m))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update message.');
    } finally {
      setBusyId(null);
    }
  };

  const deleteMessage = async (msg: ContactMessageItem) => {
    if (busyId || !window.confirm(`Delete message from ${msg.name}?`)) return;
    setBusyId(msg._id);
    try {
      await api.delete(`/contact/messages/${msg._id}`);
      setMessages((prev) => prev.filter((m) => m._id !== msg._id));
      setSuccess('Message deleted.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete message.');
    } finally {
      setBusyId(null);
    }
  };

  const unreadCount = messages.filter((m) => !m.read).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-white">Contact &amp; Inbox</h1>
          <p className="text-sm text-slate-400">
            Update contact details &amp; social links or review incoming visitor messages.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 p-1">
          <button
            type="button"
            onClick={() => setTab('settings')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              tab === 'settings'
                ? 'bg-sky-500 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Mail className="h-3.5 w-3.5" />
            Contact Info
          </button>
          <button
            type="button"
            onClick={() => setTab('inbox')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              tab === 'inbox'
                ? 'bg-sky-500 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Inbox className="h-3.5 w-3.5" />
            Inbox
            {unreadCount > 0 && (
              <span className="rounded-full bg-rose-500 px-1.5 py-0.2 text-[10px] text-white">
                {unreadCount}
              </span>
            )}
          </button>
        </div>
      </div>

      <ErrorMessage message={error} fieldErrors={fieldErrors} onClose={() => setError(null)} />
      <SuccessMessage message={success} onClose={() => setSuccess(null)} />

      {tab === 'settings' ? (
        <form onSubmit={handleSave} className="space-y-5" noValidate>
          <Card variant="admin" padding="lg" className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Email Address"
                type="email"
                required
                value={form.email}
                readOnly={isSubmitting}
                disabled={isSubmitting}
                error={fieldErrors.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
              />
              <Input
                label="Phone Number"
                value={form.phone}
                readOnly={isSubmitting}
                disabled={isSubmitting}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Location"
                required
                value={form.location}
                readOnly={isSubmitting}
                disabled={isSubmitting}
                error={fieldErrors.location}
                onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
              />
              <Input
                label="Response Time Note"
                value={form.responseTime}
                readOnly={isSubmitting}
                disabled={isSubmitting}
                onChange={(e) => setForm((p) => ({ ...p, responseTime: e.target.value }))}
              />
            </div>

            <Input
              label="Availability Badge Text"
              required
              value={form.availabilityText}
              readOnly={isSubmitting}
              disabled={isSubmitting}
              error={fieldErrors.availabilityText}
              onChange={(e) => setForm((p) => ({ ...p, availabilityText: e.target.value }))}
            />

            <Toggle
              label="Currently Available"
              description="Shows pulsing green indicator when enabled"
              checked={form.available}
              disabled={isSubmitting}
              onChange={(val) => setForm((p) => ({ ...p, available: val }))}
            />

            {/* Social Links */}
            <div className="space-y-2.5 border-t border-slate-800 pt-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-300">Social Links</span>
                <Button
                  variant="secondary"
                  size="xs"
                  disabled={isSubmitting}
                  leftIcon={<Plus className="h-3.5 w-3.5" />}
                  onClick={() =>
                    setForm((p) => ({
                      ...p,
                      socials: [...(p.socials || []), { platform: 'github', label: '', url: '' }],
                    }))
                  }
                >
                  Add Link
                </Button>
              </div>

              {(form.socials || []).map((s, idx) => (
                <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                  <div className="sm:col-span-3">
                    <Input
                      placeholder="github / linkedin"
                      value={s.platform}
                      readOnly={isSubmitting}
                      disabled={isSubmitting}
                      onChange={(e) =>
                        setForm((p) => {
                          const next = [...p.socials];
                          next[idx] = { ...next[idx], platform: e.target.value };
                          return { ...p, socials: next };
                        })
                      }
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <Input
                      placeholder="Label (e.g. @alex)"
                      value={s.label}
                      readOnly={isSubmitting}
                      disabled={isSubmitting}
                      onChange={(e) =>
                        setForm((p) => {
                          const next = [...p.socials];
                          next[idx] = { ...next[idx], label: e.target.value };
                          return { ...p, socials: next };
                        })
                      }
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <Input
                      placeholder="https://..."
                      value={s.url}
                      readOnly={isSubmitting}
                      disabled={isSubmitting}
                      onChange={(e) =>
                        setForm((p) => {
                          const next = [...p.socials];
                          next[idx] = { ...next[idx], url: e.target.value };
                          return { ...p, socials: next };
                        })
                      }
                    />
                  </div>
                  <div className="flex items-center sm:col-span-1">
                    <Button
                      variant="danger"
                      size="sm"
                      disabled={isSubmitting}
                      onClick={() =>
                        setForm((p) => ({
                          ...p,
                          socials: p.socials.filter((_, i) => i !== idx),
                        }))
                      }
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <div className="flex justify-end">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={isSubmitting}
              loadingText="Saving..."
              leftIcon={<Save className="h-4 w-4" />}
            >
              Save Contact Details
            </Button>
          </div>
        </form>
      ) : (
        <div className="space-y-4">
          {/* Compact Inbox Summary & Filter Bar */}
          {!loadingMessages && messages.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/80 px-4 py-2.5">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Inbox className="h-4 w-4 text-sky-400" />
                <span>
                  <strong className="font-semibold text-white">{messages.length}</strong> total
                  {unreadCount > 0 ? (
                    <>
                      {' · '}
                      <strong className="font-semibold text-sky-400">{unreadCount} unread</strong>
                    </>
                  ) : (
                    ' · All caught up'
                  )}
                </span>
              </div>

              <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-950/60 p-0.5">
                {(
                  [
                    ['all', `All (${messages.length})`],
                    ['unread', `Unread (${unreadCount})`],
                    ['read', `Read (${messages.length - unreadCount})`],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setInboxFilter(key)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                      inboxFilter === key
                        ? 'bg-sky-500 text-slate-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {loadingMessages ? (
            <Card variant="admin" padding="lg" className="flex justify-center">
              <LoadingSpinner label="Loading messages..." />
            </Card>
          ) : messages.length === 0 ? (
            <Card variant="admin" padding="lg" className="flex flex-col items-center gap-2 py-12 text-center">
              <span className="admin-overview-icon-muted flex h-12 w-12 items-center justify-center rounded-2xl">
                <Inbox className="h-5 w-5" />
              </span>
              <p className="text-sm font-semibold text-white">Your inbox is empty</p>
              <p className="max-w-xs text-xs text-slate-400">
                Messages submitted through your portfolio contact form will appear here.
              </p>
            </Card>
          ) : (() => {
              const filteredMessages = messages.filter((m) =>
                inboxFilter === 'unread' ? !m.read : inboxFilter === 'read' ? m.read : true
              );

              if (filteredMessages.length === 0) {
                return (
                  <Card variant="admin" padding="lg" className="py-10 text-center text-sm text-slate-400">
                    No {inboxFilter} messages right now.
                  </Card>
                );
              }

              return filteredMessages.map((msg) => {
                const initials = msg.name
                  .trim()
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((w) => w[0])
                  .join('')
                  .toUpperCase();

                return (
                  <Card
                    key={msg._id}
                    variant="admin"
                    padding="none"
                    className={`admin-inbox-card overflow-hidden transition-colors ${
                      !msg.read ? 'admin-inbox-card-unread' : ''
                    }`}
                  >
                    {!msg.read && <div className="admin-overview-accent-bar h-0.5 w-full" />}

                    <div className="space-y-4 p-5">
                      {/* Header Row */}
                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                        <div className="flex min-w-0 items-start gap-3.5">
                          <div
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-mono text-xs font-bold ${
                              !msg.read ? 'admin-overview-icon' : 'admin-overview-icon-muted'
                            }`}
                          >
                            {initials || <User className="h-4 w-4" />}
                          </div>

                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-sm font-semibold text-white sm:text-base">
                                {msg.subject}
                              </h3>
                              <span
                                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wide ${
                                  !msg.read
                                    ? 'admin-overview-badge-primary'
                                    : 'admin-overview-badge-muted'
                                }`}
                              >
                                {!msg.read && (
                                  <span className="h-1.5 w-1.5 rounded-full bg-current" />
                                )}
                                {!msg.read ? 'Unread' : 'Read'}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                              <span className="font-medium text-slate-200">{msg.name}</span>
                              <a
                                href={`mailto:${msg.email}`}
                                className="admin-share-url inline-flex items-center gap-1 font-mono text-[11px] hover:underline"
                              >
                                <Mail className="h-3 w-3" />
                                {msg.email}
                              </a>
                              <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-400">
                                <Clock className="h-3 w-3" />
                                {new Date(msg.createdAt).toLocaleString(undefined, {
                                  month: 'short',
                                  day: 'numeric',
                                  year: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Message Body */}
                      <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-sm leading-relaxed whitespace-pre-wrap text-slate-200">
                        {msg.message}
                      </div>

                      {/* Footer Actions */}
                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
                        <a
                          href={`mailto:${msg.email}?subject=${encodeURIComponent(`Re: ${msg.subject}`)}`}
                          className="inline-flex"
                        >
                          <Button
                            variant="outline"
                            size="xs"
                            leftIcon={<Reply className="h-3.5 w-3.5" />}
                          >
                            Reply via Email
                          </Button>
                        </a>

                        <div className="flex items-center gap-1.5">
                          <Button
                            variant="secondary"
                            size="xs"
                            disabled={Boolean(busyId)}
                            leftIcon={
                              msg.read ? (
                                <MailOpen className="h-3.5 w-3.5" />
                              ) : (
                                <CheckCheck className="h-3.5 w-3.5" />
                              )
                            }
                            onClick={() => toggleRead(msg)}
                          >
                            {msg.read ? 'Mark Unread' : 'Mark Read'}
                          </Button>
                          <Button
                            variant="danger"
                            size="xs"
                            isLoading={busyId === msg._id}
                            disabled={Boolean(busyId)}
                            leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                            onClick={() => deleteMessage(msg)}
                          >
                            Delete
                          </Button>
                        </div>
                      </div>
                    </div>
                  </Card>
                );
              });
            })()}
        </div>
      )}
    </div>
  );
};

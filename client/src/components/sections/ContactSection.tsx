import React, { useState } from 'react';
import { z } from 'zod';
import {
  Mail,
  Clock,
  Send,
  ExternalLink,
  Github,
  Linkedin,
  Twitter,
  Globe,
  Copy,
  Check,
} from 'lucide-react';
import { ContactInfoData } from '../../types';
import { api, ApiError } from '../../services/api';
import { Button, Card, ErrorMessage, Input, SuccessMessage, Textarea } from '../ui';

const messageFormSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name (at least 2 characters)'),
  email: z.string().trim().email('Please enter a valid email address'),
  subject: z.string().trim().min(3, 'Subject must be at least 3 characters'),
  message: z.string().trim().min(10, 'Message must be at least 10 characters'),
});

interface ContactSectionProps {
  contact: ContactInfoData;
}

const WhatsAppIcon: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M12.03 2C6.51 2 2.02 6.48 2.02 12c0 1.97.57 3.89 1.66 5.53L2 22l4.61-1.61A9.96 9.96 0 0 0 12.03 22C17.55 22 22 17.52 22 12S17.55 2 12.03 2Zm5.82 14.13c-.24.68-1.42 1.31-1.97 1.39-.51.08-1.16.11-1.87-.12-.43-.14-.99-.32-1.7-.63-2.99-1.29-4.94-4.32-5.09-4.52-.15-.2-1.21-1.61-1.21-3.07 0-1.46.77-2.18 1.04-2.48.27-.3.6-.37.8-.37.2 0 .4 0 .57.01.18.01.43-.07.67.51.25.6.85 2.07.92 2.22.08.15.13.33.02.53-.1.2-.15.33-.3.5-.15.18-.32.4-.45.53-.15.15-.31.31-.13.61.18.3.79 1.31 1.7 2.12 1.17 1.04 2.15 1.37 2.45 1.52.3.15.48.13.66-.08.18-.2.76-.89.96-1.19.2-.3.4-.25.67-.15.27.1 1.74.82 2.04.97.3.15.5.22.57.35.08.13.08.73-.17 1.41Z" />
  </svg>
);

const socialIcon = (platform: string) => {
  const lower = platform.toLowerCase();
  if (lower.includes('git')) return <Github className="h-4 w-4" />;
  if (lower.includes('linked')) return <Linkedin className="h-4 w-4" />;
  if (lower.includes('twit') || lower === 'x') return <Twitter className="h-4 w-4" />;
  return <Globe className="h-4 w-4" />;
};

function buildWhatsAppUrl(phone: string): string {
  const digits = phone.replace(/[^\d]/g, '');
  return digits ? `https://wa.me/${digits}` : '#';
}

export const ContactSection: React.FC<ContactSectionProps> = ({ contact }) => {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [success, setSuccess] = useState<string | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const visibleSocials = (contact.socials || []).filter(
    (s) => s.platform.toLowerCase() !== 'globe'
  );

  const handleCopyEmail = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(contact.email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // Ignore clipboard errors
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setError(null);
    setSuccess(null);
    setFieldErrors({});

    const parsed = messageFormSchema.safeParse(form);
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || 'form');
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setFieldErrors(nextErrors);
      setError('Please check the highlighted input fields.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await api.post<{ success: boolean; message: string }>(
        '/contact/messages',
        parsed.data
      );
      setSuccess(res.message || 'Message sent successfully!');
      setForm({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      } else {
        setError(err instanceof Error ? err.message : 'Failed to send message.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Section Header */}
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-white/10 pb-3.5">
        <div>
          <p className="font-mono text-xs terminal-accent-text">// DIRECT_CHANNEL</p>
          <h2 className="mt-0.5 text-xl font-bold sm:text-2xl">Get in Touch</h2>
        </div>
        {contact.responseTime && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 font-mono text-[11px] opacity-80">
            <Clock className="h-3.5 w-3.5 terminal-accent-text" />
            {contact.responseTime}
          </span>
        )}
      </div>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Direct Channels & Socials */}
        <div className="flex flex-col gap-4 lg:col-span-5">
          {/* Email Channel Card */}
          <a
            href={`mailto:${contact.email}`}
            className="group flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.035] p-4 backdrop-blur-sm transition hover:-translate-y-0.5 hover:border-white/25 hover:bg-white/[0.07]"
          >
            <div className="flex min-w-0 items-center gap-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.06] terminal-accent-text">
                <Mail className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="font-mono text-[10px] tracking-wider uppercase opacity-60">Email</p>
                <p className="truncate font-mono text-xs font-medium sm:text-sm">
                  {contact.email}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCopyEmail}
              title="Copy email address"
              aria-label="Copy email address"
              className="shrink-0 rounded-lg border border-white/10 bg-white/[0.05] p-2 opacity-75 transition hover:border-white/25 hover:bg-white/15 hover:opacity-100"
            >
              {copiedEmail ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </button>
          </a>

          {/* WhatsApp Direct Chat Card */}
          {contact.phone && (
            <a
              href={buildWhatsAppUrl(contact.phone)}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.035] p-4 backdrop-blur-sm transition hover:-translate-y-0.5 hover:border-emerald-400/40 hover:bg-emerald-500/[0.07]"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-400/25 bg-emerald-500/15 text-[#25D366]">
                  <WhatsAppIcon className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="font-mono text-[10px] tracking-wider uppercase opacity-60">
                    WhatsApp
                  </p>
                  <p className="truncate font-mono text-xs font-medium sm:text-sm">
                    {contact.phone}
                  </p>
                </div>
              </div>

              <ExternalLink className="h-4 w-4 shrink-0 opacity-50 transition group-hover:text-emerald-400 group-hover:opacity-100" />
            </a>
          )}

          {/* Social Profiles Card */}
          {visibleSocials.length > 0 && (
            <Card variant="terminal" padding="md" className="flex-1 space-y-3">
              <p className="font-mono text-[11px] tracking-wider uppercase opacity-60">
                // SOCIAL_PROFILES
              </p>
              <div className="space-y-2">
                {visibleSocials.map((s, idx) => (
                  <a
                    key={`${s.platform}-${idx}`}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2.5 font-mono text-xs transition hover:border-white/25 hover:bg-white/10"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="shrink-0 terminal-accent-text">
                        {socialIcon(s.platform)}
                      </span>
                      <span className="truncate">{s.label}</span>
                    </div>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-50 transition group-hover:opacity-100" />
                  </a>
                ))}
              </div>
            </Card>
          )}
        </div>

        {/* Right Column: Interactive Message Form */}
        <div className="lg:col-span-7">
          <Card variant="terminal" padding="lg">
            <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
              <span className="font-mono text-xs font-semibold terminal-accent-text">
                $ ./contact --send
              </span>
              <span className="font-mono text-[11px] opacity-60">Direct Inbox</span>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <ErrorMessage
                message={error}
                fieldErrors={fieldErrors}
                onClose={() => setError(null)}
              />
              <SuccessMessage message={success} onClose={() => setSuccess(null)} />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Your Name"
                  required
                  placeholder="Jane Doe"
                  value={form.name}
                  readOnly={isSubmitting}
                  disabled={isSubmitting}
                  error={fieldErrors.name}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, name: e.target.value }));
                    setFieldErrors((fe) => ({ ...fe, name: '' }));
                  }}
                />
                <Input
                  label="Email Address"
                  type="email"
                  required
                  placeholder="jane@company.com"
                  value={form.email}
                  readOnly={isSubmitting}
                  disabled={isSubmitting}
                  error={fieldErrors.email}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, email: e.target.value }));
                    setFieldErrors((fe) => ({ ...fe, email: '' }));
                  }}
                />
              </div>

              <Input
                label="Subject"
                required
                placeholder="Project Inquiry / Opportunity / Collaboration"
                value={form.subject}
                readOnly={isSubmitting}
                disabled={isSubmitting}
                error={fieldErrors.subject}
                onChange={(e) => {
                  setForm((p) => ({ ...p, subject: e.target.value }));
                  setFieldErrors((fe) => ({ ...fe, subject: '' }));
                }}
              />

              <Textarea
                label="Message"
                required
                rows={5}
                placeholder="Tell me about what you're building, timelines, or how we can collaborate..."
                value={form.message}
                readOnly={isSubmitting}
                disabled={isSubmitting}
                error={fieldErrors.message}
                onChange={(e) => {
                  setForm((p) => ({ ...p, message: e.target.value }));
                  setFieldErrors((fe) => ({ ...fe, message: '' }));
                }}
              />

              <div className="flex justify-end pt-1">
                <Button
                  type="submit"
                  variant="accent"
                  size="md"
                  isLoading={isSubmitting}
                  loadingText="Transmitting..."
                  leftIcon={<Send className="h-4 w-4" />}
                >
                  Send Message
                </Button>
              </div>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
};

'use client';

import React, { useEffect, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  ArrowUp,
  ArrowDown,
  Link2,
  Copy,
  Check,
  ExternalLink,
  Share2,
} from 'lucide-react';
import { z } from 'zod';
import { usePortfolio } from '../../context/PortfolioContext';
import { TestimonialInviteItem, TestimonialItem, TestimonialType } from '../../types';
import { api, ApiError } from '../../services/api';
import {
  Button,
  Card,
  ErrorMessage,
  Input,
  LoadingSpinner,
  MediaUploader,
  Modal,
  Select,
  SuccessMessage,
  Textarea,
} from '../ui';

const testimonialSchema = z.object({
  name: z.string().trim().min(2, 'Author name is required'),
  role: z.string().trim().min(2, 'Role is required'),
  company: z.string().trim().min(1, 'Company is required'),
  quote: z.string().trim().min(10, 'Quote must be at least 10 characters'),
  type: z.enum(['recommendation', 'feedback']).default('recommendation'),
  avatarUrl: z.string().trim().default(''),
});

interface TestDraft {
  name: string;
  role: string;
  company: string;
  quote: string;
  type: TestimonialType;
  avatarUrl: string;
}

const emptyDraft = (): TestDraft => ({
  name: '',
  role: '',
  company: '',
  quote: '',
  type: 'recommendation',
  avatarUrl: '',
});

export const TestimonialsManager: React.FC = () => {
  const { data, reloadPortfolio } = usePortfolio();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<TestDraft>(emptyDraft);

  // Shareable Invite Links state
  const [invites, setInvites] = useState<TestimonialInviteItem[]>([]);
  const [loadingInvites, setLoadingInvites] = useState(true);
  const [isGeneratingLink, setIsGeneratingLink] = useState(false);
  const [busyInviteId, setBusyInviteId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [success, setSuccess] = useState<string | null>(null);

  const fetchInvites = async () => {
    setLoadingInvites(true);
    try {
      const res = await api.get<{ success: boolean; data: TestimonialInviteItem[] }>(
        '/testimonials/invites'
      );
      setInvites(res.data || []);
    } catch {
      // Non-critical initial load
    } finally {
      setLoadingInvites(false);
    }
  };

  useEffect(() => {
    fetchInvites();
  }, []);

  const buildShareUrl = (token: string) => `${window.location.origin}/testimonial/${token}`;

  const handleGenerateInvite = async () => {
    if (isGeneratingLink) return;
    setError(null);
    setSuccess(null);
    setIsGeneratingLink(true);
    try {
      const res = await api.post<{
        success: boolean;
        message: string;
        data: TestimonialInviteItem;
      }>('/testimonials/invites', {
        label: 'Shareable Testimonial Link',
        maxUses: 0,
      });
      if (res.data) {
        setInvites((prev) => [res.data, ...prev]);
        const url = buildShareUrl(res.data.token);
        try {
          await navigator.clipboard.writeText(url);
          setCopiedId(res.data._id);
          window.setTimeout(() => setCopiedId(null), 2500);
          setSuccess('Shareable testimonial link generated and copied to clipboard!');
        } catch {
          setSuccess('Shareable testimonial link generated!');
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate shareable link.');
    } finally {
      setIsGeneratingLink(false);
    }
  };

  const handleCopyInvite = async (inv: TestimonialInviteItem) => {
    try {
      await navigator.clipboard.writeText(buildShareUrl(inv.token));
      setCopiedId(inv._id);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setError('Could not copy URL to clipboard.');
    }
  };

  const handleDeleteInvite = async (inv: TestimonialInviteItem) => {
    if (busyInviteId) return;
    setBusyInviteId(inv._id);
    setError(null);
    try {
      await api.delete(`/testimonials/invites/${inv._id}`);
      setInvites((prev) => prev.filter((item) => item._id !== inv._id));
      setSuccess('Invite link revoked.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to revoke invite link.');
    } finally {
      setBusyInviteId(null);
    }
  };

  const openCreate = () => {
    setEditingId(null);
    setDraft(emptyDraft());
    setModalError(null);
    setFieldErrors({});
    setModalOpen(true);
  };

  const openEdit = (item: TestimonialItem) => {
    setEditingId(item._id);
    setDraft({
      name: item.name,
      role: item.role,
      company: item.company,
      quote: item.quote,
      type: item.type || 'recommendation',
      avatarUrl: item.avatarUrl || '',
    });
    setModalError(null);
    setFieldErrors({});
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setModalError(null);
    setFieldErrors({});

    const parsed = testimonialSchema.safeParse(draft);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || 'form');
        if (!next[key]) next[key] = issue.message;
      }
      setFieldErrors(next);
      setModalError('Please fix the highlighted testimonial fields.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingId) {
        await api.put(`/testimonials/${editingId}`, parsed.data);
        setSuccess('Testimonial updated.');
      } else {
        await api.post('/testimonials', parsed.data);
        setSuccess('Testimonial created.');
      }
      await reloadPortfolio();
      setModalOpen(false);
    } catch (err) {
      if (err instanceof ApiError) {
        setModalError(err.message);
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      } else {
        setModalError(err instanceof Error ? err.message : 'Save failed.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (item: TestimonialItem) => {
    if (busyId || !window.confirm(`Delete testimonial from "${item.name}"?`)) return;
    setBusyId(item._id);
    setError(null);
    try {
      await api.delete(`/testimonials/${item._id}`);
      await reloadPortfolio();
      setSuccess('Testimonial deleted.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= data.testimonials.length || busyId) return;
    const ordered = [...data.testimonials];
    const [moved] = ordered.splice(index, 1);
    ordered.splice(target, 0, moved);

    setBusyId(moved._id);
    try {
      await api.patch('/testimonials/reorder', { ids: ordered.map((t) => t._id) });
      await reloadPortfolio();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reorder failed.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-white">Testimonials (`./testimonials`)</h1>
          <p className="text-sm text-slate-400">
            Generate shareable feedback links for clients or managers, or manage testimonials directly.
          </p>
        </div>
        <Button variant="primary" leftIcon={<Plus className="h-4 w-4" />} onClick={openCreate}>
          Add Manually
        </Button>
      </div>

      <ErrorMessage message={error} onClose={() => setError(null)} />
      <SuccessMessage message={success} onClose={() => setSuccess(null)} />

      {/* Shareable Testimonial Link Generator Card */}
      <Card variant="admin" padding="lg" className="space-y-4">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <span className="admin-overview-icon mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
              <Share2 className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-white">Shareable Testimonial Link</h2>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                Generate a public URL for clients or managers to submit a recommendation or
                feedback directly — no login required.
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="primary"
            size="md"
            className="shrink-0"
            isLoading={isGeneratingLink}
            loadingText="Generating..."
            leftIcon={<Link2 className="h-4 w-4" />}
            onClick={handleGenerateInvite}
          >
            Generate Link
          </Button>
        </div>

        {/* Generated URL Component */}
        {loadingInvites ? (
          <div className="border-t border-slate-800 pt-3">
            <LoadingSpinner size="sm" label="Loading generated links..." />
          </div>
        ) : invites.length > 0 ? (
          <div className="space-y-2.5 border-t border-slate-800 pt-4">
            {invites.map((inv) => {
              const url = buildShareUrl(inv.token);
              const exhausted = inv.maxUses > 0 && inv.usedCount >= inv.maxUses;
              const isOpen = inv.active && !exhausted;

              return (
                <div
                  key={inv._id}
                  className={`flex flex-col justify-between gap-3 rounded-xl border px-3.5 py-2.5 sm:flex-row sm:items-center ${
                    isOpen
                      ? 'border-slate-700/90 bg-slate-950/75'
                      : 'border-slate-800 bg-slate-950/40 opacity-70'
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <span className="admin-overview-icon flex h-7 w-7 shrink-0 items-center justify-center rounded-lg">
                      <Link2 className="h-3.5 w-3.5" />
                    </span>
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="admin-share-url truncate font-mono text-xs font-medium select-all hover:underline"
                      title={url}
                    >
                      {url}
                    </a>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <Button
                      variant="secondary"
                      size="xs"
                      leftIcon={
                        copiedId === inv._id ? (
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )
                      }
                      onClick={() => handleCopyInvite(inv)}
                    >
                      {copiedId === inv._id ? 'Copied!' : 'Copy URL'}
                    </Button>

                    {isOpen && (
                      <a href={url} target="_blank" rel="noopener noreferrer">
                        <Button
                          variant="outline"
                          size="xs"
                          leftIcon={<ExternalLink className="h-3.5 w-3.5" />}
                        >
                          Open
                        </Button>
                      </a>
                    )}

                    <Button
                      variant="danger"
                      size="xs"
                      isLoading={busyInviteId === inv._id}
                      disabled={Boolean(busyInviteId)}
                      onClick={() => handleDeleteInvite(inv)}
                      title="Revoke / Delete Link"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : null}
      </Card>

      {/* Submitted Testimonials List */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {data.testimonials.map((item, idx) => (
          <Card key={item._id} variant="admin" padding="md" className="flex flex-col">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                {item.avatarUrl ? (
                  <img
                    src={item.avatarUrl}
                    alt={item.name}
                    className="h-10 w-10 rounded-full object-cover"
                  />
                ) : (
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-800 font-mono text-xs text-sky-400">
                    {item.name.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div>
                  <h3 className="text-sm font-semibold text-white">{item.name}</h3>
                  <p className="text-xs text-slate-400">
                    {item.role} · {item.company}
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded-full border border-sky-400/30 bg-sky-500/15 px-2.5 py-0.5 font-mono text-[10px] capitalize text-sky-300">
                {item.type === 'feedback' ? 'Feedback' : 'Recommendation'}
              </span>
            </div>

            <p className="mt-3 flex-1 text-xs leading-relaxed text-slate-300">
              &ldquo;{item.quote}&rdquo;
            </p>

            <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-3">
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="xs"
                  disabled={idx === 0 || Boolean(busyId)}
                  onClick={() => handleMove(idx, -1)}
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="xs"
                  disabled={idx === data.testimonials.length - 1 || Boolean(busyId)}
                  onClick={() => handleMove(idx, 1)}
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </Button>
              </div>
              <div className="flex items-center gap-1.5">
                <Button
                  variant="secondary"
                  size="xs"
                  leftIcon={<Pencil className="h-3 w-3" />}
                  onClick={() => openEdit(item)}
                >
                  Edit
                </Button>
                <Button
                  variant="danger"
                  size="xs"
                  isLoading={busyId === item._id}
                  disabled={Boolean(busyId)}
                  leftIcon={<Trash2 className="h-3 w-3" />}
                  onClick={() => handleDelete(item)}
                >
                  Delete
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Manual Create / Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        preventClose={isSubmitting}
        title={editingId ? 'Edit Testimonial' : 'Add Testimonial Manually'}
        subtitle="Add or update a recommendation or feedback entry directly in your portfolio"
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4" noValidate>
          <ErrorMessage
            message={modalError}
            fieldErrors={fieldErrors}
            onClose={() => setModalError(null)}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Input
              label="Author Name"
              required
              placeholder="e.g. Maya Chen"
              value={draft.name}
              readOnly={isSubmitting}
              disabled={isSubmitting}
              error={fieldErrors.name}
              onChange={(e) => {
                setDraft((p) => ({ ...p, name: e.target.value }));
                setFieldErrors((fe) => ({ ...fe, name: '' }));
              }}
            />
            <Input
              label="Role"
              required
              placeholder="e.g. Engineering Manager"
              value={draft.role}
              readOnly={isSubmitting}
              disabled={isSubmitting}
              error={fieldErrors.role}
              onChange={(e) => {
                setDraft((p) => ({ ...p, role: e.target.value }));
                setFieldErrors((fe) => ({ ...fe, role: '' }));
              }}
            />
            <Input
              label="Company"
              required
              placeholder="e.g. Acme Labs"
              value={draft.company}
              readOnly={isSubmitting}
              disabled={isSubmitting}
              error={fieldErrors.company}
              onChange={(e) => {
                setDraft((p) => ({ ...p, company: e.target.value }));
                setFieldErrors((fe) => ({ ...fe, company: '' }));
              }}
            />
          </div>

          <Select
            label="Feedback Type"
            value={draft.type}
            disabled={isSubmitting}
            onChange={(e) =>
              setDraft((p) => ({ ...p, type: e.target.value as TestimonialType }))
            }
            options={[
              { label: 'Recommendation', value: 'recommendation' },
              { label: 'Feedback', value: 'feedback' },
            ]}
          />

          <Textarea
            label="Recommendation / Feedback"
            required
            rows={4}
            placeholder="Write the recommendation or client feedback..."
            value={draft.quote}
            readOnly={isSubmitting}
            disabled={isSubmitting}
            error={fieldErrors.quote}
            onChange={(e) => {
              setDraft((p) => ({ ...p, quote: e.target.value }));
              setFieldErrors((fe) => ({ ...fe, quote: '' }));
            }}
          />

          <MediaUploader
            label="Author Avatar (Optional)"
            accept="image"
            value={draft.avatarUrl}
            disabled={isSubmitting}
            folder="terminal-portfolio/testimonials"
            onChange={(url) => setDraft((p) => ({ ...p, avatarUrl: url }))}
          />

          <div className="flex justify-end gap-2.5 border-t border-slate-800 pt-4">
            <Button variant="ghost" disabled={isSubmitting} onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              isLoading={isSubmitting}
              loadingText="Saving..."
            >
              {editingId ? 'Save Changes' : 'Add Testimonial'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

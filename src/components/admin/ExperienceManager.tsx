'use client';

import React, { useState } from 'react';
import { Plus, Pencil, Trash2, ArrowUp, ArrowDown, Briefcase } from 'lucide-react';
import { z } from 'zod';
import { usePortfolio } from '../../context/PortfolioContext';
import { ExperienceItem } from '../../types';
import { api, ApiError } from '../../services/api';
import {
  Button,
  Card,
  ErrorMessage,
  Input,
  Modal,
  RichTextEditor,
  SuccessMessage,
  Textarea,
  Toggle,
} from '../ui';

const expSchema = z.object({
  role: z.string().trim().min(2, 'Role title is required'),
  company: z.string().trim().min(2, 'Company name is required'),
  location: z.string().trim().default('Remote'),
  startDate: z.string().trim().min(2, 'Start date is required'),
  endDate: z.string().trim().default(''),
  current: z.boolean().default(false),
  description: z.string().trim().min(10, 'Role description is required'),
  highlights: z.array(z.string().trim().min(1)).default([]),
  techStack: z.array(z.string().trim().min(1)).default([]),
});

interface ExpDraft {
  role: string;
  company: string;
  location: string;
  startDate: string;
  endDate: string;
  current: boolean;
  description: string;
  highlightsText: string;
  techStackText: string;
}

const emptyDraft = (): ExpDraft => ({
  role: '',
  company: '',
  location: 'Remote',
  startDate: '',
  endDate: '',
  current: false,
  description: '<p></p>',
  highlightsText: '',
  techStackText: '',
});

export const ExperienceManager: React.FC = () => {
  const { data, reloadPortfolio } = usePortfolio();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<ExpDraft>(emptyDraft);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [success, setSuccess] = useState<string | null>(null);

  const openCreate = () => {
    setEditingId(null);
    setDraft(emptyDraft());
    setModalError(null);
    setFieldErrors({});
    setModalOpen(true);
  };

  const openEdit = (item: ExperienceItem) => {
    setEditingId(item._id);
    setDraft({
      role: item.role,
      company: item.company,
      location: item.location || '',
      startDate: item.startDate,
      endDate: item.endDate || '',
      current: item.current,
      description: item.description,
      highlightsText: (item.highlights || []).join('\n'),
      techStackText: (item.techStack || []).join(', '),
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

    const payload = {
      role: draft.role,
      company: draft.company,
      location: draft.location,
      startDate: draft.startDate,
      endDate: draft.current ? 'Present' : draft.endDate,
      current: draft.current,
      description: draft.description,
      highlights: draft.highlightsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      techStack: draft.techStackText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    };

    const parsed = expSchema.safeParse(payload);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || 'form');
        if (!next[key]) next[key] = issue.message;
      }
      setFieldErrors(next);
      setModalError('Please fix the highlighted fields.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingId) {
        await api.put(`/experiences/${editingId}`, parsed.data);
        setSuccess(`Updated "${parsed.data.role}" at ${parsed.data.company}.`);
      } else {
        await api.post('/experiences', parsed.data);
        setSuccess(`Added "${parsed.data.role}" at ${parsed.data.company}.`);
      }
      await reloadPortfolio();
      setModalOpen(false);
    } catch (err) {
      if (err instanceof ApiError) {
        setModalError(err.message);
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      } else {
        setModalError(err instanceof Error ? err.message : 'Failed to save experience.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (item: ExperienceItem) => {
    if (busyId || !window.confirm(`Delete "${item.role} at ${item.company}"?`)) return;
    setBusyId(item._id);
    setError(null);
    try {
      await api.delete(`/experiences/${item._id}`);
      await reloadPortfolio();
      setSuccess('Experience entry deleted.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete entry.');
    } finally {
      setBusyId(null);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= data.experiences.length || busyId) return;
    const ordered = [...data.experiences];
    const [moved] = ordered.splice(index, 1);
    ordered.splice(target, 0, moved);

    setBusyId(moved._id);
    try {
      await api.patch('/experiences/reorder', { ids: ordered.map((e) => e._id) });
      await reloadPortfolio();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reorder.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-white">Experience (`experience.log`)</h1>
          <p className="text-sm text-slate-400">
            Manage roles, timelines, and formatted impact notes with the rich text editor.
          </p>
        </div>
        <Button variant="primary" leftIcon={<Plus className="h-4 w-4" />} onClick={openCreate}>
          Add Experience
        </Button>
      </div>

      <ErrorMessage message={error} onClose={() => setError(null)} />
      <SuccessMessage message={success} onClose={() => setSuccess(null)} />

      <div className="space-y-3">
        {data.experiences.map((item, idx) => (
          <Card key={item._id} variant="admin" padding="md">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-500/10 text-sky-400 ring-1 ring-sky-400/25">
                  <Briefcase className="h-4 w-4" />
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-white">{item.role}</h3>
                    {item.current && (
                      <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                        Current
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400">
                    {item.company} · {item.location} ·{' '}
                    <span className="font-mono text-slate-300">
                      {item.startDate} — {item.current ? 'Present' : item.endDate}
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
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
                  disabled={idx === data.experiences.length - 1 || Boolean(busyId)}
                  onClick={() => handleMove(idx, 1)}
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="secondary"
                  size="xs"
                  disabled={Boolean(busyId)}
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

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        preventClose={isSubmitting}
        title={editingId ? 'Edit Experience' : 'Add Experience'}
        size="xl"
      >
        <form onSubmit={handleSave} className="space-y-4" noValidate>
          <ErrorMessage
            message={modalError}
            fieldErrors={fieldErrors}
            onClose={() => setModalError(null)}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Role / Job Title"
              required
              value={draft.role}
              readOnly={isSubmitting}
              disabled={isSubmitting}
              error={fieldErrors.role}
              onChange={(e) => setDraft((p) => ({ ...p, role: e.target.value }))}
            />
            <Input
              label="Company"
              required
              value={draft.company}
              readOnly={isSubmitting}
              disabled={isSubmitting}
              error={fieldErrors.company}
              onChange={(e) => setDraft((p) => ({ ...p, company: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Input
              label="Location"
              value={draft.location}
              readOnly={isSubmitting}
              disabled={isSubmitting}
              onChange={(e) => setDraft((p) => ({ ...p, location: e.target.value }))}
            />
            <Input
              label="Start Date"
              required
              placeholder="Jan 2024"
              value={draft.startDate}
              readOnly={isSubmitting}
              disabled={isSubmitting}
              error={fieldErrors.startDate}
              onChange={(e) => setDraft((p) => ({ ...p, startDate: e.target.value }))}
            />
            <Input
              label="End Date"
              placeholder="Present"
              value={draft.current ? 'Present' : draft.endDate}
              readOnly={isSubmitting || draft.current}
              disabled={isSubmitting || draft.current}
              onChange={(e) => setDraft((p) => ({ ...p, endDate: e.target.value }))}
            />
          </div>

          <Toggle
            label="I currently work here"
            checked={draft.current}
            disabled={isSubmitting}
            onChange={(val) => setDraft((p) => ({ ...p, current: val }))}
          />

          <RichTextEditor
            label="Role Impact & Description"
            required
            value={draft.description}
            readOnly={isSubmitting}
            error={fieldErrors.description}
            onChange={(html) => setDraft((p) => ({ ...p, description: html }))}
          />

          <Textarea
            label="Key Highlights (one per line)"
            rows={3}
            placeholder="Reduced latency by 45%&#10;Led migration to TypeScript & React 19"
            value={draft.highlightsText}
            readOnly={isSubmitting}
            disabled={isSubmitting}
            onChange={(e) => setDraft((p) => ({ ...p, highlightsText: e.target.value }))}
          />

          <Input
            label="Tech Stack (comma-separated)"
            placeholder="React 19, TypeScript, Express, MongoDB"
            value={draft.techStackText}
            readOnly={isSubmitting}
            disabled={isSubmitting}
            onChange={(e) => setDraft((p) => ({ ...p, techStackText: e.target.value }))}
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
              {editingId ? 'Save Changes' : 'Add Role'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

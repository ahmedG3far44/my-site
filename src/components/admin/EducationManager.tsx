'use client';

import React, { useState } from 'react';
import { Plus, Pencil, Trash2, ArrowUp, ArrowDown, GraduationCap } from 'lucide-react';
import { z } from 'zod';
import { usePortfolio } from '../../context/PortfolioContext';
import { EducationItem } from '../../types';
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
} from '../ui';

const eduSchema = z.object({
  degree: z.string().trim().min(2, 'Degree or credential is required'),
  institution: z.string().trim().min(2, 'Institution is required'),
  location: z.string().trim().default(''),
  startDate: z.string().trim().min(2, 'Start date is required'),
  endDate: z.string().trim().min(2, 'End date is required'),
  description: z.string().trim().default(''),
  highlights: z.array(z.string().trim().min(1)).default([]),
});

interface EduDraft {
  degree: string;
  institution: string;
  location: string;
  startDate: string;
  endDate: string;
  description: string;
  highlightsText: string;
}

const emptyDraft = (): EduDraft => ({
  degree: '',
  institution: '',
  location: '',
  startDate: '',
  endDate: '',
  description: '<p></p>',
  highlightsText: '',
});

export const EducationManager: React.FC = () => {
  const { data, reloadPortfolio } = usePortfolio();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<EduDraft>(emptyDraft);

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

  const openEdit = (item: EducationItem) => {
    setEditingId(item._id);
    setDraft({
      degree: item.degree,
      institution: item.institution,
      location: item.location || '',
      startDate: item.startDate,
      endDate: item.endDate,
      description: item.description || '<p></p>',
      highlightsText: (item.highlights || []).join('\n'),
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

    const parsed = eduSchema.safeParse({
      ...draft,
      highlights: draft.highlightsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
    });

    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || 'form');
        if (!next[key]) next[key] = issue.message;
      }
      setFieldErrors(next);
      setModalError('Please fix the highlighted education fields.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingId) {
        await api.put(`/education/${editingId}`, parsed.data);
        setSuccess('Education entry updated.');
      } else {
        await api.post('/education', parsed.data);
        setSuccess('Education entry added.');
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

  const handleDelete = async (item: EducationItem) => {
    if (busyId || !window.confirm(`Delete "${item.degree}"?`)) return;
    setBusyId(item._id);
    setError(null);
    try {
      await api.delete(`/education/${item._id}`);
      await reloadPortfolio();
      setSuccess('Education entry deleted.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= data.education.length || busyId) return;
    const ordered = [...data.education];
    const [moved] = ordered.splice(index, 1);
    ordered.splice(target, 0, moved);

    setBusyId(moved._id);
    try {
      await api.patch('/education/reorder', { ids: ordered.map((e) => e._id) });
      await reloadPortfolio();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reorder failed.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-white">Education (`credentials.txt`)</h1>
          <p className="text-sm text-slate-400">
            Manage degrees, certifications, honors, and academic highlights.
          </p>
        </div>
        <Button variant="primary" leftIcon={<Plus className="h-4 w-4" />} onClick={openCreate}>
          Add Credential
        </Button>
      </div>

      <ErrorMessage message={error} onClose={() => setError(null)} />
      <SuccessMessage message={success} onClose={() => setSuccess(null)} />

      <div className="space-y-3">
        {data.education.map((item, idx) => (
          <Card key={item._id} variant="admin" padding="md">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-500/10 text-sky-400">
                  <GraduationCap className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="font-semibold text-white">{item.degree}</h3>
                  <p className="text-xs text-slate-400">
                    {item.institution} ·{' '}
                    <span className="font-mono text-slate-300">
                      {item.startDate} — {item.endDate}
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
                  disabled={idx === data.education.length - 1 || Boolean(busyId)}
                  onClick={() => handleMove(idx, 1)}
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </Button>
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

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        preventClose={isSubmitting}
        title={editingId ? 'Edit Credential' : 'Add Credential'}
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
              label="Degree or Certification"
              required
              value={draft.degree}
              readOnly={isSubmitting}
              disabled={isSubmitting}
              error={fieldErrors.degree}
              onChange={(e) => setDraft((p) => ({ ...p, degree: e.target.value }))}
            />
            <Input
              label="Institution / Issuer"
              required
              value={draft.institution}
              readOnly={isSubmitting}
              disabled={isSubmitting}
              error={fieldErrors.institution}
              onChange={(e) => setDraft((p) => ({ ...p, institution: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Input
              label="Start Year"
              required
              value={draft.startDate}
              readOnly={isSubmitting}
              disabled={isSubmitting}
              error={fieldErrors.startDate}
              onChange={(e) => setDraft((p) => ({ ...p, startDate: e.target.value }))}
            />
            <Input
              label="End Year"
              required
              value={draft.endDate}
              readOnly={isSubmitting}
              disabled={isSubmitting}
              error={fieldErrors.endDate}
              onChange={(e) => setDraft((p) => ({ ...p, endDate: e.target.value }))}
            />
            <Input
              label="Location / Credential ID"
              value={draft.location}
              readOnly={isSubmitting}
              disabled={isSubmitting}
              onChange={(e) => setDraft((p) => ({ ...p, location: e.target.value }))}
            />
          </div>

          <RichTextEditor
            label="Details"
            value={draft.description}
            readOnly={isSubmitting}
            minHeight="150px"
            onChange={(html) => setDraft((p) => ({ ...p, description: html }))}
          />

          <Textarea
            label="Highlights (one per line)"
            rows={3}
            value={draft.highlightsText}
            readOnly={isSubmitting}
            disabled={isSubmitting}
            onChange={(e) => setDraft((p) => ({ ...p, highlightsText: e.target.value }))}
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
              {editingId ? 'Save Changes' : 'Add Entry'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

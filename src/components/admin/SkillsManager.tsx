'use client';

import React, { useState } from 'react';
import { Plus, Pencil, Trash2, ArrowUp, ArrowDown } from 'lucide-react';
import { z } from 'zod';
import { usePortfolio } from '../../context/PortfolioContext';
import { SkillEntry, SkillGroupItem } from '../../types';
import { api, ApiError } from '../../services/api';
import {
  AVAILABLE_ICON_NAMES,
  Button,
  Card,
  DynamicIcon,
  ErrorMessage,
  Input,
  Modal,
  Select,
  SuccessMessage,
} from '../ui';

const skillGroupSchema = z.object({
  category: z.string().trim().min(2, 'Category name is required'),
  icon: z.string().trim().default('Code2'),
  skills: z
    .array(
      z.object({
        name: z.string().trim().min(1, 'Skill name cannot be empty'),
        level: z.enum(['Core', 'Advanced', 'Proficient']),
      })
    )
    .min(1, 'Add at least one skill'),
});

export const SkillsManager: React.FC = () => {
  const { data, reloadPortfolio } = usePortfolio();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [category, setCategory] = useState('');
  const [icon, setIcon] = useState('Code2');
  const [skills, setSkills] = useState<SkillEntry[]>([{ name: '', level: 'Core' }]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [success, setSuccess] = useState<string | null>(null);

  const openCreate = () => {
    setEditingId(null);
    setCategory('');
    setIcon('Code2');
    setSkills([{ name: '', level: 'Core' }]);
    setModalError(null);
    setFieldErrors({});
    setModalOpen(true);
  };

  const openEdit = (group: SkillGroupItem) => {
    setEditingId(group._id);
    setCategory(group.category);
    setIcon(group.icon || 'Code2');
    setSkills(group.skills.length > 0 ? group.skills : [{ name: '', level: 'Core' }]);
    setModalError(null);
    setFieldErrors({});
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setModalError(null);
    setFieldErrors({});

    const cleaned = skills.filter((s) => s.name.trim());
    const parsed = skillGroupSchema.safeParse({ category, icon, skills: cleaned });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || 'form');
        if (!next[key]) next[key] = issue.message;
      }
      setFieldErrors(next);
      setModalError('Please complete the category and at least one skill.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingId) {
        await api.put(`/skills/${editingId}`, parsed.data);
        setSuccess(`Updated "${parsed.data.category}".`);
      } else {
        await api.post('/skills', parsed.data);
        setSuccess(`Created "${parsed.data.category}".`);
      }
      await reloadPortfolio();
      setModalOpen(false);
    } catch (err) {
      if (err instanceof ApiError) {
        setModalError(err.message);
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      } else {
        setModalError(err instanceof Error ? err.message : 'Failed to save skill group.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (group: SkillGroupItem) => {
    if (busyId || !window.confirm(`Delete skill group "${group.category}"?`)) return;
    setBusyId(group._id);
    setError(null);
    try {
      await api.delete(`/skills/${group._id}`);
      await reloadPortfolio();
      setSuccess('Skill group deleted.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= data.skills.length || busyId) return;
    const ordered = [...data.skills];
    const [moved] = ordered.splice(index, 1);
    ordered.splice(target, 0, moved);

    setBusyId(moved._id);
    try {
      await api.patch('/skills/reorder', { ids: ordered.map((s) => s._id) });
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
          <h1 className="text-2xl font-bold text-white">Skills (`skills.json`)</h1>
          <p className="text-sm text-slate-400">
            Organize skills into categorized terminal badge groups.
          </p>
        </div>
        <Button variant="primary" leftIcon={<Plus className="h-4 w-4" />} onClick={openCreate}>
          Add Skill Group
        </Button>
      </div>

      <ErrorMessage message={error} onClose={() => setError(null)} />
      <SuccessMessage message={success} onClose={() => setSuccess(null)} />

      <div className="grid grid-flow-row grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {data.skills.map((group, idx) => (
          <Card key={group._id} variant="admin" padding="md" className="flex h-full flex-col">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400">
                  <DynamicIcon name={group.icon} className="h-4 w-4" />
                </span>
                <h3 className="font-semibold text-white">{group.category}</h3>
              </div>
              <span className="font-mono text-xs text-slate-500">{group.skills.length}</span>
            </div>

            <div className="mt-3 mb-4 flex flex-wrap content-start items-start gap-1.5">
              {group.skills.map((s, i) => (
                <span
                  key={`${s.name}-${i}`}
                  className="inline-flex h-fit items-center rounded-md border border-slate-700 bg-slate-950 px-2 py-0.5 font-mono text-xs text-slate-200"
                >
                  {s.name}
                </span>
              ))}
            </div>

            <div className="mt-auto flex items-center justify-between border-t border-slate-800 pt-3">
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
                  disabled={idx === data.skills.length - 1 || Boolean(busyId)}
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
                  onClick={() => openEdit(group)}
                >
                  Edit
                </Button>
                <Button
                  variant="danger"
                  size="xs"
                  isLoading={busyId === group._id}
                  disabled={Boolean(busyId)}
                  leftIcon={<Trash2 className="h-3 w-3" />}
                  onClick={() => handleDelete(group)}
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
        title={editingId ? 'Edit Skill Group' : 'New Skill Group'}
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4" noValidate>
          <ErrorMessage
            message={modalError}
            fieldErrors={fieldErrors}
            onClose={() => setModalError(null)}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Category Name"
              required
              placeholder="Frontend & Craft"
              value={category}
              readOnly={isSubmitting}
              disabled={isSubmitting}
              error={fieldErrors.category}
              onChange={(e) => setCategory(e.target.value)}
            />
            <Select
              label="Category Icon"
              value={icon}
              disabled={isSubmitting}
              onChange={(e) => setIcon(e.target.value)}
              options={AVAILABLE_ICON_NAMES.map((name) => ({ label: name, value: name }))}
            />
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-slate-300">
                Skills <span className="text-rose-400">*</span>
              </label>
              <Button
                variant="secondary"
                size="xs"
                disabled={isSubmitting}
                leftIcon={<Plus className="h-3.5 w-3.5" />}
                onClick={() => setSkills((prev) => [...prev, { name: '', level: 'Advanced' }])}
              >
                Add Skill
              </Button>
            </div>

            {skills.map((skill, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <div className="flex-1">
                  <Input
                    placeholder="Skill name (e.g. React 19)"
                    value={skill.name}
                    readOnly={isSubmitting}
                    disabled={isSubmitting}
                    onChange={(e) =>
                      setSkills((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, name: e.target.value } : item
                        )
                      )
                    }
                  />
                </div>
                <div className="w-36">
                  <Select
                    value={skill.level}
                    disabled={isSubmitting}
                    onChange={(e) =>
                      setSkills((prev) =>
                        prev.map((item, i) =>
                          i === idx
                            ? { ...item, level: e.target.value as SkillEntry['level'] }
                            : item
                        )
                      )
                    }
                    options={[
                      { label: 'Core', value: 'Core' },
                      { label: 'Advanced', value: 'Advanced' },
                      { label: 'Proficient', value: 'Proficient' },
                    ]}
                  />
                </div>
                <Button
                  variant="danger"
                  size="sm"
                  disabled={isSubmitting || skills.length <= 1}
                  onClick={() => setSkills((prev) => prev.filter((_, i) => i !== idx))}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
          </div>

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
              {editingId ? 'Save Changes' : 'Create Group'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

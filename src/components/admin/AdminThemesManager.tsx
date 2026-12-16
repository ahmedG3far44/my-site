'use client';

import React, { useState } from 'react';
import {
  Check,
  Database,
  Pencil,
  Plus,
  Sparkles,
  SwatchBook,
  Trash2,
  X,
} from 'lucide-react';
import { z } from 'zod';
import {
  DEFAULT_ADMIN_THEME_COLORS,
  useAdminTheme,
} from '../../context/AdminThemeContext';
import { AdminThemeColors, AdminThemeItem } from '../../types';
import { ApiError } from '../../services/api';
import {
  Button,
  Card,
  ErrorMessage,
  Input,
  LoadingSpinner,
  SuccessMessage,
  Toggle,
} from '../ui';

const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Valid hex color required');

const themeFormSchema = z.object({
  name: z.string().trim().min(2, 'Theme name must be at least 2 characters').max(50),
  activate: z.boolean().default(true),
  colors: z.object({
    bgBase: hexColor,
    bgSidebar: hexColor,
    bgCard: hexColor,
    bgInput: hexColor,
    borderColor: hexColor,
    primaryColor: hexColor,
    primaryText: hexColor,
    textPrimary: hexColor,
    textMuted: hexColor,
  }),
});

const COLOR_FIELDS: {
  key: keyof AdminThemeColors;
  label: string;
  hint: string;
}[] = [
  { key: 'primaryColor', label: 'Primary Accent', hint: 'Buttons, active nav, highlights' },
  { key: 'primaryText', label: 'Primary Button Text', hint: 'Text inside primary buttons' },
  { key: 'bgBase', label: 'Page Background', hint: 'Main admin canvas backdrop' },
  { key: 'bgSidebar', label: 'Sidebar & Header', hint: 'Navigation rail & top bar' },
  { key: 'bgCard', label: 'Card Surface', hint: 'Cards, panels & modals' },
  { key: 'bgInput', label: 'Input Surface', hint: 'Form inputs & nested areas' },
  { key: 'borderColor', label: 'Border Color', hint: 'Card borders & dividers' },
  { key: 'textPrimary', label: 'Primary Text', hint: 'Headings & main labels' },
  { key: 'textMuted', label: 'Muted Text', hint: 'Subtitles & helper copy' },
];

export const AdminThemesManager: React.FC = () => {
  const {
    themes,
    activeTheme,
    isLoading,
    activateTheme,
    createTheme,
    updateTheme,
    deleteTheme,
  } = useAdminTheme();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [colors, setColors] = useState<AdminThemeColors>(DEFAULT_ADMIN_THEME_COLORS);
  const [activateOnSave, setActivateOnSave] = useState(true);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [success, setSuccess] = useState<string | null>(null);

  const startCreateFrom = (source?: AdminThemeItem) => {
    setEditingId(null);
    setName(source ? `${source.name} Custom` : '');
    setColors(source ? { ...source.colors } : { ...DEFAULT_ADMIN_THEME_COLORS });
    setActivateOnSave(true);
    setError(null);
    setFieldErrors({});
  };

  const startEdit = (item: AdminThemeItem) => {
    setEditingId(item._id);
    setName(item.name);
    setColors({ ...item.colors });
    setActivateOnSave(item.isActive);
    setError(null);
    setFieldErrors({});
  };

  const cancelEdit = () => {
    setEditingId(null);
    setName('');
    setColors(activeTheme ? { ...activeTheme.colors } : { ...DEFAULT_ADMIN_THEME_COLORS });
    setActivateOnSave(true);
    setFieldErrors({});
  };

  const handleActivate = async (item: AdminThemeItem) => {
    if (busyId || item.isActive) return;
    setBusyId(item._id);
    setError(null);
    setSuccess(null);
    try {
      const msg = await activateTheme(item._id);
      setSuccess(msg);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to switch admin theme.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (item: AdminThemeItem) => {
    if (busyId || item.isPreset) return;
    if (!window.confirm(`Delete custom admin theme "${item.name}" from the database?`)) return;

    setBusyId(item._id);
    setError(null);
    setSuccess(null);
    try {
      const msg = await deleteTheme(item._id);
      if (editingId === item._id) cancelEdit();
      setSuccess(msg);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete theme.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveTheme = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setError(null);
    setSuccess(null);
    setFieldErrors({});

    const parsed = themeFormSchema.safeParse({
      name,
      activate: activateOnSave,
      colors,
    });

    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join('.') || 'form';
        if (!next[key]) next[key] = issue.message;
      }
      setFieldErrors(next);
      setError('Please enter a valid theme name and 6-digit hex colors.');
      return;
    }

    setIsSubmitting(true);
    try {
      const msg = editingId
        ? await updateTheme(editingId, parsed.data)
        : await createTheme(parsed.data);
      setSuccess(msg);
      if (!editingId) {
        setName('');
      } else {
        setEditingId(null);
        setName('');
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      } else {
        setError(err instanceof Error ? err.message : 'Could not save admin theme.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-white">Admin Dashboard Themes</h1>
            <span className="inline-flex items-center gap-1 rounded-full border border-sky-400/35 bg-sky-500/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-sky-300">
              <Database className="h-3 w-3" />
              Saved in MongoDB
            </span>
          </div>
          <p className="mt-0.5 text-sm text-slate-400">
            Switch the UI color theme across all Admin Dashboard pages or create your own custom
            database-backed palettes.
          </p>
        </div>
        {activeTheme && (
          <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/80 px-3.5 py-2 text-xs">
            <span
              className="h-3 w-3 rounded-full"
              style={{ backgroundColor: activeTheme.colors.primaryColor }}
            />
            <span className="text-slate-400">Active:</span>
            <span className="font-semibold text-white">{activeTheme.name}</span>
          </div>
        )}
      </div>

      <ErrorMessage message={error} fieldErrors={fieldErrors} onClose={() => setError(null)} />
      <SuccessMessage message={success} onClose={() => setSuccess(null)} />

      {/* Saved Themes Gallery */}
      <Card variant="admin" padding="lg" className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-sky-400">
            <SwatchBook className="h-4 w-4" />
            Available Admin Themes ({themes.length})
          </div>
          <span className="font-mono text-[11px] text-slate-400">
            Click any theme to apply across all pages
          </span>
        </div>

        {isLoading && themes.length === 0 ? (
          <div className="flex justify-center py-8">
            <LoadingSpinner label="Loading themes from database..." />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {themes.map((item) => {
              const isBusy = busyId === item._id;
              const c = item.colors;

              return (
                <div
                  key={item._id}
                  className={`flex flex-col overflow-hidden rounded-xl border transition ${
                    item.isActive
                      ? 'border-sky-400 ring-2 ring-sky-400/30'
                      : 'border-slate-800 hover:border-slate-600'
                  }`}
                >
                  {/* Mini Visual Theme Swatch Preview (uses raw inline theme colors) */}
                  <div
                    onClick={() => handleActivate(item)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleActivate(item);
                      }
                    }}
                    className="flex h-28 cursor-pointer overflow-hidden border-b"
                    style={{
                      backgroundColor: c.bgBase,
                      borderColor: c.borderColor,
                    }}
                  >
                    {/* Mini Sidebar */}
                    <div
                      className="flex w-14 shrink-0 flex-col gap-1.5 border-r p-2"
                      style={{
                        backgroundColor: c.bgSidebar,
                        borderColor: c.borderColor,
                      }}
                    >
                      <span
                        className="h-2.5 w-full rounded"
                        style={{ backgroundColor: c.primaryColor }}
                      />
                      <span
                        className="h-1.5 w-8 rounded opacity-40"
                        style={{ backgroundColor: c.textMuted }}
                      />
                      <span
                        className="h-1.5 w-7 rounded opacity-30"
                        style={{ backgroundColor: c.textMuted }}
                      />
                      <span
                        className="h-1.5 w-9 rounded opacity-30"
                        style={{ backgroundColor: c.textMuted }}
                      />
                    </div>

                    {/* Mini Main Area */}
                    <div className="flex flex-1 flex-col justify-between p-2.5">
                      <div className="flex items-center justify-between">
                        <span
                          className="h-2 w-16 rounded"
                          style={{ backgroundColor: c.textPrimary }}
                        />
                        <span
                          className="rounded px-2 py-0.5 font-mono text-[9px] font-bold"
                          style={{
                            backgroundColor: c.primaryColor,
                            color: c.primaryText,
                          }}
                        >
                          Action
                        </span>
                      </div>

                      <div
                        className="space-y-1.5 rounded-lg border p-2"
                        style={{
                          backgroundColor: c.bgCard,
                          borderColor: c.borderColor,
                        }}
                      >
                        <div
                          className="h-1.5 w-20 rounded"
                          style={{ backgroundColor: c.textPrimary }}
                        />
                        <div
                          className="h-3 w-full rounded border"
                          style={{
                            backgroundColor: c.bgInput,
                            borderColor: c.borderColor,
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Card Footer */}
                  <div className="flex flex-1 flex-col justify-between gap-3 bg-slate-900/90 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h3 className="truncate text-sm font-semibold text-white">
                            {item.name}
                          </h3>
                          <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[9px] text-slate-400">
                            {item.isPreset ? 'Preset' : 'Custom'}
                          </span>
                        </div>
                        <div className="mt-1.5 flex items-center gap-1">
                          {[
                            c.bgBase,
                            c.bgCard,
                            c.borderColor,
                            c.primaryColor,
                            c.textPrimary,
                          ].map((swatch, idx) => (
                            <span
                              key={idx}
                              title={swatch}
                              className="h-3.5 w-3.5 rounded-full border border-white/20"
                              style={{ backgroundColor: swatch }}
                            />
                          ))}
                        </div>
                      </div>

                      {item.isActive && (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-sky-500/20 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-sky-300">
                          <Check className="h-3 w-3" />
                          Active
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-1.5 border-t border-slate-800 pt-2.5">
                      <Button
                        variant={item.isActive ? 'secondary' : 'primary'}
                        size="xs"
                        disabled={item.isActive || Boolean(busyId)}
                        isLoading={isBusy}
                        onClick={() => handleActivate(item)}
                      >
                        {item.isActive ? 'Applied' : 'Apply Theme'}
                      </Button>

                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="xs"
                          disabled={Boolean(busyId)}
                          title="Duplicate & customize colors"
                          onClick={() => startCreateFrom(item)}
                        >
                          Clone
                        </Button>
                        {!item.isPreset && (
                          <>
                            <Button
                              variant="secondary"
                              size="xs"
                              disabled={Boolean(busyId)}
                              title="Edit custom theme"
                              onClick={() => startEdit(item)}
                            >
                              <Pencil className="h-3 w-3" />
                            </Button>
                            <Button
                              variant="danger"
                              size="xs"
                              isLoading={isBusy}
                              disabled={Boolean(busyId)}
                              title="Delete custom theme"
                              onClick={() => handleDelete(item)}
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Create / Edit Custom Theme Builder + Live Preview */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <Card variant="admin" padding="lg" className="space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-sky-400">
              <Sparkles className="h-4 w-4" />
              {editingId ? 'Edit Custom Admin Theme' : 'Add New Custom Admin Theme'}
            </div>
            {editingId && (
              <Button
                variant="ghost"
                size="xs"
                leftIcon={<X className="h-3.5 w-3.5" />}
                onClick={cancelEdit}
              >
                Cancel Edit
              </Button>
            )}
          </div>

          <form onSubmit={handleSaveTheme} className="space-y-4" noValidate>
            <Input
              label="Theme Name"
              required
              placeholder="e.g. Tokyo Night, Ocean Breeze, Slate Light..."
              value={name}
              readOnly={isSubmitting}
              disabled={isSubmitting}
              error={fieldErrors.name}
              onChange={(e) => {
                setName(e.target.value);
                setFieldErrors((fe) => ({ ...fe, name: '' }));
              }}
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {COLOR_FIELDS.map(({ key, label, hint }) => (
                <label
                  key={key}
                  className="flex flex-col gap-1.5 rounded-xl border border-slate-800 bg-slate-950/60 p-2.5"
                >
                  <span className="text-xs font-medium text-slate-200">{label}</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      disabled={isSubmitting}
                      value={colors[key]}
                      onChange={(e) =>
                        setColors((prev) => ({ ...prev, [key]: e.target.value }))
                      }
                      className="h-8 w-10 shrink-0 cursor-pointer rounded border border-slate-700 bg-transparent"
                    />
                    <input
                      type="text"
                      value={colors[key]}
                      readOnly={isSubmitting}
                      disabled={isSubmitting}
                      onChange={(e) =>
                        setColors((prev) => ({ ...prev, [key]: e.target.value }))
                      }
                      className="min-w-0 flex-1 rounded border border-slate-800 bg-slate-900 px-2 py-1 font-mono text-[11px] text-slate-200 focus:outline-none"
                    />
                  </div>
                  <span className="text-[10px] text-slate-500">{hint}</span>
                </label>
              ))}
            </div>

            <Toggle
              label="Apply this theme immediately after saving"
              description="Updates the active admin theme in MongoDB for all dashboard pages"
              checked={activateOnSave}
              disabled={isSubmitting}
              onChange={setActivateOnSave}
            />

            <div className="flex justify-end gap-2 pt-2">
              {editingId && (
                <Button variant="ghost" disabled={isSubmitting} onClick={cancelEdit}>
                  Cancel
                </Button>
              )}
              <Button
                type="submit"
                variant="primary"
                size="md"
                isLoading={isSubmitting}
                loadingText="Saving to DB..."
                leftIcon={<Plus className="h-4 w-4" />}
              >
                {editingId ? 'Update Custom Theme' : 'Save New Theme to DB'}
              </Button>
            </div>
          </form>
        </Card>

        {/* Sticky Live Theme Preview Card */}
        <div className="lg:sticky lg:top-4 lg:col-span-5">
          <Card variant="admin" padding="md" className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                <span className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Live Admin UI Preview
                </span>
              </div>
              <span className="font-mono text-[10px] text-slate-400">
                {name.trim() || 'Untitled Theme'}
              </span>
            </div>

            {/* Simulated Admin Dashboard Window using exact picked colors */}
            <div
              className="flex h-[340px] overflow-hidden rounded-xl border"
              style={{
                backgroundColor: colors.bgBase,
                borderColor: colors.borderColor,
                color: colors.textPrimary,
              }}
            >
              {/* Simulated Sidebar */}
              <div
                className="flex w-28 shrink-0 flex-col justify-between border-r p-3"
                style={{
                  backgroundColor: colors.bgSidebar,
                  borderColor: colors.borderColor,
                }}
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 pb-2">
                    <span
                      className="h-5 w-5 rounded-md"
                      style={{ backgroundColor: colors.primaryColor }}
                    />
                    <span className="font-mono text-[11px] font-bold">CMS</span>
                  </div>
                  {['Overview', 'Projects', 'About', 'Themes'].map((nav, i) => (
                    <div
                      key={nav}
                      className="rounded-lg px-2 py-1.5 text-[10px] font-medium"
                      style={
                        i === 3
                          ? {
                              backgroundColor: `color-mix(in srgb, ${colors.primaryColor} 18%, transparent)`,
                              color: colors.primaryColor,
                            }
                          : { color: colors.textMuted }
                      }
                    >
                      {nav}
                    </div>
                  ))}
                </div>

                <div
                  className="rounded-lg border p-2 text-[9px]"
                  style={{
                    backgroundColor: colors.bgCard,
                    borderColor: colors.borderColor,
                    color: colors.textMuted,
                  }}
                >
                  admin@terminal.dev
                </div>
              </div>

              {/* Simulated Main Area */}
              <div className="flex min-w-0 flex-1 flex-col p-3.5">
                <div className="flex items-center justify-between pb-3">
                  <div>
                    <p className="text-xs font-bold">Dashboard Preview</p>
                    <p className="text-[10px]" style={{ color: colors.textMuted }}>
                      Live component palette check
                    </p>
                  </div>
                  <span
                    className="rounded-lg px-2.5 py-1 text-[10px] font-semibold"
                    style={{
                      backgroundColor: colors.primaryColor,
                      color: colors.primaryText,
                    }}
                  >
                    Save
                  </span>
                </div>

                <div
                  className="flex-1 space-y-3 rounded-xl border p-3"
                  style={{
                    backgroundColor: colors.bgCard,
                    borderColor: colors.borderColor,
                  }}
                >
                  <p
                    className="text-[11px] font-semibold"
                    style={{ color: colors.primaryColor }}
                  >
                    Sample Form Card
                  </p>

                  <div className="space-y-1">
                    <span className="text-[10px]" style={{ color: colors.textMuted }}>
                      Input Field
                    </span>
                    <div
                      className="rounded-lg border px-2.5 py-1.5 text-[11px]"
                      style={{
                        backgroundColor: colors.bgInput,
                        borderColor: colors.borderColor,
                        color: colors.textPrimary,
                      }}
                    >
                      Terminal Portfolio CMS
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <span
                      className="rounded-full px-2 py-0.5 font-mono text-[9px] font-semibold"
                      style={{
                        backgroundColor: `color-mix(in srgb, ${colors.primaryColor} 18%, transparent)`,
                        color: colors.primaryColor,
                      }}
                    >
                      Active Tag
                    </span>
                    <span
                      className="rounded-full border px-2 py-0.5 font-mono text-[9px]"
                      style={{
                        borderColor: colors.borderColor,
                        color: colors.textMuted,
                      }}
                    >
                      Secondary
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

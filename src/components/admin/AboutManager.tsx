'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Save,
  FileText,
  UploadCloud,
  ExternalLink,
  Trash2,
  Plus,
  Wrench,
  Github,
  Linkedin,
  Eye,
  EyeOff,
  Pencil,
  Check,
  X,
} from 'lucide-react';
import { z } from 'zod';
import { usePortfolio } from '../../context/PortfolioContext';
import { AboutData, CustomToolItem } from '../../types';
import { api, ApiError } from '../../services/api';
import { uploadResumePdf } from '../../services/cloudinary';
import {
  Button,
  Card,
  ErrorMessage,
  Input,
  MediaUploader,
  Modal,
  SuccessMessage,
  Toggle,
} from '../ui';
import { ALL_TECH_TOOL_NAMES, TECH_LOGOS } from '../ui/TechLogos';

const optionalUrl = z
  .string()
  .trim()
  .refine(
    (val) => val === '' || /^https?:\/\/.+/.test(val) || val.startsWith('/'),
    'Must be a valid http(s) URL'
  )
  .default('');

const aboutFormSchema = z.object({
  fullName: z.string().trim().min(2, 'Name must be at least 2 characters'),
  jobTitle: z.string().trim().min(2, 'Job title is required'),
  focusOn: z.string().trim().min(2, 'Focus area is required'),
  stack: z.string().trim().min(2, 'Core stack is required'),
  location: z.string().trim().min(2, 'Location is required'),
  availableForRemote: z.boolean().default(true),
  remoteStatusText: z.string().trim().min(2, 'Remote availability label is required'),
  experienceYears: z.string().trim().min(1, 'Experience years is required (e.g. +2 yrs)'),
  githubUrl: optionalUrl,
  linkedinUrl: optionalUrl,
  resumeUrl: optionalUrl,
  resumeFileName: z.string().trim().default(''),
  avatarUrl: optionalUrl,
  monogram: z.string().trim().min(1, 'Short tag is required').max(6, 'Max 6 characters'),
  tools: z.array(z.string().trim().min(1)).default([]),
  customTools: z
    .array(
      z.object({
        id: z.string().min(1),
        name: z.string().trim().min(1),
        logoUrl: optionalUrl,
        logoPublicId: z.string().default(''),
        visible: z.boolean().default(true),
      })
    )
    .default([]),
});

const customToolDraftSchema = z.object({
  name: z.string().trim().min(1, 'Tool name is required').max(60, 'Max 60 characters'),
  logoUrl: optionalUrl,
  logoPublicId: z.string().default(''),
  visible: z.boolean().default(true),
});

interface ToolDraft {
  name: string;
  logoUrl: string;
  logoPublicId: string;
  visible: boolean;
}

const emptyToolDraft = (): ToolDraft => ({
  name: '',
  logoUrl: '',
  logoPublicId: '',
  visible: true,
});

export const AboutManager: React.FC = () => {
  const { data, reloadPortfolio } = usePortfolio();
  const [form, setForm] = useState<AboutData>(() => ({
    ...data.about,
    customTools: data.about.customTools || [],
  }));

  const resumeInputRef = useRef<HTMLInputElement | null>(null);
  const [isUploadingResume, setIsUploadingResume] = useState(false);
  const [resumeProgress, setResumeProgress] = useState(0);

  // Custom Tool Modal CRUD state
  const [toolModalOpen, setToolModalOpen] = useState(false);
  const [editingToolId, setEditingToolId] = useState<string | null>(null);
  const [toolDraft, setToolDraft] = useState<ToolDraft>(emptyToolDraft);
  const [isSavingTool, setIsSavingTool] = useState(false);
  const [busyToolId, setBusyToolId] = useState<string | null>(null);
  const [toolModalError, setToolModalError] = useState<string | null>(null);
  const [toolFieldErrors, setToolFieldErrors] = useState<Record<string, string>>({});

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    setForm({
      ...data.about,
      customTools: data.about.customTools || [],
    });
  }, [data.about]);

  const builtInLowerSet = new Set(ALL_TECH_TOOL_NAMES.map((n) => n.toLowerCase()));
  const legacyExtraStringTools = (form.tools || []).filter(
    (t) => !builtInLowerSet.has(t.toLowerCase())
  );

  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || isUploadingResume || isSubmitting) return;

    setError(null);
    setSuccess(null);
    setIsUploadingResume(true);
    setResumeProgress(10);

    try {
      const uploaded = await uploadResumePdf(file, (pct) => setResumeProgress(pct));
      setForm((prev) => ({
        ...prev,
        resumeUrl: uploaded.url,
        resumeFileName: uploaded.fileName,
      }));
      setSuccess(
        `Uploaded PDF resume "${uploaded.fileName}". Click Save About Settings to publish.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PDF resume upload failed.');
    } finally {
      setIsUploadingResume(false);
      e.target.value = '';
    }
  };

  const toggleBuiltInTool = (toolName: string) => {
    if (isSubmitting) return;
    setForm((prev) => {
      const exists = prev.tools.some((t) => t.toLowerCase() === toolName.toLowerCase());
      return {
        ...prev,
        tools: exists
          ? prev.tools.filter((t) => t.toLowerCase() !== toolName.toLowerCase())
          : [...prev.tools, toolName],
      };
    });
  };

  const selectAllBuiltInTools = () => {
    if (isSubmitting) return;
    setForm((prev) => ({
      ...prev,
      tools: [...ALL_TECH_TOOL_NAMES, ...legacyExtraStringTools],
    }));
  };

  const hideAllBuiltInTools = () => {
    if (isSubmitting) return;
    setForm((prev) => ({
      ...prev,
      tools: legacyExtraStringTools,
    }));
  };

  const removeLegacyStringTool = (toolName: string) => {
    if (isSubmitting) return;
    setForm((prev) => ({
      ...prev,
      tools: prev.tools.filter((t) => t.toLowerCase() !== toolName.toLowerCase()),
    }));
  };

  // --- Custom Tools CRUD (persists immediately to DB & cleans up Cloudinary/local images) ---
  const openCreateToolModal = () => {
    setEditingToolId(null);
    setToolDraft(emptyToolDraft());
    setToolModalError(null);
    setToolFieldErrors({});
    setToolModalOpen(true);
  };

  const openEditToolModal = (tool: CustomToolItem) => {
    setEditingToolId(tool.id);
    setToolDraft({
      name: tool.name,
      logoUrl: tool.logoUrl || '',
      logoPublicId: tool.logoPublicId || '',
      visible: tool.visible,
    });
    setToolModalError(null);
    setToolFieldErrors({});
    setToolModalOpen(true);
  };

  const handleSaveCustomTool = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingTool) return;

    setToolModalError(null);
    setToolFieldErrors({});

    const parsed = customToolDraftSchema.safeParse(toolDraft);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || 'form');
        if (!next[key]) next[key] = issue.message;
      }
      setToolFieldErrors(next);
      setToolModalError('Please enter a valid tool name and logo.');
      return;
    }

    setIsSavingTool(true);
    try {
      if (editingToolId) {
        const res = await api.put<{ success: boolean; message: string; data: AboutData }>(
          `/about/custom-tools/${editingToolId}`,
          parsed.data
        );
        if (res.data) {
          setForm((prev) => ({ ...prev, customTools: res.data.customTools || [] }));
        }
        setSuccess(res.message || `Updated "${parsed.data.name}".`);
      } else {
        const res = await api.post<{ success: boolean; message: string; data: AboutData }>(
          '/about/custom-tools',
          parsed.data
        );
        if (res.data) {
          setForm((prev) => ({ ...prev, customTools: res.data.customTools || [] }));
        }
        setSuccess(res.message || `Added custom tool "${parsed.data.name}".`);
      }
      await reloadPortfolio();
      setToolModalOpen(false);
    } catch (err) {
      if (err instanceof ApiError) {
        setToolModalError(err.message);
        if (err.fieldErrors) setToolFieldErrors(err.fieldErrors);
      } else {
        setToolModalError(err instanceof Error ? err.message : 'Failed to save custom tool.');
      }
    } finally {
      setIsSavingTool(false);
    }
  };

  const handleToggleCustomToolVisibility = async (tool: CustomToolItem) => {
    if (busyToolId) return;
    setBusyToolId(tool.id);
    setError(null);
    try {
      const res = await api.patch<{ success: boolean; message: string; data: AboutData }>(
        `/about/custom-tools/${tool.id}/visibility`,
        { visible: !tool.visible }
      );
      if (res.data) {
        setForm((prev) => ({ ...prev, customTools: res.data.customTools || [] }));
      }
      await reloadPortfolio();
      setSuccess(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to toggle tool visibility.');
    } finally {
      setBusyToolId(null);
    }
  };

  const handleDeleteCustomTool = async (tool: CustomToolItem) => {
    if (
      busyToolId ||
      !window.confirm(
        `Delete custom tool "${tool.name}" from the database and delete its uploaded logo?`
      )
    ) {
      return;
    }

    setBusyToolId(tool.id);
    setError(null);
    try {
      const res = await api.delete<{ success: boolean; message: string; data: AboutData }>(
        `/about/custom-tools/${tool.id}`
      );
      if (res.data) {
        setForm((prev) => ({ ...prev, customTools: res.data.customTools || [] }));
      }
      await reloadPortfolio();
      setSuccess(res.message || `Deleted "${tool.name}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete custom tool.');
    } finally {
      setBusyToolId(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setError(null);
    setSuccess(null);
    setFieldErrors({});

    const parsed = aboutFormSchema.safeParse(form);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || 'form');
        if (!next[key]) next[key] = issue.message;
      }
      setFieldErrors(next);
      setError('Please fix the highlighted fields before saving.');
      return;
    }

    setIsSubmitting(true);
    try {
      await api.put('/about', parsed.data);
      await reloadPortfolio();
      setSuccess('About profile, resume PDF, and tech tools saved and synced to the portfolio.');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      } else {
        setError(err instanceof Error ? err.message : 'Failed to save About section.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const visibleBuiltInCount = ALL_TECH_TOOL_NAMES.filter((name) =>
    form.tools.some((t) => t.toLowerCase() === name.toLowerCase())
  ).length;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-white">About Profile &amp; PDF Resume</h1>
        <p className="text-sm text-slate-400">
          Manage your Arch Neofetch metrics, profile photo, PDF resume, social links, and core tools.
        </p>
      </div>

      <ErrorMessage message={error} fieldErrors={fieldErrors} onClose={() => setError(null)} />
      <SuccessMessage message={success} onClose={() => setSuccess(null)} />

      <form onSubmit={handleSubmit} className="space-y-6" noValidate>
        {/* Core Neofetch Profile Specs */}
        <Card variant="admin" padding="lg" className="space-y-4">
          <h2 className="text-sm font-semibold text-sky-400">Neofetch Profile Info</h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Full Name"
              required
              placeholder="Ahmed Gafar"
              value={form.fullName}
              readOnly={isSubmitting}
              disabled={isSubmitting}
              error={fieldErrors.fullName}
              onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
            />
            <Input
              label="Job Title"
              required
              placeholder="Full-Stack Software Engineer"
              value={form.jobTitle}
              readOnly={isSubmitting}
              disabled={isSubmitting}
              error={fieldErrors.jobTitle}
              onChange={(e) => setForm((p) => ({ ...p, jobTitle: e.target.value }))}
            />
          </div>

          <Input
            label="Focus On"
            required
            placeholder="Scalable Web Apps, Distributed APIs & Cloud DevOps"
            value={form.focusOn}
            readOnly={isSubmitting}
            disabled={isSubmitting}
            error={fieldErrors.focusOn}
            onChange={(e) => setForm((p) => ({ ...p, focusOn: e.target.value }))}
          />

          <Input
            label="Stack"
            required
            placeholder="TypeScript, React, Next.js, Node.js, Express, MongoDB, Docker"
            value={form.stack}
            readOnly={isSubmitting}
            disabled={isSubmitting}
            error={fieldErrors.stack}
            onChange={(e) => setForm((p) => ({ ...p, stack: e.target.value }))}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Location"
              required
              placeholder="Cairo, Egypt (UTC+2)"
              value={form.location}
              readOnly={isSubmitting}
              disabled={isSubmitting}
              error={fieldErrors.location}
              onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
            />
            <Input
              label="Experience"
              required
              placeholder="+2 yrs"
              value={form.experienceYears}
              readOnly={isSubmitting}
              disabled={isSubmitting}
              error={fieldErrors.experienceYears}
              onChange={(e) => setForm((p) => ({ ...p, experienceYears: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Toggle
              label="Available for Remote Work"
              description="Displays green availability pulse next to Remote status"
              checked={form.availableForRemote}
              disabled={isSubmitting}
              onChange={(val) => setForm((p) => ({ ...p, availableForRemote: val }))}
            />
            <Input
              label="Remote Availability Text"
              required
              placeholder="Available for remote work"
              value={form.remoteStatusText}
              readOnly={isSubmitting}
              disabled={isSubmitting}
              error={fieldErrors.remoteStatusText}
              onChange={(e) => setForm((p) => ({ ...p, remoteStatusText: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 border-t border-slate-800 pt-4 sm:grid-cols-2">
            <Input
              label="GitHub Profile URL"
              placeholder="https://github.com/yourusername"
              value={form.githubUrl}
              readOnly={isSubmitting}
              disabled={isSubmitting}
              error={fieldErrors.githubUrl}
              onChange={(e) => setForm((p) => ({ ...p, githubUrl: e.target.value }))}
            />
            <Input
              label="LinkedIn Profile URL"
              placeholder="https://linkedin.com/in/yourusername"
              value={form.linkedinUrl}
              readOnly={isSubmitting}
              disabled={isSubmitting}
              error={fieldErrors.linkedinUrl}
              onChange={(e) => setForm((p) => ({ ...p, linkedinUrl: e.target.value }))}
            />
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1">
              <Github className="h-3.5 w-3.5" /> Shown beside LinkedIn on About page
            </span>
            <span className="inline-flex items-center gap-1">
              <Linkedin className="h-3.5 w-3.5" /> Opens in new tab
            </span>
          </div>
        </Card>

        {/* PDF Resume Upload Section */}
        <Card variant="admin" padding="lg" className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-sky-400">
            <FileText className="h-4 w-4" />
            Upload PDF Resume (Resume CTA appears only when a PDF is uploaded)
          </div>

          <div className="rounded-xl border border-dashed border-slate-700 bg-slate-950/60 p-4">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400 ring-1 ring-sky-400/30">
                  <FileText className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-white">
                    {form.resumeUrl
                      ? form.resumeFileName || 'Uploaded Resume.pdf'
                      : 'No PDF Resume uploaded yet'}
                  </p>
                  <p className="font-mono text-[11px] text-slate-400">
                    Format: PDF (.pdf) only · Max size: 5 MB
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={resumeInputRef}
                  type="file"
                  accept=".pdf,application/pdf"
                  className="hidden"
                  onChange={handleResumeUpload}
                />

                <Button
                  variant="secondary"
                  size="sm"
                  disabled={isSubmitting || isUploadingResume}
                  isLoading={isUploadingResume}
                  loadingText={`Uploading ${resumeProgress}%`}
                  leftIcon={<UploadCloud className="h-4 w-4" />}
                  onClick={() => resumeInputRef.current?.click()}
                >
                  {form.resumeUrl ? 'Replace PDF' : 'Upload PDF Resume'}
                </Button>

                {form.resumeUrl && (
                  <>
                    <a
                      href={`/api/uploads/resume?url=${encodeURIComponent(form.resumeUrl)}&name=${encodeURIComponent(form.resumeFileName || 'resume.pdf')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Button
                        variant="outline"
                        size="sm"
                        leftIcon={<ExternalLink className="h-3.5 w-3.5" />}
                      >
                        Preview PDF
                      </Button>
                    </a>
                    <Button
                      variant="danger"
                      size="sm"
                      disabled={isSubmitting || isUploadingResume}
                      onClick={() =>
                        setForm((p) => ({ ...p, resumeUrl: '', resumeFileName: '' }))
                      }
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </>
                )}
              </div>
            </div>

            {isUploadingResume && (
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-sky-400 transition-all duration-150"
                  style={{ width: `${resumeProgress}%` }}
                />
              </div>
            )}
          </div>
        </Card>

        {/* Neofetch Left Image + Short Filename Tag */}
        <Card variant="admin" padding="lg" className="space-y-4">
          <h2 className="text-sm font-semibold text-sky-400">
            Neofetch Left Graphic (Profile Image)
          </h2>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <MediaUploader
              label="Neofetch Profile Image"
              accept="image"
              value={form.avatarUrl}
              disabled={isSubmitting}
              folder="terminal-portfolio/avatars"
              onChange={(url) => setForm((p) => ({ ...p, avatarUrl: url }))}
            />
            <Input
              label="Image Tag / Monogram (2–6 chars)"
              required
              maxLength={6}
              placeholder="AG"
              helperText="Displayed as <tag>.png on the left terminal frame"
              value={form.monogram}
              readOnly={isSubmitting}
              disabled={isSubmitting}
              error={fieldErrors.monogram}
              onChange={(e) => setForm((p) => ({ ...p, monogram: e.target.value }))}
            />
          </div>
        </Card>

        {/* Core Tools & Infrastructure Logos Manager */}
        <Card variant="admin" padding="lg" className="space-y-5">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-sky-400">
                <Wrench className="h-4 w-4" />
                Core Tools &amp; Infrastructure Logos
              </div>
              <p className="mt-0.5 text-xs text-slate-400">
                Select or deselect built-in tools to show/hide them, or add custom tools with
                uploaded logos.
              </p>
            </div>
            <Button
              variant="primary"
              size="sm"
              disabled={isSubmitting}
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={openCreateToolModal}
            >
              Add Custom Tool
            </Button>
          </div>

          {/* Built-in Tools Select / Deselect */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[11px] text-slate-400">
                BUILT-IN LOGOS ({visibleBuiltInCount} / {ALL_TECH_TOOL_NAMES.length} visible)
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  variant="ghost"
                  size="xs"
                  disabled={isSubmitting}
                  onClick={selectAllBuiltInTools}
                >
                  Show All
                </Button>
                <Button
                  variant="ghost"
                  size="xs"
                  disabled={isSubmitting}
                  onClick={hideAllBuiltInTools}
                >
                  Hide All
                </Button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {ALL_TECH_TOOL_NAMES.map((toolName) => {
                const active = form.tools.some(
                  (t) => t.toLowerCase() === toolName.toLowerCase()
                );
                const spec = TECH_LOGOS.find((t) => t.name === toolName);
                return (
                  <button
                    key={toolName}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => toggleBuiltInTool(toolName)}
                    title={active ? `Click to hide ${toolName}` : `Click to show ${toolName}`}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-xs transition ${
                      active
                        ? 'border-sky-400 bg-sky-500/20 text-white ring-1 ring-sky-400/40'
                        : 'border-slate-800 bg-slate-950 text-slate-500 line-through opacity-70 hover:border-slate-600 hover:text-slate-300'
                    }`}
                  >
                    {spec && (
                      <span style={{ color: active ? spec.color : undefined }}>
                        {spec.renderSvg('h-3.5 w-3.5')}
                      </span>
                    )}
                    <span>{toolName}</span>
                    {active ? (
                      <Check className="h-3 w-3 text-sky-400" />
                    ) : (
                      <EyeOff className="h-3 w-3 opacity-60" />
                    )}
                  </button>
                );
              })}

              {/* Any legacy plain-text custom tools stored in tools[] — shown & removable */}
              {legacyExtraStringTools.map((extraName) => (
                <span
                  key={`legacy-${extraName}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/15 px-3 py-1.5 font-mono text-xs text-amber-100"
                >
                  <span>{extraName}</span>
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => removeLegacyStringTool(extraName)}
                    title={`Remove ${extraName}`}
                    className="rounded p-0.5 text-amber-300 hover:bg-rose-500/30 hover:text-white"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* Custom Uploaded Tools List (Full CRUD: Show/Hide, Edit Name/Logo, Delete DB + Image) */}
          <div className="space-y-3 border-t border-slate-800 pt-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] text-slate-400">
                CUSTOM UPLOADED TOOLS ({(form.customTools || []).length})
              </span>
            </div>

            {(!form.customTools || form.customTools.length === 0) ? (
              <div className="rounded-xl border border-dashed border-slate-800 bg-slate-950/50 p-5 text-center text-xs text-slate-400">
                No custom tools added yet. Click{' '}
                <strong className="text-sky-300">Add Custom Tool</strong> to upload a custom logo
                and tool name.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {form.customTools.map((tool) => {
                  const isBusy = busyToolId === tool.id;
                  return (
                    <div
                      key={tool.id}
                      className={`flex items-center justify-between gap-3 rounded-xl border p-3 transition ${
                        tool.visible
                          ? 'border-slate-700/90 bg-slate-950/80'
                          : 'border-slate-800/80 bg-slate-950/40 opacity-65'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-700 bg-slate-900">
                          {tool.logoUrl ? (
                            <img
                              src={tool.logoUrl}
                              alt={tool.name}
                              className="h-6 w-6 object-contain"
                            />
                          ) : (
                            <Wrench className="h-4 w-4 text-slate-400" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-mono text-xs font-semibold text-white">
                            {tool.name}
                          </p>
                          <p
                            className={`font-mono text-[10px] ${
                              tool.visible ? 'text-emerald-400' : 'text-slate-500'
                            }`}
                          >
                            {tool.visible ? 'Visible on portfolio' : 'Hidden'}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <Button
                          variant="ghost"
                          size="xs"
                          disabled={Boolean(busyToolId)}
                          title={tool.visible ? 'Hide tool' : 'Show tool'}
                          onClick={() => handleToggleCustomToolVisibility(tool)}
                        >
                          {tool.visible ? (
                            <Eye className="h-3.5 w-3.5 text-emerald-400" />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5 text-slate-400" />
                          )}
                        </Button>
                        <Button
                          variant="secondary"
                          size="xs"
                          disabled={Boolean(busyToolId)}
                          title="Edit name or replace logo"
                          onClick={() => openEditToolModal(tool)}
                        >
                          <Pencil className="h-3 w-3" />
                        </Button>
                        <Button
                          variant="danger"
                          size="xs"
                          isLoading={isBusy}
                          disabled={Boolean(busyToolId)}
                          title="Delete tool and uploaded logo"
                          onClick={() => handleDeleteCustomTool(tool)}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </Card>

        <div className="flex justify-end">
          <Button
            type="submit"
            variant="primary"
            size="lg"
            isLoading={isSubmitting}
            loadingText="Saving About..."
            leftIcon={<Save className="h-4 w-4" />}
          >
            Save About Settings
          </Button>
        </div>
      </form>

      {/* Add / Edit Custom Tool Modal */}
      <Modal
        isOpen={toolModalOpen}
        onClose={() => setToolModalOpen(false)}
        preventClose={isSavingTool}
        title={editingToolId ? 'Edit Custom Tool' : 'Add Custom Tool'}
        subtitle="Upload a tool logo (PNG, WebP, JPG, GIF) and set its display name"
        size="md"
      >
        <form onSubmit={handleSaveCustomTool} className="space-y-4" noValidate>
          <ErrorMessage
            message={toolModalError}
            fieldErrors={toolFieldErrors}
            onClose={() => setToolModalError(null)}
          />

          <Input
            label="Tool Name"
            required
            placeholder="e.g. Kubernetes, GraphQL, Cloudflare, Vite"
            value={toolDraft.name}
            readOnly={isSavingTool}
            disabled={isSavingTool}
            error={toolFieldErrors.name}
            onChange={(e) => setToolDraft((p) => ({ ...p, name: e.target.value }))}
          />

          <MediaUploader
            label="Tool Logo Image"
            accept="image"
            folder="terminal-portfolio/tools"
            value={toolDraft.logoUrl}
            disabled={isSavingTool}
            error={toolFieldErrors.logoUrl}
            onChange={(url, publicId) =>
              setToolDraft((p) => ({
                ...p,
                logoUrl: url,
                logoPublicId: url ? publicId ?? p.logoPublicId : '',
              }))
            }
          />

          <Toggle
            label="Visible on Portfolio"
            description="Show this tool inside CORE_TOOLS_&_INFRASTRUCTURE"
            checked={toolDraft.visible}
            disabled={isSavingTool}
            onChange={(val) => setToolDraft((p) => ({ ...p, visible: val }))}
          />

          <div className="flex justify-end gap-2.5 border-t border-slate-800 pt-4">
            <Button
              variant="ghost"
              disabled={isSavingTool}
              onClick={() => setToolModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              isLoading={isSavingTool}
              loadingText="Saving Tool..."
            >
              {editingToolId ? 'Save Changes' : 'Add Tool'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

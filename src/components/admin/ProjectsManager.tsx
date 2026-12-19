'use client';

import React, { useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  ArrowUp,
  ArrowDown,
  ExternalLink,
  Film,
  ImagePlus,
} from 'lucide-react';
import { z } from 'zod';
import { usePortfolio } from '../../context/PortfolioContext';
import { ProjectGalleryItem, ProjectItem } from '../../types';
import { api, ApiError } from '../../services/api';
import { uploadMediaFile } from '../../services/cloudinary';
import {
  ACCEPT_IMAGE_FILES,
  isVideoMediaUrl,
  validateMediaFile,
} from '../../utils/mediaValidation';
import {
  Button,
  Card,
  ErrorMessage,
  Input,
  MediaUploader,
  Modal,
  RichTextEditor,
  SuccessMessage,
  Textarea,
} from '../ui';

const projectFormSchema = z.object({
  title: z.string().trim().min(2, 'Project title is required'),
  slug: z
    .string()
    .trim()
    .min(2, 'Slug is required')
    .regex(/^[a-z0-9-]+$/, 'Lowercase letters, numbers, and hyphens only'),
  summary: z.string().trim().min(10, 'Summary must be at least 10 characters'),
  content: z.string().trim().min(10, 'Case study details are required'),
  thumbnailUrl: z.string().trim().default(''),
  videoUrl: z.string().trim().default(''),
  gallery: z
    .array(
      z.object({
        url: z.string().min(1),
        caption: z.string().optional().default(''),
        publicId: z.string().optional().default(''),
      })
    )
    .default([]),
  techTags: z.array(z.string().trim().min(1)).min(1, 'Add at least one tech tag'),
  liveUrl: z.string().trim().default(''),
  repoUrl: z.string().trim().default(''),
  seoTitle: z.string().trim().max(120).optional().default(''),
  seoDescription: z.string().trim().max(320).optional().default(''),
  seoKeywords: z.array(z.string().trim().min(1).max(60)).max(30).optional().default([]),
});

interface ProjectDraft {
  title: string;
  slug: string;
  summary: string;
  content: string;
  thumbnailUrl: string;
  videoUrl: string;
  gallery: ProjectGalleryItem[];
  techTagsText: string;
  liveUrl: string;
  repoUrl: string;
  seoTitle: string;
  seoDescription: string;
  seoKeywordsText: string;
}

const emptyDraft = (): ProjectDraft => ({
  title: '',
  slug: '',
  summary: '',
  content: '<p></p>',
  thumbnailUrl: '',
  videoUrl: '',
  gallery: [],
  techTagsText: 'React 19, TypeScript, TailwindCSS v4',
  liveUrl: '',
  repoUrl: '',
  seoTitle: '',
  seoDescription: '',
  seoKeywordsText: '',
});

const slugify = (text: string) =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

export const ProjectsManager: React.FC = () => {
  const { data, reloadPortfolio } = usePortfolio();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<ProjectDraft>(emptyDraft);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingGallery, setIsUploadingGallery] = useState(false);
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

  const openEdit = (item: ProjectItem) => {
    setEditingId(item._id);
    setDraft({
      title: item.title,
      slug: item.slug,
      summary: item.summary,
      content: item.content,
      thumbnailUrl: item.thumbnailUrl || '',
      videoUrl: item.videoUrl || '',
      gallery: item.gallery || [],
      techTagsText: item.techTags.join(', '),
      liveUrl: item.liveUrl || '',
      repoUrl: item.repoUrl || '',
      seoTitle: item.seoTitle || '',
      seoDescription: item.seoDescription || '',
      seoKeywordsText: (item.seoKeywords || []).join(', '),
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

    const techTags = draft.techTagsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const seoKeywords = draft.seoKeywordsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      title: draft.title,
      slug: draft.slug || slugify(draft.title),
      summary: draft.summary,
      content: draft.content,
      thumbnailUrl: draft.thumbnailUrl,
      videoUrl: draft.videoUrl,
      gallery: draft.gallery.filter((g) => g.url.trim()),
      techTags,
      liveUrl: draft.liveUrl,
      repoUrl: draft.repoUrl,
      seoTitle: draft.seoTitle,
      seoDescription: draft.seoDescription,
      seoKeywords,
    };

    const parsed = projectFormSchema.safeParse(payload);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || 'form');
        if (!next[key]) next[key] = issue.message;
      }
      setFieldErrors(next);
      setModalError('Please fix the highlighted project form fields.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingId) {
        await api.put(`/projects/${editingId}`, parsed.data);
        setSuccess(`Updated project "${parsed.data.title}".`);
      } else {
        await api.post('/projects', parsed.data);
        setSuccess(`Created project "${parsed.data.title}".`);
      }
      await reloadPortfolio();
      setModalOpen(false);
    } catch (err) {
      if (err instanceof ApiError) {
        setModalError(err.message);
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      } else {
        setModalError(err instanceof Error ? err.message : 'Failed to save project.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (item: ProjectItem) => {
    if (busyId || !window.confirm(`Delete project "${item.title}"?`)) return;
    setBusyId(item._id);
    setError(null);
    try {
      await api.delete(`/projects/${item._id}`);
      await reloadPortfolio();
      setSuccess(`Deleted "${item.title}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete project.');
    } finally {
      setBusyId(null);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= data.projects.length || busyId) return;
    const ordered = [...data.projects];
    const [moved] = ordered.splice(index, 1);
    ordered.splice(targetIdx, 0, moved);

    setBusyId(moved._id);
    setError(null);
    try {
      await api.patch('/projects/reorder', { ids: ordered.map((p) => p._id) });
      await reloadPortfolio();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reorder projects.');
    } finally {
      setBusyId(null);
    }
  };

  const handleGalleryFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0 || isUploadingGallery || isSubmitting) return;

    for (const file of files) {
      const validationError = validateMediaFile(file, 'image');
      if (validationError) {
        setModalError(validationError);
        e.target.value = '';
        return;
      }
    }

    setIsUploadingGallery(true);
    setModalError(null);
    try {
      const uploadedItems: ProjectGalleryItem[] = [];
      for (const file of files) {
        const res = await uploadMediaFile(
          file,
          'terminal-portfolio/projects/gallery',
          undefined,
          'image'
        );
        uploadedItems.push({ url: res.url, publicId: res.publicId, caption: '' });
      }
      setDraft((prev) => ({ ...prev, gallery: [...prev.gallery, ...uploadedItems] }));
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Gallery upload failed.');
    } finally {
      setIsUploadingGallery(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-white">Projects (`./projects`)</h1>
          <p className="text-sm text-slate-400">
            Create rich case studies with thumbnails, demo videos, galleries, and formatted specs.
          </p>
        </div>
        <Button
          variant="primary"
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={openCreate}
        >
          New Project
        </Button>
      </div>

      <ErrorMessage message={error} onClose={() => setError(null)} />
      <SuccessMessage message={success} onClose={() => setSuccess(null)} />

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {data.projects.map((project, index) => (
          <Card key={project._id} variant="admin" padding="none" className="flex flex-col overflow-hidden">
            <div className="relative aspect-video w-full overflow-hidden border-b border-slate-800 bg-slate-950">
              {project.thumbnailUrl ? (
                isVideoMediaUrl(project.thumbnailUrl) ? (
                  <video
                    src={project.thumbnailUrl}
                    autoPlay
                    muted
                    loop
                    playsInline
                    className="relative z-10 h-full w-full object-contain"
                  />
                ) : (
                  <>
                    <img
                      src={project.thumbnailUrl}
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-xl select-none"
                    />
                    <img
                      src={project.thumbnailUrl}
                      alt={project.title}
                      className="relative z-10 h-full w-full object-contain"
                    />
                  </>
                )
              ) : (
                <div className="flex h-full items-center justify-center font-mono text-xs text-slate-500">
                  No Thumbnail
                </div>
              )}
            </div>

            <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <h3 className="font-semibold text-white">{project.title}</h3>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-400">{project.summary}</p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    {project.videoUrl && (
                      <span className="inline-flex items-center gap-1 rounded bg-sky-500/15 px-1.5 py-0.5 font-mono text-[10px] text-sky-300">
                        <Film className="h-3 w-3" />
                        Video
                      </span>
                    )}
                    {project.gallery.length > 0 && (
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                        {project.gallery.length} gallery imgs
                      </span>
                    )}
                    {project.techTags.slice(0, 3).map((t) => (
                      <span
                        key={t}
                        className="rounded bg-slate-800/80 px-1.5 py-0.5 font-mono text-[10px] text-slate-300"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3">
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="xs"
                      disabled={index === 0 || Boolean(busyId)}
                      onClick={() => handleMove(index, -1)}
                      title="Move up"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="xs"
                      disabled={index === data.projects.length - 1 || Boolean(busyId)}
                      onClick={() => handleMove(index, 1)}
                      title="Move down"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </Button>
                    <a
                      href={`/projects/${project.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Open Dedicated SEO Page"
                      className="rounded px-1.5 py-1 font-mono text-[11px] text-sky-400 transition hover:bg-sky-500/15"
                    >
                      /projects/{project.slug}
                    </a>
                    {project.liveUrl && (
                      <a
                        href={project.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 text-slate-400 hover:text-sky-300"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="secondary"
                      size="xs"
                      disabled={Boolean(busyId)}
                      leftIcon={<Pencil className="h-3 w-3" />}
                      onClick={() => openEdit(project)}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="danger"
                      size="xs"
                      isLoading={busyId === project._id}
                      disabled={Boolean(busyId)}
                      leftIcon={<Trash2 className="h-3 w-3" />}
                      onClick={() => handleDelete(project)}
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              </div>
          </Card>
        ))}
      </div>

      {/* Project Create/Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        preventClose={isSubmitting}
        title={editingId ? 'Edit Project' : 'Create Project'}
        subtitle="Supports rich text (H1–H4, UL/OL, Bold, Italic, Code, Quote, Images, Tables) & Cloudinary media uploads"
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
              label="Project Title"
              required
              value={draft.title}
              readOnly={isSubmitting}
              disabled={isSubmitting}
              error={fieldErrors.title}
              onChange={(e) => {
                const title = e.target.value;
                setDraft((p) => ({
                  ...p,
                  title,
                  slug: editingId ? p.slug : slugify(title),
                }));
              }}
            />
            <Input
              label="URL Slug"
              required
              value={draft.slug}
              readOnly={isSubmitting}
              disabled={isSubmitting}
              error={fieldErrors.slug}
              onChange={(e) => setDraft((p) => ({ ...p, slug: e.target.value }))}
            />
          </div>

          <Textarea
            label="Short Summary"
            required
            rows={2}
            value={draft.summary}
            readOnly={isSubmitting}
            disabled={isSubmitting}
            error={fieldErrors.summary}
            onChange={(e) => setDraft((p) => ({ ...p, summary: e.target.value }))}
          />

          <RichTextEditor
            label="Case Study Content"
            required
            value={draft.content}
            readOnly={isSubmitting}
            error={fieldErrors.content}
            onChange={(html) => setDraft((p) => ({ ...p, content: html }))}
          />

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <MediaUploader
              label="Project Thumbnail (Image / GIF / MP4 / WebM)"
              accept="both"
              folder="terminal-portfolio/projects/thumbnails"
              value={draft.thumbnailUrl}
              disabled={isSubmitting}
              error={fieldErrors.thumbnailUrl}
              onChange={(url) => setDraft((p) => ({ ...p, thumbnailUrl: url }))}
            />
            <MediaUploader
              label="Demo Video (MP4 / WebM)"
              accept="video"
              folder="terminal-portfolio/projects/videos"
              value={draft.videoUrl}
              disabled={isSubmitting}
              error={fieldErrors.videoUrl}
              onChange={(url) => setDraft((p) => ({ ...p, videoUrl: url }))}
            />
          </div>

          {/* Gallery Images Section */}
          <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-300">
                Project Gallery Images ({draft.gallery.length})
              </span>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-100 transition hover:bg-slate-700">
                <ImagePlus className="h-3.5 w-3.5 text-sky-400" />
                <span>{isUploadingGallery ? 'Uploading...' : 'Upload Gallery Images'}</span>
                <input
                  type="file"
                  accept={ACCEPT_IMAGE_FILES}
                  multiple
                  disabled={isSubmitting || isUploadingGallery}
                  onChange={handleGalleryFiles}
                  className="hidden"
                />
              </label>
            </div>

            {draft.gallery.length > 0 && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {draft.gallery.map((g, idx) => (
                  <div
                    key={`${g.url}-${idx}`}
                    className="flex items-start gap-2.5 rounded-lg border border-slate-800 bg-slate-900 p-2"
                  >
                    <img
                      src={g.url}
                      alt={g.caption || 'Gallery item'}
                      className="h-14 w-20 shrink-0 rounded object-cover"
                    />
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <input
                        type="text"
                        placeholder="Optional caption..."
                        value={g.caption || ''}
                        readOnly={isSubmitting}
                        disabled={isSubmitting}
                        onChange={(e) =>
                          setDraft((p) => {
                            const next = [...p.gallery];
                            next[idx] = { ...next[idx], caption: e.target.value };
                            return { ...p, gallery: next };
                          })
                        }
                        className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100"
                      />
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() =>
                          setDraft((p) => ({
                            ...p,
                            gallery: p.gallery.filter((_, i) => i !== idx),
                          }))
                        }
                        className="text-[11px] text-rose-400 hover:underline"
                      >
                        Remove image
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Input
              label="Tech Tags (comma-separated)"
              required
              value={draft.techTagsText}
              readOnly={isSubmitting}
              disabled={isSubmitting}
              error={fieldErrors.techTags}
              onChange={(e) => setDraft((p) => ({ ...p, techTagsText: e.target.value }))}
            />
            <Input
              label="Live Demo URL"
              value={draft.liveUrl}
              readOnly={isSubmitting}
              disabled={isSubmitting}
              error={fieldErrors.liveUrl}
              onChange={(e) => setDraft((p) => ({ ...p, liveUrl: e.target.value }))}
            />
            <Input
              label="Repository URL"
              value={draft.repoUrl}
              readOnly={isSubmitting}
              disabled={isSubmitting}
              error={fieldErrors.repoUrl}
              onChange={(e) => setDraft((p) => ({ ...p, repoUrl: e.target.value }))}
            />
          </div>

          {/* Dedicated Project Page SEO Overrides (Auto-derived if left blank) */}
          <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <div>
              <p className="text-xs font-semibold text-sky-400">
                Dedicated Page SEO Metadata (Optional)
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Every project automatically gets its own indexed page at{' '}
                <code className="text-sky-300">/projects/{draft.slug || 'your-slug'}</code>. Leave
                blank to auto-generate optimal SEO metadata from title, summary, content &amp; tags.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                label="Custom SEO Title"
                placeholder={
                  draft.title ? `${draft.title} — Case Study` : 'Auto-generated from project title'
                }
                value={draft.seoTitle}
                readOnly={isSubmitting}
                disabled={isSubmitting}
                error={fieldErrors.seoTitle}
                onChange={(e) => setDraft((p) => ({ ...p, seoTitle: e.target.value }))}
              />
              <Input
                label="Custom SEO Keywords (comma-separated)"
                placeholder="e.g. Next.js SaaS, e-commerce architecture, Node.js"
                value={draft.seoKeywordsText}
                readOnly={isSubmitting}
                disabled={isSubmitting}
                error={fieldErrors.seoKeywords}
                onChange={(e) => setDraft((p) => ({ ...p, seoKeywordsText: e.target.value }))}
              />
            </div>

            <Textarea
              label="Custom Meta Description (120–160 chars recommended)"
              placeholder="Leave blank to auto-generate from summary & case study content..."
              rows={2}
              value={draft.seoDescription}
              readOnly={isSubmitting}
              disabled={isSubmitting}
              error={fieldErrors.seoDescription}
              onChange={(e) => setDraft((p) => ({ ...p, seoDescription: e.target.value }))}
            />
          </div>

          <div className="flex justify-end gap-2.5 border-t border-slate-800 pt-4">
            <Button
              variant="ghost"
              disabled={isSubmitting}
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              isLoading={isSubmitting}
              loadingText="Saving Project..."
            >
              {editingId ? 'Save Changes' : 'Publish Project'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

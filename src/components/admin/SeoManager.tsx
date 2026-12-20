'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Globe,
  Save,
  Search,
  Share2,
  Plus,
  X,
  Code2,
  Sparkles,
  Terminal,
  Image as ImageIcon,
} from 'lucide-react';
import { z } from 'zod';
import { usePortfolio } from '../../context/PortfolioContext';
import { DEFAULT_SEO_CONFIG } from '../../data/defaultSeed';
import { SeoConfig, SeoRobotsDirective, SeoTwitterCard, SiteConfig } from '../../types';
import { api, ApiError } from '../../services/api';
import { applySeoMetadata } from '../../utils/seoMeta';
import {
  Button,
  Card,
  ErrorMessage,
  Input,
  MediaUploader,
  Select,
  SuccessMessage,
  Textarea,
} from '../ui';

const optionalUrlSchema = z
  .string()
  .trim()
  .refine(
    (val) => val === '' || /^https?:\/\/.+/.test(val) || val.startsWith('/'),
    'Must be a valid http(s) URL or relative path'
  );

const seoFormSchema = z.object({
  tabTitle: z.string().trim().min(1, 'Browser tab title is required').max(100),
  faviconUrl: optionalUrlSchema,
  metaTitle: z.string().trim().max(120),
  metaDescription: z.string().trim().max(320),
  keywords: z.array(z.string().trim().min(1).max(60)).max(30),
  author: z.string().trim().max(100),
  ogImageUrl: optionalUrlSchema,
  canonicalUrl: optionalUrlSchema,
  themeColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Use a valid 6-digit hex color'),
  robots: z.enum(['index, follow', 'noindex, nofollow', 'index, nofollow', 'noindex, follow']),
  twitterCard: z.enum(['summary', 'summary_large_image']),
  twitterHandle: z.string().trim().max(50),
  googleSiteVerification: z.string().trim().max(200).optional().default(''),
  bingSiteVerification: z.string().trim().max(200).optional().default(''),
});

export const SeoManager: React.FC = () => {
  const router = useRouter();
  const { data, syncConfigFromAdmin } = usePortfolio();

  const [form, setForm] = useState<SeoConfig>(() => ({
    ...DEFAULT_SEO_CONFIG,
    ...(data.config.seo || {}),
    keywords: Array.isArray(data.config.seo?.keywords)
      ? data.config.seo.keywords
      : DEFAULT_SEO_CONFIG.keywords,
  }));

  const [keywordInput, setKeywordInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    setForm({
      ...DEFAULT_SEO_CONFIG,
      ...(data.config.seo || {}),
      keywords: Array.isArray(data.config.seo?.keywords)
        ? data.config.seo.keywords
        : DEFAULT_SEO_CONFIG.keywords,
    });
  }, [data.config.seo]);

  const addKeywords = (raw: string) => {
    const incoming = raw
      .split(',')
      .map((k) => k.trim())
      .filter(Boolean);
    if (incoming.length === 0) return;

    setForm((prev) => {
      const existingLower = new Set(prev.keywords.map((k) => k.toLowerCase()));
      const merged = [...prev.keywords];
      for (const kw of incoming) {
        if (merged.length >= 30) break;
        if (!existingLower.has(kw.toLowerCase())) {
          merged.push(kw.slice(0, 60));
          existingLower.add(kw.toLowerCase());
        }
      }
      return { ...prev, keywords: merged };
    });
    setKeywordInput('');
  };

  const removeKeyword = (index: number) => {
    setForm((prev) => ({
      ...prev,
      keywords: prev.keywords.filter((_, i) => i !== index),
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setError(null);
    setSuccess(null);
    setFieldErrors({});

    // Include any pending typed keyword before saving
    let finalKeywords = [...form.keywords];
    if (keywordInput.trim()) {
      const pending = keywordInput
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean);
      const lowerSet = new Set(finalKeywords.map((k) => k.toLowerCase()));
      for (const kw of pending) {
        if (finalKeywords.length < 30 && !lowerSet.has(kw.toLowerCase())) {
          finalKeywords.push(kw.slice(0, 60));
          lowerSet.add(kw.toLowerCase());
        }
      }
      setKeywordInput('');
    }

    const payload: SeoConfig = {
      ...form,
      keywords: finalKeywords,
    };

    const parsed = seoFormSchema.safeParse(payload);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || 'form');
        if (!next[key]) next[key] = issue.message;
      }
      setFieldErrors(next);
      setError('Please fix the highlighted SEO fields.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await api.put<{ success: boolean; message: string; data: SiteConfig }>(
        '/config/seo',
        parsed.data
      );
      syncConfigFromAdmin(res.data);
      applySeoMetadata(res.data.seo);
      router.refresh();
      setForm(res.data.seo);
      setSuccess('SEO meta tags, browser tab title & tab icon saved and applied live!');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      } else {
        setError(err instanceof Error ? err.message : 'Failed to save SEO settings.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const effectiveTitle = form.metaTitle.trim() || form.tabTitle.trim() || 'Terminal Portfolio OS';
  const effectiveDescription =
    form.metaDescription.trim() ||
    'Interactive desktop-style terminal portfolio showcasing software engineering projects and skills.';
  const previewDomain = (() => {
    if (form.canonicalUrl.trim()) {
      try {
        return new URL(form.canonicalUrl.trim()).host;
      } catch {
        return form.canonicalUrl.trim();
      }
    }
    return typeof window !== 'undefined' ? window.location.host : 'localhost';
  })();

  const generatedTagsPreview = [
    `<title>${form.tabTitle.trim() || 'Terminal Portfolio OS'}</title>`,
    form.faviconUrl.trim() ? `<link rel="icon" href="${form.faviconUrl.trim()}" />` : null,
    `<meta name="title" content="${effectiveTitle}" />`,
    form.metaDescription.trim()
      ? `<meta name="description" content="${form.metaDescription.trim()}" />`
      : null,
    form.keywords.length > 0
      ? `<meta name="keywords" content="${form.keywords.join(', ')}" />`
      : null,
    form.author.trim() ? `<meta name="author" content="${form.author.trim()}" />` : null,
    `<meta name="robots" content="${form.robots}" />`,
    `<meta name="theme-color" content="${form.themeColor}" />`,
    form.canonicalUrl.trim() ? `<link rel="canonical" href="${form.canonicalUrl.trim()}" />` : null,
    `<meta property="og:title" content="${effectiveTitle}" />`,
    form.metaDescription.trim()
      ? `<meta property="og:description" content="${form.metaDescription.trim()}" />`
      : null,
    form.ogImageUrl.trim() ? `<meta property="og:image" content="${form.ogImageUrl.trim()}" />` : null,
    `<meta name="twitter:card" content="${form.twitterCard}" />`,
    form.twitterHandle.trim()
      ? `<meta name="twitter:creator" content="${form.twitterHandle.trim()}" />`
      : null,
  ]
    .filter(Boolean)
    .join('\n');

  return (
    <form onSubmit={handleSave} className="space-y-6" noValidate>
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-white">SEO, Meta Tags &amp; Browser Tab</h1>
          <p className="text-sm text-slate-400">
            Configure your page title, browser tab icon (favicon), meta keywords, description, and
            social sharing cards.
          </p>
        </div>
        <Button
          type="submit"
          variant="primary"
          size="lg"
          isLoading={isSubmitting}
          loadingText="Saving SEO..."
          leftIcon={<Save className="h-4 w-4" />}
        >
          Save SEO Settings
        </Button>
      </div>

      <ErrorMessage message={error} fieldErrors={fieldErrors} onClose={() => setError(null)} />
      <SuccessMessage message={success} onClose={() => setSuccess(null)} />

      {/* 2-Column Layout: Left Controls + Right Sticky Live Previews */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* LEFT COLUMN */}
        <div className="space-y-6 lg:col-span-7">
          {/* 1. Browser Tab Title & Favicon */}
          <Card variant="admin" padding="lg" className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-sky-400">
                <Globe className="h-4 w-4" />
                Browser Tab Title &amp; Icon (Favicon)
              </div>
              <span className="font-mono text-[11px] text-slate-400">
                {form.tabTitle.length}/100 chars
              </span>
            </div>

            <Input
              label="Browser Tab Title"
              required
              placeholder="e.g. Ahmed Gafar — Software Engineer"
              value={form.tabTitle}
              readOnly={isSubmitting}
              disabled={isSubmitting}
              error={fieldErrors.tabTitle}
              helperText="Appears directly in the browser tab and bookmarks bar."
              onChange={(e) => {
                setForm((p) => ({ ...p, tabTitle: e.target.value }));
                setFieldErrors((fe) => ({ ...fe, tabTitle: '' }));
              }}
            />

            <MediaUploader
              label="Browser Tab Icon / Favicon (PNG, WebP, GIF, JPG — square 64×64 or 512×512 recommended)"
              accept="image"
              value={form.faviconUrl}
              disabled={isSubmitting}
              error={fieldErrors.faviconUrl}
              folder="terminal-portfolio/seo"
              onChange={(url) => {
                setForm((p) => ({ ...p, faviconUrl: url }));
                setFieldErrors((fe) => ({ ...fe, faviconUrl: '' }));
              }}
            />

            {form.faviconUrl && (
              <div className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-950/60 px-3.5 py-2.5">
                <span className="text-xs text-slate-400">Tab icon sizes:</span>
                <div className="flex items-center gap-2.5">
                  <img
                    src={form.faviconUrl}
                    alt="16px favicon preview"
                    className="h-4 w-4 rounded-sm object-contain"
                  />
                  <img
                    src={form.faviconUrl}
                    alt="24px favicon preview"
                    className="h-6 w-6 rounded object-contain"
                  />
                  <img
                    src={form.faviconUrl}
                    alt="32px favicon preview"
                    className="h-8 w-8 rounded-md border border-slate-800 bg-slate-900 p-0.5 object-contain"
                  />
                </div>
              </div>
            )}
          </Card>

          {/* 2. Search Engine Meta Tags */}
          <Card variant="admin" padding="lg" className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-sky-400">
              <Search className="h-4 w-4" />
              Search Engine Meta Tags
            </div>

            <Input
              label="Meta / Search Result Title"
              placeholder="Leave blank to reuse Browser Tab Title"
              value={form.metaTitle}
              readOnly={isSubmitting}
              disabled={isSubmitting}
              error={fieldErrors.metaTitle}
              helperText={`${form.metaTitle.length}/120 chars (ideal: 50–60 characters)`}
              onChange={(e) => setForm((p) => ({ ...p, metaTitle: e.target.value }))}
            />

            <Textarea
              label="Meta Description"
              rows={3}
              placeholder="Write a concise summary of your portfolio, skills, and engineering focus for Google and social previews..."
              value={form.metaDescription}
              readOnly={isSubmitting}
              disabled={isSubmitting}
              error={fieldErrors.metaDescription}
              helperText={`${form.metaDescription.length}/320 chars (ideal: 120–160 characters)`}
              onChange={(e) => setForm((p) => ({ ...p, metaDescription: e.target.value }))}
            />

            {/* Keywords Tag Editor */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-slate-300">
                  Meta Keywords ({form.keywords.length}/30)
                </label>
                <span className="text-[11px] text-slate-500">
                  Press Enter or comma to add keywords
                </span>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. Full-Stack Engineer, React, Node.js, DevOps"
                  value={keywordInput}
                  disabled={isSubmitting || form.keywords.length >= 30}
                  onChange={(e) => setKeywordInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ',') {
                      e.preventDefault();
                      addKeywords(keywordInput);
                    }
                  }}
                  className="flex-1 rounded-lg border border-slate-700/90 bg-slate-950/80 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 outline-none focus:border-sky-400"
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  disabled={isSubmitting || !keywordInput.trim() || form.keywords.length >= 30}
                  leftIcon={<Plus className="h-3.5 w-3.5" />}
                  onClick={() => addKeywords(keywordInput)}
                >
                  Add
                </Button>
              </div>

              {form.keywords.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {form.keywords.map((kw, idx) => (
                    <span
                      key={`${kw}-${idx}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/30 bg-sky-500/15 px-2.5 py-1 font-mono text-[11px] text-sky-300"
                    >
                      <span>{kw}</span>
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => removeKeyword(idx)}
                        aria-label={`Remove keyword ${kw}`}
                        className="rounded-full p-0.5 transition hover:bg-rose-500 hover:text-white"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Author Meta Tag"
                placeholder="e.g. Ahmed Gafar"
                value={form.author}
                readOnly={isSubmitting}
                disabled={isSubmitting}
                error={fieldErrors.author}
                onChange={(e) => setForm((p) => ({ ...p, author: e.target.value }))}
              />
              <Input
                label="Canonical URL (Optional)"
                placeholder="https://yourdomain.com"
                value={form.canonicalUrl}
                readOnly={isSubmitting}
                disabled={isSubmitting}
                error={fieldErrors.canonicalUrl}
                onChange={(e) => {
                  setForm((p) => ({ ...p, canonicalUrl: e.target.value }));
                  setFieldErrors((fe) => ({ ...fe, canonicalUrl: '' }));
                }}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Select
                label="Robots Indexing"
                value={form.robots}
                disabled={isSubmitting}
                onChange={(e) =>
                  setForm((p) => ({ ...p, robots: e.target.value as SeoRobotsDirective }))
                }
                options={[
                  { label: 'index, follow (Recommended)', value: 'index, follow' },
                  { label: 'noindex, nofollow (Hide from search)', value: 'noindex, nofollow' },
                  { label: 'index, nofollow', value: 'index, nofollow' },
                  { label: 'noindex, follow', value: 'noindex, follow' },
                ]}
              />

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">
                  Browser Theme Color (`meta theme-color`)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    disabled={isSubmitting}
                    value={form.themeColor}
                    onChange={(e) => setForm((p) => ({ ...p, themeColor: e.target.value }))}
                    className="h-9 w-12 cursor-pointer rounded border border-slate-700 bg-slate-950 p-0.5"
                  />
                  <input
                    type="text"
                    disabled={isSubmitting}
                    value={form.themeColor}
                    onChange={(e) => setForm((p) => ({ ...p, themeColor: e.target.value }))}
                    className="flex-1 rounded-lg border border-slate-700/90 bg-slate-950/80 px-3 py-2 font-mono text-xs text-slate-100 outline-none focus:border-sky-400"
                  />
                </div>
                {fieldErrors.themeColor && (
                  <p className="text-xs font-medium text-rose-400">{fieldErrors.themeColor}</p>
                )}
              </div>
            </div>
          </Card>

          {/* 3. Open Graph & Twitter Social Card */}
          <Card variant="admin" padding="lg" className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-sky-400">
              <Share2 className="h-4 w-4" />
              Open Graph &amp; Social Sharing Card
            </div>

            <MediaUploader
              label="Social Preview Image (og:image — 1200×630 recommended)"
              accept="image"
              value={form.ogImageUrl}
              disabled={isSubmitting}
              error={fieldErrors.ogImageUrl}
              folder="terminal-portfolio/seo"
              onChange={(url) => {
                setForm((p) => ({ ...p, ogImageUrl: url }));
                setFieldErrors((fe) => ({ ...fe, ogImageUrl: '' }));
              }}
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Select
                label="Twitter / X Card Layout"
                value={form.twitterCard}
                disabled={isSubmitting}
                onChange={(e) =>
                  setForm((p) => ({ ...p, twitterCard: e.target.value as SeoTwitterCard }))
                }
                options={[
                  { label: 'Large Summary Image (Recommended)', value: 'summary_large_image' },
                  { label: 'Compact Summary Card', value: 'summary' },
                ]}
              />

              <Input
                label="Twitter / X Handle (Optional)"
                placeholder="@ahmedg3far"
                value={form.twitterHandle}
                readOnly={isSubmitting}
                disabled={isSubmitting}
                error={fieldErrors.twitterHandle}
                onChange={(e) => setForm((p) => ({ ...p, twitterHandle: e.target.value }))}
              />
            </div>
          </Card>

          {/* 4. Search Engine Verification & AI/LLM Indexing Endpoints */}
          <Card variant="admin" padding="lg" className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-sky-400">
              <Search className="h-4 w-4" />
              Google / Bing Verification &amp; AI Search Endpoints
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Google Search Console Verification Code"
                placeholder="Paste content token from google-site-verification"
                value={form.googleSiteVerification || ''}
                readOnly={isSubmitting}
                disabled={isSubmitting}
                error={fieldErrors.googleSiteVerification}
                onChange={(e) =>
                  setForm((p) => ({ ...p, googleSiteVerification: e.target.value }))
                }
              />
              <Input
                label="Bing / Copilot Webmaster Verification Code"
                placeholder="Paste content token from msvalidate.01"
                value={form.bingSiteVerification || ''}
                readOnly={isSubmitting}
                disabled={isSubmitting}
                error={fieldErrors.bingSiteVerification}
                onChange={(e) => setForm((p) => ({ ...p, bingSiteVerification: e.target.value }))}
              />
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 text-xs text-slate-300">
              <p className="font-semibold text-white">Live Search &amp; AI Crawler Endpoints</p>
              <p className="mt-1 text-[11px] text-slate-400">
                Submit your sitemap in Google Search Console &amp; Bing Webmaster Tools. AI engines
                (ChatGPT, Gemini, Perplexity, Claude) automatically discover your structured pages
                and <code className="text-sky-300">/llms.txt</code>.
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2 font-mono text-[11px]">
                {['/sitemap.xml', '/robots.txt', '/llms.txt', '/llms-full.txt'].map(
                  (ep) => (
                    <a
                      key={ep}
                      href={ep}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-md border border-sky-400/30 bg-sky-500/10 px-2.5 py-1 text-sky-300 transition hover:bg-sky-500/20"
                    >
                      {ep}
                    </a>
                  )
                )}
              </div>
            </div>
          </Card>
        </div>

        {/* RIGHT COLUMN: Sticky Live Previews */}
        <div className="space-y-4 lg:sticky lg:top-6 lg:col-span-5">
          {/* 1. Browser Tab Preview */}
          <Card variant="admin" padding="md" className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
              <Sparkles className="h-3.5 w-3.5 text-sky-400" />
              Live Browser Tab Preview
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950/90">
              {/* Simulated Browser Tab Strip */}
              <div className="flex items-end gap-2 border-b border-slate-800 px-3 pt-2.5">
                <div className="flex items-center gap-1.5 pb-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                </div>

                {/* Active Tab */}
                <div className="flex max-w-[230px] items-center gap-2 rounded-t-lg border border-b-0 border-slate-800 bg-slate-900 px-3 py-1.5">
                  {form.faviconUrl ? (
                    <img
                      src={form.faviconUrl}
                      alt="Tab icon"
                      className="h-3.5 w-3.5 shrink-0 rounded-sm object-contain"
                    />
                  ) : (
                    <Terminal className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                  )}
                  <span className="truncate text-[11px] font-medium text-white">
                    {form.tabTitle.trim() || 'Terminal Portfolio OS'}
                  </span>
                  <X className="ml-1 h-3 w-3 shrink-0 text-slate-500" />
                </div>
              </div>

              {/* Simulated Address Bar */}
              <div className="flex items-center gap-2 bg-slate-900 px-3 py-2 font-mono text-[11px] text-slate-400">
                <Globe className="h-3 w-3 shrink-0 text-slate-500" />
                <span className="truncate">
                  {form.canonicalUrl.trim() || `https://${previewDomain}`}
                </span>
              </div>
            </div>
          </Card>

          {/* 2. Search Engine Result Preview */}
          <Card variant="admin" padding="md" className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
              <Search className="h-3.5 w-3.5 text-sky-400" />
              Search Engine Snippet Preview
            </div>

            <div className="space-y-1.5 rounded-xl border border-slate-800 bg-slate-950/75 p-4">
              <div className="flex items-center gap-2">
                {form.faviconUrl ? (
                  <img
                    src={form.faviconUrl}
                    alt="Site icon"
                    className="h-4 w-4 rounded-full object-contain"
                  />
                ) : (
                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-slate-800 text-sky-400">
                    <Terminal className="h-2.5 w-2.5" />
                  </span>
                )}
                <span className="truncate font-mono text-[11px] text-slate-400">
                  {form.canonicalUrl.trim() || `https://${previewDomain}`}
                </span>
              </div>
              <p className="admin-share-url line-clamp-1 text-base font-semibold">
                {effectiveTitle}
              </p>
              <p className="line-clamp-2 text-xs leading-relaxed text-slate-400">
                {effectiveDescription}
              </p>
            </div>
          </Card>

          {/* 3. Open Graph Social Preview */}
          <Card variant="admin" padding="md" className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
              <Share2 className="h-3.5 w-3.5 text-sky-400" />
              Social Share Card Preview
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950/75">
              {form.ogImageUrl ? (
                <img
                  src={form.ogImageUrl}
                  alt="Social share preview"
                  className="h-36 w-full object-cover"
                />
              ) : (
                <div className="flex h-28 items-center justify-center gap-2 border-b border-slate-800 text-xs text-slate-500">
                  <ImageIcon className="h-4 w-4" />
                  <span>No og:image uploaded yet</span>
                </div>
              )}
              <div className="space-y-1 p-3.5">
                <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  {previewDomain}
                </p>
                <p className="line-clamp-1 text-sm font-semibold text-white">{effectiveTitle}</p>
                <p className="line-clamp-2 text-xs text-slate-400">{effectiveDescription}</p>
              </div>
            </div>
          </Card>

          {/* 4. Generated HTML Head Tags */}
          <Card variant="admin" padding="md" className="space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
              <Code2 className="h-3.5 w-3.5 text-sky-400" />
              Injected `&lt;head&gt;` Meta Tags
            </div>
            <pre className="max-h-48 overflow-auto rounded-xl border border-slate-800 bg-slate-950/80 p-3 font-mono text-[10.5px] leading-relaxed text-slate-300">
              {generatedTagsPreview}
            </pre>
          </Card>
        </div>
      </div>
    </form>
  );
};

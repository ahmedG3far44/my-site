'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Layers,
  Link2,
  MessageSquare,
  Plug,
  RefreshCw,
  Search,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { DeliveryStage, TrackedProjectResult } from '../../types';
import { api, ApiError } from '../../services/api';
import { formatFileSize, getContactMethodMeta } from '../../data/contactMethods';
import { formatCurrencyAmount, formatUtcTimestamp } from '../../utils/currencyFormat';
import { Button, Card, ErrorMessage } from '../ui';

const RECENT_QUOTES_STORAGE_KEY = 'terminal_portfolio_recent_quotes';

export function saveRecentTrackedReference(referenceCode: string): void {
  try {
    const clean = referenceCode.trim().toUpperCase();
    if (!clean) return;
    const raw = window.localStorage.getItem(RECENT_QUOTES_STORAGE_KEY);
    const list: string[] = raw ? (JSON.parse(raw) as string[]) : [];
    const next = [clean, ...list.filter((c) => c !== clean)].slice(0, 5);
    window.localStorage.setItem(RECENT_QUOTES_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function loadRecentTrackedReferences(): string[] {
  try {
    const raw = window.localStorage.getItem(RECENT_QUOTES_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string' && x.trim().length > 0).slice(0, 5)
      : [];
  } catch {
    return [];
  }
}

const DELIVERY_STEPS: { id: DeliveryStage; label: string; shortLabel: string }[] = [
  { id: 'submitted', label: 'Submitted', shortLabel: 'Submitted' },
  { id: 'under_review', label: 'Under Review', shortLabel: 'Review' },
  { id: 'approved', label: 'Approved', shortLabel: 'Approved' },
  { id: 'in_progress', label: 'In Development', shortLabel: 'Building' },
  { id: 'testing_qa', label: 'Testing & QA', shortLabel: 'Testing' },
  { id: 'delivered', label: 'Delivered', shortLabel: 'Delivered' },
];

const STAGE_INDEX: Record<DeliveryStage, number> = {
  submitted: 0,
  under_review: 1,
  approved: 2,
  in_progress: 3,
  testing_qa: 4,
  delivered: 5,
  rejected: -1,
};

const STAGE_LABEL: Record<DeliveryStage, string> = {
  submitted: 'Submitted & Queued',
  under_review: 'Under Technical Review',
  approved: 'Approved — Kickoff',
  in_progress: 'In Active Development',
  testing_qa: 'Testing & Quality Assurance',
  delivered: 'Delivered & Completed',
  rejected: 'Request Closed',
};

function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return 'TBD';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'TBD';
  return d.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

interface ProjectTrackerProps {
  initialReferenceCode?: string;
}

export const ProjectTracker: React.FC<ProjectTrackerProps> = ({ initialReferenceCode = '' }) => {
  const [query, setQuery] = useState(initialReferenceCode);
  const [recentRefs, setRecentRefs] = useState<string[]>(() => loadRecentTrackedReferences());
  const [tracked, setTracked] = useState<TrackedProjectResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const performLookup = async (rawCode: string) => {
    const clean = rawCode.trim().toUpperCase();
    if (!clean) {
      setError('Please enter your project reference ID (for example: QT-2026-A1B2C3).');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await api.get<{ success: boolean; data: TrackedProjectResult }>(
        `/quotations/track/${encodeURIComponent(clean)}`,
        { cache: 'no-store' }
      );
      setTracked(res.data);
      setQuery(res.data.referenceCode);
      saveRecentTrackedReference(res.data.referenceCode);
      setRecentRefs(loadRecentTrackedReferences());
    } catch (err) {
      setTracked(null);
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError(err instanceof Error ? err.message : 'Unable to look up project right now.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialReferenceCode.trim()) {
      setQuery(initialReferenceCode.trim().toUpperCase());
      void performLookup(initialReferenceCode);
    }
  }, [initialReferenceCode]);

  const handleSubmitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!loading) {
      void performLookup(query);
    }
  };

  const handleCopyRef = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard errors
    }
  };

  const formatPrice = (amount: number) => {
    if (!tracked) return String(amount);
    return formatCurrencyAmount(
      amount,
      tracked.currencyCode,
      tracked.currencySymbol,
      tracked.decimals
    );
  };

  const currentStageIdx = tracked ? STAGE_INDEX[tracked.deliveryStage] : -1;
  const isRejected = tracked?.deliveryStage === 'rejected' || tracked?.status === 'rejected';
  const isDelivered = tracked?.deliveryStage === 'delivered';

  return (
    <div className="space-y-5">
      {/* Search Card */}
      <Card variant="terminal" padding="md" className="space-y-4">
        <div className="space-y-1">
          <h3 className="text-sm font-bold sm:text-base">Track Your Submitted Project</h3>
          <p className="text-xs leading-relaxed opacity-75">
            Enter your quotation reference ID (e.g. <span className="font-mono terminal-accent-text">QT-2026-A1B2C3</span>) to check live delivery progress, expected duration, and your submitted order items.
          </p>
        </div>

        <form onSubmit={handleSubmitSearch} className="flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 opacity-55" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value.toUpperCase());
                if (error) setError(null);
              }}
              placeholder="Enter Project ID (e.g. QT-2026-XXXXXX)"
              disabled={loading}
              className="w-full rounded-xl border border-white/15 bg-black/35 py-2.5 pr-4 pl-10 font-mono text-sm uppercase tracking-wide placeholder:normal-case placeholder:tracking-normal placeholder:opacity-50 focus:border-[var(--terminal-accent)] focus:outline-none"
            />
          </div>

          <Button
            type="submit"
            variant="accent"
            size="md"
            isLoading={loading}
            loadingText="Searching..."
            leftIcon={<Search className="h-4 w-4" />}
          >
            Track Project
          </Button>
        </form>

        {recentRefs.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <span className="font-mono text-[10px] uppercase tracking-wider opacity-55">
              Recent IDs:
            </span>
            {recentRefs.map((refCode) => (
              <button
                key={refCode}
                type="button"
                disabled={loading}
                onClick={() => {
                  setQuery(refCode);
                  void performLookup(refCode);
                }}
                className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] transition ${
                  tracked?.referenceCode === refCode
                    ? 'terminal-accent-soft font-semibold'
                    : 'border-white/10 bg-white/[0.04] opacity-80 hover:border-white/25 hover:bg-white/10 hover:opacity-100'
                }`}
              >
                {refCode}
              </button>
            ))}
          </div>
        )}

        <ErrorMessage message={error} onClose={() => setError(null)} />
      </Card>

      {/* Empty Hint State */}
      {!tracked && !loading && !error && (
        <Card variant="terminal" padding="lg" className="py-10 text-center space-y-2.5">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-white/[0.04] terminal-accent-text">
            <FileSpreadsheet className="h-5 w-5" />
          </div>
          <p className="text-sm font-semibold">Ready to look up your project</p>
          <p className="mx-auto max-w-md text-xs leading-relaxed opacity-70">
            Use the reference ID provided when you submitted your quotation request to view real-time
            delivery progress, expected duration, and itemized pricing.
          </p>
        </Card>
      )}

      {/* Tracked Project Details & Delivery Progress */}
      {tracked && (
        <div className="space-y-5">
          {/* Delivery Progress Card */}
          <Card variant="terminal" padding="lg" className="space-y-5">
            {/* Top Row: Reference, Title, Refresh & Countdown Pill */}
            <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-4 sm:flex-row sm:items-start">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCopyRef(tracked.referenceCode)}
                    title="Copy Reference ID"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-black/35 px-2.5 py-1 font-mono text-xs font-bold terminal-accent-text transition hover:border-white/30"
                  >
                    <span>{tracked.referenceCode}</span>
                    {copied ? (
                      <Check className="h-3 w-3 text-emerald-400" />
                    ) : (
                      <Copy className="h-3 w-3 opacity-70" />
                    )}
                  </button>

                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
                      isRejected
                        ? 'border-rose-400/40 bg-rose-500/15 text-rose-300'
                        : isDelivered
                          ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                          : 'terminal-accent-soft'
                    }`}
                  >
                    {isRejected ? (
                      <XCircle className="h-3 w-3" />
                    ) : isDelivered ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : (
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full terminal-accent-bg" />
                    )}
                    {STAGE_LABEL[tracked.deliveryStage]}
                  </span>
                </div>

                <div>
                  <h3 className="text-lg font-bold sm:text-xl">
                    {tracked.orderItems.projectType.name}
                  </h3>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs opacity-75">
                    <span>
                      Client: <strong className="opacity-100">{tracked.clientName}</strong>
                    </span>
                    {tracked.company && (
                      <span className="inline-flex items-center gap-1">
                        <Building2 className="h-3 w-3" />
                        {tracked.company}
                      </span>
                    )}
                    <span>
                      Submitted {formatShortDate(tracked.timeline.submittedAt)}
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 sm:flex-col sm:items-end">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void performLookup(tracked.referenceCode)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[11px] opacity-75 transition hover:border-white/25 hover:opacity-100"
                >
                  <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
              </div>
            </div>

            {/* Progress Bar & Delivery Milestone Stepper */}
            {isRejected ? (
              <div className="flex items-start gap-2.5 rounded-xl border border-rose-400/35 bg-rose-500/10 p-3.5 text-xs text-rose-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <div>
                  <p className="font-semibold">This quotation request is closed.</p>
                  <p className="mt-0.5 opacity-85">
                    {tracked.clientStatusNote ||
                      'Please reach out via the Contact section or submit a revised project scope.'}
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between font-mono text-xs">
                    <span className="opacity-75">Delivery Progress</span>
                    <span className="font-bold terminal-accent-text tabular-nums">
                      {tracked.deliveryProgressPercent}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full border border-white/10 bg-black/40">
                    <div
                      className="h-full rounded-full terminal-accent-bg transition-all duration-500 ease-out"
                      style={{ width: `${tracked.deliveryProgressPercent}%` }}
                    />
                  </div>
                </div>

                {/* 6-Stage Milestone Stepper */}
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {DELIVERY_STEPS.map((step, idx) => {
                    const completed = currentStageIdx > idx || isDelivered;
                    const active = currentStageIdx === idx && !isDelivered;
                    return (
                      <div
                        key={step.id}
                        className={`flex flex-col items-center gap-1.5 rounded-xl border px-2 py-2.5 text-center transition ${
                          active
                            ? 'quote-option-card-active'
                            : completed
                              ? 'border-white/15 bg-white/[0.05]'
                              : 'border-white/10 bg-white/[0.02] opacity-55'
                        }`}
                      >
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-full border font-mono text-[10px] font-bold ${
                            completed
                              ? 'border-[var(--terminal-accent)] bg-[var(--terminal-accent)] text-slate-950'
                              : active
                                ? 'border-[var(--terminal-accent)] terminal-accent-text'
                                : 'border-white/20 opacity-70'
                          }`}
                        >
                          {completed ? <Check className="h-3.5 w-3.5 stroke-[3]" /> : idx + 1}
                        </span>
                        <span className="font-mono text-[10px] font-semibold leading-tight">
                          {step.shortLabel}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Developer Public Status Note */}
            {tracked.clientStatusNote && !isRejected && (
              <div className="flex items-start gap-2.5 rounded-xl border border-white/15 bg-white/[0.04] p-3.5 text-xs">
                <MessageSquare className="mt-0.5 h-4 w-4 shrink-0 terminal-accent-text" />
                <div>
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-wider terminal-accent-text">
                    Latest Delivery Update
                  </p>
                  <p className="mt-1 leading-relaxed opacity-90">{tracked.clientStatusNote}</p>
                </div>
              </div>
            )}

            {/* 3-Tile Key Metrics: Total Price, Expected Duration, Effort */}
            {(() => {
              const expectedDays =
                tracked.timeline.expectedDurationDays > 0
                  ? Math.ceil(tracked.timeline.expectedDurationDays - 1e-9)
                  : 0;
              return (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 font-mono">
                  <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
                    <p className="text-[10px] uppercase tracking-wider opacity-60">
                      {tracked.priceApprovedOverride ? 'Approved Price' : 'Estimated Price'}
                    </p>
                    <p className="mt-1 text-base font-bold terminal-accent-text tabular-nums sm:text-lg">
                      {formatPrice(tracked.finalPrice)}
                    </p>
                    <p className="mt-0.5 text-[10px] opacity-65">
                      {tracked.countryName} · {tracked.currencyCode}
                    </p>
                  </div>

                  <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
                    <p className="flex items-center gap-1 text-[10px] uppercase tracking-wider opacity-60">
                      <Calendar className="h-3 w-3" />
                      Expected Duration
                    </p>
                    <p className="mt-1 text-base font-bold tabular-nums sm:text-lg">
                      {expectedDays > 0
                        ? `${expectedDays} ${expectedDays === 1 ? 'day' : 'days'}`
                        : 'TBD'}
                    </p>
                    <p className="mt-0.5 text-[10px] opacity-65">
                      {tracked.timeline.expectedDeliveryDate
                        ? `Target delivery: ${formatShortDate(tracked.timeline.expectedDeliveryDate)}`
                        : tracked.timeline.expectedDurationWeeks > 0
                          ? `~${tracked.timeline.expectedDurationWeeks} ${
                              tracked.timeline.expectedDurationWeeks === 1 ? 'week' : 'weeks'
                            } working time`
                          : tracked.preferredTimeline || 'Standard schedule'}
                    </p>
                  </div>

                  <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
                    <p className="flex items-center gap-1 text-[10px] uppercase tracking-wider opacity-60">
                      <Clock className="h-3 w-3" />
                      Estimated Effort
                    </p>
                    <p className="mt-1 text-base font-bold tabular-nums sm:text-lg">
                      {tracked.timeline.totalEstimatedHours > 0
                        ? `${tracked.timeline.totalEstimatedHours} hrs`
                        : 'Scoped'}
                    </p>
                    <p className="mt-0.5 text-[10px] opacity-65">
                      Updated {formatUtcTimestamp(tracked.timeline.updatedAt)}
                    </p>
                  </div>
                </div>
              );
            })()}
          </Card>

          {/* Submitted Order Items & Prices Breakdown Card */}
          <Card variant="terminal" padding="lg" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 terminal-accent-text" />
                <h3 className="text-sm font-bold sm:text-base">Submitted Order Items &amp; Prices</h3>
              </div>
              <span className="font-mono text-xs opacity-70">
                Currency: <strong className="terminal-accent-text">{tracked.currencyCode}</strong>
              </span>
            </div>

            <div className="divide-y divide-white/10 font-mono text-xs">
              {/* Base Project Type */}
              <div className="flex items-center justify-between gap-3 py-2.5">
                <div>
                  <span className="block text-[10px] uppercase tracking-wider opacity-55">
                    Project Base Type
                  </span>
                  <span className="font-sans text-sm font-semibold">
                    {tracked.orderItems.projectType.name}
                  </span>
                  {tracked.orderItems.projectType.estimatedHours > 0 && (
                    <span className="ml-2 text-[11px] opacity-60">
                      ({tracked.orderItems.projectType.estimatedHours}h)
                    </span>
                  )}
                </div>
                <span className="shrink-0 font-semibold tabular-nums">
                  {formatPrice(tracked.orderItems.projectType.price)}
                </span>
              </div>

              {/* Core Features */}
              {tracked.orderItems.features.length > 0 && (
                <div className="space-y-2 py-3">
                  <p className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-wider opacity-60">
                    <Sparkles className="h-3 w-3 terminal-accent-text" />
                    Core Features ({tracked.orderItems.features.length})
                  </p>
                  {tracked.orderItems.features.map((feat) => (
                    <div key={feat.id} className="flex items-center justify-between gap-3 pl-2">
                      <span className="font-sans text-xs opacity-90">
                        {feat.name}
                        {feat.estimatedHours > 0 && (
                          <span className="ml-1.5 font-mono text-[10px] opacity-55">
                            ({feat.estimatedHours}h)
                          </span>
                        )}
                      </span>
                      <span className="shrink-0 tabular-nums opacity-90">
                        +{formatPrice(feat.price)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Integrations */}
              {tracked.orderItems.integrations.length > 0 && (
                <div className="space-y-2 py-3">
                  <p className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-wider opacity-60">
                    <Plug className="h-3 w-3 terminal-accent-text" />
                    Integrations ({tracked.orderItems.integrations.length})
                  </p>
                  {tracked.orderItems.integrations.map((integ) => (
                    <div key={integ.id} className="flex items-center justify-between gap-3 pl-2">
                      <span className="font-sans text-xs opacity-90">
                        {integ.name}
                        {integ.estimatedHours > 0 && (
                          <span className="ml-1.5 font-mono text-[10px] opacity-55">
                            ({integ.estimatedHours}h)
                          </span>
                        )}
                      </span>
                      <span className="shrink-0 tabular-nums opacity-90">
                        +{formatPrice(integ.price)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Complexity & Scale */}
              <div className="space-y-2 py-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="opacity-80">
                    Complexity: <strong className="opacity-100">{tracked.orderItems.complexity.name}</strong>{' '}
                    ({tracked.orderItems.complexity.multiplierPercent === 0
                      ? 'Base'
                      : `+${tracked.orderItems.complexity.multiplierPercent}%`})
                  </span>
                  <span className="shrink-0 tabular-nums">
                    {tracked.orderItems.complexity.price > 0
                      ? `+${formatPrice(tracked.orderItems.complexity.price)}`
                      : 'Included'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="opacity-80">
                    Project Scale: <strong className="opacity-100">{tracked.orderItems.scale.name}</strong>{' '}
                    ({tracked.orderItems.scale.multiplierPercent === 0
                      ? 'Base'
                      : `+${tracked.orderItems.scale.multiplierPercent}%`})
                  </span>
                  <span className="shrink-0 tabular-nums">
                    {tracked.orderItems.scale.price > 0
                      ? `+${formatPrice(tracked.orderItems.scale.price)}`
                      : 'Included'}
                  </span>
                </div>
              </div>

              {/* Optional Deliverables & Services */}
              {tracked.orderItems.extraServices.length > 0 && (
                <div className="space-y-2 py-3">
                  <p className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-wider opacity-60">
                    <Layers className="h-3 w-3 terminal-accent-text" />
                    Optional Deliverables &amp; Services ({tracked.orderItems.extraServices.length})
                  </p>
                  {tracked.orderItems.extraServices.map((svc) => (
                    <div key={svc.id} className="flex items-center justify-between gap-3 pl-2">
                      <span className="font-sans text-xs opacity-90">
                        {svc.name}
                        {svc.estimatedHours > 0 && (
                          <span className="ml-1.5 font-mono text-[10px] opacity-55">
                            ({svc.estimatedHours}h)
                          </span>
                        )}
                      </span>
                      <span className="shrink-0 tabular-nums opacity-90">
                        +{formatPrice(svc.price)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Final Total Row */}
              <div className="flex items-center justify-between gap-3 pt-3.5 text-sm font-bold">
                <span>
                  {tracked.priceApprovedOverride ? 'Final Approved Total' : 'Total Project Price'}
                </span>
                <span className="text-base terminal-accent-text tabular-nums">
                  {formatPrice(tracked.finalPrice)}
                </span>
              </div>
            </div>

            {(tracked.preferredTimeline ||
              tracked.projectNotes ||
              tracked.preferredContactMethod ||
              (tracked.referenceLinks && tracked.referenceLinks.length > 0) ||
              (tracked.referenceImages && tracked.referenceImages.length > 0) ||
              tracked.briefDocument) && (
              <div className="space-y-3 border-t border-white/10 pt-4 text-xs">
                <div className="flex flex-wrap gap-x-5 gap-y-1.5">
                  {tracked.preferredContactMethod && (
                    <p className="opacity-85">
                      <span className="font-mono text-[11px] opacity-65">Preferred Contact: </span>
                      <strong className="terminal-accent-text">
                        {getContactMethodMeta(tracked.preferredContactMethod).label}
                      </strong>
                    </p>
                  )}
                  {tracked.preferredTimeline && (
                    <p className="opacity-85">
                      <span className="font-mono text-[11px] opacity-65">Preferred Timeline: </span>
                      <strong>{tracked.preferredTimeline}</strong>
                    </p>
                  )}
                </div>

                {tracked.projectNotes && (
                  <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                    <p className="font-mono text-[10px] uppercase tracking-wider opacity-55">
                      Submitted Project Brief
                    </p>
                    <p className="mt-1 whitespace-pre-wrap leading-relaxed opacity-85">
                      {tracked.projectNotes}
                    </p>
                  </div>
                )}

                {tracked.briefDocument && (
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <FileText className="h-4 w-4 shrink-0 terminal-accent-text" />
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{tracked.briefDocument.fileName}</p>
                        {tracked.briefDocument.bytes > 0 && (
                          <p className="font-mono text-[10px] opacity-60">
                            {formatFileSize(tracked.briefDocument.bytes)}
                          </p>
                        )}
                      </div>
                    </div>
                    <a
                      href={tracked.briefDocument.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-white/15 bg-white/[0.05] px-2.5 py-1 font-mono text-[11px] terminal-accent-text transition hover:bg-white/10"
                    >
                      <span>Open Brief</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                )}

                {tracked.referenceLinks && tracked.referenceLinks.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider opacity-60">
                      <Link2 className="h-3 w-3 terminal-accent-text" />
                      Submitted Reference URLs ({tracked.referenceLinks.length})
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {tracked.referenceLinks.map((link, idx) => (
                        <a
                          key={`${link.url}-${idx}`}
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 font-mono text-[11px] transition hover:border-white/25 hover:bg-white/10"
                        >
                          <span>{link.label || link.url}</span>
                          <ExternalLink className="h-3 w-3 terminal-accent-text" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {tracked.referenceImages && tracked.referenceImages.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider opacity-60">
                      <ImageIcon className="h-3 w-3 terminal-accent-text" />
                      Reference Images ({tracked.referenceImages.length})
                    </p>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {tracked.referenceImages.map((img, idx) => (
                        <a
                          key={`${img.url}-${idx}`}
                          href={img.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group overflow-hidden rounded-lg border border-white/10 bg-black/35"
                        >
                          <div className="aspect-video w-full overflow-hidden">
                            <img
                              src={img.url}
                              alt={img.fileName || `Reference ${idx + 1}`}
                              className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                            />
                          </div>
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
};

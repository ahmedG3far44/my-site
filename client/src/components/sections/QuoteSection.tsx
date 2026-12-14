import React, { useEffect, useMemo, useRef, useState } from 'react';
import { z } from 'zod';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Building2,
  Calculator,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Globe,
  Info,
  Layers,
  Loader2,
  Plug,
  PlusCircle,
  RefreshCw,
  Search,
  Send,
  Sliders,
  Sparkles,
} from 'lucide-react';
import {
  CalculatedQuotationResult,
  PublicCountryOption,
  PublicPricingCatalog,
  QuotationItem,
} from '../../types';
import { api, ApiError } from '../../services/api';
import {
  formatCurrencyAmount,
  formatExchangeRate,
  formatUsd,
  formatUtcTimestamp,
} from '../../utils/currencyFormat';
import { Button, Card, ErrorMessage, Input, LoadingSpinner, Textarea } from '../ui';
import { ProjectTracker, saveRecentTrackedReference } from './ProjectTracker';

const clientDetailsSchema = z.object({
  clientName: z.string().trim().min(2, 'Please enter your name (at least 2 characters)'),
  clientEmail: z.string().trim().email('Please enter a valid email address'),
  clientPhone: z.string().trim().max(40).default(''),
  company: z.string().trim().max(120).default(''),
  preferredTimeline: z.string().trim().max(100).default(''),
  projectNotes: z.string().trim().max(3000).default(''),
  disclaimerAcknowledged: z
    .boolean()
    .refine((v) => v === true, 'Please acknowledge that this is an estimate pending approval'),
});

const REGION_LABEL: Record<PublicCountryOption['region'], string> = {
  egypt: 'Egypt',
  gcc: 'GCC Countries',
  other: 'International',
};

type QuoteWorkspaceMode = 'choose' | 'new' | 'track';

export const QuoteSection: React.FC = () => {
  const [mode, setMode] = useState<QuoteWorkspaceMode>('choose');
  const [trackerRefCode, setTrackerRefCode] = useState<string>('');
  const [copiedReceiptRef, setCopiedReceiptRef] = useState(false);

  const [catalog, setCatalog] = useState<PublicPricingCatalog | null>(null);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  // User scope selection (IDs only — backend computes all prices)
  const [countryCode, setCountryCode] = useState<string>('EG');
  const [projectTypeId, setProjectTypeId] = useState<string>('');
  const [featureIds, setFeatureIds] = useState<string[]>([]);
  const [integrationIds, setIntegrationIds] = useState<string[]>([]);
  const [complexityId, setComplexityId] = useState<string>('');
  const [scaleId, setScaleId] = useState<string>('');
  const [extraServiceIds, setExtraServiceIds] = useState<string[]>([]);

  // Backend calculation result
  const [calculation, setCalculation] = useState<CalculatedQuotationResult | null>(null);
  const [calculating, setCalculating] = useState(false);
  const [calcError, setCalcError] = useState<{ message: string; code?: string } | null>(null);
  const [showUsdBreakdown, setShowUsdBreakdown] = useState(false);

  // Client quotation submission state
  const [showSubmitForm, setShowSubmitForm] = useState(false);
  const [clientForm, setClientForm] = useState({
    clientName: '',
    clientEmail: '',
    clientPhone: '',
    company: '',
    preferredTimeline: '',
    projectNotes: '',
    disclaimerAcknowledged: false,
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedQuote, setSubmittedQuote] = useState<QuotationItem | null>(null);

  const calcRequestSeq = useRef(0);

  const loadCatalog = async (options: { silent?: boolean } = {}) => {
    const { silent = false } = options;
    if (!silent) {
      setLoadingCatalog(true);
      setCatalogError(null);
    }
    try {
      const res = await api.get<{ success: boolean; data: PublicPricingCatalog }>(
        '/pricing/catalog',
        { cache: 'no-store' }
      );
      const data = res.data;
      setCatalog(data);

      setCountryCode((prev) => {
        if (prev && data.countries.some((c) => c.code === prev)) return prev;
        const defaultCountry = data.countries.find((c) => c.code === 'EG') || data.countries[0];
        return defaultCountry?.code || 'OTHER';
      });
      setProjectTypeId((prev) =>
        prev && data.projectTypes.some((p) => p.id === prev)
          ? prev
          : data.projectTypes[0]?.id || ''
      );
      setComplexityId((prev) =>
        prev && data.complexityLevels.some((c) => c.id === prev)
          ? prev
          : data.complexityLevels[0]?.id || ''
      );
      setScaleId((prev) =>
        prev && data.scaleLevels.some((s) => s.id === prev) ? prev : data.scaleLevels[0]?.id || ''
      );
    } catch (err) {
      if (!silent) {
        setCatalogError(
          err instanceof Error ? err.message : 'Unable to load pricing catalog right now.'
        );
      }
    } finally {
      if (!silent) {
        setLoadingCatalog(false);
      }
    }
  };

  useEffect(() => {
    void loadCatalog();
  }, []);

  // Automatically sync with backend pricing settings if Admin updated the rate while tab was inactive
  useEffect(() => {
    const handleFocusSync = () => {
      if (document.visibilityState === 'visible') {
        void loadCatalog({ silent: true });
      }
    };
    window.addEventListener('focus', handleFocusSync);
    document.addEventListener('visibilitychange', handleFocusSync);
    return () => {
      window.removeEventListener('focus', handleFocusSync);
      document.removeEventListener('visibilitychange', handleFocusSync);
    };
  }, []);

  // Debounced backend calculation whenever selections or country change
  useEffect(() => {
    if (!catalog || !projectTypeId || !complexityId || !scaleId) return;

    const seq = ++calcRequestSeq.current;
    const timer = window.setTimeout(async () => {
      setCalculating(true);
      setCalcError(null);
      try {
        const res = await api.post<{ success: boolean; data: CalculatedQuotationResult }>(
          '/pricing/calculate',
          {
            countryCode,
            projectTypeId,
            featureIds,
            integrationIds,
            complexityId,
            scaleId,
            extraServiceIds,
          },
          { cache: 'no-store' }
        );
        if (seq === calcRequestSeq.current) {
          setCalculation(res.data);
        }
      } catch (err) {
        if (seq === calcRequestSeq.current) {
          setCalculation(null);
          if (err instanceof ApiError) {
            setCalcError({ message: err.message, code: err.code });
          } else {
            setCalcError({
              message: err instanceof Error ? err.message : 'Failed to calculate quotation.',
            });
          }
        }
      } finally {
        if (seq === calcRequestSeq.current) {
          setCalculating(false);
        }
      }
    }, 160);

    return () => window.clearTimeout(timer);
  }, [
    catalog,
    countryCode,
    projectTypeId,
    featureIds,
    integrationIds,
    complexityId,
    scaleId,
    extraServiceIds,
  ]);

  const toggleId = (
    list: string[],
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    id: string
  ) => {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const selectedCountryOption = useMemo(
    () => catalog?.countries.find((c) => c.code === countryCode) || null,
    [catalog, countryCode]
  );

  const groupedCountries = useMemo(() => {
    if (!catalog)
      return { egypt: [], gcc: [], other: [] } as Record<
        PublicCountryOption['region'],
        PublicCountryOption[]
      >;
    return {
      egypt: catalog.countries.filter((c) => c.region === 'egypt'),
      gcc: catalog.countries.filter((c) => c.region === 'gcc'),
      other: catalog.countries.filter((c) => c.region === 'other'),
    };
  }, [catalog]);

  const handleSubmitQuotation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || !calculation) return;

    setSubmitError(null);
    setFieldErrors({});

    const parsed = clientDetailsSchema.safeParse(clientForm);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || 'form');
        if (!next[key]) next[key] = issue.message;
      }
      setFieldErrors(next);
      setSubmitError('Please review the highlighted fields before submitting.');
      return;
    }

    setIsSubmitting(true);
    try {
      // Strictly send ONLY selection IDs, countryCode, and client contact details — NEVER prices!
      const res = await api.post<{
        success: boolean;
        message: string;
        data: QuotationItem;
      }>('/quotations', {
        countryCode,
        projectTypeId,
        featureIds,
        integrationIds,
        complexityId,
        scaleId,
        extraServiceIds,
        ...parsed.data,
      });

      setSubmittedQuote(res.data);
      saveRecentTrackedReference(res.data.referenceCode);
      setShowSubmitForm(false);
    } catch (err) {
      if (err instanceof ApiError) {
        setSubmitError(err.message);
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      } else {
        setSubmitError(err instanceof Error ? err.message : 'Failed to submit quotation.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStartNewEstimate = () => {
    setSubmittedQuote(null);
    setShowSubmitForm(false);
    setClientForm({
      clientName: '',
      clientEmail: '',
      clientPhone: '',
      company: '',
      preferredTimeline: '',
      projectNotes: '',
      disclaimerAcknowledged: false,
    });
    setFieldErrors({});
    setSubmitError(null);
  };

  const handleCopyReceiptRef = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedReceiptRef(true);
      window.setTimeout(() => setCopiedReceiptRef(false), 1800);
    } catch {
      // Ignore clipboard errors
    }
  };

  const handleTrackFromReceipt = (code: string) => {
    setTrackerRefCode(code);
    setSubmittedQuote(null);
    setMode('track');
  };

  // STEP 0: Mode Chooser — First ask client whether to track an existing project or submit a new one
  if (mode === 'choose') {
    return (
      <div className="space-y-6">
        <div className="border-b border-white/10 pb-3.5">
          <h2 className="text-xl font-bold sm:text-2xl">Freelance Projects &amp; Quotes</h2>
          <p className="mt-1 text-xs leading-relaxed opacity-75 sm:text-sm">
            Choose whether you want to start a new freelance project estimate or track the live
            progress of an existing submitted project.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* Choice 1: Submit a New Freelance Project */}
          <button
            type="button"
            onClick={() => setMode('new')}
            className="quote-option-card group flex h-full flex-col justify-between rounded-2xl p-6 text-left"
          >
            <div className="space-y-4">
              <span className="quote-step-badge inline-flex h-11 w-11 items-center justify-center rounded-xl">
                <PlusCircle className="h-5 w-5" />
              </span>

              <div className="space-y-1.5">
                <h3 className="text-base font-bold transition-colors group-hover:text-[var(--terminal-accent)] sm:text-lg">
                  Submit a New Freelance Project
                </h3>
                <p className="text-xs leading-relaxed opacity-75 sm:text-sm">
                  Configure your project type, features, integrations, complexity, and scale to get
                  an instant estimate and submit an official project request.
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5 font-mono text-[10px] opacity-75">
                <span className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5">
                  Scope Builder
                </span>
                <span className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5">
                  Instant Pricing
                </span>
                <span className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5">
                  Multi-Currency
                </span>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-3.5 font-mono text-xs font-semibold terminal-accent-text">
              <span>Start new project estimate</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
            </div>
          </button>

          {/* Choice 2: Track a Previously Submitted Project */}
          <button
            type="button"
            onClick={() => setMode('track')}
            className="quote-option-card group flex h-full flex-col justify-between rounded-2xl p-6 text-left"
          >
            <div className="space-y-4">
              <span className="quote-step-badge inline-flex h-11 w-11 items-center justify-center rounded-xl">
                <Search className="h-5 w-5" />
              </span>

              <div className="space-y-1.5">
                <h3 className="text-base font-bold transition-colors group-hover:text-[var(--terminal-accent)] sm:text-lg">
                  Track a Submitted Project
                </h3>
                <p className="text-xs leading-relaxed opacity-75 sm:text-sm">
                  Already submitted a project? Search using your Reference ID to check delivery
                  progress, expected duration, and itemized order pricing.
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5 font-mono text-[10px] opacity-75">
                <span className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5">
                  Live Progress
                </span>
                <span className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5">
                  Expected Duration
                </span>
                <span className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5">
                  Order Breakdown
                </span>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-3.5 font-mono text-xs font-semibold terminal-accent-text">
              <span>Search &amp; track by ID</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
            </div>
          </button>
        </div>
      </div>
    );
  }

  // TRACK MODE: Search & track submitted projects by Reference ID
  if (mode === 'track') {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3.5">
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setMode('choose')}
              leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}
            >
              Back
            </Button>
            <h2 className="text-xl font-bold sm:text-2xl">Project Delivery Tracker</h2>
          </div>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setMode('new')}
            leftIcon={<PlusCircle className="h-3.5 w-3.5" />}
          >
            Submit New Project
          </Button>
        </div>

        <ProjectTracker initialReferenceCode={trackerRefCode} />
      </div>
    );
  }

  if (loadingCatalog) {
    return (
      <div className="flex min-h-[320px] items-center justify-center">
        <LoadingSpinner label="Loading regional pricing engine..." />
      </div>
    );
  }

  if (catalogError || !catalog) {
    return (
      <Card variant="terminal" padding="lg" className="space-y-4">
        <ErrorMessage
          message={catalogError || 'Pricing catalog is currently unavailable.'}
          onClose={() => setCatalogError(null)}
        />
        <Button
          variant="accent"
          size="sm"
          onClick={() => void loadCatalog()}
          leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
        >
          Retry Loading Estimator
        </Button>
      </Card>
    );
  }

  // Post-submission confirmation receipt card
  if (submittedQuote) {
    const conv = submittedQuote.conversion;
    const formattedFinal = formatCurrencyAmount(
      conv.finalPrice,
      submittedQuote.currencyCode,
      submittedQuote.currencySymbol,
      conv.roundingRule.decimals
    );

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-white/10 pb-3.5">
          <h2 className="text-xl font-bold sm:text-2xl">Quotation Request Received</h2>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-1 font-mono text-xs font-bold text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {submittedQuote.referenceCode}
          </span>
        </div>

        <Card variant="terminal" padding="none" className="overflow-hidden">
          <div className="p-5 sm:p-6 space-y-5">
            {/* Confirmation Banner */}
            <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-center">
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-500/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-400" />
                  Status: {submittedQuote.status.replace('_', ' ')}
                </span>
                <p className="text-sm leading-relaxed opacity-85">
                  Thank you, <strong className="text-white">{submittedQuote.clientName}</strong>.
                  Your project estimate has been locked with the active rate &amp; exchange-rate
                  snapshot and queued for review.
                </p>
                <p className="font-mono text-xs opacity-60">
                  Receipt details logged for {submittedQuote.clientEmail}
                </p>
              </div>
            </div>

            {/* 3-Column Locked Snapshot Highlights */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="quote-summary-hero rounded-xl p-4">
                <p className="font-mono text-[10px] uppercase tracking-wider opacity-65">
                  Estimated Total ({submittedQuote.currencyCode})
                </p>
                <p className="mt-1 font-mono text-2xl font-bold terminal-accent-text tabular-nums">
                  {formattedFinal}
                </p>
                <p className="mt-0.5 font-mono text-[11px] opacity-65">
                  Base USD: {formatUsd(submittedQuote.usdBreakdown.subtotalUsd)}
                </p>
              </div>

              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <p className="font-mono text-[10px] uppercase tracking-wider opacity-60">
                  Estimated Effort
                </p>
                <p className="mt-1 font-mono text-xl font-bold text-white tabular-nums">
                  {submittedQuote.effortEstimate
                    ? `${submittedQuote.effortEstimate.totalEstimatedHours} hrs`
                    : 'Locked'}
                </p>
                <p className="mt-0.5 font-mono text-[11px] opacity-65">
                  {submittedQuote.effortEstimate
                    ? (() => {
                        const ceiledDays = Math.ceil(
                          submittedQuote.effortEstimate.estimatedWorkingDays - 1e-9
                        );
                        return `${ceiledDays} ${ceiledDays === 1 ? 'day' : 'days'} · ${submittedQuote.effortEstimate.estimatedWeeks} ${
                          submittedQuote.effortEstimate.estimatedWeeks === 1 ? 'week' : 'weeks'
                        }`;
                      })()
                    : 'Pending review'}
                </p>
              </div>

              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <p className="font-mono text-[10px] uppercase tracking-wider opacity-60">
                  Locked Hourly Rate
                </p>
                <p className="mt-1 font-mono text-xl font-bold terminal-accent-text tabular-nums">
                  {submittedQuote.pricingSnapshot
                    ? `${formatUsd(submittedQuote.pricingSnapshot.hourlyRateUsd)}/hr`
                    : 'USD'}
                </p>
                <p className="mt-0.5 font-mono text-[11px] opacity-65">
                  {submittedQuote.countryName} · {submittedQuote.currencyCode}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2.5 rounded-xl border border-white/10 bg-white/[0.03] p-4 font-mono text-xs">
                <p className="text-[10px] font-semibold tracking-wider uppercase terminal-accent-text">
                  Billing &amp; FX Snapshot
                </p>
                <div className="flex justify-between">
                  <span className="opacity-70">Country:</span>
                  <span className="font-semibold">{submittedQuote.countryName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="opacity-70">Currency:</span>
                  <span className="font-semibold">{submittedQuote.currencyCode}</span>
                </div>
                <div className="flex justify-between">
                  <span className="opacity-70">Exchange Rate:</span>
                  <span>
                    1 USD = {formatExchangeRate(conv.exchangeRate)} {submittedQuote.currencyCode}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="opacity-70">Rate Timestamp:</span>
                  <span>{formatUtcTimestamp(conv.exchangeRateTimestamp)}</span>
                </div>
              </div>

              <div className="space-y-2.5 rounded-xl border border-white/10 bg-white/[0.03] p-4 font-mono text-xs">
                <p className="text-[10px] font-semibold tracking-wider uppercase terminal-accent-text">
                  Selected Scope
                </p>
                <div className="flex justify-between gap-2">
                  <span className="opacity-70">Project Type:</span>
                  <span className="text-right font-semibold">{submittedQuote.projectType.name}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="opacity-70">Complexity:</span>
                  <span>
                    {submittedQuote.complexity.name} (+{submittedQuote.complexity.multiplierPercent}
                    %)
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="opacity-70">Scale:</span>
                  <span>
                    {submittedQuote.scale.name} (+{submittedQuote.scale.multiplierPercent}%)
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="opacity-70">Add-ons:</span>
                  <span>
                    {submittedQuote.features.length} features · {submittedQuote.integrations.length}{' '}
                    integrations · {submittedQuote.extraServices.length} extras
                  </span>
                </div>
              </div>
            </div>

            {conv.isStaleRate && conv.staleRateWarning && (
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-400/35 bg-amber-500/10 p-3 text-xs text-amber-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <p>{conv.staleRateWarning}</p>
              </div>
            )}

            <div className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-white/[0.03] p-3.5 text-xs opacity-80">
              <Info className="mt-0.5 h-4 w-4 shrink-0 terminal-accent-text" />
              <p>{catalog.disclaimerText}</p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <Button
                type="button"
                variant="secondary"
                size="md"
                onClick={() => void handleCopyReceiptRef(submittedQuote.referenceCode)}
                leftIcon={
                  copiedReceiptRef ? (
                    <Check className="h-4 w-4 text-emerald-400" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )
                }
              >
                {copiedReceiptRef ? 'Reference ID Copied!' : `Copy ID: ${submittedQuote.referenceCode}`}
              </Button>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  onClick={handleStartNewEstimate}
                >
                  Start New Estimate
                </Button>
                <Button
                  type="button"
                  variant="accent"
                  size="md"
                  onClick={() => handleTrackFromReceipt(submittedQuote.referenceCode)}
                  leftIcon={<Search className="h-4 w-4" />}
                >
                  Track This Project
                </Button>
              </div>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  const hoursPerDay = catalog.pricingSettings.productiveHoursPerDay || 6;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3.5">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setMode('choose')}
            leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}
          >
            Back
          </Button>
          <h2 className="text-xl font-bold sm:text-2xl">Project Cost Estimator</h2>
        </div>

        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => setMode('track')}
          leftIcon={<Search className="h-3.5 w-3.5" />}
        >
          Track Submitted Project
        </Button>
      </div>

      {/* Step 01: Country & Billing Currency Selector Card */}
      <Card variant="terminal" padding="md" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <span className="quote-step-badge inline-flex h-6 w-6 items-center justify-center rounded-md font-mono text-[11px] font-bold">
              01
            </span>
            <div>
              <span className="flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider">
                <Globe className="h-3.5 w-3.5 terminal-accent-text" />
                Select Your Country &amp; Billing Currency
              </span>
            </div>
          </div>
          {selectedCountryOption && (
            <span className="rounded-lg border border-white/10 bg-black/30 px-2.5 py-1 font-mono text-[11px]">
              Currency:{' '}
              <strong className="terminal-accent-text">
                {selectedCountryOption.currencyCode} ({selectedCountryOption.currencySymbol})
              </strong>
            </span>
          )}
        </div>

        <div className="space-y-3">
          {(['egypt', 'gcc', 'other'] as const).map((regionKey) => {
            const list = groupedCountries[regionKey];
            if (list.length === 0) return null;
            return (
              <div key={regionKey} className="space-y-1.5">
                <p className="font-mono text-[10px] font-semibold tracking-wider uppercase opacity-55">
                  {REGION_LABEL[regionKey]}
                </p>
                <div className="flex flex-wrap gap-2">
                  {list.map((c) => {
                    const active = countryCode === c.code;
                    return (
                      <button
                        key={c.code}
                        type="button"
                        onClick={() => setCountryCode(c.code)}
                        className={`quote-option-card inline-flex items-center gap-2 rounded-xl px-3 py-2 font-mono text-xs ${
                          active ? 'quote-option-card-active font-semibold' : 'opacity-85 hover:opacity-100'
                        }`}
                      >
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border text-[9px] ${
                            active
                              ? 'border-[var(--terminal-accent)] bg-[var(--terminal-accent)] text-slate-950'
                              : 'border-white/25 bg-black/30'
                          }`}
                        >
                          {active && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                        </span>
                        <span>{c.name}</span>
                        <span className="rounded-md border border-white/10 bg-black/35 px-1.5 py-0.5 text-[10px] opacity-85">
                          {c.currencyCode}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Main 2-Column Estimator Grid */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        {/* LEFT COLUMN: Interactive Scope Configurator */}
        <div className="space-y-5 lg:col-span-7">
          {/* Step 02: Project Base Type */}
          <Card variant="terminal" padding="md" className="space-y-3.5">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="quote-step-badge inline-flex h-6 w-6 items-center justify-center rounded-md font-mono text-[11px] font-bold">
                  02
                </span>
                <span className="flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider">
                  <Building2 className="h-3.5 w-3.5 terminal-accent-text" />
                  Project Base Type
                </span>
              </div>
              <span className="font-mono text-[10px] opacity-60">
                Effort × {formatUsd(catalog.pricingSettings.baseHourlyRateUsd)}/hr
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {catalog.projectTypes.map((pt) => {
                const selected = projectTypeId === pt.id;
                const approxDays =
                  pt.estimatedHours > 0 ? Math.ceil(pt.estimatedHours / hoursPerDay - 1e-9) : 0;
                return (
                  <button
                    key={pt.id}
                    type="button"
                    onClick={() => setProjectTypeId(pt.id)}
                    className={`quote-option-card relative flex h-full flex-col justify-between overflow-hidden rounded-xl p-4 text-left ${
                      selected ? 'quote-option-card-active' : ''
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                              selected
                                ? 'border-[var(--terminal-accent)] bg-[var(--terminal-accent)] text-slate-950'
                                : 'border-white/25 bg-black/30'
                            }`}
                          >
                            {selected && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                          </span>
                          {pt.category && (
                            <span className="rounded-md border border-white/10 bg-black/30 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider opacity-75">
                              {pt.category}
                            </span>
                          )}
                        </div>
                      </div>

                      <p className="text-sm font-bold leading-snug">{pt.name}</p>
                      {pt.description && (
                        <p className="text-xs leading-relaxed opacity-70">{pt.description}</p>
                      )}
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-2.5 font-mono">
                      <span className="inline-flex items-center gap-1 text-[11px] opacity-70">
                        <Clock className="h-3 w-3 terminal-accent-text" />
                        {pt.estimatedHours}h · {approxDays} {approxDays === 1 ? 'day' : 'days'}
                      </span>
                      <span className="rounded-md border border-white/10 bg-black/40 px-2 py-0.5 text-xs font-bold terminal-accent-text tabular-nums">
                        {formatUsd(pt.priceUsd)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </Card>

          {/* Step 03: Core Features */}
          {catalog.features.length > 0 && (
            <Card variant="terminal" padding="md" className="space-y-3.5">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2.5">
                  <span className="quote-step-badge inline-flex h-6 w-6 items-center justify-center rounded-md font-mono text-[11px] font-bold">
                    03
                  </span>
                  <span className="flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider">
                    <Sparkles className="h-3.5 w-3.5 terminal-accent-text" />
                    Core Features
                  </span>
                </div>
                <span className="rounded-full border border-white/10 bg-black/30 px-2.5 py-0.5 font-mono text-[11px] opacity-80">
                  {featureIds.length} selected
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {catalog.features.map((feat) => {
                  const checked = featureIds.includes(feat.id);
                  return (
                    <button
                      key={feat.id}
                      type="button"
                      onClick={() => toggleId(featureIds, setFeatureIds, feat.id)}
                      className={`quote-option-card relative flex h-full flex-col justify-between overflow-hidden rounded-xl p-3.5 text-left ${
                        checked ? 'quote-option-card-active' : ''
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <span
                          className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${
                            checked
                              ? 'border-[var(--terminal-accent)] bg-[var(--terminal-accent)] text-slate-950'
                              : 'border-white/25 bg-black/30'
                          }`}
                        >
                          {checked && <Check className="h-3 w-3 stroke-[3]" />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <span className="block text-xs font-bold leading-snug">{feat.name}</span>
                          {feat.description && (
                            <p className="mt-1 text-[11px] leading-relaxed opacity-65">
                              {feat.description}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2 font-mono">
                        <span className="inline-flex items-center gap-1 text-[10px] opacity-65">
                          <Clock className="h-3 w-3" />+{feat.estimatedHours} hrs
                        </span>
                        <span className="rounded-md bg-black/35 px-2 py-0.5 text-[11px] font-bold terminal-accent-text tabular-nums">
                          +{formatUsd(feat.priceUsd)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </Card>
          )}

          {/* Step 04: Integrations */}
          {catalog.integrations.length > 0 && (
            <Card variant="terminal" padding="md" className="space-y-3.5">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2.5">
                  <span className="quote-step-badge inline-flex h-6 w-6 items-center justify-center rounded-md font-mono text-[11px] font-bold">
                    04
                  </span>
                  <span className="flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider">
                    <Plug className="h-3.5 w-3.5 terminal-accent-text" />
                    Integrations &amp; External APIs
                  </span>
                </div>
                <span className="rounded-full border border-white/10 bg-black/30 px-2.5 py-0.5 font-mono text-[11px] opacity-80">
                  {integrationIds.length} selected
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {catalog.integrations.map((integ) => {
                  const checked = integrationIds.includes(integ.id);
                  return (
                    <button
                      key={integ.id}
                      type="button"
                      onClick={() => toggleId(integrationIds, setIntegrationIds, integ.id)}
                      className={`quote-option-card relative flex h-full flex-col justify-between overflow-hidden rounded-xl p-3.5 text-left ${
                        checked ? 'quote-option-card-active' : ''
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <span
                          className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${
                            checked
                              ? 'border-[var(--terminal-accent)] bg-[var(--terminal-accent)] text-slate-950'
                              : 'border-white/25 bg-black/30'
                          }`}
                        >
                          {checked && <Check className="h-3 w-3 stroke-[3]" />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <span className="block text-xs font-bold leading-snug">{integ.name}</span>
                          {integ.description && (
                            <p className="mt-1 text-[11px] leading-relaxed opacity-65">
                              {integ.description}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2 font-mono">
                        <span className="inline-flex items-center gap-1 text-[10px] opacity-65">
                          <Clock className="h-3 w-3" />+{integ.estimatedHours} hrs
                        </span>
                        <span className="rounded-md bg-black/35 px-2 py-0.5 text-[11px] font-bold terminal-accent-text tabular-nums">
                          +{formatUsd(integ.priceUsd)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </Card>
          )}

          {/* Step 05: Complexity & Scale Adjustments */}
          <Card variant="terminal" padding="md" className="space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="quote-step-badge inline-flex h-6 w-6 items-center justify-center rounded-md font-mono text-[11px] font-bold">
                  05
                </span>
                <span className="flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider">
                  <Sliders className="h-3.5 w-3.5 terminal-accent-text" />
                  Complexity &amp; Project Scale
                </span>
              </div>
              <span className="font-mono text-[10px] opacity-55">Applied to Core Effort</span>
            </div>

            <div className="space-y-2">
              <p className="font-mono text-[11px] font-semibold opacity-75">
                Architecture Complexity
              </p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {catalog.complexityLevels.map((lvl, idx) => {
                  const selected = complexityId === lvl.id;
                  const levelBars = Math.min(3, idx + 1);
                  return (
                    <button
                      key={lvl.id}
                      type="button"
                      onClick={() => setComplexityId(lvl.id)}
                      className={`quote-option-card relative flex h-full flex-col justify-between overflow-hidden rounded-xl p-3.5 text-left ${
                        selected ? 'quote-option-card-active' : ''
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold">{lvl.name}</span>
                          <span className="rounded-md bg-black/35 px-2 py-0.5 font-mono text-[11px] font-bold terminal-accent-text">
                            {lvl.multiplierPercent === 0 ? 'Base' : `+${lvl.multiplierPercent}%`}
                          </span>
                        </div>
                        {lvl.description && (
                          <p className="mt-1.5 text-[11px] leading-snug opacity-65">
                            {lvl.description}
                          </p>
                        )}
                      </div>

                      <div className="mt-3 flex items-center gap-1 pt-2 border-t border-white/10">
                        {[1, 2, 3].map((bar) => (
                          <span
                            key={bar}
                            className={`h-1 flex-1 rounded-full ${
                              bar <= levelBars
                                ? selected
                                  ? 'terminal-accent-bg'
                                  : 'bg-white/35'
                                : 'bg-white/10'
                            }`}
                          />
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <p className="font-mono text-[11px] font-semibold opacity-75">Project Scale</p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {catalog.scaleLevels.map((lvl, idx) => {
                  const selected = scaleId === lvl.id;
                  const levelBars = Math.min(3, idx + 1);
                  return (
                    <button
                      key={lvl.id}
                      type="button"
                      onClick={() => setScaleId(lvl.id)}
                      className={`quote-option-card relative flex h-full flex-col justify-between overflow-hidden rounded-xl p-3.5 text-left ${
                        selected ? 'quote-option-card-active' : ''
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold">{lvl.name}</span>
                          <span className="rounded-md bg-black/35 px-2 py-0.5 font-mono text-[11px] font-bold terminal-accent-text">
                            {lvl.multiplierPercent === 0 ? 'Base' : `+${lvl.multiplierPercent}%`}
                          </span>
                        </div>
                        {lvl.description && (
                          <p className="mt-1.5 text-[11px] leading-snug opacity-65">
                            {lvl.description}
                          </p>
                        )}
                      </div>

                      <div className="mt-3 flex items-center gap-1 pt-2 border-t border-white/10">
                        {[1, 2, 3].map((bar) => (
                          <span
                            key={bar}
                            className={`h-1 flex-1 rounded-full ${
                              bar <= levelBars
                                ? selected
                                  ? 'terminal-accent-bg'
                                  : 'bg-white/35'
                                : 'bg-white/10'
                            }`}
                          />
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </Card>

          {/* Step 06: Optional Deliverables & Extra Services */}
          {catalog.extraServices.length > 0 && (
            <Card variant="terminal" padding="md" className="space-y-3.5">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2.5">
                  <span className="quote-step-badge inline-flex h-6 w-6 items-center justify-center rounded-md font-mono text-[11px] font-bold">
                    06
                  </span>
                  <span className="flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider">
                    <Layers className="h-3.5 w-3.5 terminal-accent-text" />
                    Optional Deliverables &amp; Services
                  </span>
                </div>
                <span className="rounded-full border border-white/10 bg-black/30 px-2.5 py-0.5 font-mono text-[11px] opacity-80">
                  {extraServiceIds.length} selected
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {catalog.extraServices.map((svc) => {
                  const checked = extraServiceIds.includes(svc.id);
                  return (
                    <button
                      key={svc.id}
                      type="button"
                      onClick={() => toggleId(extraServiceIds, setExtraServiceIds, svc.id)}
                      className={`quote-option-card relative flex h-full flex-col justify-between overflow-hidden rounded-xl p-3.5 text-left ${
                        checked ? 'quote-option-card-active' : ''
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <span
                          className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${
                            checked
                              ? 'border-[var(--terminal-accent)] bg-[var(--terminal-accent)] text-slate-950'
                              : 'border-white/25 bg-black/30'
                          }`}
                        >
                          {checked && <Check className="h-3 w-3 stroke-[3]" />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <span className="block text-xs font-bold leading-snug">{svc.name}</span>
                          {svc.description && (
                            <p className="mt-1 text-[11px] leading-relaxed opacity-65">
                              {svc.description}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2 font-mono">
                        <span className="inline-flex items-center gap-1 text-[10px] opacity-65">
                          <Clock className="h-3 w-3" />+{svc.estimatedHours} hrs
                        </span>
                        <span className="rounded-md bg-black/35 px-2 py-0.5 text-[11px] font-bold terminal-accent-text tabular-nums">
                          +{formatUsd(svc.priceUsd)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </Card>
          )}
        </div>

        {/* RIGHT COLUMN: Sticky Live Backend Estimate Summary Card */}
        <div className="space-y-4 lg:sticky lg:top-0 lg:col-span-5">
          <Card variant="terminal" padding="none" className="overflow-hidden">
            <div className="p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <span className="flex items-center gap-2 font-mono text-xs font-semibold terminal-accent-text">
                  <Calculator className="h-4 w-4" />$ ./quote --summary
                </span>
                {calculating && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-black/30 px-2.5 py-0.5 font-mono text-[10px] opacity-85">
                    <Loader2 className="h-3 w-3 animate-spin terminal-accent-text" />
                    Syncing...
                  </span>
                )}
              </div>

              {/* Calculation Error */}
              {calcError && (
                <div className="space-y-3 rounded-xl border border-rose-500/40 bg-rose-950/40 p-3.5 text-xs text-rose-200">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                    <p>{calcError.message}</p>
                  </div>
                  {calcError.code === 'EXCHANGE_RATE_UNAVAILABLE' && countryCode !== 'OTHER' && (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => setCountryCode('OTHER')}
                    >
                      Switch to USD Estimate
                    </Button>
                  )}
                </div>
              )}

              {calculation && (
                <>
                  {/* Stale Cached Exchange-Rate Warning */}
                  {calculation.conversion.isStaleRate && calculation.conversion.staleRateWarning && (
                    <div className="flex items-start gap-2.5 rounded-xl border border-amber-400/40 bg-amber-500/10 p-3 text-xs text-amber-200">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                      <div>
                        <p className="font-semibold text-amber-300">Using Cached Exchange Rate</p>
                        <p className="mt-0.5 leading-relaxed opacity-90">
                          {calculation.conversion.staleRateWarning}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Currency Fallback Notice */}
                  {calculation.currency.fallbackToUsd && (
                    <div className="flex items-start gap-2 rounded-xl border border-sky-400/30 bg-sky-500/10 p-2.5 text-xs text-sky-200">
                      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-400" />
                      <p>
                        Local currency conversion for {calculation.country.name} is currently paused;
                        estimate is shown in USD.
                      </p>
                    </div>
                  )}

                  {/* Prominent Price Section (directly on parent card surface, no extra gradient/border box) */}
                  <div className="space-y-3 py-1">
                    <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                      <span className="uppercase tracking-wider opacity-70">
                        Estimated Project Price
                      </span>
                      <span className="text-[11px] font-semibold opacity-80">
                        {calculation.country.name} · {calculation.currency.code}
                      </span>
                    </div>

                    <p className="font-mono text-3xl font-bold tracking-tight terminal-accent-text tabular-nums">
                      {formatCurrencyAmount(
                        calculation.conversion.finalPrice,
                        calculation.currency.code,
                        calculation.currency.symbol,
                        calculation.currency.decimals
                      )}
                    </p>

                    <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-2.5 font-mono text-[10px] opacity-75">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        Updated:
                      </span>
                      <span>
                        {formatUtcTimestamp(calculation.conversion.exchangeRateTimestamp)}
                      </span>
                    </div>
                  </div>

                  {/* 3-Tile Effort, Timeline & Rate Strip */}
                  <div className="grid grid-cols-3 gap-2 font-mono">
                    <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
                      <p className="text-[10px] uppercase opacity-55">Effort</p>
                      <p className="mt-0.5 text-sm font-bold text-white tabular-nums">
                        {calculation.effortEstimate.totalEstimatedHours}h
                      </p>
                      <p className="text-[10px] opacity-60">Dev hours</p>
                    </div>

                    <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
                      <p className="flex items-center gap-1 text-[10px] uppercase opacity-55">
                        <Calendar className="h-2.5 w-2.5" />
                        Timeline
                      </p>
                      <p className="mt-0.5 text-sm font-bold text-white tabular-nums">
                        {(() => {
                          const days = Math.ceil(
                            calculation.effortEstimate.estimatedWorkingDays - 1e-9
                          );
                          return `${days} ${days === 1 ? 'day' : 'days'}`;
                        })()}
                      </p>
                      <p className="text-[10px] opacity-60">
                        {calculation.effortEstimate.estimatedWeeks}{' '}
                        {calculation.effortEstimate.estimatedWeeks === 1 ? 'week' : 'weeks'}
                      </p>
                    </div>

                    <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
                      <p className="text-[10px] uppercase opacity-55">Rate</p>
                      <p className="mt-0.5 text-sm font-bold terminal-accent-text tabular-nums">
                        {formatUsd(calculation.pricingSnapshot.hourlyRateUsd)}
                      </p>
                      <p className="text-[10px] opacity-60">
                        per hour ({calculation.pricingSnapshot.productiveHoursPerDay}h/d)
                      </p>
                    </div>
                  </div>

                  {/* Expandable Calculation Breakdown */}
                  <div className="overflow-hidden rounded-xl border border-white/10 bg-white/[0.025]">
                    <button
                      type="button"
                      onClick={() => setShowUsdBreakdown((prev) => !prev)}
                      className="flex w-full items-center justify-between px-3.5 py-2.5 font-mono text-xs transition hover:bg-white/[0.05]"
                    >
                      <span className="font-semibold">
                        Detailed Effort &amp; Price Breakdown
                      </span>
                      {showUsdBreakdown ? (
                        <ChevronUp className="h-4 w-4 opacity-70" />
                      ) : (
                        <ChevronDown className="h-4 w-4 opacity-70" />
                      )}
                    </button>

                    {showUsdBreakdown && (
                      <div className="divide-y divide-white/10 border-t border-white/10 px-3.5 font-mono text-xs">
                        <div className="flex justify-between py-2">
                          <span className="opacity-75">
                            Base ({calculation.selections.projectType.name} ·{' '}
                            {calculation.effortEstimate.baseHours}h)
                          </span>
                          <span className="font-semibold">
                            {formatUsd(calculation.usdBreakdown.basePriceUsd)}
                          </span>
                        </div>
                        <div className="flex justify-between py-2">
                          <span className="opacity-75">
                            Features ({calculation.selections.features.length} ·{' '}
                            {calculation.effortEstimate.featuresHours}h)
                          </span>
                          <span className="font-semibold">
                            {formatUsd(calculation.usdBreakdown.featuresUsd)}
                          </span>
                        </div>
                        <div className="flex justify-between py-2">
                          <span className="opacity-75">
                            Integrations ({calculation.selections.integrations.length} ·{' '}
                            {calculation.effortEstimate.integrationsHours}h)
                          </span>
                          <span className="font-semibold">
                            {formatUsd(calculation.usdBreakdown.integrationsUsd)}
                          </span>
                        </div>
                        <div className="flex justify-between py-2">
                          <span className="opacity-75">
                            Complexity ({calculation.selections.complexity.name}{' '}
                            +{calculation.selections.complexity.multiplierPercent}% ·{' '}
                            {calculation.effortEstimate.complexityAdjustmentHours}h)
                          </span>
                          <span className="font-semibold">
                            {formatUsd(calculation.usdBreakdown.complexityAdjustmentUsd)}
                          </span>
                        </div>
                        <div className="flex justify-between py-2">
                          <span className="opacity-75">
                            Scale ({calculation.selections.scale.name}{' '}
                            +{calculation.selections.scale.multiplierPercent}% ·{' '}
                            {calculation.effortEstimate.scaleAdjustmentHours}h)
                          </span>
                          <span className="font-semibold">
                            {formatUsd(calculation.usdBreakdown.scaleAdjustmentUsd)}
                          </span>
                        </div>
                        <div className="flex justify-between py-2">
                          <span className="opacity-75">
                            Optional Services ({calculation.selections.extraServices.length} ·{' '}
                            {calculation.effortEstimate.extraServicesHours}h)
                          </span>
                          <span className="font-semibold">
                            {formatUsd(calculation.usdBreakdown.extraServicesUsd)}
                          </span>
                        </div>

                        <div className="flex justify-between py-2.5 font-semibold">
                          <span>
                            USD Total ({calculation.effortEstimate.totalEstimatedHours}h ×{' '}
                            {formatUsd(calculation.pricingSnapshot.hourlyRateUsd)}/hr)
                          </span>
                          <span className="terminal-accent-text">
                            {formatUsd(calculation.usdBreakdown.subtotalUsd)}
                          </span>
                        </div>

                        {calculation.currency.code !== 'USD' && (
                          <div className="flex justify-between py-2 opacity-85">
                            <span>Regional Estimate ({calculation.currency.code})</span>
                            <span>
                              {formatCurrencyAmount(
                                calculation.conversion.priceAfterDiscount,
                                calculation.currency.code,
                                calculation.currency.symbol,
                                2
                              )}
                            </span>
                          </div>
                        )}

                        {Math.abs(calculation.conversion.roundingDelta) > 0.001 && (
                          <div className="flex justify-between py-2 text-[11px] opacity-65">
                            <span>
                              Rounding ({calculation.currency.roundingMode}
                              {calculation.currency.roundToNearest > 0
                                ? ` to ${calculation.currency.roundToNearest}`
                                : ''}
                              )
                            </span>
                            <span>
                              {calculation.conversion.roundingDelta > 0 ? '+' : ''}
                              {calculation.conversion.roundingDelta.toFixed(2)}{' '}
                              {calculation.currency.code}
                            </span>
                          </div>
                        )}

                        <div className="flex justify-between py-2.5 font-bold">
                          <span>Final Estimate</span>
                          <span className="terminal-accent-text">
                            {formatCurrencyAmount(
                              calculation.conversion.finalPrice,
                              calculation.currency.code,
                              calculation.currency.symbol,
                              calculation.currency.decimals
                            )}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Transparency Disclaimer */}
                  <div className="flex items-start gap-2 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-[11px] leading-relaxed opacity-80">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 terminal-accent-text" />
                    <p>{calculation.disclaimerText}</p>
                  </div>

                  {/* Request Formal Quotation Trigger / Form */}
                  {!showSubmitForm ? (
                    <Button
                      type="button"
                      variant="accent"
                      size="md"
                      className="w-full"
                      disabled={calculating}
                      onClick={() => setShowSubmitForm(true)}
                      leftIcon={<Send className="h-4 w-4" />}
                    >
                      Request Official Quotation
                    </Button>
                  ) : (
                    <form
                      onSubmit={handleSubmitQuotation}
                      className="space-y-3.5 border-t border-white/10 pt-4"
                      noValidate
                    >
                      <div className="flex items-center justify-between">
                        <p className="font-mono text-xs font-semibold terminal-accent-text">
                          Submit Quotation Request
                        </p>
                        <button
                          type="button"
                          onClick={() => setShowSubmitForm(false)}
                          className="font-mono text-[11px] opacity-60 hover:opacity-100"
                        >
                          Cancel
                        </button>
                      </div>

                      <ErrorMessage
                        message={submitError}
                        fieldErrors={fieldErrors}
                        onClose={() => setSubmitError(null)}
                      />

                      <Input
                        label="Your Name"
                        required
                        placeholder="Ahmed Hassan"
                        value={clientForm.clientName}
                        disabled={isSubmitting}
                        error={fieldErrors.clientName}
                        onChange={(e) => {
                          setClientForm((p) => ({ ...p, clientName: e.target.value }));
                          setFieldErrors((fe) => ({ ...fe, clientName: '' }));
                        }}
                      />

                      <Input
                        label="Email Address"
                        type="email"
                        required
                        placeholder="you@company.com"
                        value={clientForm.clientEmail}
                        disabled={isSubmitting}
                        error={fieldErrors.clientEmail}
                        onChange={(e) => {
                          setClientForm((p) => ({ ...p, clientEmail: e.target.value }));
                          setFieldErrors((fe) => ({ ...fe, clientEmail: '' }));
                        }}
                      />

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <Input
                          label="Phone / WhatsApp"
                          placeholder="+20 10... / +971 50..."
                          value={clientForm.clientPhone}
                          disabled={isSubmitting}
                          onChange={(e) =>
                            setClientForm((p) => ({ ...p, clientPhone: e.target.value }))
                          }
                        />
                        <Input
                          label="Company / Brand"
                          placeholder="Optional"
                          value={clientForm.company}
                          disabled={isSubmitting}
                          onChange={(e) =>
                            setClientForm((p) => ({ ...p, company: e.target.value }))
                          }
                        />
                      </div>

                      <Input
                        label="Preferred Timeline"
                        placeholder="e.g. 2–4 weeks, ASAP, Q3 2026"
                        value={clientForm.preferredTimeline}
                        disabled={isSubmitting}
                        onChange={(e) =>
                          setClientForm((p) => ({ ...p, preferredTimeline: e.target.value }))
                        }
                      />

                      <Textarea
                        label="Project Details & Goals"
                        rows={3}
                        placeholder="Share links, key workflows, or specific requirements..."
                        value={clientForm.projectNotes}
                        disabled={isSubmitting}
                        onChange={(e) =>
                          setClientForm((p) => ({ ...p, projectNotes: e.target.value }))
                        }
                      />

                      <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-white/10 bg-white/[0.03] p-2.5 text-xs">
                        <input
                          type="checkbox"
                          checked={clientForm.disclaimerAcknowledged}
                          disabled={isSubmitting}
                          onChange={(e) => {
                            setClientForm((p) => ({
                              ...p,
                              disclaimerAcknowledged: e.target.checked,
                            }));
                            setFieldErrors((fe) => ({ ...fe, disclaimerAcknowledged: '' }));
                          }}
                          className="mt-0.5 h-4 w-4 rounded border-white/30 bg-black/40"
                        />
                        <span className="leading-snug opacity-85">
                          I understand this is a preliminary estimate and the final quotation
                          requires admin review and approval.
                        </span>
                      </label>
                      {fieldErrors.disclaimerAcknowledged && (
                        <p className="text-xs font-medium text-rose-400">
                          {fieldErrors.disclaimerAcknowledged}
                        </p>
                      )}

                      <Button
                        type="submit"
                        variant="accent"
                        size="md"
                        className="w-full"
                        isLoading={isSubmitting}
                        loadingText="Submitting & Locking Rate..."
                        leftIcon={<Send className="h-4 w-4" />}
                      >
                        Submit Quotation for Approval
                      </Button>
                    </form>
                  )}
                </>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

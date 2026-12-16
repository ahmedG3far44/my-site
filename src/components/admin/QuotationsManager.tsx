'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BadgePercent,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  DollarSign,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  FileText,
  Globe,
  Image as ImageIcon,
  Layers,
  Link2,
  Mail,
  MessageCircle,
  MessageSquare,
  Phone,
  PhoneCall,
  Plug,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Video,
  XCircle,
} from 'lucide-react';
import { DeliveryStage, PreferredContactMethod, QuotationItem, QuotationStatus } from '../../types';
import { api } from '../../services/api';
import { formatFileSize, getContactMethodMeta } from '../../data/contactMethods';
import {
  formatCurrencyAmount,
  formatExchangeRate,
  formatUsd,
  formatUtcTimestamp,
} from '../../utils/currencyFormat';
import {
  Button,
  Card,
  ErrorMessage,
  Input,
  LoadingSpinner,
  Select,
  SuccessMessage,
  Textarea,
} from '../ui';

const DELIVERY_STAGE_OPTIONS: { label: string; value: DeliveryStage; defaultProgress: number }[] = [
  { label: 'Submitted (10%)', value: 'submitted', defaultProgress: 10 },
  { label: 'Under Review (25%)', value: 'under_review', defaultProgress: 25 },
  { label: 'Approved / Kickoff (40%)', value: 'approved', defaultProgress: 40 },
  { label: 'In Development (65%)', value: 'in_progress', defaultProgress: 65 },
  { label: 'Testing & QA (85%)', value: 'testing_qa', defaultProgress: 85 },
  { label: 'Delivered (100%)', value: 'delivered', defaultProgress: 100 },
  { label: 'Rejected (0%)', value: 'rejected', defaultProgress: 0 },
];

function toDateInputValue(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

const STATUS_META: Record<
  QuotationStatus,
  {
    label: string;
    badgeClass: string;
    stripeStyle: string;
    dotClass: string;
  }
> = {
  pending: {
    label: 'Pending Approval',
    badgeClass: 'admin-quote-badge-amber',
    stripeStyle: 'linear-gradient(90deg, #f59e0b 0%, rgba(245, 158, 11, 0.25) 100%)',
    dotClass: 'bg-amber-400 animate-pulse',
  },
  under_review: {
    label: 'Under Review',
    badgeClass: 'admin-overview-badge-primary',
    stripeStyle: 'linear-gradient(90deg, var(--admin-primary) 0%, transparent 100%)',
    dotClass: 'bg-sky-400',
  },
  approved: {
    label: 'Approved',
    badgeClass: 'admin-overview-badge-success',
    stripeStyle: 'linear-gradient(90deg, #10b981 0%, rgba(16, 185, 129, 0.25) 100%)',
    dotClass: 'bg-emerald-400',
  },
  rejected: {
    label: 'Rejected',
    badgeClass: 'admin-overview-badge-danger',
    stripeStyle: 'linear-gradient(90deg, #ef4444 0%, rgba(239, 68, 68, 0.25) 100%)',
    dotClass: 'bg-rose-400',
  },
};

const CONTACT_METHOD_ICON: Record<PreferredContactMethod, React.ReactNode> = {
  whatsapp: <MessageCircle className="h-3 w-3" />,
  email: <Mail className="h-3 w-3" />,
  online_meeting: <Video className="h-3 w-3" />,
  phone_call: <PhoneCall className="h-3 w-3" />,
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'CL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const QuotationsManager: React.FC = () => {
  const [quotations, setQuotations] = useState<QuotationItem[]>([]);
  const [counts, setCounts] = useState({
    total: 0,
    pending: 0,
    under_review: 0,
    approved: 0,
    rejected: 0,
  });
  const [filterStatus, setFilterStatus] = useState<'all' | QuotationStatus>('all');
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Per-quote admin draft state
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});
  const [draftApprovedPrice, setDraftApprovedPrice] = useState<Record<string, string>>({});
  const [draftDeliveryStage, setDraftDeliveryStage] = useState<Record<string, DeliveryStage>>({});
  const [draftProgress, setDraftProgress] = useState<Record<string, number>>({});
  const [draftExpectedDate, setDraftExpectedDate] = useState<Record<string, string>>({});
  const [draftClientNote, setDraftClientNote] = useState<Record<string, string>>({});

  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleCopyContact = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((curr) => (curr === key ? null : curr));
      }, 1800);
    } catch {
      // Ignore clipboard errors
    }
  };

  const fetchQuotations = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<{
        success: boolean;
        data: QuotationItem[];
        counts: typeof counts;
      }>('/quotations');
      const list = res.data || [];
      setQuotations(list);
      if (res.counts) setCounts(res.counts);

      const notesMap: Record<string, string> = {};
      const priceMap: Record<string, string> = {};
      const stageMap: Record<string, DeliveryStage> = {};
      const progressMap: Record<string, number> = {};
      const expectedDateMap: Record<string, string> = {};
      const clientNoteMap: Record<string, string> = {};
      for (const q of list) {
        notesMap[q._id] = q.adminNotes || '';
        priceMap[q._id] =
          typeof q.approvedFinalPrice === 'number' ? String(q.approvedFinalPrice) : '';
        stageMap[q._id] = q.deliveryStage || (q.status === 'pending' ? 'submitted' : q.status);
        progressMap[q._id] = typeof q.deliveryProgressPercent === 'number' ? q.deliveryProgressPercent : 10;
        expectedDateMap[q._id] = toDateInputValue(q.expectedDeliveryDate);
        clientNoteMap[q._id] = q.clientStatusNote || '';
      }
      setDraftNotes(notesMap);
      setDraftApprovedPrice(priceMap);
      setDraftDeliveryStage(stageMap);
      setDraftProgress(progressMap);
      setDraftExpectedDate(expectedDateMap);
      setDraftClientNote(clientNoteMap);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load quotations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchQuotations();
  }, []);

  const filteredQuotations = useMemo(() => {
    const q = search.trim().toLowerCase();
    return quotations.filter((item) => {
      if (filterStatus !== 'all' && item.status !== filterStatus) return false;
      if (!q) return true;
      return (
        item.referenceCode.toLowerCase().includes(q) ||
        item.clientName.toLowerCase().includes(q) ||
        item.clientEmail.toLowerCase().includes(q) ||
        item.company.toLowerCase().includes(q) ||
        item.countryName.toLowerCase().includes(q) ||
        item.projectType.name.toLowerCase().includes(q)
      );
    });
  }, [quotations, filterStatus, search]);

  const handleUpdateQuotation = async (
    quote: QuotationItem,
    nextStatus?: QuotationStatus
  ) => {
    if (busyId) return;
    setBusyId(quote._id);
    setError(null);
    setSuccess(null);

    try {
      const rawPrice = (draftApprovedPrice[quote._id] || '').trim();
      const approvedFinalPrice =
        rawPrice === '' ? null : Number.isFinite(Number(rawPrice)) ? Number(rawPrice) : null;

      const rawExpected = (draftExpectedDate[quote._id] || '').trim();
      const stagePayload = nextStatus
        ? nextStatus === 'approved' &&
          (!draftDeliveryStage[quote._id] ||
            ['submitted', 'under_review', 'rejected'].includes(draftDeliveryStage[quote._id]))
          ? 'approved'
          : nextStatus === 'rejected'
            ? 'rejected'
            : nextStatus === 'under_review'
              ? 'under_review'
              : draftDeliveryStage[quote._id]
        : draftDeliveryStage[quote._id];

      const res = await api.patch<{
        success: boolean;
        message: string;
        data: QuotationItem;
      }>(`/quotations/${quote._id}`, {
        status: nextStatus || quote.status,
        deliveryStage: stagePayload,
        deliveryProgressPercent:
          typeof draftProgress[quote._id] === 'number' ? draftProgress[quote._id] : undefined,
        expectedDeliveryDate: rawExpected ? new Date(`${rawExpected}T12:00:00.000Z`).toISOString() : null,
        clientStatusNote: draftClientNote[quote._id] ?? quote.clientStatusNote ?? '',
        adminNotes: draftNotes[quote._id] ?? quote.adminNotes,
        approvedFinalPrice,
      });

      setQuotations((prev) =>
        prev.map((item) => (item._id === quote._id ? res.data : item))
      );
      if (res.data.deliveryStage) {
        setDraftDeliveryStage((prev) => ({ ...prev, [quote._id]: res.data.deliveryStage! }));
      }
      if (typeof res.data.deliveryProgressPercent === 'number') {
        setDraftProgress((prev) => ({ ...prev, [quote._id]: res.data.deliveryProgressPercent! }));
      }
      setDraftExpectedDate((prev) => ({
        ...prev,
        [quote._id]: toDateInputValue(res.data.expectedDeliveryDate),
      }));
      setCounts((prev) => {
        if (!nextStatus || nextStatus === quote.status) return prev;
        return {
          ...prev,
          [quote.status]: Math.max(0, prev[quote.status] - 1),
          [nextStatus]: prev[nextStatus] + 1,
        };
      });
      setSuccess(res.message || `Quotation ${quote.referenceCode} updated.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update quotation.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (quote: QuotationItem) => {
    if (
      busyId ||
      !window.confirm(`Delete quotation ${quote.referenceCode} from ${quote.clientName}?`)
    ) {
      return;
    }
    setBusyId(quote._id);
    setError(null);
    setSuccess(null);
    try {
      await api.delete(`/quotations/${quote._id}`);
      setQuotations((prev) => prev.filter((item) => item._id !== quote._id));
      setCounts((prev) => ({
        ...prev,
        total: Math.max(0, prev.total - 1),
        [quote.status]: Math.max(0, prev[quote.status] - 1),
      }));
      setSuccess(`Deleted quotation ${quote.referenceCode}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete quotation.');
    } finally {
      setBusyId(null);
    }
  };

  const kpiCards = [
    {
      key: 'all' as const,
      label: 'Total',
      value: counts.total,
      subtitle: 'All client submissions',
      icon: FileSpreadsheet,
      iconBadgeClass: 'admin-overview-icon',
      dotClass: 'bg-sky-400',
      valueClass: 'text-white',
    },
    {
      key: 'pending' as const,
      label: 'Pending',
      value: counts.pending,
      subtitle: 'Awaiting review',
      icon: Clock,
      iconBadgeClass: 'admin-quote-badge-amber',
      dotClass: 'bg-amber-400',
      valueClass: 'text-amber-400',
    },
    {
      key: 'approved' as const,
      label: 'Approved',
      value: counts.approved,
      subtitle: 'Confirmed & active',
      icon: CheckCircle2,
      iconBadgeClass: 'admin-overview-badge-success',
      dotClass: 'bg-emerald-400',
      valueClass: 'text-emerald-400',
    },
    {
      key: 'rejected' as const,
      label: 'Rejected',
      value: counts.rejected,
      subtitle: 'Declined or closed',
      icon: XCircle,
      iconBadgeClass: 'admin-overview-badge-danger',
      dotClass: 'bg-rose-400',
      valueClass: 'text-rose-400',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Client Freelance</h1>
          <p className="mt-0.5 text-sm text-slate-400">
            Review freelance project submissions, inspect locked hourly rate &amp; FX snapshots,
            track delivery progress, and approve or decline requests.
          </p>
        </div>

        <Button
          type="button"
          variant="secondary"
          size="md"
          isLoading={loading}
          onClick={() => void fetchQuotations()}
          leftIcon={<RefreshCw className="h-4 w-4" />}
        >
          Refresh
        </Button>
      </div>

      {/* Interactive KPI Strip (flat solid surface, no hover bg gradient) */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        {kpiCards.map(({ key, label, value, subtitle, icon: Icon, iconBadgeClass, dotClass, valueClass }) => {
          const isSelected = filterStatus === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setFilterStatus(key)}
              className="group text-left focus:outline-none"
            >
              <Card
                variant="admin"
                padding="none"
                className={`admin-kpi-stat-card h-full rounded-2xl p-4 sm:p-5 ${
                  isSelected ? 'admin-kpi-stat-card-active' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className={`h-2 w-2 rounded-full ${dotClass}`} />
                      <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        {label}
                      </span>
                    </div>
                    <p className={`font-mono text-3xl font-bold leading-none tabular-nums ${valueClass}`}>
                      {value}
                    </p>
                  </div>
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${iconBadgeClass}`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                </div>
                <div className="mt-3.5 flex items-center justify-between border-t border-slate-800/80 pt-2.5">
                  <span className="text-[11px] text-slate-400">{subtitle}</span>
                  {isSelected && (
                    <span className="font-mono text-[10px] font-semibold text-sky-400">
                      Active
                    </span>
                  )}
                </div>
              </Card>
            </button>
          );
        })}
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 p-1">
          {(
            [
              ['all', `All (${counts.total})`],
              ['pending', `Pending (${counts.pending})`],
              ['under_review', `Review (${counts.under_review})`],
              ['approved', `Approved (${counts.approved})`],
              ['rejected', `Rejected (${counts.rejected})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilterStatus(key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                filterStatus === key
                  ? 'bg-sky-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ref, client, company, country..."
            className="w-full rounded-xl border border-slate-700/80 bg-slate-950/75 py-2 pr-3 pl-9 text-sm text-slate-100 placeholder-slate-500 focus:border-sky-400 focus:outline-none"
          />
        </div>
      </div>

      <ErrorMessage message={error} onClose={() => setError(null)} />
      <SuccessMessage message={success} onClose={() => setSuccess(null)} />

      {loading ? (
        <div className="flex min-h-[240px] items-center justify-center">
          <LoadingSpinner label="Loading client freelance requests..." />
        </div>
      ) : filteredQuotations.length === 0 ? (
        <Card variant="admin" padding="lg" className="py-14 text-center space-y-2.5">
          <span className="admin-overview-icon mx-auto flex h-12 w-12 items-center justify-center rounded-2xl">
            <FileSpreadsheet className="h-6 w-6" />
          </span>
          <p className="text-sm font-semibold text-slate-200">No freelance requests found</p>
          <p className="mx-auto max-w-md text-xs text-slate-400">
            Submitted client freelance projects from the `./freelance` terminal section will appear
            here with their locked hourly rate and exchange-rate snapshots.
          </p>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredQuotations.map((quote) => {
            const isExpanded = expandedId === quote._id;
            const isBusy = busyId === quote._id;
            const statusMeta = STATUS_META[quote.status] || STATUS_META.pending;
            const conv = quote.conversion;
            const formattedFinal = formatCurrencyAmount(
              conv.finalPrice,
              quote.currencyCode,
              quote.currencySymbol,
              conv.roundingRule.decimals
            );
            const totalAddons =
              quote.features.length + quote.integrations.length + quote.extraServices.length;

            return (
              <Card
                key={quote._id}
                variant="admin"
                padding="none"
                className={`admin-quote-card overflow-hidden ${
                  isExpanded ? 'admin-quote-card-expanded' : ''
                }`}
              >
                {/* Status-Colored Top Accent Bar */}
                <div className="h-1 w-full" style={{ background: statusMeta.stripeStyle }} />

                <div className="p-5 space-y-4">
                  {/* Top Header Row: Identity + Price Panel */}
                  <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-start">
                    {/* Left: Avatar + Client Info + Badges */}
                    <div className="flex min-w-0 flex-1 items-start gap-3.5">
                      <div className="admin-quote-avatar flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-mono text-sm font-bold">
                        {getInitials(quote.clientName)}
                      </div>

                      <div className="min-w-0 flex-1 space-y-2">
                        {/* Reference + Status Badges */}
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md border border-slate-700/80 bg-slate-950/75 px-2 py-0.5 font-mono text-xs font-bold text-sky-400">
                            {quote.referenceCode}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold ${statusMeta.badgeClass}`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${statusMeta.dotClass}`} />
                            {statusMeta.label}
                          </span>
                          {quote.preferredContactMethod && (
                            <span className="admin-overview-badge-primary inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold">
                              {CONTACT_METHOD_ICON[quote.preferredContactMethod]}
                              {getContactMethodMeta(quote.preferredContactMethod).label}
                            </span>
                          )}
                          {conv.regionalDiscountApplied && (
                            <span className="admin-overview-badge-success inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold">
                              <BadgePercent className="h-3 w-3" />
                              Egypt -{conv.regionalDiscountPercent}%
                            </span>
                          )}
                          {conv.isStaleRate && (
                            <span className="admin-quote-badge-amber inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold">
                              <AlertTriangle className="h-3 w-3" />
                              Cached Rate
                            </span>
                          )}
                        </div>

                        {/* Client Name & Company */}
                        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                          <h3 className="text-base font-bold text-white">{quote.clientName}</h3>
                          {quote.company && (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-400">
                              <Building2 className="h-3 w-3" />
                              {quote.company}
                            </span>
                          )}
                        </div>

                        {/* Contact Metadata Pills with Copy Buttons */}
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-400">
                          <span className="inline-flex items-center gap-1.5">
                            <a
                              href={`mailto:${quote.clientEmail}`}
                              className="inline-flex items-center gap-1.5 font-mono text-sky-400 hover:underline"
                            >
                              <Mail className="h-3.5 w-3.5" />
                              {quote.clientEmail}
                            </a>
                            <button
                              type="button"
                              onClick={() =>
                                void handleCopyContact(`${quote._id}:email`, quote.clientEmail)
                              }
                              title={
                                copiedKey === `${quote._id}:email` ? 'Email copied!' : 'Copy email'
                              }
                              aria-label="Copy client email"
                              className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-slate-700/70 bg-slate-950/50 text-slate-400 transition hover:border-sky-400 hover:text-sky-300"
                            >
                              {copiedKey === `${quote._id}:email` ? (
                                <Check className="h-3 w-3 text-emerald-400" />
                              ) : (
                                <Copy className="h-3 w-3" />
                              )}
                            </button>
                          </span>
                          {quote.clientPhone && (
                            <span className="inline-flex items-center gap-1.5 font-mono text-slate-300">
                              <Phone className="h-3.5 w-3.5 text-slate-400" />
                              <span>{quote.clientPhone}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  void handleCopyContact(`${quote._id}:phone`, quote.clientPhone)
                                }
                                title={
                                  copiedKey === `${quote._id}:phone`
                                    ? 'Phone copied!'
                                    : 'Copy phone number'
                                }
                                aria-label="Copy client phone number"
                                className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-slate-700/70 bg-slate-950/50 text-slate-400 transition hover:border-sky-400 hover:text-sky-300"
                              >
                                {copiedKey === `${quote._id}:phone` ? (
                                  <Check className="h-3 w-3 text-emerald-400" />
                                ) : (
                                  <Copy className="h-3 w-3" />
                                )}
                              </button>
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1.5 font-mono">
                            <Clock className="h-3.5 w-3.5 text-slate-400" />
                            {formatUtcTimestamp(quote.createdAt)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Right: Plain Flex-Row Converted & Base Prices + Inspect Toggle */}
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4 xl:shrink-0">
                      <div className="flex flex-row flex-wrap items-baseline gap-2 font-mono">
                        <span className="text-lg font-bold text-white tabular-nums">
                          {formattedFinal}
                        </span>
                        <span className="text-xs text-slate-400 tabular-nums">
                          {formatUsd(quote.usdBreakdown.subtotalUsd)}
                        </span>
                        {typeof quote.approvedFinalPrice === 'number' && (
                          <span className="text-xs font-semibold text-emerald-400 tabular-nums">
                            · Approved:{' '}
                            {formatCurrencyAmount(
                              quote.approvedFinalPrice,
                              quote.currencyCode,
                              quote.currencySymbol,
                              conv.roundingRule.decimals
                            )}
                          </span>
                        )}
                      </div>

                      <Button
                        type="button"
                        variant={isExpanded ? 'primary' : 'secondary'}
                        size="md"
                        onClick={() => setExpandedId(isExpanded ? null : quote._id)}
                        leftIcon={<Eye className="h-3.5 w-3.5" />}
                        rightIcon={
                          isExpanded ? (
                            <ChevronUp className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" />
                          )
                        }
                      >
                        {isExpanded ? 'Close' : 'Inspect'}
                      </Button>
                    </div>
                  </div>

                  {/* Compact 3-Tile At-a-Glance Scope & Pricing Snapshot Strip */}
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    <div className="admin-quote-metric-tile flex items-center gap-3 rounded-xl px-3.5 py-2.5">
                      <span className="admin-overview-icon flex h-8 w-8 shrink-0 items-center justify-center rounded-lg">
                        <Layers className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                          Project Scope
                        </p>
                        <p className="truncate text-xs font-semibold text-white">
                          {quote.projectType.name}
                        </p>
                        <p className="font-mono text-[10px] text-slate-400">
                          {quote.complexity.name} · {quote.scale.name}
                          {totalAddons > 0 ? ` · +${totalAddons} add-ons` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="admin-quote-metric-tile flex items-center gap-3 rounded-xl px-3.5 py-2.5">
                      <span className="admin-overview-icon flex h-8 w-8 shrink-0 items-center justify-center rounded-lg">
                        <DollarSign className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                          Locked Rate &amp; Effort
                        </p>
                        <p className="truncate font-mono text-xs font-semibold text-white">
                          {quote.pricingSnapshot
                            ? `${formatUsd(quote.pricingSnapshot.hourlyRateUsd)}/hr USD`
                            : 'Fixed Snapshot'}
                        </p>
                        <p className="font-mono text-[10px] text-slate-400">
                          {quote.effortEstimate
                            ? `${quote.effortEstimate.totalEstimatedHours} hrs (${Math.ceil(quote.effortEstimate.estimatedWorkingDays - 1e-9)}d / ${quote.effortEstimate.estimatedWeeks}w)`
                            : 'Legacy quote record'}
                        </p>
                      </div>
                    </div>

                    <div className="admin-quote-metric-tile flex items-center gap-3 rounded-xl px-3.5 py-2.5">
                      <span className="admin-overview-icon flex h-8 w-8 shrink-0 items-center justify-center rounded-lg">
                        <Globe className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                          Region &amp; FX Snapshot
                        </p>
                        <p className="truncate text-xs font-semibold text-white">
                          {quote.countryName} ({quote.currencyCode})
                        </p>
                        <p className="font-mono text-[10px] text-slate-400">
                          1 USD = {formatExchangeRate(conv.exchangeRate)} {quote.currencyCode}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Expanded Inspection Drawer */}
                {isExpanded && (
                  <div className="border-t border-slate-800 bg-slate-950/50 p-5">
                    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                      {/* Left Column: Immutable Ledger & Selected Scope */}
                      <div className="space-y-4 lg:col-span-7">
                        {conv.isStaleRate && conv.staleRateWarning && (
                          <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-950/40 p-3 text-xs text-amber-200">
                            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                            <p>{conv.staleRateWarning}</p>
                          </div>
                        )}

                        {/* Financial Breakdown Ledger */}
                        <div className="rounded-xl border border-slate-800 bg-slate-900/80 overflow-hidden">
                          <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
                            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-sky-400">
                              Immutable Pricing Breakdown
                            </span>
                            <span className="font-mono text-[10px] text-slate-400">
                              Provider: {conv.exchangeRateProvider}
                            </span>
                          </div>

                          <div className="divide-y divide-slate-800/70 px-4 font-mono text-xs">
                            <div className="flex items-center justify-between py-2.5">
                              <span className="text-slate-300">
                                Base — {quote.projectType.name}
                                {typeof quote.projectType.estimatedHours === 'number' &&
                                quote.projectType.estimatedHours > 0 ? (
                                  <span className="ml-1.5 text-slate-400">
                                    ({quote.projectType.estimatedHours}h)
                                  </span>
                                ) : null}
                              </span>
                              <span className="font-semibold text-white">
                                {formatUsd(quote.usdBreakdown.basePriceUsd)}
                              </span>
                            </div>

                            <div className="flex items-center justify-between py-2.5">
                              <span className="text-slate-300">
                                Features ({quote.features.length}
                                {quote.effortEstimate
                                  ? ` · ${quote.effortEstimate.featuresHours}h`
                                  : ''}
                                )
                              </span>
                              <span className="font-semibold text-white">
                                {formatUsd(quote.usdBreakdown.featuresUsd)}
                              </span>
                            </div>

                            <div className="flex items-center justify-between py-2.5">
                              <span className="text-slate-300">
                                Integrations ({quote.integrations.length}
                                {quote.effortEstimate
                                  ? ` · ${quote.effortEstimate.integrationsHours}h`
                                  : ''}
                                )
                              </span>
                              <span className="font-semibold text-white">
                                {formatUsd(quote.usdBreakdown.integrationsUsd)}
                              </span>
                            </div>

                            <div className="flex items-center justify-between py-2.5">
                              <span className="text-slate-300">
                                Complexity ({quote.complexity.name} +
                                {quote.complexity.multiplierPercent}%)
                              </span>
                              <span className="font-semibold text-white">
                                {formatUsd(quote.usdBreakdown.complexityAdjustmentUsd)}
                              </span>
                            </div>

                            <div className="flex items-center justify-between py-2.5">
                              <span className="text-slate-300">
                                Scale ({quote.scale.name} +{quote.scale.multiplierPercent}%)
                              </span>
                              <span className="font-semibold text-white">
                                {formatUsd(quote.usdBreakdown.scaleAdjustmentUsd)}
                              </span>
                            </div>

                            <div className="flex items-center justify-between py-2.5">
                              <span className="text-slate-300">
                                Optional Services ({quote.extraServices.length}
                                {quote.effortEstimate
                                  ? ` · ${quote.effortEstimate.extraServicesHours}h`
                                  : ''}
                                )
                              </span>
                              <span className="font-semibold text-white">
                                {formatUsd(quote.usdBreakdown.extraServicesUsd)}
                              </span>
                            </div>

                            <div className="flex items-center justify-between py-2.5 font-semibold text-white">
                              <span>
                                USD Subtotal
                                {quote.pricingSnapshot && quote.effortEstimate
                                  ? ` (${quote.effortEstimate.totalEstimatedHours}h × ${formatUsd(quote.pricingSnapshot.hourlyRateUsd)}/hr)`
                                  : ''}
                              </span>
                              <span>{formatUsd(quote.usdBreakdown.subtotalUsd)}</span>
                            </div>

                            <div className="flex items-center justify-between py-2.5 text-slate-300">
                              <span>
                                Converted (1 USD = {formatExchangeRate(conv.exchangeRate)}{' '}
                                {quote.currencyCode})
                              </span>
                              <span>
                                {formatCurrencyAmount(
                                  conv.convertedPrice,
                                  quote.currencyCode,
                                  quote.currencySymbol,
                                  2
                                )}
                              </span>
                            </div>

                            {conv.regionalDiscountApplied && (
                              <div className="flex items-center justify-between py-2.5 text-emerald-400">
                                <span>
                                  Egypt Regional Discount (-{conv.regionalDiscountPercent}%)
                                </span>
                                <span className="font-semibold">
                                  -
                                  {formatCurrencyAmount(
                                    conv.regionalDiscountAmount,
                                    quote.currencyCode,
                                    quote.currencySymbol,
                                    2
                                  )}
                                </span>
                              </div>
                            )}
                          </div>

                          <div className="admin-quote-price-panel flex items-center justify-between border-t border-slate-800 px-4 py-3 font-mono">
                            <div>
                              <p className="text-xs font-bold text-white">Final Rounded Estimate</p>
                              <p className="text-[10px] text-slate-400">
                                Rate captured {formatUtcTimestamp(conv.exchangeRateTimestamp)}
                              </p>
                            </div>
                            <span className="text-base font-bold text-sky-400 tabular-nums">
                              {formattedFinal}
                            </span>
                          </div>
                        </div>

                        {/* Selected Scope & Client Notes */}
                        <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/80 p-4 text-xs">
                          <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-sky-400">
                            Selected Scope &amp; Requirements
                          </p>

                          {quote.features.length > 0 && (
                            <div className="space-y-1.5">
                              <p className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-400">
                                <Sparkles className="h-3 w-3 text-sky-400" />
                                Core Features
                              </p>
                              <div className="flex flex-wrap gap-1.5">
                                {quote.features.map((f) => (
                                  <span
                                    key={f.id}
                                    className="admin-quote-metric-tile rounded-lg px-2.5 py-1 font-mono text-[11px] text-slate-200"
                                  >
                                    {f.name}{' '}
                                    <span className="text-sky-400">({formatUsd(f.priceUsd)})</span>
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {quote.integrations.length > 0 && (
                            <div className="space-y-1.5">
                              <p className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-400">
                                <Plug className="h-3 w-3 text-sky-400" />
                                Integrations
                              </p>
                              <div className="flex flex-wrap gap-1.5">
                                {quote.integrations.map((i) => (
                                  <span
                                    key={i.id}
                                    className="admin-quote-metric-tile rounded-lg px-2.5 py-1 font-mono text-[11px] text-slate-200"
                                  >
                                    {i.name}{' '}
                                    <span className="text-sky-400">({formatUsd(i.priceUsd)})</span>
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {quote.extraServices.length > 0 && (
                            <div className="space-y-1.5">
                              <p className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-400">
                                <Layers className="h-3 w-3 text-sky-400" />
                                Optional Services
                              </p>
                              <div className="flex flex-wrap gap-1.5">
                                {quote.extraServices.map((e) => (
                                  <span
                                    key={e.id}
                                    className="admin-quote-metric-tile rounded-lg px-2.5 py-1 font-mono text-[11px] text-slate-200"
                                  >
                                    {e.name}{' '}
                                    <span className="text-sky-400">({formatUsd(e.priceUsd)})</span>
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {quote.features.length === 0 &&
                            quote.integrations.length === 0 &&
                            quote.extraServices.length === 0 && (
                              <p className="text-xs text-slate-400">
                                Base project scope only (no additional modules selected).
                              </p>
                            )}

                          {(quote.preferredTimeline ||
                            quote.projectNotes ||
                            quote.preferredContactMethod ||
                            (quote.referenceLinks && quote.referenceLinks.length > 0) ||
                            (quote.referenceImages && quote.referenceImages.length > 0) ||
                            quote.briefDocument) && (
                            <div className="space-y-3 border-t border-slate-800 pt-3">
                              {quote.preferredContactMethod && (
                                <div className="flex items-center gap-2 text-slate-200">
                                  <span className="text-sky-400">
                                    {CONTACT_METHOD_ICON[quote.preferredContactMethod]}
                                  </span>
                                  <span className="text-slate-400">Preferred Contact:</span>
                                  <span className="font-semibold">
                                    {getContactMethodMeta(quote.preferredContactMethod).label}
                                  </span>
                                  <span className="text-[11px] text-slate-400">
                                    ({getContactMethodMeta(quote.preferredContactMethod).description})
                                  </span>
                                </div>
                              )}
                              {quote.preferredTimeline && (
                                <div className="flex items-center gap-2 text-slate-200">
                                  <Calendar className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                                  <span className="text-slate-400">Preferred Timeline:</span>
                                  <span className="font-semibold">{quote.preferredTimeline}</span>
                                </div>
                              )}
                              {quote.projectNotes && (
                                <div className="admin-quote-metric-tile rounded-lg p-3 space-y-1">
                                  <p className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-400">
                                    <MessageSquare className="h-3 w-3 text-sky-400" />
                                    Project Brief &amp; Notes
                                  </p>
                                  <p className="whitespace-pre-wrap leading-relaxed text-slate-200">
                                    {quote.projectNotes}
                                  </p>
                                </div>
                              )}

                              {quote.briefDocument && (
                                <div className="admin-quote-metric-tile flex items-center justify-between gap-3 rounded-lg p-3">
                                  <div className="flex min-w-0 items-center gap-2.5">
                                    <span className="admin-overview-icon flex h-8 w-8 shrink-0 items-center justify-center rounded-lg">
                                      <FileText className="h-4 w-4" />
                                    </span>
                                    <div className="min-w-0">
                                      <p className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                                        Attached Brief Document
                                      </p>
                                      <p className="truncate font-semibold text-white">
                                        {quote.briefDocument.fileName}
                                      </p>
                                      {quote.briefDocument.bytes > 0 && (
                                        <p className="font-mono text-[10px] text-slate-400">
                                          {formatFileSize(quote.briefDocument.bytes)}
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                  <a
                                    href={quote.briefDocument.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="admin-live-site-link inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-sky-400 transition"
                                  >
                                    <span>Open / Download</span>
                                    <ExternalLink className="h-3 w-3" />
                                  </a>
                                </div>
                              )}

                              {quote.referenceLinks && quote.referenceLinks.length > 0 && (
                                <div className="space-y-1.5">
                                  <p className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-400">
                                    <Link2 className="h-3 w-3 text-sky-400" />
                                    Reference Projects &amp; Design URLs ({quote.referenceLinks.length})
                                  </p>
                                  <div className="space-y-1.5">
                                    {quote.referenceLinks.map((link, idx) => (
                                      <a
                                        key={`${link.url}-${idx}`}
                                        href={link.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="admin-quote-metric-tile flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs transition hover:border-sky-400"
                                      >
                                        <span className="truncate font-medium text-white">
                                          {link.label || link.url}
                                        </span>
                                        <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] text-sky-400">
                                          <span className="hidden max-w-[200px] truncate sm:inline">
                                            {link.url}
                                          </span>
                                          <ExternalLink className="h-3 w-3" />
                                        </span>
                                      </a>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {quote.referenceImages && quote.referenceImages.length > 0 && (
                                <div className="space-y-1.5">
                                  <p className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-400">
                                    <ImageIcon className="h-3 w-3 text-sky-400" />
                                    Reference Images &amp; Designs ({quote.referenceImages.length})
                                  </p>
                                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                                    {quote.referenceImages.map((img, idx) => (
                                      <a
                                        key={`${img.url}-${idx}`}
                                        href={img.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="admin-quote-metric-tile group overflow-hidden rounded-lg transition hover:border-sky-400"
                                      >
                                        <div className="aspect-video w-full overflow-hidden bg-slate-950">
                                          <img
                                            src={img.url}
                                            alt={img.fileName || `Reference ${idx + 1}`}
                                            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                                          />
                                        </div>
                                        <div className="flex items-center justify-between gap-1 px-2 py-1 font-mono text-[10px] text-slate-300">
                                          <span className="truncate">
                                            {img.fileName || `Image ${idx + 1}`}
                                          </span>
                                          <ExternalLink className="h-2.5 w-2.5 shrink-0 text-sky-400" />
                                        </div>
                                      </a>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Right Column: Admin Review & Approval Panel */}
                      <div className="lg:col-span-5">
                        <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4 space-y-4">
                          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-sky-400">
                              Admin Review &amp; Decision
                            </p>
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold ${statusMeta.badgeClass}`}
                            >
                              {statusMeta.label}
                            </span>
                          </div>

                          <Input
                            label={`Approved Final Price Override (${quote.currencyCode}, optional)`}
                            type="number"
                            min={0}
                            step="any"
                            placeholder={String(conv.finalPrice)}
                            value={draftApprovedPrice[quote._id] ?? ''}
                            disabled={isBusy}
                            helperText="Leave blank to approve the calculated estimate as-is."
                            onChange={(e) =>
                              setDraftApprovedPrice((prev) => ({
                                ...prev,
                                [quote._id]: e.target.value,
                              }))
                            }
                          />

                          {/* Client-Visible Delivery Progress Tracking Controls */}
                          <div className="admin-quote-metric-tile space-y-3 rounded-xl p-3.5">
                            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-sky-400">
                              Client Tracker Progress
                            </p>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                              <Select
                                label="Delivery Stage"
                                value={draftDeliveryStage[quote._id] || 'submitted'}
                                disabled={isBusy}
                                options={DELIVERY_STAGE_OPTIONS.map((opt) => ({
                                  label: opt.label,
                                  value: opt.value,
                                }))}
                                onChange={(e) => {
                                  const next = e.target.value as DeliveryStage;
                                  const found = DELIVERY_STAGE_OPTIONS.find((o) => o.value === next);
                                  setDraftDeliveryStage((prev) => ({ ...prev, [quote._id]: next }));
                                  if (found) {
                                    setDraftProgress((prev) => ({
                                      ...prev,
                                      [quote._id]: found.defaultProgress,
                                    }));
                                  }
                                }}
                              />

                              <Input
                                label="Expected Delivery Date"
                                type="date"
                                value={draftExpectedDate[quote._id] ?? ''}
                                disabled={isBusy}
                                onChange={(e) =>
                                  setDraftExpectedDate((prev) => ({
                                    ...prev,
                                    [quote._id]: e.target.value,
                                  }))
                                }
                              />
                            </div>

                            <div>
                              <div className="mb-1 flex items-center justify-between text-xs">
                                <span className="text-slate-300">Completion Progress</span>
                                <span className="font-mono font-bold text-sky-400">
                                  {draftProgress[quote._id] ?? 10}%
                                </span>
                              </div>
                              <input
                                type="range"
                                min={0}
                                max={100}
                                step={5}
                                value={draftProgress[quote._id] ?? 10}
                                disabled={isBusy}
                                onChange={(e) =>
                                  setDraftProgress((prev) => ({
                                    ...prev,
                                    [quote._id]: Number(e.target.value),
                                  }))
                                }
                                className="w-full"
                              />
                            </div>

                            <Input
                              label="Public Progress Update (visible to client)"
                              placeholder="e.g. Frontend completed, integrating APIs now..."
                              value={draftClientNote[quote._id] ?? ''}
                              disabled={isBusy}
                              onChange={(e) =>
                                setDraftClientNote((prev) => ({
                                  ...prev,
                                  [quote._id]: e.target.value,
                                }))
                              }
                            />
                          </div>

                          <Textarea
                            label="Internal Review Notes (Admin Only)"
                            rows={3}
                            placeholder="Private scope notes, payment milestones, or internal remarks..."
                            value={draftNotes[quote._id] ?? ''}
                            disabled={isBusy}
                            onChange={(e) =>
                              setDraftNotes((prev) => ({
                                ...prev,
                                [quote._id]: e.target.value,
                              }))
                            }
                          />

                          {quote.reviewedAt && (
                            <div className="admin-quote-metric-tile rounded-lg px-3 py-2 font-mono text-[11px] text-slate-400">
                              Last reviewed {formatUtcTimestamp(quote.reviewedAt)} by{' '}
                              <span className="font-semibold text-slate-200">
                                {quote.reviewedBy || 'admin'}
                              </span>
                            </div>
                          )}

                          <div className="grid grid-cols-2 gap-2 pt-1">
                            <Button
                              type="button"
                              variant="primary"
                              size="sm"
                              isLoading={isBusy}
                              onClick={() => void handleUpdateQuotation(quote, 'approved')}
                              leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                            >
                              Approve Quote
                            </Button>
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              disabled={isBusy}
                              onClick={() => void handleUpdateQuotation(quote, 'under_review')}
                            >
                              Mark In Review
                            </Button>
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              disabled={isBusy}
                              onClick={() => void handleUpdateQuotation(quote)}
                            >
                              Save Notes
                            </Button>
                            <Button
                              type="button"
                              variant="danger"
                              size="sm"
                              disabled={isBusy}
                              onClick={() => void handleUpdateQuotation(quote, 'rejected')}
                              leftIcon={<XCircle className="h-3.5 w-3.5" />}
                            >
                              Reject
                            </Button>
                          </div>

                          <div className="flex items-center justify-between border-t border-slate-800 pt-3">
                            <span className="text-[11px] text-slate-400">
                              Permanent record removal
                            </span>
                            <Button
                              type="button"
                              variant="danger"
                              size="sm"
                              disabled={isBusy}
                              onClick={() => void handleDelete(quote)}
                              leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                            >
                              Delete
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

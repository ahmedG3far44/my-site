import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BadgePercent,
  CheckCircle2,
  Clock,
  Coins,
  Globe,
  Layers,
  Plus,
  RefreshCw,
  Save,
  Sliders,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import {
  CountryRegion,
  CurrencyRule,
  ExchangeRateAdminStatus,
  PricingCatalogItem,
  PricingConfigData,
  PricingMultiplierTier,
  RoundingMode,
  SupportedCountry,
} from '../../types';
import { api, ApiError } from '../../services/api';
import { formatExchangeRate, formatUsd, formatUtcTimestamp } from '../../utils/currencyFormat';
import {
  Button,
  Card,
  ErrorMessage,
  Input,
  LoadingSpinner,
  Select,
  SuccessMessage,
  Textarea,
  Toggle,
} from '../ui';

type AdminPricingTab = 'regional' | 'currencies' | 'catalog';

function slugifyId(text: string, prefix: string): string {
  const clean = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return clean || `${prefix}-${Date.now().toString(36)}`;
}

export const PricingManager: React.FC = () => {
  const [tab, setTab] = useState<AdminPricingTab>('regional');
  const [config, setConfig] = useState<PricingConfigData | null>(null);
  const [rateStatus, setRateStatus] = useState<ExchangeRateAdminStatus | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [refreshingRates, setRefreshingRates] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [success, setSuccess] = useState<string | null>(null);

  const loadConfig = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<{
        success: boolean;
        data: { config: PricingConfigData; exchangeRateStatus: ExchangeRateAdminStatus };
      }>('/pricing/config');
      setConfig(res.data.config);
      setRateStatus(res.data.exchangeRateStatus);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load pricing configuration.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadConfig();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!config || saving) return;

    setError(null);
    setSuccess(null);
    setFieldErrors({});
    setSaving(true);

    try {
      const res = await api.put<{
        success: boolean;
        message: string;
        data: { config: PricingConfigData; exchangeRateStatus: ExchangeRateAdminStatus };
      }>('/pricing/config', {
        baseHourlyRateUsd: config.baseHourlyRateUsd,
        baseCurrency: 'USD',
        productiveHoursPerDay: config.productiveHoursPerDay,
        workingDaysPerWeek: config.workingDaysPerWeek,
        egyptDiscountPercent: Number(config.egyptDiscountPercent) || 0,
        regionalDiscountEnabled: Boolean(config.regionalDiscountEnabled),
        cacheDurationHours: Math.max(1, Math.round(Number(config.cacheDurationHours) || 12)),
        disclaimerText: config.disclaimerText,
        projectTypes: config.projectTypes.map((i) => ({
          id: i.id,
          name: i.name,
          description: i.description,
          estimatedHours: Math.max(0, Number(i.estimatedHours) || 0),
          category: i.category || '',
          enabled: i.enabled,
        })),
        features: config.features.map((i) => ({
          id: i.id,
          name: i.name,
          description: i.description,
          estimatedHours: Math.max(0, Number(i.estimatedHours) || 0),
          category: i.category || '',
          enabled: i.enabled,
        })),
        integrations: config.integrations.map((i) => ({
          id: i.id,
          name: i.name,
          description: i.description,
          estimatedHours: Math.max(0, Number(i.estimatedHours) || 0),
          category: i.category || '',
          enabled: i.enabled,
        })),
        complexityLevels: config.complexityLevels.map((t) => ({
          ...t,
          multiplierPercent: Math.max(0, Number(t.multiplierPercent) || 0),
        })),
        scaleLevels: config.scaleLevels.map((t) => ({
          ...t,
          multiplierPercent: Math.max(0, Number(t.multiplierPercent) || 0),
        })),
        extraServices: config.extraServices.map((i) => ({
          id: i.id,
          name: i.name,
          description: i.description,
          estimatedHours: Math.max(0, Number(i.estimatedHours) || 0),
          category: i.category || '',
          enabled: i.enabled,
        })),
        currencies: config.currencies.map((c) => ({
          ...c,
          code: c.code.trim().toUpperCase(),
          decimals: Math.max(0, Math.min(3, Math.round(Number(c.decimals) || 0))),
          roundToNearest: Math.max(0, Number(c.roundToNearest) || 0),
        })),
        countries: config.countries.map((c) => ({
          ...c,
          code: c.code.trim().toUpperCase(),
          currencyCode: c.currencyCode.trim().toUpperCase(),
        })),
      });

      setConfig(res.data.config);
      setRateStatus(res.data.exchangeRateStatus);
      setSuccess(res.message || 'Pricing configuration saved.');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      } else {
        setError(err instanceof Error ? err.message : 'Failed to save pricing configuration.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleForceRefreshRates = async () => {
    if (refreshingRates) return;
    setRefreshingRates(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await api.post<{
        success: boolean;
        message: string;
        data: { exchangeRateStatus: ExchangeRateAdminStatus };
      }>('/pricing/rates/refresh', {});
      setRateStatus(res.data.exchangeRateStatus);
      if (res.data.exchangeRateStatus.isStale) {
        setError(res.message);
      } else {
        setSuccess(res.message || 'Live exchange rates refreshed.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to refresh exchange rates.');
    } finally {
      setRefreshingRates(false);
    }
  };

  // Catalog item helpers
  const updateCatalogList = (
    key: 'projectTypes' | 'features' | 'integrations' | 'extraServices',
    idx: number,
    patch: Partial<PricingCatalogItem>
  ) => {
    setConfig((prev) => {
      if (!prev) return prev;
      const next = [...prev[key]];
      next[idx] = { ...next[idx], ...patch };
      return { ...prev, [key]: next };
    });
  };

  const addCatalogItem = (
    key: 'projectTypes' | 'features' | 'integrations' | 'extraServices',
    defaultCategory: string
  ) => {
    setConfig((prev) => {
      if (!prev) return prev;
      const uniqueSuffix = Date.now().toString(36);
      return {
        ...prev,
        [key]: [
          ...prev[key],
          {
            id: `${slugifyId(defaultCategory, 'item')}-${uniqueSuffix}`,
            name: 'New Item',
            description: '',
            estimatedHours: 8,
            category: defaultCategory,
            enabled: true,
          },
        ],
      };
    });
  };

  const removeCatalogItem = (
    key: 'projectTypes' | 'features' | 'integrations' | 'extraServices',
    idx: number
  ) => {
    setConfig((prev) => {
      if (!prev) return prev;
      return { ...prev, [key]: prev[key].filter((_, i) => i !== idx) };
    });
  };

  // Multiplier tier helpers
  const updateTierList = (
    key: 'complexityLevels' | 'scaleLevels',
    idx: number,
    patch: Partial<PricingMultiplierTier>
  ) => {
    setConfig((prev) => {
      if (!prev) return prev;
      const next = [...prev[key]];
      next[idx] = { ...next[idx], ...patch };
      return { ...prev, [key]: next };
    });
  };

  const addTierItem = (key: 'complexityLevels' | 'scaleLevels') => {
    setConfig((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        [key]: [
          ...prev[key],
          {
            id: `tier-${Date.now().toString(36)}`,
            name: 'Custom Tier',
            description: '',
            multiplierPercent: 10,
            enabled: true,
          },
        ],
      };
    });
  };

  const removeTierItem = (key: 'complexityLevels' | 'scaleLevels', idx: number) => {
    setConfig((prev) => {
      if (!prev) return prev;
      return { ...prev, [key]: prev[key].filter((_, i) => i !== idx) };
    });
  };

  // Currency helpers
  const updateCurrency = (idx: number, patch: Partial<CurrencyRule>) => {
    setConfig((prev) => {
      if (!prev) return prev;
      const next = [...prev.currencies];
      next[idx] = { ...next[idx], ...patch };
      return { ...prev, currencies: next };
    });
  };

  const addCurrency = () => {
    setConfig((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        currencies: [
          ...prev.currencies,
          {
            code: 'EUR',
            name: 'Euro',
            symbol: '€',
            enabled: true,
            decimals: 2,
            roundToNearest: 0,
            roundingMode: 'nearest',
          },
        ],
      };
    });
  };

  const removeCurrency = (idx: number) => {
    setConfig((prev) => {
      if (!prev) return prev;
      if (prev.currencies[idx]?.code === 'USD') return prev;
      return { ...prev, currencies: prev.currencies.filter((_, i) => i !== idx) };
    });
  };

  // Country helpers
  const updateCountry = (idx: number, patch: Partial<SupportedCountry>) => {
    setConfig((prev) => {
      if (!prev) return prev;
      const next = [...prev.countries];
      next[idx] = { ...next[idx], ...patch };
      return { ...prev, countries: next };
    });
  };

  const addCountry = () => {
    setConfig((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        countries: [
          ...prev.countries,
          {
            code: 'JO',
            name: 'Jordan',
            region: 'other',
            currencyCode: 'USD',
            enabled: true,
          },
        ],
      };
    });
  };

  const removeCountry = (idx: number) => {
    setConfig((prev) => {
      if (!prev) return prev;
      return { ...prev, countries: prev.countries.filter((_, i) => i !== idx) };
    });
  };

  if (loading || !config) {
    return (
      <div className="flex min-h-[320px] items-center justify-center">
        <LoadingSpinner label="Loading pricing engine configuration..." />
      </div>
    );
  }

  const currencySelectOptions = config.currencies.map((c) => ({
    label: `${c.code} — ${c.name}`,
    value: c.code,
  }));

  const egpRate = rateStatus?.rates?.EGP;

  return (
    <form onSubmit={handleSave} className="space-y-6" noValidate>
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-white">Regional Pricing Engine</h1>
          <p className="text-sm text-slate-400">
            Configure estimated development hours, Egypt regional discount, GCC/international
            currencies, rounding rules, and exchange-rate caching. All USD prices scale
            automatically from the active hourly rate.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/admin/settings/pricing"
            className="inline-flex items-center gap-2 rounded-xl border border-sky-500/35 bg-sky-500/10 px-3.5 py-2.5 text-xs font-semibold text-sky-300 transition hover:bg-sky-500/20"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Active Rate: {formatUsd(config.baseHourlyRateUsd)}/hr</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            isLoading={saving}
            loadingText="Saving Pricing..."
            leftIcon={<Save className="h-4 w-4" />}
          >
            Save Configuration
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 p-1 w-fit">
        {(
          [
            { id: 'regional', label: 'Regional Discount & Rates', icon: BadgePercent },
            { id: 'currencies', label: 'Countries & Currencies', icon: Globe },
            { id: 'catalog', label: 'Effort Hours Catalog', icon: Layers },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              tab === id ? 'bg-sky-500 text-slate-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      <ErrorMessage message={error} fieldErrors={fieldErrors} onClose={() => setError(null)} />
      <SuccessMessage message={success} onClose={() => setSuccess(null)} />

      {/* ===================================================================== */}
      {/* TAB 1: REGIONAL DISCOUNT, CACHE DURATION & EXCHANGE-RATE MONITOR      */}
      {/* ===================================================================== */}
      {tab === 'regional' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            {/* Egypt Regional Discount */}
            <Card variant="admin" padding="lg" className="space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-sky-400">
                <BadgePercent className="h-4 w-4" />
                Egypt Regional Discount Policy
              </div>

              <Toggle
                label="Enable Egypt Regional Discount"
                description="When enabled, projects billed to Egypt (EG) receive the discount after USD → EGP conversion. GCC & other countries receive 0% regional discount."
                checked={config.regionalDiscountEnabled}
                disabled={saving}
                onChange={(val) =>
                  setConfig((prev) => (prev ? { ...prev, regionalDiscountEnabled: val } : prev))
                }
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Egypt Discount Percentage (%)"
                  type="number"
                  min={0}
                  max={90}
                  step={0.5}
                  value={config.egyptDiscountPercent}
                  disabled={saving || !config.regionalDiscountEnabled}
                  error={fieldErrors.egyptDiscountPercent}
                  helperText="Default is 25%. Applied after USD to EGP conversion."
                  onChange={(e) =>
                    setConfig((prev) =>
                      prev ? { ...prev, egyptDiscountPercent: Number(e.target.value) } : prev
                    )
                  }
                />

                <Input
                  label="Exchange-Rate Cache Duration (Hours)"
                  type="number"
                  min={1}
                  max={168}
                  step={1}
                  value={config.cacheDurationHours}
                  disabled={saving}
                  error={fieldErrors.cacheDurationHours}
                  helperText="Recommended: 12–24 hours to minimize external API calls."
                  onChange={(e) =>
                    setConfig((prev) =>
                      prev ? { ...prev, cacheDurationHours: Number(e.target.value) } : prev
                    )
                  }
                />
              </div>

              {/* Formula Preview */}
              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 font-mono text-xs text-slate-300 space-y-1.5">
                <p className="text-[11px] font-semibold text-sky-400">
                  Live Formula Preview (100 Estimated Hours @ {formatUsd(config.baseHourlyRateUsd)}/hr)
                </p>
                <p>
                  ProjectPriceUSD = EstimatedHours × {formatUsd(config.baseHourlyRateUsd)}/hr ={' '}
                  <span className="font-semibold text-white">
                    {formatUsd(100 * config.baseHourlyRateUsd)}
                  </span>
                </p>
                <p>
                  Egypt Final = ({formatUsd(100 * config.baseHourlyRateUsd)} ×{' '}
                  {egpRate ? formatExchangeRate(egpRate) : 'Rate'}) × (1 -{' '}
                  {config.regionalDiscountEnabled
                    ? (config.egyptDiscountPercent / 100).toFixed(2)
                    : '0.00'}
                  )
                  {egpRate && (
                    <span className="ml-2 text-emerald-400 font-semibold">
                      ≈{' '}
                      {Math.round(
                        100 *
                          config.baseHourlyRateUsd *
                          egpRate *
                          (1 - (config.regionalDiscountEnabled ? config.egyptDiscountPercent / 100 : 0))
                      ).toLocaleString()}{' '}
                      EGP
                    </span>
                  )}
                </p>
                <p className="text-slate-400">
                  GCC Countries: ConvertedPrice × 1.00 (No regional discount) · Other: USD
                </p>
              </div>
            </Card>

            {/* Disclaimer Text */}
            <Card variant="admin" padding="lg" className="space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-sky-400">
                <Sliders className="h-4 w-4" />
                Client Transparency Disclaimer
              </div>
              <Textarea
                label="Quotation Disclaimer Message"
                rows={4}
                required
                value={config.disclaimerText}
                disabled={saving}
                error={fieldErrors.disclaimerText}
                helperText="Displayed to clients in the estimator and on submitted quotation receipts."
                onChange={(e) =>
                  setConfig((prev) => (prev ? { ...prev, disclaimerText: e.target.value } : prev))
                }
              />
            </Card>
          </div>

          {/* Exchange-Rate Live Monitor */}
          <div className="space-y-6 lg:col-span-5">
            <Card variant="admin" padding="lg" className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-sky-400">
                  <Coins className="h-4 w-4" />
                  Backend Exchange-Rate Cache
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  isLoading={refreshingRates}
                  loadingText="Refreshing..."
                  onClick={() => void handleForceRefreshRates()}
                  leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                >
                  Refresh Live Rates
                </Button>
              </div>

              {rateStatus && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 px-3.5 py-2.5 text-xs">
                    <span className="text-slate-400">Cache Health</span>
                    {rateStatus.hasCachedRates && !rateStatus.isStale ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono font-semibold text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Fresh Cached Rates
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-2.5 py-0.5 font-mono font-semibold text-amber-300">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        {rateStatus.hasCachedRates ? 'Stale Fallback Cache' : 'Rates Unavailable'}
                      </span>
                    )}
                  </div>

                  {rateStatus.staleWarning && (
                    <div className="rounded-xl border border-amber-500/35 bg-amber-950/40 p-3 text-xs text-amber-200">
                      {rateStatus.staleWarning}
                    </div>
                  )}

                  <div className="space-y-1.5 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 font-mono text-xs">
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-400">Provider:</span>
                      <span className="text-slate-100">{rateStatus.provider}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-400">Auth Mode:</span>
                      <span className="text-slate-100">
                        {rateStatus.hasApiKeyConfigured
                          ? 'Server API Key Configured'
                          : 'Keyless Open Endpoint'}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-400 inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" /> Last Fetched:
                      </span>
                      <span className="text-slate-100">
                        {formatUtcTimestamp(rateStatus.fetchedAt)}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-400">Next Auto-Refresh:</span>
                      <span className="text-slate-100">
                        {formatUtcTimestamp(rateStatus.cacheExpiresAt)}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                      Cached USD Conversion Rates
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {config.currencies.map((cur) => {
                        const rate = rateStatus.rates[cur.code];
                        return (
                          <div
                            key={cur.code}
                            className={`flex items-center justify-between rounded-lg border px-3 py-2 font-mono text-xs ${
                              cur.enabled
                                ? 'border-slate-800 bg-slate-950/60 text-slate-100'
                                : 'border-slate-800/60 bg-slate-950/30 text-slate-500 line-through'
                            }`}
                          >
                            <span className="font-semibold">{cur.code}</span>
                            <span className="text-sky-400">
                              {typeof rate === 'number' ? formatExchangeRate(rate) : 'N/A'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </Card>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: SUPPORTED COUNTRIES, CURRENCIES & ROUNDING RULES               */}
      {/* ===================================================================== */}
      {tab === 'currencies' && (
        <div className="space-y-6">
          {/* Currencies & Rounding Rules */}
          <Card variant="admin" padding="lg" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-white">
                  Supported Currencies &amp; Rounding Rules
                </h2>
                <p className="text-xs text-slate-400">
                  Enable or disable currencies and configure decimals, step rounding (e.g., nearest
                  50 EGP or 10 SAR), and rounding mode. Disabled currencies fall back safely to USD.
                </p>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={addCurrency}
                leftIcon={<Plus className="h-3.5 w-3.5" />}
              >
                Add Currency
              </Button>
            </div>

            <div className="space-y-3">
              {config.currencies.map((cur, idx) => {
                const isUsd = cur.code === 'USD';
                const cachedRate = rateStatus?.rates[cur.code];
                return (
                  <div
                    key={`${cur.code}-${idx}`}
                    className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
                      <div className="flex items-center gap-2.5">
                        <span className="rounded-md bg-sky-500/15 px-2 py-0.5 font-mono text-xs font-bold text-sky-400">
                          {cur.code}
                        </span>
                        <span className="text-sm font-semibold text-white">{cur.name}</span>
                        {typeof cachedRate === 'number' && (
                          <span className="font-mono text-xs text-slate-400">
                            (1 USD = {formatExchangeRate(cachedRate)} {cur.code})
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-3">
                        <label className="flex items-center gap-2 text-xs text-slate-300">
                          <input
                            type="checkbox"
                            checked={cur.enabled}
                            disabled={isUsd || saving}
                            onChange={(e) => updateCurrency(idx, { enabled: e.target.checked })}
                            className="h-4 w-4 rounded border-slate-700 bg-slate-900"
                          />
                          {isUsd ? 'Base (Always On)' : cur.enabled ? 'Enabled' : 'Disabled'}
                        </label>
                        {!isUsd && (
                          <button
                            type="button"
                            onClick={() => removeCurrency(idx)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-400"
                            title="Remove currency"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
                      <Input
                        label="ISO Code"
                        value={cur.code}
                        disabled={isUsd || saving}
                        onChange={(e) =>
                          updateCurrency(idx, { code: e.target.value.toUpperCase() })
                        }
                      />
                      <Input
                        label="Currency Name"
                        value={cur.name}
                        disabled={saving}
                        onChange={(e) => updateCurrency(idx, { name: e.target.value })}
                      />
                      <Input
                        label="Symbol"
                        value={cur.symbol}
                        disabled={saving}
                        onChange={(e) => updateCurrency(idx, { symbol: e.target.value })}
                      />
                      <Input
                        label="Decimals (0–3)"
                        type="number"
                        min={0}
                        max={3}
                        value={cur.decimals}
                        disabled={saving}
                        onChange={(e) =>
                          updateCurrency(idx, { decimals: Number(e.target.value) })
                        }
                      />
                      <Input
                        label="Round Step (0 = off)"
                        type="number"
                        min={0}
                        max={10000}
                        value={cur.roundToNearest}
                        disabled={saving}
                        onChange={(e) =>
                          updateCurrency(idx, { roundToNearest: Number(e.target.value) })
                        }
                      />
                      <Select
                        label="Rounding Mode"
                        value={cur.roundingMode}
                        disabled={saving}
                        options={[
                          { label: 'Nearest', value: 'nearest' },
                          { label: 'Round Up (Ceil)', value: 'ceil' },
                          { label: 'Round Down (Floor)', value: 'floor' },
                        ]}
                        onChange={(e) =>
                          updateCurrency(idx, { roundingMode: e.target.value as RoundingMode })
                        }
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Supported Countries */}
          <Card variant="admin" padding="lg" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-white">Supported Countries</h2>
                <p className="text-xs text-slate-400">
                  Map countries to regions (`egypt` receives regional discount, `gcc` converts
                  without regional discount, `other` defaults to USD).
                </p>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={addCountry}
                leftIcon={<Plus className="h-3.5 w-3.5" />}
              >
                Add Country
              </Button>
            </div>

            <div className="space-y-3">
              {config.countries.map((country, idx) => {
                const isOther = country.code === 'OTHER';
                return (
                  <div
                    key={`${country.code}-${idx}`}
                    className="grid grid-cols-1 items-end gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 sm:grid-cols-2 lg:grid-cols-12"
                  >
                    <div className="lg:col-span-2">
                      <Input
                        label="Code"
                        value={country.code}
                        disabled={isOther || saving}
                        onChange={(e) =>
                          updateCountry(idx, { code: e.target.value.toUpperCase() })
                        }
                      />
                    </div>
                    <div className="lg:col-span-3">
                      <Input
                        label="Country Name"
                        value={country.name}
                        disabled={saving}
                        onChange={(e) => updateCountry(idx, { name: e.target.value })}
                      />
                    </div>
                    <div className="lg:col-span-2">
                      <Select
                        label="Region"
                        value={country.region}
                        disabled={saving}
                        options={[
                          { label: 'Egypt', value: 'egypt' },
                          { label: 'GCC', value: 'gcc' },
                          { label: 'Other', value: 'other' },
                        ]}
                        onChange={(e) =>
                          updateCountry(idx, { region: e.target.value as CountryRegion })
                        }
                      />
                    </div>
                    <div className="lg:col-span-3">
                      <Select
                        label="Currency"
                        value={country.currencyCode}
                        disabled={saving}
                        options={currencySelectOptions}
                        onChange={(e) =>
                          updateCountry(idx, { currencyCode: e.target.value.toUpperCase() })
                        }
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 pb-1 lg:col-span-2">
                      <label className="flex items-center gap-1.5 text-xs text-slate-300">
                        <input
                          type="checkbox"
                          checked={country.enabled}
                          disabled={isOther || saving}
                          onChange={(e) => updateCountry(idx, { enabled: e.target.checked })}
                          className="h-4 w-4 rounded border-slate-700 bg-slate-900"
                        />
                        Active
                      </label>
                      {!isOther && (
                        <button
                          type="button"
                          onClick={() => removeCountry(idx)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-400"
                          title="Remove country"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 3: ESTIMATED EFFORT HOURS CATALOG & MULTIPLIERS                   */}
      {/* ===================================================================== */}
      {tab === 'catalog' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-500/25 bg-sky-500/10 px-4 py-3 text-xs text-sky-200">
            <span>
              Catalog items store <strong>estimated development hours</strong>. Live USD prices
              below are computed dynamically at{' '}
              <strong className="font-mono text-white">
                {formatUsd(config.baseHourlyRateUsd)}/hr
              </strong>
              .
            </span>
            <Link
              to="/admin/settings/pricing"
              className="inline-flex items-center gap-1 font-mono font-semibold text-sky-300 hover:underline"
            >
              Change Hourly Rate <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {(
            [
              {
                key: 'projectTypes',
                title: 'Base Project Types (Estimated Hours)',
                subtitle: 'Primary project archetypes that establish base development hours.',
                defaultCategory: 'Web',
              },
              {
                key: 'features',
                title: 'Core Features (Estimated Hours)',
                subtitle: 'Selectable functionality modules added on top of base project hours.',
                defaultCategory: 'Feature',
              },
              {
                key: 'integrations',
                title: 'Integrations & APIs (Estimated Hours)',
                subtitle: 'Third-party services, payment gateways, and messaging connectors.',
                defaultCategory: 'Integration',
              },
              {
                key: 'extraServices',
                title: 'Optional Deliverables & Extra Services (Estimated Hours)',
                subtitle: 'Added after complexity & scale multipliers (DevOps, QA, Express, Support).',
                defaultCategory: 'Service',
              },
            ] as const
          ).map(({ key, title, subtitle, defaultCategory }) => (
            <Card key={key} variant="admin" padding="lg" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-white">{title}</h2>
                  <p className="text-xs text-slate-400">{subtitle}</p>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => addCatalogItem(key, defaultCategory)}
                  leftIcon={<Plus className="h-3.5 w-3.5" />}
                >
                  Add Item
                </Button>
              </div>

              <div className="space-y-3">
                {config[key].map((item, idx) => (
                  <div
                    key={`${item.id}-${idx}`}
                    className="grid grid-cols-1 items-end gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 lg:grid-cols-12"
                  >
                    <div className="lg:col-span-3">
                      <Input
                        label="Name"
                        value={item.name}
                        disabled={saving}
                        onChange={(e) => updateCatalogList(key, idx, { name: e.target.value })}
                      />
                    </div>
                    <div className="lg:col-span-2">
                      <Input
                        label="ID (slug)"
                        value={item.id}
                        disabled={saving}
                        onChange={(e) =>
                          updateCatalogList(key, idx, {
                            id: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''),
                          })
                        }
                      />
                    </div>
                    <div className="lg:col-span-4">
                      <Input
                        label="Description"
                        value={item.description}
                        disabled={saving}
                        onChange={(e) =>
                          updateCatalogList(key, idx, { description: e.target.value })
                        }
                      />
                    </div>
                    <div className="lg:col-span-2">
                      <Input
                        label={`Est. Hours (≈ ${formatUsd((Number(item.estimatedHours) || 0) * config.baseHourlyRateUsd)})`}
                        type="number"
                        min={0}
                        step={1}
                        value={item.estimatedHours}
                        disabled={saving}
                        onChange={(e) =>
                          updateCatalogList(key, idx, { estimatedHours: Number(e.target.value) })
                        }
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 pb-1.5 lg:col-span-1">
                      <input
                        type="checkbox"
                        checked={item.enabled}
                        disabled={saving}
                        title="Enable / Disable"
                        onChange={(e) =>
                          updateCatalogList(key, idx, { enabled: e.target.checked })
                        }
                        className="h-4 w-4 rounded border-slate-700 bg-slate-900"
                      />
                      <button
                        type="button"
                        onClick={() => removeCatalogItem(key, idx)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-400"
                        title="Delete item"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          ))}

          {/* Complexity & Scale Multipliers */}
          {(
            [
              {
                key: 'complexityLevels',
                title: 'Complexity Multipliers (%)',
                subtitle:
                  'Applied as a percentage of (Base + Features + Integrations) to calculate ComplexityAdjustment in USD.',
              },
              {
                key: 'scaleLevels',
                title: 'Project Scale Multipliers (%)',
                subtitle:
                  'Applied as a percentage of (Base + Features + Integrations) to calculate ScaleAdjustment in USD.',
              },
            ] as const
          ).map(({ key, title, subtitle }) => (
            <Card key={key} variant="admin" padding="lg" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-white">{title}</h2>
                  <p className="text-xs text-slate-400">{subtitle}</p>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => addTierItem(key)}
                  leftIcon={<Plus className="h-3.5 w-3.5" />}
                >
                  Add Tier
                </Button>
              </div>

              <div className="space-y-3">
                {config[key].map((tier, idx) => (
                  <div
                    key={`${tier.id}-${idx}`}
                    className="grid grid-cols-1 items-end gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 lg:grid-cols-12"
                  >
                    <div className="lg:col-span-3">
                      <Input
                        label="Tier Name"
                        value={tier.name}
                        disabled={saving}
                        onChange={(e) => updateTierList(key, idx, { name: e.target.value })}
                      />
                    </div>
                    <div className="lg:col-span-2">
                      <Input
                        label="ID (slug)"
                        value={tier.id}
                        disabled={saving}
                        onChange={(e) =>
                          updateTierList(key, idx, {
                            id: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''),
                          })
                        }
                      />
                    </div>
                    <div className="lg:col-span-4">
                      <Input
                        label="Description"
                        value={tier.description}
                        disabled={saving}
                        onChange={(e) =>
                          updateTierList(key, idx, { description: e.target.value })
                        }
                      />
                    </div>
                    <div className="lg:col-span-2">
                      <Input
                        label="Multiplier (+%)"
                        type="number"
                        min={0}
                        max={300}
                        step={5}
                        value={tier.multiplierPercent}
                        disabled={saving}
                        onChange={(e) =>
                          updateTierList(key, idx, {
                            multiplierPercent: Number(e.target.value),
                          })
                        }
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 pb-1.5 lg:col-span-1">
                      <input
                        type="checkbox"
                        checked={tier.enabled}
                        disabled={saving}
                        title="Enable / Disable"
                        onChange={(e) =>
                          updateTierList(key, idx, { enabled: e.target.checked })
                        }
                        className="h-4 w-4 rounded border-slate-700 bg-slate-900"
                      />
                      <button
                        type="button"
                        onClick={() => removeTierItem(key, idx)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-400"
                        title="Delete tier"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Bottom Save Button */}
      <div className="flex justify-end">
        <Button
          type="submit"
          variant="primary"
          size="lg"
          isLoading={saving}
          loadingText="Saving Pricing..."
          leftIcon={<Save className="h-4 w-4" />}
        >
          Save Configuration
        </Button>
      </div>
    </form>
  );
};

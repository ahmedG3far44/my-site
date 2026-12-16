'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Calculator,
  Calendar,
  Clock,
  DollarSign,
  RotateCcw,
  Save,
  Settings,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { AdminPricingSettings } from '../../types';
import { api, ApiError } from '../../services/api';
import { formatUsd, formatUtcTimestamp } from '../../utils/currencyFormat';
import {
  Button,
  Card,
  ErrorMessage,
  Input,
  LoadingSpinner,
  Modal,
  SuccessMessage,
} from '../ui';

const SAMPLE_EFFORT_HOURS = [50, 100, 200, 300];

export const PricingSettingsManager: React.FC = () => {
  const [settings, setSettings] = useState<AdminPricingSettings | null>(null);
  const [hourlyRateInput, setHourlyRateInput] = useState('');
  const [hoursPerDayInput, setHoursPerDayInput] = useState('');
  const [daysPerWeekInput, setDaysPerWeekInput] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [success, setSuccess] = useState<string | null>(null);

  const syncFormFromSettings = (data: AdminPricingSettings) => {
    setSettings(data);
    setHourlyRateInput(String(data.baseHourlyRateUsd));
    setHoursPerDayInput(String(data.productiveHoursPerDay));
    setDaysPerWeekInput(String(data.workingDaysPerWeek));
  };

  const loadSettings = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<{ success: boolean; data: AdminPricingSettings }>(
        '/pricing/settings'
      );
      syncFormFromSettings(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load pricing settings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSettings();
  }, []);

  const parsedRate = Number(hourlyRateInput);
  const parsedHoursPerDay = Number(hoursPerDayInput);
  const parsedDaysPerWeek = Number(daysPerWeekInput);

  const isDirty = useMemo(() => {
    if (!settings) return false;
    return (
      Number(hourlyRateInput) !== settings.baseHourlyRateUsd ||
      Number(hoursPerDayInput) !== settings.productiveHoursPerDay ||
      Number(daysPerWeekInput) !== settings.workingDaysPerWeek
    );
  }, [settings, hourlyRateInput, hoursPerDayInput, daysPerWeekInput]);

  const isAlreadyDefault = useMemo(() => {
    if (!settings) return false;
    return (
      settings.baseHourlyRateUsd === settings.defaults.baseHourlyRateUsd &&
      settings.productiveHoursPerDay === settings.defaults.productiveHoursPerDay &&
      settings.workingDaysPerWeek === settings.defaults.workingDaysPerWeek
    );
  }, [settings]);

  const validateClientSide = (): Record<string, string> => {
    const errors: Record<string, string> = {};

    if (hourlyRateInput.trim() === '' || !Number.isFinite(parsedRate)) {
      errors.baseHourlyRateUsd = 'Please enter a valid numeric hourly rate.';
    } else if (parsedRate <= 0) {
      errors.baseHourlyRateUsd = 'Hourly rate must be greater than $0.';
    } else if (parsedRate > 10_000) {
      errors.baseHourlyRateUsd = 'Hourly rate cannot exceed $10,000/hr.';
    }

    if (hoursPerDayInput.trim() === '' || !Number.isFinite(parsedHoursPerDay)) {
      errors.productiveHoursPerDay = 'Please enter a valid number of hours per day.';
    } else if (parsedHoursPerDay < 1 || parsedHoursPerDay > 24) {
      errors.productiveHoursPerDay = 'Productive hours per day must be between 1 and 24.';
    }

    if (
      daysPerWeekInput.trim() === '' ||
      !Number.isFinite(parsedDaysPerWeek) ||
      !Number.isInteger(parsedDaysPerWeek)
    ) {
      errors.workingDaysPerWeek = 'Working days per week must be a whole number.';
    } else if (parsedDaysPerWeek < 1 || parsedDaysPerWeek > 7) {
      errors.workingDaysPerWeek = 'Working days per week must be between 1 and 7.';
    }

    return errors;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings || saving || resetting) return;

    setError(null);
    setSuccess(null);
    setFieldErrors({});

    const clientErrors = validateClientSide();
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      setError('Please fix the highlighted pricing settings before saving.');
      return;
    }

    setSaving(true);
    try {
      const res = await api.put<{
        success: boolean;
        message: string;
        data: AdminPricingSettings;
      }>('/pricing/settings', {
        baseHourlyRateUsd: Math.round(parsedRate * 100) / 100,
        baseCurrency: 'USD',
        productiveHoursPerDay: parsedHoursPerDay,
        workingDaysPerWeek: parsedDaysPerWeek,
      });

      syncFormFromSettings(res.data);
      setSuccess(res.message || 'Pricing configuration saved.');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      } else {
        setError(err instanceof Error ? err.message : 'Failed to update pricing settings.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmReset = async () => {
    if (resetting || saving) return;
    setResetting(true);
    setError(null);
    setSuccess(null);
    setFieldErrors({});

    try {
      const res = await api.post<{
        success: boolean;
        message: string;
        data: AdminPricingSettings;
      }>('/pricing/settings/reset', {});

      syncFormFromSettings(res.data);
      setConfirmResetOpen(false);
      setSuccess(res.message || 'Default pricing configuration restored.');
    } catch (err) {
      setConfirmResetOpen(false);
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError(err instanceof Error ? err.message : 'Failed to restore default pricing settings.');
      }
    } finally {
      setResetting(false);
    }
  };

  if (loading || !settings) {
    return (
      <div className="flex min-h-[320px] items-center justify-center">
        <LoadingSpinner label="Loading pricing configuration..." />
      </div>
    );
  }

  const previewRate = Number.isFinite(parsedRate) && parsedRate > 0 ? parsedRate : settings.baseHourlyRateUsd;
  const previewHoursPerDay =
    Number.isFinite(parsedHoursPerDay) && parsedHoursPerDay >= 1 && parsedHoursPerDay <= 24
      ? parsedHoursPerDay
      : settings.productiveHoursPerDay;
  const previewDaysPerWeek =
    Number.isFinite(parsedDaysPerWeek) && parsedDaysPerWeek >= 1 && parsedDaysPerWeek <= 7
      ? parsedDaysPerWeek
      : settings.workingDaysPerWeek;

  const weeklyCapacityHours = settings.productiveHoursPerDay * settings.workingDaysPerWeek;
  const modifiedByLabel = settings.lastUpdatedBy?.email
    ? `${settings.lastUpdatedBy.name || 'Admin'} (${settings.lastUpdatedBy.email})`
    : settings.lastUpdatedBy?.name || 'System Default';

  return (
    <div className="space-y-6">
      {/* Header & Breadcrumb */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-1.5 font-mono text-xs text-sky-400">
            <Settings className="h-3.5 w-3.5" />
            <span>Settings</span>
            <span className="text-slate-600">/</span>
            <span>Pricing Configuration</span>
          </div>
          <h1 className="mt-1 text-2xl font-bold text-white">Pricing Configuration</h1>
          <p className="mt-0.5 text-sm text-slate-400">
            Manage the global development hourly rate and delivery capacity used across all public
            project estimators.
          </p>
        </div>

        <Link
          href="/admin/pricing"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-sky-500/40 hover:text-sky-300"
        >
          <span>Regional Discounts &amp; Effort Catalog</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Active Rate & Audit Status Strip */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card variant="admin" padding="lg" className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
              Current Active Rate
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
              <ShieldCheck className="h-3 w-3" />
              Live Source of Truth
            </span>
          </div>
          <div className="flex items-baseline gap-2 pt-1">
            <span
              data-testid="active-hourly-rate-display"
              className="font-mono text-3xl font-bold text-white tabular-nums"
            >
              {formatUsd(settings.baseHourlyRateUsd)}
            </span>
            <span className="font-mono text-xs text-slate-400">/ hour ({settings.baseCurrency})</span>
          </div>
          <p className="text-xs text-slate-400">
            Applied dynamically to all new USD &amp; regional currency estimates.
          </p>
        </Card>

        <Card variant="admin" padding="lg" className="space-y-1.5">
          <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
            Delivery Schedule Capacity
          </span>
          <div className="flex items-baseline gap-2 pt-1">
            <span className="font-mono text-3xl font-bold text-sky-400 tabular-nums">
              {weeklyCapacityHours}h
            </span>
            <span className="font-mono text-xs text-slate-400">/ week</span>
          </div>
          <p className="font-mono text-xs text-slate-400">
            {settings.productiveHoursPerDay} productive hrs/day · {settings.workingDaysPerWeek}{' '}
            working days/week
          </p>
        </Card>

        <Card variant="admin" padding="lg" className="space-y-2">
          <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
            Last Modified Audit
          </span>
          <div className="space-y-1.5 pt-0.5 text-xs">
            <div className="flex items-center gap-2 text-slate-200">
              <Clock className="h-3.5 w-3.5 shrink-0 text-sky-400" />
              <span className="font-mono">
                {formatUtcTimestamp(settings.pricingSettingsUpdatedAt || settings.updatedAt)}
              </span>
            </div>
            <div className="flex items-center gap-2 text-slate-300">
              <UserCheck className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
              <span className="truncate font-mono" title={modifiedByLabel}>
                {modifiedByLabel}
              </span>
            </div>
          </div>
        </Card>
      </div>

      <ErrorMessage message={error} fieldErrors={fieldErrors} onClose={() => setError(null)} />
      <SuccessMessage message={success} onClose={() => setSuccess(null)} />

      {/* Main 2-Column Configuration Form & Live Impact Preview */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Pricing Settings Form */}
        <form onSubmit={handleSave} className="space-y-6 lg:col-span-7" noValidate>
          <Card variant="admin" padding="lg" className="space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h2 className="text-base font-semibold text-white">
                  Global Hourly Rate &amp; Work Schedule
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  Changes persist immediately to MongoDB and recalculate all new public estimates
                  without code edits or redeployments.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Base Hourly Rate with explicit $ USD indicator */}
              <div className="w-full space-y-1.5">
                <label
                  htmlFor="base-hourly-rate-input"
                  className="block text-xs font-medium tracking-wide text-slate-300"
                >
                  Base Hourly Rate
                  <span className="ml-1 text-rose-400">*</span>
                </label>
                <div className="relative flex items-center">
                  <span className="pointer-events-none absolute left-3 inline-flex items-center text-sm font-semibold text-emerald-400">
                    <DollarSign className="h-4 w-4" />
                  </span>
                  <input
                    id="base-hourly-rate-input"
                    type="number"
                    min={0.01}
                    max={10000}
                    step="0.5"
                    required
                    value={hourlyRateInput}
                    disabled={saving || resetting}
                    onChange={(e) => {
                      setHourlyRateInput(e.target.value);
                      setFieldErrors((prev) => ({ ...prev, baseHourlyRateUsd: '' }));
                    }}
                    className={`w-full rounded-lg border bg-slate-950/75 py-2 pr-20 pl-8 font-mono text-sm font-semibold text-slate-100 placeholder-slate-500 transition focus:outline-none focus:ring-2 ${
                      fieldErrors.baseHourlyRateUsd
                        ? 'border-rose-500/80 focus:border-rose-400 focus:ring-rose-500/25'
                        : 'border-slate-700/80 focus:border-sky-400 focus:ring-sky-500/25'
                    }`}
                  />
                  <span className="pointer-events-none absolute right-2.5 rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-[11px] font-semibold text-sky-400">
                    USD / hr
                  </span>
                </div>
                {fieldErrors.baseHourlyRateUsd ? (
                  <p className="text-xs font-medium text-rose-400" role="alert">
                    {fieldErrors.baseHourlyRateUsd}
                  </p>
                ) : (
                  <p className="text-xs text-slate-400">
                    Default: ${settings.defaults.baseHourlyRateUsd}/hr. Must be greater than $0.
                  </p>
                )}
              </div>

              {/* Base Currency (Fixed USD) */}
              <div className="w-full space-y-1.5">
                <label className="block text-xs font-medium tracking-wide text-slate-300">
                  Base Currency
                </label>
                <div className="flex h-[38px] items-center justify-between rounded-lg border border-slate-800 bg-slate-950/50 px-3 font-mono text-sm text-slate-200">
                  <span className="font-semibold">USD ($)</span>
                  <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] text-slate-400">
                    Fixed Base
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  Regional currencies convert automatically after USD calculation.
                </p>
              </div>

              {/* Productive Hours per Day */}
              <Input
                id="productive-hours-input"
                label="Productive Hours per Day"
                type="number"
                min={1}
                max={24}
                step={0.5}
                required
                value={hoursPerDayInput}
                disabled={saving || resetting}
                error={fieldErrors.productiveHoursPerDay}
                helperText={`Default: ${settings.defaults.productiveHoursPerDay} hrs/day. Used to estimate working days.`}
                onChange={(e) => {
                  setHoursPerDayInput(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, productiveHoursPerDay: '' }));
                }}
              />

              {/* Working Days per Week */}
              <Input
                id="working-days-input"
                label="Working Days per Week"
                type="number"
                min={1}
                max={7}
                step={1}
                required
                value={daysPerWeekInput}
                disabled={saving || resetting}
                error={fieldErrors.workingDaysPerWeek}
                helperText={`Default: ${settings.defaults.workingDaysPerWeek} days/week. Used to estimate project weeks.`}
                onChange={(e) => {
                  setDaysPerWeekInput(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, workingDaysPerWeek: '' }));
                }}
              />
            </div>

            {/* Immutability & Business Rules Callout */}
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 text-xs text-slate-300 space-y-1.5">
              <p className="font-mono text-[11px] font-semibold text-sky-400">
                Pricing Engine Guarantees
              </p>
              <ul className="list-disc space-y-1 pl-4 text-slate-400">
                <li>
                  Updating the hourly rate <strong className="text-slate-200">never alters</strong>{' '}
                  estimated development hours in the catalog.
                </li>
                <li>
                  Regional currency conversion (EGP, AED, SAR, QAR, KWD, BHD, OMR) and Egypt
                  regional discounts run automatically after the USD price is calculated.
                </li>
                <li>
                  Previously submitted client quotations keep their original hourly rate and locked
                  pricing snapshot permanently.
                </li>
              </ul>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">
              <Button
                type="button"
                variant="secondary"
                size="md"
                disabled={saving || resetting || isAlreadyDefault}
                onClick={() => setConfirmResetOpen(true)}
                leftIcon={<RotateCcw className="h-4 w-4" />}
              >
                Reset to Default
              </Button>

              <Button
                type="submit"
                variant="primary"
                size="md"
                disabled={resetting || !isDirty}
                isLoading={saving}
                loadingText="Saving Changes..."
                leftIcon={<Save className="h-4 w-4" />}
              >
                Save Changes
              </Button>
            </div>
          </Card>
        </form>

        {/* Right: Live Formula & Estimate Impact Preview */}
        <div className="space-y-6 lg:col-span-5">
          <Card variant="admin" padding="lg" className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-sky-400">
              <Calculator className="h-4 w-4" />
              Dynamic Pricing Formula Preview
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3.5 font-mono text-xs text-slate-200 space-y-1">
              <p className="text-[11px] text-slate-400">Active Calculation Formula</p>
              <p className="font-semibold text-emerald-400">
                Project Price (USD) = Estimated Hours × {formatUsd(previewRate)}/hr
              </p>
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-800">
              <table className="w-full text-left font-mono text-xs">
                <thead className="bg-slate-950/80 text-[10px] uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-3 py-2.5">Est. Hours</th>
                    <th className="px-3 py-2.5">Timeline</th>
                    <th className="px-3 py-2.5 text-right">USD Price</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80 bg-slate-950/40">
                  {SAMPLE_EFFORT_HOURS.map((hours) => {
                    const days = Math.ceil(hours / previewHoursPerDay - 1e-9);
                    const weeks = Math.round((days / previewDaysPerWeek) * 10) / 10;
                    const usdTotal = Math.round(hours * previewRate * 100) / 100;
                    return (
                      <tr key={hours}>
                        <td className="px-3 py-2.5 font-semibold text-slate-200">{hours} hrs</td>
                        <td className="px-3 py-2.5 text-slate-400">
                          {days}d ({weeks}w)
                        </td>
                        <td className="px-3 py-2.5 text-right font-semibold text-sky-400">
                          {formatUsd(usdTotal)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/50 px-3 py-2.5 text-xs text-slate-400">
              <Calendar className="h-4 w-4 shrink-0 text-sky-400" />
              <span>
                Default installation baseline:{' '}
                <strong className="font-mono text-slate-200">
                  ${settings.defaults.baseHourlyRateUsd}/hr ·{' '}
                  {settings.defaults.productiveHoursPerDay}h/day ·{' '}
                  {settings.defaults.workingDaysPerWeek}d/wk
                </strong>
              </span>
            </div>
          </Card>
        </div>
      </div>

      {/* Confirmation Modal before restoring defaults */}
      <Modal
        isOpen={confirmResetOpen}
        onClose={() => {
          if (!resetting) setConfirmResetOpen(false);
        }}
        title="Restore Default Pricing Settings?"
        subtitle="Please confirm before resetting the global pricing configuration."
        size="sm"
        preventClose={resetting}
        footer={
          <>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={resetting}
              onClick={() => setConfirmResetOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              size="sm"
              isLoading={resetting}
              loadingText="Restoring..."
              onClick={() => void handleConfirmReset()}
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
            >
              Confirm Reset to Default
            </Button>
          </>
        }
      >
        <div className="space-y-4 text-sm text-slate-300">
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <p>
              This will immediately replace your active hourly rate (
              <strong>{formatUsd(settings.baseHourlyRateUsd)}/hr</strong>) and schedule settings
              with the default configuration for all new public project estimates.
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 font-mono text-xs space-y-1.5">
            <div className="flex justify-between">
              <span className="text-slate-400">Base Hourly Rate:</span>
              <span className="font-semibold text-white">
                ${settings.defaults.baseHourlyRateUsd} USD
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Base Currency:</span>
              <span className="font-semibold text-white">{settings.defaults.baseCurrency}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Productive Hours / Day:</span>
              <span className="font-semibold text-white">
                {settings.defaults.productiveHoursPerDay} hrs
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Working Days / Week:</span>
              <span className="font-semibold text-white">
                {settings.defaults.workingDaysPerWeek} days
              </span>
            </div>
          </div>

          <p className="text-xs text-slate-400">
            Existing submitted client quotations will not be modified and will retain their locked
            pricing snapshots.
          </p>
        </div>
      </Modal>
    </div>
  );
};

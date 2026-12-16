'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  FolderKanban,
  Briefcase,
  Cpu,
  GraduationCap,
  MessageSquareQuote,
  Handshake,
  FileSpreadsheet,
  Mail,
  Palette,
  SwatchBook,
  ArrowUpRight,
  Eye,
  EyeOff,
  Sparkles,
} from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import { api } from '../../services/api';
import { ContactMessageItem } from '../../types';
import { Card, ErrorMessage, SuccessMessage } from '../ui';

interface OverviewStat {
  label: string;
  value: number;
  subtitle: string;
  badgeText: string;
  badgeTone: 'primary' | 'muted' | 'danger' | 'success';
  to: string;
  actionLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const AdminOverview: React.FC = () => {
  const { data, syncConfigFromAdmin } = usePortfolio();
  const [unreadCount, setUnreadCount] = useState(0);
  const [totalMessages, setTotalMessages] = useState(0);
  const [pendingQuotes, setPendingQuotes] = useState(0);
  const [totalQuotes, setTotalQuotes] = useState(0);
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<{ success: boolean; data: ContactMessageItem[] }>('/contact/messages')
      .then((res) => {
        const list = res.data || [];
        setTotalMessages(list.length);
        setUnreadCount(list.filter((m) => !m.read).length);
      })
      .catch(() => {
        // Ignore non-critical stat error
      });

    api
      .get<{
        success: boolean;
        counts?: { total: number; pending: number };
      }>('/quotations')
      .then((res) => {
        setTotalQuotes(res.counts?.total ?? 0);
        setPendingQuotes(res.counts?.pending ?? 0);
      })
      .catch(() => {
        // Ignore non-critical stat error
      });
  }, []);

  const toggleSection = async (key: keyof typeof data.config.visibleSections, checked: boolean) => {
    if (isUpdating) return;
    setIsUpdating(true);
    setError(null);
    try {
      const updatedPayload = {
        ...data.config,
        visibleSections: {
          ...data.config.visibleSections,
          [key]: checked,
        },
      };
      const res = await api.put<{ success: boolean; data: typeof data.config }>(
        '/config',
        updatedPayload
      );
      syncConfigFromAdmin(res.data);
      setSuccess(`Section "${key}" is now ${checked ? 'visible' : 'hidden'} on the portfolio.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update section visibility.');
    } finally {
      setIsUpdating(false);
    }
  };

  const totalSkillsCount = data.skills.reduce((acc, group) => acc + group.skills.length, 0);
  const visibleMap = data.config.visibleSections;

  const sectionItems = [
    { key: 'experience' as const, name: 'Experience', command: './experience', icon: Briefcase },
    { key: 'projects' as const, name: 'Projects', command: './projects', icon: FolderKanban },
    { key: 'skills' as const, name: 'Skills', command: './skills', icon: Cpu },
    { key: 'education' as const, name: 'Education', command: './education', icon: GraduationCap },
    {
      key: 'testimonials' as const,
      name: 'Testimonials',
      command: './testimonials',
      icon: MessageSquareQuote,
    },
    { key: 'quote' as const, name: 'Freelance', command: './freelance', icon: Handshake },
    { key: 'contact' as const, name: 'Contact', command: './contact', icon: Mail },
  ];

  const activeSectionsCount = sectionItems.filter((s) => visibleMap[s.key]).length;

  const stats: OverviewStat[] = [
    {
      label: 'Projects',
      value: data.projects.length,
      subtitle: 'Portfolio case studies & demos',
      badgeText: visibleMap.projects ? 'Visible' : 'Hidden',
      badgeTone: visibleMap.projects ? 'primary' : 'muted',
      to: '/admin/projects',
      actionLabel: 'Manage projects',
      icon: FolderKanban,
    },
    {
      label: 'Experience',
      value: data.experiences.length,
      subtitle: 'Career roles, timelines & highlights',
      badgeText: visibleMap.experience ? 'Visible' : 'Hidden',
      badgeTone: visibleMap.experience ? 'primary' : 'muted',
      to: '/admin/experience',
      actionLabel: 'Manage timeline',
      icon: Briefcase,
    },
    {
      label: 'Skill Groups',
      value: data.skills.length,
      subtitle: `${totalSkillsCount} individual ${totalSkillsCount === 1 ? 'skill' : 'skills'} tagged`,
      badgeText: visibleMap.skills ? 'Visible' : 'Hidden',
      badgeTone: visibleMap.skills ? 'primary' : 'muted',
      to: '/admin/skills',
      actionLabel: 'Manage skills',
      icon: Cpu,
    },
    {
      label: 'Education',
      value: data.education.length,
      subtitle: 'Degrees, institutions & credentials',
      badgeText: visibleMap.education ? 'Visible' : 'Hidden',
      badgeTone: visibleMap.education ? 'primary' : 'muted',
      to: '/admin/education',
      actionLabel: 'Manage credentials',
      icon: GraduationCap,
    },
    {
      label: 'Testimonials',
      value: data.testimonials.length,
      subtitle: 'Client recommendations & feedback',
      badgeText: visibleMap.testimonials ? 'Visible' : 'Hidden',
      badgeTone: visibleMap.testimonials ? 'primary' : 'muted',
      to: '/admin/testimonials',
      actionLabel: 'Manage feedback',
      icon: MessageSquareQuote,
    },
    {
      label: 'Client Freelance',
      value: pendingQuotes,
      subtitle: `${totalQuotes} total ${totalQuotes === 1 ? 'request' : 'requests'} · freelance portal`,
      badgeText: pendingQuotes > 0 ? `${pendingQuotes} Pending` : 'All reviewed',
      badgeTone: pendingQuotes > 0 ? 'danger' : 'success',
      to: '/admin/quotations',
      actionLabel: 'Review freelance',
      icon: FileSpreadsheet,
    },
    {
      label: 'Unread Messages',
      value: unreadCount,
      subtitle: `${totalMessages} total ${totalMessages === 1 ? 'message' : 'messages'} in inbox`,
      badgeText: unreadCount > 0 ? `${unreadCount} New` : 'All caught up',
      badgeTone: unreadCount > 0 ? 'danger' : 'success',
      to: '/admin/contact',
      actionLabel: 'Open inbox',
      icon: Mail,
    },
  ];

  const getBadgeClasses = (tone: OverviewStat['badgeTone']) => {
    switch (tone) {
      case 'danger':
        return 'admin-overview-badge-danger';
      case 'success':
        return 'admin-overview-badge-success';
      case 'muted':
        return 'admin-overview-badge-muted';
      default:
        return 'admin-overview-badge-primary';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">CMS Overview</h1>
          <p className="mt-0.5 text-sm text-slate-400">
            Manage portfolio content, section visibility, and live terminal customization.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/themes"
            className="admin-live-site-link inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 transition"
          >
            <SwatchBook className="h-4 w-4 text-sky-400" />
            Dashboard Themes
          </Link>
          <Link
            href="/admin/appearance"
            className="inline-flex items-center gap-2 rounded-xl border border-sky-400/35 bg-sky-500/15 px-3.5 py-2 text-xs font-semibold text-sky-300 transition hover:bg-sky-500/25"
          >
            <Palette className="h-4 w-4" />
            Customize Terminal
          </Link>
        </div>
      </div>

      <ErrorMessage message={error} onClose={() => setError(null)} />
      <SuccessMessage message={success} onClose={() => setSuccess(null)} />

      {/* Overview Stats Grid */}
      <div className="grid grid-flow-row grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map(({ label, value, subtitle, badgeText, badgeTone, to, actionLabel, icon: Icon }) => (
          <Link key={label} href={to} className="group block h-full focus:outline-none">
            <Card
              variant="admin"
              padding="none"
              className="admin-overview-card relative flex h-full flex-col justify-between overflow-hidden transition-all duration-200"
            >
              {/* Subtle top theme accent stripe */}
              <div className="admin-overview-accent-bar h-1 w-full opacity-75 transition-opacity duration-200 group-hover:opacity-100" />

              <div className="flex flex-1 flex-col p-5">
                {/* Header: Icon + Status Pill */}
                <div className="flex items-start justify-between gap-3">
                  <span className="admin-overview-icon flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105">
                    <Icon className="h-5 w-5" />
                  </span>

                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-wide ${getBadgeClasses(badgeTone)}`}
                  >
                    {badgeTone === 'danger' && (
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />
                    )}
                    {badgeTone === 'primary' && <Eye className="h-3 w-3" />}
                    {badgeTone === 'muted' && <EyeOff className="h-3 w-3" />}
                    {badgeText}
                  </span>
                </div>

                {/* Metric & Description */}
                <div className="mt-5">
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-mono text-3xl font-bold tracking-tight text-white tabular-nums">
                      {value}
                    </span>
                    <span className="text-sm font-semibold text-slate-200">{label}</span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{subtitle}</p>
                </div>

                {/* Footer Action Link */}
                <div className="mt-5 flex items-center justify-between border-t border-slate-800/80 pt-3.5 text-xs font-medium">
                  <span className="text-slate-400 transition-colors group-hover:text-sky-400">
                    {actionLabel}
                  </span>
                  <span className="admin-overview-arrow flex h-6 w-6 items-center justify-center rounded-lg transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </div>
            </Card>
          </Link>
        ))}
      </div>

      {/* Quick Section Visibility Toggles */}
      <Card variant="admin" padding="lg" className="space-y-5">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold text-white">
              <Sparkles className="h-4 w-4 text-sky-400" />
              Quick Section Visibility
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Hidden sections are automatically removed from the floating dock and terminal commands.
            </p>
          </div>
          <span className="admin-overview-badge-primary inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] font-semibold">
            {activeSectionsCount} / {sectionItems.length} Active
          </span>
        </div>

        <div className="grid grid-flow-row grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {sectionItems.map(({ key, name, command, icon: Icon }) => {
            const isVisible = visibleMap[key];
            return (
              <label
                key={key}
                className={`admin-overview-visibility-item flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/50 px-3.5 py-3 transition-all ${
                  isUpdating ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors ${
                      isVisible ? 'admin-overview-icon' : 'admin-overview-icon-muted'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-200">{name}</p>
                    <p className="truncate font-mono text-[11px] text-slate-400">{command}</p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-label={`Toggle ${name} visibility`}
                  aria-checked={isVisible}
                  disabled={isUpdating}
                  onClick={() => !isUpdating && toggleSection(key, !isVisible)}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                    isVisible ? 'bg-sky-500' : 'bg-slate-700'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                      isVisible ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </label>
            );
          })}
        </div>
      </Card>
    </div>
  );
};

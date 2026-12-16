'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  User,
  FolderKanban,
  Briefcase,
  Cpu,
  GraduationCap,
  MessageSquareQuote,
  BadgeDollarSign,
  FileSpreadsheet,
  Mail,
  Palette,
  SwatchBook,
  Globe,
  LogOut,
  ExternalLink,
  Terminal,
  Menu,
  X,
  SlidersHorizontal,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../ui';

const NAV_ITEMS = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/about', label: 'About', icon: User },
  { to: '/admin/projects', label: 'Projects', icon: FolderKanban },
  { to: '/admin/experience', label: 'Experience', icon: Briefcase },
  { to: '/admin/skills', label: 'Skills', icon: Cpu },
  { to: '/admin/education', label: 'Education', icon: GraduationCap },
  { to: '/admin/testimonials', label: 'Testimonials', icon: MessageSquareQuote },
  { to: '/admin/pricing', label: 'Pricing Engine', icon: BadgeDollarSign },
  { to: '/admin/quotations', label: 'Client Freelance', icon: FileSpreadsheet },
  { to: '/admin/contact', label: 'Contact & Inbox', icon: Mail },
];

const SETTINGS_NAV_ITEMS = [
  { to: '/admin/settings/pricing', label: 'Pricing Configuration', icon: SlidersHorizontal },
  { to: '/admin/appearance', label: 'Portfolio Style', icon: Palette },
  { to: '/admin/themes', label: 'Themes', icon: SwatchBook },
  { to: '/admin/seo', label: 'SEO & Meta', icon: Globe },
];

export const AdminLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await logout();
      router.replace('/admin/login');
    } finally {
      setIsLoggingOut(false);
    }
  };

  const sidebarContent = (
    <div className="admin-sidebar-surface flex h-full flex-col border-r border-slate-800/90 bg-slate-950/95">
      <div className="flex h-14 items-center justify-between border-b border-slate-800/90 px-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400 ring-1 ring-sky-400/30">
            <Terminal className="h-4 w-4" />
          </span>
          <div>
            <p className="font-mono text-sm font-bold text-white">Terminal CMS</p>
            <p className="font-mono text-[10px] text-slate-400">JWT Protected Admin</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1 text-slate-400 hover:bg-white/10 lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => {
          const isActive = end ? pathname === to : pathname === to || pathname.startsWith(`${to}/`);
          return (
            <Link
              key={to}
              href={to}
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                isActive ? 'admin-nav-link-active' : 'admin-nav-link'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </Link>
          );
        })}

        <div className="pt-4 pb-1 px-3">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-slate-500">
            Settings
          </p>
        </div>

        {SETTINGS_NAV_ITEMS.map(({ to, label, icon: Icon }) => {
          const isActive = pathname === to || pathname.startsWith(`${to}/`);
          return (
            <Link
              key={to}
              href={to}
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                isActive ? 'admin-nav-link-active' : 'admin-nav-link'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="space-y-3 border-t border-slate-800/90 p-3.5">
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2">
          <p className="truncate text-xs font-semibold text-white">{user?.name || 'Admin'}</p>
          <p className="truncate font-mono text-[11px] text-slate-400">{user?.email}</p>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/" className="flex-1">
            <Button
              variant="secondary"
              size="sm"
              className="w-full"
              leftIcon={<ExternalLink className="h-3.5 w-3.5" />}
            >
              Portfolio
            </Button>
          </Link>
          <Button
            variant="danger"
            size="sm"
            isLoading={isLoggingOut}
            onClick={handleLogout}
            leftIcon={<LogOut className="h-3.5 w-3.5" />}
          >
            Exit
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="admin-shell flex h-screen overflow-hidden bg-slate-950 text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden h-full w-64 shrink-0 lg:block">{sidebarContent}</aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="relative z-10 h-full w-64">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="admin-header-surface z-20 flex h-14 shrink-0 items-center justify-between border-b border-slate-800/90 bg-slate-950/90 px-4 backdrop-blur-xl sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-slate-800 p-1.5 text-slate-300 hover:bg-slate-900 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <span className="font-mono text-xs text-slate-400">
              root@cms-panel:<span className="text-sky-400">~/dashboard</span>$
            </span>
          </div>

          <Link
            href="/"
            className="admin-live-site-link inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition"
          >
            <span>View Live Site</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </header>

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

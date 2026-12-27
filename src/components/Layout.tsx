import React, { useState } from 'react';
import {
  Activity,
  BarChart3,
  BookOpenCheck,
  BriefcaseBusiness,
  CalendarDays,
  Code2,
  MoreHorizontal,
  Repeat,
  Settings,
  Timer,
  X,
} from 'lucide-react';
import type { NavTab } from '../types';
import { useApp } from '../context/AppContext';
import { formatShortDate } from '../utils/dates';
import { groupRevisionsByBucket } from '../utils/spacedRepetition';

interface NavItem {
  id: NavTab;
  label: string;
  shortLabel: string;
  icon: React.FC<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'today', label: 'Today', shortLabel: 'Today', icon: Timer },
  { id: 'calendar', label: 'Calendar', shortLabel: 'Calendar', icon: CalendarDays },
  { id: 'coding', label: 'Coding Log', shortLabel: 'Coding', icon: Code2 },
  { id: 'revisions', label: 'Revisions', shortLabel: 'Revise', icon: Repeat },
  { id: 'topics', label: 'Topics & Defense', shortLabel: 'Defense', icon: BookOpenCheck },
  { id: 'feedback', label: 'Feedback & Jobs', shortLabel: 'Vault', icon: BriefcaseBusiness },
  { id: 'analytics', label: 'Analytics', shortLabel: 'Stats', icon: BarChart3 },
  { id: 'settings', label: 'Settings & Backup', shortLabel: 'Settings', icon: Settings },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const { activeTab, setActiveTab, state, todayISO, toast, syncStatus, cloudUser } = useApp();
  const [moreOpen, setMoreOpen] = useState(false);

  const syncDot =
    syncStatus === 'synced'
      ? 'bg-emerald-500'
      : syncStatus === 'syncing'
        ? 'bg-sky-500 animate-pulse'
        : syncStatus === 'error'
          ? 'bg-rose-500'
          : syncStatus === 'offline' || syncStatus === 'signed_out'
            ? 'bg-amber-500'
            : 'bg-slate-300';
  const syncLabel = cloudUser
    ? syncStatus === 'synced'
      ? 'Cloud Synced'
      : syncStatus === 'syncing'
        ? 'Syncing…'
        : syncStatus === 'offline'
          ? 'Offline'
          : syncStatus === 'error'
            ? 'Sync Error'
            : 'Connected'
    : 'Local-First';

  const buckets = groupRevisionsByBucket(state.revisionItems, todayISO);
  const dueCount = buckets.overdue.length + buckets.today.length;

  const mobilePrimary = NAV_ITEMS.slice(0, 4);
  const mobileMore = NAV_ITEMS.slice(4);
  const isMoreActive = mobileMore.some((i) => i.id === activeTab);
  const activeMeta = NAV_ITEMS.find((i) => i.id === activeTab);

  const handleNav = (tab: NavTab) => {
    setActiveTab(tab);
    setMoreOpen(false);
  };

  return (
    <div className="flex min-h-screen bg-[#f4f7fb] text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200 bg-white">
        <div className="flex items-center gap-3 px-5 py-5 border-b border-slate-100">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 border border-sky-200 text-sky-600">
            <Activity className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="text-base font-bold tracking-tight text-slate-900">PrepPulse</div>
            <div className="text-[11px] text-slate-500 truncate">9:30 PM Study OS</div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const badge = item.id === 'revisions' && dueCount > 0 ? dueCount : 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`w-full flex items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-sky-50 text-sky-700 border border-sky-200'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-transparent'
                }`}
              >
                <span className="flex items-center gap-3 truncate">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {badge > 0 && (
                  <span className="rounded-full bg-violet-100 border border-violet-200 px-2 py-0.5 text-[11px] font-semibold text-violet-700 tabular-nums">
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-3.5 text-[11px] text-slate-500 space-y-1">
          <div className="flex items-center justify-between">
            <span>Track</span>
            <span className="font-semibold text-slate-800">{state.settings.dsaLanguage}</span>
          </div>
          <div className="flex items-center justify-between">
            <span>Sync</span>
            <button
              type="button"
              onClick={() => handleNav('settings')}
              className="inline-flex items-center gap-1.5 font-semibold text-slate-800 hover:text-sky-700 cursor-pointer"
            >
              <span className={`h-2 w-2 rounded-full ${syncDot}`} />
              {syncLabel}
            </button>
          </div>
          <div className="flex items-center justify-between">
            <span>Start Date</span>
            <span className="font-semibold text-slate-800 tabular-nums">
              {formatShortDate(state.settings.startDate)}
            </span>
          </div>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Mobile Header */}
        <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 border border-sky-200 text-sky-600 shrink-0">
              <Activity className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-900 leading-tight">PrepPulse</div>
              <div className="text-[11px] text-slate-500 truncate leading-tight">
                {activeMeta?.label}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {dueCount > 0 && (
              <button
                type="button"
                onClick={() => handleNav('revisions')}
                className="rounded-full bg-violet-50 border border-violet-200 px-2.5 py-1 text-[11px] font-semibold text-violet-700 tabular-nums"
              >
                {dueCount} due
              </button>
            )}
            <span className="rounded-full bg-slate-100 border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-700">
              {state.settings.dsaLanguage}
            </span>
          </div>
        </header>

        <main className="flex-1 px-4 py-5 pb-24 sm:px-6 lg:px-8 lg:py-7 lg:pb-10 max-w-6xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur px-2 pb-[env(safe-area-inset-bottom)]">
        <div className="grid grid-cols-5">
          {mobilePrimary.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const badge = item.id === 'revisions' && dueCount > 0 ? dueCount : 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`relative flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-medium transition-colors ${
                  active ? 'text-sky-600' : 'text-slate-500'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{item.shortLabel}</span>
                {badge > 0 && (
                  <span className="absolute top-1.5 right-3 flex h-4 min-w-4 items-center justify-center rounded-full bg-violet-600 px-1 text-[10px] font-bold text-white tabular-nums">
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            className={`flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-medium transition-colors ${
              isMoreActive || moreOpen ? 'text-sky-600' : 'text-slate-500'
            }`}
          >
            <MoreHorizontal className="h-5 w-5" />
            <span>More</span>
          </button>
        </div>
      </nav>

      {/* Mobile More Drawer */}
      {moreOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex items-end bg-slate-900/35 backdrop-blur-[2px]"
          onClick={() => setMoreOpen(false)}
        >
          <div
            className="w-full rounded-t-3xl border-t border-slate-200 bg-white p-5 pb-8 space-y-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">More Views</h3>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {mobileMore.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    className={`flex items-center gap-3 rounded-xl border px-3.5 py-3 text-sm font-medium ${
                      active
                        ? 'bg-sky-50 border-sky-200 text-sky-700'
                        : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-4 right-4 z-[60] max-w-xs">
          <div
            className={`rounded-xl border px-4 py-2.5 text-xs font-medium shadow-lg backdrop-blur ${
              toast.tone === 'warn'
                ? 'border-amber-200 bg-amber-50 text-amber-900'
                : toast.tone === 'info'
                  ? 'border-slate-200 bg-white text-slate-800'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-900'
            }`}
          >
            {toast.message}
          </div>
        </div>
      )}
    </div>
  );
}

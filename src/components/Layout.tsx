import React, { useState } from 'react';
import {
  LayoutDashboard,
  Target,
  PieChart,
  ShieldCheck,
  Tag,
  SlidersHorizontal,
  User,
  Menu,
  X,
  LogOut,
  Eye,
  EyeOff,
  Sparkles,
} from 'lucide-react';
import type { NavRoute, UserProfile } from '../types/arthly';
import { isSupabaseConfigured } from '../lib/storage';

interface LayoutProps {
  route: NavRoute;
  onNavigate: (r: NavRoute) => void;
  profile: UserProfile;
  onToggleMask: () => void;
  onLogout: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{ id: NavRoute; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'goals', label: 'My Goals', icon: Target },
  { id: 'allocation', label: 'Allocation Planner', icon: PieChart },
  { id: 'protector', label: 'Goal Protector', icon: ShieldCheck },
  { id: 'deals', label: 'Deal Hunter', icon: Tag },
  { id: 'simulator', label: 'What-If Simulator', icon: SlidersHorizontal },
  { id: 'profile', label: 'Profile', icon: User },
];

export const Layout: React.FC<LayoutProps> = ({
  route,
  onNavigate,
  profile,
  onToggleMask,
  onLogout,
  children,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const initials = profile.name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const renderNavContent = () => (
    <div className="flex h-full flex-col justify-between p-5">
      <div>
        {/* Brand */}
        <button
          onClick={() => {
            onNavigate('dashboard');
            setMobileOpen(false);
          }}
          className="flex items-center gap-3 px-2 pb-6 text-left"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FF4FA3] to-[#D90072] text-white shadow-pink">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xl font-extrabold tracking-tight text-ink">Arthly</div>
            <div className="text-[11px] font-medium text-muted">Save First. Buy Paid In Full.</div>
          </div>
        </button>

        {/* Nav Links */}
        <nav className="space-y-1.5" aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = route === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  onNavigate(item.id);
                  setMobileOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition-all ${
                  active
                    ? 'bg-gradient-to-r from-[#FF4FA3] to-[#D90072] text-white shadow-pink'
                    : 'text-ink/75 hover:bg-white hover:text-ink hover:shadow-sm'
                }`}
              >
                <Icon className="h-[18px] w-[18px]" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Profile + Mode indicator */}
      <div className="space-y-3 border-t border-border/80 pt-4">
        <div className="rounded-2xl bg-[#F5F4F7] p-3">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-muted">
            <span>Prototype Mode</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-success">
              <span className="h-1.5 w-1.5 rounded-full bg-success" />
              {isSupabaseConfigured ? 'Supabase' : 'Local DB'}
            </span>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-muted">
            Simulated portfolio math &amp; mock dealer offers. No real transactions or bank links.
          </p>
        </div>

        <div className="flex items-center gap-3 rounded-2xl bg-white p-2.5 shadow-sm">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FCE7F3] text-xs font-extrabold text-primary">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-bold text-ink">{profile.name}</div>
            <div className="truncate text-[11px] text-muted">{profile.city}</div>
          </div>
          <button
            onClick={onLogout}
            title="Log out"
            className="rounded-xl p-2 text-muted transition hover:bg-[#F5F4F7] hover:text-primary"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[264px] border-r border-white/80 bg-[#FAF9FC]/90 backdrop-blur-xl lg:block">
        {renderNavContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-ink/30 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative h-full w-[272px] bg-[#FAF9FC] shadow-2xl">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute right-4 top-4 rounded-xl bg-white p-2 text-ink shadow-sm"
              aria-label="Close navigation"
            >
              <X className="h-4 w-4" />
            </button>
            {renderNavContent()}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="lg:pl-[264px]">
        {/* Topbar */}
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-white/70 bg-canvas/85 px-4 py-3 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-xl bg-white p-2 text-ink shadow-sm lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden items-center gap-2 rounded-full bg-white/90 px-3.5 py-1.5 text-xs font-medium text-muted shadow-sm sm:inline-flex">
              <span className="h-2 w-2 rounded-full bg-primary" />
              Don&apos;t borrow for your next big purchase. Build towards it.
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={onToggleMask}
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-semibold text-ink shadow-sm transition hover:bg-[#FAF9FC]"
            >
              {profile.privacy.hideBalances ? (
                <>
                  <Eye className="h-3.5 w-3.5 text-primary" />
                  <span>Show ₹</span>
                </>
              ) : (
                <>
                  <EyeOff className="h-3.5 w-3.5 text-muted" />
                  <span>Hide ₹</span>
                </>
              )}
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
};

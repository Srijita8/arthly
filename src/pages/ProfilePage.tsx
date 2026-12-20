import React, { useState } from 'react';
import { Bell, CheckCircle2, RotateCcw, Shield, Sliders, User } from 'lucide-react';
import type { Goal, UserProfile } from '../types/arthly';
import { INDIAN_CITIES } from '../data/seed';
import { formatINR } from '../lib/format';

interface ProfilePageProps {
  profile: UserProfile;
  goals: Goal[];
  onSaveProfile: (profile: UserProfile) => void;
  onResetDemo: () => void;
}

export const ProfilePage: React.FC<ProfilePageProps> = ({
  profile,
  goals,
  onSaveProfile,
  onResetDemo,
}) => {
  const [draft, setDraft] = useState<UserProfile>(profile);
  const [savedMsg, setSavedMsg] = useState('');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile(draft);
    setSavedMsg('Profile and financial assumptions saved.');
    setTimeout(() => setSavedMsg(''), 2500);
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink">Profile &amp; Settings</h1>
          <p className="text-sm text-muted">
            Manage personal details, income capacity, financial assumptions, and privacy.
          </p>
        </div>
        <button type="submit" className="arthly-btn-primary px-6 py-2.5 text-sm">
          Save Changes
        </button>
      </div>

      {savedMsg && (
        <div className="flex items-center gap-2 rounded-2xl bg-[#E8F8F1] px-4 py-3 text-xs font-bold text-success">
          <CheckCircle2 className="h-4 w-4" /> {savedMsg}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Personal & Income */}
        <div className="arthly-card space-y-4 p-5 sm:p-6">
          <div className="flex items-center gap-2 text-sm font-extrabold text-ink">
            <User className="h-4 w-4 text-primary" /> Personal &amp; Income Details
          </div>
          <div className="grid gap-3.5 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-bold text-muted">Name</span>
              <input
                type="text"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                className="mt-1 w-full rounded-xl border border-border bg-[#FAF9FC] px-3.5 py-2 text-sm font-semibold outline-none focus:border-primary"
              />
            </label>
            <label className="block">
              <span className="text-xs font-bold text-muted">Age</span>
              <input
                type="number"
                min={18}
                max={75}
                value={draft.age}
                onChange={(e) => setDraft({ ...draft, age: Number(e.target.value) })}
                className="mt-1 w-full rounded-xl border border-border bg-[#FAF9FC] px-3.5 py-2 text-sm font-semibold outline-none focus:border-primary"
              />
            </label>
            <label className="block">
              <span className="text-xs font-bold text-muted">City</span>
              <select
                value={draft.city}
                onChange={(e) => setDraft({ ...draft, city: e.target.value })}
                className="mt-1 w-full rounded-xl border border-border bg-[#FAF9FC] px-3.5 py-2 text-sm font-semibold outline-none focus:border-primary"
              >
                {INDIAN_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-bold text-muted">Monthly Salary (₹)</span>
              <input
                type="number"
                min={0}
                value={draft.monthlySalary}
                onChange={(e) => setDraft({ ...draft, monthlySalary: Number(e.target.value) })}
                className="mt-1 w-full rounded-xl border border-border bg-[#FAF9FC] px-3.5 py-2 text-sm font-semibold outline-none focus:border-primary"
              />
            </label>
            <label className="block">
              <span className="text-xs font-bold text-muted">Current Savings (₹)</span>
              <input
                type="number"
                min={0}
                value={draft.currentSavings}
                onChange={(e) => setDraft({ ...draft, currentSavings: Number(e.target.value) })}
                className="mt-1 w-full rounded-xl border border-border bg-[#FAF9FC] px-3.5 py-2 text-sm font-semibold outline-none focus:border-primary"
              />
            </label>
            <label className="block">
              <span className="text-xs font-bold text-muted">Monthly Capacity (₹)</span>
              <input
                type="number"
                min={0}
                value={draft.monthlyCapacity}
                onChange={(e) => setDraft({ ...draft, monthlyCapacity: Number(e.target.value) })}
                className="mt-1 w-full rounded-xl border border-border bg-[#FAF9FC] px-3.5 py-2 text-sm font-semibold outline-none focus:border-primary"
              />
            </label>
          </div>
          <div className="rounded-xl bg-[#FAF9FC] p-3 text-xs text-muted">
            Active goals tracked: <strong className="text-ink">{goals.length}</strong> · Total
            target value:{' '}
            <strong className="text-ink">
              {formatINR(
                goals.reduce((s, g) => s + g.currentPrice, 0),
                draft.privacy.hideBalances
              )}
            </strong>
          </div>
        </div>

        {/* Financial Assumptions */}
        <div className="arthly-card space-y-4 p-5 sm:p-6">
          <div className="flex items-center gap-2 text-sm font-extrabold text-ink">
            <Sliders className="h-4 w-4 text-primary" /> Financial Assumptions
          </div>
          <div className="grid gap-3.5 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-bold text-muted">Default Inflation (%)</span>
              <input
                type="number"
                step={0.5}
                value={+(draft.assumptions.inflationRate * 100).toFixed(1)}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    assumptions: {
                      ...draft.assumptions,
                      inflationRate: Number(e.target.value) / 100,
                    },
                  })
                }
                className="mt-1 w-full rounded-xl border border-border bg-[#FAF9FC] px-3.5 py-2 text-sm font-semibold outline-none focus:border-primary"
              />
            </label>
            <label className="block">
              <span className="text-xs font-bold text-muted">Safe Bucket Return (%)</span>
              <input
                type="number"
                step={0.5}
                value={+(draft.assumptions.safeReturn * 100).toFixed(1)}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    assumptions: {
                      ...draft.assumptions,
                      safeReturn: Number(e.target.value) / 100,
                    },
                  })
                }
                className="mt-1 w-full rounded-xl border border-border bg-[#FAF9FC] px-3.5 py-2 text-sm font-semibold outline-none focus:border-primary"
              />
            </label>
            <label className="block">
              <span className="text-xs font-bold text-muted">Growth Bucket Return (%)</span>
              <input
                type="number"
                step={0.5}
                value={+(draft.assumptions.growthReturn * 100).toFixed(1)}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    assumptions: {
                      ...draft.assumptions,
                      growthReturn: Number(e.target.value) / 100,
                    },
                  })
                }
                className="mt-1 w-full rounded-xl border border-border bg-[#FAF9FC] px-3.5 py-2 text-sm font-semibold outline-none focus:border-primary"
              />
            </label>
            <label className="block">
              <span className="text-xs font-bold text-muted">Typical Loan Rate (%)</span>
              <input
                type="number"
                step={0.5}
                value={+(draft.assumptions.emiInterestRate * 100).toFixed(1)}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    assumptions: {
                      ...draft.assumptions,
                      emiInterestRate: Number(e.target.value) / 100,
                    },
                  })
                }
                className="mt-1 w-full rounded-xl border border-border bg-[#FAF9FC] px-3.5 py-2 text-sm font-semibold outline-none focus:border-primary"
              />
            </label>
          </div>
          <p className="text-[11px] text-muted">
            Changing these updates projections dynamically across Dashboard, Allocation Planner, and
            EMI vs Arthly. Assumptions are illustrative and never guaranteed.
          </p>
        </div>

        {/* Notifications */}
        <div className="arthly-card space-y-3 p-5 sm:p-6">
          <div className="flex items-center gap-2 text-sm font-extrabold text-ink">
            <Bell className="h-4 w-4 text-primary" /> Notification Preferences
          </div>
          {(
            [
              ['paceAlerts', 'Pace & Goal Gap Alerts'],
              ['marketRiskAlerts', 'Market Risk Check-ins'],
              ['glidepathReminders', '6-Month Glidepath Reminders'],
              ['dealAlerts', 'City Dealer & Festive Deal Alerts'],
            ] as const
          ).map(([key, label]) => (
            <label
              key={key}
              className="flex cursor-pointer items-center justify-between rounded-xl bg-[#FAF9FC] px-3.5 py-2.5 text-sm font-medium text-ink"
            >
              <span>{label}</span>
              <input
                type="checkbox"
                checked={draft.notifications[key]}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    notifications: { ...draft.notifications, [key]: e.target.checked },
                  })
                }
                className="h-4 w-4 accent-[#F20A83]"
              />
            </label>
          ))}
        </div>

        {/* Privacy & Reset */}
        <div className="arthly-card space-y-3 p-5 sm:p-6">
          <div className="flex items-center gap-2 text-sm font-extrabold text-ink">
            <Shield className="h-4 w-4 text-success" /> Privacy &amp; Demo Controls
          </div>
          <label className="flex cursor-pointer items-center justify-between rounded-xl bg-[#FAF9FC] px-3.5 py-2.5 text-sm font-medium text-ink">
            <span>Hide Rupee (₹) Balances by default</span>
            <input
              type="checkbox"
              checked={draft.privacy.hideBalances}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  privacy: { ...draft.privacy, hideBalances: e.target.checked },
                })
              }
              className="h-4 w-4 accent-[#F20A83]"
            />
          </label>
          <label className="flex cursor-pointer items-center justify-between rounded-xl bg-[#FAF9FC] px-3.5 py-2.5 text-sm font-medium text-ink">
            <span>Personalize simulated offers by city</span>
            <input
              type="checkbox"
              checked={draft.privacy.showCityOffers}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  privacy: { ...draft.privacy, showCityOffers: e.target.checked },
                })
              }
              className="h-4 w-4 accent-[#F20A83]"
            />
          </label>
          <div className="pt-2">
            <button
              type="button"
              onClick={onResetDemo}
              className="inline-flex items-center gap-2 rounded-full bg-[#FFF0F7] px-4 py-2 text-xs font-bold text-primary hover:bg-[#FFE3F1]"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset Demo Data to Aarav Default
            </button>
          </div>
        </div>
      </div>
    </form>
  );
};

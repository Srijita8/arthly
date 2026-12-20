import React from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowUpRight,
  Calendar,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Tag,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import type {
  EmiBreakdown,
  Goal,
  GoalMetrics,
  MiniGoal,
  NavRoute,
  ProbabilityResult,
  UserProfile,
} from '../types/arthly';
import { formatINR } from '../lib/format';
import { ProbabilityRing } from '../components/ProbabilityRing';
import { MiniGoalsPanel } from '../components/MiniGoalsPanel';

interface DashboardProps {
  profile: UserProfile;
  goals: Goal[];
  activeGoal: Goal | null;
  metrics: GoalMetrics | null;
  emi: EmiBreakdown | null;
  probability: ProbabilityResult | null;
  miniGoals: MiniGoal[];
  onNavigate: (r: NavRoute) => void;
  onOpenNewGoal: () => void;
  onSelectGoal: (id: string) => void;
  onAddMiniGoalProgress: (id: string, delta: number) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  profile,
  goals,
  activeGoal,
  metrics,
  emi,
  probability,
  miniGoals,
  onNavigate,
  onOpenNewGoal,
  onSelectGoal,
  onAddMiniGoalProgress,
}) => {
  const masked = profile.privacy.hideBalances;

  if (!activeGoal || !metrics || !emi || !probability) {
    return (
      <div className="arthly-card mx-auto max-w-xl p-10 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FCE7F3] text-primary">
          <Sparkles className="h-7 w-7" />
        </div>
        <h1 className="mt-4 text-2xl font-extrabold text-ink">
          Hey {profile.name}, what&apos;s your next goal?
        </h1>
        <p className="mt-2 text-sm text-muted">
          Create your first financial goal to unlock Arthly&apos;s EMI comparison, allocation plan,
          and What-If simulator.
        </p>
        <button onClick={onOpenNewGoal} className="arthly-btn-primary mt-6 px-6 py-3 text-sm">
          + Add Your First Goal
        </button>
      </div>
    );
  }

  const netSavingsVsEmi = Math.max(
    0,
    emi.totalRepayment - (metrics.discountedTarget - Math.max(0, metrics.estimatedReturns))
  );

  return (
    <div className="space-y-6">
      {/* Greeting Header & Quick Actions */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-primary">
            {profile.city} · Salary {formatINR(profile.monthlySalary, masked)}/mo
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
            Hey {profile.name}, what&apos;s your next goal?
          </h1>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={onOpenNewGoal}
            className="arthly-btn-primary inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm"
          >
            <Plus className="h-4 w-4" /> Add Goal
          </button>
          <button
            onClick={() => onNavigate('simulator')}
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2.5 text-xs font-bold text-ink shadow-sm transition hover:bg-[#FAF9FC] sm:text-sm"
          >
            <SlidersHorizontal className="h-4 w-4 text-primary" /> What-If Simulator
          </button>
          <button
            onClick={() => onNavigate('deals')}
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2.5 text-xs font-bold text-ink shadow-sm transition hover:bg-[#FAF9FC] sm:text-sm"
          >
            <Tag className="h-4 w-4 text-accent" /> View Deals
          </button>
        </div>
      </div>

      {/* Deal Alert Banner */}
      <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-[#FFE1CA] bg-gradient-to-r from-[#FFF7F0] via-white to-[#FFF0F7] px-5 py-3.5 shadow-sm sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFE9D9] text-[#C25D16]">
            <Tag className="h-4 w-4" />
          </span>
          <p className="text-sm font-semibold text-ink">
            Great news, {profile.name}! A simulated dealer in{' '}
            <span className="text-primary">{profile.city}</span> is offering{' '}
            <span className="font-extrabold text-success">₹7,000 off</span> your selected bike.
          </p>
        </div>
        <button
          onClick={() => onNavigate('deals')}
          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-primary shadow-sm hover:bg-[#FFF0F7]"
        >
          Inspect deal <ArrowUpRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Hero Active Goal + Probability Score */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="arthly-card overflow-hidden p-5 sm:p-6 lg:col-span-8">
          <div className="flex flex-col gap-5 sm:flex-row">
            <div className="relative h-44 w-full shrink-0 overflow-hidden rounded-2xl bg-[#F5F4F7] sm:h-48 sm:w-52">
              <img
                src={activeGoal.imageUrl}
                alt={activeGoal.title}
                className="h-full w-full object-cover"
              />
              <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-primary backdrop-blur-sm">
                Active Goal
              </span>
            </div>

            <div className="flex flex-1 flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-xl font-extrabold text-ink">{activeGoal.title}</h2>
                  {goals.length > 1 && (
                    <select
                      aria-label="Switch active goal"
                      value={activeGoal.id}
                      onChange={(e) => onSelectGoal(e.target.value)}
                      className="rounded-full border border-border bg-[#FAF9FC] px-3 py-1 text-xs font-bold text-ink outline-none"
                    >
                      {goals.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.title}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <div>
                    <div className="text-[11px] font-semibold text-muted">Current Savings</div>
                    <div className="text-lg font-extrabold text-ink">
                      {formatINR(activeGoal.existingSavings, masked)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] font-semibold text-muted">Monthly SIP</div>
                    <div className="text-lg font-extrabold text-primary">
                      {formatINR(activeGoal.monthlyContribution, masked)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] font-semibold text-muted">Est. Achievement</div>
                    <div className="text-lg font-extrabold text-success">
                      {metrics.estimatedAchievementDate}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-4">
                <div className="mb-1.5 flex items-center justify-between text-xs font-bold">
                  <span className="text-muted">
                    Goal Completion ({formatINR(metrics.discountedTarget, masked)} target after discounts)
                  </span>
                  <span className="text-primary">{metrics.completionPct.toFixed(1)}%</span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-[#EFEBF3]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#FF4FA3] to-[#D90072] transition-all duration-700"
                    style={{ width: `${metrics.completionPct}%` }}
                  />
                </div>
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                  <span>
                    Projected corpus:{' '}
                    <strong className="text-ink">{formatINR(metrics.projectedCorpus, masked)}</strong>
                  </span>
                  <span className="font-bold text-success">
                    {metrics.gap <= 0
                      ? `On track with ${formatINR(Math.abs(metrics.gap), masked)} buffer`
                      : `${formatINR(metrics.gap, masked)} gap remaining`}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Probability Card */}
        <div className="arthly-card flex flex-col items-center justify-center p-5 text-center sm:p-6 lg:col-span-4">
          <div className="mb-3 text-xs font-extrabold uppercase tracking-wider text-muted">
            Goal Achievement Probability
          </div>
          <ProbabilityRing result={probability} size={136} />
          <button
            onClick={() => onNavigate('simulator')}
            className="mt-3 text-xs font-bold text-primary hover:underline"
          >
            Test scenarios &amp; see score formula →
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="arthly-card p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-muted">
            <Wallet className="h-4 w-4 text-primary" /> Total Planned Outlay
          </div>
          <div className="mt-2 text-xl font-extrabold text-ink">
            {formatINR(metrics.totalInvested, masked)}
          </div>
          <div className="mt-1 text-[11px] text-muted">Guaranteed personal deposits</div>
        </div>
        <div className="arthly-card p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-muted">
            <TrendingUp className="h-4 w-4 text-success" /> Est. Market Returns
          </div>
          <div className="mt-2 text-xl font-extrabold text-success">
            +{formatINR(metrics.estimatedReturns, masked)}
          </div>
          <div className="mt-1 text-[11px] text-muted">
            ~{(metrics.blendedReturn * 100).toFixed(1)}% p.a. non-guaranteed
          </div>
        </div>
        <div className="arthly-card p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-muted">
            <Sparkles className="h-4 w-4 text-accent" /> Saved vs EMI
          </div>
          <div className="mt-2 text-xl font-extrabold text-ink">
            {formatINR(netSavingsVsEmi, masked)}
          </div>
          <div className="mt-1 text-[11px] text-muted">
            EMI total {formatINR(emi.totalRepayment, masked)}
          </div>
        </div>
        <div className="arthly-card p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-muted">
            <Calendar className="h-4 w-4 text-primary" /> Time to Purchase
          </div>
          <div className="mt-2 text-xl font-extrabold text-ink">
            {metrics.monthsRemaining} mo
          </div>
          <div className="mt-1 text-[11px] text-muted">Target: {metrics.estimatedAchievementDate}</div>
        </div>
      </div>

      {/* Main Projection Chart + Mini Goals */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="arthly-card p-5 sm:p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
            <div>
              <h3 className="text-base font-extrabold text-ink">Savings Growth Trajectory</h3>
              <p className="text-xs text-muted">
                Safe + Growth compounding vs your inflation-adjusted purchase target.
              </p>
            </div>
            <button
              onClick={() => onNavigate('allocation')}
              className="rounded-full bg-[#FFF0F7] px-3 py-1 text-xs font-bold text-primary"
            >
              Adjust Allocation
            </button>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={metrics.projection} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="arthlyPink" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F20A83" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#F20A83" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="arthlyGreen" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#20B67A" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#20B67A" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#ECE8F1" vertical={false} />
                <XAxis
                  dataKey="month"
                  tickFormatter={(m) => (m === 0 ? 'Now' : `M${m}`)}
                  tick={{ fill: '#6E6878', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                  tick={{ fill: '#6E6878', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  labelFormatter={(m) => `Month ${m}`}
                  formatter={(val: number, name: string) => [
                    formatINR(val, masked),
                    name === 'totalCorpus' ? 'Projected Corpus' : 'Your Deposits',
                  ]}
                  contentStyle={{
                    borderRadius: '14px',
                    border: '1px solid #ECE8F1',
                    boxShadow: '0 8px 24px rgba(36,33,42,0.08)',
                  }}
                />
                <ReferenceLine
                  y={Math.round(metrics.discountedTarget)}
                  stroke="#FF9B54"
                  strokeDasharray="5 4"
                  label={{ value: 'Target', position: 'insideTopRight', fill: '#C25D16', fontSize: 11 }}
                />
                <Area
                  type="monotone"
                  dataKey="invested"
                  stroke="#20B67A"
                  strokeWidth={2}
                  fill="url(#arthlyGreen)"
                />
                <Area
                  type="monotone"
                  dataKey="totalCorpus"
                  stroke="#F20A83"
                  strokeWidth={3}
                  fill="url(#arthlyPink)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 flex flex-wrap gap-4 text-[11px] font-semibold text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-primary" /> Projected Corpus (incl. est. returns)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-success" /> Guaranteed Personal Deposits
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 bg-accent" /> Discounted Target Price
            </span>
          </div>
        </div>

        <div className="lg:col-span-5">
          <MiniGoalsPanel
            miniGoals={miniGoals}
            masked={masked}
            onAddProgress={onAddMiniGoalProgress}
          />
        </div>
      </div>
    </div>
  );
};

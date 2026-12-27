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
  Info,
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
import { AARAV_STORY } from '../data/seed';
import { getDealsForGoal } from '../data/catalog';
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
  const gName = activeGoal?.name || activeGoal?.title || '';
  const deals = activeGoal ? getDealsForGoal(activeGoal) : [];
  const bestDeal = deals[0] ?? null;

  const aaravSection = (
    <section className="rounded-3xl border-2 border-dashed border-[#DCD4E6] bg-gradient-to-br from-[#FAF9FC] via-white to-[#FFF6FA] p-5 sm:p-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#F2EEF6] px-2.5 py-1 text-[11px] font-bold text-muted">
            <Info className="h-3 w-3" /> Illustrative Story · Separate from your goal
          </span>
          <span className="text-sm font-extrabold text-ink">{AARAV_STORY.title}</span>
        </div>
        <span className="text-xs font-semibold text-muted">{AARAV_STORY.person}</span>
      </div>
      <div className="flex flex-col items-center gap-4 sm:flex-row">
        <img
          src={AARAV_STORY.image}
          alt={AARAV_STORY.goalLabel}
          className="h-28 w-full shrink-0 rounded-2xl object-cover sm:w-36"
        />
        <div className="flex-1">
          <div className="text-sm font-bold text-ink">
            How Aarav planned a {AARAV_STORY.goalLabel} without a loan
          </div>
          <p className="mt-1 text-xs leading-relaxed text-muted">{AARAV_STORY.takeaway}</p>
          <div className="mt-2.5 flex flex-wrap gap-4 text-xs font-bold">
            <span>
              EMI Total: <span className="text-accent">{formatINR(AARAV_STORY.emiTotal, masked)}</span>
            </span>
            <span>
              Arthly Corpus: <span className="text-success">{formatINR(AARAV_STORY.arthlyCorpus, masked)}</span>
            </span>
          </div>
        </div>
      </div>
    </section>
  );

  if (!activeGoal || !metrics || !emi || !probability) {
    return (
      <div className="space-y-6">
        <div className="arthly-card mx-auto max-w-xl p-10 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FCE7F3] text-primary">
            <Sparkles className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-ink">
            Hey {profile.name}, what&apos;s your next goal?
          </h1>
          <p className="mt-2 text-sm text-muted">
            Choose any product from our catalog — laptops, phones, appliances, furniture, vehicles, or travel.
          </p>
          <button onClick={onOpenNewGoal} className="arthly-btn-primary mt-6 px-6 py-3 text-sm">
            + Choose Your Goal
          </button>
        </div>
        {aaravSection}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-primary">
            Goal Tracker · {activeGoal.category}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
            Hey {profile.name}, tracking your {gName}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button onClick={onOpenNewGoal} className="arthly-btn-primary inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm">
            <Plus className="h-4 w-4" /> Choose New Goal
          </button>
          <button onClick={() => onNavigate('simulator')} className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2.5 text-xs font-bold text-ink shadow-sm hover:bg-[#FAF9FC] sm:text-sm">
            <SlidersHorizontal className="h-4 w-4 text-primary" /> What-If Simulator
          </button>
          <button onClick={() => onNavigate('deals')} className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2.5 text-xs font-bold text-ink shadow-sm hover:bg-[#FAF9FC] sm:text-sm">
            <Tag className="h-4 w-4 text-accent" /> View Deals
          </button>
        </div>
      </div>

      {bestDeal && (
        <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-[#FFE1CA] bg-gradient-to-r from-[#FFF7F0] via-white to-[#FFF0F7] px-5 py-3.5 shadow-sm sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFE9D9] text-[#C25D16]">
              <Tag className="h-4 w-4" />
            </span>
            <p className="text-sm font-semibold text-ink">
              Deal Hunter AI found{' '}
              <span className="font-extrabold text-success">{formatINR(bestDeal.price, masked)}</span>{' '}
              for <span className="text-primary">{gName}</span> on {bestDeal.source} (save{' '}
              {formatINR(bestDeal.discount, masked)}).
            </p>
          </div>
          <button onClick={() => onNavigate('deals')} className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-primary shadow-sm hover:bg-[#FFF0F7]">
            Compare 3 Deals <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="arthly-card overflow-hidden p-5 sm:p-6 lg:col-span-8">
          <div className="flex flex-col gap-5 sm:flex-row">
            <div className="relative h-44 w-full shrink-0 overflow-hidden rounded-2xl bg-[#F5F4F7] sm:h-48 sm:w-52">
              <img src={activeGoal.image} alt={gName} className="h-full w-full object-cover" />
              <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-primary backdrop-blur-sm">
                {activeGoal.category}
              </span>
            </div>
            <div className="flex flex-1 flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-bold uppercase text-muted">{activeGoal.brand}</div>
                    <h2 className="text-xl font-extrabold text-ink">{gName}</h2>
                  </div>
                  {goals.length > 1 && (
                    <select
                      aria-label="Switch selected goal"
                      value={activeGoal.id}
                      onChange={(e) => onSelectGoal(e.target.value)}
                      className="rounded-full border border-border bg-[#FAF9FC] px-3 py-1 text-xs font-bold text-ink outline-none"
                    >
                      {goals.map((g) => (
                        <option key={g.id} value={g.id}>{g.name || g.title}</option>
                      ))}
                    </select>
                  )}
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <div>
                    <div className="text-[11px] font-semibold text-muted">Amount Saved</div>
                    <div className="text-lg font-extrabold text-ink">{formatINR(activeGoal.existingSavings, masked)}</div>
                  </div>
                  <div>
                    <div className="text-[11px] font-semibold text-muted">Target Amount</div>
                    <div className="text-lg font-extrabold text-primary">{formatINR(metrics.discountedTarget, masked)}</div>
                  </div>
                  <div>
                    <div className="text-[11px] font-semibold text-muted">Next SIP Date</div>
                    <div className="text-lg font-extrabold text-success">{metrics.nextSipDate}</div>
                  </div>
                </div>
              </div>
              <div className="mt-4">
                <div className="mb-1.5 flex items-center justify-between text-xs font-bold">
                  <span className="text-muted">Progress · {metrics.monthsRemaining} mo left</span>
                  <span className="text-primary">{metrics.completionPct.toFixed(1)}%</span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-[#EFEBF3]">
                  <div className="h-full rounded-full bg-gradient-to-r from-[#FF4FA3] to-[#D90072] transition-all duration-700" style={{ width: `${metrics.completionPct}%` }} />
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="arthly-card flex flex-col items-center justify-center p-5 text-center sm:p-6 lg:col-span-4">
          <div className="mb-3 text-xs font-extrabold uppercase tracking-wider text-muted">Goal Achievement Probability</div>
          <ProbabilityRing result={probability} size={136} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="arthly-card p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-muted"><Wallet className="h-4 w-4 text-primary" /> Deposits</div>
          <div className="mt-2 text-xl font-extrabold text-ink">{formatINR(metrics.totalInvested, masked)}</div>
        </div>
        <div className="arthly-card p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-muted"><TrendingUp className="h-4 w-4 text-success" /> Est. Returns</div>
          <div className="mt-2 text-xl font-extrabold text-success">+{formatINR(metrics.estimatedReturns, masked)}</div>
        </div>
        <div className="arthly-card p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-muted"><Sparkles className="h-4 w-4 text-accent" /> EMI Interest Avoided</div>
          <div className="mt-2 text-xl font-extrabold text-ink">{formatINR(emi.totalInterest, masked)}</div>
        </div>
        <div className="arthly-card p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-muted"><Calendar className="h-4 w-4 text-primary" /> Months Left</div>
          <div className="mt-2 text-xl font-extrabold text-ink">{metrics.monthsRemaining} mo</div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="arthly-card p-5 sm:p-6 lg:col-span-7">
          <h3 className="text-base font-extrabold text-ink">{gName} Growth Trajectory</h3>
          <div className="mt-3 h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={metrics.projection}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ECE8F1" vertical={false} />
                <XAxis dataKey="month" tickFormatter={(m) => (m === 0 ? 'Now' : `M${m}`)} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} axisLine={false} tickLine={false} />
                <Tooltip formatter={(val: number) => formatINR(val, masked)} />
                <ReferenceLine y={Math.round(metrics.discountedTarget)} stroke="#FF9B54" strokeDasharray="5 4" />
                <Area type="monotone" dataKey="invested" stroke="#20B67A" strokeWidth={2} fill="#20B67A" fillOpacity={0.18} />
                <Area type="monotone" dataKey="totalCorpus" stroke="#F20A83" strokeWidth={3} fill="#F20A83" fillOpacity={0.22} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="lg:col-span-5">
          <MiniGoalsPanel miniGoals={miniGoals} masked={masked} onAddProgress={onAddMiniGoalProgress} />
        </div>
      </div>

      {aaravSection}
    </div>
  );
};

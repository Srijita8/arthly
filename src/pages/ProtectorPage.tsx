import React from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, CheckCircle2, ShieldCheck, ArrowRight } from 'lucide-react';
import type { FinancialAssumptions, Goal, NavRoute } from '../types/arthly';
import { buildSixMonthGlidepath, calculateGoalMetrics } from '../lib/finance';
import { formatINR } from '../lib/format';

interface ProtectorPageProps {
  goal: Goal | null;
  assumptions: FinancialAssumptions;
  masked: boolean;
  onUpdateGoal: (goal: Goal) => void;
  onNavigate: (r: NavRoute) => void;
}

export const ProtectorPage: React.FC<ProtectorPageProps> = ({
  goal,
  assumptions,
  masked,
  onUpdateGoal,
  onNavigate,
}) => {
  if (!goal) {
    return (
      <div className="arthly-card p-8 text-center text-sm text-muted">
        Choose a product from the catalog to enable Goal Protector monitoring.
      </div>
    );
  }

  const gName = goal.name || goal.title;
  const metrics = calculateGoalMetrics(goal, assumptions);
  const growthPct = 100 - goal.monthlySafePct;
  const glidepath = buildSixMonthGlidepath(growthPct);
  const fallingBehind = metrics.gap > 2000;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">Goal Protector</h1>
        <p className="text-sm text-muted">
          Continuous pace checks and a 6-month glidepath to shield{' '}
          <strong className="text-ink">{gName}</strong> as purchase day approaches.
        </p>
      </div>

      <div className="arthly-card flex flex-col justify-between gap-4 border-l-4 border-l-accent bg-[#FFFBF7] p-5 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#FFE9D9] text-[#C25D16]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-extrabold text-ink">
              &ldquo;Your {gName} purchase is approaching. Consider gradually reducing equity
              exposure to protect your savings.&rdquo;
            </div>
            <p className="mt-1 text-xs text-muted">
              Arthly monitors timeline risk — we never claim to predict markets or guarantee returns.
            </p>
          </div>
        </div>
        <button
          onClick={() =>
            onUpdateGoal({
              ...goal,
              initialSafePct: Math.min(90, Math.max(goal.initialSafePct, 85)),
              monthlySafePct: Math.min(90, Math.max(goal.monthlySafePct, 75)),
            })
          }
          className="arthly-btn-primary shrink-0 px-4 py-2 text-xs"
        >
          Shift to Safer Mix
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="arthly-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wide text-muted">Funding Pace</span>
            {fallingBehind ? <AlertTriangle className="h-4 w-4 text-accent" /> : <CheckCircle2 className="h-4 w-4 text-success" />}
          </div>
          <div className="mt-2 text-xl font-extrabold text-ink">{fallingBehind ? 'Behind Target' : 'On Track'}</div>
          <p className="mt-1 text-xs text-muted">
            {fallingBehind
              ? `Shortfall of ${formatINR(metrics.gap, masked)}. Suggested SIP: ${formatINR(metrics.requiredMonthlySip, masked)}/mo.`
              : `Projected surplus of ${formatINR(Math.abs(metrics.gap), masked)}.`}
          </p>
        </div>
        <div className="arthly-card p-5">
          <div className="text-xs font-bold uppercase tracking-wide text-muted">Equity Exposure</div>
          <div className="mt-2 text-xl font-extrabold text-ink">{growthPct}% Growth</div>
          <p className="mt-1 text-xs text-muted">Balanced against your remaining horizon.</p>
        </div>
        <div className="arthly-card p-5">
          <div className="text-xs font-bold uppercase tracking-wide text-muted">Time Cushion</div>
          <div className="mt-2 text-xl font-extrabold text-ink">{metrics.monthsRemaining} Months</div>
          <p className="mt-1 text-xs text-muted">Target: {metrics.estimatedAchievementDate}.</p>
        </div>
      </div>

      <div className="arthly-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
          <h3 className="text-base font-extrabold text-ink">Six-Month Glidepath to Safety</h3>
          <button onClick={() => onNavigate('simulator')} className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline">
            Simulate -15% drop <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="h-[260px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={glidepath}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ECE8F1" vertical={false} />
              <XAxis dataKey="label" axisLine={false} tickLine={false} />
              <YAxis tickFormatter={(v) => `${v}%`} domain={[0, 100]} axisLine={false} tickLine={false} />
              <Tooltip />
              <Area type="monotone" dataKey="safe" stackId="1" stroke="#20B67A" fill="#20B67A" fillOpacity={0.6} />
              <Area type="monotone" dataKey="growth" stackId="1" stroke="#F20A83" fill="#F20A83" fillOpacity={0.6} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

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
        Add a goal to enable Goal Protector monitoring and the six-month glidepath.
      </div>
    );
  }

  const metrics = calculateGoalMetrics(goal, assumptions);
  const growthPct = 100 - goal.monthlySafePct;
  const glidepath = buildSixMonthGlidepath(growthPct);
  const fallingBehind = metrics.gap > 2000;
  const highNearTermEquity = metrics.monthsRemaining <= 9 && growthPct > 35;

  const applyGlidepathShift = () => {
    onUpdateGoal({
      ...goal,
      initialSafePct: Math.min(90, Math.max(goal.initialSafePct, 85)),
      monthlySafePct: Math.min(90, Math.max(goal.monthlySafePct, 75)),
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">Goal Protector</h1>
        <p className="text-sm text-muted">
          Continuous pace checks and a 6-month glidepath to shield{' '}
          <strong className="text-ink">{goal.title}</strong> as purchase day approaches.
        </p>
      </div>

      {/* Status Alert Banner */}
      <div className="arthly-card flex flex-col justify-between gap-4 border-l-4 border-l-accent bg-[#FFFBF7] p-5 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#FFE9D9] text-[#C25D16]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-extrabold text-ink">
              &ldquo;Your {goal.category} purchase is approaching. Consider gradually reducing
              equity exposure to protect your savings.&rdquo;
            </div>
            <p className="mt-1 text-xs text-muted">
              Arthly monitors timeline risk — we never claim to predict market tops or guarantee
              investment returns.
            </p>
          </div>
        </div>
        <button
          onClick={applyGlidepathShift}
          className="arthly-btn-primary shrink-0 px-4 py-2 text-xs"
        >
          Shift to Safer Mix
        </button>
      </div>

      {/* Diagnostic Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="arthly-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wide text-muted">
              Funding Pace
            </span>
            {fallingBehind ? (
              <AlertTriangle className="h-4 w-4 text-accent" />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-success" />
            )}
          </div>
          <div className="mt-2 text-xl font-extrabold text-ink">
            {fallingBehind ? 'Behind Target' : 'On Track'}
          </div>
          <p className="mt-1 text-xs text-muted">
            {fallingBehind
              ? `Shortfall of ${formatINR(metrics.gap, masked)}. Consider raising SIP to ${formatINR(
                  metrics.requiredMonthlySip,
                  masked
                )}/mo.`
              : `Projected surplus of ${formatINR(Math.abs(metrics.gap), masked)} at current pace.`}
          </p>
        </div>

        <div className="arthly-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wide text-muted">
              Equity Exposure
            </span>
            {highNearTermEquity ? (
              <AlertTriangle className="h-4 w-4 text-primary" />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-success" />
            )}
          </div>
          <div className="mt-2 text-xl font-extrabold text-ink">{growthPct}% Growth</div>
          <p className="mt-1 text-xs text-muted">
            {highNearTermEquity
              ? 'Elevated for <9 months remaining. Gradually taper toward liquid/debt.'
              : 'Reasonable risk balance for your current horizon.'}
          </p>
        </div>

        <div className="arthly-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wide text-muted">
              Time Cushion
            </span>
            <ShieldCheck className="h-4 w-4 text-primary" />
          </div>
          <div className="mt-2 text-xl font-extrabold text-ink">
            {metrics.monthsRemaining} Months
          </div>
          <p className="mt-1 text-xs text-muted">
            Target purchase: {metrics.estimatedAchievementDate}. Glidepath activates at 6 months out.
          </p>
        </div>
      </div>

      {/* 6-Month Glidepath Chart */}
      <div className="arthly-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
          <div>
            <h3 className="text-base font-extrabold text-ink">Six-Month Glidepath to Safety</h3>
            <p className="text-xs text-muted">
              Gradually tapers equity/growth funds into liquid and debt instruments before purchase day.
            </p>
          </div>
          <button
            onClick={() => onNavigate('simulator')}
            className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
          >
            Simulate a -15% market drop <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="h-[260px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={glidepath} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ECE8F1" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: '#6E6878', fontSize: 12, fontWeight: 600 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(v) => `${v}%`}
                domain={[0, 100]}
                tick={{ fill: '#6E6878', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip formatter={(val: number, name: string) => [`${val}%`, name]} />
              <Area
                type="monotone"
                dataKey="safe"
                stackId="1"
                name="Safe (Liquid/Debt)"
                stroke="#20B67A"
                fill="#20B67A"
                fillOpacity={0.65}
              />
              <Area
                type="monotone"
                dataKey="growth"
                stackId="1"
                name="Growth (Equity)"
                stroke="#F20A83"
                fill="#F20A83"
                fillOpacity={0.65}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl bg-[#FAF9FC] p-4 text-xs">
            <div className="font-extrabold text-ink">Recommended Adjustment #1</div>
            <p className="mt-1 text-muted">
              Set a calendar reminder 6 months before buying to pause fresh equity SIPs and route
              new deposits into liquid/debt funds.
            </p>
          </div>
          <div className="rounded-2xl bg-[#FAF9FC] p-4 text-xs">
            <div className="font-extrabold text-ink">Recommended Adjustment #2</div>
            <p className="mt-1 text-muted">
              If your gap exceeds ₹5,000, combine a modest ₹500/mo SIP boost with a simulated city
              discount in Deal Hunter.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

import React from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { AlertTriangle, Shield, TrendingUp } from 'lucide-react';
import type { FinancialAssumptions, Goal } from '../types/arthly';
import { calculateGoalMetrics } from '../lib/finance';
import { formatINR } from '../lib/format';

interface AllocationPageProps {
  goal: Goal | null;
  assumptions: FinancialAssumptions;
  masked: boolean;
  onUpdateGoal: (goal: Goal) => void;
}

export const AllocationPage: React.FC<AllocationPageProps> = ({
  goal,
  assumptions,
  masked,
  onUpdateGoal,
}) => {
  if (!goal) {
    return (
      <div className="arthly-card p-8 text-center text-sm text-muted">
        Add a goal first to configure your Safe vs Growth allocation.
      </div>
    );
  }

  const metrics = calculateGoalMetrics(goal, assumptions);
  const initSafeAmt = Math.round((goal.existingSavings * goal.initialSafePct) / 100);
  const initGrowthAmt = goal.existingSavings - initSafeAmt;
  const monthlySafeAmt = Math.round((goal.monthlyContribution * goal.monthlySafePct) / 100);
  const monthlyGrowthAmt = goal.monthlyContribution - monthlySafeAmt;

  const pieData = [
    { name: 'Safe Bucket', value: Math.round(metrics.safeCorpus), color: '#20B67A' },
    { name: 'Growth Bucket', value: Math.round(metrics.growthCorpus), color: '#F20A83' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">
          AI Allocation Planner
        </h1>
        <p className="text-sm text-muted">
          Balance capital stability (Safe) and compounding potential (Growth) for{' '}
          <strong className="text-ink">{goal.title}</strong>. Simulated calculations only.
        </p>
      </div>

      {/* Category Explanation */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="arthly-card border-l-4 border-l-success p-5">
          <div className="flex items-center gap-2 text-sm font-extrabold text-success">
            <Shield className="h-4 w-4" /> SAFE BUCKET ({(assumptions.safeReturn * 100).toFixed(1)}% p.a. assumption)
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-muted">
            Liquid funds, short-duration debt-oriented instruments, and low-volatility savings
            options designed to cushion your near-term purchase date.
          </p>
        </div>
        <div className="arthly-card border-l-4 border-l-primary p-5">
          <div className="flex items-center gap-2 text-sm font-extrabold text-primary">
            <TrendingUp className="h-4 w-4" /> GROWTH BUCKET ({(assumptions.growthReturn * 100).toFixed(1)}% p.a. assumption)
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-muted">
            Index funds, flexi-cap funds, and equity-oriented options aimed at beating inflation
            over longer horizons — subject to market ups and downs.
          </p>
        </div>
      </div>

      {/* Editable Allocation Controls + Chart */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="arthly-card space-y-6 p-6 lg:col-span-7">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-ink">
                Initial Savings Split ({formatINR(goal.existingSavings, masked)})
              </h3>
              <span className="rounded-full bg-[#F5F4F7] px-3 py-1 text-xs font-bold text-ink">
                {goal.initialSafePct}% Safe · {100 - goal.initialSafePct}% Growth
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={goal.initialSafePct}
              onChange={(e) =>
                onUpdateGoal({ ...goal, initialSafePct: Number(e.target.value) })
              }
              className="arthly-slider mt-3 w-full"
            />
            <div className="mt-2 grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-[#F2FCF7] p-3">
                <div className="text-muted">Safe Allocation</div>
                <div className="mt-0.5 text-base font-extrabold text-success">
                  {formatINR(initSafeAmt, masked)}
                </div>
              </div>
              <div className="rounded-xl bg-[#FFF0F7] p-3">
                <div className="text-muted">Growth Allocation</div>
                <div className="mt-0.5 text-base font-extrabold text-primary">
                  {formatINR(initGrowthAmt, masked)}
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-border pt-6">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-ink">
                Monthly SIP Split ({formatINR(goal.monthlyContribution, masked)}/mo)
              </h3>
              <span className="rounded-full bg-[#F5F4F7] px-3 py-1 text-xs font-bold text-ink">
                {goal.monthlySafePct}% Safe · {100 - goal.monthlySafePct}% Growth
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={goal.monthlySafePct}
              onChange={(e) =>
                onUpdateGoal({ ...goal, monthlySafePct: Number(e.target.value) })
              }
              className="arthly-slider mt-3 w-full"
            />
            <div className="mt-2 grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-[#F2FCF7] p-3">
                <div className="text-muted">Safe SIP / month</div>
                <div className="mt-0.5 text-base font-extrabold text-success">
                  {formatINR(monthlySafeAmt, masked)}
                </div>
              </div>
              <div className="rounded-xl bg-[#FFF0F7] p-3">
                <div className="text-muted">Growth SIP / month</div>
                <div className="mt-0.5 text-base font-extrabold text-primary">
                  {formatINR(monthlyGrowthAmt, masked)}
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-2xl bg-[#FFF8F2] p-3.5 text-xs text-[#9A4A10]">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              <strong>Risk disclaimer:</strong> Equity-oriented funds fluctuate in the short term and
              may fall before your target date. Arthly does <strong>not</strong> execute real
              investments or guarantee returns.
            </span>
          </div>
        </div>

        {/* Summary & Donut */}
        <div className="arthly-card flex flex-col justify-between p-6 lg:col-span-5">
          <div>
            <h3 className="text-sm font-extrabold text-ink">Projected Ending Mix</h3>
            <p className="text-xs text-muted">
              Blended assumption: {(metrics.blendedReturn * 100).toFixed(1)}% p.a. over{' '}
              {metrics.monthsRemaining} months
            </p>
            <div className="h-[200px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={56}
                    outerRadius={82}
                    paddingAngle={4}
                  >
                    {pieData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val: number) => formatINR(val, masked)} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <dl className="space-y-2.5 border-t border-border pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Total Invested (You)</dt>
              <dd className="font-bold text-ink">{formatINR(metrics.totalInvested, masked)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Projected Est. Returns</dt>
              <dd className="font-bold text-success">
                +{formatINR(metrics.estimatedReturns, masked)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Expected Final Corpus</dt>
              <dd className="font-extrabold text-primary">
                {formatINR(metrics.projectedCorpus, masked)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-border pt-2">
              <dt className="font-semibold text-ink">Remaining Goal Gap</dt>
              <dd
                className={`font-extrabold ${
                  metrics.gap <= 0 ? 'text-success' : 'text-[#C25D16]'
                }`}
              >
                {metrics.gap <= 0
                  ? `Surplus ${formatINR(Math.abs(metrics.gap), masked)}`
                  : formatINR(metrics.gap, masked)}
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
};

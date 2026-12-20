import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertCircle, CheckCircle2, Info, Sparkles } from 'lucide-react';
import type { EmiBreakdown, Goal, GoalMetrics } from '../types/arthly';
import { formatINR } from '../lib/format';

interface EmiComparisonProps {
  goal: Goal;
  metrics: GoalMetrics;
  emi: EmiBreakdown;
  masked?: boolean;
  onUpdateGoalEmi?: (patch: Partial<Pick<Goal, 'emiDownPayment' | 'emiInterestRate' | 'emiMonths'>>) => void;
}

export const EmiComparison: React.FC<EmiComparisonProps> = ({
  goal,
  metrics,
  emi,
  masked = false,
  onUpdateGoalEmi,
}) => {
  const finalArthlyCost = Math.max(0, metrics.discountedTarget);
  const netSavedVsEmi = emi.totalRepayment - (finalArthlyCost - Math.max(0, metrics.estimatedReturns));
  const chartData = [
    {
      name: 'Traditional EMI',
      total: Math.round(emi.totalRepayment),
      color: '#FF9B54',
    },
    {
      name: 'Arthly Net Outlay',
      total: Math.round(Math.max(0, finalArthlyCost - Math.max(0, metrics.estimatedReturns))),
      color: '#20B67A',
    },
    {
      name: 'Arthly Corpus',
      total: Math.round(metrics.projectedCorpus),
      color: '#F20A83',
    },
  ];

  return (
    <div className="arthly-card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 pb-5">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FCE7F3] px-3 py-1 text-xs font-bold text-primary">
            <Sparkles className="h-3.5 w-3.5" /> EMI vs Arthly
          </span>
          <h2 className="mt-2 text-xl font-extrabold tracking-tight text-ink">
            Why build instead of borrow for your {goal.title}?
          </h2>
          <p className="mt-1 text-sm text-muted">
            Side-by-side comparison of loan interest paid vs compounding + outright purchase discounts.
          </p>
        </div>

        <div className="rounded-2xl bg-[#E8F8F1] px-4 py-2.5 text-right">
          <div className="text-[11px] font-bold uppercase tracking-wide text-success">
            Estimated Advantage
          </div>
          <div className="text-xl font-extrabold text-success">
            {formatINR(Math.max(0, netSavedVsEmi), masked)} saved
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* LEFT: Traditional EMI */}
        <div className="rounded-2xl border border-[#FFE1CA] bg-[#FFF8F2] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#C25D16]">
              Left — Traditional EMI
            </span>
            <AlertCircle className="h-5 w-5 text-accent" />
          </div>

          <div className="mt-3 text-3xl font-extrabold tracking-tight text-ink">
            {formatINR(emi.totalRepayment, masked)}
          </div>
          <p className="text-xs font-medium text-muted">Total repayment over {emi.tenureMonths} months</p>

          <dl className="mt-4 space-y-2.5 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Product price (today)</dt>
              <dd className="font-semibold text-ink">{formatINR(emi.productPrice, masked)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Down payment</dt>
              <dd className="font-semibold text-ink">{formatINR(emi.downPayment, masked)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Monthly EMI</dt>
              <dd className="font-bold text-[#C25D16]">{formatINR(emi.monthlyEmi, masked)}/mo</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Loan interest rate</dt>
              <dd className="font-semibold text-ink">{(emi.interestRate * 100).toFixed(1)}% p.a.</dd>
            </div>
            <div className="flex justify-between border-t border-[#F4D9C4] pt-2.5">
              <dt className="font-semibold text-[#C25D16]">Additional interest paid</dt>
              <dd className="font-extrabold text-[#C25D16]">+{formatINR(emi.totalInterest, masked)}</dd>
            </div>
          </dl>

          {onUpdateGoalEmi && (
            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#F4D9C4] pt-4 text-xs">
              <label className="space-y-1">
                <span className="font-semibold text-muted">
                  Interest {(emi.interestRate * 100).toFixed(1)}%
                </span>
                <input
                  type="range"
                  min={8}
                  max={22}
                  step={0.5}
                  value={emi.interestRate * 100}
                  onChange={(e) =>
                    onUpdateGoalEmi({ emiInterestRate: Number(e.target.value) / 100 })
                  }
                  className="arthly-slider w-full"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-muted">Tenure {emi.tenureMonths} mo</span>
                <input
                  type="range"
                  min={12}
                  max={48}
                  step={6}
                  value={emi.tenureMonths}
                  onChange={(e) => onUpdateGoalEmi({ emiMonths: Number(e.target.value) })}
                  className="arthly-slider w-full"
                />
              </label>
            </div>
          )}
        </div>

        {/* RIGHT: Arthly */}
        <div className="rounded-2xl border border-[#C8F0DF] bg-[#F2FCF7] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-success">
              Right — Arthly Save First
            </span>
            <CheckCircle2 className="h-5 w-5 text-success" />
          </div>

          <div className="mt-3 text-3xl font-extrabold tracking-tight text-ink">
            {formatINR(metrics.projectedCorpus, masked)}
          </div>
          <p className="text-xs font-medium text-muted">
            Projected corpus in {metrics.monthsRemaining} months (debt-free)
          </p>

          <dl className="mt-4 space-y-2.5 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Initial savings (guaranteed principal)</dt>
              <dd className="font-semibold text-ink">{formatINR(goal.existingSavings, masked)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Monthly contribution</dt>
              <dd className="font-bold text-success">{formatINR(goal.monthlyContribution, masked)}/mo</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Estimated returns (non-guaranteed)</dt>
              <dd className="font-semibold text-primary">
                +{formatINR(metrics.estimatedReturns, masked)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Applied discount opportunity</dt>
              <dd className="font-semibold text-success">
                -{formatINR(goal.appliedDiscount || 0, masked)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-[#C8F0DF] pt-2.5">
              <dt className="font-semibold text-ink">Est. future purchase cost</dt>
              <dd className="font-extrabold text-ink">{formatINR(finalArthlyCost, masked)}</dd>
            </div>
          </dl>

          <div className="mt-4 flex items-start gap-2 rounded-xl bg-white/80 p-3 text-[11px] leading-relaxed text-muted">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
            <span>
              <strong>Clarity note:</strong> Your own deposits ({formatINR(metrics.totalInvested, masked)})
              are separate from estimated market returns ({formatINR(metrics.estimatedReturns, masked)} at ~
              {(metrics.blendedReturn * 100).toFixed(1)}% p.a. blended assumption), which are{' '}
              <strong>not guaranteed</strong>.
            </span>
          </div>
        </div>
      </div>

      {/* Recharts Visual Bar Comparison */}
      <div className="mt-6 rounded-2xl bg-[#FAF9FC] p-4">
        <div className="mb-3 text-xs font-bold uppercase tracking-wide text-muted">
          Total Cost vs Built Corpus Comparison
        </div>
        <div className="h-[210px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 16, left: 4, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E8E3EE" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fill: '#6E6878', fontSize: 12, fontWeight: 600 }}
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
                cursor={{ fill: 'rgba(242, 10, 131, 0.05)' }}
                formatter={(val: number) => [formatINR(val, masked), 'Amount']}
                contentStyle={{
                  borderRadius: '14px',
                  border: '1px solid #ECE8F1',
                  boxShadow: '0 8px 24px rgba(36,33,42,0.08)',
                }}
              />
              <Bar dataKey="total" radius={[12, 12, 4, 4]} barSize={58}>
                {chartData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

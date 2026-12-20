import React, { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { RotateCcw } from 'lucide-react';
import type { FinancialAssumptions, Goal, UserProfile } from '../types/arthly';
import { WHAT_IF_SCENARIOS } from '../data/seed';
import { calculateGoalMetrics, calculateProbabilityScore } from '../lib/finance';
import { formatINR } from '../lib/format';
import { ProbabilityRing } from '../components/ProbabilityRing';

interface SimulatorPageProps {
  profile: UserProfile;
  goal: Goal | null;
  assumptions: FinancialAssumptions;
}

export const SimulatorPage: React.FC<SimulatorPageProps> = ({
  profile,
  goal,
  assumptions,
}) => {
  const [selectedId, setSelectedId] = useState<string>('market-drop');
  const [marketShockPct, setMarketShockPct] = useState<number>(-15);
  const [inflationPct, setInflationPct] = useState<number>(
    Math.round((goal?.inflationRate ?? assumptions.inflationRate) * 100)
  );
  const [extraMonthly, setExtraMonthly] = useState<number>(0);
  const [incomePauseMonths, setIncomePauseMonths] = useState<number>(0);

  const masked = profile.privacy.hideBalances;

  const applyPreset = (id: string) => {
    const s = WHAT_IF_SCENARIOS.find((x) => x.id === id);
    if (!s || !goal) return;
    setSelectedId(id);
    setMarketShockPct(s.marketShockPct);
    setInflationPct(Math.round((s.inflationOverride ?? goal.inflationRate) * 100));
    setExtraMonthly(s.salaryIncreaseMonthly ?? 0);
    setIncomePauseMonths(s.incomePauseMonths ?? 0);
  };

  const reset = () => {
    setSelectedId('baseline');
    setMarketShockPct(0);
    setInflationPct(Math.round((goal?.inflationRate ?? assumptions.inflationRate) * 100));
    setExtraMonthly(0);
    setIncomePauseMonths(0);
  };

  const computed = useMemo(() => {
    if (!goal) return null;
    const baseMetrics = calculateGoalMetrics(goal, assumptions);
    const modMetrics = calculateGoalMetrics(goal, assumptions, {
      inflationRate: inflationPct / 100,
      growthShockPct: marketShockPct,
      extraMonthly,
      incomePauseMonths,
    });
    const baseProb = calculateProbabilityScore(goal, baseMetrics, profile);
    const modGoal: Goal = {
      ...goal,
      monthlyContribution: Math.max(0, goal.monthlyContribution + extraMonthly),
      inflationRate: inflationPct / 100,
    };
    const modProb = calculateProbabilityScore(modGoal, modMetrics, profile, {
      inflationRate: inflationPct / 100,
      marketShockPct,
    });
    const chartData = baseMetrics.projection.map((pt, idx) => ({
      month: pt.month,
      original: pt.totalCorpus,
      modified: modMetrics.projection[idx]?.totalCorpus ?? pt.totalCorpus,
      target: Math.round(modMetrics.discountedTarget),
    }));
    return { baseMetrics, modMetrics, baseProb, modProb, chartData };
  }, [goal, assumptions, profile, marketShockPct, inflationPct, extraMonthly, incomePauseMonths]);

  if (!goal || !computed) {
    return (
      <div className="arthly-card p-8 text-center text-sm text-muted">
        Create a goal first to run What-If stress tests.
      </div>
    );
  }

  const corpusDiff = computed.modMetrics.projectedCorpus - computed.baseMetrics.projectedCorpus;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink">What-If Simulator</h1>
          <p className="text-sm text-muted">
            Stress-test <strong className="text-ink">{goal.title}</strong> against market swings,
            inflation spikes, raises, and income pauses.
          </p>
        </div>
        <button
          onClick={reset}
          className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-ink shadow-sm hover:bg-[#FAF9FC]"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset Baseline
        </button>
      </div>

      {/* Scenarios A–E */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {WHAT_IF_SCENARIOS.map((s) => {
          const active = selectedId === s.id;
          return (
            <button
              key={s.id}
              onClick={() => applyPreset(s.id)}
              className={`rounded-2xl border p-3.5 text-left transition ${
                active
                  ? 'border-primary bg-[#FFF0F7] shadow-sm ring-2 ring-primary/15'
                  : 'border-border bg-white hover:border-primary/40'
              }`}
            >
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-ink text-[11px] font-extrabold text-white">
                {s.code}
              </span>
              <div className="mt-2 text-xs font-extrabold text-ink">{s.name}</div>
              <p className="mt-1 text-[11px] leading-snug text-muted">{s.subtitle}</p>
            </button>
          );
        })}
      </div>

      {/* Fine-tune sliders + Comparison Chart */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="arthly-card space-y-5 p-5 sm:p-6 lg:col-span-4">
          <h3 className="text-sm font-extrabold text-ink">Fine-Tune Scenario</h3>

          <label className="block">
            <div className="flex justify-between text-xs font-bold">
              <span className="text-muted">Equity Market Shock</span>
              <span className={marketShockPct < 0 ? 'text-accent' : 'text-success'}>
                {marketShockPct > 0 ? `+${marketShockPct}%` : `${marketShockPct}%`}
              </span>
            </div>
            <input
              type="range"
              min={-35}
              max={35}
              step={5}
              value={marketShockPct}
              onChange={(e) => {
                setSelectedId('custom');
                setMarketShockPct(Number(e.target.value));
              }}
              className="arthly-slider mt-2 w-full"
            />
          </label>

          <label className="block">
            <div className="flex justify-between text-xs font-bold">
              <span className="text-muted">Inflation Rate</span>
              <span className="text-primary">{inflationPct}%</span>
            </div>
            <input
              type="range"
              min={3}
              max={12}
              step={1}
              value={inflationPct}
              onChange={(e) => {
                setSelectedId('custom');
                setInflationPct(Number(e.target.value));
              }}
              className="arthly-slider mt-2 w-full"
            />
          </label>

          <label className="block">
            <div className="flex justify-between text-xs font-bold">
              <span className="text-muted">Extra Monthly SIP</span>
              <span className="text-success">+{formatINR(extraMonthly, masked)}/mo</span>
            </div>
            <input
              type="range"
              min={0}
              max={5000}
              step={250}
              value={extraMonthly}
              onChange={(e) => {
                setSelectedId('custom');
                setExtraMonthly(Number(e.target.value));
              }}
              className="arthly-slider mt-2 w-full"
            />
          </label>

          <label className="block">
            <div className="flex justify-between text-xs font-bold">
              <span className="text-muted">Income Pause</span>
              <span className="text-accent">{incomePauseMonths} months</span>
            </div>
            <input
              type="range"
              min={0}
              max={6}
              step={1}
              value={incomePauseMonths}
              onChange={(e) => {
                setSelectedId('custom');
                setIncomePauseMonths(Number(e.target.value));
              }}
              className="arthly-slider mt-2 w-full"
            />
          </label>

          <div className="border-t border-border pt-4">
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-[#FAF9FC] p-3">
                <div className="text-muted">Original Date</div>
                <div className="mt-0.5 font-extrabold text-ink">
                  {computed.baseMetrics.estimatedAchievementDate}
                </div>
              </div>
              <div className="rounded-xl bg-[#FFF0F7] p-3">
                <div className="text-muted">Modified Date</div>
                <div className="mt-0.5 font-extrabold text-primary">
                  {computed.modMetrics.estimatedAchievementDate}
                </div>
              </div>
              <div className="rounded-xl bg-[#FAF9FC] p-3">
                <div className="text-muted">Req. Monthly SIP</div>
                <div className="mt-0.5 font-extrabold text-ink">
                  {formatINR(computed.modMetrics.requiredMonthlySip, masked)}
                </div>
              </div>
              <div className="rounded-xl bg-[#FAF9FC] p-3">
                <div className="text-muted">Corpus Delta</div>
                <div
                  className={`mt-0.5 font-extrabold ${
                    corpusDiff >= 0 ? 'text-success' : 'text-[#C25D16]'
                  }`}
                >
                  {corpusDiff >= 0 ? '+' : ''}
                  {formatINR(corpusDiff, masked)}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="arthly-card p-5 sm:p-6 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
            <div>
              <h3 className="text-base font-extrabold text-ink">
                Original Plan vs Modified Scenario
              </h3>
              <p className="text-xs text-muted">
                Final corpus:{' '}
                <strong className="text-ink">
                  {formatINR(computed.baseMetrics.projectedCorpus, masked)}
                </strong>{' '}
                →{' '}
                <strong className="text-primary">
                  {formatINR(computed.modMetrics.projectedCorpus, masked)}
                </strong>
              </p>
            </div>
            <div className="rounded-full bg-[#FAF9FC] px-3 py-1 text-xs font-bold">
              Probability: {computed.baseProb.score}% →{' '}
              <span className="text-primary">{computed.modProb.score}%</span>
            </div>
          </div>

          <div className="h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={computed.chartData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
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
                  formatter={(val: number, name: string) => [formatINR(val, masked), name]}
                />
                <Line
                  type="monotone"
                  dataKey="original"
                  name="Original Plan"
                  stroke="#20B67A"
                  strokeWidth={2.5}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="modified"
                  name="Modified Scenario"
                  stroke="#F20A83"
                  strokeWidth={3}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="target"
                  name="Adjusted Target"
                  stroke="#FF9B54"
                  strokeWidth={2}
                  strokeDasharray="6 4"
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Explainable Probability Model Breakdown */}
      <div className="arthly-card p-5 sm:p-6">
        <div className="grid items-center gap-6 md:grid-cols-12">
          <div className="md:col-span-4">
            <h3 className="mb-3 text-center text-sm font-extrabold text-ink">
              Modified Probability Score
            </h3>
            <ProbabilityRing result={computed.modProb} size={150} />
          </div>
          <div className="md:col-span-8">
            <h4 className="text-sm font-extrabold text-ink">
              Transparent Scoring Factors (Illustrative Model)
            </h4>
            <p className="mb-4 mt-1 text-xs text-muted">
              Calculated from savings rate, time remaining, required contribution, volatility fit,
              and price stability. Not a statistically validated financial prediction.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {computed.modProb.factors.map((f) => (
                <div key={f.label} className="rounded-xl bg-[#FAF9FC] p-3">
                  <div className="flex justify-between text-xs font-bold text-ink">
                    <span>{f.label}</span>
                    <span>
                      {f.impact}/{f.max}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E8E3EE]">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${Math.round((f.impact / f.max) * 100)}%` }}
                    />
                  </div>
                  <p className="mt-1 text-[11px] text-muted">{f.note}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

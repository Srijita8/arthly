import type {
  EmiBreakdown,
  FinancialAssumptions,
  Goal,
  GoalMetrics,
  ProbabilityResult,
  ProjectionPoint,
  UserProfile,
} from '../types/arthly';
import { addMonthsIso, clamp, formatDateShort } from './format';

/**
 * Exact prompt formula:
 * Future Goal Price = Current Price × (1 + Inflation Rate)^Years
 */
export function calcFutureGoalPrice(
  currentPrice: number,
  inflationRate: number,
  years: number
): number {
  return currentPrice * Math.pow(1 + inflationRate, Math.max(0, years));
}

export function monthsBetweenNowAnd(targetDateIso: string, refDate = new Date()): number {
  const target = new Date(targetDateIso);
  if (Number.isNaN(target.getTime())) return 24;
  const diffMonths =
    (target.getFullYear() - refDate.getFullYear()) * 12 +
    (target.getMonth() - refDate.getMonth());
  return clamp(diffMonths, 1, 240);
}

/**
 * Beginning-of-month SIP simulation splitting Safe and Growth buckets cleanly.
 * Matches Arthly's example (₹40k initial 70/30 + ₹3k/mo 40/60 at 7%/11% -> ~₹1,26,646 over 24m).
 */
export function simulateBuckets(params: {
  initialAmount: number;
  monthlyAmount: number;
  months: number;
  initialSafePct: number;
  monthlySafePct: number;
  safeAnnualReturn: number;
  growthAnnualReturn: number;
  growthShockPct?: number; // applied to growth corpus (e.g. -15 or +25)
  incomePauseMonths?: number;
  discountedTarget?: number;
}): {
  safeCorpus: number;
  growthCorpus: number;
  totalCorpus: number;
  totalInvested: number;
  projection: ProjectionPoint[];
} {
  const {
    initialAmount,
    monthlyAmount,
    months,
    initialSafePct,
    monthlySafePct,
    safeAnnualReturn,
    growthAnnualReturn,
    growthShockPct = 0,
    incomePauseMonths = 0,
    discountedTarget = 0,
  } = params;

  const initSafe = initialAmount * (clamp(initialSafePct, 0, 100) / 100);
  const initGrowth = initialAmount - initSafe;
  const mSafe = monthlyAmount * (clamp(monthlySafePct, 0, 100) / 100);
  const mGrowth = monthlyAmount - mSafe;

  const rSafe = safeAnnualReturn / 12;
  const rGrowth = growthAnnualReturn / 12;

  let safe = initSafe;
  let growth = initGrowth;
  let invested = initialAmount;

  const shockMonth = Math.max(1, Math.floor(months * 0.5));
  const projection: ProjectionPoint[] = [
    {
      month: 0,
      label: 'Now',
      invested: Math.round(invested),
      safeBalance: Math.round(safe),
      growthBalance: Math.round(growth),
      totalCorpus: Math.round(safe + growth),
      targetLine: Math.round(discountedTarget),
    },
  ];

  for (let m = 1; m <= months; m++) {
    const isPaused = m <= incomePauseMonths;
    if (!isPaused) {
      safe += mSafe;
      growth += mGrowth;
      invested += monthlyAmount;
    }
    safe *= 1 + rSafe;
    growth *= 1 + rGrowth;

    if (growthShockPct !== 0 && m === shockMonth) {
      growth = Math.max(0, growth * (1 + growthShockPct / 100));
    }

    const total = safe + growth;
    projection.push({
      month: m,
      label: m % 6 === 0 || m === months ? `M${m}` : '',
      invested: Math.round(invested),
      safeBalance: Math.round(safe),
      growthBalance: Math.round(growth),
      totalCorpus: Math.round(total),
      targetLine: Math.round(discountedTarget),
    });
  }

  return {
    safeCorpus: safe,
    growthCorpus: growth,
    totalCorpus: safe + growth,
    totalInvested: invested,
    projection,
  };
}

export function calcRequiredMonthlySip(
  targetCorpus: number,
  initialSavings: number,
  blendedAnnualReturn: number,
  months: number
): number {
  const m = Math.max(1, months);
  const r = blendedAnnualReturn / 12;
  const fvInitial = initialSavings * Math.pow(1 + r, m);
  const neededFromSip = targetCorpus - fvInitial;
  if (neededFromSip <= 0) return 0;
  if (r <= 0.00001) return Math.ceil(neededFromSip / m);
  const annuityFactor = ((Math.pow(1 + r, m) - 1) / r) * (1 + r);
  return Math.ceil(neededFromSip / annuityFactor);
}

export function estimateMonthsToReach(
  targetCorpus: number,
  initialSavings: number,
  monthlyAmount: number,
  initialSafePct: number,
  monthlySafePct: number,
  safeAnnualReturn: number,
  growthAnnualReturn: number,
  growthShockPct = 0,
  incomePauseMonths = 0
): number {
  if (initialSavings >= targetCorpus) return 0;
  const rSafe = safeAnnualReturn / 12;
  const rGrowth = growthAnnualReturn / 12;
  let safe = initialSavings * (initialSafePct / 100);
  let growth = initialSavings - safe;
  const mSafe = monthlyAmount * (monthlySafePct / 100);
  const mGrowth = monthlyAmount - mSafe;
  let shocked = false;

  for (let m = 1; m <= 180; m++) {
    if (m > incomePauseMonths) {
      safe += mSafe;
      growth += mGrowth;
    }
    safe *= 1 + rSafe;
    growth *= 1 + rGrowth;
    if (growthShockPct !== 0 && !shocked && m === 12) {
      growth = Math.max(0, growth * (1 + growthShockPct / 100));
      shocked = true;
    }
    if (safe + growth >= targetCorpus) return m;
  }
  return 180;
}

export function calculateGoalMetrics(
  goal: Goal,
  assumptions: FinancialAssumptions,
  overrides?: {
    inflationRate?: number;
    growthShockPct?: number;
    extraMonthly?: number;
    incomePauseMonths?: number;
    initialSafePct?: number;
    monthlySafePct?: number;
    monthsOverride?: number;
  }
): GoalMetrics {
  const monthsRemaining = overrides?.monthsOverride ?? monthsBetweenNowAnd(goal.targetDate);
  const yearsRemaining = monthsRemaining / 12;
  const inflationRate = overrides?.inflationRate ?? goal.inflationRate ?? assumptions.inflationRate;
  const initialSafePct = overrides?.initialSafePct ?? goal.initialSafePct;
  const monthlySafePct = overrides?.monthlySafePct ?? goal.monthlySafePct;
  const monthlyAmount = Math.max(0, goal.monthlyContribution + (overrides?.extraMonthly ?? 0));

  const futureGoalPrice = calcFutureGoalPrice(goal.currentPrice, inflationRate, yearsRemaining);
  const discountedTarget = Math.max(0, futureGoalPrice - (goal.appliedDiscount || 0));

  const sim = simulateBuckets({
    initialAmount: goal.existingSavings,
    monthlyAmount,
    months: monthsRemaining,
    initialSafePct,
    monthlySafePct,
    safeAnnualReturn: assumptions.safeReturn,
    growthAnnualReturn: assumptions.growthReturn,
    growthShockPct: overrides?.growthShockPct ?? 0,
    incomePauseMonths: overrides?.incomePauseMonths ?? 0,
    discountedTarget,
  });

  const avgGrowthWeight =
    ((100 - initialSafePct) * 0.35 + (100 - monthlySafePct) * 0.65) / 100;
  const blendedReturn =
    assumptions.safeReturn * (1 - avgGrowthWeight) + assumptions.growthReturn * avgGrowthWeight;

  const estimatedReturns = sim.totalCorpus - sim.totalInvested;
  const gap = discountedTarget - sim.totalCorpus;
  const completionPct =
    discountedTarget > 0 ? clamp((goal.existingSavings / discountedTarget) * 100, 0, 100) : 100;
  const requiredMonthlySip = calcRequiredMonthlySip(
    discountedTarget,
    goal.existingSavings,
    blendedReturn,
    monthsRemaining
  );
  const estMonths = estimateMonthsToReach(
    discountedTarget,
    goal.existingSavings,
    monthlyAmount,
    initialSafePct,
    monthlySafePct,
    assumptions.safeReturn,
    assumptions.growthReturn,
    overrides?.growthShockPct ?? 0,
    overrides?.incomePauseMonths ?? 0
  );

  const nextSipDateObj = new Date();
  nextSipDateObj.setDate(5);
  if (nextSipDateObj <= new Date()) {
    nextSipDateObj.setMonth(nextSipDateObj.getMonth() + 1);
  }
  const nextSipDate = nextSipDateObj.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const effectiveNowPrice = Math.max(0, goal.currentPrice - (goal.appliedDiscount || 0));

  return {
    monthsRemaining,
    yearsRemaining,
    effectiveNowPrice,
    futureGoalPrice,
    discountedTarget,
    totalInvested: sim.totalInvested,
    safeCorpus: sim.safeCorpus,
    growthCorpus: sim.growthCorpus,
    projectedCorpus: sim.totalCorpus,
    estimatedReturns,
    blendedReturn,
    gap,
    completionPct,
    requiredMonthlySip,
    estimatedAchievementDate: formatDateShort(addMonthsIso(estMonths)),
    nextSipDate,
    projection: sim.projection,
  };
}

export function calculateEmiBreakdown(
  goal: Goal,
  assumptions: FinancialAssumptions
): EmiBreakdown {
  const productPrice = goal.currentPrice;
  const downPayment =
    goal.emiDownPayment !== undefined
      ? Math.min(goal.emiDownPayment, productPrice)
      : Math.round(productPrice * assumptions.emiDownPaymentPct);
  const loanPrincipal = Math.max(0, productPrice - downPayment);
  const interestRate = goal.emiInterestRate ?? assumptions.emiInterestRate;
  const tenureMonths = goal.emiMonths ?? assumptions.emiMonths;
  const mr = interestRate / 12;

  const monthlyEmi =
    loanPrincipal === 0 || mr <= 0
      ? loanPrincipal / Math.max(1, tenureMonths)
      : (loanPrincipal * mr * Math.pow(1 + mr, tenureMonths)) /
        (Math.pow(1 + mr, tenureMonths) - 1);

  const totalRepayment = downPayment + monthlyEmi * tenureMonths;
  const totalInterest = totalRepayment - productPrice;

  return {
    productPrice,
    downPayment,
    loanPrincipal,
    interestRate,
    tenureMonths,
    monthlyEmi,
    totalInterest,
    totalRepayment,
  };
}

/**
 * Transparent, illustrative Goal Achievement Probability Scoring Model.
 * Explicitly NOT a statistically validated prediction.
 */
export function calculateProbabilityScore(
  goal: Goal,
  metrics: GoalMetrics,
  profile: UserProfile,
  opts?: { inflationRate?: number; marketShockPct?: number }
): ProbabilityResult {
  const monthlyContrib = Math.max(0, goal.monthlyContribution);
  const req = Math.max(1, metrics.requiredMonthlySip);
  const coverageRatio = metrics.projectedCorpus / Math.max(1, metrics.discountedTarget);

  // 1. Contribution adequacy (max 30)
  const contribScore = clamp(Math.round((monthlyContrib / req) * 28), 0, 30);

  // 2. Savings rate buffer relative to income (max 20)
  const savingsRate = profile.monthlySalary > 0 ? monthlyContrib / profile.monthlySalary : 0;
  const savingsRateScore = clamp(Math.round((savingsRate / 0.15) * 18) + (coverageRatio >= 1 ? 2 : 0), 4, 20);

  // 3. Time horizon cushion (max 20)
  const timeScore =
    metrics.monthsRemaining >= 24
      ? 18
      : metrics.monthsRemaining >= 15
      ? 15
      : metrics.monthsRemaining >= 9
      ? 11
      : 7;

  // 4. Portfolio volatility fit relative to horizon (max 15)
  const growthShare = 100 - goal.monthlySafePct;
  const idealGrowth = metrics.monthsRemaining <= 6 ? 15 : metrics.monthsRemaining <= 12 ? 35 : 60;
  const volDiff = Math.abs(growthShare - idealGrowth);
  const volatilityScore = clamp(Math.round(15 - volDiff * 0.16), 4, 15);

  // 5. Price & market stability factor (max 15)
  const infl = opts?.inflationRate ?? goal.inflationRate;
  const shock = opts?.marketShockPct ?? 0;
  const inflationPenalty = infl > 0.06 ? (infl - 0.06) * 140 : 0;
  const shockAdjust = shock < 0 ? Math.abs(shock) * 0.35 : -Math.min(4, shock * 0.12);
  const priceStabilityScore = clamp(Math.round(12 - inflationPenalty - shockAdjust), 2, 15);

  const raw = contribScore + savingsRateScore + timeScore + volatilityScore + priceStabilityScore;
  const score = clamp(raw, 8, 96);

  const band: ProbabilityResult['band'] =
    score >= 80 ? 'Strong' : score >= 65 ? 'On Track' : score >= 45 ? 'Watchlist' : 'At Risk';

  return {
    score,
    band,
    factors: [
      {
        label: 'Contribution Adequacy',
        impact: contribScore,
        max: 30,
        note: `Current SIP vs ${metrics.requiredMonthlySip > 0 ? 'required pace' : 'goal surplus'}.`,
      },
      {
        label: 'Savings Rate Health',
        impact: savingsRateScore,
        max: 20,
        note: `${(savingsRate * 100).toFixed(1)}% of monthly income directed to goal.`,
      },
      {
        label: 'Time Remaining Cushion',
        impact: timeScore,
        max: 20,
        note: `${metrics.monthsRemaining} months left to compound and adjust.`,
      },
      {
        label: 'Volatility Fit',
        impact: volatilityScore,
        max: 15,
        note: `${growthShare}% Growth exposure vs ${idealGrowth}% horizon guideline.`,
      },
      {
        label: 'Price & Market Sensitivity',
        impact: priceStabilityScore,
        max: 15,
        note: `Inflation at ${(infl * 100).toFixed(1)}%${shock ? `, shock ${shock > 0 ? '+' : ''}${shock}%` : ''}.`,
      },
    ],
  };
}

/**
 * Six-month glidepath schedule tapering Growth exposure down to protect near-term purchases.
 */
export function buildSixMonthGlidepath(currentGrowthPct: number) {
  const start = clamp(currentGrowthPct, 10, 85);
  const targets = [
    { label: '6 mo out', safe: clamp(100 - start, 20, 90), growth: start },
    { label: '5 mo out', safe: clamp(100 - Math.round(start * 0.8), 25, 92), growth: Math.round(start * 0.8) },
    { label: '4 mo out', safe: clamp(100 - Math.round(start * 0.6), 35, 94), growth: Math.round(start * 0.6) },
    { label: '3 mo out', safe: clamp(100 - Math.round(start * 0.4), 50, 95), growth: Math.round(start * 0.4) },
    { label: '2 mo out', safe: clamp(100 - Math.round(start * 0.2), 65, 97), growth: Math.round(start * 0.2) },
    { label: '1 mo out', safe: 95, growth: 5 },
    { label: 'Purchase', safe: 100, growth: 0 },
  ];
  return targets;
}

// Pure Arthly Financial Math Engine (supports 5% default inflation, deal price overrides, next SIP date)

export function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

export function formatINR(value, masked = false) {
  if (masked) return '₹•••••';
  const rounded = Math.round(Number.isFinite(value) ? value : 0);
  const abs = Math.abs(rounded);
  const formatted = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(abs);
  return rounded < 0 ? `-₹${formatted}` : `₹${formatted}`;
}

export function formatDateShort(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
}

export function formatDateFull(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function addMonthsIso(months, base = new Date()) {
  const d = new Date(base.getFullYear(), base.getMonth() + Math.max(0, Math.round(months)), 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(Math.min(28, base.getDate())).padStart(2, '0')}`;
}

export function getNextSipDate(dayOfMonth = 5) {
  const now = new Date();
  let d = new Date(now.getFullYear(), now.getMonth(), dayOfMonth);
  if (d <= now) d = new Date(now.getFullYear(), now.getMonth() + 1, dayOfMonth);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function calcFutureGoalPrice(currentPrice, inflationRate, years) {
  return currentPrice * Math.pow(1 + inflationRate, Math.max(0, years));
}

export function monthsBetweenNowAnd(targetDateIso, ref = new Date()) {
  const target = new Date(targetDateIso);
  if (Number.isNaN(target.getTime())) return 12;
  return clamp((target.getFullYear() - ref.getFullYear()) * 12 + (target.getMonth() - ref.getMonth()), 1, 240);
}

export function getEffectivePrice(goal) {
  if (!goal) return 0;
  const base = Number(goal.currentPrice) || 0;
  if (goal.appliedDealId && Number(goal.appliedDiscount) > 0) {
    return Math.max(0, base - Number(goal.appliedDiscount));
  }
  return Math.max(0, base);
}

export function simulateBuckets({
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
}) {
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

  const projection = [{
    month: 0,
    invested: Math.round(invested),
    safeBalance: Math.round(safe),
    growthBalance: Math.round(growth),
    totalCorpus: Math.round(safe + growth),
    targetLine: Math.round(discountedTarget),
  }];

  for (let m = 1; m <= months; m++) {
    if (m > incomePauseMonths) {
      safe += mSafe;
      growth += mGrowth;
      invested += monthlyAmount;
    }
    safe *= 1 + rSafe;
    growth *= 1 + rGrowth;
    if (growthShockPct !== 0 && m === shockMonth) {
      growth = Math.max(0, growth * (1 + growthShockPct / 100));
    }
    projection.push({
      month: m,
      invested: Math.round(invested),
      safeBalance: Math.round(safe),
      growthBalance: Math.round(growth),
      totalCorpus: Math.round(safe + growth),
      targetLine: Math.round(discountedTarget),
    });
  }

  return { safeCorpus: safe, growthCorpus: growth, totalCorpus: safe + growth, totalInvested: invested, projection };
}

export function calcRequiredMonthlySip(targetCorpus, initialSavings, blendedAnnualReturn, months) {
  const m = Math.max(1, months);
  const r = blendedAnnualReturn / 12;
  const fvInit = initialSavings * Math.pow(1 + r, m);
  const need = targetCorpus - fvInit;
  if (need <= 0) return 0;
  if (r <= 0.00001) return Math.ceil(need / m);
  return Math.ceil(need / (((Math.pow(1 + r, m) - 1) / r) * (1 + r)));
}

export function estimateMonthsToReach(
  targetCorpus,
  initialSavings,
  monthlyAmount,
  initialSafePct,
  monthlySafePct,
  safeAnnualReturn,
  growthAnnualReturn,
  growthShockPct = 0,
  incomePauseMonths = 0
) {
  if (initialSavings >= targetCorpus) return 0;
  const rSafe = safeAnnualReturn / 12;
  const rGrowth = growthAnnualReturn / 12;
  let safe = initialSavings * (initialSafePct / 100);
  let growth = initialSavings - safe;
  const mSafe = monthlyAmount * (monthlySafePct / 100);
  const mGrowth = monthlyAmount - mSafe;
  let shocked = false;
  for (let m = 1; m <= 180; m++) {
    if (m > incomePauseMonths) { safe += mSafe; growth += mGrowth; }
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

export function calculateGoalMetrics(goal, assumptions, overrides = {}) {
  const monthsRemaining = overrides.monthsOverride ?? (goal.targetMonths ? clamp(Number(goal.targetMonths), 1, 240) : monthsBetweenNowAnd(goal.targetDate));
  const yearsRemaining = monthsRemaining / 12;
  const inflationRate = overrides.inflationRate ?? goal.inflationRate ?? assumptions.inflationRate ?? 0.05;
  const initialSafePct = overrides.initialSafePct ?? goal.initialSafePct ?? 70;
  const monthlySafePct = overrides.monthlySafePct ?? goal.monthlySafePct ?? 40;
  const monthlyAmount = Math.max(0, (Number(goal.monthlyContribution) || 0) + (overrides.extraMonthly ?? 0));
  const initialAmount = Math.max(0, Number(goal.existingSavings) || 0);

  const rawFuturePrice = calcFutureGoalPrice(Number(goal.currentPrice) || 0, inflationRate, yearsRemaining);
  const effectiveNowPrice = getEffectivePrice(goal);
  const discountedTarget = calcFutureGoalPrice(effectiveNowPrice, inflationRate, yearsRemaining);

  const sim = simulateBuckets({
    initialAmount,
    monthlyAmount,
    months: monthsRemaining,
    initialSafePct,
    monthlySafePct,
    safeAnnualReturn: assumptions.safeReturn,
    growthAnnualReturn: assumptions.growthReturn,
    growthShockPct: overrides.growthShockPct ?? 0,
    incomePauseMonths: overrides.incomePauseMonths ?? 0,
    discountedTarget,
  });

  const avgGrowthWeight = ((100 - initialSafePct) * 0.35 + (100 - monthlySafePct) * 0.65) / 100;
  const blendedReturn = assumptions.safeReturn * (1 - avgGrowthWeight) + assumptions.growthReturn * avgGrowthWeight;
  const estimatedReturns = sim.totalCorpus - sim.totalInvested;
  const gap = discountedTarget - sim.totalCorpus;
  const completionPct = discountedTarget > 0 ? clamp((initialAmount / discountedTarget) * 100, 0, 100) : 100;
  const requiredMonthlySip = calcRequiredMonthlySip(discountedTarget, initialAmount, blendedReturn, monthsRemaining);
  const estMonths = estimateMonthsToReach(
    discountedTarget,
    initialAmount,
    monthlyAmount,
    initialSafePct,
    monthlySafePct,
    assumptions.safeReturn,
    assumptions.growthReturn,
    overrides.growthShockPct ?? 0,
    overrides.incomePauseMonths ?? 0
  );

  return {
    monthsRemaining,
    yearsRemaining,
    inflationRate,
    effectiveNowPrice,
    futureGoalPrice: rawFuturePrice,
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
    nextSipDate: getNextSipDate(5),
    projection: sim.projection,
  };
}

export function calculateEmiBreakdown(goal, assumptions) {
  const productPrice = Math.max(0, Number(goal.currentPrice) || 0);
  const downPayment = goal.emiDownPayment !== undefined
    ? Math.min(Number(goal.emiDownPayment) || 0, productPrice)
    : Math.round(productPrice * (assumptions.emiDownPaymentPct ?? 0.15));
  const loanPrincipal = Math.max(0, productPrice - downPayment);
  const interestRate = goal.emiInterestRate ?? assumptions.emiInterestRate ?? 0.12;
  const tenureMonths = goal.emiMonths ?? assumptions.emiMonths ?? 24;
  const mr = interestRate / 12;
  const monthlyEmi = loanPrincipal === 0 || mr <= 0
    ? loanPrincipal / Math.max(1, tenureMonths)
    : (loanPrincipal * mr * Math.pow(1 + mr, tenureMonths)) / (Math.pow(1 + mr, tenureMonths) - 1);
  const totalRepayment = downPayment + monthlyEmi * tenureMonths;
  return {
    productPrice,
    downPayment,
    loanPrincipal,
    interestRate,
    tenureMonths,
    monthlyEmi,
    totalInterest: totalRepayment - productPrice,
    totalRepayment,
  };
}

export function calculateProbabilityScore(goal, metrics, profile, opts = {}) {
  const monthlyContrib = Math.max(0, Number(goal.monthlyContribution) || 0);
  const req = Math.max(1, metrics.requiredMonthlySip);
  const coverage = metrics.projectedCorpus / Math.max(1, metrics.discountedTarget);

  const contribScore = metrics.requiredMonthlySip === 0 ? 30 : clamp(Math.round((monthlyContrib / req) * 28), 0, 30);
  const salary = Math.max(1, Number(profile.monthlySalary) || 35000);
  const savingsRate = monthlyContrib / salary;
  const savingsRateScore = clamp(Math.round((savingsRate / 0.15) * 16) + (coverage >= 1 ? 4 : 0), 4, 20);
  const timeScore = metrics.monthsRemaining >= 24 ? 18 : metrics.monthsRemaining >= 15 ? 15 : metrics.monthsRemaining >= 9 ? 11 : 8;
  const growthShare = 100 - (goal.monthlySafePct ?? 40);
  const idealGrowth = metrics.monthsRemaining <= 6 ? 15 : metrics.monthsRemaining <= 12 ? 35 : 60;
  const volatilityScore = clamp(Math.round(15 - Math.abs(growthShare - idealGrowth) * 0.16), 4, 15);
  const infl = opts.inflationRate ?? goal.inflationRate ?? 0.05;
  const shock = opts.marketShockPct ?? 0;
  const inflPen = infl > 0.05 ? (infl - 0.05) * 140 : 0;
  const shockAdj = shock < 0 ? Math.abs(shock) * 0.35 : -Math.min(4, shock * 0.12);
  const priceScore = clamp(Math.round(12 - inflPen - shockAdj), 2, 15);

  const score = clamp(contribScore + savingsRateScore + timeScore + volatilityScore + priceScore, 8, 96);
  const band = score >= 80 ? 'Strong' : score >= 65 ? 'On Track' : score >= 45 ? 'Watchlist' : 'At Risk';

  return {
    score,
    band,
    factors: [
      { label: 'Contribution Adequacy', impact: contribScore, max: 30, note: `Current SIP vs ${metrics.requiredMonthlySip > 0 ? 'required pace' : 'goal surplus'}.` },
      { label: 'Savings Rate Health', impact: savingsRateScore, max: 20, note: `${(savingsRate * 100).toFixed(1)}% of monthly income directed to goal.` },
      { label: 'Time Remaining Cushion', impact: timeScore, max: 20, note: `${metrics.monthsRemaining} months left to compound and adjust.` },
      { label: 'Volatility Fit', impact: volatilityScore, max: 15, note: `${growthShare}% Growth exposure vs ${idealGrowth}% horizon guideline.` },
      { label: 'Price & Market Sensitivity', impact: priceScore, max: 15, note: `Inflation at ${(infl * 100).toFixed(1)}%${shock ? `, shock ${shock > 0 ? '+' : ''}${shock}%` : ''}.` },
    ],
  };
}

export function buildSixMonthGlidepath(currentGrowthPct) {
  const s = clamp(currentGrowthPct, 10, 85);
  return [
    { label: '6 mo out', safe: clamp(100 - s, 20, 90), growth: s },
    { label: '5 mo out', safe: clamp(100 - Math.round(s * 0.8), 25, 92), growth: Math.round(s * 0.8) },
    { label: '4 mo out', safe: clamp(100 - Math.round(s * 0.6), 35, 94), growth: Math.round(s * 0.6) },
    { label: '3 mo out', safe: clamp(100 - Math.round(s * 0.4), 50, 95), growth: Math.round(s * 0.4) },
    { label: '2 mo out', safe: clamp(100 - Math.round(s * 0.2), 65, 97), growth: Math.round(s * 0.2) },
    { label: '1 mo out', safe: 95, growth: 5 },
    { label: 'Purchase', safe: 100, growth: 0 },
  ];
}

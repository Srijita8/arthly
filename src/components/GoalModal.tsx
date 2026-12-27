import React, { useMemo, useState } from 'react';
import { X, Calculator } from 'lucide-react';
import type { FinancialAssumptions, Goal, GoalCategory } from '../types/arthly';
import { CATEGORY_META } from '../data/seed';
import {
  calcFutureGoalPrice,
  calcRequiredMonthlySip,
  monthsBetweenNowAnd,
} from '../lib/finance';
import { addMonthsIso, formatINR } from '../lib/format';

interface GoalModalProps {
  initial?: Goal | null;
  assumptions: FinancialAssumptions;
  onClose: () => void;
  onSave: (goal: Goal) => void;
}

const CATEGORIES: GoalCategory[] = ['Vehicles', 'Laptops', 'Travel', 'Wedding', 'Education', 'Custom Goal'];

export const GoalModal: React.FC<GoalModalProps> = ({
  initial,
  assumptions,
  onClose,
  onSave,
}) => {
  const [category, setCategory] = useState<GoalCategory>(initial?.category ?? 'Laptops');
  const [title, setTitle] = useState(initial?.title ?? '');
  const [currentPrice, setCurrentPrice] = useState(
    String(initial?.currentPrice ?? CATEGORY_META.Laptops.defaultPrice)
  );
  const [targetDate, setTargetDate] = useState(
    initial?.targetDate ?? addMonthsIso(CATEGORY_META.Laptops.defaultMonths)
  );
  const [existingSavings, setExistingSavings] = useState(
    String(initial?.existingSavings ?? 20000)
  );
  const [monthlyContribution, setMonthlyContribution] = useState(
    String(initial?.monthlyContribution ?? 3500)
  );
  const [inflationRate, setInflationRate] = useState(
    String(Math.round((initial?.inflationRate ?? assumptions.inflationRate) * 1000) / 10)
  );
  const [error, setError] = useState('');

  const handleSelectCategory = (cat: GoalCategory) => {
    setCategory(cat);
    if (!initial) {
      setCurrentPrice(String(CATEGORY_META[cat].defaultPrice));
      setTargetDate(addMonthsIso(CATEGORY_META[cat].defaultMonths));
    }
  };

  const preview = useMemo(() => {
    const price = Math.max(0, Number(currentPrice) || 0);
    const savings = Math.max(0, Number(existingSavings) || 0);
    const infl = Math.max(0, Number(inflationRate) || 0) / 100;
    const months = monthsBetweenNowAnd(targetDate);
    const years = months / 12;
    const futurePrice = calcFutureGoalPrice(price, infl, years);
    const blended = 0.4 * assumptions.safeReturn + 0.6 * assumptions.growthReturn;
    const requiredSip = calcRequiredMonthlySip(futurePrice, savings, blended, months);
    return { months, years, futurePrice, requiredSip };
  }, [currentPrice, existingSavings, inflationRate, targetDate, assumptions]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const price = Number(currentPrice);
    const savings = Number(existingSavings);
    const monthly = Number(monthlyContribution);
    const infl = Number(inflationRate) / 100;

    if (!title.trim()) {
      setError('Give your goal a short, motivating name.');
      return;
    }
    if (!Number.isFinite(price) || price < 1000) {
      setError('Enter a valid product price (minimum ₹1,000).');
      return;
    }
    if (!Number.isFinite(savings) || savings < 0) {
      setError('Existing savings cannot be negative.');
      return;
    }
    if (!Number.isFinite(monthly) || monthly < 0) {
      setError('Monthly contribution cannot be negative.');
      return;
    }
    if (preview.months < 1) {
      setError('Choose a target date in the future.');
      return;
    }

    onSave({
      id: initial?.id ?? `goal-${Date.now()}`,
      name: title.trim(),
      title: title.trim(),
      brand: initial?.brand ?? category,
      category,
      image: initial?.image ?? CATEGORY_META[category].image,
      imageUrl: initial?.imageUrl ?? CATEGORY_META[category].image,
      mrp: price,
      currentPrice: price,
      dealPrice: initial?.dealPrice ?? price,
      dealSource: initial?.dealSource ?? 'Direct Offer',
      dealDiscount: initial?.dealDiscount ?? 0,
      targetMonths: preview.months,
      targetDate,
      existingSavings: savings,
      monthlyContribution: monthly,
      inflationRate: Math.max(0, Math.min(0.2, infl)),
      initialSafePct: initial?.initialSafePct ?? 70,
      monthlySafePct: initial?.monthlySafePct ?? 40,
      appliedDiscount: initial?.appliedDiscount ?? 0,
      appliedDealId: initial?.appliedDealId ?? null,
      emiDownPayment: initial?.emiDownPayment ?? Math.round(price * 0.15),
      emiInterestRate: initial?.emiInterestRate ?? assumptions.emiInterestRate,
      emiMonths: initial?.emiMonths ?? assumptions.emiMonths,
      notes: initial?.notes ?? '',
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 pb-4">
          <div>
            <h2 className="text-xl font-extrabold text-ink">
              {initial ? 'Edit Financial Goal' : 'Create a New Goal'}
            </h2>
            <p className="text-sm text-muted">
              Set your target date and savings — we calculate inflation-adjusted cost automatically.
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl bg-[#F5F4F7] p-2 text-muted hover:text-ink"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Category Picker */}
          <div>
            <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-muted">
              Goal Category
            </label>
            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
              {CATEGORIES.map((cat) => {
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => handleSelectCategory(cat)}
                    className={`overflow-hidden rounded-2xl border p-1.5 text-center transition ${
                      active
                        ? 'border-primary bg-[#FFF0F7] ring-2 ring-primary/25'
                        : 'border-border bg-[#FAF9FC] hover:border-primary/40'
                    }`}
                  >
                    <img
                      src={CATEGORY_META[cat].image}
                      alt={CATEGORY_META[cat].label}
                      className="h-12 w-full rounded-xl object-cover"
                    />
                    <div className="mt-1.5 text-[11px] font-bold text-ink">
                      {CATEGORY_META[cat].label}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block sm:col-span-2">
              <span className="text-xs font-bold text-muted">Goal Title</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={`e.g., My ${CATEGORY_META[category].label} Fund`}
                className="mt-1 w-full rounded-xl border border-border bg-[#FAF9FC] px-3.5 py-2.5 text-sm font-medium outline-none focus:border-primary focus:bg-white"
              />
            </label>

            <label className="block">
              <span className="text-xs font-bold text-muted">Current Market Price (₹)</span>
              <input
                type="number"
                min={1000}
                step={500}
                value={currentPrice}
                onChange={(e) => setCurrentPrice(e.target.value)}
                className="mt-1 w-full rounded-xl border border-border bg-[#FAF9FC] px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-primary focus:bg-white"
              />
            </label>

            <label className="block">
              <span className="text-xs font-bold text-muted">Target Purchase Date</span>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-border bg-[#FAF9FC] px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-primary focus:bg-white"
              />
            </label>

            <label className="block">
              <span className="text-xs font-bold text-muted">Existing Savings Assigned (₹)</span>
              <input
                type="number"
                min={0}
                step={500}
                value={existingSavings}
                onChange={(e) => setExistingSavings(e.target.value)}
                className="mt-1 w-full rounded-xl border border-border bg-[#FAF9FC] px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-primary focus:bg-white"
              />
            </label>

            <label className="block">
              <span className="text-xs font-bold text-muted">Monthly SIP Contribution (₹)</span>
              <input
                type="number"
                min={0}
                step={250}
                value={monthlyContribution}
                onChange={(e) => setMonthlyContribution(e.target.value)}
                className="mt-1 w-full rounded-xl border border-border bg-[#FAF9FC] px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-primary focus:bg-white"
              />
            </label>

            <label className="block sm:col-span-2">
              <div className="flex justify-between text-xs font-bold text-muted">
                <span>Expected Annual Inflation Rate</span>
                <span className="text-primary">{inflationRate}% p.a.</span>
              </div>
              <input
                type="range"
                min={2}
                max={12}
                step={0.5}
                value={inflationRate}
                onChange={(e) => setInflationRate(e.target.value)}
                className="arthly-slider mt-2 w-full"
              />
            </label>
          </div>

          {/* Live Formula Preview */}
          <div className="rounded-2xl bg-gradient-to-br from-[#FFF2F8] to-[#F5F4F7] p-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-primary">
              <Calculator className="h-4 w-4" /> Live Inflation-Adjusted Calculation
            </div>
            <div className="mt-2 grid gap-3 sm:grid-cols-3">
              <div>
                <div className="text-[11px] text-muted">Future Goal Price</div>
                <div className="text-lg font-extrabold text-ink">
                  {formatINR(preview.futurePrice)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-muted">Timeline</div>
                <div className="text-lg font-extrabold text-ink">
                  {preview.months} months
                </div>
              </div>
              <div>
                <div className="text-[11px] text-muted">Recommended SIP</div>
                <div className="text-lg font-extrabold text-primary">
                  {formatINR(preview.requiredSip)}/mo
                </div>
              </div>
            </div>
            <p className="mt-2 text-[11px] text-muted">
              Formula: Future Price = Current Price × (1 + {inflationRate}%)^{preview.years.toFixed(2)} yrs
            </p>
          </div>

          {error && (
            <div className="rounded-xl bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-600">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full bg-[#F5F4F7] px-5 py-2.5 text-sm font-semibold text-ink hover:bg-[#EAE7F0]"
            >
              Cancel
            </button>
            <button type="submit" className="arthly-btn-primary px-6 py-2.5 text-sm">
              {initial ? 'Save Changes' : 'Create Goal'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

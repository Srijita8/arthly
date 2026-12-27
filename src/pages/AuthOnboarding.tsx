import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, ShieldCheck, Sparkles } from 'lucide-react';
import type { GoalCategory, UserAccountState } from '../types/arthly';
import { CATEGORY_META, INDIAN_CITIES } from '../data/seed';
import { loginAsDemoAarav, loginWithEmail, signupWithEmail } from '../lib/storage';
import { addMonthsIso, formatINR } from '../lib/format';

interface AuthOnboardingProps {
  pendingAccount: UserAccountState | null;
  onAuthenticated: (state: UserAccountState) => void;
  onCompleteOnboarding: (state: UserAccountState) => void;
}

export const AuthOnboarding: React.FC<AuthOnboardingProps> = ({
  pendingAccount,
  onAuthenticated,
  onCompleteOnboarding,
}) => {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Onboarding (<30s, 3 quick steps)
  const [step, setStep] = useState(1);
  const [salary, setSalary] = useState('35000');
  const [savings, setSavings] = useState('40000');
  const [capacity, setCapacity] = useState('3000');
  const [city, setCity] = useState('Indore');
  const [goalCategory, setGoalCategory] = useState<GoalCategory>('Laptops');
  const [goalPrice, setGoalPrice] = useState('114900');

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res =
        mode === 'login'
          ? await loginWithEmail(email, password)
          : await signupWithEmail(name, email, password);
      if (res.error || !res.account) {
        setError(res.error || 'Authentication failed.');
        return;
      }
      onAuthenticated(res.account);
    } finally {
      setBusy(false);
    }
  };

  const handleDemo = async () => {
    setBusy(true);
    try {
      const demo = await loginAsDemoAarav();
      onAuthenticated(demo);
    } finally {
      setBusy(false);
    }
  };

  const finishOnboarding = () => {
    if (!pendingAccount) return;
    const sal = Math.max(5000, Number(salary) || 35000);
    const sav = Math.max(0, Number(savings) || 0);
    const cap = Math.max(500, Number(capacity) || 3000);
    const price = Math.max(5000, Number(goalPrice) || CATEGORY_META[goalCategory].defaultPrice);
    const firstGoalId = `goal-${Date.now()}`;

    const updated: UserAccountState = {
      ...pendingAccount,
      profile: {
        ...pendingAccount.profile,
        city,
        monthlySalary: sal,
        currentSavings: sav,
        monthlyCapacity: cap,
        onboardingCompleted: true,
      },
      goals: [
        {
          id: firstGoalId,
          name: `My ${CATEGORY_META[goalCategory].label}`,
          title: `My ${CATEGORY_META[goalCategory].label}`,
          brand: goalCategory,
          category: goalCategory,
          image: CATEGORY_META[goalCategory].image,
          imageUrl: CATEGORY_META[goalCategory].image,
          mrp: price,
          currentPrice: price,
          dealPrice: price,
          dealSource: 'Direct Offer',
          dealDiscount: 0,
          targetMonths: CATEGORY_META[goalCategory].defaultMonths,
          targetDate: addMonthsIso(CATEGORY_META[goalCategory].defaultMonths),
          existingSavings: sav,
          monthlyContribution: cap,
          inflationRate: 0.05,
          initialSafePct: 70,
          monthlySafePct: 40,
          appliedDiscount: 0,
          appliedDealId: null,
          emiDownPayment: Math.round(price * 0.15),
          emiInterestRate: 0.12,
          emiMonths: 24,
        },
      ],
      selectedGoalId: firstGoalId,
      activeGoalId: firstGoalId,
    };
    onCompleteOnboarding(updated);
  };

  // Show fast 3-step onboarding if authenticated user hasn't completed it
  if (pendingAccount && !pendingAccount.profile.onboardingCompleted) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas p-4">
        <div className="w-full max-w-xl rounded-3xl bg-white p-6 shadow-card sm:p-8">
          <div className="flex items-center justify-between pb-5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#FF4FA3] to-[#D90072] text-white">
                <Sparkles className="h-4 w-4" />
              </div>
              <span className="text-lg font-extrabold">Arthly Quick Setup</span>
            </div>
            <span className="rounded-full bg-[#FCE7F3] px-3 py-1 text-xs font-bold text-primary">
              Step {step} of 3 · &lt;30s
            </span>
          </div>

          <div className="mb-6 flex gap-2">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className={`h-1.5 flex-1 rounded-full transition-all ${
                  n <= step ? 'bg-primary' : 'bg-[#EDE9F2]'
                }`}
              />
            ))}
          </div>

          {step === 1 && (
            <div className="space-y-4">
              <h2 className="text-2xl font-extrabold text-ink">
                Hey {pendingAccount.profile.name}, let&apos;s size your saving power.
              </h2>
              <p className="text-sm text-muted">
                No bank login needed. Approximate numbers are plenty to build your first plan.
              </p>
              <div className="grid gap-4 pt-2 sm:grid-cols-2">
                <label className="block sm:col-span-2">
                  <span className="text-xs font-bold text-muted">Monthly Salary (₹)</span>
                  <input
                    type="number"
                    value={salary}
                    onChange={(e) => setSalary(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-border bg-[#FAF9FC] px-4 py-3 text-base font-bold outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-bold text-muted">Current Savings (₹)</span>
                  <input
                    type="number"
                    value={savings}
                    onChange={(e) => setSavings(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-border bg-[#FAF9FC] px-4 py-3 text-base font-bold outline-none focus:border-primary"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-bold text-muted">Monthly Saving Capacity (₹)</span>
                  <input
                    type="number"
                    value={capacity}
                    onChange={(e) => setCapacity(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-border bg-[#FAF9FC] px-4 py-3 text-base font-bold outline-none focus:border-primary"
                  />
                </label>
              </div>
              <button
                onClick={() => setStep(2)}
                className="arthly-btn-primary mt-4 flex w-full items-center justify-center gap-2 py-3 text-sm"
              >
                Continue <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <h2 className="text-2xl font-extrabold text-ink">Where are you based?</h2>
              <p className="text-sm text-muted">
                Used to surface simulated local dealer discounts and festive offers near you.
              </p>
              <div className="grid grid-cols-3 gap-2.5 pt-2 sm:grid-cols-4">
                {INDIAN_CITIES.map((c) => (
                  <button
                    key={c}
                    onClick={() => setCity(c)}
                    className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                      city === c
                        ? 'border-primary bg-[#FFF0F7] text-primary'
                        : 'border-border bg-[#FAF9FC] text-ink hover:border-primary/40'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
              <div className="flex gap-3 pt-4">
                <button
                  onClick={() => setStep(1)}
                  className="rounded-full bg-[#F5F4F7] px-5 py-3 text-sm font-semibold text-ink"
                >
                  Back
                </button>
                <button
                  onClick={() => setStep(3)}
                  className="arthly-btn-primary flex flex-1 items-center justify-center gap-2 py-3 text-sm"
                >
                  Next: Pick Your Goal <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <h2 className="text-2xl font-extrabold text-ink">
                What do you want to buy paid in full?
              </h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {(Object.keys(CATEGORY_META) as GoalCategory[]).map((cat) => (
                  <button
                    key={cat}
                    onClick={() => {
                      setGoalCategory(cat);
                      setGoalPrice(String(CATEGORY_META[cat].defaultPrice));
                    }}
                    className={`overflow-hidden rounded-2xl border p-2 text-left transition ${
                      goalCategory === cat
                        ? 'border-primary bg-[#FFF0F7] ring-2 ring-primary/20'
                        : 'border-border bg-[#FAF9FC]'
                    }`}
                  >
                    <img
                      src={CATEGORY_META[cat].image}
                      alt={CATEGORY_META[cat].label}
                      className="h-20 w-full rounded-xl object-cover"
                    />
                    <div className="mt-2 text-xs font-bold text-ink">
                      {CATEGORY_META[cat].label}
                    </div>
                    <div className="text-[11px] text-muted">
                      ~{formatINR(CATEGORY_META[cat].defaultPrice)}
                    </div>
                  </button>
                ))}
              </div>
              <label className="block">
                <span className="text-xs font-bold text-muted">Target Current Price (₹)</span>
                <input
                  type="number"
                  value={goalPrice}
                  onChange={(e) => setGoalPrice(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-border bg-[#FAF9FC] px-4 py-2.5 text-sm font-bold outline-none focus:border-primary"
                />
              </label>
              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setStep(2)}
                  className="rounded-full bg-[#F5F4F7] px-5 py-3 text-sm font-semibold text-ink"
                >
                  Back
                </button>
                <button
                  onClick={finishOnboarding}
                  className="arthly-btn-primary flex flex-1 items-center justify-center gap-2 py-3 text-sm"
                >
                  Launch My Dashboard <CheckCircle2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Sign-in / Sign-up landing view
  return (
    <div className="grid min-h-screen bg-canvas lg:grid-cols-12">
      {/* Left Brand Hero */}
      <div className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#24212A] via-[#342336] to-[#56193B] p-8 text-white lg:col-span-6 lg:p-12">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FF4FA3] to-[#D90072] shadow-pink">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <div className="text-2xl font-extrabold tracking-tight">Arthly</div>
            <div className="text-xs text-white/70">Save First. Buy Paid In Full.</div>
          </div>
        </div>

        <div className="my-10 max-w-md space-y-5">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-[#FF8BC2] backdrop-blur-sm">
            Built for young Indian professionals (21–28)
          </span>
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            Don&apos;t borrow for your next big purchase. Build towards it.
          </h1>
          <p className="text-sm leading-relaxed text-white/75">
            Plan bikes, laptops, and travel without EMIs or personal loans. Split savings across
            Safe and Growth buckets, watch for city deals, and stress-test your plan before you buy.
          </p>

          <div className="grid grid-cols-3 gap-3 pt-2">
            <div className="rounded-2xl bg-white/10 p-3 backdrop-blur-sm">
              <div className="text-lg font-extrabold text-[#FF8BC2]">₹0</div>
              <div className="text-[11px] text-white/70">EMI interest paid</div>
            </div>
            <div className="rounded-2xl bg-white/10 p-3 backdrop-blur-sm">
              <div className="text-lg font-extrabold text-[#6EE7B7]">9%</div>
              <div className="text-[11px] text-white/70">Est. blended path</div>
            </div>
            <div className="rounded-2xl bg-white/10 p-3 backdrop-blur-sm">
              <div className="text-lg font-extrabold text-[#FDBA74]">&lt;30s</div>
              <div className="text-[11px] text-white/70">Goal setup</div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-white/60">
          <ShieldCheck className="h-4 w-4 text-[#6EE7B7]" />
          Prototype demo · Simulated data only · Never asks for bank credentials
        </div>
      </div>

      {/* Right Auth Card */}
      <div className="flex items-center justify-center p-6 lg:col-span-6 lg:p-12">
        <div className="w-full max-w-md rounded-3xl bg-white p-7 shadow-card sm:p-8">
          <div className="mb-6 flex rounded-full bg-[#F5F4F7] p-1">
            <button
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`flex-1 rounded-full py-2 text-sm font-bold transition ${
                mode === 'login' ? 'bg-white text-ink shadow-sm' : 'text-muted'
              }`}
            >
              Log in
            </button>
            <button
              onClick={() => {
                setMode('signup');
                setError('');
              }}
              className={`flex-1 rounded-full py-2 text-sm font-bold transition ${
                mode === 'signup' ? 'bg-white text-ink shadow-sm' : 'text-muted'
              }`}
            >
              Sign up
            </button>
          </div>

          <h2 className="text-2xl font-extrabold text-ink">
            {mode === 'login' ? 'Welcome back' : 'Create your Arthly account'}
          </h2>
          <p className="mt-1 text-sm text-muted">
            {mode === 'login'
              ? 'Sign in with email or jump straight into Aarav’s demo dashboard.'
              : 'Set up your first debt-free goal in under 30 seconds.'}
          </p>

          <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
            {mode === 'signup' && (
              <label className="block">
                <span className="text-xs font-bold text-muted">Full Name</span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Aarav Sharma"
                  className="mt-1 w-full rounded-xl border border-border bg-[#FAF9FC] px-4 py-2.5 text-sm font-medium outline-none focus:border-primary focus:bg-white"
                />
              </label>
            )}
            <label className="block">
              <span className="text-xs font-bold text-muted">Email Address</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="aarav@arthly.demo"
                className="mt-1 w-full rounded-xl border border-border bg-[#FAF9FC] px-4 py-2.5 text-sm font-medium outline-none focus:border-primary focus:bg-white"
              />
            </label>
            <label className="block">
              <span className="text-xs font-bold text-muted">Password</span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1 w-full rounded-xl border border-border bg-[#FAF9FC] px-4 py-2.5 text-sm font-medium outline-none focus:border-primary focus:bg-white"
              />
            </label>

            {error && (
              <div className="rounded-xl bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-600">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="arthly-btn-primary w-full py-3 text-sm disabled:opacity-60"
            >
              {mode === 'login' ? 'Log in to Arthly' : 'Create Account'}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-wide text-muted">
            <span className="h-px flex-1 bg-border" />
            or explore demo
            <span className="h-px flex-1 bg-border" />
          </div>

          <button
            onClick={handleDemo}
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-full border border-[#FFD1E8] bg-[#FFF5FA] py-3 text-sm font-bold text-primary transition hover:bg-[#FFE9F4]"
          >
            <Sparkles className="h-4 w-4" /> Continue as Aarav (Indore · ₹35k/mo)
          </button>
          <p className="mt-2.5 text-center text-[11px] text-muted">
            Demo credentials: <code>aarav@arthly.demo</code> / <code>arthly123</code>
          </p>
        </div>
      </div>
    </div>
  );
};

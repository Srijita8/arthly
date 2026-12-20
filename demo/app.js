import { icon } from './icons.js';
import {
  addMonthsIso, buildSixMonthGlidepath, calcFutureGoalPrice, calcRequiredMonthlySip,
  calculateEmiBreakdown, calculateGoalMetrics, calculateProbabilityScore,
  formatDateFull, formatDateShort, formatINR, monthsBetweenNowAnd,
} from './finance.js';
import { CATEGORY_META, INDIAN_CITIES, SIMULATED_DEALS, WHAT_IF_SCENARIOS } from './seed.js';
import {
  getSessionAccount, loginAsDemo, loginWithEmail, logoutAccount,
  resetDemoAccount, saveAccountState, signupWithEmail,
} from './storage.js';
import { areaLineChartSVG, barChartSVG, donutChartSVG, probabilityRingSVG } from './charts.js';

const app = document.getElementById('app');
const tipEl = document.getElementById('chart-tooltip');

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', ico: 'dashboard' },
  { id: 'goals', label: 'My Goals', ico: 'target' },
  { id: 'allocation', label: 'Allocation Planner', ico: 'pie' },
  { id: 'protector', label: 'Goal Protector', ico: 'shield' },
  { id: 'deals', label: 'Deal Hunter', ico: 'tag' },
  { id: 'simulator', label: 'What-If Simulator', ico: 'sliders' },
  { id: 'profile', label: 'Profile', ico: 'user' },
];

// App UI state
const ui = {
  account: getSessionAccount(),
  route: 'dashboard',
  drawerOpen: false,
  authMode: 'login',
  authError: '',
  onboardStep: 1,
  onboard: { salary: 35000, savings: 40000, capacity: 3000, city: 'Indore', category: 'bike', price: 130000 },
  modal: null, // null | { mode: 'new' | 'edit', goal: {...} }
  modalError: '',
  dealFilter: 'all',
  sim: { preset: 'market-drop', shock: -15, inflation: 6, extraMonthly: 0, pauseMonths: 0 },
  toast: '',
};

let toastTimer = null;
function showToast(msg) {
  ui.toast = msg;
  render();
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { ui.toast = ''; render(); }, 2400);
}

function commit(nextAccount) {
  ui.account = nextAccount;
  saveAccountState(nextAccount);
}

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function getActiveGoal() {
  if (!ui.account || !ui.account.goals.length) return null;
  return ui.account.goals.find((g) => g.id === ui.account.activeGoalId) || ui.account.goals[0];
}

// ==========================================
// AUTH & ONBOARDING VIEWS
// ==========================================
function renderAuth() {
  const isLogin = ui.authMode === 'login';
  return `
  <div class="auth-split">
    <section class="auth-hero">
      <div class="flex items-center gap-3">
        <div class="brand-mark">${icon('sparkles', 21)}</div>
        <div>
          <div style="font-size:22px;font-weight:800;letter-spacing:-0.02em;">Arthly</div>
          <div style="font-size:12px;color:rgba(255,255,255,0.72);">Save First. Buy Paid In Full.</div>
        </div>
      </div>
      <div style="max-width:460px;margin:40px 0;">
        <span class="pill" style="background:rgba(255,255,255,0.12);color:#ff8bc2;">Built for young Indian professionals (21–28)</span>
        <h1>Don't borrow for your next big purchase. Build towards it.</h1>
        <p style="font-size:14.5px;line-height:1.6;color:rgba(255,255,255,0.76);">
          Plan bikes, laptops, and travel without EMIs or personal loans. Split savings across Safe and Growth buckets, spot city deals, and stress-test every scenario.
        </p>
        <div class="grid grid-3 gap-3" style="margin-top:24px;">
          <div class="auth-hero-stat"><div style="font-size:20px;font-weight:800;color:#ff8bc2;">₹0</div><div style="font-size:11px;color:rgba(255,255,255,0.72);">EMI interest paid</div></div>
          <div class="auth-hero-stat"><div style="font-size:20px;font-weight:800;color:#6ee7b7;">9%</div><div style="font-size:11px;color:rgba(255,255,255,0.72);">Blended assumption</div></div>
          <div class="auth-hero-stat"><div style="font-size:20px;font-weight:800;color:#fdba74;">&lt;30s</div><div style="font-size:11px;color:rgba(255,255,255,0.72);">Goal setup</div></div>
        </div>
      </div>
      <div class="flex items-center gap-2" style="font-size:12px;color:rgba(255,255,255,0.65);">
        <span style="color:#6ee7b7;">${icon('shield', 16)}</span>
        Prototype demo · Simulated data only · Never asks for bank credentials
      </div>
    </section>

    <section class="auth-panel">
      <div class="auth-card fade-in">
        <div class="seg-tabs">
          <button class="seg-tab ${isLogin ? 'active' : ''}" data-action="auth-mode" data-mode="login">Log in</button>
          <button class="seg-tab ${!isLogin ? 'active' : ''}" data-action="auth-mode" data-mode="signup">Sign up</button>
        </div>
        <h2 style="margin:0;font-size:24px;font-weight:800;">${isLogin ? 'Welcome back' : 'Create your account'}</h2>
        <p class="page-sub" style="margin-bottom:20px;">${isLogin ? 'Sign in with email or launch Aarav’s pre-loaded demo.' : 'Start your first debt-free goal in under 30 seconds.'}</p>

        <form id="auth-form" class="space-y-sm">
          ${!isLogin ? `<div class="field"><label>Full Name</label><input class="input" name="name" placeholder="Aarav Sharma" required /></div>` : ''}
          <div class="field"><label>Email Address</label><input class="input" type="email" name="email" placeholder="aarav@arthly.demo" required /></div>
          <div class="field"><label>Password</label><input class="input" type="password" name="password" placeholder="••••••••" required /></div>
          ${ui.authError ? `<div class="error-box">${esc(ui.authError)}</div>` : ''}
          <button type="submit" class="btn-primary w-full" style="padding:12px;margin-top:6px;">${isLogin ? 'Log in to Arthly' : 'Create Account'}</button>
        </form>

        <div class="flex items-center gap-3 muted" style="font-size:11px;font-weight:700;text-transform:uppercase;margin:18px 0;">
          <span style="flex:1;height:1px;background:var(--border);"></span>or explore demo<span style="flex:1;height:1px;background:var(--border);"></span>
        </div>

        <button class="btn-pink-outline w-full" data-action="demo-login">${icon('sparkles', 16)} Continue as Aarav (Indore · ₹35k/mo)</button>
        <p class="muted text-center" style="font-size:11px;margin-top:10px;">Demo login: <code>aarav@arthly.demo</code> / <code>arthly123</code></p>
      </div>
    </section>
  </div>`;
}

function renderOnboarding() {
  const s = ui.onboardStep;
  const o = ui.onboard;
  return `
  <div style="min-height:100vh;display:flex;align-items:center;justify-content:center;padding:20px;">
    <div class="card fade-in" style="width:100%;max-width:580px;padding:30px;">
      <div class="flex items-center justify-between" style="margin-bottom:18px;">
        <div class="flex items-center gap-2">
          <div class="brand-mark" style="width:36px;height:36px;">${icon('sparkles', 17)}</div>
          <span style="font-size:17px;font-weight:800;">Arthly Quick Setup</span>
        </div>
        <span class="pill pill-pink">Step ${s} of 3 · &lt;30s</span>
      </div>
      <div class="flex gap-2" style="margin-bottom:24px;">
        ${[1, 2, 3].map((n) => `<div style="flex:1;height:6px;border-radius:9999px;background:${n <= s ? 'var(--primary)' : '#EDE9F2'};"></div>`).join('')}
      </div>

      ${s === 1 ? `
        <h2 class="page-title" style="font-size:22px;">Hey ${esc(ui.account.profile.name)}, let's size your saving power.</h2>
        <p class="page-sub" style="margin-bottom:18px;">No bank credentials needed. Approximate numbers are plenty to start.</p>
        <div class="grid grid-2 gap-4">
          <div class="field" style="grid-column:span 2;"><label>Monthly Salary (₹)</label><input class="input" type="number" id="ob-salary" value="${o.salary}" /></div>
          <div class="field"><label>Current Savings (₹)</label><input class="input" type="number" id="ob-savings" value="${o.savings}" /></div>
          <div class="field"><label>Monthly Saving Capacity (₹)</label><input class="input" type="number" id="ob-capacity" value="${o.capacity}" /></div>
        </div>
        <button class="btn-primary w-full" style="margin-top:22px;padding:12px;" data-action="ob-next" data-step="2">Continue ${icon('arrowRight', 15)}</button>
      ` : s === 2 ? `
        <h2 class="page-title" style="font-size:22px;">Which city are you in?</h2>
        <p class="page-sub" style="margin-bottom:18px;">Used to surface simulated local dealer discounts and festive offers.</p>
        <div class="grid grid-4 gap-2">
          ${INDIAN_CITIES.map((c) => `<button class="btn-chip ${o.city === c ? 'active' : ''}" data-action="ob-city" data-city="${c}">${c}</button>`).join('')}
        </div>
        <div class="flex gap-3" style="margin-top:22px;">
          <button class="btn-soft" data-action="ob-next" data-step="1">Back</button>
          <button class="btn-primary flex-1" data-action="ob-next" data-step="3">Next: Pick Goal ${icon('arrowRight', 15)}</button>
        </div>
      ` : `
        <h2 class="page-title" style="font-size:22px;">Pick your first paid-in-full goal</h2>
        <p class="page-sub" style="margin-bottom:16px;">Choose a category and approximate current price.</p>
        <div class="grid grid-3 gap-3">
          ${Object.entries(CATEGORY_META).map(([key, meta]) => `
            <button class="cat-tile ${o.category === key ? 'active' : ''}" data-action="ob-cat" data-cat="${key}">
              <img src="${meta.image}" alt="${meta.label}" style="height:70px;" />
              <div style="font-size:12px;font-weight:800;margin-top:6px;">${meta.label}</div>
              <div class="muted" style="font-size:11px;">~${formatINR(meta.defaultPrice)}</div>
            </button>`).join('')}
        </div>
        <div class="field" style="margin-top:16px;"><label>Target Current Price (₹)</label><input class="input" type="number" id="ob-price" value="${o.price}" /></div>
        <div class="flex gap-3" style="margin-top:20px;">
          <button class="btn-soft" data-action="ob-next" data-step="2">Back</button>
          <button class="btn-primary flex-1" data-action="ob-finish">${icon('checkCircle', 16)} Launch My Dashboard</button>
        </div>
      `}
    </div>
  </div>`;
}

// ==========================================
// MAIN SHELL + 7 VIEWS
// ==========================================
function renderShell(innerHtml) {
  const p = ui.account.profile;
  const initials = p.name.split(' ').map((x) => x[0]).join('').slice(0, 2).toUpperCase();
  const masked = p.privacy.hideBalances;

  return `
  <div class="app-shell">
    <div class="drawer-backdrop ${ui.drawerOpen ? 'open' : ''}" data-action="toggle-drawer"></div>
    <aside class="sidebar ${ui.drawerOpen ? 'open' : ''}">
      <div>
        <button class="brand-row" data-action="nav" data-route="dashboard">
          <div class="brand-mark">${icon('sparkles', 20)}</div>
          <div>
            <div class="brand-title">Arthly</div>
            <div class="brand-sub">Save First. Buy Paid In Full.</div>
          </div>
        </button>
        <nav class="nav-list">
          ${NAV_ITEMS.map((item) => `
            <button class="nav-item ${ui.route === item.id ? 'active' : ''}" data-action="nav" data-route="${item.id}">
              ${icon(item.ico, 18)} <span>${item.label}</span>
            </button>`).join('')}
        </nav>
      </div>
      <div class="space-y-sm" style="border-top:1px solid var(--border);padding-top:14px;">
        <div style="background:var(--bg);border-radius:14px;padding:10px 12px;">
          <div class="flex items-center justify-between" style="font-size:10.5px;font-weight:800;text-transform:uppercase;color:var(--muted);">
            <span>Prototype Mode</span>
            <span class="pill pill-green" style="padding:2px 7px;font-size:10px;">Local DB</span>
          </div>
          <div class="muted" style="font-size:11px;margin-top:4px;line-height:1.4;">Simulated returns &amp; mock offers. Zero real investments or bank links.</div>
        </div>
        <div class="flex items-center gap-2" style="background:#fff;padding:8px 10px;border-radius:14px;box-shadow:0 2px 6px rgba(36,33,42,0.04);">
          <div style="width:34px;height:34px;border-radius:11px;background:#fce7f3;color:var(--primary);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:12px;">${esc(initials)}</div>
          <div class="flex-1 min-w-0">
            <div class="truncate font-bold" style="font-size:13px;">${esc(p.name)}</div>
            <div class="muted truncate" style="font-size:11px;">${esc(p.city)}</div>
          </div>
          <button class="btn-icon" style="box-shadow:none;" title="Log out" data-action="logout">${icon('logout', 16)}</button>
        </div>
      </div>
    </aside>

    <div class="main-area">
      <header class="topbar">
        <div class="flex items-center gap-3">
          <button class="btn-icon mobile-menu-btn" data-action="toggle-drawer" aria-label="Open menu">${icon('menu', 18)}</button>
          <div class="tagline-bar"><span class="dot-pink"></span> Don't borrow for your next big purchase. Build towards it.</div>
        </div>
        <div class="flex items-center gap-2">
          <button class="btn-soft" style="padding:7px 13px;font-size:12px;" data-action="toggle-mask">
            ${icon(masked ? 'eye' : 'eyeOff', 14)} ${masked ? 'Show ₹' : 'Hide ₹'}
          </button>
        </div>
      </header>
      <main class="content fade-in">${innerHtml}</main>
    </div>
  </div>`;
}

function renderDashboard() {
  const p = ui.account.profile;
  const masked = p.privacy.hideBalances;
  const goal = getActiveGoal();

  if (!goal) {
    return `<div class="card text-center" style="max-width:520px;margin:40px auto;padding:42px;">
      <div class="brand-mark" style="margin:0 auto;width:54px;height:54px;">${icon('sparkles', 26)}</div>
      <h1 class="page-title" style="margin-top:16px;">Hey ${esc(p.name)}, what's your next goal?</h1>
      <p class="page-sub" style="margin:10px 0 22px;">Create your first goal to unlock EMI comparisons, Safe vs Growth allocation, and What-If simulations.</p>
      <button class="btn-primary" data-action="open-new-goal">${icon('plus', 16)} Add Your First Goal</button>
    </div>`;
  }

  const m = calculateGoalMetrics(goal, p.assumptions);
  const emi = calculateEmiBreakdown(goal, p.assumptions);
  const prob = calculateProbabilityScore(goal, m, p);
  const netSaved = Math.max(0, emi.totalRepayment - (m.discountedTarget - Math.max(0, m.estimatedReturns)));

  const labels = m.projection.map((pt) => (pt.month === 0 ? 'Now' : `M${pt.month}`));
  const growthChart = areaLineChartSVG({
    labels,
    targetLine: Math.round(m.discountedTarget),
    masked,
    series: [
      { name: 'Your Deposits', values: m.projection.map((x) => x.invested), color: '#20B67A', fill: true, fillOpacity: 0.2, width: 2.2 },
      { name: 'Projected Corpus', values: m.projection.map((x) => x.totalCorpus), color: '#F20A83', fill: true, fillOpacity: 0.26, width: 3 },
    ],
  });

  return `
  <div class="space-y">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <div class="eyebrow">${esc(p.city)} · Salary ${formatINR(p.monthlySalary, masked)}/mo</div>
        <h1 class="page-title" style="margin-top:4px;">Hey ${esc(p.name)}, what's your next goal?</h1>
      </div>
      <div class="flex flex-wrap gap-2">
        <button class="btn-primary" data-action="open-new-goal">${icon('plus', 15)} Add Goal</button>
        <button class="btn-soft" data-action="nav" data-route="simulator">${icon('sliders', 15)} What-If Simulator</button>
        <button class="btn-soft" data-action="nav" data-route="deals">${icon('tag', 15)} View Deals</button>
      </div>
    </div>

    <div class="alert-banner">
      <div class="flex items-center gap-3">
        <div class="alert-icon">${icon('tag', 18)}</div>
        <div style="font-size:13.5px;font-weight:700;">Great news, ${esc(p.name)}! A simulated dealer in <span class="text-primary">${esc(p.city)}</span> is offering <span class="text-success font-extrabold">₹7,000 off</span> your selected bike.</div>
      </div>
      <button class="btn-pink-outline" style="padding:7px 14px;font-size:12px;" data-action="nav" data-route="deals">View Deals ${icon('arrowRight', 13)}</button>
    </div>

    <div class="grid grid-12">
      <div class="card col-8">
        <div class="flex gap-5 goal-hero-flex">
          <div class="goal-hero-img">
            <img src="${goal.imageUrl}" alt="${esc(goal.title)}" />
            <span class="pill badge-float" style="background:rgba(255,255,255,0.92);color:var(--primary);">Active Goal</span>
          </div>
          <div class="flex-1 flex flex-col justify-between min-w-0">
            <div>
              <div class="flex flex-wrap items-center justify-between gap-2">
                <h2 style="margin:0;font-size:20px;font-weight:800;">${esc(goal.title)}</h2>
                ${ui.account.goals.length > 1 ? `
                  <select class="select" style="width:auto;padding:6px 12px;font-size:12px;border-radius:9999px;" data-action="switch-goal">
                    ${ui.account.goals.map((g) => `<option value="${g.id}" ${g.id === goal.id ? 'selected' : ''}>${esc(g.title)}</option>`).join('')}
                  </select>` : ''}
              </div>
              <div class="grid grid-3 gap-3" style="margin-top:14px;">
                <div><div class="muted" style="font-size:11px;font-weight:600;">Current Savings</div><div class="font-extrabold" style="font-size:18px;">${formatINR(goal.existingSavings, masked)}</div></div>
                <div><div class="muted" style="font-size:11px;font-weight:600;">Monthly SIP</div><div class="font-extrabold text-primary" style="font-size:18px;">${formatINR(goal.monthlyContribution, masked)}</div></div>
                <div><div class="muted" style="font-size:11px;font-weight:600;">Est. Achievement</div><div class="font-extrabold text-success" style="font-size:18px;">${m.estimatedAchievementDate}</div></div>
              </div>
            </div>
            <div style="margin-top:18px;">
              <div class="flex justify-between" style="font-size:12px;font-weight:700;margin-bottom:6px;">
                <span class="muted">Completion (${formatINR(m.discountedTarget, masked)} target after discounts)</span>
                <span class="text-primary">${m.completionPct.toFixed(1)}%</span>
              </div>
              <div class="progress-track"><div class="progress-fill" style="width:${m.completionPct}%;"></div></div>
              <div class="flex flex-wrap justify-between gap-2" style="margin-top:8px;font-size:12px;">
                <span class="muted">Projected corpus: <strong style="color:var(--ink);">${formatINR(m.projectedCorpus, masked)}</strong></span>
                <span class="font-bold text-success">${m.gap <= 0 ? `On track · ${formatINR(Math.abs(m.gap), masked)} buffer` : `${formatINR(m.gap, masked)} shortfall`}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="card col-4 flex flex-col items-center justify-center text-center">
        <div class="eyebrow" style="color:var(--muted);margin-bottom:10px;">Goal Achievement Probability</div>
        ${probabilityRingSVG(prob, 142)}
        <button class="text-primary font-bold" style="font-size:12px;margin-top:12px;" data-action="nav" data-route="simulator">See scoring breakdown →</button>
      </div>
    </div>

    <div class="grid grid-4">
      <div class="card card-tight"><div class="flex items-center gap-2 muted" style="font-size:12px;font-weight:700;"><span class="text-primary">${icon('wallet', 15)}</span> Personal Deposits</div><div class="font-extrabold" style="font-size:21px;margin-top:8px;">${formatINR(m.totalInvested, masked)}</div><div class="muted" style="font-size:11px;margin-top:2px;">Guaranteed contributions</div></div>
      <div class="card card-tight"><div class="flex items-center gap-2 muted" style="font-size:12px;font-weight:700;"><span class="text-success">${icon('trending', 15)}</span> Est. Market Returns</div><div class="font-extrabold text-success" style="font-size:21px;margin-top:8px;">+${formatINR(m.estimatedReturns, masked)}</div><div class="muted" style="font-size:11px;margin-top:2px;">~${(m.blendedReturn * 100).toFixed(1)}% p.a. non-guaranteed</div></div>
      <div class="card card-tight"><div class="flex items-center gap-2 muted" style="font-size:12px;font-weight:700;"><span class="text-accent">${icon('sparkles', 15)}</span> Saved vs EMI</div><div class="font-extrabold" style="font-size:21px;margin-top:8px;">${formatINR(netSaved, masked)}</div><div class="muted" style="font-size:11px;margin-top:2px;">EMI total ${formatINR(emi.totalRepayment, masked)}</div></div>
      <div class="card card-tight"><div class="flex items-center gap-2 muted" style="font-size:12px;font-weight:700;"><span class="text-primary">${icon('calendar', 15)}</span> Time to Buy</div><div class="font-extrabold" style="font-size:21px;margin-top:8px;">${m.monthsRemaining} mo</div><div class="muted" style="font-size:11px;margin-top:2px;">Target ${m.estimatedAchievementDate}</div></div>
    </div>

    <div class="grid grid-12">
      <div class="card col-7">
        <div class="flex flex-wrap items-center justify-between gap-2" style="margin-bottom:12px;">
          <div>
            <h3 class="section-title">Savings Growth Trajectory</h3>
            <p class="page-sub" style="font-size:12px;">Safe + Growth compounding vs inflation-adjusted goal target.</p>
          </div>
          <button class="pill pill-pink" data-action="nav" data-route="allocation">Adjust Allocation</button>
        </div>
        <div class="chart-wrap">${growthChart}</div>
        <div class="flex flex-wrap gap-4 muted" style="font-size:11px;font-weight:700;margin-top:10px;">
          <span class="flex items-center gap-1"><span style="width:10px;height:10px;border-radius:9999px;background:#F20A83;"></span> Projected Corpus</span>
          <span class="flex items-center gap-1"><span style="width:10px;height:10px;border-radius:9999px;background:#20B67A;"></span> Guaranteed Deposits</span>
          <span class="flex items-center gap-1"><span style="width:14px;height:2px;background:#FF9B54;"></span> Target Price</span>
        </div>
      </div>

      <div class="card col-5">
        <div class="flex items-center justify-between" style="margin-bottom:14px;">
          <div>
            <h3 class="section-title">Mini Goals</h3>
            <p class="page-sub" style="font-size:12px;">Small savings wins that build momentum.</p>
          </div>
          <span class="pill pill-orange">${icon('award', 13)} ${ui.account.miniGoals.filter((x) => x.completed).length}/${ui.account.miniGoals.length}</span>
        </div>
        <div class="space-y-sm">
          ${ui.account.miniGoals.map((mg) => {
            const pct = Math.min(100, Math.round((mg.savedAmount / mg.targetAmount) * 100));
            return `<div style="border-radius:16px;padding:13px;border:1px solid ${mg.completed ? '#c6eedd' : 'var(--border)'};background:${mg.completed ? '#f2fcf7' : 'var(--surface-soft)'};">
              <div class="flex items-start justify-between gap-2">
                <div>
                  <div class="flex items-center gap-1 font-bold" style="font-size:13px;">${mg.completed ? `<span class="text-success">${icon('checkCircle', 14)}</span>` : ''}${esc(mg.title)}</div>
                  <div class="flex items-center gap-2 muted" style="font-size:11px;margin-top:4px;"><span class="pill pill-pink" style="padding:1px 7px;font-size:10px;">${esc(mg.badge)}</span>${esc(mg.durationLabel)}</div>
                </div>
                ${!mg.completed ? `<button class="btn-soft" style="padding:4px 10px;font-size:11px;color:var(--primary);" data-action="mini-add" data-id="${mg.id}">+₹250</button>` : ''}
              </div>
              <div class="flex justify-between font-bold" style="font-size:11.5px;margin:9px 0 5px;">
                <span>${formatINR(mg.savedAmount, masked)} / ${formatINR(mg.targetAmount, masked)}</span>
                <span class="${mg.completed ? 'text-success' : 'text-primary'}">${pct}%</span>
              </div>
              <div class="progress-track sm"><div class="progress-fill ${mg.completed ? 'green' : ''}" style="width:${pct}%;"></div></div>
              <div class="muted" style="font-size:11px;margin-top:5px;">${esc(mg.message)}</div>
            </div>`;
          }).join('')}
        </div>
      </div>
    </div>
  </div>`;
}

function renderGoals() {
  const p = ui.account.profile;
  const masked = p.privacy.hideBalances;
  const active = getActiveGoal();

  let compHtml = '';
  if (active) {
    const m = calculateGoalMetrics(active, p.assumptions);
    const emi = calculateEmiBreakdown(active, p.assumptions);
    const netOutlay = Math.max(0, m.discountedTarget - Math.max(0, m.estimatedReturns));
    const savedVsEmi = Math.max(0, emi.totalRepayment - netOutlay);

    const barSvg = barChartSVG({
      masked,
      items: [
        { label: 'Traditional EMI', value: Math.round(emi.totalRepayment), color: '#FF9B54' },
        { label: 'Arthly Net Outlay', value: Math.round(netOutlay), color: '#20B67A' },
        { label: 'Arthly Corpus', value: Math.round(m.projectedCorpus), color: '#F20A83' },
      ],
    });

    compHtml = `
    <div class="card">
      <div class="flex flex-wrap items-start justify-between gap-3" style="margin-bottom:18px;">
        <div>
          <span class="pill pill-pink">${icon('sparkles', 13)} EMI vs Arthly</span>
          <h2 style="margin:8px 0 2px;font-size:21px;font-weight:800;">Why build instead of borrow for ${esc(active.title)}?</h2>
          <p class="page-sub">Clearly separating your guaranteed deposits from estimated market returns.</p>
        </div>
        <div style="background:#e8f8f1;padding:10px 16px;border-radius:16px;text-align:right;">
          <div style="font-size:10.5px;font-weight:800;color:var(--success);text-transform:uppercase;">Estimated Advantage</div>
          <div style="font-size:20px;font-weight:800;color:var(--success);">${formatINR(savedVsEmi, masked)} saved</div>
        </div>
      </div>

      <div class="grid grid-2">
        <div class="compare-box compare-emi">
          <div class="flex items-center justify-between"><span class="eyebrow" style="color:var(--accent-ink);">Left — Traditional EMI</span><span class="text-accent">${icon('alert', 19)}</span></div>
          <div class="font-extrabold" style="font-size:30px;margin-top:10px;letter-spacing:-0.02em;">${formatINR(emi.totalRepayment, masked)}</div>
          <div class="muted" style="font-size:12px;">Total repayment over ${emi.tenureMonths} months</div>
          <div class="kv-list">
            <div class="kv-row"><span class="muted">Product price</span><strong>${formatINR(emi.productPrice, masked)}</strong></div>
            <div class="kv-row"><span class="muted">Down payment</span><strong>${formatINR(emi.downPayment, masked)}</strong></div>
            <div class="kv-row"><span class="muted">Monthly EMI</span><strong class="text-accent">${formatINR(emi.monthlyEmi, masked)}/mo</strong></div>
            <div class="kv-row"><span class="muted">Loan interest rate</span><strong>${(emi.interestRate * 100).toFixed(1)}% p.a.</strong></div>
            <div class="kv-row total"><span class="text-accent">Additional interest paid</span><span class="text-accent">+${formatINR(emi.totalInterest, masked)}</span></div>
          </div>
          <div class="grid grid-2 gap-3" style="margin-top:14px;padding-top:12px;border-top:1px solid #f4d9c4;">
            <div class="field"><label>Loan Rate ${(emi.interestRate * 100).toFixed(1)}%</label><input class="slider" type="range" min="8" max="22" step="0.5" value="${emi.interestRate * 100}" data-action="emi-rate" /></div>
            <div class="field"><label>Tenure ${emi.tenureMonths} mo</label><input class="slider" type="range" min="12" max="48" step="6" value="${emi.tenureMonths}" data-action="emi-months" /></div>
          </div>
        </div>

        <div class="compare-box compare-arthly">
          <div class="flex items-center justify-between"><span class="eyebrow" style="color:var(--success);">Right — Arthly Save First</span><span class="text-success">${icon('checkCircle', 19)}</span></div>
          <div class="font-extrabold" style="font-size:30px;margin-top:10px;letter-spacing:-0.02em;">${formatINR(m.projectedCorpus, masked)}</div>
          <div class="muted" style="font-size:12px;">Projected corpus in ${m.monthsRemaining} months (debt-free)</div>
          <div class="kv-list">
            <div class="kv-row"><span class="muted">Initial savings (principal)</span><strong>${formatINR(active.existingSavings, masked)}</strong></div>
            <div class="kv-row"><span class="muted">Monthly contribution</span><strong class="text-success">${formatINR(active.monthlyContribution, masked)}/mo</strong></div>
            <div class="kv-row"><span class="muted">Est. investment returns</span><strong class="text-primary">+${formatINR(m.estimatedReturns, masked)}</strong></div>
            <div class="kv-row"><span class="muted">Applied discount offer</span><strong class="text-success">-${formatINR(active.appliedDiscount || 0, masked)}</strong></div>
            <div class="kv-row total"><span>Est. final purchase cost</span><span>${formatINR(m.discountedTarget, masked)}</span></div>
          </div>
          <div class="flex items-start gap-2" style="background:rgba(255,255,255,0.85);padding:10px 12px;border-radius:12px;margin-top:14px;font-size:11.5px;color:var(--muted);line-height:1.45;">
            <span class="text-primary" style="flex-shrink:0;margin-top:1px;">${icon('info', 14)}</span>
            <span>Guaranteed personal deposits (${formatINR(m.totalInvested, masked)}) are separate from estimated returns (${formatINR(m.estimatedReturns, masked)}), which are <strong>not guaranteed</strong>.</span>
          </div>
        </div>
      </div>

      <div style="background:var(--surface-soft);border-radius:18px;padding:16px;margin-top:18px;">
        <div class="eyebrow" style="color:var(--muted);margin-bottom:8px;">Visual Cost vs Corpus Comparison</div>
        ${barSvg}
      </div>
    </div>`;
  }

  return `
  <div class="space-y">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="page-title">My Financial Goals</h1>
        <p class="page-sub">Future Goal Price = Current Price × (1 + Inflation Rate)^Years</p>
      </div>
      <button class="btn-primary" data-action="open-new-goal">${icon('plus', 15)} Add New Goal</button>
    </div>

    <div class="grid grid-3">
      ${ui.account.goals.map((g) => {
        const m = calculateGoalMetrics(g, p.assumptions);
        const isActive = g.id === active?.id;
        return `<div class="card card-no-pad" style="cursor:pointer;border:2px solid ${isActive ? 'var(--primary)' : 'transparent'};" data-action="select-goal" data-id="${g.id}">
          <div class="goal-card-img">
            <img src="${g.imageUrl}" alt="${esc(g.title)}" />
            ${isActive ? `<span class="pill badge-float" style="background:var(--primary);color:#fff;">Active</span>` : ''}
            <div class="actions-float">
              <button class="btn-icon" title="Edit goal" data-action="edit-goal" data-id="${g.id}">${icon('edit', 14)}</button>
              <button class="btn-icon" title="Delete goal" data-action="delete-goal" data-id="${g.id}">${icon('trash', 14)}</button>
            </div>
          </div>
          <div style="padding:16px;">
            <div class="flex justify-between gap-2">
              <div><div class="eyebrow" style="color:var(--muted);">${esc(g.category)}</div><div class="font-extrabold" style="font-size:15.5px;margin-top:2px;">${esc(g.title)}</div></div>
              <div class="text-right"><div class="font-extrabold" style="font-size:14px;">${formatINR(m.discountedTarget, masked)}</div><div class="muted" style="font-size:10.5px;">Today ${formatINR(g.currentPrice, masked)}</div></div>
            </div>
            <div class="progress-track sm" style="margin:12px 0;"><div class="progress-fill" style="width:${m.completionPct}%;"></div></div>
            <div class="grid grid-3 gap-2" style="font-size:11px;">
              <div><span class="muted">Saved</span><div class="font-bold">${formatINR(g.existingSavings, masked)}</div></div>
              <div><span class="muted">SIP/mo</span><div class="font-bold text-primary">${formatINR(g.monthlyContribution, masked)}</div></div>
              <div class="text-right"><span class="muted">Target</span><div class="font-bold">${formatDateShort(g.targetDate)}</div></div>
            </div>
          </div>
        </div>`;
      }).join('')}
    </div>
    ${compHtml}
  </div>`;
}

function renderAllocation() {
  const p = ui.account.profile;
  const masked = p.privacy.hideBalances;
  const g = getActiveGoal();
  if (!g) return `<div class="card text-center muted">Add a goal first to configure Safe vs Growth allocations.</div>`;

  const m = calculateGoalMetrics(g, p.assumptions);
  const initSafe = Math.round((g.existingSavings * g.initialSafePct) / 100);
  const initGrowth = g.existingSavings - initSafe;
  const moSafe = Math.round((g.monthlyContribution * g.monthlySafePct) / 100);
  const moGrowth = g.monthlyContribution - moSafe;

  return `
  <div class="space-y">
    <div>
      <h1 class="page-title">AI Allocation Planner</h1>
      <p class="page-sub">Editable Safe vs Growth split for <strong>${esc(g.title)}</strong>. Simulated portfolio calculations only.</p>
    </div>

    <div class="grid grid-2">
      <div class="card" style="border-left:4px solid var(--success);">
        <div class="flex items-center gap-2 font-extrabold text-success" style="font-size:13.5px;">${icon('shield', 16)} SAFE BUCKET (${(p.assumptions.safeReturn * 100).toFixed(1)}% p.a. assumption)</div>
        <p class="muted" style="font-size:12.5px;margin:6px 0 0;line-height:1.5;">Liquid funds, debt-oriented instruments, and low-volatility savings designed to preserve near-term purchase cash.</p>
      </div>
      <div class="card" style="border-left:4px solid var(--primary);">
        <div class="flex items-center gap-2 font-extrabold text-primary" style="font-size:13.5px;">${icon('trending', 16)} GROWTH BUCKET (${(p.assumptions.growthReturn * 100).toFixed(1)}% p.a. assumption)</div>
        <p class="muted" style="font-size:12.5px;margin:6px 0 0;line-height:1.5;">Index funds, flexi-cap funds, and equity-oriented options for long-term compounding — exposed to market swings.</p>
      </div>
    </div>

    <div class="grid grid-12">
      <div class="card col-7 space-y">
        <div>
          <div class="flex items-center justify-between"><span class="section-title" style="font-size:14px;">Initial Savings (${formatINR(g.existingSavings, masked)})</span><span class="pill pill-neutral">${g.initialSafePct}% Safe · ${100 - g.initialSafePct}% Growth</span></div>
          <input class="slider" style="margin:12px 0;" type="range" min="0" max="100" step="5" value="${g.initialSafePct}" data-action="alloc-init" />
          <div class="grid grid-2 gap-3">
            <div style="background:#f2fcf7;padding:12px;border-radius:14px;"><div class="muted" style="font-size:11.5px;">Safe Amount</div><div class="font-extrabold text-success" style="font-size:18px;">${formatINR(initSafe, masked)}</div></div>
            <div style="background:#fff0f7;padding:12px;border-radius:14px;"><div class="muted" style="font-size:11.5px;">Growth Amount</div><div class="font-extrabold text-primary" style="font-size:18px;">${formatINR(initGrowth, masked)}</div></div>
          </div>
        </div>
        <div style="border-top:1px solid var(--border);padding-top:18px;">
          <div class="flex items-center justify-between"><span class="section-title" style="font-size:14px;">Monthly SIP (${formatINR(g.monthlyContribution, masked)}/mo)</span><span class="pill pill-neutral">${g.monthlySafePct}% Safe · ${100 - g.monthlySafePct}% Growth</span></div>
          <input class="slider" style="margin:12px 0;" type="range" min="0" max="100" step="5" value="${g.monthlySafePct}" data-action="alloc-monthly" />
          <div class="grid grid-2 gap-3">
            <div style="background:#f2fcf7;padding:12px;border-radius:14px;"><div class="muted" style="font-size:11.5px;">Safe SIP / mo</div><div class="font-extrabold text-success" style="font-size:18px;">${formatINR(moSafe, masked)}</div></div>
            <div style="background:#fff0f7;padding:12px;border-radius:14px;"><div class="muted" style="font-size:11.5px;">Growth SIP / mo</div><div class="font-extrabold text-primary" style="font-size:18px;">${formatINR(moGrowth, masked)}</div></div>
          </div>
        </div>
        <div class="disclaimer-note"><strong>Investment Risk Disclaimer:</strong> Growth funds fluctuate and can lose value before purchase day. Arthly is an educational prototype — it does <strong>not</strong> execute real mutual fund or stock transactions.</div>
      </div>

      <div class="card col-5 flex flex-col justify-between">
        <div>
          <h3 class="section-title">Projected Ending Mix</h3>
          <p class="page-sub" style="font-size:12px;margin-bottom:14px;">Blended assumption: ${(m.blendedReturn * 100).toFixed(1)}% p.a. over ${m.monthsRemaining} months</p>
          ${donutChartSVG({ safeValue: m.safeCorpus, growthValue: m.growthCorpus, masked })}
        </div>
        <div class="kv-list" style="border-top:1px solid var(--border);padding-top:14px;">
          <div class="kv-row"><span class="muted">Total Invested (You)</span><strong>${formatINR(m.totalInvested, masked)}</strong></div>
          <div class="kv-row"><span class="muted">Projected Est. Returns</span><strong class="text-success">+${formatINR(m.estimatedReturns, masked)}</strong></div>
          <div class="kv-row"><span class="muted">Expected Final Corpus</span><strong class="text-primary">${formatINR(m.projectedCorpus, masked)}</strong></div>
          <div class="kv-row total"><span>Remaining Goal Gap</span><span class="${m.gap <= 0 ? 'text-success' : 'text-accent'}">${m.gap <= 0 ? 'Surplus ' + formatINR(Math.abs(m.gap), masked) : formatINR(m.gap, masked)}</span></div>
        </div>
      </div>
    </div>
  </div>`;
}

function renderProtector() {
  const p = ui.account.profile;
  const masked = p.privacy.hideBalances;
  const g = getActiveGoal();
  if (!g) return `<div class="card text-center muted">Add a goal first to enable Goal Protector monitoring.</div>`;

  const m = calculateGoalMetrics(g, p.assumptions);
  const growthPct = 100 - g.monthlySafePct;
  const gp = buildSixMonthGlidepath(growthPct);
  const behind = m.gap > 2000;

  const gpChart = areaLineChartSVG({
    labels: gp.map((x) => x.label),
    yFormat: 'pct',
    masked: false,
    series: [
      { name: 'Safe (Liquid/Debt %)', values: gp.map((x) => x.safe), color: '#20B67A', fill: true, fillOpacity: 0.25, width: 3 },
      { name: 'Growth (Equity %)', values: gp.map((x) => x.growth), color: '#F20A83', fill: true, fillOpacity: 0.22, width: 3 },
    ],
  });

  return `
  <div class="space-y">
    <div>
      <h1 class="page-title">Goal Protector</h1>
      <p class="page-sub">Pace monitoring and a six-month glidepath to shield <strong>${esc(g.title)}</strong> before purchase day.</p>
    </div>

    <div class="card flex flex-wrap items-center justify-between gap-4" style="border-left:4px solid var(--accent);background:#fffbf7;">
      <div class="flex items-start gap-3" style="max-width:650px;">
        <div class="alert-icon">${icon('shield', 20)}</div>
        <div>
          <div class="font-extrabold" style="font-size:14.5px;">"Your ${esc(g.category)} purchase is approaching. Consider gradually reducing equity exposure to protect your savings."</div>
          <p class="muted" style="font-size:12px;margin:4px 0 0;">Arthly focuses on horizon protection — we never claim to predict markets accurately or guarantee returns.</p>
        </div>
      </div>
      <button class="btn-primary" data-action="apply-glidepath">Shift to Safer Mix</button>
    </div>

    <div class="grid grid-3">
      <div class="card card-tight">
        <div class="flex justify-between"><span class="eyebrow" style="color:var(--muted);">Funding Pace</span><span class="${behind ? 'text-accent' : 'text-success'}">${icon(behind ? 'alert' : 'checkCircle', 17)}</span></div>
        <div class="font-extrabold" style="font-size:20px;margin-top:8px;">${behind ? 'Behind Target' : 'On Track'}</div>
        <div class="muted" style="font-size:12px;margin-top:4px;">${behind ? `Gap of ${formatINR(m.gap, masked)}. Suggested SIP: ${formatINR(m.requiredMonthlySip, masked)}/mo.` : `Projected buffer of ${formatINR(Math.abs(m.gap), masked)}.`}</div>
      </div>
      <div class="card card-tight">
        <div class="flex justify-between"><span class="eyebrow" style="color:var(--muted);">Equity Exposure</span><span class="${m.monthsRemaining <= 9 && growthPct > 35 ? 'text-primary' : 'text-success'}">${icon('pie', 17)}</span></div>
        <div class="font-extrabold" style="font-size:20px;margin-top:8px;">${growthPct}% Growth</div>
        <div class="muted" style="font-size:12px;margin-top:4px;">${m.monthsRemaining <= 9 && growthPct > 35 ? 'High for <9 months left. Consider tapering.' : 'Balanced for your remaining timeline.'}</div>
      </div>
      <div class="card card-tight">
        <div class="flex justify-between"><span class="eyebrow" style="color:var(--muted);">Time Cushion</span><span class="text-primary">${icon('calendar', 17)}</span></div>
        <div class="font-extrabold" style="font-size:20px;margin-top:8px;">${m.monthsRemaining} Months</div>
        <div class="muted" style="font-size:12px;margin-top:4px;">Est. purchase: ${m.estimatedAchievementDate}</div>
      </div>
    </div>

    <div class="card">
      <div class="flex flex-wrap items-center justify-between gap-2" style="margin-bottom:12px;">
        <div>
          <h3 class="section-title">Six-Month Glidepath Towards Safety</h3>
          <p class="page-sub" style="font-size:12px;">Gradually increases Safe assets from 6 months out to 100% liquid on purchase day.</p>
        </div>
        <button class="text-primary font-bold" style="font-size:12px;" data-action="nav" data-route="simulator">Test -15% drop →</button>
      </div>
      ${gpChart}
      <div class="grid grid-2 gap-3" style="margin-top:14px;">
        <div style="background:var(--surface-soft);border-radius:14px;padding:13px;font-size:12px;"><strong>Recommended Step #1:</strong> Route fresh monthly contributions to liquid/debt funds starting 6 months before buying.</div>
        <div style="background:var(--surface-soft);border-radius:14px;padding:13px;font-size:12px;"><strong>Recommended Step #2:</strong> Combine a ₹500/mo SIP boost with city discounts in Deal Hunter to close gaps faster.</div>
      </div>
    </div>
  </div>`;
}

function renderDeals() {
  const p = ui.account.profile;
  const masked = p.privacy.hideBalances;
  const active = getActiveGoal();
  const filtered = SIMULATED_DEALS.filter((d) => ui.dealFilter === 'all' || d.type === ui.dealFilter);

  return `
  <div class="space-y">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="page-title">Deal Hunter</h1>
        <p class="page-sub">Lower your target purchase price with outright-cash offers near ${esc(p.city)}.</p>
      </div>
      <span class="pill pill-orange">${icon('info', 13)} Simulated Mock Listings (API-Ready)</span>
    </div>

    <div class="alert-banner" style="background:linear-gradient(90deg,#fff0f7,#fff);border-color:#ffd1e8;">
      <div class="flex items-center gap-3">
        <div class="brand-mark">${icon('tag', 18)}</div>
        <div>
          <div class="font-extrabold" style="font-size:14px;">Great news, ${esc(p.name)}! A dealer in ${esc(p.city)} is offering ₹7,000 off your selected bike.</div>
          <div class="muted" style="font-size:12px;">Malwa Motors, Vijay Nagar · Valid till 31 Jan 2027 · Simulated offer</div>
        </div>
      </div>
      <span class="pill pill-green">Outright Cash Bonus</span>
    </div>

    <div class="flex flex-wrap gap-2">
      ${[
        ['all', 'All Offers'], ['dealer', 'Dealer Discounts'], ['festive', 'Festive Offers'],
        ['preowned', 'Pre-Owned'], ['alternative', 'Alternatives'],
      ].map(([id, lbl]) => `<button class="btn-chip ${ui.dealFilter === id ? 'active' : ''}" data-action="deal-filter" data-filter="${id}">${lbl}</button>`).join('')}
    </div>

    <div class="grid grid-2">
      ${filtered.map((d) => {
        const saving = d.originalPrice - d.discountedPrice;
        const applied = active?.appliedDealId === d.id;
        return `<div class="card deal-card">
          <div class="deal-img">
            <img src="${d.imageUrl}" alt="${esc(d.title)}" />
            <span class="pill badge-float" style="background:rgba(255,255,255,0.95);color:var(--primary);">${esc(d.badge)}</span>
          </div>
          <div class="flex-1 flex flex-col justify-between" style="padding:16px;">
            <div>
              <div class="flex items-center gap-1 muted" style="font-size:11px;font-weight:700;"><span class="text-primary">${icon('pin', 12)}</span> ${esc(d.dealerName)} · ${esc(d.city)}</div>
              <div class="font-extrabold" style="font-size:15px;margin-top:4px;">${esc(d.title)}</div>
              <div class="muted" style="font-size:12px;margin-top:5px;line-height:1.45;">${esc(d.highlight)}</div>
            </div>
            <div class="flex flex-wrap items-end justify-between gap-2" style="border-top:1px solid var(--border);padding-top:12px;margin-top:14px;">
              <div>
                <div class="muted" style="font-size:11px;text-decoration:line-through;">${formatINR(d.originalPrice, masked)}</div>
                <div class="flex items-center gap-2"><span class="font-extrabold" style="font-size:18px;">${formatINR(d.discountedPrice, masked)}</span><span class="pill pill-green" style="padding:2px 8px;font-size:10px;">Save ${formatINR(saving, masked)}</span></div>
                <div class="muted" style="font-size:10.5px;margin-top:2px;">Valid till ${formatDateFull(d.validUntil)} · Simulated</div>
              </div>
              <button class="${applied ? 'btn-primary' : 'btn-pink-outline'}" style="${applied ? 'background:var(--success);box-shadow:none;' : ''}padding:7px 14px;font-size:12px;" data-action="apply-deal" data-id="${d.id}">
                ${applied ? `${icon('check', 13)} Applied` : 'Apply to Goal'}
              </button>
            </div>
          </div>
        </div>`;
      }).join('')}
    </div>
    <p class="muted text-center" style="font-size:11.5px;">All listings above are <strong>simulated mock deals</strong> for demonstration and are not verified live dealer quotes.</p>
  </div>`;
}

function renderSimulator() {
  const p = ui.account.profile;
  const masked = p.privacy.hideBalances;
  const g = getActiveGoal();
  if (!g) return `<div class="card text-center muted">Add a goal first to run What-If scenarios.</div>`;

  const baseM = calculateGoalMetrics(g, p.assumptions);
  const modM = calculateGoalMetrics(g, p.assumptions, {
    inflationRate: ui.sim.inflation / 100,
    growthShockPct: ui.sim.shock,
    extraMonthly: ui.sim.extraMonthly,
    incomePauseMonths: ui.sim.pauseMonths,
  });
  const baseProb = calculateProbabilityScore(g, baseM, p);
  const modProb = calculateProbabilityScore(
    { ...g, monthlyContribution: g.monthlyContribution + ui.sim.extraMonthly, inflationRate: ui.sim.inflation / 100 },
    modM,
    p,
    { inflationRate: ui.sim.inflation / 100, marketShockPct: ui.sim.shock }
  );
  const delta = modM.projectedCorpus - baseM.projectedCorpus;

  const chart = areaLineChartSVG({
    labels: baseM.projection.map((x) => (x.month === 0 ? 'Now' : `M${x.month}`)),
    targetLine: Math.round(modM.discountedTarget),
    masked,
    series: [
      { name: 'Original Plan', values: baseM.projection.map((x) => x.totalCorpus), color: '#20B67A', width: 2.5 },
      { name: 'Modified Scenario', values: modM.projection.map((x) => x.totalCorpus), color: '#F20A83', width: 3.1 },
    ],
  });

  return `
  <div class="space-y">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="page-title">What-If Simulator</h1>
        <p class="page-sub">Test market swings, inflation spikes, raises, and income pauses on <strong>${esc(g.title)}</strong>.</p>
      </div>
      <button class="btn-soft" data-action="sim-reset">${icon('reset', 14)} Reset Baseline</button>
    </div>

    <div class="grid grid-5 gap-3">
      ${WHAT_IF_SCENARIOS.map((s) => `
        <button class="scenario-tile ${ui.sim.preset === s.id ? 'active' : ''}" data-action="sim-preset" data-id="${s.id}">
          <span class="scenario-code">${s.code}</span>
          <div class="font-extrabold" style="font-size:12.5px;margin-top:8px;">${esc(s.name)}</div>
          <div class="muted" style="font-size:11px;margin-top:3px;line-height:1.35;">${esc(s.subtitle)}</div>
        </button>`).join('')}
    </div>

    <div class="grid grid-12">
      <div class="card col-4 space-y-sm">
        <h3 class="section-title" style="font-size:14px;">Fine-Tune Scenario</h3>
        <div class="field"><label class="flex justify-between"><span>Market Shock</span><span class="${ui.sim.shock < 0 ? 'text-accent' : 'text-success'}">${ui.sim.shock > 0 ? '+' : ''}${ui.sim.shock}%</span></label><input class="slider" type="range" min="-35" max="35" step="5" value="${ui.sim.shock}" data-action="sim-shock" /></div>
        <div class="field"><label class="flex justify-between"><span>Inflation Rate</span><span class="text-primary">${ui.sim.inflation}%</span></label><input class="slider" type="range" min="3" max="12" step="1" value="${ui.sim.inflation}" data-action="sim-infl" /></div>
        <div class="field"><label class="flex justify-between"><span>Extra Monthly SIP</span><span class="text-success">+${formatINR(ui.sim.extraMonthly, masked)}/mo</span></label><input class="slider" type="range" min="0" max="5000" step="250" value="${ui.sim.extraMonthly}" data-action="sim-extra" /></div>
        <div class="field"><label class="flex justify-between"><span>Income Pause</span><span class="text-accent">${ui.sim.pauseMonths} mo</span></label><input class="slider" type="range" min="0" max="6" step="1" value="${ui.sim.pauseMonths}" data-action="sim-pause" /></div>

        <div class="grid grid-2 gap-2" style="border-top:1px solid var(--border);padding-top:12px;">
          <div style="background:var(--surface-soft);padding:10px;border-radius:12px;"><div class="muted" style="font-size:11px;">Original Date</div><div class="font-extrabold" style="font-size:13px;">${baseM.estimatedAchievementDate}</div></div>
          <div style="background:#fff0f7;padding:10px;border-radius:12px;"><div class="muted" style="font-size:11px;">Modified Date</div><div class="font-extrabold text-primary" style="font-size:13px;">${modM.estimatedAchievementDate}</div></div>
          <div style="background:var(--surface-soft);padding:10px;border-radius:12px;"><div class="muted" style="font-size:11px;">Req. Monthly SIP</div><div class="font-extrabold" style="font-size:13px;">${formatINR(modM.requiredMonthlySip, masked)}</div></div>
          <div style="background:var(--surface-soft);padding:10px;border-radius:12px;"><div class="muted" style="font-size:11px;">Corpus Delta</div><div class="font-extrabold ${delta >= 0 ? 'text-success' : 'text-accent'}" style="font-size:13px;">${delta >= 0 ? '+' : ''}${formatINR(delta, masked)}</div></div>
        </div>
      </div>

      <div class="card col-8">
        <div class="flex flex-wrap items-center justify-between gap-2" style="margin-bottom:12px;">
          <div>
            <h3 class="section-title">Original Plan vs Modified Scenario</h3>
            <p class="page-sub" style="font-size:12px;">Corpus: <strong>${formatINR(baseM.projectedCorpus, masked)}</strong> → <strong class="text-primary">${formatINR(modM.projectedCorpus, masked)}</strong></p>
          </div>
          <span class="pill pill-neutral">Score: ${baseProb.score}% → <span class="text-primary">${modProb.score}%</span></span>
        </div>
        ${chart}
        <div class="flex flex-wrap gap-4 muted" style="font-size:11px;font-weight:700;margin-top:10px;">
          <span class="flex items-center gap-1"><span style="width:12px;height:3px;background:#20B67A;"></span> Original Plan</span>
          <span class="flex items-center gap-1"><span style="width:12px;height:3px;background:#F20A83;"></span> Modified Scenario</span>
          <span class="flex items-center gap-1"><span style="width:12px;height:2px;background:#FF9B54;"></span> Target Cost</span>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="grid grid-12 items-center">
        <div class="col-4 text-center">
          <div class="eyebrow" style="color:var(--muted);margin-bottom:10px;">Modified Probability Score</div>
          ${probabilityRingSVG(modProb, 148)}
        </div>
        <div class="col-8">
          <h3 class="section-title">Transparent Scoring Factors (Illustrative Model)</h3>
          <p class="page-sub" style="font-size:12px;margin-bottom:14px;">Computed from savings rate, time remaining, required contribution, volatility fit, and price sensitivity. Not a statistically validated probability.</p>
          <div class="grid grid-2 gap-3">
            ${modProb.factors.map((f) => `
              <div style="background:var(--surface-soft);border-radius:13px;padding:11px;">
                <div class="flex justify-between font-bold" style="font-size:12px;"><span>${esc(f.label)}</span><span>${f.impact}/${f.max}</span></div>
                <div class="progress-track sm" style="margin:6px 0;"><div class="progress-fill" style="width:${Math.round((f.impact / f.max) * 100)}%;"></div></div>
                <div class="muted" style="font-size:11px;">${esc(f.note)}</div>
              </div>`).join('')}
          </div>
        </div>
      </div>
    </div>
  </div>`;
}

function renderProfile() {
  const p = ui.account.profile;
  return `
  <form id="profile-form" class="space-y">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="page-title">Profile &amp; Settings</h1>
        <p class="page-sub">Edit income, assumptions, notifications, and privacy preferences.</p>
      </div>
      <button type="submit" class="btn-primary">Save Changes</button>
    </div>

    <div class="grid grid-2">
      <div class="card space-y-sm">
        <div class="flex items-center gap-2 section-title" style="font-size:14.5px;"><span class="text-primary">${icon('user', 16)}</span> Personal &amp; Income Details</div>
        <div class="grid grid-2 gap-3">
          <div class="field"><label>Name</label><input class="input" name="name" value="${esc(p.name)}" required /></div>
          <div class="field"><label>Age</label><input class="input" type="number" name="age" min="18" max="75" value="${p.age}" /></div>
          <div class="field"><label>City</label><select class="select" name="city">${INDIAN_CITIES.map((c) => `<option value="${c}" ${p.city === c ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
          <div class="field"><label>Monthly Salary (₹)</label><input class="input" type="number" name="monthlySalary" value="${p.monthlySalary}" /></div>
          <div class="field"><label>Current Savings (₹)</label><input class="input" type="number" name="currentSavings" value="${p.currentSavings}" /></div>
          <div class="field"><label>Monthly Capacity (₹)</label><input class="input" type="number" name="monthlyCapacity" value="${p.monthlyCapacity}" /></div>
        </div>
      </div>

      <div class="card space-y-sm">
        <div class="flex items-center gap-2 section-title" style="font-size:14.5px;"><span class="text-primary">${icon('sliders', 16)}</span> Financial Assumptions</div>
        <div class="grid grid-2 gap-3">
          <div class="field"><label>Inflation Rate (%)</label><input class="input" type="number" step="0.5" name="inflationRate" value="${(p.assumptions.inflationRate * 100).toFixed(1)}" /></div>
          <div class="field"><label>Safe Return (%)</label><input class="input" type="number" step="0.5" name="safeReturn" value="${(p.assumptions.safeReturn * 100).toFixed(1)}" /></div>
          <div class="field"><label>Growth Return (%)</label><input class="input" type="number" step="0.5" name="growthReturn" value="${(p.assumptions.growthReturn * 100).toFixed(1)}" /></div>
          <div class="field"><label>Loan Rate (%)</label><input class="input" type="number" step="0.5" name="emiInterestRate" value="${(p.assumptions.emiInterestRate * 100).toFixed(1)}" /></div>
        </div>
        <p class="muted" style="font-size:11.5px;margin:0;">Updating assumptions dynamically recalculates Dashboard, Allocation, and EMI vs Arthly.</p>
      </div>

      <div class="card space-y-sm">
        <div class="flex items-center gap-2 section-title" style="font-size:14.5px;"><span class="text-primary">${icon('bell', 16)}</span> Notifications</div>
        ${[
          ['paceAlerts', 'Pace & Goal Gap Alerts'],
          ['marketRiskAlerts', 'Market Risk Check-ins'],
          ['glidepathReminders', '6-Month Glidepath Reminders'],
          ['dealAlerts', 'City Dealer & Festive Deal Alerts'],
        ].map(([k, lbl]) => `<label class="toggle-row"><span>${lbl}</span><input type="checkbox" name="n_${k}" ${p.notifications[k] ? 'checked' : ''} /></label>`).join('')}
      </div>

      <div class="card space-y-sm">
        <div class="flex items-center gap-2 section-title" style="font-size:14.5px;"><span class="text-success">${icon('shield', 16)}</span> Privacy &amp; Demo Controls</div>
        <label class="toggle-row"><span>Hide Rupee (₹) Balances</span><input type="checkbox" name="p_hideBalances" ${p.privacy.hideBalances ? 'checked' : ''} /></label>
        <label class="toggle-row"><span>Show City-Based Mock Offers</span><input type="checkbox" name="p_showCityOffers" ${p.privacy.showCityOffers ? 'checked' : ''} /></label>
        <div style="padding-top:8px;">
          <button type="button" class="btn-pink-outline" data-action="reset-demo">${icon('reset', 14)} Reset Demo Data to Aarav Default</button>
        </div>
      </div>
    </div>
  </form>`;
}

function renderGoalModal() {
  if (!ui.modal) return '';
  const g = ui.modal.goal;
  const infl = +(g.inflationRate * 100).toFixed(1);
  const months = monthsBetweenNowAnd(g.targetDate);
  const futurePrice = calcFutureGoalPrice(g.currentPrice, g.inflationRate, months / 12);
  const blended = 0.4 * ui.account.profile.assumptions.safeReturn + 0.6 * ui.account.profile.assumptions.growthReturn;
  const reqSip = calcRequiredMonthlySip(futurePrice, g.existingSavings, blended, months);

  return `
  <div class="modal-backdrop" id="modal-backdrop">
    <div class="modal-card fade-in">
      <div class="flex items-start justify-between gap-3" style="margin-bottom:16px;">
        <div>
          <h2 style="margin:0;font-size:20px;font-weight:800;">${ui.modal.mode === 'edit' ? 'Edit Financial Goal' : 'Create New Goal'}</h2>
          <p class="page-sub" style="font-size:12.5px;">Inflation-adjusted target price updates live as you adjust.</p>
        </div>
        <button class="btn-icon" data-action="close-modal">${icon('x', 17)}</button>
      </div>
      <form id="goal-form" class="space-y-sm">
        <div class="grid grid-3 gap-2" style="grid-template-columns:repeat(6,minmax(0,1fr));">
          ${Object.entries(CATEGORY_META).map(([key, meta]) => `
            <button type="button" class="cat-tile ${g.category === key ? 'active' : ''}" data-action="modal-cat" data-cat="${key}">
              <img src="${meta.image}" alt="${meta.label}" />
              <div style="font-size:10.5px;font-weight:800;margin-top:4px;">${meta.label}</div>
            </button>`).join('')}
        </div>
        <div class="field"><label>Goal Title</label><input class="input" id="gm-title" value="${esc(g.title)}" placeholder="e.g., My Bike Fund" /></div>
        <div class="grid grid-2 gap-3">
          <div class="field"><label>Current Price (₹)</label><input class="input" type="number" id="gm-price" value="${g.currentPrice}" /></div>
          <div class="field"><label>Target Date</label><input class="input" type="date" id="gm-date" value="${g.targetDate}" /></div>
          <div class="field"><label>Existing Savings (₹)</label><input class="input" type="number" id="gm-savings" value="${g.existingSavings}" /></div>
          <div class="field"><label>Monthly SIP (₹)</label><input class="input" type="number" id="gm-monthly" value="${g.monthlyContribution}" /></div>
        </div>
        <div class="field"><label class="flex justify-between"><span>Annual Inflation Rate</span><span class="text-primary" id="gm-infl-lbl">${infl}% p.a.</span></label><input class="slider" type="range" id="gm-infl" min="2" max="12" step="0.5" value="${infl}" /></div>

        <div style="background:linear-gradient(135deg,#fff2f8,#f5f4f7);border-radius:16px;padding:14px;">
          <div class="flex items-center gap-1 eyebrow">${icon('calc', 13)} Live Inflation-Adjusted Preview</div>
          <div class="grid grid-3 gap-3" style="margin-top:8px;">
            <div><div class="muted" style="font-size:11px;">Future Goal Price</div><div class="font-extrabold" style="font-size:18px;" id="gm-fp">${formatINR(futurePrice)}</div></div>
            <div><div class="muted" style="font-size:11px;">Timeline</div><div class="font-extrabold" style="font-size:18px;" id="gm-mo">${months} mo</div></div>
            <div><div class="muted" style="font-size:11px;">Recommended SIP</div><div class="font-extrabold text-primary" style="font-size:18px;" id="gm-sip">${formatINR(reqSip)}/mo</div></div>
          </div>
          <div class="muted" style="font-size:11px;margin-top:6px;">Future Price = Current × (1 + ${infl}%)^${(months / 12).toFixed(2)} yrs</div>
        </div>

        ${ui.modalError ? `<div class="error-box">${esc(ui.modalError)}</div>` : ''}
        <div class="flex justify-end gap-2" style="padding-top:6px;">
          <button type="button" class="btn-soft" data-action="close-modal">Cancel</button>
          <button type="submit" class="btn-primary">${ui.modal.mode === 'edit' ? 'Save Changes' : 'Create Goal'}</button>
        </div>
      </form>
    </div>
  </div>`;
}

// ==========================================
// MASTER RENDER
// ==========================================
function render() {
  if (!ui.account) {
    app.innerHTML = renderAuth();
  } else if (!ui.account.profile.onboardingCompleted) {
    app.innerHTML = renderOnboarding();
  } else {
    let view = '';
    switch (ui.route) {
      case 'dashboard': view = renderDashboard(); break;
      case 'goals': view = renderGoals(); break;
      case 'allocation': view = renderAllocation(); break;
      case 'protector': view = renderProtector(); break;
      case 'deals': view = renderDeals(); break;
      case 'simulator': view = renderSimulator(); break;
      case 'profile': view = renderProfile(); break;
      default: view = renderDashboard();
    }
    app.innerHTML = renderShell(view) + renderGoalModal() + (ui.toast ? `<div class="toast">${icon('checkCircle', 16)} ${esc(ui.toast)}</div>` : '');
  }
}

// ==========================================
// EVENT DELEGATION
// ==========================================
app.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el) {
    if (e.target.id === 'modal-backdrop') { ui.modal = null; render(); }
    return;
  }
  const a = el.dataset.action;

  if (a === 'auth-mode') { ui.authMode = el.dataset.mode; ui.authError = ''; render(); }
  else if (a === 'demo-login') { ui.account = loginAsDemo(); ui.route = 'dashboard'; render(); }
  else if (a === 'ob-city') { ui.onboard.city = el.dataset.city; render(); }
  else if (a === 'ob-cat') {
    const cat = el.dataset.cat;
    ui.onboard.category = cat;
    ui.onboard.price = CATEGORY_META[cat].defaultPrice;
    render();
  } else if (a === 'ob-next') {
    const sal = document.getElementById('ob-salary');
    if (sal) {
      ui.onboard.salary = Number(sal.value) || 35000;
      ui.onboard.savings = Number(document.getElementById('ob-savings').value) || 0;
      ui.onboard.capacity = Number(document.getElementById('ob-capacity').value) || 3000;
    }
    ui.onboardStep = Number(el.dataset.step);
    render();
  } else if (a === 'ob-finish') {
    const priceInput = document.getElementById('ob-price');
    const price = Math.max(5000, Number(priceInput?.value) || CATEGORY_META[ui.onboard.category].defaultPrice);
    const gid = 'goal-' + Date.now();
    commit({
      ...ui.account,
      profile: {
        ...ui.account.profile,
        city: ui.onboard.city,
        monthlySalary: ui.onboard.salary,
        currentSavings: ui.onboard.savings,
        monthlyCapacity: ui.onboard.capacity,
        onboardingCompleted: true,
      },
      goals: [{
        id: gid,
        title: `My ${CATEGORY_META[ui.onboard.category].label}`,
        category: ui.onboard.category,
        currentPrice: price,
        targetDate: addMonthsIso(CATEGORY_META[ui.onboard.category].defaultMonths),
        existingSavings: ui.onboard.savings,
        monthlyContribution: ui.onboard.capacity,
        inflationRate: 0.06,
        initialSafePct: 70,
        monthlySafePct: 40,
        appliedDiscount: 0,
        appliedDealId: null,
        imageUrl: CATEGORY_META[ui.onboard.category].image,
        emiDownPayment: Math.round(price * 0.15),
        emiInterestRate: 0.12,
        emiMonths: 24,
      }],
      activeGoalId: gid,
    });
    ui.route = 'dashboard';
    render();
  } else if (a === 'nav') {
    ui.route = el.dataset.route;
    ui.drawerOpen = false;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    render();
  } else if (a === 'toggle-drawer') { ui.drawerOpen = !ui.drawerOpen; render(); }
  else if (a === 'logout') { logoutAccount(); ui.account = null; ui.route = 'dashboard'; render(); }
  else if (a === 'toggle-mask') {
    commit({ ...ui.account, profile: { ...ui.account.profile, privacy: { ...ui.account.profile.privacy, hideBalances: !ui.account.profile.privacy.hideBalances } } });
    render();
  } else if (a === 'open-new-goal') {
    ui.modalError = '';
    ui.modal = {
      mode: 'new',
      goal: {
        id: 'goal-' + Date.now(), title: '', category: 'bike',
        currentPrice: CATEGORY_META.bike.defaultPrice, targetDate: addMonthsIso(24),
        existingSavings: 20000, monthlyContribution: 3500,
        inflationRate: ui.account.profile.assumptions.inflationRate,
        initialSafePct: 70, monthlySafePct: 40, appliedDiscount: 0, appliedDealId: null,
        imageUrl: CATEGORY_META.bike.image, emiDownPayment: 20000, emiInterestRate: 0.12, emiMonths: 24,
      },
    };
    render();
  } else if (a === 'edit-goal') {
    e.stopPropagation();
    const g = ui.account.goals.find((x) => x.id === el.dataset.id);
    if (g) { ui.modalError = ''; ui.modal = { mode: 'edit', goal: { ...g } }; render(); }
  } else if (a === 'delete-goal') {
    e.stopPropagation();
    const goals = ui.account.goals.filter((x) => x.id !== el.dataset.id);
    commit({ ...ui.account, goals, activeGoalId: goals.some((x) => x.id === ui.account.activeGoalId) ? ui.account.activeGoalId : (goals[0]?.id || '') });
    showToast('Goal deleted.');
  } else if (a === 'select-goal') {
    commit({ ...ui.account, activeGoalId: el.dataset.id });
    render();
  } else if (a === 'close-modal') { ui.modal = null; render(); }
  else if (a === 'modal-cat') {
    const cat = el.dataset.cat;
    ui.modal.goal.category = cat;
    ui.modal.goal.imageUrl = CATEGORY_META[cat].image;
    if (ui.modal.mode === 'new') {
      ui.modal.goal.currentPrice = CATEGORY_META[cat].defaultPrice;
      ui.modal.goal.targetDate = addMonthsIso(CATEGORY_META[cat].defaultMonths);
    }
    render();
  } else if (a === 'mini-add') {
    const miniGoals = ui.account.miniGoals.map((mg) => {
      if (mg.id !== el.dataset.id) return mg;
      const savedAmount = Math.min(mg.targetAmount, mg.savedAmount + 250);
      const completed = savedAmount >= mg.targetAmount;
      return { ...mg, savedAmount, completed, message: completed ? 'Completed! Badge unlocked.' : mg.message };
    });
    commit({ ...ui.account, miniGoals });
    showToast('Added ₹250 to mini goal!');
  } else if (a === 'apply-glidepath') {
    const g = getActiveGoal();
    if (g) {
      const updated = { ...g, initialSafePct: Math.max(g.initialSafePct, 85), monthlySafePct: Math.max(g.monthlySafePct, 75) };
      commit({ ...ui.account, goals: ui.account.goals.map((x) => (x.id === g.id ? updated : x)) });
      showToast('Shifted allocation toward Safe assets.');
    }
  } else if (a === 'deal-filter') { ui.dealFilter = el.dataset.filter; render(); }
  else if (a === 'apply-deal') {
    const g = getActiveGoal();
    const d = SIMULATED_DEALS.find((x) => x.id === el.dataset.id);
    if (g && d) {
      const same = g.appliedDealId === d.id;
      const updated = { ...g, appliedDealId: same ? null : d.id, appliedDiscount: same ? 0 : d.originalPrice - d.discountedPrice };
      commit({ ...ui.account, goals: ui.account.goals.map((x) => (x.id === g.id ? updated : x)) });
      showToast(same ? 'Discount removed from goal.' : `Applied ${formatINR(d.originalPrice - d.discountedPrice)} discount!`);
    }
  } else if (a === 'sim-preset') {
    const s = WHAT_IF_SCENARIOS.find((x) => x.id === el.dataset.id);
    const g = getActiveGoal();
    if (s && g) {
      ui.sim = {
        preset: s.id,
        shock: s.marketShockPct,
        inflation: Math.round((s.inflationOverride ?? g.inflationRate) * 100),
        extraMonthly: s.salaryIncreaseMonthly ?? 0,
        pauseMonths: s.incomePauseMonths ?? 0,
      };
      render();
    }
  } else if (a === 'sim-reset') {
    const g = getActiveGoal();
    ui.sim = { preset: 'baseline', shock: 0, inflation: Math.round((g?.inflationRate ?? 0.06) * 100), extraMonthly: 0, pauseMonths: 0 };
    render();
  } else if (a === 'reset-demo') {
    ui.account = resetDemoAccount();
    ui.route = 'dashboard';
    showToast('Demo data reset to Aarav defaults.');
  }
});

app.addEventListener('change', (e) => {
  const el = e.target;
  if (el.dataset.action === 'switch-goal') {
    commit({ ...ui.account, activeGoalId: el.value });
    render();
  }
});

app.addEventListener('input', (e) => {
  const el = e.target;
  const a = el.dataset.action;
  const g = getActiveGoal();

  const rerenderKeepSlider = () => {
    render();
    if (a) {
      const next = app.querySelector(`[data-action="${a}"]`);
      if (next && typeof next.focus === 'function') next.focus({ preventScroll: true });
    }
  };

  if (a === 'alloc-init' && g) {
    const updated = { ...g, initialSafePct: Number(el.value) };
    commit({ ...ui.account, goals: ui.account.goals.map((x) => (x.id === g.id ? updated : x)) });
    rerenderKeepSlider();
  } else if (a === 'alloc-monthly' && g) {
    const updated = { ...g, monthlySafePct: Number(el.value) };
    commit({ ...ui.account, goals: ui.account.goals.map((x) => (x.id === g.id ? updated : x)) });
    rerenderKeepSlider();
  } else if (a === 'emi-rate' && g) {
    const updated = { ...g, emiInterestRate: Number(el.value) / 100 };
    commit({ ...ui.account, goals: ui.account.goals.map((x) => (x.id === g.id ? updated : x)) });
    rerenderKeepSlider();
  } else if (a === 'emi-months' && g) {
    const updated = { ...g, emiMonths: Number(el.value) };
    commit({ ...ui.account, goals: ui.account.goals.map((x) => (x.id === g.id ? updated : x)) });
    rerenderKeepSlider();
  } else if (a === 'sim-shock') { ui.sim.preset = 'custom'; ui.sim.shock = Number(el.value); rerenderKeepSlider(); }
  else if (a === 'sim-infl') { ui.sim.preset = 'custom'; ui.sim.inflation = Number(el.value); rerenderKeepSlider(); }
  else if (a === 'sim-extra') { ui.sim.preset = 'custom'; ui.sim.extraMonthly = Number(el.value); rerenderKeepSlider(); }
  else if (a === 'sim-pause') { ui.sim.preset = 'custom'; ui.sim.pauseMonths = Number(el.value); rerenderKeepSlider(); }
  else if (ui.modal && ['gm-title', 'gm-price', 'gm-date', 'gm-savings', 'gm-monthly', 'gm-infl'].includes(el.id)) {
    const goal = ui.modal.goal;
    if (el.id === 'gm-title') goal.title = el.value;
    if (el.id === 'gm-price') goal.currentPrice = Math.max(0, Number(el.value) || 0);
    if (el.id === 'gm-date') goal.targetDate = el.value;
    if (el.id === 'gm-savings') goal.existingSavings = Math.max(0, Number(el.value) || 0);
    if (el.id === 'gm-monthly') goal.monthlyContribution = Math.max(0, Number(el.value) || 0);
    if (el.id === 'gm-infl') goal.inflationRate = Number(el.value) / 100;
    const months = monthsBetweenNowAnd(goal.targetDate);
    const fp = calcFutureGoalPrice(goal.currentPrice, goal.inflationRate, months / 12);
    const blended = 0.4 * ui.account.profile.assumptions.safeReturn + 0.6 * ui.account.profile.assumptions.growthReturn;
    const sip = calcRequiredMonthlySip(fp, goal.existingSavings, blended, months);
    const fpEl = document.getElementById('gm-fp');
    const moEl = document.getElementById('gm-mo');
    const sipEl = document.getElementById('gm-sip');
    const ilEl = document.getElementById('gm-infl-lbl');
    if (fpEl) fpEl.textContent = formatINR(fp);
    if (moEl) moEl.textContent = `${months} mo`;
    if (sipEl) sipEl.textContent = `${formatINR(sip)}/mo`;
    if (ilEl) ilEl.textContent = `${(goal.inflationRate * 100).toFixed(1)}% p.a.`;
  }
});

app.addEventListener('submit', (e) => {
  e.preventDefault();
  const form = e.target;

  if (form.id === 'auth-form') {
    const fd = new FormData(form);
    const res = ui.authMode === 'login'
      ? loginWithEmail(fd.get('email'), fd.get('password'))
      : signupWithEmail(fd.get('name'), fd.get('email'), fd.get('password'));
    if (res.error) { ui.authError = res.error; render(); return; }
    ui.account = res.account;
    ui.authError = '';
    ui.onboardStep = 1;
    ui.route = 'dashboard';
    render();
  } else if (form.id === 'goal-form') {
    const goal = ui.modal.goal;
    if (!goal.title.trim()) { ui.modalError = 'Please enter a goal title.'; render(); return; }
    if (goal.currentPrice < 1000) { ui.modalError = 'Enter a price of at least ₹1,000.'; render(); return; }
    const exists = ui.account.goals.some((x) => x.id === goal.id);
    const goals = exists ? ui.account.goals.map((x) => (x.id === goal.id ? goal : x)) : [...ui.account.goals, goal];
    commit({ ...ui.account, goals, activeGoalId: goal.id });
    ui.modal = null;
    showToast(exists ? 'Goal updated!' : 'New goal created!');
  } else if (form.id === 'profile-form') {
    const fd = new FormData(form);
    const p = ui.account.profile;
    commit({
      ...ui.account,
      profile: {
        ...p,
        name: String(fd.get('name') || p.name).trim(),
        age: Number(fd.get('age')) || p.age,
        city: String(fd.get('city') || p.city),
        monthlySalary: Math.max(0, Number(fd.get('monthlySalary')) || 0),
        currentSavings: Math.max(0, Number(fd.get('currentSavings')) || 0),
        monthlyCapacity: Math.max(0, Number(fd.get('monthlyCapacity')) || 0),
        assumptions: {
          ...p.assumptions,
          inflationRate: Math.max(0, Number(fd.get('inflationRate')) || 6) / 100,
          safeReturn: Math.max(0, Number(fd.get('safeReturn')) || 7) / 100,
          growthReturn: Math.max(0, Number(fd.get('growthReturn')) || 11) / 100,
          emiInterestRate: Math.max(0, Number(fd.get('emiInterestRate')) || 12) / 100,
        },
        notifications: {
          paceAlerts: fd.has('n_paceAlerts'),
          marketRiskAlerts: fd.has('n_marketRiskAlerts'),
          glidepathReminders: fd.has('n_glidepathReminders'),
          dealAlerts: fd.has('n_dealAlerts'),
        },
        privacy: {
          hideBalances: fd.has('p_hideBalances'),
          showCityOffers: fd.has('p_showCityOffers'),
        },
      },
    });
    showToast('Profile and assumptions saved!');
  }
});

// Chart Hover Tooltip
document.addEventListener('mousemove', (e) => {
  const hit = e.target.closest('[data-tip]');
  if (!hit) { tipEl.style.display = 'none'; return; }
  tipEl.textContent = hit.getAttribute('data-tip');
  tipEl.style.display = 'block';
  const x = Math.min(window.innerWidth - tipEl.offsetWidth - 16, e.clientX + 14);
  const y = Math.max(12, e.clientY - 38);
  tipEl.style.left = x + 'px';
  tipEl.style.top = y + 'px';
});
document.addEventListener('mouseleave', () => { tipEl.style.display = 'none'; });

render();

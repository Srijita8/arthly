import { icon } from './icons.js';
import {
  addMonthsIso, buildSixMonthGlidepath, calcFutureGoalPrice,
  calculateEmiBreakdown, calculateGoalMetrics, calculateProbabilityScore,
  clamp, formatDateFull, formatINR,
} from './finance.js';
import {
  CATALOG_CATEGORIES, CATEGORY_ICON, PRODUCT_CATALOG,
  createGoalFromProduct, fallbackImageFor, getDealsForGoal,
} from './catalog.js';
import { AARAV_STORY, INDIAN_CITIES, WHAT_IF_SCENARIOS } from './seed.js';
import {
  getSessionAccount, loginAsAaravDemo, loginAsDemo, loginWithEmail, logoutAccount,
  resetDemoAccount, saveAccountState, signupWithEmail,
} from './storage.js';
import { areaLineChartSVG, barChartSVG, donutChartSVG, probabilityRingSVG } from './charts.js';
import { createChatState, generateAgentReply, renderChatbot } from './chatbot.js';

const app = document.getElementById('app');
const tipEl = document.getElementById('chart-tooltip');

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', ico: 'dashboard' },
  { id: 'catalog', label: 'Choose Your Goal', ico: 'grid' },
  { id: 'goals', label: 'My Goals', ico: 'target' },
  { id: 'allocation', label: 'Allocation Planner', ico: 'pie' },
  { id: 'protector', label: 'Goal Protector', ico: 'shield' },
  { id: 'deals', label: 'Deal Hunter', ico: 'tag' },
  { id: 'simulator', label: 'What-If Simulator', ico: 'sliders' },
  { id: 'profile', label: 'Profile', ico: 'user' },
];

// Single Global App State
// selectedGoal ALWAYS drives every screen (Dashboard, Goal Setup, My Goals, Allocation, Protector, Deal Hunter, Simulator)
const ui = {
  account: getSessionAccount(),
  route: 'dashboard',
  drawerOpen: false,
  authMode: 'login',
  authError: '',
  onboardStep: 1,
  onboard: { salary: 55000, savings: 25000, capacity: 6000, city: 'Bengaluru' },
  // Product Catalog search & filter
  catalogQuery: '',
  catalogCategory: 'All',
  // Selected Product / Draft Goal being configured on Goal Setup page
  setupDraft: null, // goal object
  setupMode: 'create', // 'create' | 'edit'
  setupError: '',
  customForm: { open: false, name: '', price: 45000, category: 'Custom Goal', error: '' },
  confirmDeleteGoalId: null,
  mobileDashTab: 'plan', // 'plan' | 'deals' | 'protect' | 'compare'
  chat: createChatState(),
  sim: { preset: 'market-drop', shock: -15, inflation: 5, extraMonthly: 0, pauseMonths: 0 },
  toast: '',
};

let toastTimer = null;
function showToast(msg) {
  ui.toast = msg;
  render();
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { ui.toast = ''; render(); }, 2500);
}

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function imgTag(src, alt, category, extraStyle = '') {
  const fb = fallbackImageFor(category, alt);
  return `<img src="${esc(src || fb)}" alt="${esc(alt)}" data-fb="${esc(fb)}" style="${extraStyle}" onerror="if(this.dataset.fb && this.src!==this.dataset.fb){this.onerror=null;this.src=this.dataset.fb;}" loading="lazy" />`;
}

function commit(nextAccount) {
  ui.account = nextAccount;
  saveAccountState(nextAccount);
}

/**
 * Single source of truth for the currently selected goal across the entire app.
 */
function getSelectedGoal() {
  if (!ui.account || !ui.account.goals.length) return null;
  const sid = ui.account.selectedGoalId || ui.account.activeGoalId;
  return ui.account.goals.find((g) => g.id === sid) || ui.account.goals[0];
}

function selectGoalGlobally(goalId) {
  if (!ui.account) return;
  const g = ui.account.goals.find((x) => x.id === goalId);
  if (!g) return;
  ui.sim.inflation = Math.round((g.inflationRate ?? 0.05) * 100);
  commit({ ...ui.account, selectedGoalId: g.id, activeGoalId: g.id });
}

function updateGoalRecord(updated) {
  if (!ui.account) return;
  const exists = ui.account.goals.some((x) => x.id === updated.id);
  const goals = exists
    ? ui.account.goals.map((x) => (x.id === updated.id ? updated : x))
    : [updated, ...ui.account.goals];
  commit({
    ...ui.account,
    goals,
    selectedGoalId: updated.id,
    activeGoalId: updated.id,
  });
}

function openSetupForProduct(product) {
  const p = ui.account?.profile;
  const draft = createGoalFromProduct(product, {
    existingSavings: Math.min(product.mrp, p?.currentSavings ? Math.round(p.currentSavings * 0.5) : Math.round(product.mrp * 0.15)),
    inflationRate: p?.assumptions?.inflationRate ?? 0.05,
  });
  ui.setupDraft = draft;
  ui.setupMode = 'create';
  ui.setupError = '';
  ui.route = 'setup';
  window.scrollTo({ top: 0, behavior: 'smooth' });
  render();
}

function openSetupForExistingGoal(goal) {
  ui.setupDraft = { ...goal };
  ui.setupMode = 'edit';
  ui.setupError = '';
  ui.route = 'setup';
  window.scrollTo({ top: 0, behavior: 'smooth' });
  render();
}

// ==========================================
// AUTH & ONBOARDING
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
        <span class="pill" style="background:rgba(255,255,255,0.12);color:#f6d7b0;">Built for young Indian professionals (21–28)</span>
        <h1>Don't borrow for your next big purchase. Build towards it.</h1>
        <p style="font-size:14.5px;line-height:1.6;color:rgba(255,255,255,0.76);">
          Choose any goal — laptops, phones, appliances, furniture, vehicles, travel, and more. Compare EMI vs Arthly, grab the best deal, and buy paid in full.
        </p>
        <div class="grid grid-3 gap-3" style="margin-top:24px;">
          <div class="auth-hero-stat"><div style="font-size:20px;font-weight:800;color:#f6d7b0;">36+</div><div style="font-size:11px;color:rgba(255,255,255,0.72);">Catalog products</div></div>
          <div class="auth-hero-stat"><div style="font-size:20px;font-weight:800;color:#f35575;">₹0</div><div style="font-size:11px;color:rgba(255,255,255,0.72);">EMI interest paid</div></div>
          <div class="auth-hero-stat"><div style="font-size:20px;font-weight:800;color:#c19a6b;">3 Deals</div><div style="font-size:11px;color:rgba(255,255,255,0.72);">Matched per goal</div></div>
        </div>
      </div>
      <div class="flex items-center gap-2" style="font-size:12px;color:rgba(255,255,255,0.65);">
        <span style="color:#f35575;">${icon('shield', 16)}</span>
        Prototype demo · Simulated prices &amp; deals · Zero bank credentials
      </div>
    </section>

    <section class="auth-panel">
      <div class="auth-card fade-in">
        <div class="seg-tabs">
          <button class="seg-tab ${isLogin ? 'active' : ''}" data-action="auth-mode" data-mode="login">Log in</button>
          <button class="seg-tab ${!isLogin ? 'active' : ''}" data-action="auth-mode" data-mode="signup">Sign up</button>
        </div>
        <h2 style="margin:0;font-size:24px;font-weight:800;">${isLogin ? 'Welcome back' : 'Create your account'}</h2>
        <p class="page-sub" style="margin-bottom:20px;">${isLogin ? 'Sign in with email or launch the interactive demo instantly.' : 'Pick your first goal in under 30 seconds.'}</p>

        <form id="auth-form" class="space-y-sm">
          ${!isLogin ? `<div class="field"><label>Full Name</label><input class="input" name="name" placeholder="Your name" required /></div>` : ''}
          <div class="field"><label>Email Address</label><input class="input" type="email" name="email" placeholder="demo@arthly.app" required /></div>
          <div class="field"><label>Password</label><input class="input" type="password" name="password" placeholder="••••••••" required /></div>
          ${ui.authError ? `<div class="error-box">${esc(ui.authError)}</div>` : ''}
          <button type="submit" class="btn-primary w-full" style="padding:12px;margin-top:6px;">${isLogin ? 'Log in to Arthly' : 'Create Account'}</button>
        </form>

        <div class="flex items-center gap-3 muted" style="font-size:11px;font-weight:700;text-transform:uppercase;margin:18px 0;">
          <span style="flex:1;height:1px;background:var(--border);"></span>or explore instantly<span style="flex:1;height:1px;background:var(--border);"></span>
        </div>

        <div class="space-y-sm" style="gap:10px;display:flex;flex-direction:column;">
          <button class="btn-pink-outline w-full" data-action="demo-login">${icon('sparkles', 16)} Launch Interactive Demo (MacBook Air M3)</button>
          <button class="btn-soft w-full" style="padding:11px 16px;" data-action="aarav-login">${icon('user', 15)} Try Aarav's Demo (Indore · ₹35k/mo)</button>
        </div>
        <p class="muted text-center" style="font-size:11px;margin-top:10px;">
          Demo: <code>demo@arthly.app</code> or <code>aarav@arthly.demo</code> · password: <code>arthly123</code>
        </p>
      </div>
    </section>
  </div>`;
}

function renderOnboarding() {
  const s = ui.onboardStep;
  const o = ui.onboard;
  return `
  <div style="min-height:100vh;display:flex;align-items:center;justify-content:center;padding:20px;">
    <div class="card fade-in" style="width:100%;max-width:560px;padding:30px;">
      <div class="flex items-center justify-between" style="margin-bottom:18px;">
        <div class="flex items-center gap-2">
          <div class="brand-mark" style="width:36px;height:36px;">${icon('sparkles', 17)}</div>
          <span style="font-size:17px;font-weight:800;">Arthly Quick Setup</span>
        </div>
        <span class="pill pill-pink">Step ${s} of 2 · &lt;30s</span>
      </div>
      <div class="flex gap-2" style="margin-bottom:24px;">
        ${[1, 2].map((n) => `<div style="flex:1;height:6px;border-radius:9999px;background:${n <= s ? 'var(--primary)' : '#E3DDD3'};"></div>`).join('')}
      </div>

      ${s === 1 ? `
        <h2 class="page-title" style="font-size:22px;">Hey ${esc(ui.account.profile.name)}, size your saving power.</h2>
        <p class="page-sub" style="margin-bottom:18px;">No bank login needed. Approximate numbers are plenty.</p>
        <div class="grid grid-2 gap-4">
          <div class="field" style="grid-column:span 2;"><label>Monthly Salary (₹)</label><input class="input" type="number" id="ob-salary" value="${o.salary}" /></div>
          <div class="field"><label>Current Savings (₹)</label><input class="input" type="number" id="ob-savings" value="${o.savings}" /></div>
          <div class="field"><label>Monthly Saving Capacity (₹)</label><input class="input" type="number" id="ob-capacity" value="${o.capacity}" /></div>
        </div>
        <button class="btn-primary w-full" style="margin-top:22px;padding:12px;" data-action="ob-next" data-step="2">Continue ${icon('arrowRight', 15)}</button>
      ` : `
        <h2 class="page-title" style="font-size:22px;">Where are you based?</h2>
        <p class="page-sub" style="margin-bottom:18px;">Next, you'll pick any product from the Arthly catalog as your first goal.</p>
        <div class="grid grid-4 gap-2">
          ${INDIAN_CITIES.map((c) => `<button class="btn-chip ${o.city === c ? 'active' : ''}" data-action="ob-city" data-city="${c}">${c}</button>`).join('')}
        </div>
        <div class="flex gap-3" style="margin-top:22px;">
          <button class="btn-soft" data-action="ob-next" data-step="1">Back</button>
          <button class="btn-primary flex-1" data-action="ob-finish">${icon('grid', 15)} Choose Your First Goal</button>
        </div>
      `}
    </div>
  </div>`;
}

// ==========================================
// SHELL
// ==========================================
function renderShell(innerHtml) {
  const p = ui.account.profile;
  const initials = p.name.split(' ').map((x) => x[0]).join('').slice(0, 2).toUpperCase();
  const masked = p.privacy.hideBalances;
  const sel = getSelectedGoal();

  return `
  <div class="app-shell route-${ui.route}">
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
            <button class="nav-item ${(ui.route === item.id || (ui.route === 'setup' && item.id === 'catalog')) ? 'active' : ''}" data-action="nav" data-route="${item.id}">
              ${icon(item.ico, 18)} <span>${item.label}</span>
            </button>`).join('')}
        </nav>
      </div>
      <div class="space-y-sm" style="border-top:1px solid var(--border);padding-top:14px;">
        ${sel ? `
        <div style="background:#fff;border:1px solid var(--border);border-radius:14px;padding:9px 11px;display:flex;align-items:center;gap:9px;">
          <div style="width:36px;height:36px;border-radius:10px;overflow:hidden;flex-shrink:0;background:var(--bg);">${imgTag(sel.image, sel.name, sel.category, 'width:100%;height:100%;object-fit:cover;')}</div>
          <div class="min-w-0 flex-1">
            <div style="font-size:10px;font-weight:800;color:var(--primary);text-transform:uppercase;">Selected Goal</div>
            <div class="truncate font-bold" style="font-size:12px;">${esc(sel.name || sel.title)}</div>
          </div>
        </div>` : ''}
        <div class="flex items-center gap-2" style="background:#fff;padding:8px 10px;border-radius:14px;box-shadow:0 2px 6px rgba(36,33,42,0.04);">
          <div style="width:34px;height:34px;border-radius:11px;background:#ebecf8;color:var(--primary);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:12px;">${esc(initials)}</div>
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
        <!-- Desktop header (unchanged >= 768px) -->
        <div class="desktop-topbar-inner">
          <div class="flex items-center gap-3">
            <button class="btn-icon mobile-menu-btn" data-action="toggle-drawer" aria-label="Open menu">${icon('menu', 18)}</button>
            <div class="tagline-bar"><span class="dot-pink"></span> Don't borrow for your next big purchase. Build towards it.</div>
          </div>
          <div class="flex items-center gap-2">
            <button class="btn-primary" style="padding:7px 14px;font-size:12px;" data-action="nav" data-route="catalog">${icon('plus', 14)} Choose Goal</button>
            <button class="btn-soft" style="padding:7px 13px;font-size:12px;" data-action="toggle-mask">
              ${icon(masked ? 'eye' : 'eyeOff', 14)} ${masked ? 'Show ₹' : 'Hide ₹'}
            </button>
          </div>
        </div>
        <!-- Mobile-only header (< 768px): Logo left, Bell + Profile right -->
        <div class="mobile-topbar-inner">
          <button type="button" class="flex items-center gap-2" data-action="nav" data-route="dashboard" aria-label="Arthly Home">
            <div class="brand-mark" style="width:36px;height:36px;border-radius:11px;">${icon('sparkles', 18)}</div>
            <span style="font-size:20px;font-weight:800;letter-spacing:-0.02em;color:var(--ink);">Arthly</span>
          </button>
          <div class="flex items-center gap-2">
            <button type="button" class="m-top-ico" data-action="mobile-bell" aria-label="Notifications">${icon('bell', 20)}</button>
            <button type="button" class="m-top-ico" data-action="nav" data-route="profile" aria-label="Profile">${icon('user', 20)}</button>
          </div>
        </div>
      </header>
      <main class="content fade-in">${innerHtml}</main>
    </div>

    <!-- Fixed Mobile Bottom Navigation (< 768px only) -->
    <nav class="mobile-bottom-nav" aria-label="Mobile Navigation">
      <button type="button" class="m-nav-item ${ui.route === 'dashboard' ? 'active' : ''}" data-action="nav" data-route="dashboard">
        ${icon('home', 20)}<span>Home</span>
      </button>
      <button type="button" class="m-nav-item ${ui.route === 'goals' ? 'active' : ''}" data-action="nav" data-route="goals">
        ${icon('target', 20)}<span>Goals</span>
      </button>
      <button type="button" class="m-nav-item ${(ui.route === 'catalog' || ui.route === 'setup') ? 'active' : ''}" data-action="nav" data-route="catalog">
        ${icon('search', 20)}<span>Search</span>
      </button>
      <button type="button" class="m-nav-item ${ui.route === 'deals' ? 'active' : ''}" data-action="nav" data-route="deals">
        ${icon('tag', 20)}<span>Deals</span>
      </button>
      <button type="button" class="m-nav-item ${ui.chat.open ? 'active' : ''}" data-action="chat-toggle">
        ${icon('sparkles', 20)}<span>AI Chat</span>
      </button>
    </nav>
  </div>`;
}

// ==========================================
// REUSABLE: DEAL HUNTER AI 3-DEAL STRIP
// ==========================================
function renderDealAiSection(goal, masked, opts = { compact: false, context: 'setup' }) {
  if (!goal) return '';
  const deals = getDealsForGoal(goal);
  const name = goal.name || goal.title;
  return `
  <div class="card">
    <div class="flex flex-wrap items-center justify-between gap-2" style="margin-bottom:14px;">
      <div>
        <span class="pill pill-orange">${icon('sparkles', 12)} Deal Hunter AI found</span>
        <h3 class="section-title" style="margin-top:6px;">3 live-style offers for ${esc(name)}</h3>
        <p class="page-sub" style="font-size:12px;">Simulated deals matched strictly to <strong>${esc(name)}</strong>. Applying one lowers your goal price and recalculates SIP instantly.</p>
      </div>
      ${goal.appliedDealId ? `<button class="btn-soft" style="padding:6px 12px;font-size:11.5px;" data-action="remove-deal" data-ctx="${opts.context}">Remove applied deal</button>` : ''}
    </div>
    <div class="deal-ai-grid">
      ${deals.map((d) => {
        const isApplied = goal.appliedDealId === d.id;
        return `<div class="deal-ai-card ${d.isBest ? 'best' : ''} ${isApplied ? 'applied' : ''}">
          <div>
            <div class="flex items-center justify-between gap-2">
              <span class="font-extrabold" style="font-size:13.5px;">${esc(d.source)}</span>
              ${d.isBest ? `<span class="pill pill-green" style="padding:2px 8px;font-size:10px;">Best Deal</span>` : `<span class="pill pill-neutral" style="padding:2px 8px;font-size:10px;">-${d.discountPct}%</span>`}
            </div>
            <div class="flex items-baseline gap-2" style="margin-top:10px;">
              <span class="font-extrabold" style="font-size:21px;">${formatINR(d.price, masked)}</span>
              <span class="mrp-strike">${formatINR(d.mrp, masked)}</span>
            </div>
            <div class="text-success font-bold" style="font-size:12px;margin-top:3px;">Save ${formatINR(d.discount, masked)} (${d.discountPct}% off)</div>
            <p class="muted" style="font-size:11.5px;margin:8px 0 0;line-height:1.45;">${esc(d.note)}</p>
          </div>
          <button type="button" class="${isApplied ? 'btn-primary' : (d.isBest ? 'btn-primary' : 'btn-pink-outline')} w-full"
            style="${isApplied ? 'background:var(--success);box-shadow:none;' : ''}padding:8px 12px;font-size:12px;"
            data-action="apply-deal" data-id="${d.id}" data-ctx="${opts.context}">
            ${isApplied ? `${icon('check', 13)} Applied to Goal` : 'Apply this deal'}
          </button>
        </div>`;
      }).join('')}
    </div>
  </div>`;
}

// ==========================================
// PAGE: CHOOSE YOUR GOAL (PRODUCT CATALOG + SEARCH)
// ==========================================
function renderCatalog() {
  const masked = ui.account.profile.privacy.hideBalances;
  const q = ui.catalogQuery.trim().toLowerCase();
  const cat = ui.catalogCategory;
  const sel = getSelectedGoal();

  const matches = PRODUCT_CATALOG.filter((p) => {
    if (cat !== 'All' && cat !== 'Custom Goal' && p.category !== cat) return false;
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.brand.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      (p.subtitle || '').toLowerCase().includes(q)
    );
  });

  const showCustomOnly = cat === 'Custom Goal';
  const showCustomCard = cat === 'All' || cat === 'Custom Goal' || matches.length === 0;

  return `
  <div class="space-y">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <div class="eyebrow">Product Catalog · ${PRODUCT_CATALOG.length} Curated Goals</div>
        <h1 class="page-title" style="margin-top:3px;">Choose Your Goal</h1>
        <p class="page-sub">Search any product or browse categories — clicking a card opens Goal Setup with live pricing and 3 matched deals.</p>
      </div>
      ${sel ? `<button class="btn-soft" data-action="nav" data-route="dashboard">${icon('arrowLeft', 14)} Back to ${esc(sel.name || sel.title)}</button>` : ''}
    </div>

    <!-- Search Bar -->
    <div class="search-bar-wrap">
      <span class="search-ico">${icon('search', 18)}</span>
      <input
        id="catalog-search"
        class="search-input"
        type="text"
        value="${esc(ui.catalogQuery)}"
        placeholder="Search bike, laptop, fridge, sofa, phone..."
        aria-label="Search products"
      />
      ${ui.catalogQuery ? `<button class="search-clear" data-action="catalog-clear" aria-label="Clear search">${icon('x', 14)}</button>` : ''}
    </div>

    <!-- Category Chips -->
    <div class="chip-scroll" role="tablist" aria-label="Product categories">
      ${CATALOG_CATEGORIES.map((c) => `
        <button class="btn-chip ${cat === c ? 'active' : ''}" data-action="catalog-cat" data-cat="${esc(c)}">${esc(c)}</button>
      `).join('')}
    </div>

    <div class="flex items-center justify-between muted" style="font-size:12px;font-weight:700;">
      <span>${showCustomOnly ? 'Create a personalized goal' : `Showing ${matches.length} product${matches.length === 1 ? '' : 's'}${q ? ` for "${esc(ui.catalogQuery)}"` : ''}`}</span>
      <span>Simulated Indian MRP &amp; best deal prices</span>
    </div>

    <!-- Product Grid -->
    <div class="grid grid-4" id="catalog-grid">
      ${showCustomCard ? `
        <div class="card custom-goal-card" data-action="open-custom-goal" style="cursor:pointer;">
          <div class="brand-mark" style="width:52px;height:52px;margin-bottom:14px;">${icon('plus', 24)}</div>
          <div class="font-extrabold" style="font-size:16px;">Custom Goal</div>
          <p class="muted" style="font-size:12px;margin:6px 0 14px;line-height:1.45;">Save for anything — type your own goal name, target price, and pick a category.</p>
          <span class="btn-primary" style="padding:8px 16px;font-size:12px;">Create Custom Goal</span>
        </div>` : ''}

      ${!showCustomOnly ? matches.map((p) => {
        const isCurrent = sel?.productId === p.id;
        return `<article class="card product-card ${isCurrent ? 'selected' : ''}" data-action="pick-product" data-id="${p.id}">
          <div class="product-img-wrap">
            ${imgTag(p.image, p.name, p.category)}
            <span class="pill badge-float" style="background:rgba(255,255,255,0.94);color:var(--ink);">${esc(p.category)}</span>
            <span class="pill" style="position:absolute;top:10px;right:10px;background:var(--success);color:#fff;">-${p.discountPct}%</span>
          </div>
          <div class="product-body">
            <div>
              <div class="muted" style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.04em;">${esc(p.brand)}</div>
              <h3 style="margin:3px 0 0;font-size:15px;font-weight:800;line-height:1.3;">${esc(p.name)}</h3>
            </div>
            <div>
              <div class="flex items-baseline gap-2">
                <span class="font-extrabold text-ink" style="font-size:17px;">${formatINR(p.dealPrice, masked)}</span>
                <span class="mrp-strike">${formatINR(p.mrp, masked)}</span>
              </div>
              <div class="flex items-center justify-between gap-2" style="margin-top:6px;">
                <span class="pill pill-green" style="padding:2px 8px;font-size:10px;">${esc(p.dealSource)}</span>
                <span class="text-primary font-bold" style="font-size:11.5px;">Select →</span>
              </div>
            </div>
          </div>
        </article>`;
      }).join('') : ''}

      ${!showCustomOnly && matches.length === 0 ? `
        <div class="no-results">
          <div class="font-extrabold" style="font-size:16px;">No matching products found for "${esc(ui.catalogQuery)}"</div>
          <p class="muted" style="font-size:13px;margin:6px 0 14px;">Try searching "MacBook", "iPhone", "Fridge", "Sofa", or create a Custom Goal above.</p>
          <button class="btn-soft" data-action="catalog-clear">Reset Search</button>
        </div>` : ''}
    </div>

    ${ui.customForm.open ? renderCustomGoalModal() : ''}
  </div>`;
}

function renderCustomGoalModal() {
  const cf = ui.customForm;
  const cats = CATALOG_CATEGORIES.filter((c) => c !== 'All');
  return `
  <div class="modal-backdrop" id="custom-backdrop">
    <div class="modal-card fade-in" style="max-width:500px;">
      <div class="flex items-center justify-between" style="margin-bottom:14px;">
        <div>
          <h2 style="margin:0;font-size:20px;font-weight:800;">Create Custom Goal</h2>
          <p class="page-sub" style="font-size:12px;">Enter any goal name, current price, and pick a category icon.</p>
        </div>
        <button class="btn-icon" data-action="close-custom-goal">${icon('x', 16)}</button>
      </div>
      <form id="custom-goal-form" class="space-y-sm">
        <div class="field"><label>Goal Name</label><input class="input" name="cname" value="${esc(cf.name)}" placeholder="e.g., DSLR Camera, Home Gym, Europe Trip" required /></div>
        <div class="field"><label>Current Price (₹)</label><input class="input" type="number" name="cprice" min="1000" value="${cf.price}" required /></div>
        <div class="field">
          <label>Category &amp; Icon</label>
          <div class="grid grid-3 gap-2" style="margin-top:4px;">
            ${cats.map((c) => `
              <button type="button" class="btn-chip flex items-center justify-center gap-1 ${cf.category === c ? 'active' : ''}"
                style="padding:8px 8px;font-size:11px;" data-action="custom-cat" data-cat="${esc(c)}">
                ${icon(CATEGORY_ICON[c] || 'star', 13)} <span>${esc(c.replace(' Appliances', ''))}</span>
              </button>`).join('')}
          </div>
        </div>
        ${cf.error ? `<div class="error-box">${esc(cf.error)}</div>` : ''}
        <div class="flex justify-end gap-2" style="padding-top:8px;">
          <button type="button" class="btn-soft" data-action="close-custom-goal">Cancel</button>
          <button type="submit" class="btn-primary">Continue to Goal Setup ${icon('arrowRight', 14)}</button>
        </div>
      </form>
    </div>
  </div>`;
}

// ==========================================
// PAGE: GOAL SETUP (Pre-filled from selected product)
// ==========================================
function renderGoalSetup() {
  const draft = ui.setupDraft;
  if (!draft) {
    return `<div class="card text-center" style="padding:40px;">
      <h2 style="margin:0 0 8px;">No product selected yet</h2>
      <p class="page-sub" style="margin-bottom:18px;">Pick a product from the catalog first to configure your goal.</p>
      <button class="btn-primary" data-action="nav" data-route="catalog">${icon('grid', 15)} Open Product Catalog</button>
    </div>`;
  }

  const p = ui.account.profile;
  const masked = p.privacy.hideBalances;
  const m = calculateGoalMetrics(draft, p.assumptions);
  const emi = calculateEmiBreakdown(draft, p.assumptions);
  const prob = calculateProbabilityScore(draft, m, p);
  const maxBar = Math.max(emi.totalRepayment, m.discountedTarget, 1);
  const emiBarPct = Math.round((emi.totalRepayment / maxBar) * 100);
  const arthlyBarPct = Math.round((m.discountedTarget / maxBar) * 100);
  const netSaved = Math.max(0, emi.totalRepayment - Math.max(0, m.discountedTarget - Math.max(0, m.estimatedReturns)));

  return `
  <div class="space-y">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <button class="text-primary font-bold flex items-center gap-1" style="font-size:12px;margin-bottom:6px;" data-action="nav" data-route="catalog">
          ${icon('arrowLeft', 14)} Change Product in Catalog
        </button>
        <h1 class="page-title">${ui.setupMode === 'edit' ? 'Edit Goal' : 'Goal Setup'}: ${esc(draft.name)}</h1>
        <p class="page-sub">${esc(draft.brand)} · ${esc(draft.category)} — customize price, duration, lump sum, and SIP.</p>
      </div>
      <div class="pill pill-pink" style="font-size:12.5px;padding:7px 14px;">Probability: ${prob.score}% (${prob.band})</div>
    </div>

    <div class="grid grid-12">
      <!-- Left: Selected Product & Inputs -->
      <div class="card col-7 space-y-sm">
        <div class="setup-hero-img">
          ${imgTag(draft.image, draft.name, draft.category)}
          <span class="pill badge-float" style="background:rgba(255,255,255,0.94);color:var(--primary);">${esc(draft.category)}</span>
          ${draft.appliedDealId ? `<span class="pill" style="position:absolute;bottom:10px;left:10px;background:var(--success);color:#fff;">Deal Applied: -${formatINR(draft.appliedDiscount, masked)}</span>` : ''}
        </div>

        <div class="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <div class="muted" style="font-size:11.5px;font-weight:700;text-transform:uppercase;">${esc(draft.brand)}</div>
            <h2 style="margin:2px 0 0;font-size:21px;font-weight:800;">${esc(draft.name)}</h2>
          </div>
          <div class="text-right">
            <div class="muted" style="font-size:11px;">Effective Price</div>
            <div class="font-extrabold text-primary" style="font-size:20px;">${formatINR(m.effectiveNowPrice, masked)}</div>
          </div>
        </div>

        <div class="grid grid-2 gap-3" style="margin-top:6px;">
          <div class="field" style="grid-column:span 2;">
            <label>Editable Product Price / MRP (₹)</label>
            <input class="input" type="number" min="1000" step="500" value="${draft.currentPrice}" data-action="setup-price" />
          </div>
          <div class="field" style="grid-column:span 2;">
            <label class="flex justify-between"><span>Target Timeline (Months)</span><span class="text-primary font-extrabold" id="setup-mo-lbl">${draft.targetMonths} months</span></label>
            <input class="slider" type="range" min="3" max="36" step="1" value="${draft.targetMonths}" data-action="setup-months" />
            <div class="flex justify-between muted" style="font-size:11px;margin-top:4px;"><span>3 mo</span><span>12 mo</span><span>24 mo</span><span>36 mo</span></div>
          </div>
          <div class="field">
            <label>Lump Sum Savings Now (₹)</label>
            <input class="input" type="number" min="0" step="500" value="${draft.existingSavings}" data-action="setup-lump" />
          </div>
          <div class="field">
            <label>Monthly SIP Contribution (₹)</label>
            <input class="input" type="number" min="0" step="250" value="${draft.monthlyContribution}" data-action="setup-sip" />
          </div>
        </div>

        ${ui.setupError ? `<div class="error-box">${esc(ui.setupError)}</div>` : ''}

        <div class="flex flex-wrap gap-3 setup-cta-bar" style="padding-top:6px;">
          <button class="btn-primary flex-1" style="padding:13px 20px;font-size:14px;" data-action="setup-create">
            ${icon('checkCircle', 17)} ${ui.setupMode === 'edit' ? 'Save Goal Changes' : 'Create Goal & Open Tracker'}
          </button>
          ${ui.setupMode === 'edit' ? `<button class="btn-danger-soft" style="padding:12px 18px;font-size:13px;" data-action="request-delete-goal" data-id="${draft.id}">${icon('trash', 15)} Delete Goal</button>` : ''}
          <button class="btn-soft setup-browse-btn" data-action="nav" data-route="catalog">Browse Other Products</button>
        </div>
      </div>

      <!-- Right: Live Calculations Summary -->
      <div class="col-5 space-y">
        <div class="card text-center">
          <div class="eyebrow" style="color:var(--muted);margin-bottom:8px;">Live Goal Probability</div>
          ${probabilityRingSVG(prob, 136)}
          <div class="grid grid-2 gap-3" style="margin-top:16px;text-align:left;">
            <div style="background:var(--surface-soft);padding:12px;border-radius:14px;">
              <div class="muted" style="font-size:11px;">Future Price (${(m.inflationRate * 100).toFixed(0)}% infl.)</div>
              <div class="font-extrabold" style="font-size:17px;">${formatINR(m.discountedTarget, masked)}</div>
            </div>
            <div style="background:#eef0fa;padding:12px;border-radius:14px;">
              <div class="muted" style="font-size:11px;">Required SIP / mo</div>
              <div class="font-extrabold text-primary" style="font-size:17px;">${formatINR(m.requiredMonthlySip, masked)}</div>
            </div>
            <div style="background:var(--surface-soft);padding:12px;border-radius:14px;">
              <div class="muted" style="font-size:11px;">Projected Corpus</div>
              <div class="font-extrabold" style="font-size:17px;">${formatINR(m.projectedCorpus, masked)}</div>
            </div>
            <div style="background:#faf6f0;padding:12px;border-radius:14px;">
              <div class="muted" style="font-size:11px;">Saved vs EMI</div>
              <div class="font-extrabold text-success" style="font-size:17px;">${formatINR(netSaved, masked)}</div>
            </div>
          </div>
        </div>

        <!-- EMI Total vs Arthly Total Comparison Bar -->
        <div class="card space-y-sm">
          <div class="section-title" style="font-size:14.5px;">EMI Total vs Arthly Target</div>
          <div>
            <div class="flex justify-between" style="font-size:12px;font-weight:700;margin-bottom:5px;">
              <span class="text-accent">Traditional EMI (${emi.tenureMonths} mo @ ${(emi.interestRate * 100).toFixed(0)}%)</span>
              <span>${formatINR(emi.totalRepayment, masked)}</span>
            </div>
            <div class="compare-bar-track"><div class="compare-bar-fill emi" style="width:${emiBarPct}%;"></div></div>
          </div>
          <div>
            <div class="flex justify-between" style="font-size:12px;font-weight:700;margin-bottom:5px;">
              <span class="text-success">Arthly Goal Target (${draft.targetMonths} mo, paid in full)</span>
              <span>${formatINR(m.discountedTarget, masked)}</span>
            </div>
            <div class="compare-bar-track"><div class="compare-bar-fill arthly" style="width:${arthlyBarPct}%;"></div></div>
          </div>
          <p class="muted" style="font-size:11.5px;margin:6px 0 0;line-height:1.45;">
            Avoiding loan interest saves <strong>${formatINR(emi.totalInterest, masked)}</strong> directly, plus estimated market compounding of <strong>${formatINR(Math.max(0, m.estimatedReturns), masked)}</strong> (non-guaranteed).
          </p>
        </div>
      </div>
    </div>

    <!-- 3 Matched Deals directly on Goal Setup -->
    ${renderDealAiSection(draft, masked, { context: 'setup' })}
  </div>`;
}

// ==========================================
// PAGE: DASHBOARD / TRACKER (reads strictly from selectedGoal)
// ==========================================
function renderDashboard() {
  const p = ui.account.profile;
  const masked = p.privacy.hideBalances;
  const goal = getSelectedGoal();

  const aaravStoryHtml = `
  <section class="story-card" aria-label="Example: Aarav's Story">
    <div class="flex items-center justify-between flex-wrap gap-2" style="margin-bottom:12px;">
      <div class="flex items-center gap-2">
        <span class="pill pill-neutral">${icon('info', 12)} Illustrative Story · Separate from your goal</span>
        <span class="font-extrabold" style="font-size:14.5px;">${esc(AARAV_STORY.title)}</span>
      </div>
      <span class="muted" style="font-size:11.5px;font-weight:700;">${esc(AARAV_STORY.person)}</span>
    </div>
    <div class="flex gap-4 story-flex items-center">
      <div class="story-img">${imgTag(AARAV_STORY.image, AARAV_STORY.goalLabel, 'Vehicles')}</div>
      <div class="flex-1">
        <div class="font-bold" style="font-size:13.5px;margin-bottom:4px;">How Aarav planned a ${esc(AARAV_STORY.goalLabel)} without a loan</div>
        <p class="muted" style="font-size:12.5px;line-height:1.5;margin:0;">${esc(AARAV_STORY.takeaway)}</p>
        <div class="flex flex-wrap items-center justify-between gap-3" style="margin-top:10px;font-size:12px;font-weight:700;">
          <div class="flex flex-wrap gap-4">
            <span>EMI Total: <span class="text-accent">${formatINR(AARAV_STORY.emiTotal, masked)}</span></span>
            <span>Arthly Corpus: <span class="text-success">${formatINR(AARAV_STORY.arthlyCorpus, masked)}</span></span>
          </div>
          ${p.email !== 'aarav@arthly.demo' ? `<button class="btn-soft" style="padding:6px 13px;font-size:11.5px;color:var(--primary);" data-action="aarav-login">Open Aarav's Demo ${icon('arrowRight', 13)}</button>` : `<span class="pill pill-green" style="font-size:10.5px;">Viewing Aarav's Demo</span>`}
        </div>
      </div>
    </div>
  </section>`;

  if (!goal) {
    return `
    <div class="space-y">
      <div class="card text-center" style="max-width:560px;margin:20px auto;padding:44px;">
        <div class="brand-mark" style="margin:0 auto;width:54px;height:54px;">${icon('sparkles', 26)}</div>
        <h1 class="page-title" style="margin-top:16px;">Hey ${esc(p.name)}, what's your next goal?</h1>
        <p class="page-sub" style="margin:10px 0 22px;">Browse laptops, phones, appliances, furniture, vehicles, or travel in the Arthly catalog to start tracking.</p>
        <button class="btn-primary" data-action="nav" data-route="catalog">${icon('grid', 16)} Choose Your Goal</button>
      </div>
      ${aaravStoryHtml}
    </div>`;
  }

  const m = calculateGoalMetrics(goal, p.assumptions);
  const emi = calculateEmiBreakdown(goal, p.assumptions);
  const prob = calculateProbabilityScore(goal, m, p);
  const deals = getDealsForGoal(goal);
  const bestDeal = deals[0];
  const gName = goal.name || goal.title;

  const labels = m.projection.map((pt) => (pt.month === 0 ? 'Now' : `M${pt.month}`));
  const growthChart = areaLineChartSVG({
    labels,
    targetLine: Math.round(m.discountedTarget),
    masked,
    series: [
      { name: 'Your Deposits', values: m.projection.map((x) => x.invested), color: '#C19A6B', fill: true, fillOpacity: 0.2, width: 2.2 },
      { name: 'Projected Corpus', values: m.projection.map((x) => x.totalCorpus), color: '#000080', fill: true, fillOpacity: 0.26, width: 3 },
    ],
  });

  // ===== Mobile-only Priority Stacked Dashboard (< 768px) =====
  const tab = ui.mobileDashTab || 'plan';
  const initSafe = Math.round((goal.existingSavings * (goal.initialSafePct ?? 70)) / 100);
  const initGrowth = Math.max(0, goal.existingSavings - initSafe);
  const moSafe = Math.round((goal.monthlyContribution * (goal.monthlySafePct ?? 40)) / 100);
  const moGrowth = Math.max(0, goal.monthlyContribution - moSafe);
  const emiMax = Math.max(emi.totalRepayment, m.discountedTarget, 1);
  const mEmiPct = Math.round((emi.totalRepayment / emiMax) * 100);
  const mArthlyPct = Math.round((m.discountedTarget / emiMax) * 100);
  const netSavedVsEmi = Math.max(0, emi.totalRepayment - Math.max(0, m.discountedTarget - Math.max(0, m.estimatedReturns)));

  const mobileTabContent = tab === 'plan' ? `
    <div class="card m-card">
      <div class="flex items-center justify-between gap-2" style="margin-bottom:12px;">
        <h3 style="margin:0;font-size:17px;font-weight:800;">Allocation Split</h3>
        <span class="pill pill-neutral">${goal.initialSafePct ?? 70}% Safe · ${100 - (goal.initialSafePct ?? 70)}% Growth</span>
      </div>
      <div class="m-stats-2x2" style="gap:10px;">
        <div class="m-mini-box"><div class="m-mini-lbl">Safe Lump Sum</div><div class="m-mini-val">${formatINR(initSafe, masked)}</div></div>
        <div class="m-mini-box"><div class="m-mini-lbl">Growth Lump Sum</div><div class="m-mini-val">${formatINR(initGrowth, masked)}</div></div>
        <div class="m-mini-box"><div class="m-mini-lbl">Safe SIP / mo</div><div class="m-mini-val">${formatINR(moSafe, masked)}</div></div>
        <div class="m-mini-box"><div class="m-mini-lbl">Growth SIP / mo</div><div class="m-mini-val">${formatINR(moGrowth, masked)}</div></div>
      </div>
      <p class="muted" style="font-size:14px;margin:12px 0 0;line-height:1.45;">
        Glidepath automatically shifts savings toward safer liquid/debt funds in the last 6 months before purchase.
      </p>
      <details class="m-details">
        <summary>View Details</summary>
        <div style="margin-top:12px;">
          <div class="chart-wrap">${growthChart}</div>
          <div class="kv-list" style="font-size:14px;">
            <div class="kv-row"><span class="muted">Personal Deposits</span><strong>${formatINR(m.totalInvested, masked)}</strong></div>
            <div class="kv-row"><span class="muted">Est. Returns (non-guaranteed)</span><strong class="text-success">+${formatINR(m.estimatedReturns, masked)}</strong></div>
            <div class="kv-row"><span class="muted">Projected Corpus</span><strong class="text-primary">${formatINR(m.projectedCorpus, masked)}</strong></div>
          </div>
          <button class="btn-soft w-full" style="margin-top:12px;" data-action="nav" data-route="allocation">Edit Allocation Split</button>
        </div>
      </details>
    </div>` : tab === 'deals' ? `
    <div class="m-deals-stack">
      ${deals.map((d) => {
        const applied = goal.appliedDealId === d.id;
        return `<div class="card m-card ${d.isBest ? 'm-best-deal' : ''}">
          <div class="flex items-center justify-between gap-2">
            <span style="font-size:15px;font-weight:800;">${esc(d.source)}</span>
            ${d.isBest ? `<span class="pill pill-green">Best Deal</span>` : `<span class="pill pill-neutral">-${d.discountPct}%</span>`}
          </div>
          <div class="flex items-baseline gap-2" style="margin-top:8px;">
            <span style="font-size:22px;font-weight:800;">${formatINR(d.price, masked)}</span>
            <span class="mrp-strike">${formatINR(d.mrp, masked)}</span>
          </div>
          <div class="text-success font-bold" style="font-size:14px;margin:4px 0 12px;">Save ${formatINR(d.discount, masked)}</div>
          <button type="button" class="${applied ? 'btn-soft' : 'btn-primary'} w-full" data-action="apply-deal" data-id="${d.id}" data-ctx="live">
            ${applied ? `${icon('check', 16)} Applied to Goal` : 'Apply Deal'}
          </button>
        </div>`;
      }).join('')}
    </div>` : tab === 'protect' ? `
    <div class="card m-card space-y-sm">
      <div class="flex items-center justify-between">
        <h3 style="margin:0;font-size:17px;font-weight:800;">Protector AI Status</h3>
        <span class="pill ${goal.holidayMode ? 'pill-orange' : 'pill-green'}">${goal.holidayMode ? 'Holiday ON' : prob.band}</span>
      </div>
      <div class="m-stats-2x2" style="gap:10px;">
        <div class="m-mini-box"><div class="m-mini-lbl">Equity Exposure</div><div class="m-mini-val">${100 - (goal.monthlySafePct ?? 40)}%</div></div>
        <div class="m-mini-box"><div class="m-mini-lbl">Glidepath</div><div class="m-mini-val">${m.monthsRemaining <= 6 ? 'Active' : 'In 6 mo'}</div></div>
      </div>
      <div class="flex flex-col gap-2">
        <button type="button" class="btn-soft w-full" data-action="chat-holiday-toggle">${goal.holidayMode ? 'Disable Holiday Mode' : 'Enable Holiday Mode'}</button>
        <button type="button" class="btn-soft w-full" data-action="chat-autoprotect-toggle">Auto-Protect: ${goal.autoProtect !== false ? 'ON' : 'OFF'}</button>
        <button type="button" class="btn-primary w-full" data-action="apply-glidepath">Shift to Safe Mode</button>
      </div>
      <details class="m-details">
        <summary>Test Market Scenarios</summary>
        <div class="flex flex-col gap-2" style="margin-top:10px;">
          <button type="button" class="btn-soft w-full" data-action="nav" data-route="simulator">Market falls 15%</button>
          <button type="button" class="btn-soft w-full" data-action="nav" data-route="simulator">Market rises 25%</button>
          <button type="button" class="btn-soft w-full" data-action="nav" data-route="simulator">Inflation jumps to 10%</button>
        </div>
      </details>
    </div>` : `
    <div class="card m-card space-y-sm">
      <div class="flex items-center justify-between">
        <h3 style="margin:0;font-size:17px;font-weight:800;">EMI vs Arthly</h3>
        <span class="pill pill-green">Save ${formatINR(netSavedVsEmi, masked)}</span>
      </div>
      <div>
        <div class="flex justify-between" style="font-size:14px;font-weight:700;margin-bottom:6px;">
          <span>Traditional EMI</span><span>${formatINR(emi.totalRepayment, masked)}</span>
        </div>
        <div class="compare-bar-track" style="height:18px;"><div class="compare-bar-fill emi" style="width:${mEmiPct}%;"></div></div>
      </div>
      <div>
        <div class="flex justify-between" style="font-size:14px;font-weight:700;margin-bottom:6px;">
          <span>Arthly Goal</span><span>${formatINR(m.discountedTarget, masked)}</span>
        </div>
        <div class="compare-bar-track" style="height:18px;"><div class="compare-bar-fill arthly" style="width:${mArthlyPct}%;"></div></div>
      </div>
      <details class="m-details">
        <summary>View Details</summary>
        <div class="kv-list" style="font-size:14px;margin-top:10px;">
          <div class="kv-row"><span class="muted">Monthly EMI</span><strong>${formatINR(emi.monthlyEmi, masked)}/mo</strong></div>
          <div class="kv-row"><span class="muted">Loan Interest Paid</span><strong class="text-accent">+${formatINR(emi.totalInterest, masked)}</strong></div>
          <div class="kv-row"><span class="muted">Arthly Deposits</span><strong>${formatINR(m.totalInvested, masked)}</strong></div>
          <div class="kv-row"><span class="muted">Est. Returns (non-guaranteed)</span><strong class="text-success">+${formatINR(m.estimatedReturns, masked)}</strong></div>
        </div>
      </details>
    </div>`;

  const mobileDashHtml = `
  <div class="mobile-only mobile-dash">
    <!-- SECTION 1: HERO GOAL CARD -->
    <section class="card m-hero-card">
      <div class="m-hero-img">${imgTag(goal.image, gName, goal.category)}</div>
      <div class="flex items-center justify-between gap-3" style="margin-top:12px;">
        <div class="min-w-0 flex-1">
          <div style="font-size:12px;font-weight:700;color:var(--muted);text-transform:uppercase;">${esc(goal.category)}</div>
          <h1 style="margin:2px 0 4px;font-size:20px;font-weight:800;line-height:1.25;">${esc(gName)}</h1>
          <div style="font-size:14px;font-weight:700;color:var(--ink);">${formatINR(goal.existingSavings, masked)} saved of ${formatINR(m.discountedTarget, masked)}</div>
          <div class="muted" style="font-size:13px;font-weight:600;margin-top:2px;">${m.monthsRemaining} months left · ${m.completionPct.toFixed(0)}% funded</div>
        </div>
        <div style="flex-shrink:0;">${probabilityRingSVG(prob, 78)}</div>
      </div>
      <div class="progress-track" style="margin:12px 0;"><div class="progress-fill" style="width:${m.completionPct}%;"></div></div>
      <button type="button" class="btn-primary w-full" data-action="edit-goal" data-id="${goal.id}">Add Money / Edit SIP</button>
    </section>

    <!-- SECTION 2: QUICK STATS (2x2 GRID ONLY) -->
    <section class="m-stats-2x2" aria-label="Quick Stats">
      <div class="card m-stat-card"><div class="m-stat-val">${formatINR(goal.monthlyContribution, masked)}</div><div class="m-stat-lbl">Monthly SIP</div></div>
      <div class="card m-stat-card"><div class="m-stat-val">${m.nextSipDate}</div><div class="m-stat-lbl">Next SIP Date</div></div>
      <div class="card m-stat-card"><div class="m-stat-val">${formatINR(m.discountedTarget, masked)}</div><div class="m-stat-lbl">Future Price</div></div>
      <div class="card m-stat-card"><div class="m-stat-val text-success">${formatINR(emi.totalInterest, masked)}</div><div class="m-stat-lbl">Interest Saved vs EMI</div></div>
    </section>

    <!-- SECTION 3: STICKY TABS -->
    <div class="m-sticky-tabs" role="tablist" aria-label="Goal sections">
      ${[['plan', 'Plan'], ['deals', 'Deals'], ['protect', 'Protect'], ['compare', 'Compare']].map(([id, lbl]) => `
        <button type="button" class="m-dash-tab ${tab === id ? 'active' : ''}" data-action="mobile-dash-tab" data-tab="${id}">${lbl}</button>
      `).join('')}
    </div>
    <section class="m-tab-panel">${mobileTabContent}</section>

    <!-- SECTION 4: SINGLE AI INSIGHT CARD -->
    <section class="card m-card m-insight-card">
      <div class="flex items-start gap-3">
        <div class="alert-icon" style="background:#feeef2;color:#d63657;">${icon('sparkles', 20)}</div>
        <div class="flex-1 min-w-0">
          <div style="font-size:15px;font-weight:800;">Deal Hunter: Price dropped ${formatINR(bestDeal?.discount || 0, masked)}</div>
          <div class="muted" style="font-size:14px;margin-top:3px;">${bestDeal ? `${esc(bestDeal.source)} has ${esc(gName)} at ${formatINR(bestDeal.price, masked)}.` : `Tap below to inspect deals and tips for ${esc(gName)}.`}</div>
        </div>
      </div>
      <button type="button" class="btn-primary w-full" style="margin-top:12px;" data-action="mobile-open-ai" data-agent="deals">Ask Arthly AI</button>
    </section>

    <!-- Collapsible secondary details (nothing removed) -->
    <details class="card m-card m-details-outer">
      <summary>View Details (Mini Goals &amp; Example Story)</summary>
      <div class="space-y-sm" style="margin-top:14px;">
        ${ui.account.miniGoals.map((mg) => {
          const pct = Math.min(100, Math.round((mg.savedAmount / mg.targetAmount) * 100));
          return `<div style="background:var(--surface-soft);border-radius:12px;padding:12px;">
            <div class="flex justify-between" style="font-size:14px;font-weight:700;"><span>${esc(mg.title)}</span><span>${pct}%</span></div>
            <div class="progress-track sm" style="margin-top:8px;"><div class="progress-fill ${mg.completed ? 'green' : ''}" style="width:${pct}%;"></div></div>
          </div>`;
        }).join('')}
        <div style="padding-top:8px;">${aaravStoryHtml}</div>
      </div>
    </details>
  </div>`;

  return `
  ${mobileDashHtml}
  <div class="space-y desktop-only">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <div class="eyebrow">Goal Tracker · ${esc(goal.category)}</div>
        <h1 class="page-title" style="margin-top:4px;">Hey ${esc(p.name)}, tracking your ${esc(gName)}</h1>
      </div>
      <div class="flex flex-wrap gap-2">
        <button class="btn-primary" data-action="nav" data-route="catalog">${icon('plus', 15)} Choose New Goal</button>
        <button class="btn-soft" data-action="nav" data-route="simulator">${icon('sliders', 15)} What-If Simulator</button>
        <button class="btn-soft" data-action="nav" data-route="deals">${icon('tag', 15)} View Deals</button>
      </div>
    </div>

    ${bestDeal ? `
    <div class="alert-banner">
      <div class="flex items-center gap-3">
        <div class="alert-icon">${icon('tag', 18)}</div>
        <div style="font-size:13.5px;font-weight:700;">
          Deal Hunter AI found <span class="text-success font-extrabold">${formatINR(bestDeal.price, masked)}</span> for <span class="text-primary">${esc(gName)}</span> on ${esc(bestDeal.source)} (save ${formatINR(bestDeal.discount, masked)}).
        </div>
      </div>
      <button class="btn-pink-outline" style="padding:7px 14px;font-size:12px;" data-action="nav" data-route="deals">Compare 3 Deals ${icon('arrowRight', 13)}</button>
    </div>` : ''}

    <!-- Tracker Hero -->
    <div class="grid grid-12">
      <div class="card col-8">
        <div class="flex gap-5 goal-hero-flex">
          <div class="goal-hero-img">
            ${imgTag(goal.image, gName, goal.category)}
            <span class="pill badge-float" style="background:rgba(255,255,255,0.94);color:var(--primary);">${esc(goal.category)}</span>
          </div>
          <div class="flex-1 flex flex-col justify-between min-w-0">
            <div>
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div class="muted" style="font-size:11px;font-weight:700;text-transform:uppercase;">${esc(goal.brand || goal.category)}</div>
                  <h2 style="margin:2px 0 0;font-size:21px;font-weight:800;">${esc(gName)}</h2>
                </div>
                ${ui.account.goals.length > 1 ? `
                  <select class="select" style="width:auto;padding:6px 12px;font-size:12px;border-radius:9999px;" data-action="switch-goal" aria-label="Switch selected goal">
                    ${ui.account.goals.map((g) => `<option value="${g.id}" ${g.id === goal.id ? 'selected' : ''}>${esc(g.name || g.title)}</option>`).join('')}
                  </select>` : ''}
              </div>
              <div class="grid grid-3 gap-3" style="margin-top:14px;">
                <div><div class="muted" style="font-size:11px;font-weight:600;">Amount Saved</div><div class="font-extrabold" style="font-size:18px;">${formatINR(goal.existingSavings, masked)}</div></div>
                <div><div class="muted" style="font-size:11px;font-weight:600;">Target Amount</div><div class="font-extrabold text-primary" style="font-size:18px;">${formatINR(m.discountedTarget, masked)}</div></div>
                <div><div class="muted" style="font-size:11px;font-weight:600;">Next SIP Date</div><div class="font-extrabold text-success" style="font-size:16px;">${m.nextSipDate}</div></div>
              </div>
            </div>
            <div style="margin-top:18px;">
              <div class="flex justify-between" style="font-size:12px;font-weight:700;margin-bottom:6px;">
                <span class="muted">Progress · ${formatINR(goal.monthlyContribution, masked)}/mo SIP · ${m.monthsRemaining} mo left</span>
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
        <div class="flex flex-wrap justify-center gap-2" style="margin-top:12px;">
          <button class="text-primary font-bold" style="font-size:12px;" data-action="edit-goal" data-id="${goal.id}">Adjust Goal →</button>
          <span class="muted" style="font-size:12px;">·</span>
          <button class="font-bold" style="font-size:12px;color:#d63657;" data-action="request-delete-goal" data-id="${goal.id}">Delete Goal</button>
        </div>
      </div>
    </div>

    <div class="grid grid-4">
      <div class="card card-tight"><div class="flex items-center gap-2 muted" style="font-size:12px;font-weight:700;"><span class="text-primary">${icon('wallet', 15)}</span> Personal Deposits</div><div class="font-extrabold" style="font-size:21px;margin-top:8px;">${formatINR(m.totalInvested, masked)}</div><div class="muted" style="font-size:11px;margin-top:2px;">Guaranteed contributions</div></div>
      <div class="card card-tight"><div class="flex items-center gap-2 muted" style="font-size:12px;font-weight:700;"><span class="text-success">${icon('trending', 15)}</span> Est. Market Returns</div><div class="font-extrabold text-success" style="font-size:21px;margin-top:8px;">+${formatINR(m.estimatedReturns, masked)}</div><div class="muted" style="font-size:11px;margin-top:2px;">~${(m.blendedReturn * 100).toFixed(1)}% p.a. non-guaranteed</div></div>
      <div class="card card-tight"><div class="flex items-center gap-2 muted" style="font-size:12px;font-weight:700;"><span class="text-accent">${icon('sparkles', 15)}</span> EMI Interest Avoided</div><div class="font-extrabold" style="font-size:21px;margin-top:8px;">${formatINR(emi.totalInterest, masked)}</div><div class="muted" style="font-size:11px;margin-top:2px;">EMI total ${formatINR(emi.totalRepayment, masked)}</div></div>
      <div class="card card-tight"><div class="flex items-center gap-2 muted" style="font-size:12px;font-weight:700;"><span class="text-primary">${icon('calendar', 15)}</span> Months Left</div><div class="font-extrabold" style="font-size:21px;margin-top:8px;">${m.monthsRemaining} mo</div><div class="muted" style="font-size:11px;margin-top:2px;">Est. done ${m.estimatedAchievementDate}</div></div>
    </div>

    <!-- Deal Hunter AI found 3 deals for THIS product -->
    ${renderDealAiSection(goal, masked, { context: 'live' })}

    <div class="grid grid-12">
      <div class="card col-7">
        <div class="flex flex-wrap items-center justify-between gap-2" style="margin-bottom:12px;">
          <div>
            <h3 class="section-title">${esc(gName)} Growth Trajectory</h3>
            <p class="page-sub" style="font-size:12px;">Safe + Growth compounding vs inflation-adjusted target (${(m.inflationRate * 100).toFixed(0)}% inflation).</p>
          </div>
          <button class="pill pill-pink" data-action="nav" data-route="allocation">Adjust Allocation</button>
        </div>
        <div class="chart-wrap">${growthChart}</div>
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
            return `<div style="border-radius:16px;padding:13px;border:1px solid ${mg.completed ? '#e0ccb1' : 'var(--border)'};background:${mg.completed ? '#faf6f0' : 'var(--surface-soft)'};">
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
            </div>`;
          }).join('')}
        </div>
      </div>
    </div>

    <!-- Completely separate illustrative story -->
    ${aaravStoryHtml}
  </div>`;
}

// ==========================================
// PAGE: MY GOALS + EMI vs ARTHLY (selectedGoal ONLY)
// ==========================================
function renderGoals() {
  const p = ui.account.profile;
  const masked = p.privacy.hideBalances;
  const active = getSelectedGoal();

  let compHtml = '';
  if (active) {
    const gName = active.name || active.title;
    const m = calculateGoalMetrics(active, p.assumptions);
    const emi = calculateEmiBreakdown(active, p.assumptions);
    const netOutlay = Math.max(0, m.discountedTarget - Math.max(0, m.estimatedReturns));
    const savedVsEmi = Math.max(0, emi.totalRepayment - netOutlay);

    const barSvg = barChartSVG({
      masked,
      items: [
        { label: 'Traditional EMI', value: Math.round(emi.totalRepayment), color: '#F35575' },
        { label: 'Arthly Net Outlay', value: Math.round(netOutlay), color: '#C19A6B' },
        { label: 'Arthly Corpus', value: Math.round(m.projectedCorpus), color: '#000080' },
      ],
    });

    compHtml = `
    <div class="card">
      <div class="flex flex-wrap items-start justify-between gap-3" style="margin-bottom:18px;">
        <div>
          <span class="pill pill-pink">${icon('sparkles', 13)} EMI vs Arthly</span>
          <h2 style="margin:8px 0 2px;font-size:21px;font-weight:800;">Why build instead of borrow for ${esc(gName)}?</h2>
          <p class="page-sub">All numbers below reflect <strong>${esc(gName)}</strong> (${formatINR(active.currentPrice, masked)}).</p>
        </div>
        <div style="background:#f8f1e7;padding:10px 16px;border-radius:16px;text-align:right;">
          <div style="font-size:10.5px;font-weight:800;color:var(--success);text-transform:uppercase;">Estimated Advantage</div>
          <div style="font-size:20px;font-weight:800;color:var(--success);">${formatINR(savedVsEmi, masked)} saved</div>
        </div>
      </div>

      <div class="grid grid-2">
        <div class="compare-box compare-emi">
          <div class="flex items-center justify-between"><span class="eyebrow" style="color:var(--accent-ink);">Left — Traditional EMI</span><span class="text-accent">${icon('alert', 19)}</span></div>
          <div class="font-extrabold" style="font-size:30px;margin-top:10px;">${formatINR(emi.totalRepayment, masked)}</div>
          <div class="muted" style="font-size:12px;">Total repayment over ${emi.tenureMonths} months</div>
          <div class="kv-list">
            <div class="kv-row"><span class="muted">Product price</span><strong>${formatINR(emi.productPrice, masked)}</strong></div>
            <div class="kv-row"><span class="muted">Down payment</span><strong>${formatINR(emi.downPayment, masked)}</strong></div>
            <div class="kv-row"><span class="muted">Monthly EMI</span><strong class="text-accent">${formatINR(emi.monthlyEmi, masked)}/mo</strong></div>
            <div class="kv-row"><span class="muted">Loan interest rate</span><strong>${(emi.interestRate * 100).toFixed(1)}% p.a.</strong></div>
            <div class="kv-row total"><span class="text-accent">Additional interest paid</span><span class="text-accent">+${formatINR(emi.totalInterest, masked)}</span></div>
          </div>
          <div class="grid grid-2 gap-3" style="margin-top:14px;padding-top:12px;border-top:1px solid #e5d2b8;">
            <div class="field"><label>Loan Rate ${(emi.interestRate * 100).toFixed(1)}%</label><input class="slider" type="range" min="8" max="22" step="0.5" value="${emi.interestRate * 100}" data-action="emi-rate" /></div>
            <div class="field"><label>Tenure ${emi.tenureMonths} mo</label><input class="slider" type="range" min="6" max="48" step="6" value="${emi.tenureMonths}" data-action="emi-months" /></div>
          </div>
        </div>

        <div class="compare-box compare-arthly">
          <div class="flex items-center justify-between"><span class="eyebrow" style="color:var(--success);">Right — Arthly Save First</span><span class="text-success">${icon('checkCircle', 19)}</span></div>
          <div class="font-extrabold" style="font-size:30px;margin-top:10px;">${formatINR(m.projectedCorpus, masked)}</div>
          <div class="muted" style="font-size:12px;">Projected corpus in ${m.monthsRemaining} months (paid in full)</div>
          <div class="kv-list">
            <div class="kv-row"><span class="muted">Lump sum (principal)</span><strong>${formatINR(active.existingSavings, masked)}</strong></div>
            <div class="kv-row"><span class="muted">Monthly SIP</span><strong class="text-success">${formatINR(active.monthlyContribution, masked)}/mo</strong></div>
            <div class="kv-row"><span class="muted">Est. investment returns</span><strong class="text-primary">+${formatINR(m.estimatedReturns, masked)}</strong></div>
            <div class="kv-row"><span class="muted">Applied deal discount</span><strong class="text-success">-${formatINR(active.appliedDiscount || 0, masked)}</strong></div>
            <div class="kv-row total"><span>Future purchase cost (${(m.inflationRate * 100).toFixed(0)}% infl.)</span><span>${formatINR(m.discountedTarget, masked)}</span></div>
          </div>
          <div class="flex items-start gap-2" style="background:rgba(255,255,255,0.85);padding:10px 12px;border-radius:12px;margin-top:14px;font-size:11.5px;color:var(--muted);">
            <span class="text-primary">${icon('info', 14)}</span>
            <span>Guaranteed deposits (${formatINR(m.totalInvested, masked)}) are separate from estimated returns (${formatINR(m.estimatedReturns, masked)}), which are <strong>not guaranteed</strong>.</span>
          </div>
        </div>
      </div>

      <div style="background:var(--surface-soft);border-radius:18px;padding:16px;margin-top:18px;">${barSvg}</div>
    </div>`;
  }

  return `
  <div class="space-y">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="page-title">My Financial Goals</h1>
        <p class="page-sub">Click any goal card to switch the entire app to that product.</p>
      </div>
      <button class="btn-primary" data-action="nav" data-route="catalog">${icon('plus', 15)} Choose Another Product</button>
    </div>

    ${ui.account.goals.length === 0 ? `
      <div class="card text-center" style="padding:40px;">
        <p class="muted">You haven't added a goal yet.</p>
        <button class="btn-primary" data-action="nav" data-route="catalog">${icon('grid', 15)} Browse Product Catalog</button>
      </div>` : `
      <div class="grid grid-3">
        ${ui.account.goals.map((g) => {
          const m = calculateGoalMetrics(g, p.assumptions);
          const isSel = g.id === active?.id;
          const gn = g.name || g.title;
          return `<div class="card card-no-pad" style="cursor:pointer;border:2px solid ${isSel ? 'var(--primary)' : 'transparent'};" data-action="select-goal" data-id="${g.id}">
            <div class="goal-card-img">
              ${imgTag(g.image, gn, g.category)}
              ${isSel ? `<span class="pill badge-float" style="background:var(--primary);color:#fff;">Selected</span>` : ''}
              <div class="actions-float">
                <button class="btn-icon" title="Edit goal" data-action="edit-goal" data-id="${g.id}">${icon('edit', 14)}</button>
                <button class="btn-icon" title="Delete goal" data-action="delete-goal" data-id="${g.id}">${icon('trash', 14)}</button>
              </div>
            </div>
            <div style="padding:16px;">
              <div class="flex justify-between gap-2">
                <div><div class="eyebrow" style="color:var(--muted);">${esc(g.brand || g.category)}</div><div class="font-extrabold" style="font-size:15.5px;margin-top:2px;">${esc(gn)}</div></div>
                <div class="text-right"><div class="font-extrabold" style="font-size:14px;">${formatINR(m.discountedTarget, masked)}</div><div class="muted" style="font-size:10.5px;">Now ${formatINR(m.effectiveNowPrice, masked)}</div></div>
              </div>
              <div class="progress-track sm" style="margin:12px 0;"><div class="progress-fill" style="width:${m.completionPct}%;"></div></div>
              <div class="grid grid-3 gap-2" style="font-size:11px;">
                <div><span class="muted">Saved</span><div class="font-bold">${formatINR(g.existingSavings, masked)}</div></div>
                <div><span class="muted">SIP/mo</span><div class="font-bold text-primary">${formatINR(g.monthlyContribution, masked)}</div></div>
                <div class="text-right"><span class="muted">Left</span><div class="font-bold">${m.monthsRemaining} mo</div></div>
              </div>
              <div class="flex gap-2" style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border);">
                <button class="btn-soft flex-1" style="padding:7px 10px;font-size:11.5px;" data-action="edit-goal" data-id="${g.id}">${icon('edit', 13)} Edit</button>
                <button class="btn-danger-soft flex-1" style="padding:7px 10px;font-size:11.5px;" data-action="request-delete-goal" data-id="${g.id}">${icon('trash', 13)} Delete</button>
              </div>
            </div>
          </div>`;
        }).join('')}
      </div>`}
    ${compHtml}
  </div>`;
}

// ==========================================
// PAGE: ALLOCATION PLANNER
// ==========================================
function renderAllocation() {
  const p = ui.account.profile;
  const masked = p.privacy.hideBalances;
  const g = getSelectedGoal();
  if (!g) return `<div class="card text-center" style="padding:40px;"><p class="muted">Choose a product from the catalog first.</p><button class="btn-primary" data-action="nav" data-route="catalog">Choose Your Goal</button></div>`;
  const gn = g.name || g.title;
  const m = calculateGoalMetrics(g, p.assumptions);
  const initSafe = Math.round((g.existingSavings * g.initialSafePct) / 100);
  const initGrowth = g.existingSavings - initSafe;
  const moSafe = Math.round((g.monthlyContribution * g.monthlySafePct) / 100);
  const moGrowth = g.monthlyContribution - moSafe;

  return `
  <div class="space-y">
    <div>
      <h1 class="page-title">AI Allocation Planner</h1>
      <p class="page-sub">Editable Safe vs Growth split for <strong>${esc(gn)}</strong> (${formatINR(m.discountedTarget, masked)} target). Simulated only.</p>
    </div>

    <div class="grid grid-2">
      <div class="card" style="border-left:4px solid var(--success);">
        <div class="flex items-center gap-2 font-extrabold text-success" style="font-size:13.5px;">${icon('shield', 16)} SAFE BUCKET (${(p.assumptions.safeReturn * 100).toFixed(1)}% p.a.)</div>
        <p class="muted" style="font-size:12.5px;margin:6px 0 0;">Liquid funds and short-duration debt options to cushion your target purchase date.</p>
      </div>
      <div class="card" style="border-left:4px solid var(--primary);">
        <div class="flex items-center gap-2 font-extrabold text-primary" style="font-size:13.5px;">${icon('trending', 16)} GROWTH BUCKET (${(p.assumptions.growthReturn * 100).toFixed(1)}% p.a.)</div>
        <p class="muted" style="font-size:12.5px;margin:6px 0 0;">Index and flexi-cap equity options for higher potential compounding — subject to market swings.</p>
      </div>
    </div>

    <div class="grid grid-12">
      <div class="card col-7 space-y">
        <div>
          <div class="flex items-center justify-between"><span class="section-title" style="font-size:14px;">Lump Sum (${formatINR(g.existingSavings, masked)})</span><span class="pill pill-neutral">${g.initialSafePct}% Safe · ${100 - g.initialSafePct}% Growth</span></div>
          <input class="slider" style="margin:12px 0;" type="range" min="0" max="100" step="5" value="${g.initialSafePct}" data-action="alloc-init" />
          <div class="grid grid-2 gap-3">
            <div style="background:#faf6f0;padding:12px;border-radius:14px;"><div class="muted" style="font-size:11.5px;">Safe</div><div class="font-extrabold text-success" style="font-size:18px;">${formatINR(initSafe, masked)}</div></div>
            <div style="background:#eef0fa;padding:12px;border-radius:14px;"><div class="muted" style="font-size:11.5px;">Growth</div><div class="font-extrabold text-primary" style="font-size:18px;">${formatINR(initGrowth, masked)}</div></div>
          </div>
        </div>
        <div style="border-top:1px solid var(--border);padding-top:18px;">
          <div class="flex items-center justify-between"><span class="section-title" style="font-size:14px;">Monthly SIP (${formatINR(g.monthlyContribution, masked)}/mo)</span><span class="pill pill-neutral">${g.monthlySafePct}% Safe · ${100 - g.monthlySafePct}% Growth</span></div>
          <input class="slider" style="margin:12px 0;" type="range" min="0" max="100" step="5" value="${g.monthlySafePct}" data-action="alloc-monthly" />
          <div class="grid grid-2 gap-3">
            <div style="background:#faf6f0;padding:12px;border-radius:14px;"><div class="muted" style="font-size:11.5px;">Safe SIP/mo</div><div class="font-extrabold text-success" style="font-size:18px;">${formatINR(moSafe, masked)}</div></div>
            <div style="background:#eef0fa;padding:12px;border-radius:14px;"><div class="muted" style="font-size:11.5px;">Growth SIP/mo</div><div class="font-extrabold text-primary" style="font-size:18px;">${formatINR(moGrowth, masked)}</div></div>
          </div>
        </div>
        <div class="disclaimer-note"><strong>Risk Disclaimer:</strong> No real investments are executed. Equity-oriented returns are illustrative and not guaranteed.</div>
      </div>

      <div class="card col-5 flex flex-col justify-between">
        <div>
          <h3 class="section-title">Projected Ending Mix</h3>
          <p class="page-sub" style="font-size:12px;margin-bottom:14px;">${esc(gn)} · Blended ${(m.blendedReturn * 100).toFixed(1)}% p.a. over ${m.monthsRemaining} mo</p>
          ${donutChartSVG({ safeValue: m.safeCorpus, growthValue: m.growthCorpus, masked })}
        </div>
        <div class="kv-list" style="border-top:1px solid var(--border);padding-top:14px;">
          <div class="kv-row"><span class="muted">Total Invested</span><strong>${formatINR(m.totalInvested, masked)}</strong></div>
          <div class="kv-row"><span class="muted">Est. Returns</span><strong class="text-success">+${formatINR(m.estimatedReturns, masked)}</strong></div>
          <div class="kv-row"><span class="muted">Projected Corpus</span><strong class="text-primary">${formatINR(m.projectedCorpus, masked)}</strong></div>
          <div class="kv-row total"><span>Goal Gap</span><span class="${m.gap <= 0 ? 'text-success' : 'text-accent'}">${m.gap <= 0 ? 'Surplus ' + formatINR(Math.abs(m.gap), masked) : formatINR(m.gap, masked)}</span></div>
        </div>
      </div>
    </div>
  </div>`;
}

// ==========================================
// PAGE: GOAL PROTECTOR
// ==========================================
function renderProtector() {
  const p = ui.account.profile;
  const masked = p.privacy.hideBalances;
  const g = getSelectedGoal();
  if (!g) return `<div class="card text-center" style="padding:40px;"><p class="muted">Choose a product from the catalog first.</p><button class="btn-primary" data-action="nav" data-route="catalog">Choose Your Goal</button></div>`;
  const gn = g.name || g.title;
  const m = calculateGoalMetrics(g, p.assumptions);
  const growthPct = 100 - g.monthlySafePct;
  const gp = buildSixMonthGlidepath(growthPct);
  const behind = m.gap > 2000;

  const gpChart = areaLineChartSVG({
    labels: gp.map((x) => x.label),
    yFormat: 'pct',
    masked: false,
    series: [
      { name: 'Safe (Liquid/Debt %)', values: gp.map((x) => x.safe), color: '#C19A6B', fill: true, fillOpacity: 0.25, width: 3 },
      { name: 'Growth (Equity %)', values: gp.map((x) => x.growth), color: '#000080', fill: true, fillOpacity: 0.22, width: 3 },
    ],
  });

  return `
  <div class="space-y">
    <div>
      <h1 class="page-title">Goal Protector</h1>
      <p class="page-sub">Pace monitoring and a six-month glidepath to protect your <strong>${esc(gn)}</strong> fund.</p>
    </div>

    <div class="card flex flex-wrap items-center justify-between gap-4" style="border-left:4px solid var(--accent);background:#fcf9f4;">
      <div class="flex items-start gap-3" style="max-width:650px;">
        <div class="alert-icon">${icon('shield', 20)}</div>
        <div>
          <div class="font-extrabold" style="font-size:14.5px;">"Your ${esc(gn)} purchase is approaching. Consider gradually reducing equity exposure to protect your savings."</div>
          <p class="muted" style="font-size:12px;margin:4px 0 0;">We monitor timeline risk — we never claim to predict markets or guarantee returns.</p>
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
        <div class="flex justify-between"><span class="eyebrow" style="color:var(--muted);">Equity Exposure</span><span class="text-primary">${icon('pie', 17)}</span></div>
        <div class="font-extrabold" style="font-size:20px;margin-top:8px;">${growthPct}% Growth</div>
        <div class="muted" style="font-size:12px;margin-top:4px;">${m.monthsRemaining <= 9 && growthPct > 35 ? 'Elevated for <9 months remaining.' : 'Balanced for your current timeline.'}</div>
      </div>
      <div class="card card-tight">
        <div class="flex justify-between"><span class="eyebrow" style="color:var(--muted);">Time Cushion</span><span class="text-primary">${icon('calendar', 17)}</span></div>
        <div class="font-extrabold" style="font-size:20px;margin-top:8px;">${m.monthsRemaining} Months</div>
        <div class="muted" style="font-size:12px;margin-top:4px;">Est. completion: ${m.estimatedAchievementDate}</div>
      </div>
    </div>

    <div class="card">
      <div class="flex flex-wrap items-center justify-between gap-2" style="margin-bottom:12px;">
        <div>
          <h3 class="section-title">Six-Month Glidepath Towards Safety</h3>
          <p class="page-sub" style="font-size:12px;">Gradually moves your ${esc(gn)} corpus into liquid/debt instruments before purchase day.</p>
        </div>
        <button class="text-primary font-bold" style="font-size:12px;" data-action="nav" data-route="simulator">Test -15% drop →</button>
      </div>
      ${gpChart}
    </div>
  </div>`;
}

// ==========================================
// PAGE: DEAL HUNTER (3 deals strictly for selectedGoal)
// ==========================================
function renderDeals() {
  const p = ui.account.profile;
  const masked = p.privacy.hideBalances;
  const g = getSelectedGoal();
  if (!g) return `<div class="card text-center" style="padding:40px;"><p class="muted">Choose a product from the catalog to see its 3 matched deals.</p><button class="btn-primary" data-action="nav" data-route="catalog">Choose Your Goal</button></div>`;
  const gn = g.name || g.title;
  const m = calculateGoalMetrics(g, p.assumptions);

  return `
  <div class="space-y">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="page-title">Deal Hunter</h1>
        <p class="page-sub">Showing deals matched strictly to your selected goal: <strong>${esc(gn)}</strong>.</p>
      </div>
      <div class="flex flex-wrap gap-2 items-center">
        ${ui.account.goals.length > 1 ? `
          <select class="select" style="width:auto;padding:8px 14px;font-size:12px;border-radius:9999px;" data-action="switch-goal">
            ${ui.account.goals.map((x) => `<option value="${x.id}" ${x.id === g.id ? 'selected' : ''}>${esc(x.name || x.title)}</option>`).join('')}
          </select>` : ''}
        <button class="btn-soft" data-action="nav" data-route="catalog">${icon('grid', 14)} Switch Product</button>
      </div>
    </div>

    <div class="card flex flex-wrap gap-5 items-center">
      <div style="width:128px;height:96px;border-radius:14px;overflow:hidden;flex-shrink:0;background:var(--bg);">${imgTag(g.image, gn, g.category, 'width:100%;height:100%;object-fit:cover;')}</div>
      <div class="flex-1 min-w-0">
        <div class="eyebrow">${esc(g.brand || g.category)} · ${esc(g.category)}</div>
        <h2 style="margin:3px 0;font-size:20px;font-weight:800;">${esc(gn)}</h2>
        <div class="flex flex-wrap gap-4" style="font-size:13px;">
          <span>MRP: <strong>${formatINR(g.currentPrice, masked)}</strong></span>
          <span>Effective Goal Price: <strong class="text-primary">${formatINR(m.effectiveNowPrice, masked)}</strong></span>
          <span>Required SIP: <strong class="text-success">${formatINR(m.requiredMonthlySip, masked)}/mo</strong></span>
        </div>
      </div>
    </div>

    ${renderDealAiSection(g, masked, { context: 'live' })}

    <p class="muted text-center" style="font-size:11.5px;">All deal listings are <strong>simulated mock offers</strong> structured for future retailer API integration — not verified live quotes.</p>
  </div>`;
}

// ==========================================
// PAGE: WHAT-IF SIMULATOR
// ==========================================
function renderSimulator() {
  const p = ui.account.profile;
  const masked = p.privacy.hideBalances;
  const g = getSelectedGoal();
  if (!g) return `<div class="card text-center" style="padding:40px;"><p class="muted">Choose a product from the catalog first.</p><button class="btn-primary" data-action="nav" data-route="catalog">Choose Your Goal</button></div>`;
  const gn = g.name || g.title;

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
      { name: 'Original Plan', values: baseM.projection.map((x) => x.totalCorpus), color: '#C19A6B', width: 2.5 },
      { name: 'Modified Scenario', values: modM.projection.map((x) => x.totalCorpus), color: '#000080', width: 3.1 },
    ],
  });

  return `
  <div class="space-y">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="page-title">What-If Simulator</h1>
        <p class="page-sub">Stress-test your <strong>${esc(gn)}</strong> plan against market swings, inflation spikes, raises, and income pauses.</p>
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
          <div style="background:#eef0fa;padding:10px;border-radius:12px;"><div class="muted" style="font-size:11px;">Modified Date</div><div class="font-extrabold text-primary" style="font-size:13px;">${modM.estimatedAchievementDate}</div></div>
          <div style="background:var(--surface-soft);padding:10px;border-radius:12px;"><div class="muted" style="font-size:11px;">Req. Monthly SIP</div><div class="font-extrabold" style="font-size:13px;">${formatINR(modM.requiredMonthlySip, masked)}</div></div>
          <div style="background:var(--surface-soft);padding:10px;border-radius:12px;"><div class="muted" style="font-size:11px;">Corpus Delta</div><div class="font-extrabold ${delta >= 0 ? 'text-success' : 'text-accent'}" style="font-size:13px;">${delta >= 0 ? '+' : ''}${formatINR(delta, masked)}</div></div>
        </div>
      </div>

      <div class="card col-8">
        <div class="flex flex-wrap items-center justify-between gap-2" style="margin-bottom:12px;">
          <div>
            <h3 class="section-title">${esc(gn)}: Original vs Modified</h3>
            <p class="page-sub" style="font-size:12px;">Corpus: <strong>${formatINR(baseM.projectedCorpus, masked)}</strong> → <strong class="text-primary">${formatINR(modM.projectedCorpus, masked)}</strong></p>
          </div>
          <span class="pill pill-neutral">Probability: ${baseProb.score}% → <span class="text-primary">${modProb.score}%</span></span>
        </div>
        ${chart}
      </div>
    </div>

    <div class="card">
      <div class="grid grid-12 items-center">
        <div class="col-4 text-center">
          <div class="eyebrow" style="color:var(--muted);margin-bottom:10px;">Modified Probability Score</div>
          ${probabilityRingSVG(modProb, 146)}
        </div>
        <div class="col-8">
          <h3 class="section-title">Explainable Scoring Breakdown (Illustrative)</h3>
          <p class="page-sub" style="font-size:12px;margin-bottom:14px;">Based on savings rate, time cushion, contribution adequacy, volatility fit, and inflation sensitivity.</p>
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

// ==========================================
// PAGE: PROFILE
// ==========================================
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
        <div class="flex items-center gap-2 section-title" style="font-size:14.5px;"><span class="text-primary">${icon('user', 16)}</span> Personal &amp; Income</div>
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
          <div class="field"><label>Default Inflation (%)</label><input class="input" type="number" step="0.5" name="inflationRate" value="${(p.assumptions.inflationRate * 100).toFixed(1)}" /></div>
          <div class="field"><label>Safe Return (%)</label><input class="input" type="number" step="0.5" name="safeReturn" value="${(p.assumptions.safeReturn * 100).toFixed(1)}" /></div>
          <div class="field"><label>Growth Return (%)</label><input class="input" type="number" step="0.5" name="growthReturn" value="${(p.assumptions.growthReturn * 100).toFixed(1)}" /></div>
          <div class="field"><label>Loan Rate (%)</label><input class="input" type="number" step="0.5" name="emiInterestRate" value="${(p.assumptions.emiInterestRate * 100).toFixed(1)}" /></div>
        </div>
      </div>

      <div class="card space-y-sm">
        <div class="flex items-center gap-2 section-title" style="font-size:14.5px;"><span class="text-primary">${icon('bell', 16)}</span> Notifications</div>
        ${[
          ['paceAlerts', 'Pace & Goal Gap Alerts'],
          ['marketRiskAlerts', 'Market Risk Check-ins'],
          ['glidepathReminders', '6-Month Glidepath Reminders'],
          ['dealAlerts', 'Product Deal Hunter Alerts'],
        ].map(([k, lbl]) => `<label class="toggle-row"><span>${lbl}</span><input type="checkbox" name="n_${k}" ${p.notifications[k] ? 'checked' : ''} /></label>`).join('')}
      </div>

      <div class="card space-y-sm">
        <div class="flex items-center gap-2 section-title" style="font-size:14.5px;"><span class="text-success">${icon('shield', 16)}</span> Privacy &amp; Demo</div>
        <label class="toggle-row"><span>Hide Rupee (₹) Balances</span><input type="checkbox" name="p_hideBalances" ${p.privacy.hideBalances ? 'checked' : ''} /></label>
        <label class="toggle-row"><span>Show Deal Comparison Quotes</span><input type="checkbox" name="p_showCityOffers" ${p.privacy.showCityOffers ? 'checked' : ''} /></label>
        <div style="padding-top:8px;">
          <button type="button" class="btn-pink-outline" data-action="reset-demo">${icon('reset', 14)} Reset Demo Data</button>
        </div>
      </div>
    </div>
  </form>`;
}

function renderDeleteConfirmModal() {
  if (!ui.confirmDeleteGoalId || !ui.account) return '';
  const g = ui.account.goals.find((x) => x.id === ui.confirmDeleteGoalId);
  if (!g) return '';
  const gn = g.name || g.title;
  const masked = ui.account.profile.privacy.hideBalances;
  return `
  <div class="modal-backdrop" id="delete-backdrop">
    <div class="modal-card fade-in" style="max-width:440px;text-align:center;">
      <div style="width:52px;height:52px;border-radius:16px;background:#feeef2;color:#d63657;display:flex;align-items:center;justify-content:center;margin:0 auto 14px;">
        ${icon('trash', 24)}
      </div>
      <h2 style="margin:0;font-size:20px;font-weight:800;">Delete this goal?</h2>
      <p class="page-sub" style="margin:8px 0 16px;">This removes <strong>${esc(gn)}</strong> (${formatINR(g.existingSavings, masked)} saved) from your active goals. You can always add it again from the catalog.</p>
      <div class="flex items-center gap-3" style="background:var(--surface-soft);border:1px solid var(--border);border-radius:14px;padding:10px 12px;text-align:left;margin-bottom:20px;">
        <div style="width:48px;height:40px;border-radius:10px;overflow:hidden;flex-shrink:0;background:var(--bg);">${imgTag(g.image, gn, g.category, 'width:100%;height:100%;object-fit:cover;')}</div>
        <div class="min-w-0 flex-1">
          <div class="muted" style="font-size:10.5px;font-weight:700;text-transform:uppercase;">${esc(g.category)}</div>
          <div class="truncate font-extrabold" style="font-size:14px;">${esc(gn)}</div>
        </div>
      </div>
      <div class="flex gap-3">
        <button class="btn-soft flex-1" data-action="cancel-delete-goal">Cancel</button>
        <button class="btn-danger flex-1" data-action="confirm-delete-goal" data-id="${g.id}">${icon('trash', 15)} Delete Goal</button>
      </div>
    </div>
  </div>`;
}

function scrollChatBottom() {
  const box = document.getElementById('ai-messages-scroll');
  if (box) box.scrollTop = box.scrollHeight;
}

function sendChatQuery(text) {
  const trimmed = String(text || '').trim();
  if (!trimmed) return;
  const ag = ui.chat.activeAgent;
  const reply = generateAgentReply(ag, trimmed, getSelectedGoal(), ui.account.profile);
  ui.chat.history[ag] = [
    ...(ui.chat.history[ag] || []),
    { role: 'user', text: trimmed },
    { role: 'bot', text: reply.text, actions: reply.actions },
  ];
  ui.chat.input = '';
  render();
  scrollChatBottom();
}

function appendBotNote(text, actions = []) {
  const ag = ui.chat.activeAgent;
  ui.chat.history[ag] = [
    ...(ui.chat.history[ag] || []),
    { role: 'bot', text, actions },
  ];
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
      case 'catalog': view = renderCatalog(); break;
      case 'setup': view = renderGoalSetup(); break;
      case 'goals': view = renderGoals(); break;
      case 'allocation': view = renderAllocation(); break;
      case 'protector': view = renderProtector(); break;
      case 'deals': view = renderDeals(); break;
      case 'simulator': view = renderSimulator(); break;
      case 'profile': view = renderProfile(); break;
      default: view = renderDashboard();
    }
    app.innerHTML =
      renderShell(view) +
      renderDeleteConfirmModal() +
      (ui.route === 'setup' && !ui.chat.open ? '' : renderChatbot(ui.chat, getSelectedGoal(), ui.account.profile)) +
      (ui.toast ? `<div class="toast">${icon('checkCircle', 16)} ${esc(ui.toast)}</div>` : '');
  }
}

// ==========================================
// EVENT DELEGATION
// ==========================================
app.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el) {
    if (e.target.id === 'custom-backdrop') { ui.customForm.open = false; render(); }
    if (e.target.id === 'delete-backdrop') { ui.confirmDeleteGoalId = null; render(); }
    return;
  }
  const a = el.dataset.action;

  if (a === 'auth-mode') { ui.authMode = el.dataset.mode; ui.authError = ''; render(); }
  else if (a === 'demo-login') {
    ui.account = loginAsDemo();
    const sel = getSelectedGoal();
    if (sel) ui.sim.inflation = Math.round((sel.inflationRate ?? 0.05) * 100);
    ui.route = 'dashboard';
    render();
  } else if (a === 'aarav-login') {
    ui.account = loginAsAaravDemo();
    const sel = getSelectedGoal();
    if (sel) ui.sim.inflation = Math.round((sel.inflationRate ?? 0.05) * 100);
    ui.route = 'dashboard';
    showToast("Opened Aarav's demo (Indore · ₹35k/mo)");
  } else if (a === 'ob-city') { ui.onboard.city = el.dataset.city; render(); }
  else if (a === 'ob-next') {
    const sal = document.getElementById('ob-salary');
    if (sal) {
      ui.onboard.salary = Number(sal.value) || 55000;
      ui.onboard.savings = Number(document.getElementById('ob-savings').value) || 0;
      ui.onboard.capacity = Number(document.getElementById('ob-capacity').value) || 5000;
    }
    ui.onboardStep = Number(el.dataset.step);
    render();
  } else if (a === 'ob-finish') {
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
    });
    ui.route = 'catalog';
    render();
  } else if (a === 'nav') {
    if (el.dataset.route === 'catalog') {
      ui.catalogCategory = 'All';
    }
    ui.route = el.dataset.route;
    ui.drawerOpen = false;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    render();
  } else if (a === 'toggle-drawer') { ui.drawerOpen = !ui.drawerOpen; render(); }
  else if (a === 'logout') { logoutAccount(); ui.account = null; ui.route = 'dashboard'; render(); }
  else if (a === 'toggle-mask') {
    commit({ ...ui.account, profile: { ...ui.account.profile, privacy: { ...ui.account.profile.privacy, hideBalances: !ui.account.profile.privacy.hideBalances } } });
    render();
  } else if (a === 'catalog-cat') {
    ui.catalogCategory = el.dataset.cat;
    render();
  } else if (a === 'catalog-clear') {
    ui.catalogQuery = '';
    ui.catalogCategory = 'All';
    render();
  } else if (a === 'pick-product') {
    const product = PRODUCT_CATALOG.find((x) => x.id === el.dataset.id);
    if (product) openSetupForProduct(product);
  } else if (a === 'open-custom-goal') {
    ui.customForm = { open: true, name: '', price: 45000, category: 'Custom Goal', error: '' };
    render();
  } else if (a === 'close-custom-goal') {
    ui.customForm.open = false;
    render();
  } else if (a === 'custom-cat') {
    ui.customForm.category = el.dataset.cat;
    render();
  } else if (a === 'setup-create') {
    const d = ui.setupDraft;
    if (!d) return;
    if (!d.name || d.currentPrice < 1000) {
      ui.setupError = 'Enter a valid goal name and price (minimum ₹1,000).';
      render();
      return;
    }
    d.title = d.name;
    d.targetDate = addMonthsIso(d.targetMonths);
    updateGoalRecord(d);
    ui.sim.inflation = Math.round((d.inflationRate ?? 0.05) * 100);
    ui.route = 'dashboard';
    ui.setupDraft = null;
    showToast(`${d.name} ${ui.setupMode === 'edit' ? 'updated' : 'created'}!`);
  } else if (a === 'select-goal') {
    selectGoalGlobally(el.dataset.id);
    render();
  } else if (a === 'edit-goal') {
    e.stopPropagation();
    const g = ui.account.goals.find((x) => x.id === el.dataset.id);
    if (g) openSetupForExistingGoal(g);
  } else if (a === 'delete-goal' || a === 'request-delete-goal') {
    e.stopPropagation();
    ui.confirmDeleteGoalId = el.dataset.id;
    render();
  } else if (a === 'cancel-delete-goal') {
    ui.confirmDeleteGoalId = null;
    render();
  } else if (a === 'confirm-delete-goal') {
    const id = el.dataset.id;
    const target = ui.account.goals.find((x) => x.id === id);
    const removedName = target ? (target.name || target.title) : 'Goal';
    const goals = ui.account.goals.filter((x) => x.id !== id);
    const nextId = goals.some((x) => x.id === ui.account.selectedGoalId) ? ui.account.selectedGoalId : (goals[0]?.id || '');
    ui.confirmDeleteGoalId = null;
    if (ui.setupDraft?.id === id) {
      ui.setupDraft = null;
      ui.route = goals.length ? 'dashboard' : 'catalog';
    }
    commit({ ...ui.account, goals, selectedGoalId: nextId, activeGoalId: nextId });
    showToast(`${removedName} deleted.`);
  } else if (a === 'apply-deal') {
    const ctx = el.dataset.ctx;
    const targetGoal = ctx === 'setup' ? ui.setupDraft : getSelectedGoal();
    if (!targetGoal) return;
    const deals = getDealsForGoal(targetGoal);
    const deal = deals.find((x) => x.id === el.dataset.id);
    if (!deal) return;
    const same = targetGoal.appliedDealId === deal.id;
    const patch = {
      appliedDealId: same ? null : deal.id,
      dealSource: same ? deal.source : deal.source,
      dealPrice: same ? targetGoal.currentPrice : deal.price,
      dealDiscount: same ? 0 : deal.discount,
      appliedDiscount: same ? 0 : deal.discount,
    };
    if (ctx === 'setup') {
      ui.setupDraft = { ...targetGoal, ...patch };
    } else {
      updateGoalRecord({ ...targetGoal, ...patch });
    }
    showToast(same ? 'Deal removed.' : `Applied ${deal.source} deal — saved ${formatINR(deal.discount)}!`);
  } else if (a === 'remove-deal') {
    const ctx = el.dataset.ctx;
    const targetGoal = ctx === 'setup' ? ui.setupDraft : getSelectedGoal();
    if (!targetGoal) return;
    const patch = { appliedDealId: null, appliedDiscount: 0, dealDiscount: 0 };
    if (ctx === 'setup') ui.setupDraft = { ...targetGoal, ...patch };
    else updateGoalRecord({ ...targetGoal, ...patch });
    showToast('Applied deal removed.');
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
    const g = getSelectedGoal();
    if (g) {
      updateGoalRecord({ ...g, initialSafePct: Math.max(g.initialSafePct, 85), monthlySafePct: Math.max(g.monthlySafePct, 75) });
      showToast(`Shifted ${g.name || g.title} toward Safe assets.`);
    }
  } else if (a === 'sim-preset') {
    const s = WHAT_IF_SCENARIOS.find((x) => x.id === el.dataset.id);
    const g = getSelectedGoal();
    if (s && g) {
      ui.sim = {
        preset: s.id,
        shock: s.marketShockPct,
        inflation: Math.round((s.inflationOverride ?? g.inflationRate ?? 0.05) * 100),
        extraMonthly: s.salaryIncreaseMonthly ?? 0,
        pauseMonths: s.incomePauseMonths ?? 0,
      };
      render();
    }
  } else if (a === 'sim-reset') {
    const g = getSelectedGoal();
    ui.sim = { preset: 'baseline', shock: 0, inflation: Math.round((g?.inflationRate ?? 0.05) * 100), extraMonthly: 0, pauseMonths: 0 };
    render();
  } else if (a === 'reset-demo') {
    ui.account = resetDemoAccount();
    ui.route = 'dashboard';
    ui.chat = createChatState();
    showToast('Demo data reset.');
  } else if (a === 'mobile-dash-tab') {
    ui.mobileDashTab = el.dataset.tab;
    render();
  } else if (a === 'mobile-open-ai') {
    ui.chat.activeAgent = el.dataset.agent || 'planner';
    ui.chat.open = true;
    render();
    scrollChatBottom();
  } else if (a === 'mobile-bell') {
    const g = getSelectedGoal();
    const bd = g ? getDealsForGoal(g)[0] : null;
    showToast(bd ? `Deal Hunter: ${bd.source} dropped ${formatINR(bd.discount)}!` : 'All goals monitored by Arthly AI.');
  } else if (a === 'chat-toggle') {
    ui.chat.open = !ui.chat.open;
    render();
    if (ui.chat.open) scrollChatBottom();
  } else if (a === 'chat-close') {
    ui.chat.open = false;
    render();
  } else if (a === 'chat-agent') {
    ui.chat.activeAgent = el.dataset.agent;
    render();
    scrollChatBottom();
  } else if (a === 'chat-chip') {
    sendChatQuery(el.dataset.text);
  } else if (a === 'chat-nav') {
    const dest = el.dataset.value || 'catalog';
    if (dest === 'catalog') ui.catalogCategory = 'All';
    ui.route = dest;
    ui.chat.open = false;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    render();
  } else if (a === 'chat-sip-500') {
    const g = getSelectedGoal();
    if (!g) return;
    const updated = { ...g, monthlyContribution: (Number(g.monthlyContribution) || 0) + 500 };
    updateGoalRecord(updated);
    const nm = calculateGoalMetrics(updated, ui.account.profile.assumptions);
    const np = calculateProbabilityScore(updated, nm, ui.account.profile);
    appendBotNote(`Done! Increased ${updated.name || updated.title} SIP by ₹500 to ${formatINR(updated.monthlyContribution)}/mo.\n\n• New projected corpus: ${formatINR(nm.projectedCorpus)}\n• Updated probability: ${np.score}% (${np.band})`);
    showToast('SIP increased by ₹500/mo!');
    scrollChatBottom();
  } else if (a === 'chat-extend-2') {
    const g = getSelectedGoal();
    if (!g) return;
    const nextMo = clamp((Number(g.targetMonths) || 12) + 2, 3, 36);
    const updated = { ...g, targetMonths: nextMo, targetDate: addMonthsIso(nextMo) };
    updateGoalRecord(updated);
    const nm = calculateGoalMetrics(updated, ui.account.profile.assumptions);
    const np = calculateProbabilityScore(updated, nm, ui.account.profile);
    appendBotNote(`Updated! Extended ${updated.name || updated.title} timeline to ${nextMo} months.\n\n• New required SIP: ${formatINR(nm.requiredMonthlySip)}/mo\n• Updated probability: ${np.score}% (${np.band})`);
    showToast(`Extended timeline to ${nextMo} months!`);
    scrollChatBottom();
  } else if (a === 'chat-holiday-toggle') {
    const g = getSelectedGoal();
    if (!g) return;
    const next = !g.holidayMode;
    updateGoalRecord({ ...g, holidayMode: next });
    appendBotNote(next
      ? `Holiday Mode enabled for ${g.name || g.title}. Your existing ${formatINR(g.existingSavings)} stays invested while new monthly deposits pause safely.`
      : `Holiday Mode turned OFF for ${g.name || g.title}. Monthly SIP contributions are back on schedule.`);
    showToast(next ? 'Holiday Mode enabled!' : 'Holiday Mode disabled.');
    scrollChatBottom();
  } else if (a === 'chat-autoprotect-toggle') {
    const g = getSelectedGoal();
    if (!g) return;
    const next = g.autoProtect === false ? true : false;
    updateGoalRecord({ ...g, autoProtect: next });
    appendBotNote(`Auto-Protect is now ${next ? 'ON' : 'OFF'} for ${g.name || g.title}.${next ? ' I will automatically taper equity exposure into liquid/debt funds in the last 6 months.' : ' Automatic glidepath reminders are paused.'}`);
    showToast(`Auto-Protect: ${next ? 'ON' : 'OFF'}`);
    scrollChatBottom();
  } else if (a === 'chat-safe-mode') {
    const g = getSelectedGoal();
    if (!g) return;
    const updated = { ...g, initialSafePct: Math.max(g.initialSafePct || 70, 85), monthlySafePct: Math.max(g.monthlySafePct || 40, 75) };
    updateGoalRecord(updated);
    const nm = calculateGoalMetrics(updated, ui.account.profile.assumptions);
    const np = calculateProbabilityScore(updated, nm, ui.account.profile);
    appendBotNote(`Shifted ${updated.name || updated.title} to Safe Mode (${updated.initialSafePct}% Safe lump sum / ${updated.monthlySafePct}% Safe SIP).\n\n• Updated probability: ${np.score}% (${np.band})\n• Your savings are now cushioned from short-term swings.`);
    showToast('Shifted goal to Safe Mode!');
    scrollChatBottom();
  } else if (a === 'chat-apply-best-deal') {
    const g = getSelectedGoal();
    if (!g) return;
    const deals = getDealsForGoal(g);
    const best = deals[0];
    if (!best) return;
    const updated = {
      ...g,
      appliedDealId: best.id,
      dealSource: best.source,
      dealPrice: best.price,
      dealDiscount: best.discount,
      appliedDiscount: best.discount,
    };
    updateGoalRecord(updated);
    const nm = calculateGoalMetrics(updated, ui.account.profile.assumptions);
    const np = calculateProbabilityScore(updated, nm, ui.account.profile);
    appendBotNote(`Applied ${best.source} deal to ${updated.name || updated.title}!\n\n• Effective price: ${formatINR(best.price)} (saved ${formatINR(best.discount)})\n• New required SIP: ${formatINR(nm.requiredMonthlySip)}/mo\n• Updated probability: ${np.score}% (${np.band})`);
    showToast(`Applied ${best.source} deal!`);
    scrollChatBottom();
  }
});

app.addEventListener('change', (e) => {
  const el = e.target;
  if (el.dataset.action === 'switch-goal') {
    selectGoalGlobally(el.value);
    render();
  }
});

app.addEventListener('input', (e) => {
  const el = e.target;
  const a = el.dataset.action;

  // Live chat input sync (no full rerender needed while typing)
  if (el.id === 'ai-chat-input') {
    ui.chat.input = el.value;
    return;
  }

  // Live catalog search while preserving caret focus
  if (el.id === 'catalog-search') {
    const pos = el.selectionStart;
    ui.catalogQuery = el.value;
    render();
    const next = document.getElementById('catalog-search');
    if (next) {
      next.focus();
      try { next.setSelectionRange(pos, pos); } catch { /* ignore */ }
    }
    return;
  }

  const rerenderKeepFocus = (selector) => {
    render();
    const next = app.querySelector(selector);
    if (next && typeof next.focus === 'function') next.focus({ preventScroll: true });
  };

  if (a === 'setup-price' && ui.setupDraft) {
    ui.setupDraft.currentPrice = Math.max(0, Number(el.value) || 0);
    ui.setupDraft.mrp = ui.setupDraft.currentPrice;
    ui.setupDraft.emiDownPayment = Math.round(ui.setupDraft.currentPrice * 0.15);
    rerenderKeepFocus('[data-action="setup-price"]');
  } else if (a === 'setup-months' && ui.setupDraft) {
    ui.setupDraft.targetMonths = clamp(Number(el.value), 3, 36);
    ui.setupDraft.targetDate = addMonthsIso(ui.setupDraft.targetMonths);
    ui.setupDraft.emiMonths = Math.min(36, Math.max(6, ui.setupDraft.targetMonths));
    rerenderKeepFocus('[data-action="setup-months"]');
  } else if (a === 'setup-lump' && ui.setupDraft) {
    ui.setupDraft.existingSavings = Math.max(0, Number(el.value) || 0);
    rerenderKeepFocus('[data-action="setup-lump"]');
  } else if (a === 'setup-sip' && ui.setupDraft) {
    ui.setupDraft.monthlyContribution = Math.max(0, Number(el.value) || 0);
    rerenderKeepFocus('[data-action="setup-sip"]');
  } else {
    const g = getSelectedGoal();
    if (!g) return;
    if (a === 'alloc-init') { updateGoalRecord({ ...g, initialSafePct: Number(el.value) }); rerenderKeepFocus('[data-action="alloc-init"]'); }
    else if (a === 'alloc-monthly') { updateGoalRecord({ ...g, monthlySafePct: Number(el.value) }); rerenderKeepFocus('[data-action="alloc-monthly"]'); }
    else if (a === 'emi-rate') { updateGoalRecord({ ...g, emiInterestRate: Number(el.value) / 100 }); rerenderKeepFocus('[data-action="emi-rate"]'); }
    else if (a === 'emi-months') { updateGoalRecord({ ...g, emiMonths: Number(el.value) }); rerenderKeepFocus('[data-action="emi-months"]'); }
    else if (a === 'sim-shock') { ui.sim.preset = 'custom'; ui.sim.shock = Number(el.value); rerenderKeepFocus('[data-action="sim-shock"]'); }
    else if (a === 'sim-infl') { ui.sim.preset = 'custom'; ui.sim.inflation = Number(el.value); rerenderKeepFocus('[data-action="sim-infl"]'); }
    else if (a === 'sim-extra') { ui.sim.preset = 'custom'; ui.sim.extraMonthly = Number(el.value); rerenderKeepFocus('[data-action="sim-extra"]'); }
    else if (a === 'sim-pause') { ui.sim.preset = 'custom'; ui.sim.pauseMonths = Number(el.value); rerenderKeepFocus('[data-action="sim-pause"]'); }
  }
});

app.addEventListener('submit', (e) => {
  e.preventDefault();
  const form = e.target;

  if (form.id === 'ai-chat-form') {
    sendChatQuery(ui.chat.input);
    return;
  }

  if (form.id === 'auth-form') {
    const fd = new FormData(form);
    const res = ui.authMode === 'login'
      ? loginWithEmail(fd.get('email'), fd.get('password'))
      : signupWithEmail(fd.get('name'), fd.get('email'), fd.get('password'));
    if (res.error) { ui.authError = res.error; render(); return; }
    ui.account = res.account;
    ui.authError = '';
    ui.onboardStep = 1;
    ui.route = res.account.profile.onboardingCompleted ? 'dashboard' : 'dashboard';
    render();
  } else if (form.id === 'custom-goal-form') {
    const fd = new FormData(form);
    const name = String(fd.get('cname') || '').trim();
    const price = Number(fd.get('cprice')) || 0;
    if (name.length < 2) { ui.customForm.error = 'Enter a goal name.'; render(); return; }
    if (price < 1000) { ui.customForm.error = 'Enter a price of at least ₹1,000.'; render(); return; }
    const cat = ui.customForm.category || 'Custom Goal';
    const customProduct = {
      id: `custom-${Date.now()}`,
      name,
      brand: 'Custom Goal',
      category: cat,
      mrp: price,
      currentPrice: price,
      dealPrice: Math.round(price * 0.94),
      dealSource: 'Online Best Quote',
      dealDiscount: Math.round(price * 0.06),
      image: fallbackImageFor(cat, name),
      defaultMonths: 12,
    };
    ui.customForm.open = false;
    openSetupForProduct(customProduct);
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
          inflationRate: Math.max(0, Number(fd.get('inflationRate')) || 5) / 100,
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

// Chart hover tooltip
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

# Arthly — Save First. Buy Paid In Full.

> "Don't borrow for your next big purchase. Build towards it."

**Arthly** is an AI-powered Goal Achievement Engine prototype built for young Indian professionals (ages 21–28) who want to buy bikes, laptops, travel packages, and lifestyle essentials **paid in full** instead of taking EMIs or personal loans.

---

## Project Structure

This repository contains **both**:

1. **Full Production Codebase (`src/`)** — React 18, TypeScript, Tailwind CSS, Recharts, Lucide Icons, and Supabase-ready dual-mode persistence (`localStorage` fallback when env vars are unset).
2. **Instant Zero-Build Live Preview (`demo.html` + `demo/`)** — Identical design system, custom studio imagery, exact same financial math engine, interactive SVG charts with tooltips, auth/onboarding, persistence, and all 7 modules runnable immediately with zero installs.

```
arthly/
├── demo.html                # Instant zero-build preview entry
├── demo/                    # Zero-build ES module preview app
├── public/images/           # Custom studio product photos (bike, laptop, vacation, wedding, education, lifestyle)
├── src/                     # Complete React + TypeScript + Tailwind + Recharts + Lucide source
│   ├── types/arthly.ts
│   ├── lib/
│   │   ├── finance.ts       # Inflation, SIP, Safe/Growth buckets, EMI, probability, glidepath
│   │   ├── format.ts        # en-IN currency & date formatting
│   │   └── storage.ts       # Dual-mode Supabase + localStorage repository
│   ├── data/seed.ts         # Aarav demo profile, goals, simulated deals, mini goals, scenarios A–E
│   ├── components/          # Layout, ProbabilityRing, EmiComparison, GoalModal, MiniGoalsPanel
│   └── pages/               # AuthOnboarding, Dashboard, Goals, Allocation, Protector, Deals, Simulator, Profile
└── supabase/schema.sql      # Ready-to-run Postgres schema + Row Level Security policies
```

---

## Running Instantly (Zero Installs)

From the `arthly/` directory:

```bash
python -m http.server 8000
```

Then open **http://localhost:8000/demo.html**.

Demo account (pre-seeded for Aarav):
- **Email:** `aarav@arthly.demo`
- **Password:** `arthly123`
- Or click **"Continue as Aarav (Indore · ₹35k/mo)"**.

---

## Running the React + TypeScript + Tailwind App (requires Node.js 18+)

```bash
npm install
npm run dev
```

To build for production:

```bash
npm run build
```

---

## Connecting Supabase (Optional)

1. Create a free project at Supabase.
2. Run [`supabase/schema.sql`](./supabase/schema.sql) in the SQL Editor.
3. Copy `.env.example` to `.env` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.

Without those keys, Arthly seamlessly uses its local persistence adapter so signup, login, goals, mini goals, allocations, deals, and profile settings persist across reloads.

---

## Core Financial Math

- **Future Goal Price** = `Current Price × (1 + Inflation Rate)^Years`
- **Aarav Example Bike (24 months):**
  - Price today: `₹1,30,000`
  - Traditional EMI (`₹20,000` down, `12%` p.a., `24 mo`): `₹5,178/mo` → **`₹1,44,274` total repayment** (`₹14,274` interest)
  - Arthly (`₹40,000` initial `70% Safe / 30% Growth` + `₹3,000/mo` `40% Safe / 60% Growth` at `7%` Safe / `11%` Growth ≈ `9%` blended): **`₹1,26,646` projected corpus** (plus simulated `₹7,000` Indore dealer offer lowers purchase target!)
- **Goal Achievement Probability Score**: Transparent, **illustrative** weighted model combining contribution adequacy, savings rate, time cushion, volatility fit, and price/market sensitivity. Not a statistically validated prediction.

---

## Prototype Disclaimers

- Simulated financial data and mock dealer listings only.
- No real stock/mutual fund orders are executed.
- No banking credentials are collected.
- Estimated returns are illustrative and **not guaranteed**.
- Simulated offers are clearly labelled and structured for future dealer API adapters.

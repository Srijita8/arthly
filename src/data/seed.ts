import type {
  CatalogCategory,
  MiniGoal,
  UserAccountState,
  WhatIfScenario,
} from '../types/arthly';
import { createGoalFromProduct, getProductById } from './catalog';
import { addMonthsIso } from '../lib/format';

export const CATEGORY_META: Record<
  CatalogCategory,
  { label: string; image: string; defaultPrice: number; defaultMonths: number }
> = {
  Vehicles: { label: 'Vehicles', image: '/images/bike.jpg', defaultPrice: 130000, defaultMonths: 24 },
  Phones: { label: 'Phones', image: '/images/lifestyle.jpg', defaultPrice: 79900, defaultMonths: 12 },
  Laptops: { label: 'Laptops', image: '/images/laptop.jpg', defaultPrice: 114900, defaultMonths: 18 },
  'Home Appliances': { label: 'Home Appliances', image: '/images/lifestyle.jpg', defaultPrice: 32990, defaultMonths: 8 },
  'Digital Appliances': { label: 'Digital Appliances', image: '/images/lifestyle.jpg', defaultPrice: 54990, defaultMonths: 12 },
  Furniture: { label: 'Furniture', image: '/images/lifestyle.jpg', defaultPrice: 38999, defaultMonths: 9 },
  Travel: { label: 'Travel', image: '/images/vacation.jpg', defaultPrice: 60000, defaultMonths: 12 },
  Wedding: { label: 'Wedding', image: '/images/wedding.jpg', defaultPrice: 150000, defaultMonths: 24 },
  Education: { label: 'Education', image: '/images/education.jpg', defaultPrice: 120000, defaultMonths: 15 },
  'Custom Goal': { label: 'Custom Goal', image: '/images/lifestyle.jpg', defaultPrice: 45000, defaultMonths: 12 },
};

export const INDIAN_CITIES = [
  'Indore',
  'Bengaluru',
  'Mumbai',
  'Pune',
  'Hyderabad',
  'Delhi NCR',
  'Jaipur',
  'Ahmedabad',
  'Chennai',
  'Kolkata',
  'Chandigarh',
  'Kochi',
];

export const WHAT_IF_SCENARIOS: WhatIfScenario[] = [
  { id: 'market-drop', code: 'A', name: 'Market falls by 15%', subtitle: 'Drawdown in Growth equity bucket.', marketShockPct: -15 },
  { id: 'market-boom', code: 'B', name: 'Market rises by 25%', subtitle: 'Illustrative rally in equity bucket.', marketShockPct: 25 },
  { id: 'high-inflation', code: 'C', name: 'Inflation jumps to 10%', subtitle: 'Higher target purchase cost.', marketShockPct: 0, inflationOverride: 0.1 },
  { id: 'salary-hike', code: 'D', name: 'Monthly salary increases', subtitle: '+₹1,500/month added to SIP.', marketShockPct: 0, salaryIncreaseMonthly: 1500 },
  { id: 'income-pause', code: 'E', name: 'Temporary income pause', subtitle: '3-month pause on new SIPs.', marketShockPct: 0, incomePauseMonths: 3 },
];

export const DEFAULT_MINI_GOALS: MiniGoal[] = [
  { id: 'mini-1', title: 'Save ₹500 in two months', targetAmount: 500, savedAmount: 500, durationLabel: '2 months', badge: 'First Spark', message: 'Momentum built! Small wins compound into debt-free habits.', completed: true },
  { id: 'mini-2', title: 'Save ₹2,000 for an accessory', targetAmount: 2000, savedAmount: 1350, durationLabel: '3 months', badge: 'Gear Up', message: 'Only ₹650 away from buying accessories paid in full.', completed: false },
  { id: 'mini-3', title: 'Complete first monthly SIP milestone', targetAmount: 3000, savedAmount: 3000, durationLabel: 'Month 1', badge: 'Consistency Champ', message: 'Your first automated goal deposit is logged!', completed: true },
];

export const AARAV_STORY = {
  title: "Example: Aarav's Story",
  person: 'Aarav, 23 · Indore · ₹35,000/mo salary',
  goalLabel: '160cc Commuter Bike',
  priceToday: 130000,
  initialSavings: 40000,
  monthlySip: 3000,
  months: 24,
  emiTotal: 144274,
  arthlyCorpus: 126646,
  image: '/images/bike.jpg',
  takeaway:
    'By saving ₹40k upfront + ₹3k/month across Safe & Growth funds instead of taking a 12% two-wheeler loan, Aarav built ₹1,26,646 and avoided ₹14,274 in loan interest.',
};

export function createDemoAaravState(): UserAccountState {
  const macbook = getProductById('lap-macbook-air-m3');
  const iphone = getProductById('phn-iphone-16');

  const g1 = createGoalFromProduct(macbook, {
    id: 'goal-macbook-air-m3',
    targetMonths: 18,
    targetDate: addMonthsIso(18),
    existingSavings: 25000,
    monthlyContribution: 5000,
    inflationRate: 0.05,
  });

  const g2 = createGoalFromProduct(iphone, {
    id: 'goal-iphone-16',
    targetMonths: 12,
    targetDate: addMonthsIso(12),
    existingSavings: 15000,
    monthlyContribution: 5200,
    inflationRate: 0.05,
  });

  return {
    profile: {
      id: 'demo-user',
      name: 'Guest',
      email: 'demo@arthly.app',
      age: 24,
      city: 'Bengaluru',
      monthlySalary: 55000,
      currentSavings: 25000,
      monthlyCapacity: 8000,
      riskComfort: 'balanced',
      onboardingCompleted: true,
      assumptions: {
        inflationRate: 0.05,
        safeReturn: 0.07,
        growthReturn: 0.11,
        emiInterestRate: 0.12,
        emiMonths: 24,
        emiDownPaymentPct: 0.15,
      },
      notifications: { paceAlerts: true, marketRiskAlerts: true, glidepathReminders: true, dealAlerts: true },
      privacy: { hideBalances: false, showCityOffers: true },
      createdAt: new Date().toISOString(),
    },
    goals: [g1, g2],
    miniGoals: DEFAULT_MINI_GOALS.map((m) => ({ ...m })),
    selectedGoalId: g1.id,
    activeGoalId: g1.id,
  };
}

import { addMonthsIso } from './finance.js';
import { createGoalFromProduct, getProductById } from './catalog.js';

export const INDIAN_CITIES = [
  'Indore', 'Bengaluru', 'Mumbai', 'Pune', 'Hyderabad', 'Delhi NCR',
  'Jaipur', 'Ahmedabad', 'Chennai', 'Kolkata', 'Chandigarh', 'Kochi',
];

export const WHAT_IF_SCENARIOS = [
  { id: 'market-drop', code: 'A', name: 'Market falls by 15%', subtitle: 'Drawdown in Growth equity bucket.', marketShockPct: -15 },
  { id: 'market-boom', code: 'B', name: 'Market rises by 25%', subtitle: 'Illustrative rally in equity bucket.', marketShockPct: 25 },
  { id: 'high-inflation', code: 'C', name: 'Inflation jumps to 10%', subtitle: 'Higher target purchase cost.', marketShockPct: 0, inflationOverride: 0.1 },
  { id: 'salary-hike', code: 'D', name: 'Monthly salary increases', subtitle: '+₹1,500/month added to SIP.', marketShockPct: 0, salaryIncreaseMonthly: 1500 },
  { id: 'income-pause', code: 'E', name: 'Temporary income pause', subtitle: '3-month pause on new SIPs.', marketShockPct: 0, incomePauseMonths: 3 },
];

export const DEFAULT_MINI_GOALS = [
  { id: 'mini-1', title: 'Save ₹500 in two months', targetAmount: 500, savedAmount: 500, durationLabel: '2 months', badge: 'First Spark', message: 'Momentum built! Small wins compound into debt-free habits.', completed: true },
  { id: 'mini-2', title: 'Save ₹2,000 for an accessory', targetAmount: 2000, savedAmount: 1350, durationLabel: '3 months', badge: 'Gear Up', message: 'Only ₹650 away from buying accessories paid in full.', completed: false },
  { id: 'mini-3', title: 'Complete first monthly SIP milestone', targetAmount: 3000, savedAmount: 3000, durationLabel: 'Month 1', badge: 'Consistency Champ', message: 'Your first automated goal deposit is logged!', completed: true },
];

/**
 * Isolated illustrative story card shown ONLY in the "Example: Aarav's Story" section on the Dashboard.
 * Never interacts with or overrides the user's actual selectedGoal.
 */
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
  image: './public/images/bike.jpg',
  takeaway: 'By saving ₹40k upfront + ₹3k/month across Safe & Growth funds instead of taking a 12% two-wheeler loan, Aarav built ₹1,26,646 and avoided ₹14,274 in loan interest.',
};

export function createDefaultAccountState() {
  const macbook = getProductById('lap-macbook-air-m3');
  const iphone = getProductById('phn-iphone-16');

  const g1 = createGoalFromProduct(macbook, {
    id: 'goal-macbook-air-m3',
    targetMonths: 18,
    targetDate: addMonthsIso(18),
    existingSavings: 25000,
    monthlyContribution: 5000,
    inflationRate: 0.05,
    initialSafePct: 70,
    monthlySafePct: 40,
  });

  const g2 = createGoalFromProduct(iphone, {
    id: 'goal-iphone-16',
    targetMonths: 12,
    targetDate: addMonthsIso(12),
    existingSavings: 15000,
    monthlyContribution: 5200,
    inflationRate: 0.05,
    initialSafePct: 75,
    monthlySafePct: 60,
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
        inflationRate: 0.05, // 5% default inflation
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

/**
 * Isolated Aarav demo account (separate email/account from the Guest demo account).
 * Lets visitors try Aarav's exact Indore bike scenario without interfering with any other selectedGoal.
 */
export function createAaravAccountState() {
  const bikeGoal = {
    id: 'aarav-bike-goal',
    productId: null,
    name: '160cc Commuter Bike',
    title: '160cc Commuter Bike',
    brand: 'Example Story',
    category: 'Vehicles',
    image: './public/images/bike.jpg',
    imageUrl: './public/images/bike.jpg',
    mrp: 130000,
    currentPrice: 130000,
    dealPrice: 123000,
    dealSource: 'Malwa Motors, Vijay Nagar',
    dealDiscount: 7000,
    appliedDealId: null,
    appliedDiscount: 0,
    targetMonths: 24,
    targetDate: addMonthsIso(24),
    existingSavings: 40000,
    monthlyContribution: 3000,
    inflationRate: 0.05,
    initialSafePct: 70,
    monthlySafePct: 40,
    emiDownPayment: 20000,
    emiInterestRate: 0.12,
    emiMonths: 24,
  };

  return {
    profile: {
      id: 'aarav-demo',
      name: 'Aarav',
      email: 'aarav@arthly.demo',
      age: 23,
      city: 'Indore',
      monthlySalary: 35000,
      currentSavings: 40000,
      monthlyCapacity: 3000,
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
    goals: [bikeGoal],
    miniGoals: DEFAULT_MINI_GOALS.map((m) => ({ ...m })),
    selectedGoalId: bikeGoal.id,
    activeGoalId: bikeGoal.id,
  };
}

// Keep alias so any existing import continues to work cleanly
export const createDemoAaravState = createDefaultAccountState;

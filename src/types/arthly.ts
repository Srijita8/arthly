export type CatalogCategory =
  | 'Vehicles'
  | 'Phones'
  | 'Laptops'
  | 'Home Appliances'
  | 'Digital Appliances'
  | 'Furniture'
  | 'Travel'
  | 'Wedding'
  | 'Education'
  | 'Custom Goal';

export type GoalCategory = CatalogCategory;

export type NavRoute =
  | 'dashboard'
  | 'catalog'
  | 'setup'
  | 'goals'
  | 'allocation'
  | 'protector'
  | 'deals'
  | 'simulator'
  | 'profile';

export type RiskComfort = 'conservative' | 'balanced' | 'growth';

export interface ProductDeal {
  id: string;
  source: string;
  price: number;
  mrp: number;
  discount: number;
  discountPct: number;
  note: string;
  validTill: string;
  isBest: boolean;
}

export type DealOffer = ProductDeal;

export interface CatalogProduct {
  id: string;
  name: string;
  brand: string;
  category: CatalogCategory;
  mrp: number;
  currentPrice: number;
  dealPrice: number;
  dealSource: string;
  dealDiscount: number;
  discountPct: number;
  image: string;
  defaultMonths: number;
  subtitle?: string;
  deals: ProductDeal[];
}

export interface FinancialAssumptions {
  inflationRate: number; // default 0.05 (5%)
  safeReturn: number;
  growthReturn: number;
  emiInterestRate: number;
  emiMonths: number;
  emiDownPaymentPct: number;
}

export interface NotificationSettings {
  paceAlerts: boolean;
  marketRiskAlerts: boolean;
  glidepathReminders: boolean;
  dealAlerts: boolean;
}

export interface PrivacySettings {
  hideBalances: boolean;
  showCityOffers: boolean;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  age: number;
  city: string;
  monthlySalary: number;
  currentSavings: number;
  monthlyCapacity: number;
  riskComfort: RiskComfort;
  onboardingCompleted: boolean;
  assumptions: FinancialAssumptions;
  notifications: NotificationSettings;
  privacy: PrivacySettings;
  createdAt: string;
}

export interface SelectedGoal {
  id: string;
  productId?: string;
  name: string;
  title: string;
  brand: string;
  category: CatalogCategory;
  image: string;
  imageUrl: string;
  mrp: number;
  currentPrice: number;
  dealPrice: number;
  dealSource: string;
  dealDiscount: number;
  appliedDealId?: string | null;
  appliedDiscount: number;
  targetMonths: number;
  targetDate: string;
  existingSavings: number;
  monthlyContribution: number;
  inflationRate: number;
  initialSafePct: number;
  monthlySafePct: number;
  emiDownPayment?: number;
  emiInterestRate?: number;
  emiMonths?: number;
  notes?: string;
}

export type Goal = SelectedGoal;

export interface MiniGoal {
  id: string;
  title: string;
  targetAmount: number;
  savedAmount: number;
  durationLabel: string;
  badge: string;
  message: string;
  completed: boolean;
}

export interface ProjectionPoint {
  month: number;
  label: string;
  invested: number;
  safeBalance: number;
  growthBalance: number;
  totalCorpus: number;
  targetLine: number;
}

export interface GoalMetrics {
  monthsRemaining: number;
  yearsRemaining: number;
  effectiveNowPrice: number;
  futureGoalPrice: number;
  discountedTarget: number;
  totalInvested: number;
  safeCorpus: number;
  growthCorpus: number;
  projectedCorpus: number;
  estimatedReturns: number;
  blendedReturn: number;
  gap: number;
  completionPct: number;
  requiredMonthlySip: number;
  estimatedAchievementDate: string;
  nextSipDate: string;
  projection: ProjectionPoint[];
}

export interface EmiBreakdown {
  productPrice: number;
  downPayment: number;
  loanPrincipal: number;
  interestRate: number;
  tenureMonths: number;
  monthlyEmi: number;
  totalInterest: number;
  totalRepayment: number;
}

export interface ProbabilityResult {
  score: number;
  band: 'Strong' | 'On Track' | 'Watchlist' | 'At Risk';
  factors: Array<{
    label: string;
    impact: number;
    max: number;
    note: string;
  }>;
}

export interface WhatIfScenario {
  id: string;
  code: string;
  name: string;
  subtitle: string;
  marketShockPct: number;
  inflationOverride?: number;
  salaryIncreaseMonthly?: number;
  incomePauseMonths?: number;
}

export interface UserAccountState {
  profile: UserProfile;
  goals: SelectedGoal[];
  miniGoals: MiniGoal[];
  selectedGoalId: string;
  activeGoalId: string;
}

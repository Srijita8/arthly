export type GoalCategory =
  | 'bike'
  | 'laptop'
  | 'vacation'
  | 'wedding'
  | 'education'
  | 'custom';

export type NavRoute =
  | 'dashboard'
  | 'goals'
  | 'allocation'
  | 'protector'
  | 'deals'
  | 'simulator'
  | 'profile';

export type RiskComfort = 'conservative' | 'balanced' | 'growth';

export interface FinancialAssumptions {
  inflationRate: number; // e.g. 0.06
  safeReturn: number; // e.g. 0.07
  growthReturn: number; // e.g. 0.11
  emiInterestRate: number; // e.g. 0.12
  emiMonths: number; // e.g. 24
  emiDownPaymentPct: number; // e.g. 0.15
}

export interface NotificationSettings {
  paceAlerts: boolean;
  marketRiskAlerts: boolean;
  glidepathReminders: boolean;
  dealAlerts: boolean;
  weeklyDigest: boolean;
}

export interface PrivacySettings {
  hideBalances: boolean;
  analyticsOptIn: boolean;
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

export interface Goal {
  id: string;
  title: string;
  category: GoalCategory;
  currentPrice: number;
  targetDate: string; // YYYY-MM-DD
  existingSavings: number;
  monthlyContribution: number;
  inflationRate: number;
  initialSafePct: number; // 0..100
  monthlySafePct: number; // 0..100
  appliedDiscount: number;
  appliedDealId?: string | null;
  imageUrl: string;
  emiDownPayment?: number;
  emiInterestRate?: number;
  emiMonths?: number;
  notes?: string;
}

export interface DealOffer {
  id: string;
  category: GoalCategory;
  title: string;
  type: 'dealer' | 'festive' | 'alternative' | 'preowned';
  city: string;
  dealerName: string;
  originalPrice: number;
  discountedPrice: number;
  validUntil: string;
  highlight: string;
  badge: string;
  imageUrl: string;
}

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
  futureGoalPrice: number;
  discountedTarget: number;
  totalInvested: number;
  safeCorpus: number;
  growthCorpus: number;
  projectedCorpus: number;
  estimatedReturns: number;
  blendedReturn: number;
  gap: number; // positive = shortfall, negative = surplus
  completionPct: number;
  requiredMonthlySip: number;
  estimatedAchievementDate: string;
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
  score: number; // 5..98 illustrative score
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
  marketShockPct: number; // e.g. -15 or +25 applied to growth bucket
  inflationOverride?: number;
  salaryIncreaseMonthly?: number;
  incomePauseMonths?: number;
}

export interface UserAccountState {
  profile: UserProfile;
  goals: Goal[];
  miniGoals: MiniGoal[];
  activeGoalId: string;
}

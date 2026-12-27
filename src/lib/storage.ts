import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { UserAccountState } from '../types/arthly';
import { createDemoAaravState } from '../data/seed';

const STORAGE_KEY = 'arthly_accounts_v1';
const SESSION_KEY = 'arthly_session_email_v1';

interface LocalRecord {
  passwordHash: string;
  state: UserAccountState;
}

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseAnonKey!)
  : null;

function simpleHash(input: string): string {
  // Demo-only salted local hash (never store real passwords like this in production)
  let h = 2166136261;
  const salted = `arthly_demo::${input}`;
  for (let i = 0; i < salted.length; i++) {
    h ^= salted.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `h_${(h >>> 0).toString(16)}`;
}

function readLocalDB(): Record<string, LocalRecord> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore corrupted storage
  }
  const demo = createDemoAaravState();
  const seed: Record<string, LocalRecord> = {
    [demo.profile.email.toLowerCase()]: {
      passwordHash: simpleHash('arthly123'),
      state: demo,
    },
  };
  writeLocalDB(seed);
  return seed;
}

function writeLocalDB(db: Record<string, LocalRecord>) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

export async function getSessionAccount(): Promise<UserAccountState | null> {
  const email = localStorage.getItem(SESSION_KEY);
  if (!email) return null;
  const db = readLocalDB();
  return db[email.toLowerCase()]?.state ?? null;
}

export async function loginWithEmail(
  email: string,
  password: string
): Promise<{ account?: UserAccountState; error?: string }> {
  const norm = email.trim().toLowerCase();
  if (!norm || !norm.includes('@')) return { error: 'Enter a valid email address.' };
  if (password.length < 4) return { error: 'Password must be at least 4 characters.' };

  if (supabase) {
    const { error } = await supabase.auth.signInWithPassword({ email: norm, password });
    if (error) return { error: error.message };
  }

  const db = readLocalDB();
  const rec = db[norm];
  if (!rec) return { error: 'No account found for this email. Sign up to get started.' };
  if (rec.passwordHash !== simpleHash(password)) {
    return { error: 'Incorrect password. Demo account uses arthly123.' };
  }
  localStorage.setItem(SESSION_KEY, norm);
  return { account: rec.state };
}

export async function loginAsDemoAarav(): Promise<UserAccountState> {
  const db = readLocalDB();
  const key = 'aarav@arthly.demo';
  if (!db[key]) {
    db[key] = { passwordHash: simpleHash('arthly123'), state: createDemoAaravState() };
    writeLocalDB(db);
  }
  localStorage.setItem(SESSION_KEY, key);
  return db[key].state;
}

export async function signupWithEmail(
  name: string,
  email: string,
  password: string
): Promise<{ account?: UserAccountState; error?: string }> {
  const norm = email.trim().toLowerCase();
  if (name.trim().length < 2) return { error: 'Please enter your name.' };
  if (!norm.includes('@')) return { error: 'Enter a valid email address.' };
  if (password.length < 6) return { error: 'Password must be at least 6 characters.' };

  if (supabase) {
    const { error } = await supabase.auth.signUp({ email: norm, password });
    if (error) return { error: error.message };
  }

  const db = readLocalDB();
  if (db[norm]) return { error: 'An account with this email already exists. Try logging in.' };

  const base = createDemoAaravState();
  const fresh: UserAccountState = {
    profile: {
      ...base.profile,
      id: `user-${Date.now()}`,
      name: name.trim(),
      email: norm,
      onboardingCompleted: false,
      createdAt: new Date().toISOString(),
    },
    goals: [],
    miniGoals: base.miniGoals.map((m, idx) => ({
      ...m,
      savedAmount: idx === 0 ? 0 : 0,
      completed: false,
    })),
    selectedGoalId: '',
    activeGoalId: '',
  };

  db[norm] = { passwordHash: simpleHash(password), state: fresh };
  writeLocalDB(db);
  localStorage.setItem(SESSION_KEY, norm);
  return { account: fresh };
}

export async function saveAccountState(state: UserAccountState): Promise<void> {
  const norm = state.profile.email.toLowerCase();
  const db = readLocalDB();
  if (!db[norm]) return;
  db[norm] = { ...db[norm], state };
  writeLocalDB(db);

  if (supabase) {
    await supabase.from('profiles').upsert({
      id: state.profile.id,
      email: state.profile.email,
      name: state.profile.name,
      age: state.profile.age,
      city: state.profile.city,
      monthly_salary: state.profile.monthlySalary,
      current_savings: state.profile.currentSavings,
      monthly_capacity: state.profile.monthlyCapacity,
      risk_comfort: state.profile.riskComfort,
      assumptions: state.profile.assumptions,
      notifications: state.profile.notifications,
      privacy: state.profile.privacy,
      onboarding_completed: state.profile.onboardingCompleted,
    });
  }
}

export function logoutAccount(): void {
  localStorage.removeItem(SESSION_KEY);
  if (supabase) {
    void supabase.auth.signOut();
  }
}

export function resetDemoAccount(): UserAccountState {
  const demo = createDemoAaravState();
  const db = readLocalDB();
  db['aarav@arthly.demo'] = { passwordHash: simpleHash('arthly123'), state: demo };
  writeLocalDB(db);
  localStorage.setItem(SESSION_KEY, 'aarav@arthly.demo');
  return demo;
}

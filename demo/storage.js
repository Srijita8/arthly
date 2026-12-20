import { createDemoAaravState } from './seed.js';

const STORAGE_KEY = 'arthly_demo_accounts_v1';
const SESSION_KEY = 'arthly_demo_session_v1';

function hashDemo(str) {
  let h = 2166136261;
  const s = 'arthly_demo::' + str;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return 'h_' + (h >>> 0).toString(16);
}

function readDB() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  const demo = createDemoAaravState();
  const db = { [demo.profile.email.toLowerCase()]: { hash: hashDemo('arthly123'), state: demo } };
  writeDB(db);
  return db;
}

function writeDB(db) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

export function getSessionAccount() {
  const email = localStorage.getItem(SESSION_KEY);
  if (!email) return null;
  const db = readDB();
  return db[email.toLowerCase()]?.state || null;
}

export function loginAsDemo() {
  const db = readDB();
  const key = 'aarav@arthly.demo';
  if (!db[key]) {
    db[key] = { hash: hashDemo('arthly123'), state: createDemoAaravState() };
    writeDB(db);
  }
  localStorage.setItem(SESSION_KEY, key);
  return db[key].state;
}

export function loginWithEmail(email, password) {
  const norm = (email || '').trim().toLowerCase();
  if (!norm.includes('@')) return { error: 'Enter a valid email address.' };
  if ((password || '').length < 4) return { error: 'Password must be at least 4 characters.' };
  const db = readDB();
  const rec = db[norm];
  if (!rec) return { error: 'No account found for this email. Sign up to create one.' };
  if (rec.hash !== hashDemo(password)) return { error: 'Incorrect password. Demo account uses arthly123.' };
  localStorage.setItem(SESSION_KEY, norm);
  return { account: rec.state };
}

export function signupWithEmail(name, email, password) {
  const norm = (email || '').trim().toLowerCase();
  if ((name || '').trim().length < 2) return { error: 'Please enter your name.' };
  if (!norm.includes('@')) return { error: 'Enter a valid email address.' };
  if ((password || '').length < 6) return { error: 'Password must be at least 6 characters.' };
  const db = readDB();
  if (db[norm]) return { error: 'An account with this email already exists. Try logging in.' };
  const base = createDemoAaravState();
  const fresh = {
    profile: { ...base.profile, id: 'u-' + Date.now(), name: name.trim(), email: norm, onboardingCompleted: false },
    goals: [],
    miniGoals: base.miniGoals.map((m) => ({ ...m, savedAmount: 0, completed: false })),
    activeGoalId: '',
  };
  db[norm] = { hash: hashDemo(password), state: fresh };
  writeDB(db);
  localStorage.setItem(SESSION_KEY, norm);
  return { account: fresh };
}

export function saveAccountState(state) {
  const norm = state.profile.email.toLowerCase();
  const db = readDB();
  if (!db[norm]) return;
  db[norm].state = state;
  writeDB(db);
}

export function logoutAccount() {
  localStorage.removeItem(SESSION_KEY);
}

export function resetDemoAccount() {
  const demo = createDemoAaravState();
  const db = readDB();
  db['aarav@arthly.demo'] = { hash: hashDemo('arthly123'), state: demo };
  writeDB(db);
  localStorage.setItem(SESSION_KEY, 'aarav@arthly.demo');
  return demo;
}

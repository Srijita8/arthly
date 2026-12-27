import { createAaravAccountState, createDefaultAccountState } from './seed.js';

const STORAGE_KEY = 'arthly_demo_accounts_v2';
const SESSION_KEY = 'arthly_demo_session_v2';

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
    if (raw) {
      const parsed = JSON.parse(raw);
      let dirty = false;
      if (!parsed['demo@arthly.app']) {
        parsed['demo@arthly.app'] = { hash: hashDemo('arthly123'), state: createDefaultAccountState() };
        dirty = true;
      }
      if (!parsed['aarav@arthly.demo']) {
        parsed['aarav@arthly.demo'] = { hash: hashDemo('arthly123'), state: createAaravAccountState() };
        dirty = true;
      }
      if (dirty) writeDB(parsed);
      return parsed;
    }
  } catch { /* ignore */ }
  const demo = createDefaultAccountState();
  const aarav = createAaravAccountState();
  const db = {
    [demo.profile.email.toLowerCase()]: { hash: hashDemo('arthly123'), state: demo },
    [aarav.profile.email.toLowerCase()]: { hash: hashDemo('arthly123'), state: aarav },
  };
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
  const key = 'demo@arthly.app';
  if (!db[key]) {
    db[key] = { hash: hashDemo('arthly123'), state: createDefaultAccountState() };
    writeDB(db);
  }
  localStorage.setItem(SESSION_KEY, key);
  return db[key].state;
}

export function loginAsAaravDemo() {
  const db = readDB();
  const key = 'aarav@arthly.demo';
  if (!db[key]) {
    db[key] = { hash: hashDemo('arthly123'), state: createAaravAccountState() };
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
  const base = createDefaultAccountState();
  const fresh = {
    profile: { ...base.profile, id: 'u-' + Date.now(), name: name.trim(), email: norm, onboardingCompleted: false },
    goals: [],
    miniGoals: base.miniGoals.map((m) => ({ ...m, savedAmount: 0, completed: false })),
    selectedGoalId: '',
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
  const demo = createDefaultAccountState();
  const db = readDB();
  db['demo@arthly.app'] = { hash: hashDemo('arthly123'), state: demo };
  writeDB(db);
  localStorage.setItem(SESSION_KEY, 'demo@arthly.app');
  return demo;
}

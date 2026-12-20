-- Arthly Database Schema for Supabase (PostgreSQL)
-- Run this script in your Supabase SQL Editor when enabling live backend mode.

create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null,
  email text not null unique,
  age integer default 23 check (age >= 18 and age <= 80),
  city text not null default 'Indore',
  monthly_salary numeric(12, 2) not null default 35000,
  current_savings numeric(12, 2) not null default 40000,
  monthly_capacity numeric(12, 2) not null default 3000,
  risk_comfort text not null default 'balanced' check (risk_comfort in ('conservative', 'balanced', 'growth')),
  assumptions jsonb not null default '{"inflationRate":0.06,"safeReturn":0.07,"growthReturn":0.11,"emiInterestRate":0.12,"emiMonths":24,"emiDownPaymentPct":0.15}'::jsonb,
  notifications jsonb not null default '{"paceAlerts":true,"marketRiskAlerts":true,"glidepathReminders":true,"dealAlerts":true,"weeklyDigest":false}'::jsonb,
  privacy jsonb not null default '{"hideBalances":false,"analyticsOptIn":false,"showCityOffers":true}'::jsonb,
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  category text not null check (category in ('bike', 'laptop', 'vacation', 'wedding', 'education', 'custom')),
  current_price numeric(12, 2) not null check (current_price > 0),
  target_date date not null,
  existing_savings numeric(12, 2) not null default 0 check (existing_savings >= 0),
  monthly_contribution numeric(12, 2) not null default 0 check (monthly_contribution >= 0),
  inflation_rate numeric(5, 4) not null default 0.06,
  initial_safe_pct integer not null default 70 check (initial_safe_pct >= 0 and initial_safe_pct <= 100),
  monthly_safe_pct integer not null default 40 check (monthly_safe_pct >= 0 and monthly_safe_pct <= 100),
  applied_discount numeric(12, 2) not null default 0,
  applied_deal_id text,
  image_url text,
  emi_down_payment numeric(12, 2),
  emi_interest_rate numeric(5, 4),
  emi_months integer,
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.mini_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  target_amount numeric(12, 2) not null check (target_amount > 0),
  saved_amount numeric(12, 2) not null default 0 check (saved_amount >= 0),
  duration_label text not null,
  badge text not null,
  completed boolean not null default false,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security
alter table public.profiles enable row level security;
alter table public.goals enable row level security;
alter table public.mini_goals enable row level security;

create policy "Users manage own profile"
  on public.profiles for all using (auth.uid() = id) with check (auth.uid() = id);

create policy "Users manage own goals"
  on public.goals for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users manage own mini goals"
  on public.mini_goals for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

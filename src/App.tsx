import React, { useEffect, useMemo, useState } from 'react';
import type { Goal, NavRoute, ProductDeal, UserAccountState, UserProfile } from './types/arthly';
import {
  getSessionAccount,
  logoutAccount,
  resetDemoAccount,
  saveAccountState,
} from './lib/storage';
import {
  calculateEmiBreakdown,
  calculateGoalMetrics,
  calculateProbabilityScore,
} from './lib/finance';
import { Layout } from './components/Layout';
import { GoalModal } from './components/GoalModal';
import { AuthOnboarding } from './pages/AuthOnboarding';
import { Dashboard } from './pages/Dashboard';
import { GoalsPage } from './pages/GoalsPage';
import { AllocationPage } from './pages/AllocationPage';
import { ProtectorPage } from './pages/ProtectorPage';
import { DealsPage } from './pages/DealsPage';
import { SimulatorPage } from './pages/SimulatorPage';
import { ProfilePage } from './pages/ProfilePage';

export function App() {
  const [account, setAccount] = useState<UserAccountState | null>(null);
  const [ready, setReady] = useState(false);
  const [route, setRoute] = useState<NavRoute>('dashboard');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);

  useEffect(() => {
    getSessionAccount().then((acc) => {
      setAccount(acc);
      setReady(true);
    });
  }, []);

  const commit = (next: UserAccountState) => {
    setAccount(next);
    void saveAccountState(next);
  };

  const activeGoal = useMemo(() => {
    if (!account) return null;
    return account.goals.find((g) => g.id === account.activeGoalId) ?? account.goals[0] ?? null;
  }, [account]);

  const metrics = useMemo(() => {
    if (!account || !activeGoal) return null;
    return calculateGoalMetrics(activeGoal, account.profile.assumptions);
  }, [account, activeGoal]);

  const emi = useMemo(() => {
    if (!account || !activeGoal) return null;
    return calculateEmiBreakdown(activeGoal, account.profile.assumptions);
  }, [account, activeGoal]);

  const probability = useMemo(() => {
    if (!account || !activeGoal || !metrics) return null;
    return calculateProbabilityScore(activeGoal, metrics, account.profile);
  }, [account, activeGoal, metrics]);

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas text-sm font-semibold text-muted">
        Loading Arthly...
      </div>
    );
  }

  if (!account || !account.profile.onboardingCompleted) {
    return (
      <AuthOnboarding
        pendingAccount={account}
        onAuthenticated={(acc) => setAccount(acc)}
        onCompleteOnboarding={(acc) => commit(acc)}
      />
    );
  }

  const handleSaveGoal = (goal: Goal) => {
    const exists = account.goals.some((g) => g.id === goal.id);
    const goals = exists
      ? account.goals.map((g) => (g.id === goal.id ? goal : g))
      : [...account.goals, goal];
    commit({ ...account, goals, selectedGoalId: goal.id, activeGoalId: goal.id });
    setModalOpen(false);
    setEditingGoal(null);
  };

  const handleDeleteGoal = (id: string) => {
    const goals = account.goals.filter((g) => g.id !== id);
    const activeGoalId = goals.some((g) => g.id === account.activeGoalId)
      ? account.activeGoalId
      : goals[0]?.id ?? '';
    commit({ ...account, goals, selectedGoalId: activeGoalId, activeGoalId });
  };

  const handleApplyDeal = (deal: ProductDeal) => {
    if (!activeGoal) return;
    const isSame = activeGoal.appliedDealId === deal.id;
    const updatedGoal: Goal = {
      ...activeGoal,
      dealPrice: isSame ? activeGoal.currentPrice : deal.price,
      dealSource: deal.source,
      dealDiscount: isSame ? 0 : deal.discount,
      appliedDiscount: isSame ? 0 : deal.discount,
      appliedDealId: isSame ? null : deal.id,
    };
    commit({
      ...account,
      goals: account.goals.map((g) => (g.id === activeGoal.id ? updatedGoal : g)),
    });
  };

  const handleMiniGoalProgress = (id: string, delta: number) => {
    const miniGoals = account.miniGoals.map((mg) => {
      if (mg.id !== id) return mg;
      const savedAmount = Math.min(mg.targetAmount, mg.savedAmount + delta);
      const completed = savedAmount >= mg.targetAmount;
      return {
        ...mg,
        savedAmount,
        completed,
        message: completed ? 'Completed! Badge unlocked.' : mg.message,
      };
    });
    commit({ ...account, miniGoals });
  };

  const handleUpdateProfile = (profile: UserProfile) => {
    commit({ ...account, profile });
  };

  const handleToggleMask = () => {
    commit({
      ...account,
      profile: {
        ...account.profile,
        privacy: {
          ...account.profile.privacy,
          hideBalances: !account.profile.privacy.hideBalances,
        },
      },
    });
  };

  return (
    <Layout
      route={route}
      onNavigate={setRoute}
      profile={account.profile}
      onToggleMask={handleToggleMask}
      onLogout={() => {
        logoutAccount();
        setAccount(null);
        setRoute('dashboard');
      }}
    >
      {route === 'dashboard' && (
        <Dashboard
          profile={account.profile}
          goals={account.goals}
          activeGoal={activeGoal}
          metrics={metrics}
          emi={emi}
          probability={probability}
          miniGoals={account.miniGoals}
          onNavigate={setRoute}
          onOpenNewGoal={() => {
            setEditingGoal(null);
            setModalOpen(true);
          }}
          onSelectGoal={(id) => commit({ ...account, activeGoalId: id })}
          onAddMiniGoalProgress={handleMiniGoalProgress}
        />
      )}

      {route === 'goals' && (
        <GoalsPage
          goals={account.goals}
          activeGoalId={account.activeGoalId}
          assumptions={account.profile.assumptions}
          masked={account.profile.privacy.hideBalances}
          onSelectGoal={(id) => commit({ ...account, activeGoalId: id })}
          onOpenNewGoal={() => {
            setEditingGoal(null);
            setModalOpen(true);
          }}
          onEditGoal={(goal) => {
            setEditingGoal(goal);
            setModalOpen(true);
          }}
          onDeleteGoal={handleDeleteGoal}
          onUpdateGoal={handleSaveGoal}
        />
      )}

      {route === 'allocation' && (
        <AllocationPage
          goal={activeGoal}
          assumptions={account.profile.assumptions}
          masked={account.profile.privacy.hideBalances}
          onUpdateGoal={handleSaveGoal}
        />
      )}

      {route === 'protector' && (
        <ProtectorPage
          goal={activeGoal}
          assumptions={account.profile.assumptions}
          masked={account.profile.privacy.hideBalances}
          onUpdateGoal={handleSaveGoal}
          onNavigate={setRoute}
        />
      )}

      {route === 'deals' && (
        <DealsPage
          profile={account.profile}
          activeGoal={activeGoal}
          masked={account.profile.privacy.hideBalances}
          onApplyDeal={handleApplyDeal}
        />
      )}

      {route === 'simulator' && (
        <SimulatorPage
          profile={account.profile}
          goal={activeGoal}
          assumptions={account.profile.assumptions}
        />
      )}

      {route === 'profile' && (
        <ProfilePage
          profile={account.profile}
          goals={account.goals}
          onSaveProfile={handleUpdateProfile}
          onResetDemo={() => {
            const demo = resetDemoAccount();
            setAccount(demo);
            setRoute('dashboard');
          }}
        />
      )}

      {modalOpen && (
        <GoalModal
          initial={editingGoal}
          assumptions={account.profile.assumptions}
          onClose={() => {
            setModalOpen(false);
            setEditingGoal(null);
          }}
          onSave={handleSaveGoal}
        />
      )}
    </Layout>
  );
}

export default App;

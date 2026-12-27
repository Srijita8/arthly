// Arthly AI — Specialized 3-Agent Chatbot Engine
// Agents: Planner AI (Green), Protector AI (Blue), Deal Hunter AI (Orange)
// 100% context-aware: reads live selectedGoal, lump sum, monthly SIP, target months, future price, probability, and 3 deals.

import { icon } from './icons.js';
import {
  addMonthsIso, calculateEmiBreakdown, calculateGoalMetrics,
  calculateProbabilityScore, clamp, formatINR,
} from './finance.js';
import { getDealsForGoal } from './catalog.js';

export const AGENT_META = {
  planner: {
    id: 'planner',
    label: 'Planner',
    name: 'Planner AI',
    color: '#1E9E6A',
    softBg: '#EAF8F2',
    border: '#B7E7D2',
    avatarIcon: 'target',
    tagline: 'Builds & optimizes your savings plan',
    chips: [
      'How much should I save monthly?',
      'Why 70/30 allocation?',
      'What if I add ₹500 more?',
      'Can I buy 2 months early?',
      'EMI vs Arthly difference?',
    ],
  },
  protector: {
    id: 'protector',
    label: 'Protector',
    name: 'Protector AI',
    color: '#1D63DC',
    softBg: '#ECF3FE',
    border: '#C1D6FB',
    avatarIcon: 'shield',
    tagline: 'Guards your goal from shocks & inflation',
    chips: [
      'What if market falls 15%?',
      'What if market rises 25%?',
      'What if price increases 10%?',
      'I lost my job for 2 months',
      'I got a salary hike',
    ],
  },
  deals: {
    id: 'deals',
    label: 'Deal Hunter',
    name: 'Deal Hunter AI',
    color: '#E86F1F',
    softBg: '#FEF2E8',
    border: '#F9D3B4',
    avatarIcon: 'tag',
    tagline: 'Shrinks your purchase price with real-style offers',
    chips: [
      'Show best deal',
      'Compare all 3 deals',
      'How much SIP does this deal save?',
      'How does this beat EMI?',
      'Should I wait for a sale?',
    ],
  },
};

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function createChatState() {
  return {
    open: false,
    activeAgent: 'planner', // 'planner' | 'protector' | 'deals'
    input: '',
    // Separate chat history per agent tab (also tracked by goalId to show a subtle context badge)
    history: {
      planner: [],
      protector: [],
      deals: [],
    },
  };
}

function getContext(goal, profile) {
  if (!goal || !profile) return null;
  const masked = Boolean(profile.privacy?.hideBalances);
  const m = calculateGoalMetrics(goal, profile.assumptions);
  const emi = calculateEmiBreakdown(goal, profile.assumptions);
  const prob = calculateProbabilityScore(goal, m, profile);
  const deals = getDealsForGoal(goal);
  const bestDeal = deals[0] || null;
  const name = goal.name || goal.title || 'your goal';
  return { goal, profile, masked, name, m, emi, prob, deals, bestDeal };
}

function buildWelcomeMessage(agentId, ctx) {
  if (!ctx) {
    return {
      text: `Please select a goal first so I can give you exact numbers, simulations, and matched deals.`,
      actions: [{ label: 'Choose Goal', action: 'chat-nav', value: 'catalog', primary: true }],
    };
  }
  const { name, m, prob, bestDeal, masked, goal } = ctx;
  if (agentId === 'planner') {
    return {
      text: `Hi, I'm Planner AI. I will get you to your ${name} in ${m.monthsRemaining} months. You are currently at ${prob.score}% probability.`,
      actions: [
        { label: 'Increase SIP by ₹500', action: 'chat-sip-500' },
        { label: 'Extend by 2 months', action: 'chat-extend-2' },
      ],
    };
  }
  if (agentId === 'protector') {
    const statusLabel = goal.holidayMode ? 'Holiday Mode ON' : (prob.band === 'At Risk' ? 'Watchlist' : prob.band);
    return {
      text: `I'm Protector AI. I watch the market daily so your ${name} stays safe. Currently: ${statusLabel}.`,
      actions: [
        { label: goal.holidayMode ? 'Disable Holiday Mode' : 'Enable Holiday Mode', action: 'chat-holiday-toggle' },
        { label: `Auto-Protect: ${goal.autoProtect !== false ? 'ON' : 'OFF'}`, action: 'chat-autoprotect-toggle' },
        { label: 'Shift to Safe Mode', action: 'chat-safe-mode' },
      ],
    };
  }
  return {
    text: bestDeal
      ? `I'm Deal Hunter AI. I scan retailers to shrink your ${name} price. Best offer right now: ${bestDeal.source} at ${formatINR(bestDeal.price, masked)} (save ${formatINR(bestDeal.discount, masked)}).`
      : `I'm Deal Hunter AI. I track discounts to shrink the price of your ${name}.`,
    actions: bestDeal ? [
      {
        label: goal.appliedDealId === bestDeal.id ? 'Best Deal Applied ✓' : `Apply ${bestDeal.source} Deal`,
        action: 'chat-apply-best-deal',
        primary: goal.appliedDealId !== bestDeal.id,
      },
      { label: 'Open Deal Hunter', action: 'chat-nav', value: 'deals' },
    ] : [{ label: 'Open Deal Hunter', action: 'chat-nav', value: 'deals' }],
  };
}

// ==========================================
// INTELLIGENT CONTEXT-AWARE REPLY GENERATORS
// ==========================================
function replyPlanner(query, ctx) {
  const q = query.toLowerCase();
  const { goal, profile, masked, name, m, emi, prob, bestDeal } = ctx;
  const f = (n) => formatINR(n, masked);

  // Check if user asks to add ₹500 more
  if (q.includes('500') || q.includes('more')) {
    const boostedGoal = { ...goal, monthlyContribution: (goal.monthlyContribution || 0) + 500 };
    const bm = calculateGoalMetrics(boostedGoal, profile.assumptions);
    const bp = calculateProbabilityScore(boostedGoal, bm, profile);
    return {
      text: `Adding ₹500/month to your ${name} raises your SIP from ${f(goal.monthlyContribution)} → ${f(boostedGoal.monthlyContribution)}/mo.\n\n• Projected corpus: ${f(m.projectedCorpus)} → ${f(bm.projectedCorpus)} (+${f(bm.projectedCorpus - m.projectedCorpus)})\n• Probability: ${prob.score}% → ${bp.score}%\n• Target achieved by: ${bm.estimatedAchievementDate}\n\nCheapest options:\n1. Apply ${bestDeal?.source || 'best'} deal to save ${f(bestDeal?.discount || 0)} upfront (₹0 extra/mo)\n2. Add ₹500/mo SIP for faster buffer\n3. Extend by 2 months to lower monthly pressure`,
      actions: [
        { label: 'Increase SIP by ₹500', action: 'chat-sip-500', primary: true },
        { label: 'Extend by 2 months', action: 'chat-extend-2' },
      ],
    };
  }

  // Buy 2 months early
  if (q.includes('early') || q.includes('faster') || q.includes('2 month')) {
    const earlierMonths = Math.max(3, m.monthsRemaining - 2);
    const em = calculateGoalMetrics(goal, profile.assumptions, { monthsOverride: earlierMonths });
    const extraNeeded = Math.max(0, em.requiredMonthlySip - goal.monthlyContribution);
    return {
      text: `To buy your ${name} 2 months early (in ${earlierMonths} months instead of ${m.monthsRemaining}):\n\n• Adjusted future target: ${f(em.discountedTarget)}\n• Required monthly SIP: ${f(em.requiredMonthlySip)}/mo (${extraNeeded > 0 ? `+${f(extraNeeded)}/mo extra` : 'already covered!'})\n\nOptions (cheapest first):\n1. Apply ${bestDeal?.source || 'best'} deal (${f(bestDeal?.discount || 0)} off) first\n2. Boost SIP by ${f(extraNeeded || 500)}/mo to hit ${earlierMonths} months\n3. Keep ${m.monthsRemaining} months at ${f(goal.monthlyContribution)}/mo`,
      actions: [
        { label: 'Increase SIP by ₹500', action: 'chat-sip-500', primary: true },
        { label: 'Extend by 2 months', action: 'chat-extend-2' },
      ],
    };
  }

  // 70/30 allocation explanation
  if (q.includes('70/30') || q.includes('allocation') || q.includes('split') || q.includes('safe') || q.includes('growth')) {
    const safePct = goal.initialSafePct ?? 70;
    const growthPct = 100 - safePct;
    const initSafe = Math.round((goal.existingSavings * safePct) / 100);
    const initGrowth = goal.existingSavings - initSafe;
    return {
      text: `For your ${name} (${m.monthsRemaining} months away), we split your ${f(goal.existingSavings)} lump sum as ${safePct}% Safe (${f(initSafe)}) and ${growthPct}% Growth (${f(initGrowth)}).\n\n• Safe (liquid/debt ~${(profile.assumptions.safeReturn * 100).toFixed(0)}%): shields money you need soon.\n• Growth (index/flexi-cap ~${(profile.assumptions.growthReturn * 100).toFixed(0)}%): fights ${(m.inflationRate * 100).toFixed(0)}% inflation.\n• Monthly SIP split: ${goal.monthlySafePct}% Safe / ${100 - goal.monthlySafePct}% Growth (blended ~${(m.blendedReturn * 100).toFixed(1)}% p.a., not guaranteed).`,
      actions: [
        { label: 'Increase SIP by ₹500', action: 'chat-sip-500' },
        { label: 'Open Allocation Planner', action: 'chat-nav', value: 'allocation' },
      ],
    };
  }

  // EMI vs Arthly difference
  if (q.includes('emi') || q.includes('loan') || q.includes('difference')) {
    const netOutlay = Math.max(0, m.discountedTarget - Math.max(0, m.estimatedReturns));
    const saved = Math.max(0, emi.totalRepayment - netOutlay);
    return {
      text: `EMI vs Arthly for your ${name} (${f(goal.currentPrice)} today):\n\n• Traditional EMI (${emi.tenureMonths} mo @ ${(emi.interestRate * 100).toFixed(1)}%): ${f(emi.totalRepayment)} total (${f(emi.totalInterest)} extra interest paid).\n• Arthly Save First: ${f(m.projectedCorpus)} projected corpus, ${f(0)} loan interest.\n• Net estimated advantage: ${f(saved)} saved (deposits ${f(m.totalInvested)} are separate from est. returns ${f(m.estimatedReturns)}, which are not guaranteed).`,
      actions: [
        { label: 'Open EMI Comparison', action: 'chat-nav', value: 'goals' },
        { label: 'Increase SIP by ₹500', action: 'chat-sip-500' },
      ],
    };
  }

  // Default / "How much should I save monthly?"
  const gapAmt = Math.round(m.gap);
  const perMonthFix = gapAmt > 0 ? Math.ceil(gapAmt / Math.max(1, m.monthsRemaining)) : 0;
  const dealNote = bestDeal && goal.appliedDealId !== bestDeal.id
    ? ` apply the ${bestDeal.source} deal (-${f(bestDeal.discount)})`
    : ' keep your applied deal active';
  const boostGoal = { ...goal, monthlyContribution: (goal.monthlyContribution || 0) + (perMonthFix || 500) };
  const boostProb = calculateProbabilityScore(boostGoal, calculateGoalMetrics(boostGoal, profile.assumptions), profile);

  return {
    text: `For your ${name} (${f(goal.currentPrice)} today, ${f(m.discountedTarget)} in ${m.monthsRemaining} months), with ${f(goal.existingSavings)} lump sum + ${f(goal.monthlyContribution)}/month, your projected corpus will be ${f(m.projectedCorpus)}.\n\n${gapAmt > 0 ? `Gap is ${f(gapAmt)}. Add ${f(perMonthFix)}/month OR${dealNote} to close it. Probability: ${prob.score}% → ${boostProb.score}%.` : `You're ahead with a ${f(Math.abs(gapAmt))} buffer! Probability: ${prob.score}% (${prob.band}).`}\n\nBest options (cheapest first):\n1. Apply ${bestDeal?.source || 'best'} deal (${f(bestDeal?.discount || 0)} off — ₹0 extra/mo)\n2. Extend timeline by 2 months\n3. Increase SIP by ₹500/month`,
    actions: [
      { label: 'Increase SIP by ₹500', action: 'chat-sip-500', primary: gapAmt > 0 },
      { label: 'Extend by 2 months', action: 'chat-extend-2' },
    ],
  };
}

function replyProtector(query, ctx) {
  const q = query.toLowerCase();
  const { goal, profile, masked, name, m, prob } = ctx;
  const f = (n) => formatINR(n, masked);

  if (q.includes('15') || q.includes('fall') || q.includes('crash') || q.includes('drop')) {
    const sm = calculateGoalMetrics(goal, profile.assumptions, { growthShockPct: -15 });
    const sp = calculateProbabilityScore(goal, sm, profile, { marketShockPct: -15 });
    const shockMonth = Math.max(2, Math.floor(m.monthsRemaining * 0.5));
    return {
      text: `Market -15% in Month ${shockMonth} for your ${name}:\n\nYour growth bucket drops temporarily (${f(m.projectedCorpus)} → ${f(sm.projectedCorpus)}), but your ongoing ${f(goal.monthlyContribution)}/mo SIP buys cheaper units. Your probability shifts ${prob.score}% → ${sp.score}% before recovering as contributions continue.\n\nMy action: Do nothing, do NOT pause SIP. I will shift to debt in the last 6 months to lock your goal.`,
      actions: [
        { label: `Auto-Protect: ${goal.autoProtect !== false ? 'ON' : 'OFF'}`, action: 'chat-autoprotect-toggle', primary: true },
        { label: 'Shift to Safe Mode', action: 'chat-safe-mode' },
      ],
    };
  }

  if (q.includes('25') || q.includes('rise') || q.includes('rally') || q.includes('boom')) {
    const sm = calculateGoalMetrics(goal, profile.assumptions, { growthShockPct: 25 });
    const sp = calculateProbabilityScore(goal, sm, profile, { marketShockPct: 25 });
    return {
      text: `Market +25% rally simulation for your ${name}:\n\n• Projected corpus: ${f(m.projectedCorpus)} → ${f(sm.projectedCorpus)} (+${f(sm.projectedCorpus - m.projectedCorpus)})\n• Probability: ${prob.score}% → ${sp.score}%\n\nMy advice: Don't celebrate early — equity rallies can reverse. Lock part of the gains into Safe liquid/debt funds once you reach 90% of your ${f(m.discountedTarget)} target.`,
      actions: [
        { label: 'Shift to Safe Mode', action: 'chat-safe-mode', primary: true },
        { label: `Auto-Protect: ${goal.autoProtect !== false ? 'ON' : 'OFF'}`, action: 'chat-autoprotect-toggle' },
      ],
    };
  }

  if (q.includes('10%') || q.includes('inflation') || q.includes('price')) {
    const sm = calculateGoalMetrics(goal, profile.assumptions, { inflationRate: 0.1 });
    const sp = calculateProbabilityScore(goal, sm, profile, { inflationRate: 0.1 });
    const extraTarget = sm.discountedTarget - m.discountedTarget;
    return {
      text: `If ${name} price inflation jumps to 10% p.a.:\n\n• Future target rises: ${f(m.discountedTarget)} → ${f(sm.discountedTarget)} (+${f(extraTarget)})\n• Required SIP rises to ${f(sm.requiredMonthlySip)}/mo\n• Probability moves: ${prob.score}% → ${sp.score}%\n\nHow to protect it: Use Deal Hunter AI to cut upfront price, or nudge your SIP up by ₹500/mo.`,
      actions: [
        { label: 'Increase SIP by ₹500', action: 'chat-sip-500', primary: true },
        { label: 'Open Deal Hunter', action: 'chat-nav', value: 'deals' },
      ],
    };
  }

  if (q.includes('job') || q.includes('lost') || q.includes('pause') || q.includes('income')) {
    const sm = calculateGoalMetrics(goal, profile.assumptions, { incomePauseMonths: 2 });
    const sp = calculateProbabilityScore(goal, sm, profile);
    return {
      text: `I've got you covered. If you pause SIP for 2 months on your ${name}:\n\n• Existing ${f(goal.existingSavings)} stays invested & compounding\n• Projected corpus shifts: ${f(m.projectedCorpus)} → ${f(sm.projectedCorpus)}\n• Probability: ${prob.score}% → ${sp.score}%\n• Suggested move: Enable Holiday Mode to pause deposits without penalties or quitting your goal.`,
      actions: [
        { label: goal.holidayMode ? 'Disable Holiday Mode' : 'Enable Holiday Mode', action: 'chat-holiday-toggle', primary: true },
        { label: 'Shift to Safe Mode', action: 'chat-safe-mode' },
      ],
    };
  }

  if (q.includes('hike') || q.includes('salary') || q.includes('bonus') || q.includes('raise')) {
    const boosted = { ...goal, monthlyContribution: (goal.monthlyContribution || 0) + 1000 };
    const sm = calculateGoalMetrics(boosted, profile.assumptions);
    const sp = calculateProbabilityScore(boosted, sm, profile);
    return {
      text: `Congrats on the salary hike! Directing just ₹1,000/mo extra to your ${name}:\n\n• Corpus jumps: ${f(m.projectedCorpus)} → ${f(sm.projectedCorpus)}\n• Probability: ${prob.score}% → ${sp.score}%\n• Finish line moves closer: ${sm.estimatedAchievementDate}\n\nKeep lifestyle inflation low and automate your top-up right after payday.`,
      actions: [
        { label: 'Increase SIP by ₹500', action: 'chat-sip-500', primary: true },
        { label: `Auto-Protect: ${goal.autoProtect !== false ? 'ON' : 'OFF'}`, action: 'chat-autoprotect-toggle' },
      ],
    };
  }

  return {
    text: `Protector AI status for your ${name}: ${goal.holidayMode ? 'Holiday Mode active (SIP paused safely)' : prob.band}.\n\n• Horizon: ${m.monthsRemaining} months left\n• Equity exposure: ${100 - goal.monthlySafePct}% Growth\n• Glidepath: ${m.monthsRemaining <= 6 ? 'Active now — shifting to liquid/debt' : 'Starts automatically at 6 months out'}\n\nTap any scenario below to stress-test your ${name} plan.`,
    actions: [
      { label: goal.holidayMode ? 'Disable Holiday Mode' : 'Enable Holiday Mode', action: 'chat-holiday-toggle' },
      { label: `Auto-Protect: ${goal.autoProtect !== false ? 'ON' : 'OFF'}`, action: 'chat-autoprotect-toggle' },
      { label: 'Shift to Safe Mode', action: 'chat-safe-mode' },
    ],
  };
}

function replyDeals(query, ctx) {
  const q = query.toLowerCase();
  const { goal, profile, masked, name, m, emi, deals, bestDeal } = ctx;
  const f = (n) => formatINR(n, masked);

  if (!bestDeal) {
    return {
      text: `I don't see simulated deals for ${name} yet. Check Deal Hunter to browse alternatives.`,
      actions: [{ label: 'Open Deal Hunter', action: 'chat-nav', value: 'deals' }],
    };
  }

  if (q.includes('compare') || q.includes('all 3') || q.includes('list')) {
    const lines = deals
      .map((d, i) => `${i + 1}. ${d.source}: ${f(d.price)} (save ${f(d.discount)}, -${d.discountPct}%)${d.isBest ? ' — BEST DEAL' : ''}`)
      .join('\n');
    return {
      text: `All 3 deals Deal Hunter AI found for ${name} (MRP ${f(goal.currentPrice)}):\n\n${lines}\n\nNote: These are simulated mock quotes for demonstration.`,
      actions: [
        {
          label: goal.appliedDealId === bestDeal.id ? 'Best Deal Applied ✓' : `Apply ${bestDeal.source} (${f(bestDeal.price)})`,
          action: 'chat-apply-best-deal',
          primary: goal.appliedDealId !== bestDeal.id,
        },
        { label: 'Open Deal Hunter', action: 'chat-nav', value: 'deals' },
      ],
    };
  }

  if (q.includes('sip') || q.includes('monthly') || q.includes('save')) {
    const discountedGoal = { ...goal, appliedDealId: bestDeal.id, appliedDiscount: bestDeal.discount, dealDiscount: bestDeal.discount, dealPrice: bestDeal.price };
    const dm = calculateGoalMetrics(discountedGoal, profile.assumptions);
    const sipSaved = Math.max(0, m.requiredMonthlySip - dm.requiredMonthlySip);
    return {
      text: `Applying the ${bestDeal.source} deal on your ${name} shrinks your target right away:\n\n• Effective price: ${f(goal.currentPrice)} → ${f(bestDeal.price)} (-${f(bestDeal.discount)})\n• Future target (${(m.inflationRate * 100).toFixed(0)}% infl.): ${f(m.discountedTarget)} → ${f(dm.discountedTarget)}\n• Required SIP: ${f(m.requiredMonthlySip)} → ${f(dm.requiredMonthlySip)}/mo (saves ${f(sipSaved)}/mo!)`,
      actions: [
        {
          label: goal.appliedDealId === bestDeal.id ? 'Best Deal Applied ✓' : `Apply ${bestDeal.source} Deal`,
          action: 'chat-apply-best-deal',
          primary: goal.appliedDealId !== bestDeal.id,
        },
      ],
    };
  }

  if (q.includes('emi')) {
    const totalBenefit = bestDeal.discount + emi.totalInterest;
    return {
      text: `Why paying full cash with ${bestDeal.source} crushes EMI for ${name}:\n\n• Dealer/cash discount: ${f(bestDeal.discount)} saved\n• Loan interest avoided: ${f(emi.totalInterest)} saved\n• Combined upfront + interest win: ${f(totalBenefit)} before market returns!`,
      actions: [
        {
          label: goal.appliedDealId === bestDeal.id ? 'Best Deal Applied ✓' : `Apply ${bestDeal.source} Deal`,
          action: 'chat-apply-best-deal',
          primary: goal.appliedDealId !== bestDeal.id,
        },
        { label: 'View EMI Comparison', action: 'chat-nav', value: 'goals' },
      ],
    };
  }

  if (q.includes('wait') || q.includes('sale') || q.includes('festival')) {
    return {
      text: `Should you wait for a bigger sale on ${name}?\n\nWith Arthly, you're already building cash — so you have negotiating leverage when festive sales hit! Keep your SIP running at ${f(goal.monthlyContribution)}/mo, lock in the ${bestDeal.source} benchmark (${f(bestDeal.price)}, -${bestDeal.discountPct}%) as your planning price, and buy only when you hit 100% funded.`,
      actions: [
        { label: goal.appliedDealId === bestDeal.id ? 'Best Deal Applied ✓' : 'Apply Best Deal', action: 'chat-apply-best-deal', primary: goal.appliedDealId !== bestDeal.id },
        { label: 'Open Deal Hunter', action: 'chat-nav', value: 'deals' },
      ],
    };
  }

  // Default: Show best deal
  return {
    text: `Best deal right now for your ${name}:\n\n• Retailer: ${bestDeal.source}\n• Offer Price: ${f(bestDeal.price)} (MRP ${f(bestDeal.mrp)})\n• Instant Savings: ${f(bestDeal.discount)} (${bestDeal.discountPct}% off)\n• Highlight: ${bestDeal.note}`,
    actions: [
      {
        label: goal.appliedDealId === bestDeal.id ? 'Best Deal Applied ✓' : `Apply ${bestDeal.source} Deal`,
        action: 'chat-apply-best-deal',
        primary: goal.appliedDealId !== bestDeal.id,
      },
      { label: 'Open Deal Hunter', action: 'chat-nav', value: 'deals' },
    ],
  };
}

export function generateAgentReply(agentId, text, goal, profile) {
  const ctx = getContext(goal, profile);
  if (!ctx) {
    return {
      text: `I don't see an active goal yet! Pick any product from the Arthly catalog and I'll calculate exact numbers for you.`,
      actions: [{ label: 'Choose Goal', action: 'chat-nav', value: 'catalog', primary: true }],
    };
  }
  if (agentId === 'planner') return replyPlanner(text, ctx);
  if (agentId === 'protector') return replyProtector(text, ctx);
  return replyDeals(text, ctx);
}

// ==========================================
// RENDER FLOATING BUTTON + CHAT PANEL
// ==========================================
export function renderChatbot(chat, goal, profile) {
  const agent = AGENT_META[chat.activeAgent] || AGENT_META.planner;
  const ctx = getContext(goal, profile);
  const welcome = buildWelcomeMessage(agent.id, ctx);
  const history = chat.history[agent.id] || [];

  const fabHtml = `
    <button type="button" class="ai-fab ${chat.open ? 'hidden' : ''}" data-action="chat-toggle" aria-label="Ask Arthly AI">
      <span class="ai-fab-ico">${icon('sparkles', 18)}</span>
      <span>Ask Arthly AI</span>
    </button>`;

  if (!chat.open) return fabHtml;

  const protectorStatusCard = agent.id === 'protector' && ctx ? `
    <div class="ai-status-card" style="background:${agent.softBg};border-color:${agent.border};">
      <div class="ai-status-row">
        <div><span>Market Risk</span><strong style="color:${agent.color};">${ctx.m.monthsRemaining <= 9 ? 'Elevated' : 'Medium'}</strong></div>
        <div><span>Glidepath</span><strong>${ctx.m.monthsRemaining <= 6 ? 'Active Now' : 'Starts in 6 mo'}</strong></div>
        <div><span>Last Rebalance</span><strong>${formatINR(Math.round((ctx.goal.existingSavings || 0) * 0.2), ctx.masked)} → debt</strong></div>
      </div>
      <div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap;">
        <span class="ai-mini-pill" style="background:#fff;color:${ctx.goal.holidayMode ? '#d63657' : agent.color};">Holiday Mode: ${ctx.goal.holidayMode ? 'ON' : 'OFF'}</span>
        <span class="ai-mini-pill" style="background:#fff;color:${ctx.goal.autoProtect !== false ? '#1E9E6A' : '#5F6E78'};">Auto-Protect: ${ctx.goal.autoProtect !== false ? 'ON' : 'OFF'}</span>
      </div>
    </div>` : '';

  const dealsStatusCard = agent.id === 'deals' && ctx && ctx.bestDeal ? `
    <div class="ai-status-card" style="background:${agent.softBg};border-color:${agent.border};">
      <div class="flex items-center justify-between gap-2">
        <div>
          <div style="font-size:10px;font-weight:800;text-transform:uppercase;color:${agent.color};">Best Deal for ${esc(ctx.name)}</div>
          <div style="font-size:15px;font-weight:800;color:#36454F;margin-top:2px;">${esc(ctx.bestDeal.source)} · ${formatINR(ctx.bestDeal.price, ctx.masked)}</div>
        </div>
        <span class="ai-mini-pill" style="background:${agent.color};color:#fff;">Save ${formatINR(ctx.bestDeal.discount, ctx.masked)}</span>
      </div>
    </div>` : '';

  const renderMsgActions = (actions) => {
    if (!actions || !actions.length) return '';
    return `<div class="ai-msg-actions">${actions.map((act) => `
      <button type="button" class="ai-act-btn ${act.primary ? 'primary' : ''}"
        style="${act.primary ? `background:${agent.color};border-color:${agent.color};color:#fff;` : `color:${agent.color};border-color:${agent.border};`}"
        data-action="${act.action}" ${act.value ? `data-value="${esc(act.value)}"` : ''}>
        ${esc(act.label)}
      </button>`).join('')}</div>`;
  };

  return `
  ${fabHtml}
  <div class="ai-backdrop" data-action="chat-close"></div>
  <aside class="ai-panel" role="dialog" aria-label="Arthly AI - Your Goal Engine">
    <!-- Header -->
    <div class="ai-header">
      <div class="flex items-center gap-2 min-w-0">
        <div class="ai-brand-dot" style="background:${agent.color};">${icon(agent.avatarIcon, 17)}</div>
        <div class="min-w-0">
          <div class="ai-header-title">Arthly AI - Your Goal Engine</div>
          <div class="ai-header-sub truncate">${ctx ? `Goal: ${esc(ctx.name)} · ${formatINR(ctx.m.effectiveNowPrice, ctx.masked)}` : 'No goal selected yet'}</div>
        </div>
      </div>
      <button type="button" class="btn-icon" style="width:32px;height:32px;box-shadow:none;background:var(--surface-soft);" data-action="chat-close" aria-label="Close chat">${icon('x', 16)}</button>
    </div>

    <!-- 3 Agent Tabs -->
    <div class="ai-tabs" role="tablist">
      ${Object.values(AGENT_META).map((ag) => {
        const active = ag.id === agent.id;
        return `<button type="button" class="ai-tab ${active ? 'active' : ''}"
          style="${active ? `background:${ag.color};color:#fff;border-color:${ag.color};` : `color:${ag.color};`}"
          data-action="chat-agent" data-agent="${ag.id}">
          ${icon(ag.avatarIcon, 13)} <span>${ag.label}</span>
        </button>`;
      }).join('')}
    </div>

    ${protectorStatusCard}
    ${dealsStatusCard}

    <!-- Messages -->
    <div class="ai-messages" id="ai-messages-scroll">
      <!-- Live context welcome message -->
      <div class="ai-msg bot">
        <div class="ai-avatar" style="background:${agent.softBg};color:${agent.color};border-color:${agent.border};">${icon(agent.avatarIcon, 14)}</div>
        <div class="ai-bubble bot">
          <div class="ai-agent-label" style="color:${agent.color};">${agent.name} · ${agent.tagline}</div>
          <div class="ai-text">${esc(welcome.text)}</div>
          ${renderMsgActions(welcome.actions)}
        </div>
      </div>

      ${history.map((msg) => msg.role === 'user' ? `
        <div class="ai-msg user">
          <div class="ai-bubble user">${esc(msg.text)}</div>
        </div>` : `
        <div class="ai-msg bot">
          <div class="ai-avatar" style="background:${agent.softBg};color:${agent.color};border-color:${agent.border};">${icon(agent.avatarIcon, 14)}</div>
          <div class="ai-bubble bot">
            <div class="ai-agent-label" style="color:${agent.color};">${agent.name}</div>
            <div class="ai-text">${esc(msg.text)}</div>
            ${renderMsgActions(msg.actions)}
          </div>
        </div>`).join('')}
    </div>

    <!-- Quick Action Chips -->
    <div class="ai-chips">
      ${agent.chips.map((c) => `
        <button type="button" class="ai-chip" data-action="chat-chip" data-text="${esc(c)}"
          style="--chip-accent:${agent.color};">${esc(c)}</button>`).join('')}
    </div>

    <!-- Input Bar -->
    <form id="ai-chat-form" class="ai-input-row">
      <input id="ai-chat-input" class="ai-input" type="text" value="${esc(chat.input)}"
        placeholder="Ask ${agent.name} about ${ctx ? esc(ctx.name) : 'your goal'}..." autocomplete="off" />
      <button type="submit" class="ai-send-btn" style="background:${agent.color};" aria-label="Send message">
        ${icon('arrowRight', 17)}
      </button>
    </form>
  </aside>`;
}

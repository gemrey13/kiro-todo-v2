import { ExpenseStore } from './store';
import { XP_PER_EXPENSE, XP_DAILY_BONUS, XP_STREAK_MILESTONES, ACHIEVEMENTS } from './constants';
import { AchievementDefinition } from './types';

/**
 * Called after every expense is logged.
 * Evaluates: XP award, streak update, weekly/monthly XP recording, achievements.
 * Returns the total XP earned for this event (for toast display).
 */
export function processExpenseEvent(store: ExpenseStore, expenseDate: string): {
  xpEarned: number;
  newAchievements: AchievementDefinition[];
  leveledUp: boolean;
  newLevel: number;
} {
  let totalXP = 0;
  const previousLevel = store.gamification.level;

  // 1. Award base XP for logging an expense
  totalXP += XP_PER_EXPENSE;

  // 2. Update streak
  const dateStr = expenseDate.split('T')[0];
  const previousStreak = store.gamification.currentStreak;
  const wasAlreadyLoggedToday = store.gamification.lastLogDate === dateStr;

  store.updateStreak(expenseDate);

  // 3. Daily bonus - only award once per day
  if (!wasAlreadyLoggedToday) {
    totalXP += XP_DAILY_BONUS;
  }

  // 4. Streak milestone bonus
  const newStreak = store.gamification.currentStreak;
  if (newStreak > previousStreak && XP_STREAK_MILESTONES[newStreak]) {
    totalXP += XP_STREAK_MILESTONES[newStreak];
  }

  // 5. Award XP
  if (totalXP > 0) {
    store.awardXP(totalXP);
  }

  // 6. Record weekly/monthly XP
  if (totalXP > 0) {
    const weekStart = getWeekStart(new Date(dateStr));
    const monthStart = getMonthStart(new Date(dateStr));
    store.recordWeeklyXP(weekStart, totalXP);
    store.recordMonthlyXP(monthStart, totalXP);
  }

  // 7. Evaluate achievements
  const newAchievements = evaluateAchievements(store);

  // Award XP for unlocked achievements
  let achievementXP = 0;
  newAchievements.forEach((a) => {
    achievementXP += a.xpReward;
  });
  if (achievementXP > 0) {
    store.awardXP(achievementXP);
    totalXP += achievementXP;
    // Record achievement XP too
    const weekStart = getWeekStart(new Date(dateStr));
    const monthStart = getMonthStart(new Date(dateStr));
    store.recordWeeklyXP(weekStart, achievementXP);
    store.recordMonthlyXP(monthStart, achievementXP);
  }

  const newLevel = store.gamification.level;

  return {
    xpEarned: totalXP,
    newAchievements,
    leveledUp: newLevel > previousLevel,
    newLevel,
  };
}

/**
 * Get the ISO string for the Monday of the week containing the given date.
 */
function getWeekStart(date: Date): string {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Monday
  d.setDate(diff);
  return d.toISOString().split('T')[0];
}

/**
 * Get the ISO string for the first of the month.
 */
function getMonthStart(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-01`;
}

/**
 * Evaluate all achievements and unlock any that are newly completed.
 * Returns array of newly unlocked achievements.
 */
function evaluateAchievements(store: ExpenseStore): AchievementDefinition[] {
  const newlyUnlocked: AchievementDefinition[] = [];
  const { gamification, expenses, categories } = store;

  for (const achievement of ACHIEVEMENTS) {
    const progress = gamification.achievements[achievement.id];
    if (!progress || progress.unlocked) continue;

    const result = checkAchievementCondition(achievement, store);

    // Update progress
    if (result.progress !== progress.progress) {
      store.updateAchievementProgress(achievement.id, result.progress);
    }

    // Check if unlocked
    if (result.unlocked && !progress.unlocked) {
      store.unlockAchievement(achievement.id);
      newlyUnlocked.push(achievement);
    }
  }

  return newlyUnlocked;
}

/**
 * Check a single achievement's condition against current state.
 */
function checkAchievementCondition(
  achievement: AchievementDefinition,
  store: ExpenseStore
): { progress: number; unlocked: boolean } {
  const { gamification, expenses, categories } = store;

  switch (achievement.id) {
    // Streak achievements
    case 'streak_3':
      return { progress: Math.min(gamification.currentStreak, 3), unlocked: gamification.currentStreak >= 3 };
    case 'streak_7':
      return { progress: Math.min(gamification.currentStreak, 7), unlocked: gamification.currentStreak >= 7 };
    case 'streak_14':
      return { progress: Math.min(gamification.currentStreak, 14), unlocked: gamification.currentStreak >= 14 };
    case 'streak_30':
      return { progress: Math.min(gamification.currentStreak, 30), unlocked: gamification.currentStreak >= 30 };
    case 'streak_60':
      return { progress: Math.min(gamification.currentStreak, 60), unlocked: gamification.currentStreak >= 60 };
    case 'streak_100':
      return { progress: Math.min(gamification.currentStreak, 100), unlocked: gamification.currentStreak >= 100 };

    // Volume achievements
    case 'first_expense':
      return { progress: Math.min(expenses.length, 1), unlocked: expenses.length >= 1 };
    case 'expenses_10':
      return { progress: Math.min(expenses.length, 10), unlocked: expenses.length >= 10 };
    case 'expenses_50':
      return { progress: Math.min(expenses.length, 50), unlocked: expenses.length >= 50 };
    case 'expenses_100':
      return { progress: Math.min(expenses.length, 100), unlocked: expenses.length >= 100 };
    case 'expenses_500':
      return { progress: Math.min(expenses.length, 500), unlocked: expenses.length >= 500 };

    // Savings achievements
    case 'under_budget': {
      // Check if any budget category is under budget at month end (simplified: check current month)
      const now = new Date();
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
      const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
      const { budgets } = store;

      let anyUnderBudget = false;
      for (const budget of budgets) {
        const spent = expenses
          .filter((e) => {
            const d = new Date(e.date);
            return e.categoryId === budget.categoryId && d >= monthStart && d <= monthEnd;
          })
          .reduce((sum, e) => sum + e.amount, 0);
        if (spent <= budget.monthlyLimit && spent > 0) {
          anyUnderBudget = true;
          break;
        }
      }
      return { progress: anyUnderBudget ? 1 : 0, unlocked: anyUnderBudget };
    }

    case 'all_under_budget': {
      const now2 = new Date();
      const monthStart2 = new Date(now2.getFullYear(), now2.getMonth(), 1);
      const monthEnd2 = new Date(now2.getFullYear(), now2.getMonth() + 1, 0, 23, 59, 59);
      const { budgets: budgets2 } = store;

      if (budgets2.length === 0) return { progress: 0, unlocked: false };

      let allUnder = true;
      for (const budget of budgets2) {
        const spent = expenses
          .filter((e) => {
            const d = new Date(e.date);
            return e.categoryId === budget.categoryId && d >= monthStart2 && d <= monthEnd2;
          })
          .reduce((sum, e) => sum + e.amount, 0);
        if (spent > budget.monthlyLimit) {
          allUnder = false;
          break;
        }
      }
      return { progress: allUnder ? 1 : 0, unlocked: allUnder && budgets2.length > 0 };
    }

    case 'no_spend_day': {
      // Check if there's any day in streak history without expenses the day before
      // Simplified: if user has logged at least 2 days and there was a gap day between
      const history = gamification.streakHistory;
      if (history.length < 2) return { progress: 0, unlocked: false };
      // Actually, a no-spend day means a day passed with no expenses. Check if yesterday had none
      const today = new Date().toISOString().split('T')[0];
      const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
      const hadExpenseYesterday = expenses.some((e) => e.date.split('T')[0] === yesterday);
      return { progress: hadExpenseYesterday ? 0 : 1, unlocked: !hadExpenseYesterday && history.length > 0 };
    }

    case 'spend_less': {
      // Spent 20% less than last month
      const now3 = new Date();
      const thisMonthStart = new Date(now3.getFullYear(), now3.getMonth(), 1);
      const thisMonthEnd = new Date(now3.getFullYear(), now3.getMonth() + 1, 0, 23, 59, 59);
      const lastMonthStart = new Date(now3.getFullYear(), now3.getMonth() - 1, 1);
      const lastMonthEnd = new Date(now3.getFullYear(), now3.getMonth(), 0, 23, 59, 59);

      const thisMonthTotal = expenses
        .filter((e) => { const d = new Date(e.date); return d >= thisMonthStart && d <= thisMonthEnd; })
        .reduce((sum, e) => sum + e.amount, 0);
      const lastMonthTotal = expenses
        .filter((e) => { const d = new Date(e.date); return d >= lastMonthStart && d <= lastMonthEnd; })
        .reduce((sum, e) => sum + e.amount, 0);

      if (lastMonthTotal === 0) return { progress: 0, unlocked: false };
      const isLess = thisMonthTotal <= lastMonthTotal * 0.8;
      return { progress: isLess ? 1 : 0, unlocked: isLess };
    }

    // Fun achievements
    case 'category_explorer': {
      const uniqueCategories = new Set(expenses.map((e) => e.categoryId));
      const count = Math.min(uniqueCategories.size, 10);
      return { progress: count, unlocked: uniqueCategories.size >= 10 };
    }

    case 'early_bird': {
      const hasEarly = expenses.some((e) => {
        const hour = new Date(e.createdAt).getHours();
        return hour < 7;
      });
      return { progress: hasEarly ? 1 : 0, unlocked: hasEarly };
    }

    case 'night_owl': {
      const hasLate = expenses.some((e) => {
        const hour = new Date(e.createdAt).getHours();
        return hour >= 23;
      });
      return { progress: hasLate ? 1 : 0, unlocked: hasLate };
    }

    case 'big_spender': {
      const hasBig = expenses.some((e) => e.amount >= 10000);
      return { progress: hasBig ? 1 : 0, unlocked: hasBig };
    }

    case 'penny_pincher': {
      const hasTiny = expenses.some((e) => e.amount < 10 && e.amount > 0);
      return { progress: hasTiny ? 1 : 0, unlocked: hasTiny };
    }

    case 'weekend_warrior': {
      // Log expenses on 4 consecutive weekends
      const weekendDates = expenses
        .map((e) => new Date(e.date))
        .filter((d) => d.getDay() === 0 || d.getDay() === 6)
        .map((d) => d.toISOString().split('T')[0]);
      const uniqueWeekends = new Set<string>();
      weekendDates.forEach((d) => {
        const date = new Date(d);
        // Get the Saturday of that weekend
        const sat = new Date(date);
        if (sat.getDay() === 0) sat.setDate(sat.getDate() - 1);
        uniqueWeekends.add(sat.toISOString().split('T')[0]);
      });
      const count2 = Math.min(uniqueWeekends.size, 4);
      return { progress: count2, unlocked: uniqueWeekends.size >= 4 };
    }

    default:
      return { progress: 0, unlocked: false };
  }
}

/**
 * Calculate level from XP amount.
 */
export function getLevelFromXP(xp: number): { level: number; title: string; xpRequired: number } {
  const { LEVEL_THRESHOLDS } = require('./constants');
  let result = LEVEL_THRESHOLDS[0];
  for (const threshold of LEVEL_THRESHOLDS) {
    if (xp >= threshold.xpRequired) {
      result = threshold;
    } else {
      break;
    }
  }
  return result;
}

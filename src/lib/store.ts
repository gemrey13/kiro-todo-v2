import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  Account,
  Budget,
  Category,
  Expense,
  Income,
  GamificationState,
  RecurringExpense,
  AchievementProgress,
  WeeklyXP,
  MonthlyXP,
} from './types';
import { DEFAULT_ACCOUNTS, DEFAULT_CATEGORIES, ACHIEVEMENTS, LEVEL_THRESHOLDS } from './constants';

// Generate a simple unique ID
function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 9);
}

// Store interface
export interface ExpenseStore {
  // State
  expenses: Expense[];
  incomes: Income[];
  accounts: Account[];
  categories: Category[];
  budgets: Budget[];
  recurringExpenses: RecurringExpense[];
  gamification: GamificationState;

  // Expense actions
  addExpense: (expense: Omit<Expense, 'id' | 'createdAt' | 'isRecurring'>) => void;
  updateExpense: (id: string, updates: Partial<Omit<Expense, 'id' | 'createdAt'>>) => void;
  deleteExpense: (id: string) => void;

  // Income actions
  addIncome: (income: Omit<Income, 'id' | 'createdAt'>) => void;
  updateIncome: (id: string, updates: Partial<Omit<Income, 'id' | 'createdAt'>>) => void;
  deleteIncome: (id: string) => void;

  // Account actions
  addAccount: (account: Omit<Account, 'id' | 'createdAt'>) => void;
  updateAccount: (id: string, updates: Partial<Omit<Account, 'id' | 'createdAt'>>) => void;
  deleteAccount: (id: string) => void;
  adjustBalance: (accountId: string, amount: number) => void;

  // Category actions
  addCategory: (category: Omit<Category, 'id' | 'isDefault'>) => void;
  updateCategory: (id: string, updates: Partial<Omit<Category, 'id' | 'isDefault'>>) => void;
  deleteCategory: (id: string) => void;

  // Budget actions
  addBudget: (budget: Omit<Budget, 'id' | 'createdAt'>) => void;
  updateBudget: (id: string, updates: Partial<Omit<Budget, 'id' | 'createdAt'>>) => void;
  deleteBudget: (id: string) => void;

  // Recurring expense actions
  addRecurringExpense: (expense: Omit<RecurringExpense, 'id' | 'createdAt' | 'lastGeneratedDate' | 'isPaused'>) => void;
  updateRecurringExpense: (id: string, updates: Partial<Omit<RecurringExpense, 'id' | 'createdAt'>>) => void;
  deleteRecurringExpense: (id: string) => void;
  toggleRecurringPause: (id: string) => void;
  processRecurringExpenses: () => void;

  // Gamification actions
  awardXP: (amount: number) => void;
  updateStreak: (date: string) => void;
  unlockAchievement: (achievementId: string) => void;
  updateAchievementProgress: (achievementId: string, progress: number) => void;
  recordWeeklyXP: (weekStart: string, amount: number) => void;
  recordMonthlyXP: (monthStart: string, amount: number) => void;
}

// Initialize achievement progress
function initAchievementProgress(): Record<string, AchievementProgress> {
  const progress: Record<string, AchievementProgress> = {};
  ACHIEVEMENTS.forEach((a) => {
    progress[a.id] = { progress: 0, unlocked: false, unlockedAt: null };
  });
  return progress;
}

export const useStore = create<ExpenseStore>()(
  persist(
    (set, get) => ({
      // Initial state
      expenses: [],
      incomes: [],
      accounts: DEFAULT_ACCOUNTS,
      categories: DEFAULT_CATEGORIES,
      budgets: [],
      recurringExpenses: [],
      gamification: {
        xp: 0,
        level: 1,
        currentStreak: 0,
        longestStreak: 0,
        lastLogDate: null,
        streakHistory: [],
        achievements: initAchievementProgress(),
        weeklyXP: [],
        monthlyXP: [],
      },

      // Expense actions
      addExpense: (expense) => {
        const newExpense: Expense = {
          ...expense,
          id: generateId(),
          isRecurring: false,
          createdAt: new Date().toISOString(),
        };
        set((state) => ({
          expenses: [newExpense, ...state.expenses],
        }));
        // Deduct from account balance
        const store = get();
        store.adjustBalance(expense.accountId, -expense.amount);
      },

      updateExpense: (id, updates) => {
        const state = get();
        const oldExpense = state.expenses.find((e) => e.id === id);
        if (!oldExpense) return;

        // Handle balance adjustment if amount or account changed
        if (updates.amount !== undefined || updates.accountId !== undefined) {
          const newAmount = updates.amount ?? oldExpense.amount;
          const newAccountId = updates.accountId ?? oldExpense.accountId;

          // Restore old amount to old account
          state.adjustBalance(oldExpense.accountId, oldExpense.amount);
          // Deduct new amount from new account
          state.adjustBalance(newAccountId, -newAmount);
        }

        set((state) => ({
          expenses: state.expenses.map((e) =>
            e.id === id ? { ...e, ...updates } : e
          ),
        }));
      },

      deleteExpense: (id) => {
        const state = get();
        const expense = state.expenses.find((e) => e.id === id);
        if (!expense) return;

        // Restore balance
        state.adjustBalance(expense.accountId, expense.amount);

        set((state) => ({
          expenses: state.expenses.filter((e) => e.id !== id),
        }));
      },

      // Income actions
      addIncome: (income) => {
        const newIncome: Income = {
          ...income,
          id: generateId(),
          createdAt: new Date().toISOString(),
        };
        set((state) => ({
          incomes: [newIncome, ...state.incomes],
        }));
        // Add to account balance
        const store = get();
        store.adjustBalance(income.accountId, income.amount);
      },

      updateIncome: (id, updates) => {
        const state = get();
        const oldIncome = state.incomes.find((i) => i.id === id);
        if (!oldIncome) return;

        // Handle balance adjustment if amount or account changed
        if (updates.amount !== undefined || updates.accountId !== undefined) {
          const newAmount = updates.amount ?? oldIncome.amount;
          const newAccountId = updates.accountId ?? oldIncome.accountId;

          // Reverse old income from old account
          state.adjustBalance(oldIncome.accountId, -oldIncome.amount);
          // Add new income to new account
          state.adjustBalance(newAccountId, newAmount);
        }

        set((state) => ({
          incomes: state.incomes.map((i) =>
            i.id === id ? { ...i, ...updates } : i
          ),
        }));
      },

      deleteIncome: (id) => {
        const state = get();
        const income = state.incomes.find((i) => i.id === id);
        if (!income) return;

        // Reverse the balance addition
        state.adjustBalance(income.accountId, -income.amount);

        set((state) => ({
          incomes: state.incomes.filter((i) => i.id !== id),
        }));
      },

      // Account actions
      addAccount: (account) => {
        const newAccount: Account = {
          ...account,
          id: generateId(),
          createdAt: new Date().toISOString(),
        };
        set((state) => ({
          accounts: [...state.accounts, newAccount],
        }));
      },

      updateAccount: (id, updates) => {
        set((state) => ({
          accounts: state.accounts.map((a) =>
            a.id === id ? { ...a, ...updates } : a
          ),
        }));
      },

      deleteAccount: (id) => {
        set((state) => ({
          accounts: state.accounts.filter((a) => a.id !== id),
        }));
      },

      adjustBalance: (accountId, amount) => {
        set((state) => ({
          accounts: state.accounts.map((a) =>
            a.id === accountId ? { ...a, balance: a.balance + amount } : a
          ),
        }));
      },

      // Category actions
      addCategory: (category) => {
        const newCategory: Category = {
          ...category,
          id: generateId(),
          isDefault: false,
        };
        set((state) => ({
          categories: [...state.categories, newCategory],
        }));
      },

      updateCategory: (id, updates) => {
        set((state) => ({
          categories: state.categories.map((c) =>
            c.id === id ? { ...c, ...updates } : c
          ),
        }));
      },

      deleteCategory: (id) => {
        set((state) => ({
          categories: state.categories.filter((c) => c.id !== id || c.isDefault),
        }));
      },

      // Budget actions
      addBudget: (budget) => {
        const newBudget: Budget = {
          ...budget,
          id: generateId(),
          createdAt: new Date().toISOString(),
        };
        set((state) => ({
          budgets: [...state.budgets, newBudget],
        }));
      },

      updateBudget: (id, updates) => {
        set((state) => ({
          budgets: state.budgets.map((b) =>
            b.id === id ? { ...b, ...updates } : b
          ),
        }));
      },

      deleteBudget: (id) => {
        set((state) => ({
          budgets: state.budgets.filter((b) => b.id !== id),
        }));
      },

      // Recurring expense actions
      addRecurringExpense: (expense) => {
        const newRecurring: RecurringExpense = {
          ...expense,
          id: generateId(),
          lastGeneratedDate: null,
          isPaused: false,
          createdAt: new Date().toISOString(),
        };
        set((state) => ({
          recurringExpenses: [...state.recurringExpenses, newRecurring],
        }));
      },

      updateRecurringExpense: (id, updates) => {
        set((state) => ({
          recurringExpenses: state.recurringExpenses.map((r) =>
            r.id === id ? { ...r, ...updates } : r
          ),
        }));
      },

      deleteRecurringExpense: (id) => {
        set((state) => ({
          recurringExpenses: state.recurringExpenses.filter((r) => r.id !== id),
        }));
      },

      toggleRecurringPause: (id) => {
        set((state) => ({
          recurringExpenses: state.recurringExpenses.map((r) =>
            r.id === id ? { ...r, isPaused: !r.isPaused } : r
          ),
        }));
      },

      processRecurringExpenses: () => {
        const state = get();
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        state.recurringExpenses.forEach((recurring) => {
          if (recurring.isPaused) return;

          const startDate = new Date(recurring.startDate);
          startDate.setHours(0, 0, 0, 0);
          const lastGenerated = recurring.lastGeneratedDate
            ? new Date(recurring.lastGeneratedDate)
            : new Date(startDate.getTime() - 86400000); // day before start
          lastGenerated.setHours(0, 0, 0, 0);

          let nextDate = new Date(lastGenerated);

          // Generate missing expenses
          const expensesToGenerate: Date[] = [];

          while (true) {
            // Calculate next occurrence
            switch (recurring.frequency) {
              case 'daily':
                nextDate = new Date(nextDate.getTime() + 86400000);
                break;
              case 'weekly':
                nextDate = new Date(nextDate.getTime() + 7 * 86400000);
                break;
              case 'monthly':
                nextDate = new Date(nextDate);
                nextDate.setMonth(nextDate.getMonth() + 1);
                break;
            }

            if (nextDate > today) break;
            if (nextDate >= startDate) {
              expensesToGenerate.push(new Date(nextDate));
            }
          }

          // Create expenses for each date
          expensesToGenerate.forEach((date) => {
            const newExpense: Expense = {
              id: generateId(),
              amount: recurring.amount,
              categoryId: recurring.categoryId,
              accountId: recurring.accountId,
              date: date.toISOString(),
              notes: recurring.notes ? `[Recurring] ${recurring.notes}` : '[Recurring]',
              isRecurring: true,
              recurringId: recurring.id,
              createdAt: new Date().toISOString(),
            };

            set((state) => ({
              expenses: [newExpense, ...state.expenses],
            }));

            // Deduct from account
            state.adjustBalance(recurring.accountId, -recurring.amount);
          });

          // Update last generated date
          if (expensesToGenerate.length > 0) {
            const lastDate = expensesToGenerate[expensesToGenerate.length - 1];
            set((state) => ({
              recurringExpenses: state.recurringExpenses.map((r) =>
                r.id === recurring.id
                  ? { ...r, lastGeneratedDate: lastDate.toISOString() }
                  : r
              ),
            }));
          }
        });
      },

      // Gamification actions
      awardXP: (amount) => {
        set((state) => {
          const newXP = state.gamification.xp + amount;
          // Calculate new level
          let newLevel = 1;
          for (const threshold of LEVEL_THRESHOLDS) {
            if (newXP >= threshold.xpRequired) {
              newLevel = threshold.level;
            } else {
              break;
            }
          }
          return {
            gamification: {
              ...state.gamification,
              xp: newXP,
              level: newLevel,
            },
          };
        });
      },

      updateStreak: (date) => {
        set((state) => {
          const dateStr = date.split('T')[0]; // normalize to YYYY-MM-DD
          const { lastLogDate, currentStreak, longestStreak, streakHistory } = state.gamification;

          // Already logged today
          if (lastLogDate === dateStr) {
            return state;
          }

          let newStreak = currentStreak;
          const today = new Date(dateStr);
          
          if (lastLogDate) {
            const lastDate = new Date(lastLogDate);
            const diffDays = Math.floor((today.getTime() - lastDate.getTime()) / 86400000);

            if (diffDays === 1) {
              // Consecutive day - extend streak
              newStreak = currentStreak + 1;
            } else if (diffDays > 1) {
              // Streak broken - reset
              newStreak = 1;
            }
          } else {
            // First ever log
            newStreak = 1;
          }

          const newLongestStreak = Math.max(longestStreak, newStreak);
          const newHistory = [...streakHistory, dateStr];

          return {
            gamification: {
              ...state.gamification,
              currentStreak: newStreak,
              longestStreak: newLongestStreak,
              lastLogDate: dateStr,
              streakHistory: newHistory,
            },
          };
        });
      },

      unlockAchievement: (achievementId) => {
        set((state) => ({
          gamification: {
            ...state.gamification,
            achievements: {
              ...state.gamification.achievements,
              [achievementId]: {
                ...state.gamification.achievements[achievementId],
                unlocked: true,
                unlockedAt: new Date().toISOString(),
              },
            },
          },
        }));
      },

      updateAchievementProgress: (achievementId, progress) => {
        set((state) => ({
          gamification: {
            ...state.gamification,
            achievements: {
              ...state.gamification.achievements,
              [achievementId]: {
                ...state.gamification.achievements[achievementId],
                progress,
              },
            },
          },
        }));
      },

      recordWeeklyXP: (weekStart, amount) => {
        set((state) => {
          const existing = state.gamification.weeklyXP.find(
            (w) => w.weekStart === weekStart
          );
          if (existing) {
            return {
              gamification: {
                ...state.gamification,
                weeklyXP: state.gamification.weeklyXP.map((w) =>
                  w.weekStart === weekStart
                    ? { ...w, xpEarned: w.xpEarned + amount }
                    : w
                ),
              },
            };
          }
          return {
            gamification: {
              ...state.gamification,
              weeklyXP: [
                ...state.gamification.weeklyXP,
                { weekStart, xpEarned: amount },
              ],
            },
          };
        });
      },

      recordMonthlyXP: (monthStart, amount) => {
        set((state) => {
          const existing = state.gamification.monthlyXP.find(
            (m) => m.monthStart === monthStart
          );
          if (existing) {
            return {
              gamification: {
                ...state.gamification,
                monthlyXP: state.gamification.monthlyXP.map((m) =>
                  m.monthStart === monthStart
                    ? { ...m, xpEarned: m.xpEarned + amount }
                    : m
                ),
              },
            };
          }
          return {
            gamification: {
              ...state.gamification,
              monthlyXP: [
                ...state.gamification.monthlyXP,
                { monthStart, xpEarned: amount },
              ],
            },
          };
        });
      },
    }),
    {
      name: 'expense-quest-store',
      version: 1,
    }
  )
);

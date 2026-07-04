// Core data types for the Gamified Expense Tracker

export type AccountType = 'bank' | 'e-wallet' | 'cash';

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  balance: number;
  icon: string;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
  isDefault: boolean;
}

export interface Expense {
  id: string;
  amount: number;
  categoryId: string;
  accountId: string;
  date: string; // ISO string
  notes: string;
  isRecurring: boolean;
  recurringId?: string;
  createdAt: string;
}

export interface Income {
  id: string;
  amount: number;
  accountId: string;
  date: string; // ISO string
  notes: string;
  source: string; // e.g., Salary, Freelance, Gift
  createdAt: string;
}

export type RecurringFrequency = 'daily' | 'weekly' | 'monthly';

export interface RecurringExpense {
  id: string;
  amount: number;
  categoryId: string;
  accountId: string;
  notes: string;
  frequency: RecurringFrequency;
  startDate: string;
  lastGeneratedDate: string | null;
  isPaused: boolean;
  createdAt: string;
}

export interface Budget {
  id: string;
  categoryId: string;
  monthlyLimit: number;
  createdAt: string;
}

// Gamification types

export interface AchievementDefinition {
  id: string;
  name: string;
  description: string;
  category: AchievementCategory;
  icon: string;
  xpReward: number;
  maxProgress: number;
}

export type AchievementCategory = 'streak' | 'savings' | 'volume' | 'fun';

export interface AchievementProgress {
  progress: number;
  unlocked: boolean;
  unlockedAt: string | null;
}

export interface WeeklyXP {
  weekStart: string; // ISO string of Monday
  xpEarned: number;
}

export interface MonthlyXP {
  monthStart: string; // ISO string (YYYY-MM-01)
  xpEarned: number;
}

export interface GamificationState {
  xp: number;
  level: number;
  currentStreak: number;
  longestStreak: number;
  lastLogDate: string | null;
  streakHistory: string[]; // dates when expenses were logged
  achievements: Record<string, AchievementProgress>;
  weeklyXP: WeeklyXP[];
  monthlyXP: MonthlyXP[];
}

// Level thresholds
export interface LevelThreshold {
  level: number;
  xpRequired: number;
  title: string;
}

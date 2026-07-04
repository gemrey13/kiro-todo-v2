import { Account, AchievementDefinition, Category, LevelThreshold } from './types';

// Default categories
export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'food', name: 'Food & Dining', icon: '🍔', color: '#f97316', isDefault: true },
  { id: 'transport', name: 'Transport', icon: '🚗', color: '#3b82f6', isDefault: true },
  { id: 'bills', name: 'Bills & Utilities', icon: '💡', color: '#eab308', isDefault: true },
  { id: 'entertainment', name: 'Entertainment', icon: '🎬', color: '#a855f7', isDefault: true },
  { id: 'shopping', name: 'Shopping', icon: '🛍️', color: '#ec4899', isDefault: true },
  { id: 'health', name: 'Health', icon: '💊', color: '#10b981', isDefault: true },
  { id: 'education', name: 'Education', icon: '📚', color: '#6366f1', isDefault: true },
  { id: 'other', name: 'Other', icon: '📦', color: '#6b7280', isDefault: true },
];

// Default accounts
export const DEFAULT_ACCOUNTS: Account[] = [
  { id: 'cash', name: 'Cash', type: 'cash', balance: 0, icon: '💵', createdAt: new Date().toISOString() },
  { id: 'bank', name: 'Bank Account', type: 'bank', balance: 0, icon: '🏦', createdAt: new Date().toISOString() },
  { id: 'ewallet', name: 'E-Wallet', type: 'e-wallet', balance: 0, icon: '📱', createdAt: new Date().toISOString() },
];

// Default income sources
export const DEFAULT_INCOME_SOURCES = [
  { id: 'salary', label: 'Salary', icon: '💼' },
  { id: 'freelance', label: 'Freelance', icon: '💻' },
  { id: 'business', label: 'Business', icon: '🏪' },
  { id: 'investment', label: 'Investment', icon: '📈' },
  { id: 'gift', label: 'Gift', icon: '🎁' },
  { id: 'refund', label: 'Refund', icon: '🔄' },
  { id: 'other', label: 'Other', icon: '💰' },
];

// XP constants
export const XP_PER_EXPENSE = 10;
export const XP_DAILY_BONUS = 5;
export const XP_STREAK_MILESTONES: Record<number, number> = {
  3: 50,
  7: 100,
  14: 150,
  30: 300,
  60: 400,
  100: 500,
};

// Level thresholds (exponential growth)
export const LEVEL_THRESHOLDS: LevelThreshold[] = [
  { level: 1, xpRequired: 0, title: 'Beginner' },
  { level: 2, xpRequired: 100, title: 'Novice' },
  { level: 3, xpRequired: 250, title: 'Apprentice' },
  { level: 4, xpRequired: 500, title: 'Tracker' },
  { level: 5, xpRequired: 800, title: 'Budgeter' },
  { level: 6, xpRequired: 1200, title: 'Saver' },
  { level: 7, xpRequired: 1800, title: 'Planner' },
  { level: 8, xpRequired: 2500, title: 'Expert' },
  { level: 9, xpRequired: 3500, title: 'Master' },
  { level: 10, xpRequired: 5000, title: 'Guru' },
  { level: 11, xpRequired: 7000, title: 'Legend' },
  { level: 12, xpRequired: 9500, title: 'Champion' },
  { level: 13, xpRequired: 12500, title: 'Titan' },
  { level: 14, xpRequired: 16000, title: 'Mythic' },
  { level: 15, xpRequired: 20000, title: 'Transcendent' },
];

// Achievement definitions
export const ACHIEVEMENTS: AchievementDefinition[] = [
  // Streak achievements
  { id: 'streak_3', name: 'Getting Started', description: 'Maintain a 3-day logging streak', category: 'streak', icon: '🔥', xpReward: 50, maxProgress: 3 },
  { id: 'streak_7', name: 'Week Warrior', description: 'Maintain a 7-day logging streak', category: 'streak', icon: '⚡', xpReward: 100, maxProgress: 7 },
  { id: 'streak_14', name: 'Fortnight Fighter', description: 'Maintain a 14-day logging streak', category: 'streak', icon: '💪', xpReward: 150, maxProgress: 14 },
  { id: 'streak_30', name: 'Monthly Master', description: 'Maintain a 30-day logging streak', category: 'streak', icon: '🏆', xpReward: 300, maxProgress: 30 },
  { id: 'streak_60', name: 'Unstoppable', description: 'Maintain a 60-day logging streak', category: 'streak', icon: '🌟', xpReward: 400, maxProgress: 60 },
  { id: 'streak_100', name: 'Century Club', description: 'Maintain a 100-day logging streak', category: 'streak', icon: '👑', xpReward: 500, maxProgress: 100 },

  // Volume achievements
  { id: 'first_expense', name: 'First Step', description: 'Log your first expense', category: 'volume', icon: '🎯', xpReward: 25, maxProgress: 1 },
  { id: 'expenses_10', name: 'Getting Consistent', description: 'Log 10 expenses', category: 'volume', icon: '📝', xpReward: 50, maxProgress: 10 },
  { id: 'expenses_50', name: 'Half Century', description: 'Log 50 expenses', category: 'volume', icon: '📊', xpReward: 100, maxProgress: 50 },
  { id: 'expenses_100', name: 'Triple Digits', description: 'Log 100 expenses', category: 'volume', icon: '💯', xpReward: 150, maxProgress: 100 },
  { id: 'expenses_500', name: 'Expense Expert', description: 'Log 500 expenses', category: 'volume', icon: '🏅', xpReward: 300, maxProgress: 500 },

  // Savings achievements
  { id: 'under_budget', name: 'Budget Boss', description: 'Stay under budget for an entire month in any category', category: 'savings', icon: '💰', xpReward: 100, maxProgress: 1 },
  { id: 'all_under_budget', name: 'Perfect Month', description: 'Stay under budget in ALL categories for a month', category: 'savings', icon: '🎖️', xpReward: 200, maxProgress: 1 },
  { id: 'no_spend_day', name: 'No-Spend Day', description: 'Go a full day without logging any expenses', category: 'savings', icon: '🧘', xpReward: 25, maxProgress: 1 },
  { id: 'spend_less', name: 'Downtrend', description: 'Spend 20% less than last month', category: 'savings', icon: '📉', xpReward: 150, maxProgress: 1 },

  // Fun/Quirky achievements
  { id: 'category_explorer', name: 'Category Explorer', description: 'Use 10 or more different categories', category: 'fun', icon: '🗺️', xpReward: 75, maxProgress: 10 },
  { id: 'early_bird', name: 'Early Bird', description: 'Log an expense before 7:00 AM', category: 'fun', icon: '🌅', xpReward: 25, maxProgress: 1 },
  { id: 'night_owl', name: 'Night Owl', description: 'Log an expense after 11:00 PM', category: 'fun', icon: '🦉', xpReward: 25, maxProgress: 1 },
  { id: 'big_spender', name: 'Big Spender', description: 'Log a single expense over ₱10,000', category: 'fun', icon: '💸', xpReward: 50, maxProgress: 1 },
  { id: 'penny_pincher', name: 'Penny Pincher', description: 'Log an expense under ₱10', category: 'fun', icon: '🪙', xpReward: 25, maxProgress: 1 },
  { id: 'weekend_warrior', name: 'Weekend Warrior', description: 'Log expenses on 4 consecutive weekends', category: 'fun', icon: '🎉', xpReward: 75, maxProgress: 4 },
];

// Category icon options for custom categories
export const CATEGORY_ICONS = [
  '🍔', '🚗', '💡', '🎬', '🛍️', '💊', '📚', '📦',
  '🏠', '🐾', '✈️', '💻', '🎮', '⚽', '🎵', '👕',
  '💇', '🎁', '☕', '🍕', '🚌', '🏋️', '📱', '🎨',
  '🌿', '🍷', '🏪', '💼', '🔧', '🎂', '👶', '🐶',
];

// Category color options
export const CATEGORY_COLORS = [
  '#f97316', '#3b82f6', '#eab308', '#a855f7',
  '#ec4899', '#10b981', '#6366f1', '#6b7280',
  '#ef4444', '#14b8a6', '#f59e0b', '#8b5cf6',
  '#06b6d4', '#84cc16', '#f43f5e', '#0ea5e9',
];

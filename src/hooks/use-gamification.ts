'use client';

import { useCallback } from 'react';
import { useStore } from '@/lib/store';
import { Expense } from '@/lib/types';
import { processExpenseEvent } from '@/lib/gamification';
import { toast } from 'sonner';

/**
 * Hook that wraps expense creation with gamification processing.
 * Triggers XP awards, streak updates, achievement checks, and shows toast notifications.
 */
export function useAddExpenseWithGamification() {
  const addExpense = useStore((s) => s.addExpense);

  const addExpenseWithGamification = useCallback(
    (expense: Omit<Expense, 'id' | 'createdAt' | 'isRecurring'>) => {
      // Add the expense
      addExpense(expense);

      // Get fresh state after the expense was added
      const currentState = useStore.getState();

      // Process gamification event
      const result = processExpenseEvent(currentState, expense.date);

      // Show achievement toasts first
      result.newAchievements.forEach((achievement) => {
        toast.success(`🏆 Achievement Unlocked!`, {
          description: `${achievement.icon} ${achievement.name} — ${achievement.description} (+${achievement.xpReward} XP)`,
          duration: 5000,
        });
      });

      // Show XP toast
      if (result.xpEarned > 0) {
        if (result.leveledUp) {
          toast.success(`🎊 Level Up! Level ${result.newLevel}!`, {
            description: `+${result.xpEarned} XP earned`,
            duration: 4000,
          });
        } else {
          toast.success(`+${result.xpEarned} XP earned! 🎉`, {
            duration: 2500,
          });
        }
      }

      return result;
    },
    [addExpense]
  );

  return addExpenseWithGamification;
}

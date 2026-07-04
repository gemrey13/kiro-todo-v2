'use client';

import { useEffect } from 'react';
import { useStore } from '@/lib/store';

export function RecurringExpenseProcessor() {
  const processRecurringExpenses = useStore((s) => s.processRecurringExpenses);

  useEffect(() => {
    processRecurringExpenses();
  }, [processRecurringExpenses]);

  return null;
}

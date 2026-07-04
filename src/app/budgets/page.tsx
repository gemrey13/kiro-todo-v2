'use client';

import { useState, useMemo } from 'react';
import { useStore } from '@/lib/store';
import { Budget } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export default function BudgetsPage() {
  const { budgets, expenses, categories, addBudget, updateBudget, deleteBudget } = useStore();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);

  // Get current month expenses grouped by category
  const currentMonthSpending = useMemo(() => {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

    const spending: Record<string, number> = {};
    expenses.forEach((expense) => {
      const expenseDate = new Date(expense.date);
      if (expenseDate >= monthStart && expenseDate <= monthEnd) {
        spending[expense.categoryId] = (spending[expense.categoryId] || 0) + expense.amount;
      }
    });
    return spending;
  }, [expenses]);

  const currentMonth = new Date().toLocaleString('en-US', { month: 'long', year: 'numeric' });

  // Categories that don't already have a budget
  const availableCategories = categories.filter(
    (c) => !budgets.some((b) => b.categoryId === c.id)
  );

  const totalBudget = budgets.reduce((sum, b) => sum + b.monthlyLimit, 0);
  const totalSpent = budgets.reduce((sum, b) => sum + (currentMonthSpending[b.categoryId] || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">🎯 Budgets</h1>
          <p className="text-muted-foreground">{currentMonth}</p>
        </div>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger render={<Button disabled={availableCategories.length === 0} />}>
            + Set Budget
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Set Category Budget</DialogTitle>
            </DialogHeader>
            <BudgetForm
              availableCategories={availableCategories}
              onSubmit={(data) => {
                addBudget(data);
                setIsAddOpen(false);
              }}
              onCancel={() => setIsAddOpen(false)}
            />
          </DialogContent>
        </Dialog>
      </div>

      {/* Overall Summary */}
      {budgets.length > 0 && (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium">Overall Budget</p>
              <p className="text-sm">
                <span className="font-semibold">₱{totalSpent.toLocaleString()}</span>
                <span className="text-muted-foreground"> / ₱{totalBudget.toLocaleString()}</span>
              </p>
            </div>
            <BudgetProgressBar spent={totalSpent} limit={totalBudget} />
          </CardContent>
        </Card>
      )}

      {/* Budget Cards */}
      {budgets.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-4xl mb-3">🎯</p>
            <p className="text-muted-foreground">No budgets set yet.</p>
            <p className="text-sm text-muted-foreground mt-1">
              Set monthly budgets for your categories to track your spending.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {budgets.map((budget) => {
            const category = categories.find((c) => c.id === budget.categoryId);
            const spent = currentMonthSpending[budget.categoryId] || 0;
            const percentage = Math.min((spent / budget.monthlyLimit) * 100, 100);

            return (
              <Card key={budget.id}>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <div className="flex items-center gap-2">
                    <div
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-lg"
                      style={{ backgroundColor: `${category?.color ?? '#6b7280'}20` }}
                    >
                      {category?.icon ?? '📦'}
                    </div>
                    <div>
                      <CardTitle className="text-sm">{category?.name ?? 'Unknown'}</CardTitle>
                      <p className="text-xs text-muted-foreground">
                        ₱{budget.monthlyLimit.toLocaleString()} monthly
                      </p>
                    </div>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger render={<Button variant="ghost" size="sm" className="h-8 w-8 p-0" />}>
                      ⋮
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => setEditingBudget(budget)}>
                        ✏️ Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="text-destructive"
                        onClick={() => deleteBudget(budget.id)}
                      >
                        🗑️ Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="font-semibold">₱{spent.toLocaleString()}</span>
                      <span className="text-muted-foreground">
                        {spent > budget.monthlyLimit
                          ? `₱${(spent - budget.monthlyLimit).toLocaleString()} over`
                          : `₱${(budget.monthlyLimit - spent).toLocaleString()} left`}
                      </span>
                    </div>
                    <BudgetProgressBar spent={spent} limit={budget.monthlyLimit} />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Edit Dialog */}
      <Dialog
        open={!!editingBudget}
        onOpenChange={(open) => !open && setEditingBudget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Budget</DialogTitle>
          </DialogHeader>
          {editingBudget && (
            <BudgetEditForm
              budget={editingBudget}
              category={categories.find((c) => c.id === editingBudget.categoryId)}
              onSubmit={(data) => {
                updateBudget(editingBudget.id, data);
                setEditingBudget(null);
              }}
              onCancel={() => setEditingBudget(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function BudgetProgressBar({ spent, limit }: { spent: number; limit: number }) {
  const percentage = limit > 0 ? Math.min((spent / limit) * 100, 100) : 0;
  const isOver = spent > limit;

  let colorClass = 'bg-green-500'; // under 75%
  if (percentage >= 100 || isOver) {
    colorClass = 'bg-red-500';
  } else if (percentage >= 75) {
    colorClass = 'bg-yellow-500';
  }

  return (
    <div className="w-full h-2.5 bg-muted rounded-full overflow-hidden">
      <div
        className={`h-full rounded-full transition-all duration-500 ${colorClass}`}
        style={{ width: `${Math.min(percentage, 100)}%` }}
      />
    </div>
  );
}

function BudgetForm({
  availableCategories,
  onSubmit,
  onCancel,
}: {
  availableCategories: { id: string; name: string; icon: string }[];
  onSubmit: (data: Omit<Budget, 'id' | 'createdAt'>) => void;
  onCancel: () => void;
}) {
  const [categoryId, setCategoryId] = useState(availableCategories[0]?.id ?? '');
  const [monthlyLimit, setMonthlyLimit] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedLimit = parseFloat(monthlyLimit);
    if (!parsedLimit || parsedLimit <= 0 || !categoryId) return;
    onSubmit({ categoryId, monthlyLimit: parsedLimit });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label>Category</Label>
        <Select value={categoryId} onValueChange={(v) => setCategoryId(v ?? '')}>
          <SelectTrigger>
            <SelectValue placeholder="Select category" />
          </SelectTrigger>
          <SelectContent>
            {availableCategories.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.icon} {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="budget-limit">Monthly Limit (₱)</Label>
        <Input
          id="budget-limit"
          type="number"
          step="0.01"
          min="1"
          value={monthlyLimit}
          onChange={(e) => setMonthlyLimit(e.target.value)}
          placeholder="5000"
          required
          autoFocus
        />
      </div>

      <div className="flex gap-2 justify-end">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">Set Budget</Button>
      </div>
    </form>
  );
}

function BudgetEditForm({
  budget,
  category,
  onSubmit,
  onCancel,
}: {
  budget: Budget;
  category?: { name: string; icon: string };
  onSubmit: (data: Partial<Omit<Budget, 'id' | 'createdAt'>>) => void;
  onCancel: () => void;
}) {
  const [monthlyLimit, setMonthlyLimit] = useState(budget.monthlyLimit.toString());

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedLimit = parseFloat(monthlyLimit);
    if (!parsedLimit || parsedLimit <= 0) return;
    onSubmit({ monthlyLimit: parsedLimit });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
        <span className="text-xl">{category?.icon ?? '📦'}</span>
        <span className="font-medium">{category?.name ?? 'Unknown'}</span>
      </div>

      <div className="space-y-2">
        <Label htmlFor="edit-limit">Monthly Limit (₱)</Label>
        <Input
          id="edit-limit"
          type="number"
          step="0.01"
          min="1"
          value={monthlyLimit}
          onChange={(e) => setMonthlyLimit(e.target.value)}
          required
          autoFocus
        />
      </div>

      <div className="flex gap-2 justify-end">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">Save Changes</Button>
      </div>
    </form>
  );
}

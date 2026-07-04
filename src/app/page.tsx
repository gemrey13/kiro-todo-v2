'use client';

import { useMemo, useState } from 'react';
import { useStore } from '@/lib/store';
import { useAddExpenseWithGamification } from '@/hooks/use-gamification';
import { LEVEL_THRESHOLDS, DEFAULT_INCOME_SOURCES } from '@/lib/constants';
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
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  Legend,
} from 'recharts';

export default function DashboardPage() {
  const { expenses, accounts, categories, budgets, gamification, addIncome } = useStore();
  const addExpenseWithGamification = useAddExpenseWithGamification();
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [incomeOpen, setIncomeOpen] = useState(false);

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

  // Current month expenses
  const currentMonthExpenses = useMemo(() => {
    return expenses.filter((e) => {
      const d = new Date(e.date);
      return d >= monthStart && d <= monthEnd;
    });
  }, [expenses, monthStart.getTime(), monthEnd.getTime()]);

  const totalSpentThisMonth = currentMonthExpenses.reduce((sum, e) => sum + e.amount, 0);
  const totalBudget = budgets.reduce((sum, b) => sum + b.monthlyLimit, 0);
  const totalBalance = accounts.reduce((sum, a) => sum + a.balance, 0);

  // Top category this month
  const categorySpending = useMemo(() => {
    const spending: Record<string, number> = {};
    currentMonthExpenses.forEach((e) => {
      spending[e.categoryId] = (spending[e.categoryId] || 0) + e.amount;
    });
    return spending;
  }, [currentMonthExpenses]);

  const topCategoryId = Object.entries(categorySpending).sort((a, b) => b[1] - a[1])[0]?.[0];
  const topCategory = categories.find((c) => c.id === topCategoryId);

  // Pie chart data (spending by category)
  const pieData = useMemo(() => {
    return Object.entries(categorySpending)
      .map(([catId, amount]) => {
        const cat = categories.find((c) => c.id === catId);
        return {
          name: cat?.name ?? 'Other',
          value: amount,
          color: cat?.color ?? '#6b7280',
        };
      })
      .sort((a, b) => b.value - a.value)
      .slice(0, 8); // Top 8
  }, [categorySpending, categories]);

  // Bar chart data (daily spending this month)
  const dailyData = useMemo(() => {
    const days: Record<string, number> = {};
    const daysInMonth = monthEnd.getDate();

    for (let i = 1; i <= Math.min(daysInMonth, now.getDate()); i++) {
      const key = i.toString();
      days[key] = 0;
    }

    currentMonthExpenses.forEach((e) => {
      const day = new Date(e.date).getDate().toString();
      days[day] = (days[day] || 0) + e.amount;
    });

    return Object.entries(days).map(([day, amount]) => ({
      day: `${day}`,
      amount,
    }));
  }, [currentMonthExpenses, now.getDate()]);

  // Line chart - monthly spending trend (last 6 months)
  const monthlyTrend = useMemo(() => {
    const months: { month: string; amount: number }[] = [];

    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const mEnd = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59);
      const monthLabel = d.toLocaleString('en-US', { month: 'short' });

      const monthTotal = expenses
        .filter((e) => {
          const ed = new Date(e.date);
          return ed >= d && ed <= mEnd;
        })
        .reduce((sum, e) => sum + e.amount, 0);

      months.push({ month: monthLabel, amount: monthTotal });
    }

    return months;
  }, [expenses, now.getMonth()]);

  // Recent expenses (last 5)
  const recentExpenses = useMemo(() => {
    return [...expenses]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 5);
  }, [expenses]);

  // Gamification stats
  const currentLevel = LEVEL_THRESHOLDS.find((l) => l.level === gamification.level);
  const nextLevel = LEVEL_THRESHOLDS.find((l) => l.level === gamification.level + 1);
  const xpProgress = nextLevel
    ? ((gamification.xp - (currentLevel?.xpRequired ?? 0)) /
        (nextLevel.xpRequired - (currentLevel?.xpRequired ?? 0))) *
      100
    : 100;

  return (
    <div className="space-y-6">
      {/* Header with Quick Actions */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">📊 Dashboard</h1>
          <p className="text-muted-foreground">
            {now.toLocaleString('en-US', { month: 'long', year: 'numeric' })} Overview
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={() => setExpenseOpen(true)}
            size="sm"
            className="bg-red-500 hover:bg-red-600 text-white"
          >
            💳 Expense
          </Button>
          <Button
            onClick={() => setIncomeOpen(true)}
            size="sm"
            className="bg-green-600 hover:bg-green-700 text-white"
          >
            💰 Income
          </Button>
        </div>
      </div>

      {/* Onboarding Card */}
      {expenses.length === 0 && (
        <Card className="border-dashed border-2 border-blue-200 bg-blue-50/50">
          <CardContent className="p-6 text-center space-y-3">
            <p className="text-4xl">🚀</p>
            <h2 className="text-lg font-bold">Welcome to ExpenseQuest!</h2>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              Start tracking your expenses to earn XP, unlock achievements, and level up your financial habits.
              Log your first expense to get started!
            </p>
            <div className="flex flex-wrap justify-center gap-2 text-xs">
              <span className="px-2 py-1 rounded-full bg-blue-100 text-blue-700">🎯 +10 XP per expense</span>
              <span className="px-2 py-1 rounded-full bg-purple-100 text-purple-700">🔥 Build streaks</span>
              <span className="px-2 py-1 rounded-full bg-yellow-100 text-yellow-700">🏆 Unlock badges</span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground mb-1">Spent This Month</p>
            <p className="text-2xl font-bold">₱{totalSpentThisMonth.toLocaleString()}</p>
            {totalBudget > 0 && (
              <p className="text-xs text-muted-foreground mt-1">
                of ₱{totalBudget.toLocaleString()} budget
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground mb-1">Total Balance</p>
            <p className="text-2xl font-bold">₱{totalBalance.toLocaleString()}</p>
            <p className="text-xs text-muted-foreground mt-1">
              across {accounts.length} account{accounts.length !== 1 ? 's' : ''}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground mb-1">Top Category</p>
            <p className="text-2xl font-bold">
              {topCategory ? `${topCategory.icon} ${topCategory.name}` : '—'}
            </p>
            {topCategoryId && (
              <p className="text-xs text-muted-foreground mt-1">
                ₱{categorySpending[topCategoryId].toLocaleString()} spent
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground mb-1">🔥 Streak</p>
            <p className="text-2xl font-bold">{gamification.currentStreak} days</p>
            <p className="text-xs text-muted-foreground mt-1">
              Longest: {gamification.longestStreak} days
            </p>
          </CardContent>
        </Card>
      </div>

      {/* XP & Level Bar */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold">Lv.{gamification.level}</span>
              <span className="text-sm text-muted-foreground">{currentLevel?.title}</span>
            </div>
            <span className="text-sm text-muted-foreground">
              {gamification.xp} XP
              {nextLevel && ` / ${nextLevel.xpRequired} XP`}
            </span>
          </div>
          <div className="w-full h-3 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-500"
              style={{ width: `${xpProgress}%` }}
            />
          </div>
        </CardContent>
      </Card>

      {/* Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Spending by Category (Pie) */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Spending by Category</CardTitle>
          </CardHeader>
          <CardContent>
            {pieData.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">No data yet</p>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      dataKey="value"
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      labelLine={false}
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={index} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value: number) => [`₱${value.toLocaleString()}`, 'Amount']}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Daily Spending (Bar) */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Daily Spending</CardTitle>
          </CardHeader>
          <CardContent>
            {dailyData.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">No data yet</p>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dailyData}>
                    <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                    <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip
                      formatter={(value: number) => [`₱${value.toLocaleString()}`, 'Spent']}
                    />
                    <Bar dataKey="amount" fill="#6366f1" radius={[2, 2, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Monthly Trend (Line) */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Monthly Spending Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthlyTrend}>
                  <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip
                    formatter={(value: number) => [`₱${value.toLocaleString()}`, 'Spent']}
                  />
                  <Line
                    type="monotone"
                    dataKey="amount"
                    stroke="#6366f1"
                    strokeWidth={2}
                    dot={{ fill: '#6366f1', r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          {recentExpenses.length === 0 ? (
            <p className="text-center text-muted-foreground py-4">No expenses logged yet</p>
          ) : (
            <div className="divide-y">
              {recentExpenses.map((expense) => {
                const category = categories.find((c) => c.id === expense.categoryId);
                const account = accounts.find((a) => a.id === expense.accountId);
                return (
                  <div key={expense.id} className="flex items-center gap-3 py-2.5">
                    <div
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-sm"
                      style={{ backgroundColor: `${category?.color ?? '#6b7280'}20` }}
                    >
                      {category?.icon ?? '📦'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{category?.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(expense.date).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                        })}
                        {' · '}
                        {account?.name}
                      </p>
                    </div>
                    <p className="font-semibold text-sm">₱{expense.amount.toLocaleString()}</p>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quick Add Expense Dialog */}
      <Dialog open={expenseOpen} onOpenChange={(open) => !open && setExpenseOpen(false)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>💳 Quick Add Expense</DialogTitle>
          </DialogHeader>
          <QuickExpenseForm
            categories={categories}
            accounts={accounts}
            onSubmit={(data) => {
              addExpenseWithGamification(data);
              setExpenseOpen(false);
            }}
            onClose={() => setExpenseOpen(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Quick Add Income Dialog */}
      <Dialog open={incomeOpen} onOpenChange={(open) => !open && setIncomeOpen(false)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>💰 Add Income / Top-up</DialogTitle>
          </DialogHeader>
          <QuickIncomeForm
            accounts={accounts}
            onSubmit={(accountId, amount, notes, source) => {
              addIncome({
                amount,
                accountId,
                date: new Date().toISOString(),
                notes,
                source,
              });
              const account = accounts.find((a) => a.id === accountId);
              toast.success(`+₱${amount.toLocaleString()} added to ${account?.name ?? 'account'}`, {
                description: notes || source || 'Income',
                duration: 3000,
              });
              setIncomeOpen(false);
            }}
            onClose={() => setIncomeOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ─── Quick Expense Form ─────────────────────────────────────────────

function QuickExpenseForm({
  categories,
  accounts,
  onSubmit,
  onClose,
}: {
  categories: { id: string; name: string; icon: string }[];
  accounts: { id: string; name: string; icon: string }[];
  onSubmit: (data: { amount: number; categoryId: string; accountId: string; date: string; notes: string }) => void;
  onClose: () => void;
}) {
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? '');
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? '');
  const [notes, setNotes] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFloat(amount);
    if (!parsedAmount || parsedAmount <= 0) return;
    if (!categoryId || !accountId) return;
    onSubmit({
      amount: parsedAmount,
      categoryId,
      accountId,
      date: new Date().toISOString(),
      notes: notes.trim(),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="dash-exp-amount">Amount (₱)</Label>
        <Input
          id="dash-exp-amount"
          type="number"
          step="0.01"
          min="0.01"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="0.00"
          required
          autoFocus
        />
      </div>
      <div className="space-y-2">
        <Label>Category</Label>
        <Select value={categoryId} onValueChange={(v) => setCategoryId(v ?? '')}>
          <SelectTrigger>
            <SelectValue placeholder="Select category" />
          </SelectTrigger>
          <SelectContent>
            {categories.map((c) => (
              <SelectItem key={c.id} value={c.id}>{c.icon} {c.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label>Account</Label>
        <Select value={accountId} onValueChange={(v) => setAccountId(v ?? '')}>
          <SelectTrigger>
            <SelectValue placeholder="Select account" />
          </SelectTrigger>
          <SelectContent>
            {accounts.map((a) => (
              <SelectItem key={a.id} value={a.id}>{a.icon} {a.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="dash-exp-notes">Notes (optional)</Label>
        <Input
          id="dash-exp-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="e.g., Coffee, Grab ride"
        />
      </div>
      <div className="flex gap-2 justify-end">
        <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
        <Button type="submit">Add Expense</Button>
      </div>
    </form>
  );
}

// ─── Quick Income Form ──────────────────────────────────────────────

function QuickIncomeForm({
  accounts,
  onSubmit,
  onClose,
}: {
  accounts: { id: string; name: string; icon: string; balance: number }[];
  onSubmit: (accountId: string, amount: number, notes: string, source: string) => void;
  onClose: () => void;
}) {
  const [amount, setAmount] = useState('');
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? '');
  const [source, setSource] = useState(DEFAULT_INCOME_SOURCES[0]?.id ?? '');
  const [notes, setNotes] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFloat(amount);
    if (!parsedAmount || parsedAmount <= 0) return;
    if (!accountId) return;
    const sourceLabel = DEFAULT_INCOME_SOURCES.find((s) => s.id === source)?.label ?? source;
    onSubmit(accountId, parsedAmount, notes.trim(), sourceLabel);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="dash-inc-amount">Amount (₱)</Label>
        <Input
          id="dash-inc-amount"
          type="number"
          step="0.01"
          min="0.01"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="0.00"
          required
          autoFocus
        />
      </div>
      <div className="space-y-2">
        <Label>Source</Label>
        <Select value={source} onValueChange={(v) => setSource(v ?? '')}>
          <SelectTrigger>
            <SelectValue placeholder="Select source" />
          </SelectTrigger>
          <SelectContent>
            {DEFAULT_INCOME_SOURCES.map((s) => (
              <SelectItem key={s.id} value={s.id}>{s.icon} {s.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label>Deposit to Account</Label>
        <Select value={accountId} onValueChange={(v) => setAccountId(v ?? '')}>
          <SelectTrigger>
            <SelectValue placeholder="Select account" />
          </SelectTrigger>
          <SelectContent>
            {accounts.map((a) => (
              <SelectItem key={a.id} value={a.id}>{a.icon} {a.name} — ₱{a.balance.toLocaleString()}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="dash-inc-notes">Notes (optional)</Label>
        <Input
          id="dash-inc-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="e.g., Salary, Freelance payment"
        />
      </div>
      <div className="flex gap-2 justify-end">
        <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
        <Button type="submit" className="bg-green-600 hover:bg-green-700 text-white">Add Income</Button>
      </div>
    </form>
  );
}

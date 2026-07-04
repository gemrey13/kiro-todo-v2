'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { useStore } from '@/lib/store';
import { useAddExpenseWithGamification } from '@/hooks/use-gamification';
import { Expense } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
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

export default function ExpensesPage() {
  const { expenses, categories, accounts, addExpense, updateExpense, deleteExpense } = useStore();
  const addExpenseWithGamification = useAddExpenseWithGamification();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterAccount, setFilterAccount] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Filter and sort expenses
  const filteredExpenses = useMemo(() => {
    let filtered = [...expenses];

    if (filterCategory !== 'all') {
      filtered = filtered.filter((e) => e.categoryId === filterCategory);
    }
    if (filterAccount !== 'all') {
      filtered = filtered.filter((e) => e.accountId === filterAccount);
    }
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (e) =>
          e.notes.toLowerCase().includes(query) ||
          categories.find((c) => c.id === e.categoryId)?.name.toLowerCase().includes(query)
      );
    }

    // Sort by date (newest first)
    filtered.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    return filtered;
  }, [expenses, filterCategory, filterAccount, searchQuery, categories]);

  // Group expenses by date
  const groupedExpenses = useMemo(() => {
    const groups: Record<string, Expense[]> = {};
    filteredExpenses.forEach((expense) => {
      const dateKey = expense.date.split('T')[0];
      if (!groups[dateKey]) groups[dateKey] = [];
      groups[dateKey].push(expense);
    });
    return groups;
  }, [filteredExpenses]);

  const totalFiltered = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">💳 Expenses</h1>
          <p className="text-muted-foreground">
            {filteredExpenses.length} expense{filteredExpenses.length !== 1 ? 's' : ''} · ₱{totalFiltered.toLocaleString()}
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/categories">
            <Button variant="outline" size="sm">🏷️ Categories</Button>
          </Link>
          <Link href="/expenses/recurring">
            <Button variant="outline" size="sm">🔄 Recurring</Button>
          </Link>
          <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
            <DialogTrigger render={<Button />}>
              + Add Expense
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Expense</DialogTitle>
              </DialogHeader>
              <ExpenseForm
                categories={categories}
                accounts={accounts}
                onSubmit={(data) => {
                  addExpenseWithGamification(data);
                  setIsAddOpen(false);
                }}
                onCancel={() => setIsAddOpen(false)}
              />
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <Input
          placeholder="Search expenses..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full sm:w-48"
        />
        <Select value={filterCategory} onValueChange={(v) => setFilterCategory(v ?? 'all')}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.icon} {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={filterAccount} onValueChange={(v) => setFilterAccount(v ?? 'all')}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Account" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Accounts</SelectItem>
            {accounts.map((a) => (
              <SelectItem key={a.id} value={a.id}>
                {a.icon} {a.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Expense List */}
      {Object.keys(groupedExpenses).length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-4xl mb-3">💰</p>
            <p className="text-muted-foreground">No expenses yet. Start tracking!</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {Object.entries(groupedExpenses).map(([date, dayExpenses]) => {
            const dayTotal = dayExpenses.reduce((sum, e) => sum + e.amount, 0);
            const dateObj = new Date(date);
            const formattedDate = dateObj.toLocaleDateString('en-US', {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
              year: dateObj.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
            });

            return (
              <div key={date}>
                <div className="flex items-center justify-between mb-2 px-1">
                  <p className="text-sm font-medium text-muted-foreground">{formattedDate}</p>
                  <p className="text-sm font-semibold">₱{dayTotal.toLocaleString()}</p>
                </div>
                <Card>
                  <CardContent className="p-0 divide-y">
                    {dayExpenses.map((expense) => {
                      const category = categories.find((c) => c.id === expense.categoryId);
                      const account = accounts.find((a) => a.id === expense.accountId);

                      return (
                        <div
                          key={expense.id}
                          className="flex items-center gap-3 p-3 hover:bg-muted/50 transition-colors"
                        >
                          <div
                            className="flex h-9 w-9 items-center justify-center rounded-lg text-lg shrink-0"
                            style={{ backgroundColor: `${category?.color ?? '#6b7280'}20` }}
                          >
                            {category?.icon ?? '📦'}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm truncate">
                              {category?.name ?? 'Unknown'}
                            </p>
                            <p className="text-xs text-muted-foreground truncate">
                              {account?.icon} {account?.name}
                              {expense.notes && ` · ${expense.notes}`}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            {expense.isRecurring && (
                              <Badge variant="secondary" className="text-xs">🔄</Badge>
                            )}
                            <p className="font-semibold text-sm whitespace-nowrap">
                              ₱{expense.amount.toLocaleString()}
                            </p>
                            <DropdownMenu>
                              <DropdownMenuTrigger render={<Button variant="ghost" size="sm" className="h-7 w-7 p-0" />}>
                                ⋮
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => setEditingExpense(expense)}>
                                  ✏️ Edit
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  className="text-destructive"
                                  onClick={() => deleteExpense(expense.id)}
                                >
                                  🗑️ Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>
              </div>
            );
          })}
        </div>
      )}

      {/* Edit Dialog */}
      <Dialog
        open={!!editingExpense}
        onOpenChange={(open) => !open && setEditingExpense(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Expense</DialogTitle>
          </DialogHeader>
          {editingExpense && (
            <ExpenseForm
              categories={categories}
              accounts={accounts}
              initialData={editingExpense}
              onSubmit={(data) => {
                updateExpense(editingExpense.id, data);
                setEditingExpense(null);
              }}
              onCancel={() => setEditingExpense(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Expense Form Component
function ExpenseForm({
  categories,
  accounts,
  initialData,
  onSubmit,
  onCancel,
}: {
  categories: { id: string; name: string; icon: string }[];
  accounts: { id: string; name: string; icon: string }[];
  initialData?: Expense;
  onSubmit: (data: Omit<Expense, 'id' | 'createdAt' | 'isRecurring'>) => void;
  onCancel: () => void;
}) {
  const [amount, setAmount] = useState(initialData?.amount?.toString() ?? '');
  const [categoryId, setCategoryId] = useState(initialData?.categoryId ?? (categories[0]?.id ?? ''));
  const [accountId, setAccountId] = useState(initialData?.accountId ?? (accounts[0]?.id ?? ''));
  const [date, setDate] = useState(
    initialData?.date
      ? new Date(initialData.date).toISOString().split('T')[0]
      : new Date().toISOString().split('T')[0]
  );
  const [notes, setNotes] = useState(initialData?.notes ?? '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFloat(amount);
    if (!parsedAmount || parsedAmount <= 0) return;
    if (!categoryId || !accountId) return;

    onSubmit({
      amount: parsedAmount,
      categoryId,
      accountId,
      date: new Date(date).toISOString(),
      notes: notes.trim(),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="amount">Amount (₱)</Label>
        <Input
          id="amount"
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
              <SelectItem key={c.id} value={c.id}>
                {c.icon} {c.name}
              </SelectItem>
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
              <SelectItem key={a.id} value={a.id}>
                {a.icon} {a.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="date">Date</Label>
        <Input
          id="date"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="notes">Notes (optional)</Label>
        <Input
          id="notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="e.g., Lunch with friends"
        />
      </div>

      <div className="flex gap-2 justify-end">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">
          {initialData ? 'Save Changes' : 'Add Expense'}
        </Button>
      </div>
    </form>
  );
}

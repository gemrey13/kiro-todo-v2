'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useStore } from '@/lib/store';
import { RecurringExpense, RecurringFrequency } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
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

const FREQUENCY_LABELS: Record<RecurringFrequency, string> = {
  daily: 'Daily',
  weekly: 'Weekly',
  monthly: 'Monthly',
};

export default function RecurringExpensesPage() {
  const {
    recurringExpenses,
    categories,
    accounts,
    addRecurringExpense,
    deleteRecurringExpense,
    toggleRecurringPause,
    processRecurringExpenses,
  } = useStore();

  const [isAddOpen, setIsAddOpen] = useState(false);

  // Process recurring expenses on page load
  useEffect(() => {
    processRecurringExpenses();
  }, [processRecurringExpenses]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">🔄 Recurring Expenses</h1>
          <p className="text-muted-foreground">
            {recurringExpenses.length} template{recurringExpenses.length !== 1 ? 's' : ''} ·{' '}
            {recurringExpenses.filter((r) => !r.isPaused).length} active
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/expenses">
            <Button variant="outline" size="sm">← Expenses</Button>
          </Link>
          <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
            <DialogTrigger render={<Button />}>
              + Add Recurring
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Recurring Expense</DialogTitle>
              </DialogHeader>
              <RecurringForm
                categories={categories}
                accounts={accounts}
                onSubmit={(data) => {
                  addRecurringExpense(data);
                  setIsAddOpen(false);
                }}
                onCancel={() => setIsAddOpen(false)}
              />
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Recurring Templates List */}
      {recurringExpenses.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-4xl mb-3">🔄</p>
            <p className="text-muted-foreground">No recurring expenses yet.</p>
            <p className="text-sm text-muted-foreground mt-1">
              Set up recurring expenses for bills, subscriptions, or regular payments.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {recurringExpenses.map((recurring) => {
            const category = categories.find((c) => c.id === recurring.categoryId);
            const account = accounts.find((a) => a.id === recurring.accountId);

            return (
              <Card key={recurring.id} className={recurring.isPaused ? 'opacity-60' : ''}>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <div className="flex items-center gap-2">
                    <div
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-lg"
                      style={{ backgroundColor: `${category?.color ?? '#6b7280'}20` }}
                    >
                      {category?.icon ?? '📦'}
                    </div>
                    <div>
                      <CardTitle className="text-sm">
                        {category?.name ?? 'Unknown'}
                      </CardTitle>
                      <p className="text-xs text-muted-foreground">
                        {account?.icon} {account?.name}
                      </p>
                    </div>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger render={<Button variant="ghost" size="sm" className="h-8 w-8 p-0" />}>
                      ⋮
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => toggleRecurringPause(recurring.id)}>
                        {recurring.isPaused ? '▶️ Resume' : '⏸️ Pause'}
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="text-destructive"
                        onClick={() => deleteRecurringExpense(recurring.id)}
                      >
                        🗑️ Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <p className="text-xl font-bold">₱{recurring.amount.toLocaleString()}</p>
                    <div className="flex items-center gap-2">
                      <Badge variant={recurring.isPaused ? 'secondary' : 'default'}>
                        {recurring.isPaused ? 'Paused' : FREQUENCY_LABELS[recurring.frequency]}
                      </Badge>
                    </div>
                  </div>
                  {recurring.notes && (
                    <p className="text-xs text-muted-foreground mt-2 truncate">{recurring.notes}</p>
                  )}
                  <p className="text-xs text-muted-foreground mt-1">
                    Started: {new Date(recurring.startDate).toLocaleDateString()}
                    {recurring.lastGeneratedDate && (
                      <> · Last: {new Date(recurring.lastGeneratedDate).toLocaleDateString()}</>
                    )}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

function RecurringForm({
  categories,
  accounts,
  onSubmit,
  onCancel,
}: {
  categories: { id: string; name: string; icon: string }[];
  accounts: { id: string; name: string; icon: string }[];
  onSubmit: (data: Omit<RecurringExpense, 'id' | 'createdAt' | 'lastGeneratedDate' | 'isPaused'>) => void;
  onCancel: () => void;
}) {
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? '');
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? '');
  const [frequency, setFrequency] = useState<RecurringFrequency>('monthly');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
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
      frequency,
      startDate: new Date(startDate).toISOString(),
      notes: notes.trim(),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="rec-amount">Amount (₱)</Label>
        <Input
          id="rec-amount"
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
        <Label>Frequency</Label>
        <Select value={frequency} onValueChange={(v) => setFrequency((v ?? 'monthly') as RecurringFrequency)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="daily">Daily</SelectItem>
            <SelectItem value="weekly">Weekly</SelectItem>
            <SelectItem value="monthly">Monthly</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="rec-start">Start Date</Label>
        <Input
          id="rec-start"
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="rec-notes">Notes (optional)</Label>
        <Input
          id="rec-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="e.g., Netflix subscription"
        />
      </div>

      <div className="flex gap-2 justify-end">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">Add Recurring</Button>
      </div>
    </form>
  );
}

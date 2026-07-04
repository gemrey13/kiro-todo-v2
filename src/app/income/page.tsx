'use client';

import { useState, useMemo } from 'react';
import { useStore } from '@/lib/store';
import { DEFAULT_INCOME_SOURCES } from '@/lib/constants';
import { Income } from '@/lib/types';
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

export default function IncomePage() {
  const { incomes, accounts, addIncome, updateIncome, deleteIncome } = useStore();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingIncome, setEditingIncome] = useState<Income | null>(null);
  const [filterAccount, setFilterAccount] = useState<string>('all');
  const [filterSource, setFilterSource] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Filter and sort incomes
  const filteredIncomes = useMemo(() => {
    let filtered = [...incomes];

    if (filterAccount !== 'all') {
      filtered = filtered.filter((i) => i.accountId === filterAccount);
    }
    if (filterSource !== 'all') {
      filtered = filtered.filter((i) => i.source === filterSource);
    }
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (i) =>
          i.notes.toLowerCase().includes(query) ||
          i.source.toLowerCase().includes(query)
      );
    }

    // Sort by date (newest first)
    filtered.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    return filtered;
  }, [incomes, filterAccount, filterSource, searchQuery]);

  // Group incomes by date
  const groupedIncomes = useMemo(() => {
    const groups: Record<string, Income[]> = {};
    filteredIncomes.forEach((income) => {
      const dateKey = income.date.split('T')[0];
      if (!groups[dateKey]) groups[dateKey] = [];
      groups[dateKey].push(income);
    });
    return groups;
  }, [filteredIncomes]);

  const totalFiltered = filteredIncomes.reduce((sum, i) => sum + i.amount, 0);

  // Get unique sources from existing incomes for filter
  const uniqueSources = useMemo(() => {
    const sources = new Set(incomes.map((i) => i.source));
    return Array.from(sources);
  }, [incomes]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">💰 Income</h1>
          <p className="text-muted-foreground">
            {filteredIncomes.length} record{filteredIncomes.length !== 1 ? 's' : ''} · ₱{totalFiltered.toLocaleString()}
          </p>
        </div>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger render={<Button />}>
            + Add Income
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Income</DialogTitle>
            </DialogHeader>
            <IncomeForm
              accounts={accounts}
              onSubmit={(data) => {
                addIncome(data);
                setIsAddOpen(false);
              }}
              onCancel={() => setIsAddOpen(false)}
            />
          </DialogContent>
        </Dialog>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <Input
          placeholder="Search income..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full sm:w-48"
        />
        <Select value={filterSource} onValueChange={(v) => setFilterSource(v ?? 'all')}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Source" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Sources</SelectItem>
            {uniqueSources.map((s) => {
              const sourceInfo = DEFAULT_INCOME_SOURCES.find((ds) => ds.label === s);
              return (
                <SelectItem key={s} value={s}>
                  {sourceInfo?.icon ?? '💰'} {s}
                </SelectItem>
              );
            })}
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

      {/* Income List */}
      {Object.keys(groupedIncomes).length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-4xl mb-3">💰</p>
            <p className="text-muted-foreground">No income recorded yet. Start tracking!</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {Object.entries(groupedIncomes).map(([date, dayIncomes]) => {
            const dayTotal = dayIncomes.reduce((sum, i) => sum + i.amount, 0);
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
                  <p className="text-sm font-semibold text-green-600">+₱{dayTotal.toLocaleString()}</p>
                </div>
                <Card>
                  <CardContent className="p-0 divide-y">
                    {dayIncomes.map((income) => {
                      const account = accounts.find((a) => a.id === income.accountId);
                      const sourceInfo = DEFAULT_INCOME_SOURCES.find((s) => s.label === income.source);

                      return (
                        <div
                          key={income.id}
                          className="flex items-center gap-3 p-3 hover:bg-muted/50 transition-colors"
                        >
                          <div className="flex h-9 w-9 items-center justify-center rounded-lg text-lg shrink-0 bg-green-100">
                            {sourceInfo?.icon ?? '💰'}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm truncate">
                              {income.source}
                            </p>
                            <p className="text-xs text-muted-foreground truncate">
                              {account?.icon} {account?.name}
                              {income.notes && ` · ${income.notes}`}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <p className="font-semibold text-sm text-green-600 whitespace-nowrap">
                              +₱{income.amount.toLocaleString()}
                            </p>
                            <DropdownMenu>
                              <DropdownMenuTrigger render={<Button variant="ghost" size="sm" className="h-7 w-7 p-0" />}>
                                ⋮
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => setEditingIncome(income)}>
                                  ✏️ Edit
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  className="text-destructive"
                                  onClick={() => deleteIncome(income.id)}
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
        open={!!editingIncome}
        onOpenChange={(open) => !open && setEditingIncome(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Income</DialogTitle>
          </DialogHeader>
          {editingIncome && (
            <IncomeForm
              accounts={accounts}
              initialData={editingIncome}
              onSubmit={(data) => {
                updateIncome(editingIncome.id, data);
                setEditingIncome(null);
              }}
              onCancel={() => setEditingIncome(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Income Form Component
function IncomeForm({
  accounts,
  initialData,
  onSubmit,
  onCancel,
}: {
  accounts: { id: string; name: string; icon: string }[];
  initialData?: Income;
  onSubmit: (data: Omit<Income, 'id' | 'createdAt'>) => void;
  onCancel: () => void;
}) {
  const [amount, setAmount] = useState(initialData?.amount?.toString() ?? '');
  const [accountId, setAccountId] = useState(initialData?.accountId ?? (accounts[0]?.id ?? ''));
  const [source, setSource] = useState(
    initialData?.source
      ? (DEFAULT_INCOME_SOURCES.find((s) => s.label === initialData.source)?.id ?? 'other')
      : DEFAULT_INCOME_SOURCES[0]?.id ?? ''
  );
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
    if (!accountId) return;

    const sourceLabel = DEFAULT_INCOME_SOURCES.find((s) => s.id === source)?.label ?? source;

    onSubmit({
      amount: parsedAmount,
      accountId,
      date: new Date(date).toISOString(),
      notes: notes.trim(),
      source: sourceLabel,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="income-amount">Amount (₱)</Label>
        <Input
          id="income-amount"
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
              <SelectItem key={s.id} value={s.id}>
                {s.icon} {s.label}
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
        <Label htmlFor="income-date">Date</Label>
        <Input
          id="income-date"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="income-notes">Notes (optional)</Label>
        <Input
          id="income-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="e.g., June salary, client payment"
        />
      </div>

      <div className="flex gap-2 justify-end">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" className="bg-green-600 hover:bg-green-700 text-white">
          {initialData ? 'Save Changes' : 'Add Income'}
        </Button>
      </div>
    </form>
  );
}

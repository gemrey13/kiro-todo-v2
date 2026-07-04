'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useStore } from '@/lib/store';
import { LEVEL_THRESHOLDS } from '@/lib/constants';
import { cn } from '@/lib/utils';

const navItems = [
  { href: '/', label: 'Dashboard', icon: '📊' },
  { href: '/expenses', label: 'Expenses', icon: '💳' },
  { href: '/income', label: 'Income', icon: '💰' },
  { href: '/accounts', label: 'Accounts', icon: '🏦' },
  { href: '/budgets', label: 'Budgets', icon: '🎯' },
  { href: '/achievements', label: 'Achievements', icon: '🏆' },
];

const secondaryNavItems = [
  { href: '/categories', label: 'Categories', icon: '🏷️' },
  { href: '/expenses/recurring', label: 'Recurring', icon: '🔄' },
];

export function Navigation() {
  const pathname = usePathname();
  const gamification = useStore((s) => s.gamification);

  const currentLevel = LEVEL_THRESHOLDS.find((l) => l.level === gamification.level);
  const nextLevel = LEVEL_THRESHOLDS.find((l) => l.level === gamification.level + 1);
  const xpForCurrentLevel = currentLevel?.xpRequired ?? 0;
  const xpForNextLevel = nextLevel?.xpRequired ?? gamification.xp;
  const xpProgress = nextLevel
    ? ((gamification.xp - xpForCurrentLevel) / (xpForNextLevel - xpForCurrentLevel)) * 100
    : 100;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t bg-background md:static md:border-r md:border-t-0">
      <div className="flex md:flex-col md:w-64 md:h-full md:p-4 md:gap-1">
        {/* Desktop header */}
        <div className="hidden md:block mb-4 px-3">
          <h1 className="text-xl font-bold">💰 ExpenseQuest</h1>
          <p className="text-xs text-muted-foreground mt-0.5">Track. Earn. Level Up.</p>

          {/* Mini XP bar */}
          <div className="mt-3 space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium">Lv.{gamification.level} {currentLevel?.title}</span>
              <span className="text-muted-foreground">🔥 {gamification.currentStreak}</span>
            </div>
            <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-700"
                style={{ width: `${xpProgress}%` }}
              />
            </div>
          </div>
        </div>

        {/* Main nav items */}
        <div className="flex w-full justify-around md:flex-col md:justify-start md:gap-0.5">
          {navItems.map((item) => {
            const isActive = pathname === item.href || 
              (item.href !== '/' && pathname.startsWith(item.href));
            
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex flex-col items-center gap-0.5 px-2 py-2 text-xs md:flex-row md:gap-3 md:rounded-lg md:px-3 md:py-2 md:text-sm transition-colors',
                  isActive
                    ? 'text-primary font-semibold md:bg-primary/10'
                    : 'text-muted-foreground hover:text-foreground md:hover:bg-muted'
                )}
              >
                <span className="text-lg md:text-base">{item.icon}</span>
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>

        {/* Secondary nav (desktop only) */}
        <div className="hidden md:block mt-4 pt-4 border-t">
          <p className="text-xs text-muted-foreground px-3 mb-2 font-medium uppercase tracking-wider">More</p>
          {secondaryNavItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
                  isActive
                    ? 'text-primary font-semibold bg-primary/10'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                )}
              >
                <span>{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}

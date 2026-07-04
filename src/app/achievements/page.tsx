'use client';

import { useMemo, useState } from 'react';
import { useStore } from '@/lib/store';
import { ACHIEVEMENTS, LEVEL_THRESHOLDS } from '@/lib/constants';
import { AchievementCategory } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

type TabValue = 'achievements' | 'leaderboard' | 'streaks';

export default function AchievementsPage() {
  const { gamification } = useStore();
  const [activeTab, setActiveTab] = useState<TabValue>('achievements');
  const [filterCategory, setFilterCategory] = useState<AchievementCategory | 'all'>('all');

  const currentLevel = LEVEL_THRESHOLDS.find((l) => l.level === gamification.level);
  const nextLevel = LEVEL_THRESHOLDS.find((l) => l.level === gamification.level + 1);
  const xpForCurrentLevel = currentLevel?.xpRequired ?? 0;
  const xpForNextLevel = nextLevel?.xpRequired ?? gamification.xp;
  const xpProgress = nextLevel
    ? ((gamification.xp - xpForCurrentLevel) / (xpForNextLevel - xpForCurrentLevel)) * 100
    : 100;

  const unlockedCount = Object.values(gamification.achievements).filter((a) => a.unlocked).length;
  const totalAchievements = ACHIEVEMENTS.length;

  return (
    <div className="space-y-6">
      {/* Header Stats */}
      <div>
        <h1 className="text-2xl font-bold">🏆 Achievements & Progress</h1>
        <p className="text-muted-foreground">
          {unlockedCount}/{totalAchievements} unlocked · Level {gamification.level} {currentLevel?.title}
        </p>
      </div>

      {/* XP & Level Card */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold text-lg">
                {gamification.level}
              </div>
              <div>
                <p className="font-bold text-lg">{currentLevel?.title ?? 'Beginner'}</p>
                <p className="text-sm text-muted-foreground">{gamification.xp.toLocaleString()} total XP</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold">🔥 {gamification.currentStreak}</p>
              <p className="text-xs text-muted-foreground">day streak</p>
            </div>
          </div>
          <div>
            <div className="flex justify-between text-xs text-muted-foreground mb-1">
              <span>Level {gamification.level}</span>
              <span>{nextLevel ? `${gamification.xp - xpForCurrentLevel} / ${xpForNextLevel - xpForCurrentLevel} XP` : 'MAX'}</span>
              {nextLevel && <span>Level {nextLevel.level}</span>}
            </div>
            <div className="w-full h-3 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-700"
                style={{ width: `${xpProgress}%` }}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as TabValue)}>
        <TabsList>
          <TabsTrigger value="achievements">🏅 Badges</TabsTrigger>
          <TabsTrigger value="leaderboard">📊 Leaderboard</TabsTrigger>
          <TabsTrigger value="streaks">📅 Streaks</TabsTrigger>
        </TabsList>

        <TabsContent value="achievements" className="mt-4">
          <AchievementsGrid
            achievements={gamification.achievements}
            filterCategory={filterCategory}
            onFilterChange={setFilterCategory}
          />
        </TabsContent>

        <TabsContent value="leaderboard" className="mt-4">
          <PersonalLeaderboard
            weeklyXP={gamification.weeklyXP}
            monthlyXP={gamification.monthlyXP}
          />
        </TabsContent>

        <TabsContent value="streaks" className="mt-4">
          <StreakCalendar
            streakHistory={gamification.streakHistory}
            currentStreak={gamification.currentStreak}
            longestStreak={gamification.longestStreak}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// ─── Achievements Grid ──────────────────────────────────────────────

function AchievementsGrid({
  achievements,
  filterCategory,
  onFilterChange,
}: {
  achievements: Record<string, { progress: number; unlocked: boolean; unlockedAt: string | null }>;
  filterCategory: AchievementCategory | 'all';
  onFilterChange: (cat: AchievementCategory | 'all') => void;
}) {
  const filtered = filterCategory === 'all'
    ? ACHIEVEMENTS
    : ACHIEVEMENTS.filter((a) => a.category === filterCategory);

  const categoryLabels: Record<AchievementCategory | 'all', string> = {
    all: 'All',
    streak: '🔥 Streaks',
    volume: '📊 Volume',
    savings: '💰 Savings',
    fun: '🎉 Fun',
  };

  return (
    <div className="space-y-4">
      {/* Filter Pills */}
      <div className="flex gap-2 flex-wrap">
        {(Object.keys(categoryLabels) as (AchievementCategory | 'all')[]).map((cat) => (
          <button
            key={cat}
            onClick={() => onFilterChange(cat)}
            className={`px-3 py-1.5 text-sm rounded-full border transition-colors ${
              filterCategory === cat
                ? 'bg-primary text-primary-foreground border-primary'
                : 'bg-background border-border hover:bg-muted'
            }`}
          >
            {categoryLabels[cat]}
          </button>
        ))}
      </div>

      {/* Badge Grid */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((achievement) => {
          const progress = achievements[achievement.id];
          const isUnlocked = progress?.unlocked ?? false;
          const currentProgress = progress?.progress ?? 0;
          const percentage = Math.min((currentProgress / achievement.maxProgress) * 100, 100);

          return (
            <Card
              key={achievement.id}
              className={`transition-all ${isUnlocked ? 'ring-2 ring-yellow-400/50 bg-yellow-50/30' : 'opacity-70'}`}
            >
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div className={`text-3xl ${isUnlocked ? '' : 'grayscale opacity-50'}`}>
                    {achievement.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm">{achievement.name}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{achievement.description}</p>
                    {isUnlocked ? (
                      <div className="flex items-center gap-2 mt-2">
                        <Badge className="bg-yellow-100 text-yellow-800 text-xs">✓ Unlocked</Badge>
                        <span className="text-xs text-muted-foreground">+{achievement.xpReward} XP</span>
                      </div>
                    ) : (
                      <div className="mt-2 space-y-1">
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span>{currentProgress}/{achievement.maxProgress}</span>
                          <span>{percentage.toFixed(0)}%</span>
                        </div>
                        <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full bg-blue-500 transition-all"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

// ─── Personal Leaderboard ──────────────────────────────────────────

function PersonalLeaderboard({
  weeklyXP,
  monthlyXP,
}: {
  weeklyXP: { weekStart: string; xpEarned: number }[];
  monthlyXP: { monthStart: string; xpEarned: number }[];
}) {
  const [view, setView] = useState<'weekly' | 'monthly'>('weekly');

  const sortedWeekly = useMemo(
    () => [...weeklyXP].sort((a, b) => b.xpEarned - a.xpEarned),
    [weeklyXP]
  );

  const sortedMonthly = useMemo(
    () => [...monthlyXP].sort((a, b) => b.xpEarned - a.xpEarned),
    [monthlyXP]
  );

  const currentWeekStart = getWeekStart(new Date());
  const currentMonthStart = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-01`;

  const normalizedData = view === 'weekly'
    ? sortedWeekly.map((w) => ({ period: w.weekStart, xpEarned: w.xpEarned }))
    : sortedMonthly.map((m) => ({ period: m.monthStart, xpEarned: m.xpEarned }));
  const currentPeriod = view === 'weekly' ? currentWeekStart : currentMonthStart;

  // Calculate trend
  const currentPeriodXP = normalizedData.find((d) => d.period === currentPeriod);
  const previousPeriodEntry = normalizedData.find((d) => d.period !== currentPeriod);
  
  let trend = '';
  if (currentPeriodXP && previousPeriodEntry) {
    const diff = ((currentPeriodXP.xpEarned - previousPeriodEntry.xpEarned) / previousPeriodEntry.xpEarned) * 100;
    if (diff > 0) trend = `📈 ${diff.toFixed(0)}% more than last ${view === 'weekly' ? 'week' : 'month'}!`;
    else if (diff < 0) trend = `📉 ${Math.abs(diff).toFixed(0)}% less than last ${view === 'weekly' ? 'week' : 'month'}`;
    else trend = '➡️ Same as last period';
  }

  return (
    <div className="space-y-4">
      {/* View Toggle */}
      <div className="flex gap-2">
        <button
          onClick={() => setView('weekly')}
          className={`px-3 py-1.5 text-sm rounded-full border transition-colors ${
            view === 'weekly' ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'
          }`}
        >
          📅 Weekly
        </button>
        <button
          onClick={() => setView('monthly')}
          className={`px-3 py-1.5 text-sm rounded-full border transition-colors ${
            view === 'monthly' ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'
          }`}
        >
          📆 Monthly
        </button>
      </div>

      {/* Trend Message */}
      {trend && (
        <Card>
          <CardContent className="p-3">
            <p className="text-sm font-medium">{trend}</p>
          </CardContent>
        </Card>
      )}

      {/* Leaderboard Table */}
      {normalizedData.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-4xl mb-3">📊</p>
            <p className="text-muted-foreground">No XP history yet.</p>
            <p className="text-sm text-muted-foreground mt-1">Start logging expenses to see your leaderboard!</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {normalizedData.map((entry, index) => {
            const period = entry.period;
            const isCurrent = period === currentPeriod;
            const isPersonalBest = index === 0;

            const formattedPeriod = view === 'weekly'
              ? `Week of ${new Date(period).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
              : new Date(period + 'T00:00:00').toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

            return (
              <Card
                key={period}
                className={`transition-all ${
                  isCurrent ? 'ring-2 ring-blue-400/50 bg-blue-50/30' : ''
                } ${isPersonalBest ? 'ring-2 ring-yellow-400/50' : ''}`}
              >
                <CardContent className="p-3 flex items-center gap-3">
                  <div className="text-lg font-bold text-muted-foreground w-8 text-center">
                    #{index + 1}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-sm">
                      {formattedPeriod}
                      {isCurrent && <Badge className="ml-2 text-xs">Current</Badge>}
                      {isPersonalBest && <Badge variant="secondary" className="ml-2 text-xs bg-yellow-100 text-yellow-800">🏆 Best</Badge>}
                    </p>
                  </div>
                  <p className="font-bold text-sm">{entry.xpEarned.toLocaleString()} XP</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Streak Calendar ──────────────────────────────────────────────

function StreakCalendar({
  streakHistory,
  currentStreak,
  longestStreak,
}: {
  streakHistory: string[];
  currentStreak: number;
  longestStreak: number;
}) {
  // Generate last 84 days (12 weeks) for the calendar
  const days = useMemo(() => {
    const result: { date: string; hasActivity: boolean }[] = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = 83; i >= 0; i--) {
      const d = new Date(today.getTime() - i * 86400000);
      const dateStr = d.toISOString().split('T')[0];
      result.push({
        date: dateStr,
        hasActivity: streakHistory.includes(dateStr),
      });
    }
    return result;
  }, [streakHistory]);

  // Group by weeks (7 days)
  const weeks = useMemo(() => {
    const result: typeof days[] = [];
    for (let i = 0; i < days.length; i += 7) {
      result.push(days.slice(i, i + 7));
    }
    return result;
  }, [days]);

  return (
    <div className="space-y-4">
      {/* Streak Stats */}
      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-3xl font-bold">🔥 {currentStreak}</p>
            <p className="text-xs text-muted-foreground mt-1">Current Streak</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-3xl font-bold">⭐ {longestStreak}</p>
            <p className="text-xs text-muted-foreground mt-1">Longest Streak</p>
          </CardContent>
        </Card>
      </div>

      {/* Calendar Heatmap */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Activity (Last 12 Weeks)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-1">
            {weeks.map((week, weekIndex) => (
              <div key={weekIndex} className="flex flex-col gap-1">
                {week.map((day) => (
                  <div
                    key={day.date}
                    title={`${day.date}${day.hasActivity ? ' ✓' : ''}`}
                    className={`w-3.5 h-3.5 rounded-sm transition-colors ${
                      day.hasActivity
                        ? 'bg-green-500'
                        : 'bg-muted'
                    }`}
                  />
                ))}
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2 mt-3 text-xs text-muted-foreground">
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded-sm bg-muted" />
              <span>No activity</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded-sm bg-green-500" />
              <span>Logged expense</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Recent Streak History */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent Activity Days</CardTitle>
        </CardHeader>
        <CardContent>
          {streakHistory.length === 0 ? (
            <p className="text-center text-muted-foreground py-4">No activity yet</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {[...streakHistory].reverse().slice(0, 30).map((date) => (
                <Badge key={date} variant="secondary" className="text-xs">
                  {new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </Badge>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// ─── Utilities ──────────────────────────────────────────────────────

function getWeekStart(date: Date): string {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  return d.toISOString().split('T')[0];
}

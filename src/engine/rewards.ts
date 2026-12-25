export type DailyLoginReward = { credits: number; gems: number };

export function dailyLoginReward(incomePerMinute: number, streak: number): DailyLoginReward {
  const safeIncome = Number.isFinite(incomePerMinute) ? Math.max(0, incomePerMinute) : 0;
  const safeStreak = Number.isFinite(streak) ? Math.max(1, Math.floor(streak)) : 1;
  const minutes = safeStreak === 7 ? 30 : safeStreak === 15 ? 60 : safeStreak === 30 ? 120 : Math.min(20, 2 + safeStreak);
  const gems = safeStreak === 7 ? 5 : safeStreak === 15 ? 10 : safeStreak === 30 ? 30 : 0;
  const rawCredits = safeIncome * minutes;
  const credits = Number.isFinite(rawCredits)
    ? Math.max(1, Math.min(Number.MAX_SAFE_INTEGER, Math.floor(rawCredits)))
    : Number.MAX_SAFE_INTEGER;
  return { credits, gems };
}

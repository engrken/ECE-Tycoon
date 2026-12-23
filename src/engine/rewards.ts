export type DailyLoginReward = { credits: number; gems: number };

export function dailyLoginReward(incomePerMinute: number, streak: number): DailyLoginReward {
  const safeStreak = Math.max(1, Math.floor(streak));
  const minutes = safeStreak === 7 ? 30 : safeStreak === 15 ? 60 : safeStreak === 30 ? 120 : Math.min(20, 2 + safeStreak);
  const gems = safeStreak === 7 ? 5 : safeStreak === 15 ? 10 : safeStreak === 30 ? 30 : 0;
  return { credits: Math.max(1, Math.floor(Math.max(0, incomePerMinute) * minutes)), gems };
}

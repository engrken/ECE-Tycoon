export const MAX_CAREER_LEVEL = 10_000;
export const xpForNextLevel = (level: number) => Math.floor(150 * Math.pow(Math.max(1, level), 1.38));

export type CareerProgressState = {
  careerXp: number;
  careerLevel: number;
  gems: number;
  credits: number;
  totalCareerXpEarned: number;
};

export function applyCareerXp<T extends CareerProgressState>(state: T, amount: number): T {
  if (!Number.isFinite(amount) || amount <= 0) return state;

  let xp = Math.max(0, state.careerXp) + amount;
  let level = Math.min(MAX_CAREER_LEVEL, Math.max(1, Math.floor(state.careerLevel)));
  let gemsEarned = 0;
  let creditsEarned = 0;

  while (level < MAX_CAREER_LEVEL && xp >= xpForNextLevel(level)) {
    xp -= xpForNextLevel(level);
    level += 1;
    gemsEarned += 1;
    creditsEarned += 80 * level;
  }

  // Keep the capped profile below its next threshold so its save remains valid.
  if (level >= MAX_CAREER_LEVEL) {
    xp = Math.min(xp, xpForNextLevel(MAX_CAREER_LEVEL) - 1);
  }

  const safeAdd = (left: number, right: number) =>
    Math.min(Number.MAX_SAFE_INTEGER, Math.max(0, left) + Math.max(0, right));

  return {
    ...state,
    careerXp: xp,
    careerLevel: level,
    gems: safeAdd(state.gems, gemsEarned),
    credits: safeAdd(state.credits, creditsEarned),
    totalCareerXpEarned: safeAdd(state.totalCareerXpEarned, amount)
  };
}
export function rankForLevel(level: number): string {
  if (level < 5) return 'Apprentice';
  if (level < 10) return 'Bench Technician';
  if (level < 20) return 'Junior ECE';
  if (level < 30) return 'Licensed ECE';
  if (level < 40) return 'Senior Design Engineer';
  if (level < 50) return 'Principal Architect';
  if (level < 60) return 'Fab Director';
  const tier = Math.floor((level - 60) / 10) + 1;
  return `Distinguished Fellow ${toRoman(tier)}`;
}
function toRoman(value: number): string {
  const pairs: [number, string][] = [[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']];
  let remaining = Math.max(1, Math.floor(value)); let result = '';
  for (const [number, glyph] of pairs) while (remaining >= number) { result += glyph; remaining -= number; }
  return result;
}

export const xpForNextLevel = (level: number) => Math.floor(150 * Math.pow(Math.max(1, level), 1.38));
export function rankForLevel(level: number): string {
  if (level < 5) return 'Apprentice';
  if (level < 10) return 'Bench Technician';
  if (level < 20) return 'Junior Engineer';
  if (level < 30) return 'Electronics Engineer';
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

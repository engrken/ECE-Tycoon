export function compact(value: number): string {
  if (!Number.isFinite(value)) return '0';
  const units = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi'];
  let n = Math.max(0, value), i = 0;
  while (n >= 1000 && i < units.length - 1) { n /= 1000; i++; }
  return `${n >= 100 ? n.toFixed(0) : n >= 10 ? n.toFixed(1) : n.toFixed(2).replace(/0+$/, '').replace(/\.$/, '')}${units[i]}`;
}
export const peso = (value: number) => `₱${compact(value)}`;

export function pluralize(count: number, singular: string, plural = singular + 's') {
  return `${count} ${count === 1 ? singular : plural}`;
}

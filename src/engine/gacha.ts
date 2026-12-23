export type GachaRarity = 'Common' | 'Rare' | 'Epic' | 'Legendary';
export type GachaTier = 'basic' | 'premium';

export const ENGINEER_GACHA_RATES: Record<GachaTier, Record<GachaRarity, number>> = {
  basic: { Common: 55, Rare: 30, Epic: 12, Legendary: 3 },
  premium: { Common: 20, Rare: 40, Epic: 30, Legendary: 10 }
};

export const EQUIPMENT_GACHA_RATES: Record<GachaTier, Record<GachaRarity, number>> = {
  basic: { Common: 30, Rare: 40, Epic: 22, Legendary: 8 },
  premium: { Common: 10, Rare: 30, Epic: 40, Legendary: 20 }
};

const RARITIES: GachaRarity[] = ['Common', 'Rare', 'Epic', 'Legendary'];

export function withPatentDropBonus(rates: Record<GachaRarity, number>, enabled: boolean) {
  if (!enabled) return rates;
  return { ...rates, Common: Math.max(0, rates.Common - 2), Epic: rates.Epic + 1.5, Legendary: rates.Legendary + 0.5 };
}

export function rollRarity(rates: Record<GachaRarity, number>, random = Math.random): GachaRarity {
  const roll = random() * 100;
  let threshold = 0;
  for (const rarity of RARITIES) {
    threshold += rates[rarity];
    if (roll < threshold) return rarity;
  }
  return 'Legendary';
}

export function equipmentRarity(boost: number): GachaRarity {
  if (boost > 0.26) return 'Legendary';
  if (boost > 0.20) return 'Epic';
  if (boost > 0.10) return 'Rare';
  return 'Common';
}

export function pickByRarity<T>(items: T[], rarity: GachaRarity, getRarity: (item: T) => GachaRarity, random = Math.random): T {
  const matching = items.filter(item => getRarity(item) === rarity);
  if (matching.length === 0) {
    throw new Error(`No items are configured for the ${rarity} rarity pool.`);
  }
  const roll = random();
  if (!Number.isFinite(roll) || roll < 0 || roll >= 1) {
    throw new RangeError('Gacha random source must return a finite value in [0, 1).');
  }
  return matching[Math.floor(roll * matching.length)];
}

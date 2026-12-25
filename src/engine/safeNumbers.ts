/** Clamp accumulated player values to the range accepted by the save schema. */
export const MAX_SAFE_GAME_VALUE = Number.MAX_SAFE_INTEGER;
export const MAX_SAVE_PROGRESSION_LEVEL = 5_000;

export function canIncreaseProgressionLevel(level: number): boolean {
  return Number.isSafeInteger(level) && level >= 0 && level < MAX_SAVE_PROGRESSION_LEVEL;
}

/** Add non-negative values without allowing an Infinity/unsafe save value. */
export function addWithinSafeRange(left: number, right: number, maximum = MAX_SAFE_GAME_VALUE): number {
  const limit = Number.isFinite(maximum) && maximum >= 0 ? maximum : MAX_SAFE_GAME_VALUE;
  const safeLeft = Number.isFinite(left) ? Math.max(0, left) : 0;
  const safeRight = Number.isNaN(right) || right <= 0 ? 0 : Number.isFinite(right) ? right : limit;
  const sum = safeLeft + safeRight;
  return Math.min(limit, Number.isFinite(sum) ? sum : limit);
}

/** Foreground simulation ticks are expected every second; cap delayed callbacks. */
export const MAX_FOREGROUND_TICK_SECONDS = 5;
export function clampTickSeconds(seconds: number): number {
  if (!Number.isFinite(seconds)) return 0;
  return Math.min(MAX_FOREGROUND_TICK_SECONDS, Math.max(0, seconds));
}

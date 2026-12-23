import type { GameState } from '../types/game';
import { getCountryCampaign } from '../data/countries';

/**
 * Starts a country's industrial progression from the standard Garage Bench
 * opening. Career level, Gems, engineers, equipment, perks, settings, and
 * player-wide lifetime records stay with the player; the country's factory
 * economy, facilities, research, upgrades, and Tape-Out run start fresh.
 *
 * This is the shared campaign initializer for future country launches. Planned
 * countries remain unavailable until their content is promoted to "active".
 */
export function createCountryCampaignStart(
  game: GameState,
  countryId: string,
  now = Date.now()
): GameState {
  const country = getCountryCampaign(countryId);
  if (country.id !== countryId || country.status !== 'active') {
    throw new Error(`Country campaign "${countryId}" is not available yet.`);
  }

  return {
    ...game,
    activeCountryId: country.id,
    credits: country.startingCredits,
    patentCredits: 0,
    prestigeCount: 0,
    runLifetimeCredits: country.startingCredits,
    unlockedFacilityIds: [country.startingFacilityId],
    activeFacilityId: country.startingFacilityId,
    upgradeLevels: {},
    rdLevels: {},
    boostEndsAt: 0,
    speedBoostEndsAt: 0,
    batchProgress: 0,
    lastSavedAt: now
  };
}

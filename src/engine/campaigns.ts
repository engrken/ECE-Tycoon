import type { CountryCampaignProgress, GameState } from '../types/game';
import { COUNTRY_CAMPAIGNS } from '../data/countries';

function campaignSnapshot(game: GameState): CountryCampaignProgress {
  return {
    credits: game.credits,
    patentCredits: game.patentCredits,
    prestigeCount: game.prestigeCount,
    runLifetimeCredits: game.runLifetimeCredits,
    unlockedFacilityIds: [...game.unlockedFacilityIds],
    activeFacilityId: game.activeFacilityId,
    upgradeLevels: { ...game.upgradeLevels },
    facilityStates: { ...(game.facilityStates || {}) },
    rdLevels: { ...game.rdLevels },
    boostEndsAt: game.boostEndsAt,
    speedBoostEndsAt: game.speedBoostEndsAt,
    batchProgress: game.batchProgress,
    campaignPlaySeconds: game.campaignPlaySeconds,
    patentNodes: [...game.patentNodes],
    flow: game.flow
  };
}

function freshCountryCampaign(countryId: string): CountryCampaignProgress {
  const country = COUNTRY_CAMPAIGNS.find(item => item.id === countryId);
  if (!country) throw new Error(`Unknown country campaign "${countryId}".`);
  return {
    credits: country.startingCredits,
    patentCredits: 0,
    prestigeCount: 0,
    runLifetimeCredits: country.startingCredits,
    unlockedFacilityIds: [country.startingFacilityId],
    activeFacilityId: country.startingFacilityId,
    upgradeLevels: {},
    facilityStates: {},
    rdLevels: {},
    boostEndsAt: 0,
    speedBoostEndsAt: 0,
    batchProgress: 0,
    campaignPlaySeconds: 0,
    patentNodes: [],
    flow: undefined
  };
}

/** Add or refresh the active country's snapshot before every durable save. */
export function withActiveCountryCampaignSnapshot(game: GameState): GameState {
  return {
    ...game,
    countryCampaigns: {
      ...(game.countryCampaigns || {}),
      [game.activeCountryId]: campaignSnapshot(game)
    }
  };
}

/**
 * Activates an available country, resuming its saved industrial progress or
 * starting it at the standard 420-credit Garage Bench opening. Player-wide
 * career, currencies, engineers, equipment, perks, and settings are retained.
 */
export function activateCountryCampaign(game: GameState, countryId: string, now = Date.now()): GameState {
  const country = COUNTRY_CAMPAIGNS.find(item => item.id === countryId);
  if (!country || country.status !== 'active') {
    throw new Error(`Country campaign "${countryId}" is not available yet.`);
  }

  const previousCampaigns = {
    ...(game.countryCampaigns || {}),
    [game.activeCountryId]: campaignSnapshot(game)
  };
  const target = previousCampaigns[countryId] || freshCountryCampaign(countryId);
  return {
    ...game,
    ...target,
    activeCountryId: countryId,
    countryCampaigns: { ...previousCampaigns, [countryId]: target },
    // A resumed factory continues from now; time spent in another country is not paid out.
    flow: target.flow && { ...target.flow, at: now },
    // An unclaimed Welcome Back amount belongs to the country being left.
    pendingOfflineCredits: 0,
    pendingOfflineMs: 0,
    lastSavedAt: now
  };
}

/** Backward-compatible descriptive alias for future market-launch flows. */
export const createCountryCampaignStart = activateCountryCampaign;

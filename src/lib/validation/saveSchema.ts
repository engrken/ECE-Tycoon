import { z } from 'zod';
const finite = z.number().finite().nonnegative();
const counter = z.number().int().nonnegative();
const countryCampaignProgress = z.object({
  credits: finite,
  patentCredits: finite,
  prestigeCount: counter,
  runLifetimeCredits: finite,
  unlockedFacilityIds: z.array(z.string()),
  activeFacilityId: z.string(),
  upgradeLevels: z.record(z.string(), counter),
  rdLevels: z.record(z.string(), counter),
  boostEndsAt: finite,
  speedBoostEndsAt: finite,
  batchProgress: finite,
  campaignPlaySeconds: finite,
  patentNodes: z.array(z.string())
});

export const SaveSchema = z.object({
  saveVersion: counter, contentVersion: z.string(), activeCountryId: z.string().min(2).max(64).regex(/^[a-z0-9-]+$/), countryCampaigns: z.record(z.string(), countryCampaignProgress), credits: finite, gems: finite, patentCredits: finite,
  careerXp: finite, careerLevel: z.number().int().min(1), totalCareerXpEarned: finite,
  prestigeCount: counter, wildcardShards: finite, runLifetimeCredits: finite, lastSavedAt: finite,
  unlockedFacilityIds: z.array(z.string()), activeFacilityId: z.string(),
  upgradeLevels: z.record(z.string(), counter), rdLevels: z.record(z.string(), counter),
  engineerIds: z.array(z.string()), engineerStars: z.record(z.string(), z.number().int().min(0).max(5)),
  engineerMastery: z.record(z.string(), counter),
  activeTeam: z.record(z.string(), z.string()), equipmentIds: z.array(z.string()), ownedPerks: z.array(z.string()),
  boostEndsAt: finite, speedBoostEndsAt: finite, batchProgress: finite, totalDispatches: finite,
  boardsInspected: finite, totalPlaySeconds: finite, campaignPlaySeconds: finite, tasksClaimed: z.array(z.string()),
  dailyDispatches: finite, dailyBoardsInspected: finite, dailyPlaySeconds: finite, dailyUpgradeCount: finite,
  dailyResearchCount: finite, dailyCollectionCount: finite, dailyTaskGemsClaimed: z.number().int().min(0).max(10),
  dailyTaskGemRewards: z.record(z.string(), counter), dailyGemClaims: z.number().int().min(0).max(3), dailyAdFreeClaims: z.number().int().min(0).max(5),
  dailyRewardClaimed: counter, dailyRewardStreak: counter, lastDailyClaimAt: finite,
  dailyEngineerPulls: counter, dailyEquipmentPulls: counter, dailyPullResetDate: z.string(),
  totalUpgradesPurchased: counter, totalResearchPurchased: counter, totalFacilityUnlocks: counter,
  patentNodes: z.array(z.string()),
  settings: z.object({ music: z.number().finite().min(0).max(100), sounds: z.number().finite().min(0).max(100),
    mute: z.boolean(), haptics: z.boolean(), unitPaths: z.boolean() }),
  lastSeenContentVersion: z.string()
}).passthrough();
export function validateSave(input: unknown) { return SaveSchema.parse(input); }

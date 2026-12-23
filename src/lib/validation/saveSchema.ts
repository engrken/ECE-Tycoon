import { z } from 'zod';
const finite = z.number().finite().nonnegative();
export const SaveSchema = z.object({
  saveVersion: z.number().int().nonnegative(), contentVersion: z.string(), credits: finite, gems: finite,
  patentCredits: finite, careerXp: finite, careerLevel: z.number().int().min(1), totalCareerXpEarned: finite,
  prestigeCount: z.number().int().nonnegative(), wildcardShards: finite, runLifetimeCredits: finite, lastSavedAt: finite,
  unlockedFacilityIds: z.array(z.string()), activeFacilityId: z.string(), upgradeLevels: z.record(z.string(), z.number().int().nonnegative()),
  rdLevels: z.record(z.string(), z.number().int().nonnegative()), engineerIds: z.array(z.string()),
  engineerStars: z.record(z.string(), z.number().int().min(0).max(5)), activeTeam: z.record(z.string(), z.string()),
  equipmentIds: z.array(z.string()), ownedPerks: z.array(z.string()), boostEndsAt: finite, speedBoostEndsAt: finite,
  batchProgress: finite, totalDispatches: finite, boardsInspected: finite, totalPlaySeconds: finite,
  tasksClaimed: z.array(z.string()), dailyDispatches: finite, dailyBoardsInspected: finite, dailyPlaySeconds: finite, dailyUpgradeCount: finite, dailyResearchCount: finite, dailyCollectionCount: finite, dailyGemClaims: z.number().int().min(0).max(3),
  dailyRewardClaimed: z.number().int().nonnegative(), dailyRewardStreak: z.number().int().nonnegative(), lastDailyClaimAt: finite, dailyEngineerPulls: z.number().int().nonnegative(), dailyEquipmentPulls: z.number().int().nonnegative(), dailyPullResetDate: z.string(),
  patentNodes: z.array(z.string()), settings: z.object({ music: z.number().min(0).max(100), sounds: z.number().min(0).max(100), mute: z.boolean(), haptics: z.boolean(), unitPaths: z.boolean() }),
  lastSeenContentVersion: z.string()
}).passthrough();
export function validateSave(input: unknown) { return SaveSchema.parse(input); }

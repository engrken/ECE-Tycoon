import { z } from 'zod';
import { batchCapacity } from '../../engine/prestige';
import { MAX_CAREER_LEVEL, xpForNextLevel } from '../../engine/progression';
import { MAX_SAVE_PROGRESSION_LEVEL } from '../../engine/safeNumbers';
import { isFlowState } from '../../engine/flow/validate';
import type { FlowState } from '../../engine/flow/types';
const progressionLevel = z.number().int().nonnegative().max(MAX_SAVE_PROGRESSION_LEVEL);
const finite = z.number().finite().nonnegative().max(Number.MAX_SAFE_INTEGER);
const counter = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
const facilityStates = z.record(z.string(), z.object({
  upgradeLevels: z.record(z.string(), progressionLevel),
  flow: z.custom<FlowState>(isFlowState).optional()
})).optional();
const countryCampaignProgress = z.object({
  facilityStates,
  credits: finite,
  patentCredits: finite,
  prestigeCount: counter,
  runLifetimeCredits: finite,
  unlockedFacilityIds: z.array(z.string()),
  activeFacilityId: z.string(),
  upgradeLevels: z.record(z.string(), progressionLevel),
  rdLevels: z.record(z.string(), progressionLevel),
  boostEndsAt: finite,
  speedBoostEndsAt: finite,
  batchProgress: finite,
  campaignPlaySeconds: finite,
  patentNodes: z.array(z.string()),
  flow: z.custom<FlowState>(isFlowState).optional()
}).superRefine((value, context) => {
  if (value.batchProgress >= batchCapacity(value)) {
    context.addIssue({ code: 'custom', path: ['batchProgress'], message: 'Batch progress must remain below the next dispatch capacity.' });
  }
});

export const SaveSchema = z.object({
  saveVersion: counter, contentVersion: z.string(), activeCountryId: z.string().min(2).max(64).regex(/^[a-z0-9-]+$/), countryCampaigns: z.record(z.string(), countryCampaignProgress), credits: finite, gems: finite, patentCredits: finite,
  careerXp: finite, careerLevel: z.number().int().min(1).max(MAX_CAREER_LEVEL), totalCareerXpEarned: finite,
  prestigeCount: counter, wildcardShards: finite, runLifetimeCredits: finite, lastSavedAt: finite, pendingOfflineCredits: finite, pendingOfflineMs: finite,
  unlockedFacilityIds: z.array(z.string()), activeFacilityId: z.string(),
  upgradeLevels: z.record(z.string(), progressionLevel), rdLevels: z.record(z.string(), progressionLevel),
  engineerIds: z.array(z.string()), engineerStars: z.record(z.string(), z.number().int().min(0).max(5)),
  engineerMastery: z.record(z.string(), progressionLevel),
  activeTeam: z.record(z.string(), z.string()), equipmentIds: z.array(z.string()), ownedPerks: z.array(z.string()),
  boostEndsAt: finite, speedBoostEndsAt: finite, batchProgress: finite, totalDispatches: finite,
  boardsInspected: finite, totalPlaySeconds: finite, campaignPlaySeconds: finite, tasksClaimed: z.array(z.string()),
  dailyDispatches: finite, dailyBoardsInspected: finite, dailyPlaySeconds: finite, dailyUpgradeCount: finite,
  dailyResearchCount: finite, dailyCollectionCount: finite, dailyTaskGemsClaimed: z.number().int().min(0).max(10),
  dailyTaskGemRewards: z.record(z.string(), counter), dailyGemClaims: z.number().int().min(0).max(3), dailyAdFreeClaims: z.number().int().min(0).max(5),
  dailyRewardedAdsShown: z.number().int().min(0).max(3), lastRewardedAdAt: finite,
  dailyRewardClaimed: counter, dailyRewardStreak: counter, lastDailyClaimAt: finite,
  dailyEngineerPulls: counter, dailyEquipmentPulls: counter, dailyPullResetDate: z.string(),
  totalUpgradesPurchased: counter, totalResearchPurchased: counter, totalFacilityUnlocks: counter,
  patentNodes: z.array(z.string()), facilityStates,
  flow: z.custom<FlowState>(isFlowState).optional(),
  settings: z.object({ music: z.number().finite().min(0).max(100), sounds: z.number().finite().min(0).max(100),
    mute: z.boolean(), haptics: z.boolean(), unitPaths: z.boolean() }),
  lastSeenContentVersion: z.string(), tutorialCompleted: z.boolean()
}).passthrough().superRefine((value, context) => {
  if (value.careerXp >= xpForNextLevel(value.careerLevel)) {
    context.addIssue({ code: 'custom', path: ['careerXp'], message: 'Career XP must be below the current level-up threshold.' });
  }
  if (value.batchProgress >= batchCapacity(value)) {
    context.addIssue({ code: 'custom', path: ['batchProgress'], message: 'Batch progress must remain below the next dispatch capacity.' });
  }
});
export function validateSave(input: unknown) { return SaveSchema.parse(input); }

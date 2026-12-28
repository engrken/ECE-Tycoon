import type { FlowState } from '../engine/flow/types';
export type UpgradeGroup = 'FACILITY' | 'LINE' | 'STATIONS';
export type TabId = 'shop' | 'facilities' | 'floor' | 'rd' | 'team';
export type Facility = { id: string; name: string; short: string; sector: number; unlockCost: number; income: number; subtitle: string };
export type Engineer = { id: string; name: string; role: 'Lead' | 'Diagnostics' | 'Supply' | 'QA'; rarity: 'Common' | 'Rare' | 'Epic' | 'Legendary'; boost: number };
export type Equipment = { id: string; name: string; category: 'Bench' | 'Factory' | 'RF/Comms' | 'Fab'; stat: 'Assembly Speed' | 'Line Income' | 'Diagnostic Speed' | 'Station Income' | 'QA Speed'; boost: number };
/** Upgrades, rooms and the live line of a facility that is not currently being run. */
export type FacilityState = { upgradeLevels: Record<string, number>; flow?: FlowState };
export type CountryCampaignProgress = {
  facilityStates?: Record<string, FacilityState>;
  credits: number;
  patentCredits: number;
  prestigeCount: number;
  runLifetimeCredits: number;
  unlockedFacilityIds: string[];
  activeFacilityId: string;
  upgradeLevels: Record<string, number>;
  rdLevels: Record<string, number>;
  boostEndsAt: number;
  speedBoostEndsAt: number;
  batchProgress: number;
  campaignPlaySeconds: number;
  patentNodes: string[];
  /** Live units in this country's factory. Absent until the line first runs. */
  flow?: FlowState;
};
export type GameSettings = { music: number; sounds: number; mute: boolean; haptics: boolean; unitPaths: boolean };
export type GameState = {
  saveVersion: number; contentVersion: string; activeCountryId: string; countryCampaigns: Record<string, CountryCampaignProgress>; credits: number; gems: number; patentCredits: number;
  careerXp: number; careerLevel: number; totalCareerXpEarned: number; prestigeCount: number; wildcardShards: number;
  runLifetimeCredits: number; lastSavedAt: number; pendingOfflineCredits: number; pendingOfflineMs: number; unlockedFacilityIds: string[]; activeFacilityId: string;
  upgradeLevels: Record<string, number>; rdLevels: Record<string, number>; engineerIds: string[];
  engineerStars: Record<string, number>; engineerMastery: Record<string, number>; activeTeam: Record<string, string>; equipmentIds: string[];
  ownedPerks: string[]; boostEndsAt: number; speedBoostEndsAt: number; batchProgress: number;
  totalDispatches: number; boardsInspected: number; totalPlaySeconds: number; campaignPlaySeconds: number; tasksClaimed: string[];
  dailyDispatches: number; dailyBoardsInspected: number; dailyPlaySeconds: number; dailyUpgradeCount: number; dailyResearchCount: number; dailyCollectionCount: number; dailyTaskGemsClaimed: number; dailyTaskGemRewards: Record<string, number>; dailyGemClaims: number; dailyAdFreeClaims: number; dailyRewardedAdsShown: number; lastRewardedAdAt: number;
  dailyRewardClaimed: number; dailyRewardStreak: number; lastDailyClaimAt: number; dailyEngineerPulls: number; dailyEquipmentPulls: number; dailyPullResetDate: string;
  totalUpgradesPurchased: number; totalResearchPurchased: number; totalFacilityUnlocks: number;
  facilityStates?: Record<string, FacilityState>;
  patentNodes: string[]; flow?: FlowState; settings: GameSettings; lastSeenContentVersion: string; tutorialCompleted: boolean;
};

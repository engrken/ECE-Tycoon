export type CountryCampaignStatus = 'active' | 'planned';

export type CountryCampaignDefinition = {
  id: string;
  code: string;
  name: string;
  flag: string;
  status: CountryCampaignStatus;
  startingCredits: number;
  startingFacilityId: string;
  tagline: string;
  launchOrder: number;
};

// The first national campaign is the Philippines. Future markets are deliberately
// catalogued but not playable until their own content and balance are ready.
export const COUNTRY_CAMPAIGNS: CountryCampaignDefinition[] = [
  {
    id: 'philippines',
    code: 'PH',
    name: 'Philippines',
    flag: '🇵🇭',
    status: 'active',
    startingCredits: 420,
    startingFacilityId: 'garage-bench',
    tagline: 'The first national electronics-industry build.',
    launchOrder: 1
  },
  {
    id: 'south-korea',
    code: 'KR',
    name: 'South Korea',
    flag: '🇰🇷',
    status: 'planned',
    startingCredits: 420,
    startingFacilityId: 'garage-bench',
    tagline: 'A fresh national industry campaign when expansion opens.',
    launchOrder: 2
  },
  {
    id: 'taiwan',
    code: 'TW',
    name: 'Taiwan',
    flag: '🇹🇼',
    status: 'planned',
    startingCredits: 420,
    startingFacilityId: 'garage-bench',
    tagline: 'A fresh national industry campaign when expansion opens.',
    launchOrder: 3
  }
];

export const INITIAL_COUNTRY_ID = 'philippines';

export function getCountryCampaign(countryId: string): CountryCampaignDefinition {
  const match = COUNTRY_CAMPAIGNS.find(country => country.id === countryId);
  return match ?? COUNTRY_CAMPAIGNS.find(country => country.id === INITIAL_COUNTRY_ID)!;
}

export const PLANNED_COUNTRY_CAMPAIGNS = COUNTRY_CAMPAIGNS
  .filter(country => country.status === 'planned')
  .sort((a, b) => a.launchOrder - b.launchOrder);

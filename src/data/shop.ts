import { NO_ADS_PRODUCT_ID } from '../engine/monetization';

// Internal product catalog only. The displayed price must come from Google Play.
export const SHOP_OFFERS = [
  {
    id: NO_ADS_PRODUCT_ID,
    productId: 'no_ads_lifetime',
    title: 'NO ADS · LIFETIME',
    purchaseType: 'ONE-TIME NON-CONSUMABLE · GOOGLE PLAY',
    detail: 'Disables every ad placement and replaces rewarded videos with five shared instant claims per day across Gems, standard engineer hires and standard equipment crates. Speed and income boosts need no ad: 5 minutes a claim, up to 20 minutes each. Requires server-side purchase verification of Google Play ownership.'
  },
  {
    id: 'double-income',
    productId: 'double_income_lifetime',
    title: 'DOUBLE INCOME',
    purchaseType: 'ONE-TIME NON-CONSUMABLE · GOOGLE PLAY',
    detail: 'Permanent income upgrade. Available only after Google Play product setup and server-side purchase verification.'
  },
  {
    id: 'master-engineers',
    productId: 'master_engineers_lifetime',
    title: 'MASTER ENGINEERS PACK',
    purchaseType: 'ONE-TIME NON-CONSUMABLE · GOOGLE PLAY',
    detail: 'Engineer collection offer. Available only after Google Play product setup and server-side purchase verification.'
  }
];

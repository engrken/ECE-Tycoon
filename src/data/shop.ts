import { NO_ADS_PRODUCT_ID } from '../engine/monetization';

// Internal catalog keys only; real Play product IDs/prices must come from Play Console.
export const SHOP_OFFERS = [
  {
    id: NO_ADS_PRODUCT_ID,
    productId: 'no_ads_lifetime',
    title: 'NO ADS · LIFETIME',
    price: 'GOOGLE PLAY PRICE',
    purchaseType: 'ONE-TIME NON-CONSUMABLE · GOOGLE PLAY',
    detail: 'Planned lifetime ad-removal entitlement. Not purchasable until Google Play Billing and server-side ownership verification are configured.'
  },
  { id: 'double-income', productId: 'double_income_lifetime', title: 'DOUBLE INCOME', price: 'GOOGLE PLAY PRICE', purchaseType: 'ONE-TIME NON-CONSUMABLE · GOOGLE PLAY', detail: 'Planned permanent income upgrade. Not purchasable until a verified Google Play product is configured.' },
  { id: 'master-engineers', productId: 'master_engineers_lifetime', title: 'MASTER ENGINEERS PACK', price: 'GOOGLE PLAY PRICE', purchaseType: 'ONE-TIME NON-CONSUMABLE · GOOGLE PLAY', detail: 'Planned engineer collection offer. Not purchasable until a verified Google Play product is configured.' }
];

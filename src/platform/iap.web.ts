// There is no Google Play billing in a browser: every purchase path stays closed.
export type Purchase = {
  productId: string; store: string; purchaseToken?: string | null;
  purchaseState?: string; isAcknowledgedAndroid?: boolean;
};
type Options = {
  onPurchaseSuccess?: (purchase: Purchase) => void;
  onPurchaseError?: (error: Error) => void;
  onError?: (error: Error) => void;
};
const unavailable = async () => { throw new Error('Purchases are available only in the Android app.'); };
const state = {
  connected: false, products: [] as { id: string; displayPrice: string }[],
  fetchProducts: async (_request: unknown) => {}, requestPurchase: async (_request: unknown) => unavailable(),
  finishTransaction: async (_request: unknown) => {}, reconnect: async () => false
};
export function useIAP(_options: Options) { return state; }
export async function getAvailablePurchases(): Promise<Purchase[]> { return []; }

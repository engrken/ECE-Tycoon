export type PurchaseResult = { success: boolean; productId: string };
export interface BillingAdapter {
  purchaseProduct(productId: string): Promise<PurchaseResult>;
  restorePurchases(): Promise<string[]>;
}

// Fail closed until Google Play Billing is connected to server-side purchase verification.
// Never report a local purchase as successful or trust imported save entitlements.
export class UnavailableBillingAdapter implements BillingAdapter {
  async purchaseProduct(_productId: string): Promise<PurchaseResult> {
    throw new Error('Google Play Billing is not configured. No purchase was opened and no item was granted.');
  }

  async restorePurchases(): Promise<string[]> {
    throw new Error('Purchase restoration is unavailable until verified Google Play ownership is configured.');
  }
}

export const billing: BillingAdapter = new UnavailableBillingAdapter();

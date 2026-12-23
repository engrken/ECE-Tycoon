import { isKnownMockProductId } from '../../engine/monetization';

export type PurchaseResult = { success: boolean; productId: string };
export interface BillingAdapter { purchaseProduct(productId: string): Promise<PurchaseResult>; restorePurchases(): Promise<string[]>; }
// Test-only adapter. It validates the local catalog but never opens Play Billing or creates a receipt.
export class MockBillingAdapter implements BillingAdapter {
  async purchaseProduct(productId: string): Promise<PurchaseResult> {
    return { success: isKnownMockProductId(productId), productId };
  }
  async restorePurchases(): Promise<string[]> { return []; }
}
export const billing: BillingAdapter = new MockBillingAdapter();

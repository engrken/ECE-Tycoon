export type PurchaseResult = { success: boolean; productId: string };
export interface BillingAdapter { purchaseProduct(productId: string): Promise<PurchaseResult>; restorePurchases(): Promise<string[]>; }
export class MockBillingAdapter implements BillingAdapter {
  async purchaseProduct(productId: string): Promise<PurchaseResult> { return { success: true, productId }; }
  async restorePurchases(): Promise<string[]> { return []; }
}
export const billing: BillingAdapter = new MockBillingAdapter();

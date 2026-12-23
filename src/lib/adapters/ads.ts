export type AdResult = { completed: boolean };
export interface AdServiceAdapter {
  // Call onShown exactly once when an actual placement is displayed, never for a failed load.
  showRewarded(onShown: () => void): Promise<AdResult>;
}
export class MockAdAdapter implements AdServiceAdapter {
  async showRewarded(onShown: () => void): Promise<AdResult> {
    onShown();
    await new Promise(resolve => setTimeout(resolve, 5000));
    return { completed: true };
  }
}
export const adService: AdServiceAdapter = new MockAdAdapter();

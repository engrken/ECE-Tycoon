export type AdResult = { completed: boolean };
export interface AdServiceAdapter { showRewarded(): Promise<AdResult>; }
export class MockAdAdapter implements AdServiceAdapter {
  async showRewarded(): Promise<AdResult> { await new Promise(resolve => setTimeout(resolve, 5000)); return { completed: true }; }
}
export const adService: AdServiceAdapter = new MockAdAdapter();

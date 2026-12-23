export type AdResult = { completed: boolean };
export interface AdServiceAdapter {
  showRewarded(onShown: () => void): Promise<AdResult>;
}

export class UnavailableAdAdapter implements AdServiceAdapter {
  async showRewarded(_onShown: () => void): Promise<AdResult> {
    throw new Error('Rewarded advertising is not configured for this build. No ad was shown and no reward was granted.');
  }
}

export const adService: AdServiceAdapter = new UnavailableAdAdapter();

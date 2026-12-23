# Bench to Fab — Ads and No Ads policy

**Status:** Design and mock implementation on `cloud-save-foundation`. No live ad network or store billing is enabled.

## Advertising policy

- There are no forced interstitial ads, launch ads, banner ads, or ad walls.
- The only planned advertising format is an optional rewarded placement. The player chooses an explicit reward action before an ad request may begin.
- A reward is granted only after the rewarded-ad adapter reports completion. Cancelling or leaving the reward flow does not grant the reward.
- In the TEST build, the rewarded-ad adapter is a five-second local simulation. It does not contact an ad network and does not display video.
- A future production ad adapter requires a separate consent/privacy review and store-policy check before it can replace the mock adapter.

## Lifetime No Ads offer

| Item | Proposed configuration |
|---|---|
| Display name | NO ADS · LIFETIME |
| Existing entitlement key | `no-forced-ads` (retained so existing saves keep ownership) |
| Suggested Philippine price | **₱149.00 one-time** |
| Billing type | Non-consumable / lifetime; not a subscription |
| Ad behavior | Disables every ad placement and ad request |
| Reward replacement | Five instant ad-free reward claims per calendar day |
| Shared claim pool | Income boost, speed boost, Silicon Cores, free engineer hire, free equipment crate, and doubled offline earnings |
| Reset | Midnight using the device's local calendar date |

The five daily claims replace optional rewarded-video opportunities for players who purchase No Ads. They do not remove existing game limits such as the daily free-hire, free-crate, and free-gem caps. This avoids turning the purchase into unlimited boosts or unlimited collection pulls.

The ₱149.00 amount is a proposed in-game price for a future production store listing, not a live Play Store price or a charge in this TEST build. Localized price display, applicable taxes, and Play Billing product configuration must be confirmed in the Play Console before release.

## Other shop products

Double Income and Master Engineers Pack remain separate one-time mock offers. Their existing display prices and gameplay effects are not changed in this cycle.

## Release boundary

The app still uses `MockAdAdapter` and `MockBillingAdapter`. The shop says **TEST PURCHASE**, confirms that no Google Play Billing flow opens, and grants only local test entitlements. Do not add AdMob, Google Play Billing, payment processing, subscriptions, or production product IDs without an explicit implementation/release review.

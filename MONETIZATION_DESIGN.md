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

The ₱149.00 amount is a proposed future Play Store price, not a live price or charge in this TEST build. Localized pricing, taxes, and product setup need confirmation in Play Console before release.

## Other shop products

Double Income and Master Engineers Pack remain separate one-time mock offers. Their existing display prices and gameplay effects are unchanged.

## Release boundary

The app still uses `MockAdAdapter` and `MockBillingAdapter`. The shop says **TEST PURCHASE**, and the app does not open Google Play Billing or charge money. Do not add AdMob, Play Billing, subscriptions, or production product IDs without a separate explicit implementation/release review.


## Gap audit and production requirements

### Findings from the source audit

- The only current ad-service call site is the opt-in rewarded action handler. No banner, interstitial, launch-ad, or ad-wall placement is wired into the app.
- The No Ads entitlement and daily replacement claims are local-save state in this TEST build. The save can be exported/imported and is not proof of a real Play purchase.
- Mock billing does not create Google Play receipts. Restore Purchases therefore returns no products in TEST mode and cannot recover an entitlement after clearing app data or reinstalling.
- The local daily reset uses the Android device's calendar date. A player can change the device clock; this is acceptable for offline simulation but not an authoritative production rewards clock.
- Shop product IDs are now allow-listed in the mock adapter and store, including bounded consumable IDs. A local grant is checkpointed after the reward or item is applied.

### Required before real monetization

1. Add Google Play Billing with fixed product IDs: No Ads as a non-consumable one-time product; credit/gem bundles as consumables only if they are retained.
2. Handle purchase pending, purchased, cancelled, failed, and already-owned states. Grant only after Play confirms a completed purchase; acknowledge/consume purchases correctly and idempotently.
3. Restore/query owned non-consumables on startup and on explicit Restore Purchases. A restored Play entitlement must re-enable No Ads even after the local save is deleted.
4. Keep store ownership separate from editable game-save JSON. Never trust `ownedPerks` imported from JSON as proof of payment. Validate purchase tokens with the Play Developer API or a trusted backend before treating a live entitlement as purchased.
5. Handle refunds, revocations, chargebacks, duplicate purchase callbacks, pending payment, and network/offline states without granting or removing entitlements incorrectly.
6. Use a trusted day-boundary source or anti-clock-tampering policy for production daily limits. The current device-local reset must not be treated as abuse-resistant.
7. Complete privacy policy, consent and age/audience review before serving personalized/non-personalized ads. The TEST adapter has no ad SDK and collects no ad data.
8. Configure price and localized product metadata in Play Console; the displayed ₱149.00 is a proposed price only and must not be treated as live pricing.
9. Verify the exact SDK, Android permissions/manifest changes, Play Billing acknowledgement, ad reward verification, and tester-license accounts before a production build.

No live SDK or purchase-verification backend is included in this cycle. The current implementation stays offline/mock-only until those prerequisites and release credentials are available.

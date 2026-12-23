# Bench to Fab — Ads and No Ads policy

**Status:** Design and mock implementation on `cloud-save-foundation`. No live ad network or store billing is enabled.

## Advertising policy

- There are **zero forced ads**: no interstitials, launch/app-open ads, banners, pop-ups, auto-play video, ad walls, or ads inserted between gameplay actions.
- The only allowed format is an **optional rewarded ad**. The player must tap a clearly labelled reward button; the game never prompts, interrupts, or auto-opens an ad.
- Free players may see at most **3 rewarded ad impressions per local calendar day**, shared across all reward actions, with a **10-minute minimum cooldown** between shown ads. Three is a ceiling, not a target; watching zero ads is always fine.
- The daily allowance is consumed when a placement is actually shown, even if the player later cancels or closes it. A placement that fails to load before it is shown does not consume a slot. The in-game reward is granted only after the placement completes.
- The cap/cooldown status is visible wherever rewarded actions are offered, including the production floor, team recruitment, shop rewards, and the offline-reward panel.
- The daily counter resets at local midnight, but the 10-minute cooldown carries across midnight. The local clock remains a TEST/offline limitation and is not tamper-resistant. The saved impression timestamp is monotonic, so a clock rollback during ad loading cannot move the last-shown time backwards.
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

The five daily claims replace optional rewarded-video opportunities for players who purchase No Ads. The free-player limit of three completed rewarded ads per day is replaced by up to five instant ad-free claims per day. Claims are shared across eligible boosts, gems, free engineer/equipment pulls, and doubled offline earnings. They do not remove existing daily free-hire, free-crate, or free-gem caps.

The ₱149.00 amount is a proposed future Play Store price, not a live price or charge in this TEST build. Localized pricing, taxes, and product setup need confirmation in Play Console before release.

## Other shop products

Double Income and Master Engineers Pack remain separate one-time mock offers. Their existing display prices and gameplay effects are unchanged.

## Release boundary

The app still uses `MockAdAdapter` and `MockBillingAdapter`. The shop says **TEST PURCHASE**, and the app does not open Google Play Billing or charge money. Do not add AdMob, Play Billing, subscriptions, or production product IDs without a separate explicit implementation/release review.


## Gap audit and production requirements

### Findings from the source audit

- The only current ad-service call site is the opt-in rewarded action handler. No banner, interstitial, launch-ad, pop-up, auto-play, or ad-wall placement is wired into the app.
- Free-player frequency is capped at three shown rewarded placements per local day with a ten-minute cooldown; the cap is shared across all rewards and enforced in the engine, store, and UI.
- The No Ads entitlement and daily replacement claims are local-save state in this TEST build. The save can be exported/imported and is not proof of a real Play purchase.
- Mock billing does not create Google Play receipts. Restore Purchases therefore returns no products in TEST mode and cannot recover an entitlement after clearing app data or reinstalling.
- The daily frequency counter uses the Android device's calendar date. A player can change the device clock; this is acceptable for offline simulation but not an authoritative production rewards clock. The cooldown timestamp is preserved across midnight, cannot be moved backwards by a wall-clock rollback during ad loading, and counts an ad impression even if the player cancels.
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

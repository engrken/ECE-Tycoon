# Bench to Fab — Real Ads and Google Play Billing

**Status:** Production monetization is not connected. Simulated ads, mock billing, local fake purchase grants, and mock-only economy bonuses have been removed. The application fails closed until the real providers and server verification are ready.

## Advertising policy

- The intended format is optional rewarded video only. The player explicitly taps a reward action; the game must never interrupt production or automatically open an ad.
- No interstitial, launch/app-open, banner, pop-up, autoplay, or ad-wall placement is planned.
- The planned free-player policy is a maximum of three rewarded impressions per local calendar day, shared across reward actions, with a ten-minute cooldown between shown impressions. These limits must be enforced by trusted server policy for production; the device clock is not authoritative.
- A reward must not be granted based only on the mobile SDK's client callback. The production implementation must use a verified server-side reward callback, unique transaction/impression identifier, and idempotent reward ledger.
- Failed loads, cancelled views, incomplete views, invalid signatures, duplicate callbacks, or server failures must not grant rewards.

## Lifetime No Ads product

- Planned product: **NO ADS · LIFETIME**, a non-consumable one-time purchase.
- It must disable every ad placement and ad request.
- Intended replacement benefit: five instant ad-free reward claims per calendar day, shared across eligible boosts, gems, hires, crates, and doubled offline earnings.
- Final product ID, product metadata, and localized price must be configured in Google Play Console. No price is hard-coded as authoritative in the app.
- Ownership must be restored from Google Play and verified by the backend. The editable local save is not proof of ownership.
- The current app intentionally does not grant this benefit. Save schema v11 clears the retired local `no-forced-ads` flag and local ad-free claim counters. Current-version JSON imports also strip all locally stored perk flags.

## Other planned products

Double Income and Master Engineers Pack are planned non-consumable products. Gem and credit bundles may be consumables. Fixed product IDs must be registered in Play Console and versioned in a server-owned catalog before any client purchase flow is enabled. Dynamic product IDs and locally generated prices are not valid billing products.

## Current implementation state

- The former `MockAdAdapter` and its five-second countdown have been removed. The current adapter rejects without reporting an impression or granting a reward.
- The former `MockBillingAdapter` and store method that granted local No Ads, Double Income, Master Engineers, gem, and credit products have been removed. The current billing adapter rejects purchase and restore requests.
- The Shop has no placeholder prices or TEST PURCHASE controls. Ad and purchase actions are visibly unavailable.
- The economy no longer applies the old mock Double Income or Master Engineers purchase multipliers.
- Save schema v11 removes the mock entitlement and rewarded-claim state from schema-v10 saves. Current-schema JSON imports cannot reintroduce `ownedPerks`.
- Gem-paid recruitment and normal gameplay rewards remain separate from monetization.

## Real native integrations

The project currently uses Expo SDK 58 and React Native 0.88. The official Expo/OpenIAP guidance lists SDK 58 / React Native 0.88 as a validated baseline for `expo-iap`; IAP requires a custom native development build and physical-device testing. Native dependencies cannot be tested in Expo Go.

The planned billing implementation uses `expo-iap` with Google Play Billing. The app must fetch product details from Play, use fixed product identifiers, handle purchase lifecycle events, send purchase tokens to a trusted backend, and only grant after the backend confirms purchase state and records the token idempotently.

The planned ads implementation uses Google Mobile Ads for React Native. This is a native dependency and needs the real Android AdMob App ID and rewarded ad unit ID in the Expo config. The app must gather and apply required consent before SDK initialization. Native changes require a new Android build.

## Server-side verification and account requirements

Before enabling purchases, the backend must:
1. Verify submitted purchase tokens using the Google Play Developer API for the exact package/product.
2. Accept only purchases in the PURCHASED state; pending purchases grant nothing.
3. Record each globally unique purchase token and product ID with an idempotent uniqueness constraint.
4. Acknowledge non-consumables and consume consumables correctly so Google Play does not refund unacknowledged purchases.
5. Restore current entitlement state, process voided/refunded/revoked purchases, and handle duplicate callbacks safely.
6. Bind entitlement delivery to a trusted player identity and keep purchase ownership separate from editable JSON saves.

Before enabling rewarded ads, the backend must validate the ad network's server-side verification signature and transaction ID, enforce reward policy, and persist an idempotent reward ledger before the app receives the reward.

## Release blockers

- Real AdMob account, app ID, rewarded unit ID, consent/privacy configuration, and live ad-policy review.
- Play Console products, product IDs, localized metadata/prices, license tester setup, and Play Developer API access.
- Backend purchase verification credentials and idempotent purchase/entitlement storage.
- Verified AdMob server-side reward callback and replay-protected reward ledger.
- Cloud Save security: database-enforced per-guest isolation is not yet enabled, and the backend save validator remains behind the mobile save schema. Cloud Save must stay disabled until those issues are corrected and reviewed.
- Native SDK build, successful typecheck/Expo Doctor, Android package/signature verification, physical-device purchase/ad tests, privacy checks, and production signing.

No live ad or billing credentials, store configuration, database mutation, deployment, build, or purchase submission was performed as part of this source change. Any external account fees or spending must be reviewed before action.


## Server source foundation

The backend contains a source-only `billing/verify` route. It signs a short-lived server-side JWT with the Play service-account key, queries Google ProductPurchaseV2 for the fixed package/product/token, accepts only PURCHASED state, and records only a SHA-256 token hash. The Android client persists the entitlement before acknowledging the non-consumable. The required `play_purchase_tokens` SQL is review-only and has not been applied. Checkout remains disabled until Play Console SKUs, server credentials, the reviewed table, the operator gates, and backend deployment are complete.

## Android Google Play Billing client

The Android app uses `expo-iap` / OpenIAP for one-time products. It queries localized product metadata and `displayPrice` from Google Play; no local price is authoritative. Purchase callbacks send the Play purchase token to the ProductPurchaseV2 backend verifier. Only an exact product in PURCHASED state returns an entitlement. The app persists that entitlement, then calls `finishTransaction({ isConsumable: false })` to acknowledge the non-consumable. `autoFinishTransactions` is disabled so the native module cannot acknowledge before server verification.

On launch and from Settings, the app queries products still owned by the Google Play account and re-verifies each. A temporary store/backend failure does not clear existing local ownership. Refund/voided-purchase reconciliation remains a release blocker; startup restoration does not replace RTDN or the Voided Purchases API.


### Readiness gate and database budget

The public readiness endpoint is fail-closed behind two server-only flags, `GAME_PLAY_BILLING_ENABLED` and `GAME_PLAY_PURCHASE_LEDGER_READY`, both false by default. The status check validates OAuth but deliberately performs no Neon query. The purchase ledger is accessed only during an actual verification request, not when the player opens the Shop. Do not set these flags until Play products, Developer API permissions, SQL review/application, and backend deployment are complete.


## No Ads lifetime replacement benefit

When the backend has verified the lifetime No Ads non-consumable and the entitlement is present in the trusted local save, the app enables five shared instant claims per local calendar day. Claims can be spent on the 2-minute income boost, 2-minute speed boost, +5 Gems, a standard engineer hire, a standard equipment crate, or doubled offline Credits. All uses consume the same `dailyAdFreeClaims` counter. Duplicate engineers beyond five stars become one Wildcard Shard; duplicate equipment returns one Gem. No ad SDK or video is requested for these claims. Premium gem-paid hires/crates remain separate.

The five-claim counter currently uses the device's local calendar day because the game is offline-first. Local clock manipulation is not authoritative protection. Before public monetization release, move this counter to a trusted server ledger bound to verified No Ads ownership and add refund/revocation synchronization. This is not a production anti-abuse guarantee.


## No Ads lifetime replacement benefit — current source behavior

When the backend has verified the lifetime No Ads non-consumable and the entitlement is present in the trusted local save, the app enables **five shared instant claims per local calendar day**. The player can spend them on a two-minute double-income boost, a two-minute double-speed boost, +5 Gems, a standard engineer hire, a standard equipment crate, or doubled offline Credits. All six actions consume the same `dailyAdFreeClaims` counter; premium gem-funded hires/crates remain separate. Duplicate engineers beyond five stars convert to one Wildcard Shard, and duplicate equipment returns one Gem. No AdMob SDK, video, or ad request is used for these instant claims.

Players without a verified No Ads entitlement cannot use the instant claims. While the rewarded-ad provider remains unconfigured, free-player reward buttons stay unavailable and grant nothing.

**Anti-abuse limitation:** this daily counter is currently reset against the device's local calendar date for offline play. A user who controls the device clock may manipulate the reset. Server-authoritative daily claim accounting, tied to verified entitlement state and refund/revocation processing, is required before the No Ads benefit can be treated as tamper-resistant for a public release.

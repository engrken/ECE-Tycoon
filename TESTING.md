# Bench to Fab: ECE Tycoon — Tester Guide

**Target build:** 1.0.9 (Android version code 5)  
**Package:** `com.benchtofab.ecetycoon`  
**Release channel:** INTERNAL  
**Distribution:** Android APK shared directly with invited testers; not a Play Store release. The temporary GitHub artifact itself is readable by repository readers.

## Country campaign checks for the next device test

These are acceptance checks for the next APK; they have **not** been device-tested yet.

- A fresh install identifies the Philippines as the active national campaign.
- The Facilities screen shows South Korea and Taiwan as planned expansions without allowing either to be selected.
- A pre-country save migrates to save schema version 12 and keeps its existing Philippine Credits, unlocked facilities, facility selection, upgrades, R&D, boosts, and batch progress.
- A saved game contains a Philippines campaign snapshot matching its active factory progression and Patent Tree.
- A schema-version-6 save migrates its existing top-level Patent Tree into the active campaign (Philippines in this release) without changing its unlocked nodes. Schema-version-7 saves initialize each country's new automation-playtime counter to zero without copying the shared player-wide timer.
- Each country's Patent Credits and Patent Tree are independent; spending a Patent Credit or unlocking a node in one campaign must not change another country's tree.
- When a future country is promoted to playable, activating it should create a fresh 420-Credit Garage Bench campaign; returning to the Philippines or another saved country should restore that country's own facilities and upgrades.
- Career level and XP, Gems, engineers, equipment, account perks, settings, and player-wide career records remain shared when a country campaign changes; Patent Credits, Patent Tree nodes, factory progression, Tape-Out, and the Auto-Unlock Upgrades 15-second cadence remain country-specific.

## Build and installation status

The manual-only **Build ECE Tycoon Test APK** workflow from [PR #3](https://github.com/engrken/ECE-Tycoon/pull/3) is merged on `main`. It runs `npm run check:assets`, the app TypeScript check, the full `npm run test:systems` regression suite (57 scenarios), Expo Doctor, Android prebuild, and a Gradle release-variant APK build, then verifies the package ID, version, embedded JavaScript bundle, APK signature, and source revision. It uses the standard `ubuntu-24.04` GitHub-hosted runner; no EAS build or paid/larger runner is configured. The APK artifact consumes included Actions storage, so check current storage headroom before dispatch. <https://docs.github.com/en/actions/reference/runners/github-hosted-runners>

**How to dispatch correctly:** Open GitHub **Actions → Build ECE Tycoon Test APK**. The workflow definition is now present on both `main` and `cloud-save-foundation`, so either branch is selectable in the Actions branch selector. Select either branch, tick `confirm_tester_build`, and click **Run workflow**. The job always checks out `cloud-save-foundation` explicitly as the game source, records that exact source commit in the artifact, and refuses to run unless the dispatch is from one of those two allowed branches and the confirmation checkbox is enabled. The workflow remains manual-only; pushing commits to either branch does not start a build.

**Current build status (25 December 2026):** Run [51727528363](https://github.com/engrken/ECE-Tycoon/actions/runs/51727528363) correctly checked out `cloud-save-foundation` and passed dependency installation plus the artwork manifest check (83 PNG imports; 16 engineers; 24 equipment items; 5 sectors; 4 role badges). It failed at the app TypeScript check. The reported IAP API-type and GameSheet prop-scope errors were corrected in source commit `82d793b8ff0849b16341718ef3cd92f2065a22cf`. The full app typecheck has not yet been rerun against that commit, so this is not a passing build. Gameplay regression tests, Expo Doctor, Android prebuild, Gradle, APK verification, and artifact upload were skipped. No APK is available.

After the source fix is confirmed by one final manual run, download the `bench-to-fab-v1.0.9-test-apk` artifact, extract the APK, and share the APK file with the internal testers. GitHub workflow artifacts require repository read access. Because this repository is public, they are not a private/invite-only distribution mechanism. <https://docs.github.com/en/actions/how-tos/manage-workflow-runs/download-workflow-artifacts>

The APK uses the Expo-generated Android debug/test signing configuration. It is suitable for internal device testing, not Google Play. A future production release needs a private production signing key; if the signing certificate changes, testers must uninstall the test build before installing that production release.

On the Android device:
1. Download the APK file shared by the project owner. (The GitHub Actions artifact can also be downloaded by anyone with repository read access while it is retained.)
2. Approve the Android “install unknown apps” prompt for the browser or file manager when asked.
3. Install and launch **Bench to Fab: ECE Tycoon**.
4. Keep the app installed during testing. Before uninstalling, clearing app storage, or resetting progress, open Settings and export the save as JSON. This protects local progress because the first tester build does not have cloud recovery.

Use the same generated debug/test keystore for subsequent v1.0.x tester builds. Production signing will use a different private key and is a separate release milestone. If an update is signed with a different key, Android may refuse an in-place update; uninstalling can erase locally stored progress.

## Tester scope and important limitations

This first tester release is for **offline core-gameplay and usability feedback**.

- Game progress is stored locally on the current device.
- Guest Cloud Save is disabled in this build while server-side database hardening is pending.
- Rewarded ads remain disabled. Google Play Billing is wired in source, but checkout stays gated until Play products, service-account credentials, the ledger table, operator flags, and backend deployment are complete. There are no simulated videos or fake purchase grants.
- No leaderboard, multiplayer, cross-device save recovery, or Play Store distribution is included.
- Export a JSON save before reinstalling or resetting. Imported saves are schema-validated.

## Manual test checklist

- [ ] **First-run guide:** On a fresh install, continue from What's New and confirm the five-step quick start explains the Philippines campaign, Floor production, Facilities, Team, R&D, tasks, and local-save backup. Complete the guide and confirm it does not reopen on restart.
- [ ] **Repeatable guide:** Open Settings → How to Play, move forward and backward, skip the guide, and confirm reopening it still works after app restart.
- [ ] **Existing save migration:** Update a pre-v12 local save and confirm the game does not force the first-run tutorial; Settings → How to Play remains available.
- [ ] **Fresh launch:** Install and open the app. Confirm the splash screen, app name/icon, and Garage Bench Floor screen appear without a crash.
- [ ] **Portrait layout:** Confirm the app remains portrait and the bottom tabs do not overlap Android gesture/navigation controls.
- [ ] **Offline operation:** Enable Airplane Mode, relaunch the game, and confirm the local game loads and remains playable.
- [ ] **Idle production:** Leave the Floor open. Confirm credits and batch progress increase, and a completed batch dispatch updates the counters.
- [ ] **Active station work:** Tap any production station and confirm batch progress advances by 5% (plus any Rush Diagnostics bonus); verify the 4-second global cooldown prevents rapid repeated boosts and any completed batch updates payouts and counters.
- [ ] **Navigation:** Open Shop, Facilities, Floor, R&D, and Team. Check that each screen loads and can be scrolled/tapped.
- [ ] **Upgrades:** Purchase an affordable Floor upgrade and confirm its cost, level, and income/production effect.
- [ ] **Upgrade specialization:** Confirm Intake, Conveyor, Dispatch, and Diagnostic Speed increase batch progress; Facility Revenue and Revenue / Unit raise Income/Min; each Batch Capacity level adds two work slots and one board to each dispatch; Lot Bonus increases batch-completion credits; Instant Fix occasionally adds a bonus inspected board.
- [ ] **Batch summary:** Confirm the Floor displays current work slots, boards per dispatch, XP, and credit payout; verify these values respond to the relevant upgrades and Patent Tree effects.
- [ ] **R&D specialization:** Confirm Batch Yield increases batch payout, Component Sourcing and ISO QA raise income, ESD Conveyor increases production speed, Rush Diagnostics improves station work, Auto-Testing Jigs add inspected boards per batch, and R&D Automation discounts later research costs.
- [ ] **Facilities:** Inspect locked and unlocked campus nodes. Confirm later sectors explain their prerequisites and cannot be unlocked ahead of the previous sector.
- [ ] **Research:** Purchase an affordable R&D upgrade and inspect Patent Tree descriptions/effects.
- [ ] **Team and equipment:** Inspect engineer profiles, assign an engineer, inspect equipment, and verify the roster/boost display.
- [ ] **Recruitment:** Try Basic engineer and equipment pulls. Confirm the revealed item enters the collection and the displayed rarity rates are visible.
- [ ] **Tasks and daily rewards:** Make progress toward tasks, claim a completed task, and claim the daily login reward once.
- [ ] **Offline earnings:** Close or background the app, return later, and verify the Welcome Back earnings calculation and claim flow.
- [ ] **Monetization fail-closed behavior:** Confirm reward buttons and shop purchase controls are disabled and never show a fake countdown, fake price, fake receipt, or locally granted item.
- [ ] **Audio and haptics:** Use Test Sound, adjust volume/mute, and toggle haptics.
- [ ] **Local save persistence:** Play, close, and reopen. Confirm progress persists.
- [ ] **Export/import:** Export a JSON save, make a small amount of new progress, import the earlier save, and confirm the previous snapshot is restored.
- [ ] **Reset warning:** Open Reset Progress but cancel it. Confirm progress is unchanged.
- [ ] **Feedback link:** Open Support / Feedback from Settings and confirm the tester feedback form loads in the browser.

## Reporting a bug or suggestion

Use **Settings → Support / Feedback** in the app, or open the [tester feedback issue form](https://github.com/engrken/ECE-Tycoon/issues/new?template=tester_feedback.yml).

Please include:
- App version shown in Settings.
- Android version, device model, and screen size if known.
- What you were trying to do.
- Steps to reproduce the issue.
- What you expected and what actually happened.
- Screenshot or short screen recording, when helpful.
- Whether the issue happened once or repeatedly.

Do not include passwords, tokens, personal documents, or other sensitive information in a report.

## Release acceptance

Do not mark the tester release as complete until:
1. The manual GitHub Actions run completes the app TypeScript check and Expo Doctor successfully.
2. The Gradle build succeeds and uploads a verified, installable APK artifact on the standard public Ubuntu runner.
3. The APK installs and opens on a physical Android device.
4. The manual checklist has been exercised, with blocker issues fixed or recorded.
5. The exact APK/build URL and tested commit SHA are recorded in the release notes.

 
## Artwork manifest check

Run `npm run check:assets` from the repository root. This Node-built-in-only check verifies that every PNG imported by `src/assets/artwork.ts` exists, has a valid PNG header and usable dimensions, and is referenced by the manifest. It also checks exact ID coverage for the engineer, equipment, sector, and role-artwork maps against their game catalogs.

This check does not judge visual quality, confirm transparent crop edges, or prove that an image is rendered correctly in a live screen. Keep the visual art review and physical-device acceptance checks separate.

## Low-cost systems regression checks

Run npm run test:systems from the repository root after installing the repository's existing dependencies. The script reuses the existing TypeScript compiler and Node built-ins; it adds no package and creates only temporary files under the operating system's temp directory.

The current regression suite checks:
- planned/unknown countries are rejected until explicitly marked active in the country catalog;
- a newly launched national campaign gets the configured fresh Garage Bench baseline and no inherited local progression;
- switching away and back saves/restores Credits, facilities, upgrades, R&D, Patent Credits, Patent Tree nodes, boosts, batch progress, and Tape-Out state independently;
- career and collectible state remains player-wide;
- campaign snapshots copy nested mutable data;
- schema v6 assigns the legacy Patent Tree to the active national campaign only, while schema v7 preserves per-country nodes;
- invalid/planned active-country IDs fall back to the Philippines; and
- future save versions fail closed.

This test command is manual and local-only. It is not added to any automatically triggered workflow and has not been run as part of this change. The current harness contains 57 authored scenarios. Physical-device acceptance remains separate.


- With the Auto-Unlock Upgrades Patent Tree node unlocked, switching from the Philippines to another playable country must pause the first country's automation timer and resume it at its saved interval when returning. Fractional or delayed tick intervals should trigger each elapsed 15-second boundary once, not miss or double-trigger intervals.


## Core gameplay math checks

The same local `npm run test:systems` command also validates deterministic economy and progression rules: facility income, team/equipment multipliers, timed boost expiry, Patent Tree/patent-credit yield, production speed, manual station progress, R&D discounts, batch payouts, gacha odds and roll boundaries, equipment rarity classification, engineer mastery, daily login milestones, and career-rank thresholds. Numeric-safety coverage verifies that currency/reward additions saturate at the save validator's safe-number ceiling, non-finite rewards do not corrupt a save, delayed foreground ticks are bounded, and progression purchases stop at the shared 5,000-level save limit. Daily login rewards must remain finite for malformed or extreme inputs. These checks do not change balance values or access backend services.

- Tape-Out below the campaign's current threshold must be rejected; the threshold scales by 2.5 for each completed Tape-Out.
- A successful Tape-Out must award the calculated Patent Credits, reset the national facilities/upgrades/R&D/batch progress to Garage Bench, preserve the national Patent Tree and automation clock, and keep player-wide career/collection/settings intact.
- Faster Start adds 2,000 Credits to the post-Tape-Out opening balance; larger lifetime-earnings ratios can award multiple Patent Credits.


- Verify that every displayed engineer/equipment rarity has a non-empty matching item pool; a missing pool must fail safely rather than returning an item of another rarity. Verify the deterministic random source remains within [0, 1).


## Real monetization release acceptance

The current internal app deliberately has no live ad or billing integration. Do not mark monetization complete until the following real-provider work is implemented and exercised on a physical Android device:

- [ ] Google Mobile Ads is installed as a native dependency, configured with the actual AdMob Android App ID and rewarded ad unit ID, and initialized only after the required consent flow.
- [ ] Rewarded placements are opt-in only. There are no launch, interstitial, banner, pop-up, auto-play, or ad-wall placements.
- [ ] A rewarded action grants nothing on load, display, cancellation, error, or client-only completion. Reward delivery is tied to a verified, unique server-side reward callback.
- [ ] The shared daily cap and cooldown are enforced against a trusted backend policy, not only the device clock.
- [ ] Play Console has fixed product IDs and localized metadata for each non-consumable and consumable offer; the displayed price comes from Google Play.
- [ ] Google Play Billing handles pending, completed, cancelled, failed, already-owned, acknowledged, consumed, restored, refunded, and revoked purchase states.
- [ ] The backend verifies every purchase token with the Google Play Developer API before granting items/entitlements and records tokens idempotently.
- [ ] No Ads ownership survives reinstall through Play restoration; imported JSON cannot grant or preserve paid entitlement.
- [ ] Consumable gem/credit bundles are delivered once only, with duplicate callbacks and retries idempotently rejected.
- [ ] No Ads entitlement disables all ad placements, while its five daily instant reward claims are enforced by the authoritative service.
- [ ] Privacy policy, data-safety disclosures, consent, age/audience handling, and ad personalization settings are reviewed before serving ads.
- [ ] Refunds, voided purchases, chargebacks, and revocations update ownership without deleting unrelated gameplay progress.

Until the list above is passed, monetization must remain visibly unavailable and must never substitute fake videos, local grants, or placeholder prices.

## Progression and numeric-boundary acceptance

- [ ] Career XP never advances beyond level 10,000; capped XP remains below the next threshold and saves successfully.
- [ ] Career-level rewards are unchanged below the ceiling: +1 Gem and 80 Credits multiplied by the newly reached level for each level gained.
- [ ] Imported finite numeric values above Number.MAX_SAFE_INTEGER and integer counters beyond the safe range are rejected.
- [ ] The compounding mastery-income multiplier remains finite at the maximum allowed imported upgrade/research levels, while normal ranks retain the existing 1.01× formula.

## Additional monetization integrity checks

- [ ] A schema-v10 save containing local purchase flags migrates to schema v11 with no mock purchase ownership.
- [ ] A schema-v11 JSON file that adds purchase flags manually is normalized so that no local perk becomes a paid entitlement.
- [ ] The Shop shows no fake price, TEST PURCHASE button, or local purchase success.
- [ ] Rewarded actions show no simulated countdown and grant no reward or doubled offline credits.
- [ ] Restore Purchases remains disabled until the real Play Billing restore/verification path is configured.
- [ ] Core gameplay, gem-paid recruitment, daily tasks, daily login rewards, and local save persistence remain functional independently of monetization.
- [ ] The app does not apply the retired mock Double Income or Master Engineers purchase multipliers.

## Save-import robustness checks

- [ ] Imports with impossible career XP (at or above the active level threshold) or a career level above the supported safety ceiling are rejected without replacing the current save.
- [ ] Imports with batch progress already at/above the active dispatch capacity are rejected; normal progress below capacity is preserved.
- [ ] Excessive imported upgrade/R&D/engineer-mastery levels are normalized to the documented safety ceiling before production and income calculations.


## Local save-file size and recovery checks

- [ ] Import a valid exported JSON save under 2 MB and confirm it replaces the active save.
- [ ] Attempt to import a JSON file larger than 2 MB and confirm the app rejects it before parsing, leaving current progress unchanged.
- [ ] Confirm empty, unreadable, and malformed JSON files are rejected without overwriting the current save or its last-known-good backup.


## Google Play Billing implementation checks

- [ ] Confirm Expo IAP is compiled into a new Android custom build; Expo Go is not sufficient.
- [ ] Confirm `autoFinishTransactions: false` prevents automatic acknowledgement before server verification.
- [ ] Confirm the Shop displays only Google Play `displayPrice` and disables offers absent from the connected store catalog.
- [ ] Confirm pending and cancelled purchases grant no item and are not acknowledged.
- [ ] Confirm a PURCHASED token is verified against ProductPurchaseV2 for the fixed app package and exact SKU before its entitlement is saved.
- [ ] Confirm non-consumable acknowledgement happens only after local entitlement persistence.
- [ ] Confirm startup and Settings restoration verify each owned non-consumable before restoring its effect.
- [ ] Confirm network/Play/server failures preserve previous verified ownership and leave unverified purchases unfinished for retry.
- [ ] Test purchase, reinstall, restore, acknowledgement, refunds, and duplicate callbacks on a physical Android device using a Play license tester account.


## Purchase ownership integrity

- [ ] Loading a normal v12 local save preserves previously server-verified permanent perks; a pre-v12 save migrates those entitlements without losing ownership.
- [ ] Importing legacy user JSON strips all purchase flags, then Play restore re-adds only verified entitlements.
- [ ] Cloud restore also strips purchase flags from the remote payload before Play ownership is rechecked.
- [ ] Billing readiness does not query Neon; the route remains unavailable while either server operator flag is false.
- [ ] No client price or edited save flag is accepted as proof of purchase.

## Reset and paid ownership integrity

- [ ] Resetting factory progress preserves only the three known server-verified lifetime Google Play entitlements already held by the local game state.
- [ ] Resetting progress clears country campaigns, currencies, upgrades, R&D, career progress, team progression, and gameplay counters as before.
- [ ] Duplicate or unknown entitlement strings are not carried through the gameplay reset.

## Google Play connection recovery

- [ ] Start the app while Google Play Store is temporarily unavailable; the Shop reports the disconnected state and does not start a purchase.
- [ ] Restore Play Store availability and tap **RETRY GOOGLE PLAY CONNECTION**; the app reconnects without restarting and refreshes products/readiness.
- [ ] Repeated taps while reconnecting are ignored, and a failed retry leaves every purchase control disabled.


## No Ads lifetime acceptance

- [ ] A locally persisted, server-verified No Ads entitlement enables exactly five shared instant claims each local day.
- [ ] The shared counter applies across the two-minute income boost, two-minute speed boost, +5 Gems, standard engineer hire, standard equipment crate, and doubled offline Credits.
- [ ] A sixth claim is blocked regardless of reward category; no category has its own separate allowance.
- [ ] Duplicate engineer pulls beyond 5/5 produce one Wildcard Shard; duplicate equipment returns one Gem.
- [ ] Premium gem-funded hires/crates remain separate and do not consume a No Ads claim.
- [ ] Players without a verified No Ads entitlement cannot use instant claims. When AdMob is not configured, those reward buttons stay unavailable and grant nothing.
- [ ] The Shop displays the actual Google Play localized price only; no local price or placeholder amount is authoritative.
- [ ] Record that the daily counter currently uses the device calendar. Server-authoritative anti-tamper enforcement is a production blocker.


## External-save monetization-state integrity

- [ ] A JSON/cloud payload with forged paid perks is stripped before merge.
- [ ] An external payload cannot reset this device's already-used No Ads claims for the current local day.
- [ ] An external payload cannot reset the current day's rewarded-ad impression count or erase its cooldown timestamp.
- [ ] A new local calendar day resets daily claim/impression counters, but preserves the last-ad timestamp across midnight.
- [ ] A No Ads owner remains entitled after an external save restore even if Google Play cannot reconnect immediately.

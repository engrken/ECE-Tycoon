# Bench to Fab: ECE Tycoon — Tester Guide

**Target build:** 1.0.8 (Android version code 4)  
**Package:** `com.benchtofab.ecetycoon`  
**Release channel:** TEST  
**Distribution:** Android APK shared directly with invited testers; not a Play Store release. The temporary GitHub artifact itself is readable by repository readers.

## Country campaign checks for the next device test

These are acceptance checks for the next APK; they have **not** been device-tested yet.

- A fresh install identifies the Philippines as the active national campaign.
- The Facilities screen shows South Korea and Taiwan as planned expansions without allowing either to be selected.
- A pre-country save migrates to save schema version 10 and keeps its existing Philippine Credits, unlocked facilities, facility selection, upgrades, R&D, boosts, and batch progress.
- A saved game contains a Philippines campaign snapshot matching its active factory progression and Patent Tree.
- A schema-version-6 save migrates its existing top-level Patent Tree into the active campaign (Philippines in this release) without changing its unlocked nodes. Schema-version-7 saves initialize each country's new automation-playtime counter to zero without copying the shared player-wide timer.
- Each country's Patent Credits and Patent Tree are independent; spending a Patent Credit or unlocking a node in one campaign must not change another country's tree.
- When a future country is promoted to playable, activating it should create a fresh 420-Credit Garage Bench campaign; returning to the Philippines or another saved country should restore that country's own facilities and upgrades.
- Career level and XP, Gems, engineers, equipment, account perks, settings, and player-wide career records remain shared when a country campaign changes; Patent Credits, Patent Tree nodes, factory progression, Tape-Out, and the Auto-Unlock Upgrades 15-second cadence remain country-specific.

## Build and installation status

The first APK is produced by the manual-only GitHub Actions workflow **Build ECE Tycoon Test APK**. It runs the app typecheck and Expo Doctor, generates the Android native project, compiles the release APK with Gradle on the standard `ubuntu-24.04` runner, verifies the APK, and uploads the artifact for 3 days. The repository is public, so standard GitHub-hosted runners are free and unlimited. The short-lived APK artifact uses the account's included Actions artifact-storage allowance; verify that enough storage remains before starting the workflow. No EAS cloud build, paid runner, or Play Store submission is involved. <https://docs.github.com/en/actions/reference/runners/github-hosted-runners>

**One-time workflow activation:** PR [#3](https://github.com/engrken/ECE-Tycoon/pull/3) adds this manual-only workflow to the default branch. Once PR #3 is merged, open GitHub **Actions → Build ECE Tycoon Test APK**, choose branch `cloud-save-foundation`, tick `confirm_tester_build`, and click **Run workflow**. This is the one deliberate build trigger; pushes and pull requests do not run it.

**The APK is not yet available.** After the workflow succeeds, download the `bench-to-fab-v1.0.8-test-apk` artifact, extract the APK, and share the APK file with the internal testers. GitHub workflow artifacts require repository read access. Because this repository is public, they are not a private/invite-only distribution mechanism. <https://docs.github.com/en/actions/how-tos/manage-workflow-runs/download-workflow-artifacts>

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
- Rewarded ads and store purchases are mock/simulated. No real ads are served and no payment is taken.
- No leaderboard, multiplayer, cross-device save recovery, or Play Store distribution is included.
- Export a JSON save before reinstalling or resetting. Imported saves are schema-validated.

## Manual test checklist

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
- [ ] **Mock monetization disclosure:** Try a rewarded action and inspect a shop offer. Confirm the UI identifies simulated behavior and does not request payment.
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

This test command is manual and local-only. It is not added to any automatically triggered workflow and has not been run as part of this change. Physical-device acceptance remains separate.


- With the Auto-Unlock Upgrades Patent Tree node unlocked, switching from the Philippines to another playable country must pause the first country's automation timer and resume it at its saved interval when returning. Fractional or delayed tick intervals should trigger each elapsed 15-second boundary once, not miss or double-trigger intervals.


## Core gameplay math checks

The same local `npm run test:systems` command also validates deterministic economy and progression rules: facility income, team/equipment multipliers, timed boost expiry, Patent Tree/patent-credit yield, production speed, manual station progress, R&D discounts, batch payouts, gacha odds and roll boundaries, equipment rarity classification, engineer mastery, daily login milestones, and career-rank thresholds. Daily login rewards must remain finite for malformed or extreme inputs. These checks do not change balance values or access backend services.

- Tape-Out below the campaign's current threshold must be rejected; the threshold scales by 2.5 for each completed Tape-Out.
- A successful Tape-Out must award the calculated Patent Credits, reset the national facilities/upgrades/R&D/batch progress to Garage Bench, preserve the national Patent Tree and automation clock, and keep player-wide career/collection/settings intact.
- Faster Start adds 2,000 Credits to the post-Tape-Out opening balance; larger lifetime-earnings ratios can award multiple Patent Credits.


- Verify that every displayed engineer/equipment rarity has a non-empty matching item pool; a missing pool must fail safely rather than returning an item of another rarity. Verify the deterministic random source remains within [0, 1).


## Monetization acceptance

- [ ] Free-player reward actions are always optional and clearly say WATCH AD; there is no forced interstitial, banner, or launch ad.
- [ ] The TEST rewarded placement is only a five-second simulation, not a real video or network request.
- [ ] Free players can complete no more than three rewarded placements per local day across all reward types; a fourth completed ad is blocked until midnight.
- [ ] A ten-minute cooldown is enforced between shown rewarded placements, including across midnight; a backwards device-clock change cannot shorten it.
- [ ] A shown ad that is cancelled still consumes one daily slot/cooldown but grants no reward; an ad that fails to load before display consumes no slot.
- [ ] If the wall clock moves backwards while an ad is loading, the recorded impression timestamp never moves backwards.
- [ ] Rewarded ads never appear automatically, interrupt production, launch at startup, or use banner/interstitial/pop-up placements.
- [ ] The frequency/cooldown status is visible on the Floor, Team, Shop, and Welcome Back reward screens; buttons are consistently blocked during cooldown or after the daily cap.
- [ ] The No Ads shop offer is displayed as ₱149.00 one-time/lifetime, not a subscription, and the test purchase explicitly says no charge occurs.
- [ ] Purchase the mock No Ads offer and confirm the legacy entitlement key `no-forced-ads` is retained in the save.
- [ ] No Ads users receive instant claims without opening the ad modal or calling the ad adapter.
- [ ] The five daily ad-free claims are shared across boosts, gems, free hire/crate, and doubled offline earnings; the sixth claim is blocked with a midnight reset explanation.
- [ ] No Ads owners bypass the three-ad free-player cap/cooldown and never open the rewarded-ad adapter.
- [ ] Existing daily gem/hire/crate limits still apply; No Ads does not grant unlimited collection pulls.
- [ ] Fresh saves and migrated schema-v8/v9 saves validate schema v10 and preserve existing purchases.

The ₱149.00 amount is a proposed production price only. Do not configure live Play Billing or an ad SDK as part of this TEST acceptance.


## Progression and numeric-boundary acceptance

- [ ] Career XP never advances beyond level 10,000; capped XP remains below the next threshold and saves successfully.
- [ ] Career-level rewards are unchanged below the ceiling: +1 Gem and 80 Credits multiplied by the newly reached level for each level gained.
- [ ] Imported finite numeric values above Number.MAX_SAFE_INTEGER and integer counters beyond the safe range are rejected.
- [ ] The compounding mastery-income multiplier remains finite at the maximum allowed imported upgrade/research levels, while normal ranks retain the existing 1.01× formula.

## Additional monetization gap checks

- [ ] Invalid product IDs are rejected by both the mock billing adapter and store action; valid permanent offers cannot be granted twice. A pull that reaches a daily limit before it is granted must not consume an ad-free claim.
- [ ] A successful test purchase is persisted by a checkpoint after the item/entitlement is granted.
- [ ] A successful rewarded action persists both the claim counter and reward in the same final checkpoint.
- [ ] A No Ads doubled-offline claim closes the Welcome Back modal and does not leave a stale zero-value claim panel.
- [ ] A failed rewarded-ad adapter call shows a recoverable message and grants no reward.
- [ ] Rapid repeated taps on rewarded actions or purchase confirmation start only one in-flight action; one eligible reward/consumable grant is applied per accepted action.
- [ ] Settings → Restore Purchases clearly reports that mock tester purchases have no Play receipt and cannot be restored after local data loss.
- [ ] Do not treat the local `no-forced-ads` flag or imported JSON as a verified paid entitlement in a production release.


## Save-import robustness checks

- [ ] Imports with impossible career XP (at or above the active level threshold) or a career level above the supported safety ceiling are rejected without replacing the current save.
- [ ] Imports with batch progress already at/above the active dispatch capacity are rejected; normal progress below capacity is preserved.
- [ ] Excessive imported upgrade/R&D/engineer-mastery levels are normalized to the documented safety ceiling before production and income calculations.


## Local save-file size and recovery checks

- [ ] Import a valid exported JSON save under 2 MB and confirm it replaces the active save.
- [ ] Attempt to import a JSON file larger than 2 MB and confirm the app rejects it before parsing, leaving current progress unchanged.
- [ ] Confirm empty, unreadable, and malformed JSON files are rejected without overwriting the current save or its last-known-good backup.

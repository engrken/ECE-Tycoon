# Bench to Fab: ECE Tycoon — Tester Guide

**Target build:** 1.0.9 (Android version code 5)  
**Package:** `com.benchtofab.ecetycoon`  
**Release channel:** INTERNAL  
**Current distribution:** Debug/test-signed Android APK downloaded from GitHub Actions and installed directly on a test device. This is a smoke-test build, not a Play Store upload. A separately gated Play-signed AAB workflow is retained for the later Google Play Internal testing milestone.

## Idle-flow checks (`feat/idle-flow-tycoon`)

**Run so far:** `npm run typecheck`, `npm run test:systems` (57 systems checks, 16 flow checks), `npm run check:assets`, Expo Web and Android bundle exports and Android prebuild passed, with a headless Chrome click-through. **Not run:** a full Expo Doctor pass (some hosts were unreachable), Gradle APK build, device testing.

Web (after the install steps in the README) and Android:

- Units appear, queue, move through every station, and leave; floating payments match the Credits gained.
- Each upgrade visibly changes speed, slots, payment, or transport, and stops at its maximum.
- Locked side rooms show a padlock and price; unlocked rooms take visitors who then return to the line.
- The map scrolls; the three upgrade tabs stay reachable on a narrow phone and a wide desktop window.
- Close for over a minute and reopen: one Welcome Back claim, paid once.
- Import a version 12 backup: progress is kept and the line starts empty.
- Web only: export downloads a JSON file, import reads it, and confirmation dialogs work.

## Country campaign checks for the next device test

These are acceptance checks for the current Philippines-first device smoke test; they have **not** been device-tested yet.

- A fresh install identifies the Philippines as the active national campaign.
- The Facilities screen shows South Korea and Taiwan as planned expansions without allowing either to be selected.
- A pre-country save migrates to save schema version 13 and keeps its existing Philippine Credits, unlocked facilities, facility selection, upgrades, R&D, and boosts; legacy batch progress is dropped without a reward.
- A saved game contains a Philippines campaign snapshot matching its active factory progression and Patent Tree.
- A schema-version-6 save migrates its existing top-level Patent Tree into the active campaign (Philippines in this release) without changing its unlocked nodes. Schema-version-7 saves initialize each country's new automation-playtime counter to zero without copying the shared player-wide timer.
- Each country's Patent Credits and Patent Tree are independent; spending a Patent Credit or unlocking a node in one campaign must not change another country's tree.
- When a future country is promoted to playable, activating it should create a fresh 420-Credit Garage Bench campaign; returning to the Philippines or another saved country should restore that country's own facilities and upgrades.
- Career level and XP, Gems, engineers, equipment, account perks, settings, and player-wide career records remain shared when a country campaign changes; Patent Credits, Patent Tree nodes, factory progression, Tape-Out, and the Auto-Unlock Upgrades 15-second cadence remain country-specific.

## Current milestone: direct-install Android APK smoke test

The manual-only **Build ECE Tycoon Test APK** workflow in [`.github/workflows/test-apk.yml`](https://github.com/engrken/ECE-Tycoon/blob/cloud-save-foundation/.github/workflows/test-apk.yml) builds the real Philippines-first Android app as a release-variant APK signed with the Expo debug/test keystore. It does not require Play upload signing secrets and does not publish or upload to Play Console.

It runs dependency installation (`npm install --no-audit --no-fund`; this repository currently has no npm lockfile), `npm run check:assets`, the full app `npm run typecheck`, `npm run test:systems` (57 authored scenarios), Expo Doctor, Android prebuild, Gradle `:app:assembleRelease`, then checks package ID, version, embedded React Native bundle, and APK signature. It uploads `bench-to-fab-v1.0.9-test-apk` as a 3-day GitHub Actions artifact, together with source revision, APK metadata, signature information, and SHA-256 checksum. It uses standard `ubuntu-24.04`; no EAS or paid runner is used.

**How to start the one APK run:** Open [Build ECE Tycoon Test APK](https://github.com/engrken/ECE-Tycoon/actions/workflows/test-apk.yml), select `cloud-save-foundation` (or `main`) as the workflow ref, then choose the reviewed game source under `source_ref`: `cloud-save-foundation`, `feat/circular-serpentine-workcell`, or `feat/asset-pack-p6-campaign`. For the combined workcell plus P1–P6 asset acceptance build, select `feat/asset-pack-p6-campaign`. Tick `confirm_apk_smoke_test` only when approving that one build, then click **Run workflow**. The job accepts only the three allow-listed source branches and the workflow remains manual-only; commits and pull requests do not start it.

**APK signing:** The app config plugin explicitly sets the release APK variant to `signingConfigs.debug` when no Play upload keystore path is present. The debug variant is unchanged. The workflow asserts that no Play keystore reference was injected before Gradle starts. This is appropriate for direct installation on test devices only. The APK cannot be uploaded to the Google Play Internal testing release track; that requires the separately signed AAB below.

**Current verification status (25 December 2026):** The earlier APK run [51734307804](https://github.com/engrken/ECE-Tycoon/actions/runs/51734307804) passed asset validation, app TypeScript, all 57 systems checks, Expo Doctor, Android prebuild, Gradle APK compilation, package/version/bundle verification, and APK signature verification. That v1.0.9 artifact predates the two subsequent source fixes. Logcat diagnosed its startup crash as a direct assignment to Expo Audio's getter-only `playbackRate` property. PR #5 changed this to `setPlaybackRate()`, and the tester confirmed the corrected APK launches on the Pixel 8 emulator. PR #6 then merged the phase-one animated floor into `cloud-save-foundation` at merge commit `b5351708eb22adbc4395782bcaae0b3db7fd0d82`. **A new APK has not yet been built from this merged source.** The next manual run must validate and package both changes before the animated-floor and full gameplay/save acceptance checks can be completed.

## Later milestone: Google Play App Bundle build and upload

The manual-only **Build ECE Tycoon Google Play AAB** workflow builds a signed Android App Bundle for the Google Play Console Internal testing track. It runs the artwork check, app TypeScript check, gameplay/save regression suite, Expo Doctor, Android prebuild, then Gradle `bundleRelease`. It verifies the package ID, version code/name, embedded React Native JavaScript bundle, and the AAB signature before uploading the AAB as a 3-day GitHub Actions artifact. It uses the standard `ubuntu-24.04` hosted runner; no EAS, paid runner, automatic publishing, or Play Console API upload is configured.

**Current app identity:** `com.benchtofab.ecetycoon`, version `1.0.9`, Android version code `5`. If version code 5 has already been used by a Play Console release, increment `expo.android.versionCode` before a new upload; Google Play requires each uploaded version code to be unique and increasing.

### Required Play upload key

A Google Play AAB must be signed with the upload key registered for this app in Play Console. The workflow intentionally refuses to create an unsigned or debug-signed bundle.

- **If the app already exists in Play Console:** use the existing registered upload keystore, alias, and passwords. Do not generate a different key without following Google's upload-key reset process.
- **If this is the first Play Console release:** generate one upload keystore once on a trusted machine with the JDK `keytool` command and sign the first AAB with it. During Play App Signing setup, Google associates the key used for the first release as the upload key. Keep the private keystore and passwords backed up securely; the exported public certificate can be provided if Play Console requests it.

Example for a brand-new app only:

```powershell
keytool -genkeypair -v -keystore ece-tycoon-upload.jks -storetype JKS -keyalg RSA -keysize 2048 -validity 10000 -alias ece-tycoon-upload
keytool -export -rfc -keystore ece-tycoon-upload.jks -alias ece-tycoon-upload -file ece-tycoon-upload-cert.pem
[Convert]::ToBase64String([IO.File]::ReadAllBytes(".\ece-tycoon-upload.jks")) | Set-Clipboard
```

In GitHub, open **Settings → Secrets and variables → Actions → New repository secret** and add these four repository secrets. Use the existing Play upload key values when the app is already registered:

| Secret name | Value |
|---|---|
| `ANDROID_UPLOAD_KEYSTORE_BASE64` | Base64 text copied from the JKS file |
| `ANDROID_UPLOAD_KEY_ALIAS` | The keystore entry alias |
| `ANDROID_UPLOAD_STORE_PASSWORD` | Keystore password |
| `ANDROID_UPLOAD_KEY_PASSWORD` | Private-key password for that alias |

Never commit the keystore, put it in an Actions artifact, or paste the private key/passwords into chat. The workflow only materializes the keystore in the temporary runner directory, verifies that it matches the AAB certificate, and discards the runner after the job.

### Run and download

1. After the four signing secrets are configured, open GitHub **Actions → Build ECE Tycoon Google Play AAB**.
2. Select `cloud-save-foundation` (or `main`), tick `confirm_play_aab_build`, and click **Run workflow**. The workflow remains manual-only and always checks out `cloud-save-foundation` as the game source.
3. After a successful run, download the `bench-to-fab-v1.0.9-play-internal-aab` artifact and extract `bench-to-fab-v1.0.9-play-internal.aab`. The artifact also contains the source revision, bundle metadata, upload certificate, signature verification, and SHA-256 checksum.
4. In **Google Play Console → Testing → Internal testing**, create a release and upload the downloaded `.aab`. Add the intended tester email addresses or Google Group, save/review the release, and roll it out to the internal testing track.
5. Share the Play testing opt-in link with testers. They install/update through Google Play; an AAB is not directly installable on an Android device.

The workflow does **not** upload to Play Console, create a release, roll out a track, or invite testers. Those actions remain manual and under the project owner's control. Because this GitHub repository is public, the temporary Actions artifact is accessible to repository readers while retained; it is not a private tester-distribution system.

**Later-release status:** No AAB has been built. The initial APK startup defect was fixed by PR #5, and the corrected APK was confirmed to launch on the Pixel 8 emulator. The animated production-floor phase 1 is now merged in PR #6. A fresh APK must first be built from the new merged source, then pass the gameplay/save and animated-floor device acceptance checklist. The Play AAB remains deferred until APK acceptance, Play versionCode review, and confirmation that the registered upload-key secrets are available. The workflow materializes the registered upload keystore only in the temporary runner, verifies its certificate against the AAB, and fails closed when secrets are missing; it never emits a debug-signed Play AAB.

## Animated production-floor feature — circular serpentine pipeline upgrade

Phase 1 is merged into `cloud-save-foundation` through [PR #6](https://github.com/engrken/ECE-Tycoon/pull/6), merge commit `b5351708eb22adbc4395782bcaae0b3db7fd0d82`. This branch adds the circular worker-pipeline upgrade on top of that merged source; it is not yet included in an APK.

### Design and source-of-truth rules

- The Floor workcell is arranged as a 2×2 serpentine flow: Diagnostics → Rework → Calibration → Final QA, ending at a dispatch lot tray.
- Each circular node uses the currently assigned engineer portrait for its matching team role, with a role glyph fallback when unassigned. The node's radial segments and percentage project that stage's quarter of the existing batch progress.
- The game still has one authoritative `batchProgress` value. The four nodes are a visual projection of that single batch; they do not create independent station queues, saved state, or new economic timers.
- The dispatch tray fills from the same batch fraction and uses the actual dynamic `boardsPerBatch(game)` value. At the starting Garage Bench that is 12, while capacity and research upgrades can increase it.
- Tapping any worker node calls the existing `processStation()` action, preserving its 5% base / up to 10% Rush Diagnostics boost and global 4-second cooldown. The brief's suggested +18% per-node action is intentionally not applied because it would change the existing game balance.
- The tray payout uses the existing `batchPayout()` calculation and +18 XP dispatch award. Its celebration responds to the real `totalDispatches` counter.
- `Unit Paths` hides only the dashed guide tracks; the visual PCB tokens continue moving. Native React Native `Animated` drives the loops. No SVG/Reanimated dependency was added.
- App-background changes and reduced-motion preference stop the continuous loops; store background/offline calculations are unchanged.

### Next APK acceptance checks

- [ ] The four nodes render in the correct 2×2 serpentine order and use the Diagnostics, Supply, Lead, and QA engineer assignments respectively.
- [ ] Assigned engineers show their actual team portraits; unassigned roles show the vector-style glyph fallback.
- [ ] Each radial ring progresses clockwise through its quarter of the single batch's progress; completed nodes show COMPLETE, the active node shows WORKING, and later nodes show WAITING.
- [ ] Three PCB tokens travel through the pipeline; their visual speed responds to production upgrades and the active Speed ×2 boost.
- [ ] Unit Paths OFF removes dashed route guides but does not stop PCB movement.
- [ ] The dispatch tray shows the correct dynamic board count (12 initially, increasing with upgrades), fills as batch progress advances, and briefly celebrates actual dispatches with the current payout and +18 XP.
- [ ] Tapping any node animates the press and calls the existing station boost; verify the +5% base / up to +10% research bonus and the global 4-second cooldown.
- [ ] Tapping the tray triggers only its visual ripple; it must not change progression or dispatch a batch.
- [ ] Continuous animations stop when the app backgrounds or the Floor unmounts. With Android reduced-motion enabled, progress remains readable while pulsing/bouncing motion is suppressed.
- [ ] Check 360px, 390px, and 430px portrait widths for clipped names, slot overflow, and overlap. Check a mid-range device for smoothness, heat, battery, and memory.
- [ ] Idle income, batch payout, career XP, country isolation, batch capacity, save schema, and persistence are unchanged.

These checks are pending. The Pixel 8 emulator launch confirmation applies to the PR #5 startup repair; it does not yet validate this newer circular-pipeline branch or its visual performance.

## Device testing and local save precautions

For the current APK smoke test, download and extract `bench-to-fab-v1.0.9-test-apk`, then install `bench-to-fab-v1.0.9-test.apk` directly on an Android device. Approve the Android “install unknown apps” prompt for the browser or file manager when asked. Keep the app installed during testing. Before uninstalling, clearing app storage, or resetting progress, open Settings and export the save as JSON. This build does not have Cloud Save recovery.

For the later Play milestone, upload the signed AAB to the Google Play Internal testing track and install it from the Play opt-in link; an AAB is not directly installable.

## Tester scope and important limitations

This first tester release is for **offline core-gameplay and usability feedback**.

- Game progress is stored locally on the current device.
- Guest Cloud Save is disabled in this build while server-side database hardening is pending.
- Rewarded ads remain disabled. Google Play Billing is wired in source, but checkout stays gated until Play products, service-account credentials, the ledger table, operator flags, and backend deployment are complete. There are no simulated videos or fake purchase grants.
- No leaderboard, multiplayer, or cross-device save recovery is included. The current APK is a direct-install smoke test and is not a Play Store upload. Google Play Internal testing is a later milestone using a separately signed AAB.
- Export a JSON save before reinstalling or resetting. Imported saves are schema-validated.

## Manual test checklist

- [ ] **First-run guide:** On a fresh install, continue from What's New and confirm the five-step quick start explains the Philippines campaign, Floor production, Facilities, Team, R&D, tasks, and local-save backup. Complete the guide and confirm it does not reopen on restart.
- [ ] **Repeatable guide:** Open Settings → How to Play, move forward and backward, skip the guide, and confirm reopening it still works after app restart.
- [ ] **Existing save migration:** Update a pre-v12 local save and confirm the game does not force the first-run tutorial; Settings → How to Play remains available.
- [x] **Startup crash retest:** The tester confirmed the PR #5 corrected APK opens on the Pixel 8 emulator after replacing the unsupported direct `playbackRate` assignment. This is an emulator launch check only; the next APK still needs full fresh-launch and gameplay acceptance.
- [ ] **Fresh launch:** Install the APK built from the current merged source. Confirm the splash screen, app name/icon, and animated Garage Bench Floor screen appear without a crash.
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

## APK smoke-test acceptance

Do not mark the first device smoke test complete until:
1. The manual APK workflow completes the app TypeScript check, all systems scenarios, and Expo Doctor successfully.
2. Gradle creates a signed release-variant APK using the explicit debug/test key, and package, version, embedded bundle, and signature checks pass.
3. The APK installs and opens on a physical Android device without a startup crash.
4. The manual checklist has been exercised, with blocker issues fixed or recorded.
5. The APK artifact URL, source commit, version code, and SHA-256 are recorded in the test report.

The later Play Internal testing milestone has additional acceptance: a signed AAB using the registered upload key must be uploaded to Play Console and installed through the Play opt-in link.

 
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

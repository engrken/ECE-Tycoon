## 2026-12-28 — Ad-gated boosts

- Speed ×2 and Income ×2 give 5 minutes a claim, up to 20 minutes each. Free players must finish a rewarded ad; No Ads owners claim without one. No ad provider is connected yet, so free players' buttons are disabled.

## 2026-12-28 — Own rooms per facility, fixed slots, higher prices

- All 45 side rooms are distinct (`src/data/rooms.ts`); only the RF Chamber has RF tuning. Save keys are unchanged.
- A unit keeps its place at a station, room or seat until it leaves. Queues and the bus line still move up.
- Removed Revenue / Unit, Facility Revenue and Instant Fix Chance, refunding their levels (save schema v15). A unit is now worth three times as much to compensate in part.
- A scripted greedy play-through maxes the first facility in about 83 minutes (was 40) and later ones in about 95–100.
- Raised room, upgrade and facility prices.

## 2026-12-28 — Fresh floors, batch bus, no passive income

- Nothing is earned while closed, hidden, or idle: the factory pauses after one minute without input. Welcome Back pay is removed. Earnings an older save was holding are paid once by the v14 migration.
- Each facility has its own plan arrangement, colours, equipment, upgrades and rooms. The next one needs the previous facility maxed; each maxed facility adds +10% earnings.
- Finished units line up and board a bus one at a time. It leaves when full. Waiting & Cargo now adds waiting seats and bus seats.
- Mastery removed and refunded (save schema v14). Free players get three boosts a day with a ten-minute wait; No Ads keeps five instant claims.
- Balance: a scripted greedy play-through maxes the first facility in about 40 minutes and later ones in about 50–65. Not yet judged by hand play.
- Ran: typecheck, `npm run test:systems` (51 systems, 20 flow), Expo Web export, headless Chrome click-through. The reported idle laptop crash was not reproduced. No device test.

## 2026-12-26 — Expo Web run and save fixes

- Added the Expo Web packages. Fixed oversized artwork on web, the boost row overflowing narrow screens, unreadable disabled button text and wrapped roster cards.
- Unclaimed Welcome Back earnings are now stored in the save (optional fields, schema stays v13). Purchases, rewards, team and settings changes are saved at once.
- Added this branch to the APK workflow's `source_ref` choices.
- Ran: app typecheck, `npm run test:systems` (57 systems, 16 flow), `npm run check:assets`, Expo Web and Android bundle exports, Android prebuild, and a headless Chrome click-through.
- Not run: Gradle build or device tests (no Android SDK). Expo Doctor is incomplete: some hosts were unreachable, and its lock-file check flags that the repository has no lockfile. No Actions run, deployment or merge.

## 2026-12-26 — Stand-in typecheck and browser smoke test

- Typechecked `App.tsx` and everything it imports against hand-written stand-ins for React, React Native, Expo and zustand (real zod 3.25 `v4` API). No errors in project code apart from implicit `any` callbacks caused by the loose stand-ins.
- Booted the whole app in Chromium with stand-in libraries: purchase, save and reload, a simulated 2-hour absence with one Welcome Back claim, a side-room unlock, and all five screens. No runtime errors.
- This is not Expo Web: real library types, react-native-web layout, Metro bundling and Expo Doctor are still unverified.

## 2026-12-26 — First balance pass (simulation only)

- A one-hour scripted play-through showed arrivals and transport capping the line equally (15/min), so most first purchases added nothing. Arrivals are now one per 5 s and the truck is away 4 s; the first Client Intake upgrade raises income.
- Side-room upgrades are locked until a room is open. The income estimate now counts Instant Fix. Equipment stat "Batch Income" is now "Line Income".
- Ran `npm run test:systems` (57 systems, 15 flow) and `npm run check:assets`, both passed. One spawn-count assertion was lowered for the slower arrivals. Not yet judged by hand play.

## 2026-12-26 — Idle-flow tycoon rebuild (`feat/idle-flow-tycoon`)

- Added the shared simulation (`src/engine/flow/`), production map and three-tab upgrade panel, web platform adapters, and save schema v13 migration.
- Retired manual batch progress and station tapping. Updated upgrade, R&D, patent, task, and tutorial wording to match. `ProductionFloorScene.tsx` remains in the repository but is no longer rendered.
- Ran: `npm run test:systems` (57 systems, 14 flow) and `npm run check:assets`, both passed. Updated old save-version and batch-progress assertions for v13.
- Not run: app typecheck, Expo Web, Expo Doctor, Android build, or device tests (app packages could not be installed). No Actions run, build, deployment, paid service, or merge.

## 2026-12-25 — Resolve tester-build TypeScript errors in Play billing and GameSheet scope

- Inspected failed manual Actions run `51727528363`. Dependency installation and `npm run check:assets` succeeded (83 imported PNGs, 16 engineers, 24 equipment, 5 sectors, 4 role badges); `npm run typecheck` then stopped the job. Systems tests, Expo Doctor, Android prebuild, Gradle, APK verification, and artifact upload were skipped.
- Removed the unsupported `autoFinishTransactions` hook option from the pinned `expo-iap@6.8.0` integration. Purchase completion remains explicitly sequenced after server verification and entitlement persistence.
- Narrowed Android purchase acknowledgement access with an `'isAcknowledgedAndroid' in purchase` guard so the platform-specific field is not read from the iOS purchase member of the union. Product matching now uses the package's `platform === 'android'` discriminator instead of the nonexistent Product `store` property.
- Fixed the component-scope errors: `GameSheet` is a separate component, so the entitlement summary, No Ads claim count, restore callback, restore/billing state, and billing status are now passed explicitly from `GameApp` as typed props.
- Changes are on `cloud-save-foundation` commit `82d793b8ff0849b16341718ef3cd92f2065a22cf`. The updated source was inspected for all reported identifiers and corrected API usage. A small isolated TypeScript check confirmed the discriminated-union guard and prop typing syntax, but the full app `tsc --noEmit` has **not** been rerun after the fix. Do not report the app typecheck as passed until one final manual workflow run confirms it.
- No new GitHub Actions run or rerun was started; no EAS operation, Android build, artifact upload, paid service, Neon/Vercel operation, PR #1 merge, deployment, purchase, or store submission was performed.

## 2026-12-25 — Make tester APK workflow selectable from either branch

- Root cause: the manual workflow existed on `main` but not on `cloud-save-foundation`. GitHub's Actions branch selector therefore rejected attempts to dispatch while the game branch was selected, even though the workflow file itself was correct on the default branch.
- Added the same manual-only workflow definition to `cloud-save-foundation`; the `main` workflow remains available. Both variants accept a dispatch from either `main` or `cloud-save-foundation`, require the explicit `confirm_tester_build` checkbox, and check out `cloud-save-foundation` as the app source.
- Corrected the feature-branch workflow's embedded JavaScript bundle verification expression. The build still runs asset validation, app typecheck, all 57 systems scenarios, Expo Doctor, Android prebuild, Gradle APK compilation, and package/version/bundle/signature checks on the standard Ubuntu runner.
- Both workflow definitions remain `workflow_dispatch` only. No workflow was dispatched or rerun, no APK exists yet, and no application source, EAS operation, paid service, deployment, store submission, or merge was performed.

## 2026-12-25 — Correct manual APK workflow dispatch/ref handling

- Diagnosed skipped manual run `51726275202`: GitHub accepted the workflow dispatch from `main`, but the job skipped because the workflow incorrectly required the workflow ref itself to be `cloud-save-foundation`. Selecting the app branch in the Actions UI also fails because the workflow definition is intentionally present only on the default branch.
- Updated `.github/workflows/validate.yml` on `main` to require the explicit confirmation checkbox and a dispatch from `main`, then check out `cloud-save-foundation` explicitly as the game source. The workflow records the checked-out source branch and commit in the APK artifact metadata.
- Retained manual-only trigger, standard Ubuntu runner, full 57-scenario regression gate, Gradle APK verification, and no EAS/paid services. The workflow has not been dispatched again; no APK has been built.
- Updated this tester guide and development timeline to instruct dispatch from `main`, with the app source pinned to `cloud-save-foundation`. No changes to gameplay source or `main` app implementation; only the workflow file on `main` was corrected.

## 2026-12-25 — Gate the initial tester APK on all gameplay regression scenarios

- Strengthened PR #3's manual-only Android tester workflow to execute `npm run test:systems` after app TypeScript and before Expo Doctor/native compilation.
- The APK build now stops when any of the 57 authored gameplay, country-isolation, progression, save-migration, monetization-state, and numeric-boundary scenarios fails.
- Kept the workflow's manual-only dispatch, default-false confirmation, development-branch restriction, standard `ubuntu-24.04` runner, three-day APK artifact, and no-EAS policy. No workflow was dispatched; no build was run.
- Updated the tester guide, development timeline, and PR #3 description to match. The actual APK remains pending explicit workflow activation and dispatch.

## 2026-12-25 — Gate the initial tester APK on all gameplay regression scenarios

- Strengthened PR #3's manual-only Android tester workflow to execute `npm run test:systems` after app TypeScript and before Expo Doctor/native compilation.
- The APK build now stops when any of the 57 authored gameplay, country-isolation, progression, save-migration, monetization-state, and numeric-boundary scenarios fails.
- Kept the workflow's manual-only dispatch, default-false confirmation, development-branch restriction, standard `ubuntu-24.04` runner, three-day APK artifact, and no-EAS policy. No workflow was dispatched; no build was run.
- Updated the tester guide, development timeline, and PR #3 description to match. The actual APK remains pending explicit workflow activation and dispatch.

## 2026-12-25 — Complete safe counter coverage

- Applied saturating increments to the remaining manual Floor/R&D purchase counters and facility-unlock lifetime counter, so these actions follow the same save-safe behavior as automated purchases and rewards.
- No costs, reward amounts, progression formulas, or unlock requirements changed. Regression scenario remains in the local systems harness; it has not been run as a full suite.

## 2026-12-25 — Enforce the save-supported mastery ceiling

- Centralized the existing 5,000 progression-level ceiling so the save validator, migrations, gameplay store, and UI use the same value.
- Blocked Floor upgrades, R&D, engineer mastery, and auto-upgrade purchases from advancing beyond the save-supported level. The UI now displays a clear MAX state instead of allowing an action that could later make a save fail validation.
- Added regression coverage for the final allowed level and the rejected boundary. Existing progression costs, rewards, and formulas remain unchanged.
- Regression suite and full app validation have not been executed; no GitHub Actions, builds, EAS operations, deployments, paid services, or merges were triggered.

## 2026-12-25 — Gameplay numeric-safety hardening

- Added a shared save-safe accumulator so Credits, Gems, Wildcard Shards, playtime, dispatch totals, reward counters, and lifetime totals cannot overflow the numeric ceiling enforced by the save validator.
- Bounded delayed foreground tick callbacks to five seconds; background earnings continue through the dedicated offline-earnings path rather than an unbounded foreground batch loop.
- Made engineer/equipment gem recruitment require the exact configured price for the selected tier, and removed zero-cost defaults from those store actions.
- Added a deterministic regression scenario for saturation, invalid numeric inputs, and tick bounds. The systems suite remains unexecuted; no CI or GitHub Actions workflow was triggered.
- No economy rates, purchase entitlements, ads, native dependencies, backend services, builds, deployments, or paid services were changed or activated.

## 2026-12-25 — v1.0.9 release documentation reconciliation

- Reconciled the project timeline with the current `1.0.9` / Android `versionCode 5` / save schema v12 source line and documented the latest purchase-state and first-run onboarding milestones.
- Corrected the APK workflow description to match PR #3: manual-only dispatch, default-false confirmation, development-branch allow-list, asset/app/Expo checks, Gradle APK build, and artifact verification. Clarified that PR merge and workflow dispatch are separate approval gates.
- Recorded that 56 systems regression scenarios are authored but not executed, and that typecheck, Expo Doctor, asset validation, APK build, and physical-device QA remain unverified.
- Documentation-only update. No gameplay code, save behavior, monetization logic, dependencies, CI triggers, workflow runs, Android builds, EAS operations, deployments, purchases, merges, or paid services were changed or initiated.

## 2026-12-23 — Finalize gacha regression assertions

- Updated the pre-existing deterministic rarity-selection test to expect an explicit error for an unavailable rarity pool instead of the old cross-rarity fallback.
- Corrected the RNG-boundary assertion regex so it matches the new finite [0, 1) validation error text.
- The 29 test scenarios now consistently reflect the hardened gacha selection contract.

## 2026-12-23 — Gacha pool integrity

- Hardened rarity selection so a requested rarity with no configured items now fails explicitly rather than silently awarding an item from a different rarity.
- Validated the current catalog distribution: engineers have 3 Common / 6 Rare / 4 Epic / 3 Legendary; equipment has 7 Common / 9 Rare / 6 Epic / 2 Legendary entries.
- Added regression coverage confirming all displayed rarity pools resolve to matching items and invalid random-source values are rejected before a reward is selected.
- No gacha percentages, item stats, drop weights, gem prices, or existing player balances were changed. Test execution remains pending; no Actions workflow was triggered.

## 2026-12-23 — Testable Tape-Out prestige calculation

- Extracted Tape-Out threshold, Patent Credit award, Faster Start opening balance, and national factory reset into the pure game-engine function calculateTapeOut.
- The Zustand store now delegates to that calculation before saving the updated game, preserving the existing return value and save behavior.
- Added deterministic regression checks for threshold eligibility and 2.5× threshold scaling, one/multiple Patent Credit awards, Faster Start, factory reset, preservation of national Patent Tree/automation time/timed boosts, player-wide state, and immutable input state.
- No prestige thresholds, award formulas, monetization, dependencies, save schema, build workflows, or release configuration were changed. The local suite remains unexecuted; no Actions run or APK build was triggered.

## 2026-12-23 — Core economy and reward regression coverage

- Expanded the local systems suite to cover base facility income, assigned engineer/equipment boosts, timed-income expiry, national Patent Tree yield, production and station upgrades, R&D discount caps, batch payouts, gacha probability totals/boundaries, equipment rarity, engineer mastery, daily-login milestones, and rank thresholds.
- Corrected the legacy save-v6 regression expectation to account for the complete sequential migration path through schema v8.
- Hardened daily-login reward calculation against non-finite income/streak inputs and huge finite credit products. Reward output now remains a finite, safe integer and keeps the minimum one-credit grant.
- No balance values, gacha weights, package dependencies, native configuration, backend, workflows, deployments, or release versions were changed. The expanded local suite has not yet been executed; no GitHub Actions workflow was run.

## 2026-12-23 — Country-specific automation cadence and save schema v8

- Fixed the Auto-Unlock Upgrades Patent Tree timer to use the active country's campaign playtime instead of the player-wide playtime counter. Switching countries no longer advances or phase-shifts another country's automation cadence.
- Added campaignPlaySeconds to the national campaign snapshot and fresh-campaign baseline. Each country's timer is saved/restored independently and remains through Tape-Out within that national campaign.
- Added schema v7→v8 migration. Old saves start the new campaign timer at zero rather than copying the historic shared playtime into the active nation; existing country upgrades, Patent Credits, Patent Tree nodes, and factory progress are retained.
- Made timer interval detection resilient to fractional tick timing and delayed frames; elapsed 15-second boundaries are counted, and missed intervals can be processed without relying on exact modulo equality.
- Extended the zero-dependency systems suite with fresh timer, country switch/restore, migration, and elapsed-interval checks.
- No new packages, native modules, backend changes, workflow triggers, EAS operations, APK builds, deployments, Neon mutations, or PR merges. Systems tests, typecheck, Expo Doctor, and device QA remain unrun.


## 2026-12-23 — Country progression regression harness and visual asset backlog

- Added a dependency-free systems test runner using the TypeScript compiler already declared by the app. It covers campaign activation guards, fresh-country baselines, independent progress save/restore, player-wide data retention, snapshot immutability, schema-v6 Patent Tree migration isolation, schema-v7 snapshot retention, invalid country fallback, and future-schema rejection.
- Added the npm script test:systems; it compiles only the two pure campaign/migration modules into a temporary OS directory and runs Node assertions. It does not install packages, create persistent build files, call external services, or invoke GitHub Actions.
- Added ART_ASSET_BACKLOG.md with all six ordered visual priorities. The generated 16-character portrait sheet has been split into 384×384 local PNG crops, but the repository still uses its current engineer portraits until those binary files can be integrated and visually checked.
- Recorded the remaining equipment, 15-facility, production-floor, semiconductor cleanroom, and phased country-identity art work. No generated UI mockup is represented as a gameplay screenshot.
- No gameplay balance, save schema, backend, billing, Ads, EAS, native config, build workflow, deployment, or PR state was changed. The systems test command has not been executed here; typecheck, Expo Doctor, APK build, and device QA remain unverified.

# Development Log

## 2026-12-23 — Philippines-first national campaign foundation

- Established the Philippines as the only active country in the current game build.
- Added a country campaign catalog for the Philippines, South Korea, and Taiwan. South Korea and Taiwan are roadmap entries only and cannot be selected or played yet.
- Defined the standard new-country opening: 420 Credits, Garage Bench, zero local facility upgrades/R&D, and the same five-sector industrial progression as the Philippines.
- Added independent country campaign snapshots for local credits, facilities, facility selection, Floor/R&D upgrades, boosts, batch progress, and Tape-Out state. Local saves and JSON exports now include the active country's latest snapshot.
- Added guarded country activation logic that saves the current country's progression, resumes a saved campaign when available, and starts an unplayed active country from the standard Garage Bench baseline.
- Kept career level, Gems, engineer/equipment collections, perks, settings, and career lifetime records player-wide.
- Advanced the local save schema to version 6. Existing v1.0.8 saves migrate into the Philippines campaign without resetting the existing Philippine factory progress.
- Added the Philippines national-campaign card and planned South Korea/Taiwan roadmap entries to the Facilities screen.
- No package dependencies, native configuration, backend, billing, Ads, EAS, deployment, GitHub Actions workflow runs, or APK builds were changed or triggered. APK generation and physical-device QA remain pending.


## 2026-12-23 — Functional Floor and R&D upgrade mechanics

- Replaced the generic all-upgrades income multiplier with effects tied to each upgrade's description.
- Intake Rate, Conveyor Speed, Dispatch Speed, Diagnostic Speed, and ESD Conveyor Tech now affect production progress; Rush Diagnostics improves station work.
- Batch Capacity adds two work slots and one board per level so the larger batch keeps its per-board production pacing; Auto-Testing Jigs add inspected boards per batch; Instant Fix can add a bonus inspected board per dispatch.
- Facility Revenue, Revenue / Unit, Component Sourcing, and ISO QA Standards now affect passive income.
- Lot Bonus and Batch Yield Bonus now increase credit payouts on both idle and manually completed batches.
- R&D Automation discounts R&D purchases (up to 50%); manual research, the displayed price, and automatic research purchases share the same cost calculation.
- Kept the existing save schema and local-only tester scope. No dependencies, backend, native configuration, workflow, signing, Actions run, or APK build changes.


## 2026-12-23 — Active production station gameplay

- Replaced the station-card XP-only interaction with a real production action that advances the current batch by 5% baseline; Rush Diagnostics adds 0.5 percentage point per research level, capped at +5 points.
- A station action awards 2 career XP; if it completes a batch, batch payout, normal dispatch counters, inspected-board counts, and dispatch XP are also applied.
- Added a 4-second global UI cooldown so manual station work is meaningful without allowing unlimited tap-driven progression.
- Added the station interaction and cooldown to the internal tester checklist and README.
- No dependency, save-schema, native-project, backend, workflow, or signing changes. No GitHub Actions run or APK build was triggered.

## 2026-12-23 — First offline tester release preparation (v1.0.8)

- Bumped the Expo app/package version to `1.0.8` and Android `versionCode` to `4` for a new tester APK while keeping the existing Android application ID unchanged.
- Added an explicit `TEST` release channel and disabled Guest Cloud Save in the tester build. The Settings screen no longer reads or creates cloud sessions when the feature flag is off; it explains local-only save behavior and directs testers to export JSON before reinstall/reset.
- Kept ad and billing adapters in mock mode, with an in-app disclosure that no real ads or payments are active.
- Linked the Support / Feedback control to a structured GitHub tester-feedback issue form and added a manual QA checklist.
- Replaced the first-test APK path with a manual-only GitHub Actions Gradle build on the public repository's standard Ubuntu runner. The workflow validates the app, generates Android native code, builds and verifies a release-variant APK, and keeps the artifact for 3 days. It does not use EAS, deploy, submit to Google Play, or touch Neon.
- The APK uses the Expo-generated debug/test signing configuration and is not suitable for Play Store publication. The public repository means the artifact is available to repository readers, not restricted to invited testers.
- APK generation and physical Android device QA remain outstanding release steps. The test signing certificate must be kept consistent across tester builds; a production signing key remains a separate future requirement.


## 2026-12-23 — Initial playable source foundation

- Created a standalone Expo/React Native Android project, separate from all portal projects. Initial source release version is 1.0.0.
- Added local storage adapter, sequential save migration entry point, Zod import validation, rewarded-ad and billing mock adapters, and haptics wrapper.
- Implemented the initial playable loop: credits, income/min, batch progress, dispatch XP, floor upgrades, facilities, R&D, team/equipment collection, mock shop, offline earnings, and Tape-Out reset.
- Configured portrait orientation and Android package placeholder `com.benchtofab.eetycoon`.
- Configured Expo owner/project slug to `rupert2133s-team/ece-tycoon`; no new Expo project or backend is introduced.
- Added daily task/gem counters with date rollover, daily cap enforcement, foreground resume offline-earnings calculation, and sequential additive v0→v1 save migration.
- Verification pending dependency installation and TypeScript/Expo checks. No APK/AAB has been built or signed in this environment.


## 2026-12-23 — Save reliability and quota hygiene milestone

- Fixed the active-play autosave defect: the old 4-second debounce was reset by each 1-second simulation tick, so it did not fire while playing. Replaced it with a 15-second periodic checkpoint; background/pause still checkpoints immediately.
- Added a last-known-good local save copy and recovery attempt. If both copies fail validation, simulation and autosave pause and the UI requires explicit reset confirmation rather than silently overwriting data.
- Added sequential v0→v1→v2 migrations, future-schema rejection, and lifetime counters for upgrades, research, and facility unlocks.
- Daily reward streak increments only on consecutive local calendar days and restarts after a missed day.
- Added career lifetime statistics and What’s New content bump to 1.0.1.
- Added .easignore to exclude repository metadata, generated/native outputs, docs, fixtures, logs, and build archives from EAS uploads. No workflow files or EAS build settings changed.
- Audit snapshot: approximately 87.7 KB tracked content; no large files, no Git LFS, and no GitHub workflow files.
- No EAS build/update/deploy/submit or GitHub Actions workflow was run. TypeScript, Expo, and device verification remain pending a local diagnostics pass.


## 2026-12-23 — Daily reward and task claim milestone

- Added atomic daily task claiming: progress is rechecked and duplicate claims are rejected in the game store; gem rewards and XP are applied together.
- Added the six-day reward grid and day-7/day-15/day-30 streak milestone cards.
- Routed the Shop's free daily gem pack through the mock rewarded-ad adapter, following the same countdown/No Forced Ads behavior as other rewarded actions.
- Corrected the package doctor script to invoke Expo Doctor through npx.
- Extended .easignore to exclude Markdown documentation from EAS uploads while retaining runtime source and required artwork.
- No cloud builds, updates, submissions, deploys, workflows, or CI runs were triggered.

## 2026-12-23 — Facility map and collectible gacha milestone

- Replaced the facility list with an interactive circuit-campus node map. Selecting a node previews sector, passive income, unlock cost, and Open/Locked state; unlock and GO TO FLOOR actions call the game store.
- Added tiered rarity tables for Basic/Premium engineer and equipment pulls. The displayed odds match the actual weighted rarity roll.
- Added Basic/Premium hire and crate selectors, 6/25-gem engineer pulls and 3/10-gem equipment pulls. Free rewarded pulls remain Basic-only and retain daily caps.
- Added engineer detail sheets and direct role assignment; added equipment detail sheets and passive boost descriptions.
- No new dependencies, native modules, Expo config changes, build-profile changes, or workflows.
- No EAS cloud builds/updates/submissions/deploys and no GitHub Actions runs.


## 2026-12-23 — Sector progression and engineer mastery foundation

- Added sequential sector access: each sector remains inspectable, but facilities cannot be unlocked until every facility in the preceding sector is open.
- Added an additive v2→v3 save migration and per-engineer mastery defaults, preserving the existing v0/v1/v2 migration path.
- Added uncapped engineer mastery powered by Wildcard Shards. The first rank costs 3 shards, each later rank adds 2 to the cost, and each rank compounds the engineer stat by 1%.
- Updated Best Team and passive-income calculations to account for engineer stars and mastery.
- Expanded the engineer collection to 16 entries and standardized the equipment category to RF/Comms and Sector 3 to RF & Communications Systems.
- Aligned the Android package ID with `com.benchtofab.ecetycoon` before the first store release; an installed app will require a fresh native build to use the new application ID.
- Bumped the content version to 1.0.2. No new dependency, workflow, cloud build, update, submission, or deployment was introduced.


## 2026-12-23 — Sector and engineer progression UI

- Added locked-sector indicators, clear prerequisite lists, per-sector facility counts, and disabled unlock actions until the previous sector is complete.
- Added the Engineer TOTAL BOOST and 16-card collected counter, four-role roster stat lines, and an Assign Best state that becomes muted when the optimal team is already equipped.
- Expanded the engineer collection into four columns, displaying rarity, star rank, mastery, and primary stat.
- Added engineer profile mastery rank, shard cost, and a Wildcard Shard purchase control. Max-star duplicate reveal text now distinguishes shard conversion.
- Renamed the visible RF equipment filter to RF/Comms to match the ECE specification.


## 2026-12-23 — Facility-specific production and post-max mastery UX

- Added production-line configurations for all 15 facilities so the Floor title, incoming unit type, four station names/descriptions, and shipment label change with the selected facility.
- Exposed post-level-60 Mastery purchases for floor upgrades and R&D after the first Tape-Out. Before prestige, the capped UI now explains that Tape-Out unlocks mastery instead of leaving a dead MAX button.
- The existing store already supported post-prestige purchases above level 60; this update makes those controls reachable and labels levels as Mastery +N.
- No dependencies, native modules, workflow runs, cloud builds, or deployment operations were added.


## 2026-12-23 — Locally generated audio kit

- Added an offline deterministic Python standard-library generator and 19 bundled mono 16-bit WAV assets: 18 UI/gameplay SFX plus a 48-second 22.05 kHz ambient music loop with an equal-power wrap crossfade.
- Added an `expo-audio` playback adapter with preloaded local assets, music/SFX volume controls, mute handling, a 70ms coin-pop cooldown, and automatic music pause/resume on Android AppState transitions.
- Wired UI taps, tab changes, station taps, upgrades, facility unlocks, dispatches, gacha reveals, task rewards, level-ups, Tape-Out, and the Settings Test Sound control.
- Mute now dims the Music and Sounds controls while preserving their saved values.
- Added the SDK 58-compatible `expo-audio` dependency and config plugin with microphone, recording, and background playback disabled. This requires a fresh native Android build for the module to be included; no cloud build was run.
- The audio is fully offline, self-generated, and bundled in the repository. No external URLs, streaming services, microphone permissions, or sound licensing dependencies are required. Coin pops are pitch-varied by ±5% and rate-limited to 70ms; batch dispatches, gacha reveals, and Tape-Out also trigger the enabled haptic adapter.
- Renamed the RF-sector lab to POWER CONVERSION LAB while retaining its original facility ID so saved unlock progress remains valid.


## 2026-12-23 — Consistent shell HUD and reward badge

- Added an always-visible contextual subheader and Income/Min card on all five main tabs.
- Added the clipboard badge dot only while at least one daily task or the daily login reward can be claimed; it disappears when nothing is claimable.
- Added coin-pop and soft-error feedback to daily gem and offline reward interactions.


## 2026-12-23 — Daily task polish and gem cap

- Added unique icons and singular/plural progress labels to all six daily tasks.
- Added the next-midnight countdown, unclaimed-reward expiry note, and claimed-task-gem progress meter.
- Capped daily task gem rewards at 10 while preserving the 25 Career XP reward; the claimed chip records the exact gems paid for each task.
- Added sequential v3→v4 save migration for the task gem counter and per-task payout map. Existing v3 claimed tasks are carried forward as reward chips; a new day resets the daily task totals.
- Bumped the content version to 1.0.3.


## 2026-12-23 — Team and equipment collection polish

- Changed the four active engineer role slots into side-by-side roster cards with rarity, stars, mastery, and stat contribution on each card.
- Added five explicit equipment bonus groups: Assembly Speed, Batch Income, Diagnostic Speed, Station Income, and QA Speed; owned items still stack passively and remain part of the income multiplier.
- Added the 24-tool total counter, per-category owned/total counts, and a four-column equipment grid with stat labels and detail sheets.
- Added the bottom Android safe-area inset so the dock sits above gesture and three-button navigation regions.
- Expanded What's New v1.0.3 to describe the new progression, mastery, audio, and daily-task features.


## 2026-12-23 — Income-scaled daily login rewards

- Changed daily login days 1–6 to small credit shipments scaled to current Income/Min, with a larger 30-minute-income Day 7 crate reward.
- Kept the 7/15/30-day Silicon Core milestones separate and aligned the preview values with the shared `dailyLoginReward()` calculation used by the store.
- The Day 7 card now highlights both the scaled credit shipment and +5 Silicon Cores.


## 2026-12-23 — Welcome Back offline reward

- Added an ephemeral offline elapsed-time value to the local store so the Welcome Back sheet can show the actual capped duration without modifying the persisted save shape.
- Added a shared x1/x2 offline claim action with a hard maximum multiplier of 2. Claim ×2 uses the existing mock rewarded-ad adapter; the No Forced Ads entitlement bypasses its five-second mock countdown.
- The Welcome Back card now shows elapsed hours/minutes, the offline time cap (8h base / 24h with Patent Tree), the standard Claim action, and Claim ×2 with its simulated reward.
- Reset/import clears stale offline elapsed state. No server, account, or cloud dependency was added.


## 2026-12-23 — Shop offer balance and v1.0.4 metadata

- Master Engineers Pack grants four unique Rare/Epic engineer IDs (Mika, Aya, Bea, and Sam), applies +42% permanent global income, and applies the advertised +19.5% production service speed to batch throughput.
- Credit bundles are dynamic: Workshop Starter = 10 minutes of current Income/Min, Factory Crate = 60 minutes, and Fab Capital = 280 minutes. Preview and mock grant use the same amount encoded in the product ID.
- Updated the Master Engineers Pack description with its exact bonuses and synchronized Expo app, npm package, and content versions at 1.0.4.


## 2026-12-23 — Functional Patent Tree

- Added a validated one-patent purchase action for all Patent Tree nodes; the Career Profile UI no longer directly mutates save state to buy a node.
- Faster Start begins each post-Tape-Out run with 2,000 additional credits. Higher Base Yield applies a permanent +25% facility-income multiplier. Unspent Patent Credits continue to add +10% income each.
- Extra Batch Slots increases batch capacity from 24 to 30 work-seconds and output from 12 to 15 boards per dispatch; the Floor progress meter uses that capacity.
- Bonus Drop Rates adds +1.5 percentage points to Epic and +0.5 to Legendary odds (funded by -2 Common); the odds panel displays the exact adjusted weighted rates.
- Auto-Unlock Upgrades purchases the cheapest affordable Floor or unlocked R&D level every 15 seconds and awards the associated XP and lifetime/daily counters.
- Offline Cap Extension continues to extend earnings from 8 hours to 24 hours.


## 2026-12-23 — Patent Tree integration and ECE career rank terminology

- Implemented gameplay effects for every Patent Tree node, including faster Tape-Out starts, 25% higher base yield, +25% lot capacity/output, +2 points of Epic/Legendary drop odds, 15-second automatic purchasing, and 24-hour offline earnings.
- Odds screens display the patent-adjusted table, exactly matching the weighted roll calculation.
- Patent Tree purchases now pass through a validated store action and display the +10% unspent Patent Credit passive-income trade-off.
- Updated the rank ladder terminology to Junior ECE (Lv. 10–19) and Licensed ECE (Lv. 20–29).
- Synchronized Expo app, package, and content versions at 1.0.5.


## 2026-12-23 — Engineer roster interaction fix

- Corrected the JSX expression around the four-slot Active Roster and made each assigned role card tappable, opening the selected engineer's profile, swap, and mastery controls.


## 2026-12-23 — Mock store entitlement and engineer pack integrity

- Permanent mock offers (No Forced Ads, Double Income, Master Engineers Pack) are now one-time entitlements; repeat taps are rejected in the store layer and the UI shows OWNED.
- Master Engineers Pack grants Mika, Aya, Bea, and Sam at 1/5 stars. Existing pack engineers advance a star, and a duplicate already at 5/5 converts into one Wildcard Shard. The pack updates daily card-collection progress by four.


## 2026-12-23 — Audio startup preferences and support entry

- Audio players now initialize only after the local save has hydrated, applying the saved mute and volume preferences before ambient playback starts. The audio player does not start when save recovery is paused.
- Added a concise Support / Feedback entry in Settings that directs reports to the project's GitHub Issues page.


## 2026-12-23 — Floor boost countdown and Unit Paths toggle

- Connected the Unit Paths setting to the live Floor canvas. Turning it off hides the guide conveyor track and moving path dot without changing the simulation or income.
- Speed ×2 and Income ×2 buttons now display live mm:ss countdowns while active; additional rewarded claims continue to stack the two-minute duration.


## 2026-12-23 — Daily task cap preview accuracy

- Daily task reward badges now show the actual remaining gem amount under the 10-gem cap (including 0 after the cap is reached), while preserving the +25 XP claim value.


## 2026-12-23 — Final source documentation reconciliation

- Updated README feature and save-migration descriptions to reflect schema v4, all functional Patent Tree effects, the offline Claim ×2 flow, and current implemented progression systems.
- Clarified that TypeScript/Expo Doctor, native Android package build, visual device QA, and Play Store acceptance remain outstanding rather than implying release readiness has been verified.


## 2026-12-23 — Manifest-driven visual asset integration (v1.0.6)

- Verified uploaded artwork against the original ZIP; Git blob hashes matched selected portrait, production tile, splash, and app-icon images byte-for-byte.
- Added a static TypeScript catalog mapping 16 engineer portraits, 24 equipment illustrations, five sectors, four role badges, six task icons, five navigation icons, boost/HUD art, four currency tokens, gacha crates/briefcases, shop banners, and offline floor/map backgrounds to game IDs.
- Replaced collection, roster, facility, task, navigation, HUD, boost, shop, and detail placeholders with locally bundled PNG artwork. Gameplay rules and local-save semantics remain unchanged.
- Synchronized semantic UI colors and palette/rarity colors with design_tokens.json.
- Updated Expo app icon, adaptive icon foreground/background, and splash image. Bumped app/package/content version to 1.0.6 and Android versionCode to 2.
- Moved editable SVGs, native Android mipmap/XML sources, manifest, and design tokens into design/bench-to-fab-assets/; retained Play Store graphics in store/. Both folders are excluded from EAS uploads.
- No packages, auth provider, cloud save, leaderboard backend, or remote assets were added. No EAS build/update/submit/deploy or GitHub Actions workflow was run. TypeScript and device visual verification remain pending local diagnostics.


## 2026-12-23 — Optional guest cloud saves and Vercel API foundation (v1.0.7)

- Added a standalone Vercel Functions backend under `backend/`, configured as the Vercel project root, with one shared Node.js handler for health, guest session, and cloud-save routes.
- Added a module-scoped, two-connection PostgreSQL pool using Vercel's `attachDatabasePool` and the Production-only `GAME_API_DATABASE_URL` secret. The secret uses the least-privilege `ece_tycoon_api` role and is never shipped to the Android app.
- Added anonymous device-bound guest sessions with 256-bit opaque tokens, SHA-256 token hashes at rest, 365-day inactivity expiry, and a 50-per-hour guest-creation limit using a keyed HMAC-SHA-256 fingerprint of the client network address.
- Added version-4 JSONB cloud saves with a 256 KiB limit, save-shape validation, revision-based optimistic concurrency, and HTTP 409 conflict responses.
- Added optional Settings controls for creating a guest session, manually uploading local progress, and restoring a cloud copy. Replacing an existing cloud copy or local save requires explicit confirmation; restore retains the current local save as the last-known-good backup.
- Added Expo SecureStore `~58.0.4`; this native dependency requires a fresh Android binary. Local AsyncStorage remains the offline source of truth and cloud sync is never automatic.
- Updated Expo/package/content version to 1.0.7 and Android versionCode to 3. Excluded the backend source from EAS uploads.
- No GitHub Actions, Expo builds, Vercel Preview deployment, or Production deployment were run. TypeScript, API runtime, Android binary, and device QA remain pending.


## 2026-12-23 — Cloud-save audit corrections

- Replaced the first draft's incomplete server-side save checks with a server-side Zod schema matching every required field and constraint in the app's `SaveSchema` (v4).
- Corrected optimistic concurrency: revision 0 now uses insert-if-absent, while positive revisions use update-only-if-current-revision-matches. Stale creation and stale updates now return HTTP 409.
- Added a streaming request-body limit so chunked requests cannot bypass the 264 KiB request cap by omitting `Content-Length`.
- Reduced the Vercel Postgres pool to one connection per function instance and added safe idle-client error logging.
- Active guest API requests now refresh the 365-day inactivity expiry and `last_used_at`; expired sessions are cleared from SecureStore and the Settings panel returns to the enable-session state.
- Added explicit `@types/node` and backend Zod dependencies to make the backend TypeScript environment self-contained.
- Regenerated the Production rate-limit HMAC pepper using a cryptographically secure random source. No secret value is written to the repository or app bundle.
- TypeScript/package-install/runtime/device validation remains pending because this environment cannot reach GitHub/npm from the container. No GitHub Actions, Android build, or Vercel deployment was initiated.


- Added an explicit destructive cloud-data deletion control. It removes the guest account and cascaded sessions/save, while retaining local AsyncStorage progress. Reset Progress now clarifies that the cloud copy remains unaffected.

- Added bounded cleanup for expired guest accounts and stale rate-limit fingerprints. Expired guest data remains stored for a 30-day retention period but is not accessible after token expiry. Cleanup is limited to one transactional pass per hour, removing at most 50 expired guest accounts and 100 stale rate-limit rows per pass, using a reserved maintenance marker. Cleanup failures are logged without blocking guest-session creation. Added an index on the rate-limit window timestamp to support the cleanup scan. Requests rejected by the guest rate limit do not trigger cleanup.
- Restricted guest-account deletion to a currently valid, non-revoked session. Expired/revoked bearer tokens receive HTTP 401 rather than deleting retained cloud data.

- Validated the cleanup and active-token deletion SQL with Neon EXPLAIN (without executing the mutations) and verified the `ece_tycoon_api` role has the required DELETE/UPSERT privileges.

- Added the `guest_session_limits_window_idx` index on `window_started_at` to support bounded cleanup of old rate-limit fingerprints. The DDL completed on the existing Neon main branch; the API role's delete and upsert privileges were verified.

- Added a SecureStore preflight before guest creation and a best-effort guest-account deletion if the device cannot persist the returned bearer token, avoiding inaccessible guest accounts when secure storage is unavailable.

## 2026-12-23 — Guest cloud-session hydration guard

- Settings now waits for SecureStore to finish reading before presenting the guest-account creation action. This prevents a quick tap from creating a second guest account and replacing the only device token for an existing cloud save.
- If SecureStore cannot be read, guest creation stays disabled and the player is told to close and reopen Settings to retry; the app does not assume that a read failure means no session exists.
- The load effect ignores late results after the Settings sheet unmounts.
- Source-level review completed. Full dependency-backed TypeScript/Expo validation and Android device QA remain outstanding; no EAS build, Vercel deployment, or production release was run.

## 2026-12-23 — Serialized local-save persistence

- Routed AsyncStorage primary-save writes and explicit clears through one promise queue. Concurrent 15-second checkpoints can no longer interleave their read/backup/write sequence, and a pending checkpoint cannot recreate old progress after a reset has completed.
- Cloud restore now updates the in-memory store before queuing the disk write. A checkpoint started after restore therefore observes the restored state instead of persisting the pre-restore state. If the restore write fails, the prior in-memory save is reinstated and a best-effort rollback write is queued.
- Source-level review completed. Dependency-backed typecheck, Expo Doctor, Vercel runtime validation, and Android device QA remain outstanding. No deployment, EAS build, or Actions workflow was run.

## 2026-12-23 — Reset/checkpoint ordering and cloud-operation guard

- Reset now switches the in-memory game to a fresh state before queuing storage deletion, then persists the current fresh state after the clear completes. A periodic checkpoint that overlaps reset can no longer recreate the old game save.
- Settings disables local import and reset while an upload, restore, guest creation, or cloud deletion is in progress, preventing conflicting user-initiated save operations.
- Vercel request-header documentation was checked: Vercel overwrites `X-Forwarded-For` to prevent IP spoofing, supporting its current use as the guest-creation rate-limit key input.
- Source-level review completed; full package-backed checks and Android device testing remain outstanding. No deployment, EAS build, or GitHub Actions workflow was run.

## 2026-12-23 — Import save durability and operation locking

- Manual save import now takes the same operation lock used by Cloud Save, preventing upload/restore/delete from racing a file-picker import.
- Successfully imported saves are persisted immediately rather than waiting for the next periodic checkpoint. If the storage write fails, the previous in-memory game is restored and a best-effort rollback write is queued.
- Reopening Settings clears stale SecureStore error notices when a fresh session lookup starts and succeeds.
- Source-level review completed; dependency-backed typecheck, Expo Doctor, API runtime validation, and Android device QA remain outstanding.



## 2026-12-23 — TypeScript preflight and consolidated CI readiness

- Added a wildcard PNG module declaration using React Native's `ImageSourcePropType`, covering all 83 statically imported runtime artwork assets already present in the repository.
- Switched the status-bar component to the installed Expo SDK 58 `expo-status-bar` package and its `style="dark"` API; retained the app's existing light canvas background at the root.
- Added strict non-negative integer-map normalization to save migration. Upgrade levels, R&D levels, engineer stars (capped at five), engineer mastery, and daily task reward maps now retain valid numeric entries and discard malformed values before they reach the version-4 save schema.
- Consolidated the CircleCI validation config onto the cloud-save development branch: app typecheck, Expo Doctor, Android JavaScript bundle export, and Node 26 backend typecheck. Install steps explicitly use npm without generating lockfiles; the workflow does not build or deploy.
- Focused strict TypeScript smoke check passed for the PNG declaration, Expo StatusBar prop shape, and numeric migration helper. Full dependency-backed app/backend checks remain for the single CircleCI run.
- No additional dependencies, lockfiles, native modules, EAS build, GitHub Actions run, Vercel deployment, PR merge, or production release were initiated.

## 2026-12-23 — CircleCI TypeScript syntax correction

- Fixed the app TypeScript check failure in `src/lib/adapters/cloud.ts`: the guest-session SecureStore cleanup error message contained an apostrophe inside a single-quoted string, causing TypeScript parser errors. Changed only the string delimiters to double quotes; message text and error behavior are unchanged.
- The next validation is the single CircleCI run triggered by this development-branch push. Dependency-backed typecheck, Expo Doctor, Android JavaScript export, and backend typecheck results remain pending.
- No EAS build, GitHub Actions run, Vercel deployment, PR merge, or production release was initiated.

## 2026-12-23 — Separate app and backend TypeScript scopes

- Corrected the root Expo TypeScript project scope: its recursive `**/*.ts` include was pulling in `backend/api/cloud.ts` before backend dependencies were installed, causing the app typecheck to fail on `@vercel/functions` and `pg`.
- Added `backend` to the root `tsconfig.json` exclude list. The backend remains independently compiled by `backend/tsconfig.json` after CircleCI installs its own dependencies under `backend/`.
- No dependencies, lockfiles, runtime code, or CI job count were changed. The next development-branch push is the consolidated validation attempt; no EAS build, GitHub Actions run, Vercel deployment, PR merge, or production release was initiated.

## 2026-12-23 — Expo Doctor SDK 58 alignment

- Removed `newArchEnabled` from `app.json`. Expo SDK 55 and later always use the New Architecture, and the setting is no longer part of the supported app-config schema.
- Added `expo-asset ~58.0.21` as a direct dependency required by `expo-audio`.
- Aligned the app dependencies with the SDK 58 versions reported by Expo Doctor: `expo ~58.1.5`, `react-native 0.88.2`, and `typescript ~6.0.3`. The independent Node 26 backend TypeScript toolchain remains unchanged.
- Updated both CircleCI npm install commands to allow job-local lockfile generation. CI dependency caching remains disabled; these generated workspace lockfiles are not committed to the repository.
- Pipeline #21 failed in Expo Doctor after 16/20 checks passed. The reported config, peer-dependency, and package-version issues are addressed in this change; the next validation will determine whether the remaining Expo Doctor checks and later CI steps pass.
- No EAS build/update/submit/deploy, Vercel deployment, GitHub Actions run, PR merge, or paid resource was initiated.

## 2026-12-23 — Migrate source validation from CircleCI to GitHub Actions

- Replaced the CircleCI pipeline with one GitHub Actions validation job on the standard `ubuntu-24.04` hosted runner, scoped only to pushes on `cloud-save-foundation`.
- The workflow performs the same four checks: app TypeScript typecheck, Expo Doctor, Android JavaScript bundle export, and Node 26 backend TypeScript typecheck.
- Kept the workflow validation-only: no EAS commands, Android APK/AAB build, Vercel deployment, store submission, or release actions.
- Disabled dependency caching and did not add artifacts. npm creates temporary workspace lockfiles during each install so Expo Doctor can verify the lockfile check; those generated files are not committed.
- The repository is public, so standard GitHub-hosted runners are free under GitHub's current Actions billing rules. No larger runner, paid action, paid tier, or additional service is used.
- Removed the CircleCI config from the development branch. The earlier CircleCI pipeline #23 remained blocked before job execution; this migration avoids relying on that scheduler.
- The push containing this workflow is the single consolidated validation trigger. Later source changes should continue to be batched before pushes.
- No EAS build/update/submit/deploy, Vercel deployment, PR merge, or paid operation was initiated.

## 2026-12-23 — TypeScript 6 path configuration compatibility

- The first GitHub Actions run installed 483 app packages successfully and reached the app TypeScript check.
- TypeScript 6 reported `baseUrl` as deprecated (TS5101). Removed the redundant root `baseUrl: "."` option while preserving the existing `@/*` path mapping, which resolves relative to the tsconfig when no baseUrl is set.
- Expo Doctor, Android JavaScript export, and backend typecheck were skipped after the app typecheck stopped. They remain pending the next consolidated GitHub Actions run.
- No lockfile was committed, no dependency cache or artifact upload was enabled, and no EAS build, deployment, merge, or paid operation was initiated.


## 2026-12-23 — TypeScript 6 path alias correction and manual-only Actions policy

- GitHub Actions run #2 successfully installed the app dependencies, then failed at the root app TypeScript check with TS5090: the `@/*` alias target `src/*` was non-relative after the deprecated `baseUrl` option had been removed.
- Updated the alias target to `./src/*`, resolving it relative to the root tsconfig as recommended by the TypeScript 6 TSConfig documentation.
- Changed `.github/workflows/validate.yml` from a push trigger to `workflow_dispatch` only. This prevents routine development pushes from consuming Actions runs; no workflow has been dispatched or rerun as part of this correction.
- GitHub requires a `workflow_dispatch` workflow file to exist on the default branch before it can be manually triggered. PR #1 remains a draft, so validation is intentionally pending until the manual workflow is available on the default branch through a separately approved change.
- The existing validation job remains source-only: app typecheck, Expo Doctor, Android JavaScript export, and backend typecheck. It does not invoke EAS, build an APK/AAB, deploy Vercel, or publish a release.
- No EAS build/update/submit/deploy, GitHub Actions dispatch/rerun, Vercel deployment, PR merge, or paid operation was performed.


## 2026-12-23 — Preserve guest cloud data after session revocation

- Corrected bounded expired-data cleanup to measure the 30-day retention period from `revoked_at` when a session has been revoked, otherwise from `expires_at`.
- The previous predicate ignored revoked sessions entirely, which could let a recently revoked guest account be selected for deletion during the next cleanup pass. The new `COALESCE(revoked_at, expires_at)` predicate preserves that account for at least 30 days after revocation as well as after normal expiry.
- Updated the backend API privacy/retention documentation. The bounded cleanup limits (50 guest accounts and 100 rate-limit rows per hourly pass) are unchanged.
- This is a source-only SQL change. No SQL was executed against Neon, no database grants or rows were changed, and no deployment or validation workflow was run.


## 2026-12-23 — Keep anonymous API health polls off Neon

- Changed `GET /api/cloud/health` from an unauthenticated `SELECT 1` database probe into a liveness/configuration response that checks only whether the server-side database pool is configured.
- A public health poll no longer opens a database connection or wakes the Neon Free compute. Authenticated session and save operations remain the real connectivity checks.
- Updated `backend/README.md` to distinguish configuration readiness from database connectivity.
- No database rows or grants were changed. No Vercel deployment, GitHub Actions dispatch/rerun, EAS build, PR merge, or paid operation was performed.


## 2026-12-23 — Explicitly confirm manual source validation

- Added a required `confirm_validation` boolean input to the manual GitHub Actions workflow; its default is false.
- The validation job runs only when the confirmation input is true and the selected ref is `cloud-save-foundation`. Selecting `main` or another branch cannot start the job.
- The workflow remains manual-only with no push or pull-request trigger. It continues to use one standard Ubuntu runner with dependency caching and artifact uploads disabled.
- Updated README and timeline instructions. No workflow dispatch, rerun, EAS build, Vercel deployment, PR merge, or paid operation was performed.


## 2026-12-23 — Vercel API project alignment check

- Inspected the existing Vercel project and its latest Production deployment without changing settings or starting a deployment.
- The project reports Node.js `26.x` and function region `sin1`, consistent with the backend and Neon Singapore region.
- The latest Production deployment was built from the current `main` baseline commit `a499003` and failed before build execution with `NOW_SANDBOX_WORKER_ROOTDIR_NOT_EXIST`: Vercel's configured Root Directory is `backend`, but that folder does not exist on `main` until the cloud-save branch is reviewed/merged.
- The planned `api.ece-tycoon.sagaportal.online` domain is not yet assigned to the project. This is a release-configuration item, not a reason to deploy or change DNS now.
- Recorded the findings in `backend/SECURITY_REVIEW.md`. No Vercel configuration, domain, environment variable, deployment, Neon data, or database grant was changed.


## 2026-12-23 — Prepare least-privilege Neon API grants (not applied)

- Reviewed the API's SQL statements against the live Neon schema using the existing `ece_tycoon_api` role, read-only. Confirmed tables are owned by `neondb_owner`; the API role is non-superuser, has no database/role creation privileges, has no role memberships, and lacks `game_cloud` CREATE.
- Prepared `backend/sql/least-privilege-api-role.sql` to replace the four broad table-level DML grants with column-specific access and only the necessary table-level DELETE privileges for guest-account and rate-limit cleanup.
- Changed guest-account creation to explicitly insert the generated `id` column, supporting the narrower column-level INSERT grant.
- Added operator instructions and documented that this script must be reviewed and tested separately. It is not run by CI, application startup, or deployment.
- No Neon SQL was executed for this privilege change. No grants, data, schema, or branches were modified.


## 2026-12-23 — Preserve permissions required by account cascades

- Refined the proposed least-privilege SQL after checking PostgreSQL's referential-action permissions: deleting a guest account invokes DELETE actions on `guest_sessions` and `game_saves`, and those child-table DELETE privileges must remain granted.
- Added table-level DELETE on the two referencing tables while keeping the rest of their access column-scoped. The application still issues no direct DELETE statements against those child tables; the grants exist only for the declared `ON DELETE CASCADE` relationships.
- Corrected the security review and operator README to explain this requirement. No Neon SQL or privileges were changed.


## 2026-12-23 — Scope save SELECT to used columns

- Confirmed through read-only PostgreSQL ACL catalog inspection that the current `ece_tycoon_api` role has no independent column ACL entries; effective column access currently comes from table-level `arwd` grants.
- Reduced the proposed save-table SELECT grant to the six columns read by the API, excluding the unused `created_at` column. The SQL script still grants DELETE on the dependent tables solely for account FK cascades.
- No database permissions, rows, or schema were changed.


## 2026-12-23 — Confirm Vercel API domain and Production secret readiness

- A non-decrypting Vercel metadata inspection confirmed `GAME_API_DATABASE_URL` and `GAME_API_RATE_LIMIT_PEPPER` both exist as Production secrets. Secret values were not decrypted or read.
- Confirmed `api.ece-tycoon.sagaportal.online` is already attached to the `ece-tycoon` Vercel project and reports verified.
- Corrected the security review: the API domain is not a pending setup item. The remaining known deployment blocker is the existing Vercel Root Directory setting (`backend`) against the current `main` baseline, which does not yet contain `backend/`.
- No Vercel environment variables, project settings, domains, deployments, or Neon data/privileges were changed.


## 2026-12-23 — Move destructive cleanup behind restricted database functions

- Removed direct application-role DELETE statements from the API's guest-account deletion and hourly cleanup paths.
- The API now calls `game_cloud.delete_guest_account_for_token(text)`, which only deletes an account when the supplied SHA-256 token hash belongs to an active, non-revoked session.
- The API now calls `game_cloud.prune_expired_cloud_data()`, preserving the global one-hour maintenance slot, 30-day expiry/revocation retention, 50-account cleanup cap, and 100-row stale rate-limit cap.
- Expanded the reviewed-but-unapplied SQL operator script to create both functions as `SECURITY DEFINER`, set a fixed search path, fully qualify table references, revoke function execution from `PUBLIC`, and grant only `EXECUTE` to `ece_tycoon_api`.
- The app role grant plan now contains no table-level DELETE; table operations are limited to column-scoped SELECT/INSERT/UPDATE and the two explicit function calls. The functions are owned by the migration executor, which must be `neondb_owner`.
- No SQL was executed in Neon. The functions and narrowed grants are not installed; the updated API must not be deployed until an operator has reviewed and applied the companion SQL after separate disposable-database testing.


## 2026-12-23 — Record remaining guest row-isolation risk

- A read-only catalog query confirmed row-level security is disabled on all four `game_cloud` tables (`relrowsecurity=false`, `relforcerowsecurity=false`). The API role does not have `BYPASSRLS`, but that is not an isolation guarantee while RLS is off.
- Documented that guest isolation currently depends on token validation, server-derived guest IDs, and parameterized SQL predicates. The service role can still read save/session rows across guests if its credential is compromised or a future query omits the guest predicate.
- Added a release-readiness follow-up to move guest-scoped reads/writes behind token-validating SECURITY DEFINER functions or design a trusted RLS context. A caller-controlled custom setting alone is not sufficient.
- No Neon RLS setting, policy, data, grant, function, or branch was changed.


## 2026-12-23 — Isolate Patent Trees by national campaign

- Corrected the country campaign boundary: Patent Credits and Patent Tree nodes now belong to each national industrial campaign, alongside its facilities, upgrades, R&D, production boosts, batch progress, and Tape-Out state. Career level/XP, Gems, engineers, equipment, account perks, and settings remain player-wide.
- Added save schema version 7. Version-6 saves migrate their existing top-level Patent Tree into the active country campaign (the Philippines in the current release); any inactive campaign snapshots receive an empty Patent Tree so legacy shared nodes do not leak into a new nation's progression.
- Country activation now restores that country's Patent Tree; a fresh campaign starts with no Patent Tree nodes. Local save normalization and Zod validation include the country-scoped node list.
- Fixed a missing comma in the changelog array that made the file syntactically invalid, and updated README/tester acceptance notes.
- Source changes were committed to `cloud-save-foundation`. No dependency installation, typecheck, Expo Doctor, GitHub Actions run, APK build, device QA, EAS operation, deployment, Neon mutation, or PR merge was performed.


## 2026-12-23 — Surface country-specific Patent Tree ownership in the UI

- Updated the Facilities campaign explanation to state that Credits, facilities, Patent Credits, Patent Tree unlocks, and Tape-Out progress are country-specific while player career and collection progress remain shared.
- Renamed the Career Profile's Patent Tree section to include the active country's name, avoiding the impression that its nodes apply globally.
- This is a presentation-only source change on top of save schema version 7. No app version or Android version code was bumped while the release remains unvalidated.
- No dependency install, TypeScript/Expo validation, GitHub Actions run, APK build, device QA, EAS operation, deployment, Neon mutation, or PR merge was performed.


## 2026-12-23 — No Ads offer and rewarded placement policy

- Reframed the legacy `no-forced-ads` entitlement as **NO ADS · LIFETIME**, preserving the stored entitlement ID so existing saves retain ownership.
- Proposed Philippine display price: ₱149.00 one-time (not a subscription). It is not connected to Google Play Billing and no payment is taken in TEST mode.
- Defined optional rewarded placements only; no forced interstitial, launch, banner ads, or ad walls.
- Replaced the unlimited rewarded-ad bypass with five instant ad-free reward claims per local calendar day, shared across eligible boosts, gems, free engineer/equipment pulls, and doubled offline earnings. Existing daily game caps remain in place.
- Added save schema v9 and v8→v9 migration for the dailyAdFreeClaims counter; existing ownership remains intact and the counter resets with daily counters.
- Updated Shop labels, Settings/privacy/What's New disclosures, tester acceptance checks, README, and monetization design documentation. App/package version remains 1.0.8 / Android versionCode 4 pending validation and release prep.
- Kept mock-only ad and billing adapters; no live SDK, product configuration, network call, Actions run, APK build, deployment, or charge was initiated.
- The systems suite now includes four monetization checks (33 total) but has not been executed. TypeScript, Expo Doctor, APK build, and physical-device QA remain outstanding.


## 2026-12-23 — Monetization gap audit and reward/purchase durability

- Audited every ad-service reference: the current app has one opt-in rewarded-ad call path and no wired banner, interstitial, launch-ad, or ad-wall placements.
- Fixed the No Ads reward save sequence: the daily claim counter is no longer persisted before reward delivery. The UI applies the reward and then checkpoints the combined updated state, so a restart cannot keep a consumed claim while reverting the reward as a separate completed save.
- Rewarded-ad completions now checkpoint their resulting reward; adapter failures display a recoverable message and do not grant a reward.
- Fixed the No Ads doubled-offline reward path so the Welcome Back panel closes after the doubled reward is claimed.
- Added an allow-list for known mock permanent and consumable product IDs. Both the mock billing adapter and the store grant action reject unknown IDs; permanent offers cannot be granted twice. Pull actions now report an unavailable result instead of treating an empty pull as a successful reward.
- Successful mock purchases checkpoint the granted entitlement/item. Restore Purchases now clearly reports that mock purchases have no Play receipt to restore.
- Documented production blockers: purchase restoration after reinstall, Play token verification, idempotent acknowledgement/consumption, pending/refunded/revoked purchase handling, editable-save entitlement spoofing, trusted daily reset, consent/age/privacy review, and Play Console localized pricing.
- Added a new product-catalog validation regression case. The systems suite now contains 34 scenarios; it has not been executed in this environment. No live SDK, Actions workflow, build, deployment, or paid integration was introduced.


## 2026-12-23 — Prevent duplicate rewarded actions and mock purchase grants

- Audited the rewarded-action and mock-purchase handlers for rapid repeated input. React state alone was not a synchronous mutex, so two taps before a rerender could start parallel ad or purchase flows.
- Added a component-local synchronous action lock covering rewarded-ad / No Ads reward paths and mock purchase confirmation. The lock is acquired before asynchronous work and released on every completion path, preventing duplicate in-flight grants from rapid taps.
- Added a manual tester regression check for rapid repeated reward taps and purchase confirmation. Existing per-day reward limits and purchase allow-list behavior are unchanged.
- This was a source-only UI concurrency fix. The local systems suite was not run, and TypeScript, Expo Doctor, APK build, and physical-device QA remain pending. No Actions workflow, EAS operation, deployment, Neon mutation, paid service, or PR merge was initiated.


## 2026-12-23 — Harden numeric save-import invariants

- Audited JSON import and migration boundaries for finite-but-extreme numeric values. Malformed career XP could otherwise force an effectively unbounded level-up loop, while out-of-range batch progress could cause an enormous batch-completion loop on the next production tick.
- Migration now rejects impossible career XP / unsupported career levels and active batch progress at or above its dispatch capacity. Inactive campaign snapshots with impossible batch progress are not restored as runnable campaign state.
- Progression-level records are normalized to a generous 5,000-level ceiling before income/mastery calculations; career levels are capped at 10,000. The save schema repeats the key career and batch invariants as defense in depth.
- Added three dependency-free systems regressions for malformed career XP, impossible batch progress, and extreme progression levels. The suite has 37 scenarios and has not been executed; typecheck, Expo Doctor, APK build, and physical-device QA remain pending. No Actions workflow, EAS operation, deployment, Neon mutation, paid service, or PR merge was initiated.


## 2026-12-23 — Bound local JSON save imports

- Added a 2 MB limit to the user-selected JSON import path. The app checks file metadata before reading and enforces a second text-length guard before JSON parsing, protecting the import path from oversized local files.
- Missing/unavailable files and oversized files now fail with explicit errors; the existing import rollback and last-known-good save behavior remains in place.
- Added tester acceptance checks for valid, oversized, empty, unreadable, and malformed save files. This is a source-only import-path hardening change; no build/test workflow or device QA was run.

## 2026-12-23 — Non-intrusive rewarded-ad frequency controls

- Set a strict free-player ceiling of **3 completed optional rewarded ads per local calendar day**, shared across boosts, Silicon Cores, free engineer hire, free equipment crate, and doubled offline earnings.
- Added a **10-minute cooldown** between completed rewarded placements. The cooldown timestamp carries across midnight; moving the device clock backwards cannot shorten the wait.
- The game never auto-opens ads and has no forced interstitial, launch/app-open, banner, pop-up, auto-play, or ad-wall placements. Players only enter a rewarded flow by tapping its button. Three is a maximum, not a target.
- Cancelled or unavailable rewarded placements do not count as completed views and do not grant rewards. The count increments only after the adapter reports completion.
- The lifetime No Ads entitlement continues to disable every ad placement and provides up to **5 instant ad-free reward claims per day**, shared across eligible reward actions. Existing gem/hire/crate limits remain intact.
- Added save schema v10 with safe migration for the rewarded-ad daily count and last-completed timestamp. The daily count resets with existing local-day counters; the cooldown timestamp is retained.
- Added deterministic coverage for the three-per-day cap, ten-minute cooldown boundaries, clock rollback, malformed counter/timestamp values, and v9→v10 migration. The test harness has not been run; TypeScript, Expo Doctor, APK build, and physical-device QA remain pending. No Actions run, EAS operation, deployment, Neon mutation, paid service, or merge was initiated.

- Follow-up UI audit found the income boost and secondary reward screens needed consistent disabled-state/status messaging. The shared frequency state is now displayed on Floor, Team, Shop, and Welcome Back screens, and all ad-backed buttons use the same cap/cooldown gate.

- Strengthened the adapter contract to report the actual impression moment. The three-per-day limit now counts shown ads even when cancelled, while pre-display load failures do not consume a slot. Reward credit still requires completion. Corrected the displayed cooldown timer at minute boundaries.

## 2026-12-23 — Career ceiling and numeric-stability audit

- Fixed a save-compatibility defect: runtime XP progression could exceed career level 10,000 even though save validation rejects levels above 10,000. The new pure progression transition shares the same maximum as the save schema, stops level rewards at the ceiling, and keeps stored XP below the next threshold.
- Preserved the existing per-level reward rule below the cap: +1 Gem and +80 Credits multiplied by the newly reached level.
- Bounded imported finite game numbers and integer counters at Number.MAX_SAFE_INTEGER, preventing extreme editable JSON values from entering currency, prestige, timestamp, and statistics calculations.
- Capped only the exponent input for the compounding mastery-income multiplier at 20,000 ranks. Normal progression retains the exact existing 1.01× per-rank formula; maximum schema-allowed upgrade/research levels can no longer make passive income infinite.
- Made rewarded-ad impression timestamps monotonic across a device-clock rollback that occurs while the placement is loading.
- Added deterministic tests for career ceiling behavior, normal level-up rewards, invalid XP, finite mastery scaling, and monotonic ad timestamps. Test harness execution, app typecheck, Expo Doctor, APK build, and physical-device QA remain pending.


## 2026-12-23 — Production monetization boundary and schema v11

- Removed mock ad playback, mock purchase grants, local entitlement multipliers, direct daily rewarded-gem grants, and free recruitment parameters that bypassed a real rewarded placement.
- The ad and billing adapters now fail closed. The Shop shows no placeholder prices and all monetization controls remain unavailable until real providers and server verification are configured.
- Save schema v11 strips prior local No Ads, Double Income, and Master Engineers flags plus their simulated daily claim counters. Current-version JSON imports cannot reintroduce `ownedPerks`.
- Gem-paid recruitment, core factory progression, daily gameplay tasks, and local saves remain independent of ads or purchases.
- Real integrations require `expo-iap`/Google Play Billing, fixed Play Console products, a trusted purchase verification and idempotency backend, Google Mobile Ads with real AdMob IDs and consent, and server-side reward verification.
- Cloud Save remains disabled: the app save schema is now v11, while the cloud API validator remains at its older schema and the Neon tables still lack database-enforced per-guest row isolation.
- Source version is 1.0.9 / Android versionCode 5. Validation, local system regression execution, native build, APK installation, and physical-device QA remain pending. No Actions workflow, deployment, Play Console setup, AdMob setup, or Neon mutation was performed.


## 2026-12-23 — Google Play server verification foundation (not deployed)

- Added a server-side Play Developer API verifier for three fixed non-consumable SKUs. It checks the Android package, accepts only PURCHASED state, persists only a SHA-256 purchase-token hash, rejects token/product conflicts, and acknowledges unacknowledged purchases before returning a server-mapped entitlement.
- Added a review-only `play_purchase_tokens` table/grant migration. It has not been applied to Neon. The route fails closed until the table and server-only Play service-account credentials exist.
- Added fixed product ID mappings in the app catalog; no prices were invented and no live purchase UI was enabled.
- Play Console product setup, Developer API permissions, purchase restoration, refund/voided-purchase and RTDN reconciliation, native `expo-iap` integration, and physical-device QA remain pending.
- No secrets, Play Console products, Neon changes, Vercel deployments, or GitHub Actions workflows were created or changed.


## 2026-12-23 — Android Play Billing client and ProductPurchaseV2 alignment

- Added the native `expo-iap` client flow: connect to Google Play, fetch fixed one-time products, show live localized `displayPrice`, listen for purchase callbacks, verify each token with the backend, persist the verified entitlement, then acknowledge through `finishTransaction`.
- Explicitly set `autoFinishTransactions: false` so the SDK cannot acknowledge an unverified purchase automatically.
- Added startup restoration and a manual Restore Google Play Purchases action. A temporary store/backend error does not clear prior verified ownership.
- Updated the backend to Google Play ProductPurchaseV2, plus a status endpoint that checks server OAuth access and the purchase-token table.
- Requires Play Console SKUs, service-account access, review-only SQL application, backend deployment, and a fresh Android build. Refund/voided-purchase/RTDN reconciliation remains incomplete.
- No build, GitHub Actions workflow, Neon change, Vercel deployment, Play Console setup, or paid service was triggered.

## 2026-12-23 — Asset manifest integrity and APK version alignment

- Added `npm run check:assets`, a Node-built-in-only preflight that checks all PNG imports in `src/assets/artwork.ts`, PNG signatures/IHDR dimensions, imported-symbol usage, and exact engineer/equipment/sector/role map coverage against the current catalogs.
- Added the artwork check to the manual Android validation workflow. Updated that workflow's package check and artifact naming to app version 1.0.9 / Android versionCode 5, matching `app.json` and `package.json`; the tester guide now points to the matching artifact name.
- Clarified that the 16 replacement engineer crops described in the art backlog were staged in an earlier working session but are not committed; existing portrait assets remain active until replacements are integrated and visually reviewed.
- This is source and documentation work only. No new art, asset path, game balance, purchase product, ad provider, database grant, or cloud-save activation was added. The asset check, TypeScript, Expo Doctor, and systems suite have not been run in this environment.
- No GitHub Actions workflow was dispatched or rerun. No EAS build/update/submit, Android build, deployment, Neon mutation, Play Console setup, purchase, paid service, PR merge, or store submission was performed.


## 2026-12-23 — Verified entitlement persistence and billing budget hardening

- Normal local save loads now preserve previously server-verified paid perks. User JSON files and remote cloud-save payloads use a separate external-import sanitizer that strips purchase flags; app then restores them from Google Play when ready.
- Purchase restoration now persists the full verified entitlement set before acknowledging any pending non-consumable transactions.
- Billing readiness checks server OAuth plus explicit operator gates and does not query Neon when the Shop opens. Actual token verification is the only billing path that accesses the purchase ledger.
- Both billing operator flags default to false; no production secret or database change was made.
- Corrected the future-save regression to use schema v12 (current app schema v11), and added local-load versus external-import ownership scenarios. Regression suite remains unexecuted.


## 2026-12-23 — Monetization catalog and regression alignment

- Removed placeholder price fields from the Shop catalog. The only displayed price is the localized `displayPrice` returned by Google Play.
- Updated regression checks to recognize a No Ads entitlement only after it is present in a trusted local save; external user/cloud imports strip all purchase flags before Play restore.
- Cleaned stale backend security/release documentation so it states that the Android app acknowledges a non-consumable only after persisting the server-verified entitlement.
- The systems regression harness currently contains 51 authored scenarios after the gameplay-reset entitlement regression was added; the suite remains unexecuted.


## 2026-12-23 — Preserve verified lifetime ownership through gameplay reset

- Fixed a purchase-ownership regression: **Reset Progress** previously created a completely fresh save and discarded previously verified lifetime Google Play perks.
- The reset now preserves only the three explicitly recognized server-verified non-consumable entitlements (`no-forced-ads`, `double-income`, and `master-engineers`) while resetting gameplay progress and all other state.
- Reused the same entitlement allow-list when applying backend-verified ownership, deduplicating entries and rejecting unknown entitlement names.
- Added a deterministic regression scenario for all supported entitlements, duplicate entries, and unknown entitlement values. The local systems suite gains one additional scenario; it has not been run.
- No purchase, Play Console configuration, backend deployment, Neon change, GitHub Actions workflow, Android build, EAS operation, merge, or paid service was initiated.


## 2026-12-23 — Recover Google Play connection without restarting the app

- Added a user-triggered **Retry Google Play Connection** action to the Shop for the case where the initial native billing connection fails because Play Store is unavailable or not ready at startup.
- The button calls the OpenIAP `useIAP` hook's documented `reconnect()` method. Once the native hook reports connected, the existing effect refreshes Play product metadata and the server readiness gate.
- Reconnect is user-initiated only: no polling, retry timer, workflow, network purchase, Neon query, or automatic checkout was added. The action disables itself while a reconnect attempt is in progress; purchases remain gated until the existing server verification readiness check succeeds.
- Added physical-device acceptance checks for initial disconnect, manual recovery, repeated taps, and fail-closed purchase controls. These checks have not been run.
- No GitHub Actions workflow, Android build, EAS operation, deployment, Play Console setup, Neon mutation, merge, or paid service was initiated.


## 2026-12-23 — Complete the No Ads daily instant-claim benefit

- Restored five daily shared ad-free reward claims only for the persisted, Google Play-verified No Ads lifetime entitlement.
- Implemented the six eligible uses: 2-minute income boost, 2-minute speed boost, +5 Gems, standard engineer hire, standard equipment crate, and doubled offline Credits.
- Duplicate engineers convert into a Wildcard Shard; duplicate equipment returns one Gem. All claim types consume the same daily counter.
- Free players still cannot claim instant rewards while the rewarded-ad provider is unavailable. No ad video, forced placement, or network ad request was added.
- The current daily counter uses the device's local calendar day; trusted server-ledger enforcement and refund/revocation synchronization remain production blockers.
- Tests/build/device QA remain pending.


## 2026-12-23 — No Ads shared daily instant reward benefit

- Implemented the planned five-claim No Ads lifetime benefit for the persisted Google Play-verified `no-forced-ads` entitlement.
- The shared claim pool covers the two-minute income boost, two-minute speed boost, +5 Gems, standard engineer hire, standard equipment crate, and doubled offline Credits. All categories spend from the same daily counter.
- Duplicate engineers beyond max stars produce one Wildcard Shard; duplicate equipment produces one Gem. Premium gem-funded hires/crates remain separate.
- No real ad SDK or network ad request is made. Players without verified No Ads ownership cannot use instant claims while the rewarded-ad provider remains disabled.
- Daily claim reset currently uses the device's local calendar and is not tamper-proof; a server-side claim ledger and refund/revocation synchronization are required before public release.
- Added a No Ads product regression assertion and tester acceptance checklist. The 52-scenario harness has not been executed; build and physical-device QA remain pending.


## 2026-12-23 — Preserve No Ads usage through external save restore

- Extended external-save sanitization to strip paid perks, No Ads daily claims, rewarded-ad impression counters, and imported cooldown timestamps.
- Added a deterministic merge helper that preserves only this device's previously verified Google Play entitlements and current-day monetization usage. A fresh local day resets usage counters while retaining the last shown ad timestamp across midnight.
- Wired both JSON import and remote cloud restore to this merge helper. An external file can no longer reset the five-claim No Ads allowance or the rewarded-ad cap.
- Added regression coverage for same-day preservation, new-day reset, and cooldown persistence. Suite remains unexecuted.


## 2026-12-23 — Monetization state protected across JSON/cloud imports

- External-save migration now clears imported paid perks, No Ads claim count, rewarded-ad impression count, last-impression timestamp, and imported daily-reset date.
- A shared merge helper restores only this device's previous verified Google Play entitlements and same-day local monetization usage. The last rewarded impression timestamp remains across midnight.
- Wired JSON and cloud restore to the merge helper, so restoring gameplay data cannot reset the five-claim No Ads allowance or the rewarded-ad cap.
- Added a deterministic test for same-day retention and next-day reset. The full 52-scenario suite remains unexecuted.


## 2026-12-23 — Add first-run ECE Tycoon quick start

- Added a five-step in-game guide covering the Philippines-first campaign, automatic Floor production and station actions, facility/sector expansion, engineer roles and equipment, R&D, Tape-Out, daily rewards, and local-save backup.
- Fresh installs are offered the guide after What's New. Players can move backward/forward, skip, finish, and reopen it at any time from Settings → How to Play.
- Added save schema v12 with a persisted tutorial-completion flag. Existing schema-v11 and legacy non-empty saves migrate as tutorial-complete so an update does not force onboarding; a genuinely fresh save starts tutorial-available. Reset Progress starts a fresh guided game.
- Added four dependency-free regression scenarios for fresh-save availability, v11 migration, completion persistence, and legacy-save handling. The systems harness now contains 56 authored scenarios; it has not been executed.
- No artwork or gameplay balance was changed. No package dependency, GitHub Actions run, Android build, EAS operation, deployment, Neon mutation, paid service, PR merge, purchase, or store submission was performed.


## 2026-12-25 — Correct systems compiler invocation and prepare signed Google Play AAB

- Fixed the systems regression harness after TypeScript 6 rejected the explicit-file compiler invocation because a repository `tsconfig.json` was present. The isolated harness now passes `--ignoreConfig`, keeping its explicitly selected source list and compiler options intact.
- Replaced the APK-only tester workflow with a manual-only Google Play Android App Bundle workflow on both `main` and `cloud-save-foundation`. It still checks out the Philippines-first game branch, runs artwork validation, full app typecheck, all 57 gameplay/save scenarios, Expo Doctor, and Android prebuild before Gradle `bundleRelease`.
- Added a local Expo config plugin that binds only the Gradle release build type to an environment-backed Play upload signing config. The debug signing setup is preserved. The workflow requires the existing Play Console upload keystore and alias/passwords as four GitHub Actions repository secrets; it fails closed rather than emitting a debug-signed or unsigned AAB.
- The workflow verifies application ID, version name/code, embedded React Native bundle, AAB signature, and equality between the AAB signer fingerprint and configured upload-key certificate. It uploads the AAB, source revision, metadata, certificate, signature log, and SHA-256 checksum as a three-day Actions artifact.
- This workflow does not upload to Play Console, create a release, invite testers, or publish a track. Those remain manual. The artifact is a signed AAB for subsequent manual upload to the Internal testing track, not a directly installable APK.
- Validation of the new full workflow, the current app TypeScript check, the systems suite, Expo Doctor, Gradle AAB build, and certificate verification remains pending. No workflow dispatch, EAS action, Play Console upload, deployment, paid runner/service, merge, or store publication was initiated.


- Follow-up workflow audit confirmed the generated keystore path is exported to later steps through `GITHUB_ENV`, and the three Gradle-consumed signing values are explicitly injected into the bundle step (the base64 keystore itself is not forwarded after materialization). The AAB signer fingerprint is compared with the selected keystore certificate before artifact upload. Main and development workflow copies are byte-identical and remain manual-only.


## 2026-12-25 — Prioritize direct-install APK smoke testing before Google Play AAB

- Added a separate manual-only `.github/workflows/test-apk.yml` workflow on both `main` and `cloud-save-foundation`. It always checks out `cloud-save-foundation`, requires the default-false `confirm_apk_smoke_test` checkbox, and has no push/PR/schedule/release triggers.
- The APK workflow runs artwork validation, the full app TypeScript check, the 57-scenario gameplay/save harness, Expo Doctor, Android prebuild, Gradle `:app:assembleRelease`, package/version/embedded-bundle checks, `apksigner verify`, and uploads a three-day `bench-to-fab-v1.0.9-test-apk` artifact. It uses a standard GitHub-hosted `ubuntu-24.04` runner, no EAS, no paid runner, no Play secrets, and no Play Console publish/upload action.
- Hardened `withPlayUploadSigning`: without a materialized Play upload-key path it explicitly keeps the release APK variant on `signingConfigs.debug`; with the path present it configures the release AAB variant to use `signingConfigs.release`. The AAB workflow now materializes the registered upload keystore before Expo prebuild so the config plugin can correctly select the Play key. Debug build signing is preserved in both branches.
- Exercised the config plugin against a Gradle fixture for both modes: APK mode produced one debug signing assignment, no Play keystore reference, and balanced Gradle braces; AAB mode injected the upload keystore and selected release signing while leaving the debug variant on its debug key.
- Added `npm run build:apk` alongside the later `build:aab` script. Updated TESTING.md and DEVELOPMENT_TIMELINE.md so direct APK installation/device QA is the next gate and Play AAB upload is deferred until APK acceptance.
- The previous Actions run passed artwork validation and app `tsc --noEmit`, then failed in the systems harness with TS5112. The harness fix (`--ignoreConfig`) is committed, but the full systems suite and this APK workflow have not yet been executed against the current commit. No APK/AAB artifact exists. No workflow dispatch/rerun, EAS command, Android build, Play Console operation, deployment, merge of PR #1, or paid resource use was performed.


## 2026-12-25 — Fix five failures exposed by first complete systems-suite execution

- Corrected the schema-v6 migration regression fixture: its prior `batchProgress: 33` exceeded the current 24-slot dispatch capacity and was invalid under the strengthened save invariant. The fixture now uses valid in-flight progress `13` and explicitly asserts that migration preserves it.
- Replaced exact floating-point assertions for equipment and Patent Credit income multipliers with a tight `1e-9` tolerance. The engine's results (for example, 12.600000000000001 for 12.6) are normal IEEE-754 floating-point representation, not gameplay defects.
- Corrected the expired-boost offline-earnings expectation. A two-hour absence at 12 Credits per minute earns 1,440 base Credits, not 24; the test now checks `12 * 120` and documents the elapsed-minute basis.
- Clarified the No Ads shop description so it explicitly states that Google Play ownership requires server-side purchase verification, matching the actual fail-closed entitlement flow.
- These changes address the five failures from the 52/57 run. The corrected suite has **not yet been rerun** in GitHub Actions; a local clone attempt was blocked because the execution environment could not resolve github.com. Do not dispatch another workflow until the owner manually starts one controlled run. APK build remains blocked pending a clean 57/57 result.


## 2026-12-25 — APK validation #51732900421: systems suite passes; Expo config gate fixed

- Run [51732900421](https://github.com/engrken/ECE-Tycoon/actions/runs/51732900421), source commit `77bc47d5b6c0009624647c1289e96aa58a667d83`: dependency installation, artwork manifest validation, app TypeScript typecheck, and all **57/57 deterministic systems tests passed**.
- Expo Doctor then failed its Expo app-config schema check because `app.json` still contained the deprecated top-level `expo.splash` field (`Additional property "splash" is not allowed`). Android prebuild and APK compilation were correctly skipped; this run produced no artifact.
- Fixed the configuration in commit `d161b9a6f08cfcf0ff6e90e86e191661827dbf25`: removed only the legacy top-level `splash` object and moved `resizeMode: "contain"` into the existing `expo-splash-screen` config plugin options. Kept the same splash image path, `imageWidth: 260`, and background color `#EEF4FA`.
- Verified that `app.json` parses, no top-level `expo.splash` remains, the plugin retains all intended visual options, and `assets/backgrounds/splash_1080x1920.png` exists in the branch.
- The config fix is source-reviewed against the Expo SDK 58 splash-screen documentation, which recommends the config plugin and documents `resizeMode` as a plugin option. It has **not yet been run through Expo Doctor or Android prebuild**. The next validation must confirm Expo Doctor passes before continuing to prebuild/Gradle. No further Actions run was triggered as part of this fix.


- One-shot reproducibility hardening after run #51732900421: pinned the Expo Doctor invocation to the exact `1.21.9` version observed in that run (`npx --yes expo-doctor@1.21.9`) rather than allowing `npx` to resolve an unpinned latest release. The next manual workflow run will therefore use the same Doctor version when checking the corrected Expo config.

## 2026-12-25 — Fix Android startup crash from Expo Audio playback-rate assignment

- Investigated the Pixel 8 emulator Logcat from the v1.0.9 test APK. The confirmed fatal exception was `TypeError: Cannot assign to property 'playbackRate' which has only a getter`, raised from `GameApp` during passive-effect mounting and followed by Android force-finishing `MainActivity`.
- Traced the offending statement to `GameAudioAdapter.play()` in `src/lib/adapters/audio.ts`. The adapter assigned directly to `player.playbackRate`; the SDK 58 Expo Audio API documents `setPlaybackRate(rate, pitchCorrectionQuality?)` as the supported setter.
- Replaced the direct assignment with `player.setPlaybackRate(...)`. This preserves the existing normal playback rate for other effects and the randomized 0.95–1.05 rate for `coin_pop`, while avoiding assignment to the getter-only property in the shipped native runtime.
- The same Logcat also records an Expo-IAP `billing-unavailable` / unsupported Billing API initialization error on the emulator, but it is separate from the fatal JavaScript exception and is not changed in this crash-only fix.
- Source inspection confirms the adapter no longer writes to `playbackRate` and invokes the SDK 58 documented setter. Full TypeScript, systems-suite, Expo Doctor, Android build, and on-device verification remain pending; they have not been run as part of this source change.
- No GitHub Actions workflow was dispatched or rerun, no APK/AAB was built, no EAS operation or deployment occurred, no paid resource was used, and no branch was merged.

## 2026-12-25 — Add animated, sector-aware production-floor activity

- Added `src/components/ProductionFloorScene.tsx` and integrated it into the existing Floor tab without changing the store, idle-income formula, batch dispatch, engineer boosts, station progress, or cooldown logic.
- The scene uses the appropriate sector illustration and a sector-specific color treatment, and displays existing bundled equipment artwork for the four process stations in each industrial sector.
- Added four looping floor-worker roles (Lead, Diagnostics, Supply, QA). Each role shows a generic floor technician until an owned engineer is assigned to that role; then the assigned engineer portrait is shown. Subtle body bobbing and rotating tool cues provide visible work activity.
- Added three moving PCB panels along the conveyor when Settings → Unit Paths is enabled, animated machine/status indicators, and a manufacturing-stage indicator derived from the existing batch progress.
- Updated README, the art backlog, and TESTING.md with pending acceptance checks. The original app startup crash has already been fixed in PR #5 and the corrected APK launches on the Pixel 8 emulator.
- Static review confirms all 15 facility production configurations have four stations; all five sector mappings use equipment IDs present in both the equipment catalog and artwork manifest; all five sector artwork references exist.
- Worker, conveyor, and workstation animation loops include cleanup handlers. The Floor scene is conditionally rendered, so switching tabs unmounts it and stops its animations.
- Full app TypeScript, the 57-scenario systems suite, Expo Doctor, Android prebuild/APK build, and feature-specific visual/performance checks remain pending. These must pass before treating the feature as accepted.
- No GitHub Actions workflow was dispatched or rerun, no APK/AAB was built, no EAS operation or deployment occurred, no paid resource was used, and no merge was performed as part of this implementation commit.

## 2026-12-25 — Merge animated production-floor phase 1 into development source

- Merged [PR #6](https://github.com/engrken/ECE-Tycoon/pull/6) into `cloud-save-foundation` at `b5351708eb22adbc4395782bcaae0b3db7fd0d82`. It adds the animated worker roles, role-based engineer portraits, sector-specific workstation equipment, machine/status effects, and optional moving PCB panels.
- The merge includes the prior PR #5 Expo Audio `setPlaybackRate()` startup-crash repair; the old conflicting PR #4 was closed as superseded by the clean PR #6 branch based directly on the crash-fixed source.
- Static repository-side checks passed 10/10 for equipment artwork/catalog coverage, four stations across all 15 facilities, sector mapping coverage, animation cleanup handlers, tab-unmount behavior, preservation of the startup fix, and documentation status.
- The tester reported that the corrected APK launches on the Pixel 8 emulator after PR #5. The existing v1.0.9 APK artifact predates PRs #5 and #6 and does not contain the merged animated-floor feature.
- Current merged source still needs app TypeScript, all 57 systems tests, Expo Doctor, Android prebuild, a new manual APK build, and emulator/physical-device acceptance. No new workflow or build was triggered as part of this merge.
- No EAS operation, deployment, paid service, AAB build, Play Console upload, or merge into `main` was performed.



## 2026-12-25 — Allow manual APK validation of reviewed feature branches

- Updated the manual-only tester APK workflow with a required source-branch choice. The allow-list is limited to `cloud-save-foundation`, `feat/circular-serpentine-workcell`, and `feat/asset-pack-p6-campaign`; the build job still only starts when the workflow itself is dispatched from `main` or `cloud-save-foundation` and the existing default-false confirmation checkbox is enabled.
- The selected source ref and exact checked-out commit are recorded in the artifact metadata. This enables one combined workcell-plus-P1–P6 acceptance build without accidentally packaging the older development branch.
- Updated TESTING.md with the manual selection steps. The repository currently has no npm lockfile, so the workflow correctly uses `npm install --no-audit --no-fund`; `npm ci` is not applicable.
- This change only prepares a manually initiated workflow. No Actions run, APK/AAB build, EAS operation, deployment, paid service, or merge was triggered.

## 2026-12-25 — Circular serpentine workcell and dynamic dispatch tray

- Replaced the earlier four rectangular station panels inside `ProductionFloorScene` with a 2×2 serpentine pipeline: Diagnostics → Rework → Calibration → Final QA. The surrounding Floor HUD, boost controls, upgrade content, career bar, and bottom navigation are unchanged.
- Added reusable circular worker nodes with a 40-segment radial progress ring, assigned team-engineer portrait, role fallback icon, status badge, active/complete/waiting states, press bounce, and ripple. Role mapping follows the game roster: Diagnostics, Supply, Lead, QA.
- Each ring projects one quarter of the existing global batch progress. The app still has one authoritative `batchProgress` field; no independent worker/station queues, persistent state, or new economy were added.
- Added incoming queue dots, three moving PCB tokens, dashed/chevron S-curve guides, and a dispatch tray. Unit Paths controls only guide visibility; PCB token movement continues when the setting is off. Token speed reflects current production upgrades and Speed ×2 state.
- The dispatch tray uses the actual dynamic `boardsPerBatch()` value (12 at the starting Garage Bench, adjusted by the existing capacity and Auto-Testing Jigs progression), fills from global batch progress, and celebrates real `totalDispatches` changes with the existing batch payout and +18 XP label.
- Node taps call the existing `processStation()` action and preserve the current 5% base / up to 10% Rush Diagnostics progress and global 4-second cooldown. The proposed +18% tap amount was not added because that would change the established balance.
- Used React Native's existing `Animated` implementation and Expo Haptics already installed in the app. No `react-native-svg`, Reanimated, or other dependency was added. No `setState` call runs on animation frames; state updates are limited to layout, reduced-motion preference, and dispatch events. Continuous loops are stopped on backgrounding, reduced-motion, or component unmount.
- Full local TypeScript check and device visual/performance testing remain pending. The repository has no lint script or ESLint dependency, so no lint command was available without introducing a new dependency. No Actions workflow, APK/AAB build, EAS operation, deployment, paid service, or Play submission was triggered.

## 2026-12-25 — Production art pack (P1–P6)

- P1: 16 engineer portraits replaced. P2: 24 equipment illustrations replaced. P3: 15 facility illustrations added to Facilities nodes and detail panel.
- P4/P5: five sector environment bands added above the workcell, including a fab cleanroom; sector-five badge replaced. P6: Philippines campaign banner added. South Korea and Taiwan art deferred.
- Art is drawn by the `scripts/generate_*.py` scripts (needs `rsvg-convert`) and bundled as local PNGs. No new npm dependency; no economy, save or progression change.
- `npm run check:assets` now also covers facility, floor and playable-campaign mappings.
- Typecheck, Expo Doctor, APK build and Pixel 8 visual/performance review remain pending. No Actions workflow or build was triggered.

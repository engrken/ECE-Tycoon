# Bench to Fab: ECE Tycoon — Project Timeline

**Baseline:** 23 December 2026  
**Current source line:** 1.0.9 · **Android versionCode:** 5  
**Development branch:** `cloud-save-foundation` · **Draft PR:** [#1](https://github.com/engrken/ECE-Tycoon/pull/1)

This document distinguishes completed repository work from the proposed remaining schedule. All historical timestamps below are UTC and are taken from the Git commit history and `DEV_LOG.md`.

## Completed milestones

| Date / time (UTC) | Milestone | Outcome |
|---|---|---|
| 23 Dec · 01:15–01:22 | Project bootstrap and playable foundation | Standalone Expo Android app, five-tab shell, production loop, local save adapter, migration and import-validation foundations. |
| 23 Dec · 01:22–01:36 | Save reliability and daily progression | Periodic checkpoints, last-known-good recovery, sequential migrations, daily rewards and atomic task claims. |
| 23 Dec · 01:36–02:13 | ECE gameplay systems | Campus facility map, weighted engineer/equipment gacha, sector gates, engineer mastery, facility-specific production, Patent Tree effects, offline rewards, shop balancing and progression polish. |
| 23 Dec · 01:50–02:10 | Audio and interaction polish | Offline-generated game audio, haptics, reward indicators, task UI, boost timers, roster/equipment detail views. |
| 23 Dec · 02:45–02:59 | Visual asset integration · v1.0.6 | Manifest-backed local artwork, app icon, adaptive icon and splash assets; 16 engineers, equipment, sectors, UI and shop art. |
| 23 Dec · 03:48–04:10 | Optional cloud-save foundation · v1.0.7 | Vercel Node API, anonymous device-bound guest sessions, Neon persistence, token hashing, request limits, save validation, revision checks and deletion/retention controls. |
| 23 Dec · 04:29–05:50 | Cloud/local save hardening | SecureStore hydration guard, serialized AsyncStorage writes, reset/restore race protection, and mutually exclusive import/cloud operations. |
| 23 Dec · 06:18 onward | CI and source-validation preparation | Resolved app TypeScript and Expo Doctor findings; prepared manual-only GitHub Actions workflows for a direct-install Android APK smoke test and a separately signed Google Play Android App Bundle. |
| 23 Dec · 08:20 onward | Offline tester release preparation · v1.0.8 | Guest Cloud Save hidden/disabled pending database hardening; TEST release label, local-only save disclosures, tester feedback issue form, manual QA checklist, and Android versionCode 4. Google Play AAB generation and physical-device verification remain pending. |
| 23 Dec · 09:20 onward | Philippines-first country campaigns | Philippines is the only active market; South Korea and Taiwan are planned. Save schema v6 stores separate per-country factory progress, resumes saved national campaigns, and starts newly activated countries from a fresh 420-Credit Garage Bench baseline while retaining player-wide career and collections. |
| 23 Dec · 15:10–15:46 | Purchase-state hardening and first-run onboarding · v1.0.9 | Preserved verified Play entitlements across reset/import, protected local No Ads usage counters from external saves, added manual Play reconnection, finalized the shared No Ads claim pool, and added the persistent five-step How to Play guide with save schema v12. The 57-scenario systems suite remains authored but unexecuted. |
| 25 Dec · 07:25 onward | Startup crash diagnosis and recovery | Pixel 8 emulator Logcat identified a getter-only Expo Audio `playbackRate` assignment. PR #5 replaced it with `setPlaybackRate()`; the corrected APK was confirmed to launch by the tester. |
| 25 Dec · 08:41 onward | Animated, sector-aware production-floor phase 1 | PR #6 merged four technician roles, engineer portraits, sector-specific workstation illustrations, active-stage cues, and optional moving PCB panels into `cloud-save-foundation`. Static source consistency and animation cleanup checks passed; full CI/build/device acceptance remains pending. |

## Current project status

- The current application source is on `cloud-save-foundation` at merge commit `b5351708eb22adbc4395782bcaae0b3db7fd0d82`. Guest Cloud Save remains disabled until database privileges, API/mobile schema reconciliation, and database-enforced per-guest isolation are hardened.
- Draft PR #1 is open against `main`; it is not merged.
- The Philippines is the only active national campaign in this source line. South Korea and Taiwan are planned expansions; country-specific factory progress is saved separately.
- The cloud API has not been deployed from this branch. No EAS build, production deployment, or store submission has been performed.
- The app now contains the native `expo-iap` client and server-side ProductPurchaseV2 verification source. This native dependency requires a fresh Android custom build; no build has been triggered. Purchases remain unavailable until Play Console products, server credentials, the review-only database migration, backend deployment, restoration, and refund/revocation handling are complete.
- Mock ad and purchase grants have been removed. Monetization fails closed until real providers and server verification are ready; no simulated video, fake receipt, placeholder purchase price, or local mock entitlement is accepted.
- The initial v1.0.9 APK startup crash was diagnosed from Pixel 8 emulator Logcat: Expo Audio attempted to assign to a getter-only `playbackRate` property. PR #5 replaced that assignment with `player.setPlaybackRate(...)` and merged it into `cloud-save-foundation`. The tester confirmed the corrected APK opens on the Pixel 8 emulator. This confirms startup only; complete gameplay/save QA and physical-handset QA are still outstanding.
- PR #3's workflow work remains merged on `main`. A manual-only APK workflow (`.github/workflows/test-apk.yml`) and a separate manual-only Play AAB workflow (`.github/workflows/validate.yml`) are both present on `main` and `cloud-save-foundation`. Both accept dispatch from either branch, explicitly check out `cloud-save-foundation` as the app source, and record that source revision. Neither has push, pull-request, schedule, or release triggers. The APK workflow uses an explicit Expo debug/test signing config and requires no Play secrets; it runs artwork validation, full app typecheck, all 57 systems scenarios, Expo Doctor, prebuild, Gradle `assembleRelease`, package/version/bundle/signature verification, and uploads a three-day artifact. The separate AAB workflow requires four registered Play upload signing secrets, materializes the key before prebuild, runs the same gates, builds `bundleRelease`, and verifies the signing certificate. It does not upload to Play Console or publish. These workflows do **not** run backend TypeScript checks. No new APK/AAB or successful device test exists yet.
- PR #6 merged phase-one animated production-floor visuals into `cloud-save-foundation`: four technician roles, assigned engineer portraits, sector-matched station equipment art, machine/status effects, and optional moving PCB panels. All 15 facility production configs and five sector equipment/art maps passed source-level consistency checks; animation cleanup on tab unmount was also verified. The existing v1.0.9 artifact predates PRs #5 and #6 and does not contain these changes.

## Proposed remaining timeline

| Cycle | Work and exit criteria |
|---|---|
| 1. Consolidated APK validation · next | Run the manual-only `.github/workflows/test-apk.yml` once from `cloud-save-foundation` with `confirm_apk_smoke_test` checked. This must validate the source after PRs #5 and #6, then build and verify a debug/test-signed direct-install APK. The earlier v1.0.9 artifact is not a substitute because it predates both fixes. |
| 2. Animated-floor and gameplay QA · pending | Install the new APK on the Pixel 8 emulator and, separately, a physical Android handset when available. Verify worker role/portrait changes, sector-specific equipment, stage cues, Unit Paths conveyor, animation stop/unmount, station boosts/cooldown, performance, and no change to economy, rewards, campaign isolation, or save persistence. |
| 3. Core APK acceptance · pending | Complete portrait layout, offline play, progression, local save/restart, JSON import/export/recovery, audio/haptics, and feedback-link checks. Export JSON before any uninstall/reset. Record and fix blockers in a focused source change, then use one controlled retest. |
| 4. Google Play AAB preparation · deferred | After APK source validation and device acceptance, check versionCode uniqueness, confirm the registered Play upload key/secrets, and manually build/verify the signed AAB. No Play Console upload is automated. |
| 5. Google Play Internal testing · deferred | Manually upload the AAB to Play Console, configure tester access, roll out the internal track, and install through the opt-in link. Public/production release remains separate. |
| 6. Follow-on cloud-save milestone · deferred | Reconcile mobile/API save schemas, review the un-applied SQL functions, and implement database-enforced per-guest isolation before re-enabling cloud saves or deploying the API. |

This is a release sequence, not a promise of delivery dates. The next gate is one consolidated APK validation from the current merged source. The user's successful Pixel 8 emulator launch confirms the PR #5 startup repair, but does not validate the PR #6 animated floor or the rest of the acceptance checklist. Play AAB and Play Internal testing remain deferred until the new APK passes source checks and device QA.

## Standard development cycle

1. **Plan:** agree on one cohesive milestone, acceptance criteria, data/security impact, and rollback implications.
2. **Implement:** work on an isolated feature branch; batch related source and documentation changes; record decisions in `DEV_LOG.md`.
3. **Preflight:** inspect the complete diff, run all available static checks and focused tests, verify asset references and configuration, and review resource impact.
4. **Validate once:** use one consolidated manual GitHub Actions workflow run against the development branch when a build is needed; do not trigger automatic or repeated runs for intermediate commits.
5. **Accept:** perform API and device QA appropriate to the milestone; retain local/offline behavior and save recovery as release gates.
6. **Release:** prepare a concise go/no-go report. Both APK and Play AAB builds are manual-only. Play Console upload/track rollout, Vercel deployments, merges, and production releases remain separate manual actions requiring explicit approval.

## Resource and release constraints

- Preserve the $0.00 operating target. Do not upgrade plans, purchase credits, use paid runners, or introduce paid services.
- Do not run EAS build/update/submit/deploy commands or automatically dispatch GitHub Actions. The APK smoke-test workflow is manual-only (`workflow_dispatch`), requires `confirm_apk_smoke_test`, and uses Expo debug/test signing without Play secrets. The later AAB workflow requires `confirm_play_aab_build` plus the registered upload-key secrets. Both accept dispatches from `main` or `cloud-save-foundation`, check out `cloud-save-foundation` as their app source, and have no automatic push or pull-request trigger.
- Avoid preview deployments and unnecessary Vercel builds. Use one consolidated manual GitHub Actions APK build from the current merged source on the standard hosted Ubuntu runner; no EAS, paid runner, or repeated intermediate runs. Keep the separate signed AAB workflow for the later Play milestone; artifacts are retained for 3 days only.
- Do not merge PR #1 or deploy the cloud API as part of CI.
- Keep local AsyncStorage authoritative; cloud upload/restore remains manual and user-confirmed.

## Idle-flow rebuild (26 December 2026)

Branch `feat/idle-flow-tycoon`: source and engine tests written; details in `README.md`.

**Done:** app typecheck, web packages, an Expo Web browser click-through, an Android JavaScript bundle export and Android prebuild.

**Release blockers:** a full Expo Doctor pass; build and device-test Android. This branch is in the APK workflow's `source_ref` choices here, but the workflow only runs from `main` or `cloud-save-foundation`, so that change must reach one of them first.

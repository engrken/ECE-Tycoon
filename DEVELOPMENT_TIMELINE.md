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
| 23 Dec · 06:18 onward | CI and source-validation preparation | Resolved app TypeScript and Expo Doctor findings; prepared a manual-only GitHub Actions workflow on a standard public runner to validate and compile a signed Google Play Android App Bundle. |
| 23 Dec · 08:20 onward | Offline tester release preparation · v1.0.8 | Guest Cloud Save hidden/disabled pending database hardening; TEST release label, local-only save disclosures, tester feedback issue form, manual QA checklist, and Android versionCode 4. Google Play AAB generation and physical-device verification remain pending. |
| 23 Dec · 09:20 onward | Philippines-first country campaigns | Philippines is the only active market; South Korea and Taiwan are planned. Save schema v6 stores separate per-country factory progress, resumes saved national campaigns, and starts newly activated countries from a fresh 420-Credit Garage Bench baseline while retaining player-wide career and collections. |
| 23 Dec · 15:10–15:46 | Purchase-state hardening and first-run onboarding · v1.0.9 | Preserved verified Play entitlements across reset/import, protected local No Ads usage counters from external saves, added manual Play reconnection, finalized the shared No Ads claim pool, and added the persistent five-step How to Play guide with save schema v12. The 57-scenario systems suite remains authored but unexecuted. |

## Current project status

- The playable offline game and optional cloud-save source are on the development branch. Cloud Save remains disabled in the v1.0.9 source build until database privileges and per-guest isolation are hardened.
- Draft PR #1 is open against `main`; it is not merged.
- The Philippines is the only active national campaign in this source line. South Korea and Taiwan are planned expansions; country-specific factory progress is saved separately.
- The cloud API has not been deployed from this branch. No EAS build, production deployment, or store submission has been performed.
- The app now contains the native `expo-iap` client and server-side ProductPurchaseV2 verification source. This native dependency requires a fresh Android custom build; no build has been triggered. Purchases remain unavailable until Play Console products, server credentials, the review-only database migration, backend deployment, restoration, and refund/revocation handling are complete.
- Mock ad and purchase grants have been removed. Monetization fails closed until real providers and server verification are ready; no simulated video, fake receipt, placeholder purchase price, or local mock entitlement is accepted.
- The Android package is `com.benchtofab.ecetycoon`; current source version is `1.0.9`, Android `versionCode` is `5`, and the save schema is v12. The manual-only Android App Bundle workflow uses a standard `ubuntu-24.04` runner, builds with Gradle (not EAS), verifies the package/version/embedded bundle/signature, and uploads a three-day artifact that is readable by repository readers.
- PR #3 merged the manual-only `.github/workflows/validate.yml` workflow onto `main`, and the Google Play AAB workflow is present on both `main` and `cloud-save-foundation`. Both variants require the default-false `confirm_play_aab_build` input, accept dispatches only from `main` or `cloud-save-foundation`, and explicitly check out `cloud-save-foundation` as the game source while recording its exact commit in artifact metadata. Neither workflow has a push, pull-request, schedule, or release trigger. Checks are `npm run check:assets`, the app `npm run typecheck`, all 57 scenarios in `npm run test:systems`, `npm run doctor`, Android prebuild/Gradle `bundleRelease`, and package/version/bundle/signature/fingerprint verification. The upload-key secrets must be configured before the signing/build step; no Play Console upload or publication is automated. These workflows do **not** run backend TypeScript checks. A failed systems scenario blocks AAB compilation. No AAB or successful device test exists yet.
- The branch contains 57 authored scenarios in `npm run test:systems`. The TS5112 compiler-option issue in the test harness has been corrected with `--ignoreConfig`, but the full suite remains unexecuted. The app typecheck, Expo Doctor, asset check, Play-signed AAB build/signature verification, Play Console internal-track upload, installation, and physical-device QA are all pending.

## Proposed remaining timeline

| Cycle | Work and exit criteria |
|---|---|
| 1. Workflow activation · pending | Review workflow-only PR #3. Merge it only after separate, explicit project-owner authorization; merging does not trigger a build. |
| 2. Google Play Internal testing AAB · pending | Configure the registered upload-key Actions secrets, then manually dispatch once from `main` or `cloud-save-foundation` with `confirm_play_aab_build` checked. It runs the listed source checks, builds a signed release AAB, verifies package/version/bundle/signature/certificate, and uploads a three-day artifact. No automatic Play Console upload or publication. Do not use EAS, paid add-ons, or paid workers. |
| 3. Google Play installation and device QA · pending | Manually upload the AAB to the Play Console Internal testing track, distribute the opt-in link, then install from Google Play on a physical Android device. Check launch, portrait layout, offline production, progression, local save/restart, JSON import/export, audio/haptics, and tester feedback. Fix blocker defects before wider sharing. |
| 4. Internal tester round · pending | Invite selected testers through Play Console and share the Google Play opt-in link. Collect feedback using the in-app form; the public Actions artifact is not invite-only. |
| 5. Follow-on cloud-save milestone · deferred | Test the un-applied SQL functions and design database-enforced per-guest isolation before re-enabling cloud saves or deploying the API. |

This is a release sequence, not a promise of delivery dates. The first Play Internal testing AAB remains an offline-only build until its source, signing, Play-track, and device checks pass.

## Standard development cycle

1. **Plan:** agree on one cohesive milestone, acceptance criteria, data/security impact, and rollback implications.
2. **Implement:** work on an isolated feature branch; batch related source and documentation changes; record decisions in `DEV_LOG.md`.
3. **Preflight:** inspect the complete diff, run all available static checks and focused tests, verify asset references and configuration, and review resource impact.
4. **Validate once:** after explicit approval, manually dispatch the consolidated GitHub Actions workflow against the development branch; do not trigger automatic or repeated runs for intermediate commits.
5. **Accept:** perform API and device QA appropriate to the milestone; retain local/offline behavior and save recovery as release gates.
6. **Release:** prepare a concise go/no-go report. The Android Play AAB build remains manual-only; Play Console upload/track rollout, Vercel deployments, merges, and production releases remain separate manual actions requiring explicit approval.

## Resource and release constraints

- Preserve the $0.00 operating target. Do not upgrade plans, purchase credits, use paid runners, or introduce paid services.
- Do not run EAS build/update/submit/deploy commands or automatically dispatch GitHub Actions. The Android Play AAB workflow is manual-only (`workflow_dispatch`), requires an explicit confirmation checkbox and configured upload-key secrets, accepts dispatches from `main` or `cloud-save-foundation`, and always checks out `cloud-save-foundation` as its app source; it has no automatic push or pull-request trigger.
- Avoid preview deployments and unnecessary Vercel builds. Use one consolidated manual GitHub Actions signed AAB build on a standard hosted Ubuntu runner; no caching, with the AAB artifact retained for 3 days only.
- Do not merge PR #1 or deploy the cloud API as part of CI.
- Keep local AsyncStorage authoritative; cloud upload/restore remains manual and user-confirmed.

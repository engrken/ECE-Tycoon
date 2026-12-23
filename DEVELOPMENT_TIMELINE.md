# Bench to Fab: ECE Tycoon — Project Timeline

**Baseline:** 23 December 2026  
**Current source line:** 1.0.8 · **Android versionCode:** 4  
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
| 23 Dec · 06:18 onward | CI and source-validation preparation | Consolidated app/backend checks, resolved TypeScript and Expo Doctor findings, and migrated validation from blocked CircleCI scheduling to a free standard GitHub Actions workflow configured for manual dispatch. |
| 23 Dec · 08:20 onward | Offline tester release preparation · v1.0.8 | Guest Cloud Save hidden/disabled pending database hardening; TEST release label, local-only save disclosures, tester feedback issue form, manual QA checklist, and Android versionCode 4. APK generation and physical-device verification remain pending. |

## Current project status

- The playable offline game and optional cloud-save source are on the development branch. Cloud Save is disabled in the v1.0.8 tester build until database privileges and per-guest isolation are hardened.
- Draft PR #1 is open against `main`; it is not merged.
- The cloud API has not been deployed from this branch. No EAS build, production deployment, or store submission has been performed.
- The Android package is `com.benchtofab.ecetycoon`; source version is `1.0.8`, Android `versionCode` is `4`. The manual-only GitHub Actions workflow compiles an installable APK directly with Gradle on a standard public Ubuntu runner; no EAS project link is required. The resulting artifact is short-lived and accessible to repository readers.
- The source-validation workflow checks app/backend TypeScript, Expo Doctor, and the Android JavaScript bundle. It is manual-only; GitHub requires the workflow file to exist on the default branch before it can be dispatched from the Actions UI. PR #3 is still open and has not been merged, so the validation workflow is not yet dispatchable from the default branch. No validation run has been performed on the v1.0.8 source.

## Proposed remaining timeline

| Cycle | Work and exit criteria |
|---|---|
| 1. Source validation · pending | Merge workflow-only PR #3 so the manual Android APK workflow becomes available on the default branch, then run it once with the approval checkbox and `cloud-save-foundation` selected. The run validates the app, builds the installable APK, and uploads the 3-day artifact. |
| 2. Expo project linking · pending | No EAS linking is required for the GitHub Actions Gradle build. Preserve the generated test signing certificate for tester updates. |
| 3. Initial Android test APK · pending | Use the manual-only workflow on a standard public Ubuntu runner, compile a release-variant APK with the debug/test key, and download the artifact. Do not use EAS, paid add-ons, paid workers, production AAB, or Play Store submission. Record the exact artifact URL and commit. |
| 4. Physical-device QA · pending | Install the APK on a physical Android device; check launch, portrait layout, offline production, progression, local save/restart, JSON import/export, audio/haptics, and tester feedback. Fix blocker defects before wider sharing. |
| 5. Follow-on cloud-save milestone · deferred | Test the un-applied SQL functions and design database-enforced per-guest isolation before re-enabling cloud saves or deploying the API. |

This is a release sequence, not a promise of delivery dates. The first tester APK remains an offline-only build until its source and device checks pass.

These are planning estimates, not committed delivery dates. The device-acceptance and release cycles depend on access to a permitted Android binary and explicit approval for any build or deployment.

## Standard development cycle

1. **Plan:** agree on one cohesive milestone, acceptance criteria, data/security impact, and rollback implications.
2. **Implement:** work on an isolated feature branch; batch related source and documentation changes; record decisions in `DEV_LOG.md`.
3. **Preflight:** inspect the complete diff, run all available static checks and focused tests, verify asset references and configuration, and review resource impact.
4. **Validate once:** after explicit approval, manually dispatch the consolidated GitHub Actions workflow against the development branch; do not trigger automatic or repeated runs for intermediate commits.
5. **Accept:** perform API and device QA appropriate to the milestone; retain local/offline behavior and save recovery as release gates.
6. **Release:** prepare a concise go/no-go report. CI remains validation-only; EAS builds, Vercel deployments, store submissions, merges, and production releases require separate explicit approval.

## Resource and release constraints

- Preserve the $0.00 operating target. Do not upgrade plans, purchase credits, use paid runners, or introduce paid services.
- Do not autonomously run EAS build/update/submit/deploy commands or manually dispatch GitHub Actions workflows. The GitHub Actions workflow is manual-only (`workflow_dispatch`), requires an explicit confirmation checkbox, and only executes its job for `cloud-save-foundation`; it has no automatic push or pull-request trigger.
- Avoid preview deployments and unnecessary Vercel builds. Use one consolidated GitHub Actions validation pass on a standard hosted Ubuntu runner; do not enable caching or upload artifacts.
- Do not merge PR #1 or deploy the cloud API as part of CI.
- Keep local AsyncStorage authoritative; cloud upload/restore remains manual and user-confirmed.

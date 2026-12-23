# Bench to Fab: ECE Tycoon — Project Timeline

**Baseline:** 23 December 2026  
**Current source line:** 1.0.7 · **Android versionCode:** 3  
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

## Current project status

- The playable offline game and its v1.0.7 optional cloud-save source are implemented on the development branch.
- Draft PR #1 is open against `main`; it is not merged.
- The cloud API has not been deployed from this branch. No EAS build, production deployment, or store submission has been performed.
- The Android package is `com.benchtofab.ecetycoon`. Adding `expo-secure-store` means the cloud-save feature requires a fresh native Android binary before it can be tested on a device.
- The source-validation workflow checks app/backend TypeScript, Expo Doctor, and the Android JavaScript bundle. It is manual-only; GitHub requires the workflow file to exist on the default branch before it can be dispatched from the Actions UI. PR #1 remains a draft, so no new validation run is scheduled from this branch push.

## Proposed remaining timeline

| Cycle | Estimated effort | Work and exit criteria |
|---|---:|---|
| 1. Source and CI stabilization · current | 1 explicitly approved validation run | Resolve source type errors; confirm app/backend typechecks, Expo Doctor, and Android JS bundle export. Once the manual workflow is available from the default branch, dispatch it against `cloud-save-foundation` only after explicit approval. |
| 2. Cloud API verification | 1–2 working days | Exercise health/session/save routes, malformed and oversized payloads, expiry, rate limits, revision conflicts, explicit deletion, and cleanup boundaries. Keep tests mocked or read-only until a deployment is separately approved. |
| 3. Android acceptance | 1–2 working days after a permitted binary is available | Validate first launch, offline play, app restart, save migration/recovery, SecureStore session hydration, upload, restore, conflict messaging, deletion, and reset/import race behavior on a physical device. |
| 4. Game and UX polish | 2–3 working days | Balance progression and reward rates; review smaller screens, accessibility/contrast, onboarding, and error states; reconcile What's New and user-facing privacy wording. |
| 5. Release readiness | 1–2 working days after QA | Review API environment configuration, privacy disclosures, store assets/listing, app identity/signing ownership, and any live monetization requirements. Keep ad and billing adapters mocked until consent, product IDs, and compliance are approved. |
| 6. Release decision | Approval gate | Produce a release-candidate report and deploy/build only after explicit authorization and a verified zero-cost path. |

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

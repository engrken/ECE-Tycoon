# Bench to Fab: ECE Tycoon

A standalone, offline-first Android idle tycoon built with React Native, Expo SDK 58, and TypeScript. The project is configured for the existing Expo account/project `rupert2133s-team/ece-tycoon` and Android package `com.benchtofab.ecetycoon`.

See [DEVELOPMENT_TIMELINE.md](./DEVELOPMENT_TIMELINE.md) for the completed milestones, current validation stage, and proposed development cycle.

## Included in this source build

- Five-tab game shell: Shop, Facilities, Floor, R&D, and Team, using locally bundled custom navigation artwork.
- Animated Garage Bench production floor with simulated board flow and batch dispatches.
- Live passive income, upgrades, facility unlocks, XP/rank progression, and Tape-Out prestige loop.
- Five industrial sectors, a selectable circuit-campus facility map, and a multi-facility progression data model.
- Basic and Premium engineer/equipment gacha with visible weighted rarity rates, locally bundled crate/briefcase artwork, and illustrated owned-card detail sheets.
- Seven global R&D upgrades with post-level-60 Mastery, a Patent Tree with implemented gameplay effects, a 16-engineer roster, a 24-tool collection, and mocked store offers.
- Offline-first AsyncStorage save, sequential migration entry point, Zod import validation, JSON export/import, and reset confirmation. Optional manual guest cloud saves use an encrypted SecureStore session; local saves remain authoritative and no cloud overwrite or restore happens automatically. Engineer portraits, role badges, equipment art, sector graphics, currency icons, banners, and UI artwork are bundled locally for offline use.
- Offline earnings with an eight-hour base cap, a functional 24-hour Patent Tree extension, and a Welcome Back Claim / rewarded Claim ×2 flow.
- Mock rewarded-ad and billing adapters; no live ad network or payment SDK is initialized.
- Portrait lock, safe-area layout, Android hardware Back handling, haptics, and offline bundled audio with mute/volume controls.

The project includes a manifest-backed raster artwork catalog. Editable SVGs, source Android resources, and Play Store marketing graphics are retained outside the runtime bundle and excluded from EAS uploads. Updated app identity artwork is configured through Expo's app icon, adaptive icon, and splash settings. The project includes periodic foreground checkpoints and a last-known-good local backup. If both local save copies fail validation, the simulation pauses instead of overwriting the original data. Save migrations run sequentially through v4, reject future-version saves, and additively merge new engineer mastery and daily-task reward fields. Each of the 15 facilities has its own ECE production-station labels; sector gates, weighted gacha odds, Wildcard Shards, and post-max Mastery progression are implemented. All game audio is generated locally with the Python standard library and bundled as WAV assets; no audio URLs or third-party sound files are used. A manual-only GitHub Actions workflow is prepared for app and backend TypeScript checks, Expo Doctor, and an Android JavaScript bundle export on a standard Ubuntu runner. It does not run on pushes. Native APK/AAB builds and physical-device QA remain separate release-readiness steps.

## GitHub Actions verification

The `cloud-save-foundation` branch contains one validation-only GitHub Actions job on the standard `ubuntu-24.04` runner. It installs the app and backend dependencies, runs the app TypeScript check and Expo Doctor, exports the Android JavaScript bundle, and type-checks the Node 26 backend. The workflow is manual-only (`workflow_dispatch`); it does not run on pushes or pull requests. It requires the `confirm_validation` checkbox and only runs its job when the selected branch is `cloud-save-foundation`. GitHub only exposes the manual Run workflow control after this workflow file is present on the repository's default branch. Once available there, select `cloud-save-foundation` in the branch picker and confirm one validation run. Dependency caching and artifact uploads are disabled. npm creates job-local lockfiles for Expo Doctor; they are not committed. Because this repository is public, standard GitHub-hosted runners are free. The workflow does not build an Android binary, deploy the Vercel API, or publish a release.

## Requirements

- Node.js 22.13 or newer (Expo SDK 58 minimum)
- npm
- Android Studio + Android SDK for local native builds, or an Expo EAS account for cloud builds

## Install and run

```bash
npm install
npx expo install --fix
npm run typecheck
npx expo start
```

Regenerate the bundled audio assets at any time with `npm run audio:generate` (Python 3 standard library only).

For an Android development build:

```bash
npx expo prebuild --platform android
npx expo run:android
```

For an installable APK through EAS:

```bash
npm run build:apk
```

For a Play Store AAB:

```bash
npm run build:aab
```

Before the first EAS build, sign in to the `rupert2133s-team` Expo account and run `npm run eas:link` to link this local config to the existing `ece-tycoon` EAS project. This command links by account and slug; it should not create a second project when the supplied project exists. The Android package ID is `com.benchtofab.ecetycoon`. Current source/content version: 1.0.7. Configure the final app identity, signing ownership, privacy policy, support contact, store listing, and real billing/ad SDKs only after those decisions are confirmed.

## Offline and monetization boundaries

The game can be played offline without a login or network connection. Optional cloud saving requires an internet connection and a device-bound anonymous guest session; no email or phone number is collected. Clearing app data or allowing a session to expire after 365 days of inactivity can permanently remove access to that guest save; cross-device recovery is not part of this milestone. Expired data remains in the database for at least 30 days and is then eligible for opportunistic cleanup when later guest sessions are created. `MockAdAdapter` and `MockBillingAdapter` are the defaults. The app can be played in debug/mock mode without creating an AdMob app or Play Billing products. Do not replace those adapters with live services without adding the relevant consent, disclosure, product IDs, and store compliance checks.

## Optional cloud-save service

The Vercel project uses `backend/` as its root directory and serves the API at `https://api.ece-tycoon.sagaportal.online`. Its Neon connection is held only in the Production Secret `GAME_API_DATABASE_URL` and uses a restricted database role. The API supports guest-session creation, session validation, permanent guest-data deletion, and revision-checked save upload/restore. Guest tokens are hashed in the database and stored in Android SecureStore. Cloud upload/restore is manual, with confirmation and optimistic revision checks; no automatic background sync is performed. Settings also supports permanent deletion of the guest account and cloud save. The API rate-limits guest creation to 50 attempts per hour per network using a keyed HMAC-SHA-256 fingerprint of Vercel's client-IP header. Expired guest records remain stored for at least 30 days (but are no longer accessible with the expired token) before bounded cleanup on later successful sign-ups. Cleanup is limited to one pass per hour and can happen later than that minimum. The `backend/README.md` documents the API contract and local type-check command.

Adding Expo SecureStore is a native dependency. A new Android binary is required before guest cloud saving can run on a device; no EAS build is started by this source change.

## Save behavior

Save schema version and content version are separate. `migrateSave(raw)` normalizes legacy data and keeps unknown saved fields, while `SaveSchema` validates imported JSON after migration. Storage writes are local to the Android app sandbox. Export uses the Android share sheet; import uses the system document picker.

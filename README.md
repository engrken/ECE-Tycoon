# Bench to Fab: ECE Tycoon

**Build, manage, and grow an electronics engineering workshop into a semiconductor fabrication business.**

Bench to Fab: ECE Tycoon is a portrait-oriented, offline-first Android idle tycoon built with React Native, Expo SDK 58, and TypeScript. The existing Expo project is `rupert2133s-team/ece-tycoon`; the Android application ID is `com.benchtofab.ecetycoon`.

<p align="center">
  <img src="store/playstore_feature_graphic_1024x500.png" alt="Bench to Fab: ECE Tycoon feature artwork" width="100%" />
</p>

> **Source status — version 1.0.9 / Android version code 5:** The repository contains the app source and its artwork. It does not currently contain a signed APK/AAB or verified physical-device screenshots. The images below show the actual configured launcher and splash artwork; the feature graphic above is promotional artwork, not a captured gameplay screen.

See [TESTING.md](./TESTING.md) for the tester checklist, [DEVELOPMENT_TIMELINE.md](./DEVELOPMENT_TIMELINE.md) for milestone history, and [backend/README.md](./backend/README.md) for the deferred cloud-save API contract.

## How it looks when installed

The app is configured to appear on an Android home screen as **Bench to Fab: ECE Tycoon**, using the bundled square launcher icon and Android adaptive-icon layers.

<p align="center">
  <img src="assets/app-icon.png" alt="Bench to Fab app icon" width="176" />
  &nbsp;&nbsp;&nbsp;
  <img src="store/adaptive_icon_preview.png" alt="Android adaptive icon masking preview" width="230" />
</p>
<p align="center"><em>App icon and Android adaptive-icon preview</em></p>

When the app opens, Android displays the portrait splash artwork before the game interface loads.

<p align="center">
  <img src="assets/backgrounds/splash_1080x1920.png" alt="Bench to Fab vertical launch splash artwork" width="270" />
</p>
<p align="center"><em>Configured 1080 × 1920 launch screen artwork</em></p>

After startup, the game opens on the **Floor** tab at the Garage Bench. The interface uses a light blue-and-white engineering dashboard, rounded information cards, illustrated production stations, a compact resource/status header, and a five-item bottom navigation dock:

| Tab | What it contains |
| --- | --- |
| **Shop** | Planned Google Play offers (disabled until real billing is configured) |
| **Facilities** | Circuit-campus map, sectors, and facility unlocks |
| **Floor** | Scrollable idle-flow production map with queues, stations, side rooms, transport, and the upgrade panel |
| **R&D** | Research upgrades, Patent Tree, and Mastery progression |
| **Team** | Engineer roster, equipment collection, and engineer/equipment recruitment |

The current repository does **not** include genuine screenshots captured from a running Android installation. The feature graphic and asset previews must not be mistaken for in-game screenshots. Device screenshots will be added here after an Android build has been installed and visually checked on a physical device.

## Included in this source build

- Five-tab game shell: Shop, Facilities, Floor, R&D, and Team, with locally bundled custom navigation artwork.
- Philippines-first national campaign with independent country progress snapshots. The Philippines is the only active market in this build; South Korea and Taiwan are planned expansions, each intended to begin from a fresh Garage Bench campaign.
- Idle-flow production floor: work orders move from the entrance through station queues, optional side rooms, a waiting area, final QA, and transport. Each finished service pays once; full trucks add a delivery bonus. See [Idle-flow architecture](#idle-flow-architecture).
- Passive income, facility upgrades and unlocks, XP/rank progression, and the Tape-Out prestige loop.
- Five industrial sectors, a selectable circuit-campus facility map, and a multi-facility progression data model.
- Basic and Premium engineer/equipment recruitment with visible weighted rarity rates, locally bundled briefcase/crate artwork, and illustrated owned-card detail sheets.
- Seven global R&D upgrades with post-level-60 Mastery, a Patent Tree with implemented gameplay effects, a 16-engineer roster and a 24-tool collection; planned store offers remain disabled.
- Offline-first AsyncStorage saves, sequential save migrations (currently schema version 13), Zod import validation, JSON export/import, reset confirmation, and a repeatable five-step first-run / How to Play guide.
- Guest Cloud Save is disabled in the first tester build. The cloud-save implementation remains in source for a later release after database hardening; local saves remain authoritative.
- Eight-hour base offline-earnings cap, functional 24-hour Patent Tree extension, and Welcome Back Claim / rewarded Claim ×2 flow.
- Google Play Billing has a native client and source-only ProductPurchaseV2 verifier. Checkout remains gated until real Play SKUs, service-account credentials, the reviewed token table, operator flags, and backend deployment are ready. Rewarded ads remain disabled until AdMob, consent, and server-side reward verification are configured. A verified No Ads lifetime owner receives five shared local instant reward claims per day while the ad provider is unavailable; server-authoritative daily accounting is still a release blocker.
- Portrait lock, safe-area layout, Android hardware Back handling, haptics, and offline bundled audio with mute/volume controls.

## Idle-flow architecture

| Layer | Location | Notes |
| --- | --- | --- |
| Simulation | `src/engine/flow/` | Plain TypeScript, shared by web and Android. Fixed 0.25 s steps, seeded randomness, one timestamp (`flow.at`). |
| Screens | `src/components/flow/` | Production map and three-tab upgrade panel (React Native components). |
| Platform adapters | `src/platform/`, `src/lib/adapters/storage.ts` | `.web.ts` files replace native alerts and billing. Web export/import uses browser downloads and the file picker. |

**Production.** Route: intake queue → Circuit Diagnostics → Component Rework → Bench Calibration → waiting area → Final Function QA → transport. Stations pay 25/25/20/30% of a unit's value. Side rooms have a visit chance, capacity, duration, and their own payment.

**Offline.** The same simulation runs from the saved timestamp, capped at 8 hours (24 with the Patent Tree). The first hour is simulated exactly; longer absences are extrapolated from the recent rate. Absences of a minute or more wait for the Welcome Back claim and grant no XP or task progress.

**Save migration (v12 → v13).** Credits, Gems, engineers, equipment, facilities, research, patents, and career are kept. Legacy `batchProgress` is set to 0 without paying anything. Each country starts with an empty line. A damaged `flow` block is discarded without blocking the load. Older app builds cannot read v13 saves, so export a backup before testing.

**Upgrade mapping.** Existing IDs keep their saved levels:

| ID | Effect now |
| --- | --- |
| `intake` | Arrival rate |
| `diagnostic-speed` | Diagnostics speed |
| `conveyor` | Rework and transfer speed |
| `revenue-unit`, `facility-revenue` | Payment per service |
| `instant-fix` | Chance a station finishes at once |
| `batch-capacity` | Waiting and cargo slots |
| `dispatch-speed` | Final QA and transport speed |
| `lot-bonus` | Delivery bonus |

New: `calibration-speed`, four service-slot upgrades, and `side-chance`, `side-value`, `side-speed`, `side-slots`. R&D: Batch Yield raises the delivery bonus, Rush Diagnostics raises diagnostics speed, Auto-Testing Jigs adds cargo slots, ESD Conveyor speeds the line.

## Web version (not yet run)

The code is written to build with Expo Web from the same source, but that build has **not** been run. The web packages are not yet in `package.json`:

```bash
npm install --no-audit --no-fund
npx expo install react-dom react-native-web @expo/metro-runtime
npx expo start --web
```

Purchases are closed on web. Nothing here deploys or publishes the site.

## National campaign and international expansion

The first playable country is the **Philippines**. Its campaign follows the complete industrial progression from a Garage Bench through repair, PCB assembly, RF and communications, embedded/IoT, and semiconductor fabrication.

International expansion is designed as separate national campaigns, not as a continuation of the Philippines' factory balance. When a new market opens, it begins with the same starting pattern as the Philippines: 420 Credits, a Garage Bench, no country-specific facility upgrades or R&D, and the same five-sector industrial progression. The player can then build that country's industry independently.

The source currently lists **South Korea** and **Taiwan** as planned markets. They are visible as roadmap entries but are not playable or selectable yet. Additional countries can be added to the catalog as the game expands.

Each country stores its own factory progression, Patent Credits, Patent Tree, Tape-Out state, and campaign playtime (including the cadence of country-specific automation). Switching markets saves the active national campaign and restores the target country's independent progression; an unopened market starts with no country upgrades, research, Patent Tree nodes, or automation time. Player-wide career level and XP, Gems, engineers, equipment, account perks, and settings remain shared. Legacy schema-version-6 Patent Tree progress is assigned to the active campaign (the Philippines in the current release) during migration. Schema-version-7 saves initialize the new country-specific automation timer at zero rather than inheriting player-wide playtime.

## Artwork and audio assets

All gameplay artwork and audio are bundled locally so the game does not need to download its illustrations or sound effects while being played.

| Asset group | Contents |
| --- | --- |
| [Launcher and app identity](./assets/app-icon.png) · [launcher layers](./assets/launcher/) | App icon, Android adaptive foreground/background layers, and launcher identity |
| [Backgrounds](./assets/backgrounds/) | Portrait splash, circuit-campus map background, and reusable PCB floor tile |
| [Engineer portraits](./assets/engineers/) | 16 illustrated engineer portraits and 4 role badges |
| [Equipment](./assets/equipment/) | 24 ECE hardware illustrations across bench, factory, RF/comms, and semiconductor-fab equipment |
| [Industrial sectors](./assets/sectors/) | Repair Bench, PCB & EMS, RF & Comms, Embedded & IoT, and Semiconductor Fab |
| [Currencies](./assets/currencies/) | Credits, Silicon Cores, Patent Wafers, and Wildcard Shards |
| [Gacha artwork](./assets/gacha/) | Basic/Premium engineer briefcases and equipment crates |
| [Shop banners](./assets/banners/) | Shop, grant, income, and other offer-card artwork |
| [Interface icons](./assets/ui/) | Five navigation icons, HUD icons, boosts, and daily-task artwork |
| [Generated audio](./assets/audio/) | Local WAV background music, UI sounds, rewards, upgrades, dispatches, and collection/reveal effects |

The runtime artwork catalog is mapped in [`src/assets/artwork.ts`](./src/assets/artwork.ts). The editable SVG artwork, Android mipmap source resources, and design tokens are kept in [`design/bench-to-fab-assets/`](./design/bench-to-fab-assets/). Store-facing artwork and icon previews are kept in [`store/`](./store/). Only the runtime PNG/audio files referenced by the app are needed in the installed game.

All game audio is generated locally with the Python standard library and bundled as WAV files; no remote audio URLs or third-party sound files are used. Regenerate the audio with `npm run audio:generate` (Python 3 required).

## Manual Android tester build

The workflow **Build ECE Tycoon Test APK** validates the app TypeScript, runs Expo Doctor, generates Android native code with Expo Prebuild, compiles the release-variant APK with Gradle, verifies the package ID/version/embedded JavaScript/signature, and uploads the APK plus checksum metadata as a 3-day artifact.

The workflow is **manual-only** (`workflow_dispatch`). It has no push, pull-request, schedule, or release trigger. It requires the `confirm_tester_build` checkbox (default false) and only runs when the selected branch is exactly `cloud-save-foundation`. Workflow PR [#3](https://github.com/engrken/ECE-Tycoon/pull/3) must be merged before GitHub exposes the Run workflow control on the default branch. After that, select **Build ECE Tycoon Test APK**, choose `cloud-save-foundation`, tick the approval checkbox, and trigger one build.

The repository is public, so the standard `ubuntu-24.04` runner is free and unlimited. The APK artifact uses the account's included Actions artifact-storage allowance and is retained for only 3 days; verify that sufficient storage allowance remains before starting the workflow. No EAS cloud build, dependency caching, paid runner, deployment, or Play Store submission is used. The artifact is accessible to repository readers, so download the APK and share the file directly with the intended internal testers; it is not a private invite-only download page.

## Requirements

- Node.js 22.13 or newer
- npm
- Android Studio and Android SDK for a local Android build
- Python 3 (only if regenerating bundled audio)

## Install and run from source

Install dependencies, run the static type check, and start the Expo development server:

```bash
npm install
npm run typecheck
npx expo start
```

To compile an installable local release APK with the Android SDK:

```bash
npm run build:apk
```

The same APK build is available through the manual-only GitHub Actions workflow for the first tester release. `npm run android` is for local debug development and requires a running Metro development server.

The local Android build requires Android Studio/SDK and a JDK compatible with the generated Gradle project. The GitHub Actions APK workflow uses a standard Ubuntu runner, so no workstation is required.

### Android build and release status

The first tester APK is built through the manual-only GitHub Actions workflow **Build ECE Tycoon Test APK**. The workflow validates TypeScript and Expo Doctor, generates the Android project with Expo Prebuild, compiles a release-variant APK with Gradle, verifies its package/version/signature, and uploads a short-lived artifact. It uses the standard `ubuntu-24.04` runner. GitHub states that standard hosted runners are free and unlimited for public repositories; this repository is public. <https://docs.github.com/en/actions/reference/runners/github-hosted-runners>

After workflow PR [#3](https://github.com/engrken/ECE-Tycoon/pull/3) is merged, open Actions, select **Build ECE Tycoon Test APK**, choose `cloud-save-foundation`, check the required approval box, and run it once. The APK artifact is retained for 3 days. Download it and share the APK file directly with the internal testers. Since this repository is public, workflow artifacts are available to repository readers; this is not an invite-only download portal. <https://docs.github.com/en/actions/how-tos/manage-workflow-runs/download-workflow-artifacts>

The APK is a test build signed with the Android debug/test signing configuration produced by Expo Prebuild. It is installable on Android devices but is **not a Play Store release** and must not be signed or submitted as a production app. A future production release needs its own private signing key. If the signing key changes, Android requires uninstalling the previous test app before installing the new one, so testers should export their JSON save before doing so.

**Release status:** Source is version `1.0.9`, Android version code `5`, package `com.benchtofab.ecetycoon`. No APK has been generated or device-tested.

## Offline and monetization boundaries

Core gameplay is offline-first and progress is stored locally. Previously verified Google Play perks are cached locally; external save imports cannot create, remove, or reset this device's trusted monetization state. Export your save as JSON before uninstalling or resetting the app. Guest Cloud Save remains disabled because the database does not yet enforce per-guest row isolation, and the API-side save validator has not yet been reconciled with app save schema v13.

There are no simulated ads, mock purchase grants, or user-editable paid entitlements. Previously verified Google Play ownership is cached locally for offline play; imported JSON/cloud payloads have paid flags stripped and ownership is rechecked with Play. Google Play checkout remains gated until products, credentials, reviewed ledger SQL, operator flags, deployment, and physical-device acceptance are complete. Rewarded ads remain unavailable pending AdMob IDs, consent, SDK setup, and server-side reward verification.

## Cloud-save follow-up (disabled in the tester build)

The optional API source remains in `backend/` and is configured for the Vercel project root `backend`, with the intended API origin `https://api.ece-tycoon.sagaportal.online`. The current tester build does not call this API or expose cloud-save controls. The source implements guest-session creation, session validation, permanent guest-data deletion, and revision-checked save upload/restore. Guest tokens are hashed in the database and stored on-device in Android SecureStore. Cloud upload/restore is manual, with confirmation and optimistic revision checks; no automatic background sync is performed. The API rate-limits guest creation to 50 attempts per hour per network using a keyed HMAC-SHA-256 fingerprint of Vercel's client-IP header.

**Cloud-save release caveat:** The least-privilege SQL and database helper functions in `backend/sql/` are review-only and have not been applied to Neon. The current database tables also have Row-Level Security disabled, and the existing API role still has table-level CRUD grants. Application code scopes guest operations by the validated device token, but the database does not yet independently enforce per-guest row isolation. Do not treat this backend as production-hardened or expose it for broad public use until the database privilege/isolation work has been tested, approved, and applied. The database change is not performed by this repository's GitHub Actions workflow.

Expo SecureStore is retained as a native dependency for the later cloud-save milestone. It is not used by the first tester build because Guest Cloud Save is disabled.

## Save behavior

Save schema version and content version are separate. Fresh installs are offered a five-step quick-start guide after the What's New screen; existing saves migrate as tutorial-complete so updates do not interrupt established play. The guide can be reopened from Settings → How to Play. `migrateSave(raw)` normalizes legacy data and keeps unknown saved fields, while `SaveSchema` validates imported JSON after migration. Storage writes are local to the Android app sandbox. Export uses the Android share sheet; import uses the system document picker.


## Ads and No Ads

The planned free-player ad format is opt-in rewarded video only, capped at three impressions per local day with a ten-minute cooldown once a real provider is configured. The No Ads lifetime product disables every ad placement and, for a verified owner, currently provides five shared instant claims per local day across boosts, Gems, standard hires/crates, and doubled offline Credits. Ads are not live and Play checkout remains gated until Play products, server credentials, the purchase ledger, operator flags, and backend deployment are ready. The No Ads daily counter currently uses the device calendar and is not tamper-proof. Store prices must come from Google Play. See [MONETIZATION_DESIGN.md](MONETIZATION_DESIGN.md) for the full policy and release requirements.


**Production monetization gap:** External JSON/cloud imports cannot establish a paid entitlement; only a verified Google Play purchase is cached in the local save. Purchase restoration is implemented in source, but refund/revocation synchronization (including RTDN), consent/age review, server-authoritative No Ads daily claims, Play Console setup, and physical-device acceptance remain outstanding. Do not ship real ads or enable purchases until the requirements in [MONETIZATION_DESIGN.md](MONETIZATION_DESIGN.md) are completed.


**Google Play Billing source integration:** The Android app now uses `expo-iap` for product discovery, localized pricing, purchase callbacks, server verification, acknowledgement after entitlement persistence, and ownership restoration. This is a native dependency and requires a fresh Android build. The billing UI remains gated until Play Console products, service-account credentials, the review-only purchase table, and the backend deployment are ready. No build or deploy was triggered.

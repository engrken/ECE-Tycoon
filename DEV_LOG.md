# Development Log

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

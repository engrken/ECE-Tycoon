# Bench to Fab: ECE Tycoon — Tester Guide

**Target build:** 1.0.8 (Android version code 4)  
**Package:** `com.benchtofab.ecetycoon`  
**Release channel:** TEST  
**Distribution:** Android APK for invited testers; not a Play Store release.

## Build and installation status

The source is prepared for an EAS internal-distribution APK using the existing `preview` profile in `eas.json`:

```bash
npm run build:apk
```

This command starts an Expo EAS cloud build. The app config has the owner and slug but does not yet include `extra.eas.projectId`. Before the first build, run `npm run eas:link` in the project environment and verify that it links to the existing `rupert2133s-team/ece-tycoon` project. Cancel if the CLI proposes creating a new project. Confirm that the available Free-plan Android build allowance is sufficient before running the build. Do not switch to paid workers or paid add-ons.

**The APK is not yet available.** The repository currently contains source and assets only. After an approved build completes, share the EAS internal build/install link with testers. The APK can be installed directly on compatible Android devices; it is not installed through Google Play.

On the Android device:
1. Open the EAS install link and download the APK.
2. Approve the Android “install unknown apps” prompt for the browser or file manager when asked.
3. Install and launch **Bench to Fab: ECE Tycoon**.
4. Keep the app installed during testing. Before uninstalling, clearing app storage, or resetting progress, open Settings and export the save as JSON.

Use the same Android signing keystore for subsequent tester builds. If an update is signed with a different key, Android may refuse an in-place update; uninstalling can erase locally stored progress.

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
- [ ] **Navigation:** Open Shop, Facilities, Floor, R&D, and Team. Check that each screen loads and can be scrolled/tapped.
- [ ] **Upgrades:** Purchase an affordable Floor upgrade and confirm its cost, level, and income/production effect.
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
1. One approved source-validation pass is green.
2. The EAS internal APK build succeeds using the standard/free build worker and existing signing credentials.
3. The APK installs and opens on a physical Android device.
4. The manual checklist has been exercised, with blocker issues fixed or recorded.
5. The exact APK/build URL and tested commit SHA are recorded in the release notes.

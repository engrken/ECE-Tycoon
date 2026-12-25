# ECE Tycoon — Art Production Backlog

This backlog records the six visual priorities for **Bench to Fab: ECE Tycoon**. The current runtime art pack is a functional prototype set; new art must be recognizably ECE/industrial, consistent in scale and perspective, and integrated into the actual app rather than used as promotional mockups.

## Art direction

- **Visual language:** polished tactile hardware illustration with soft-isometric depth; readable at mobile card size.
- **Palette:** navy, engineering blue, white, gold accents, and sector-specific teal/violet/green accents, following the design tokens in design/bench-to-fab-assets/design_tokens.json.
- **Consistency:** common light direction, outline weight, material treatment, transparent padding, and rarity framing. Keep the existing 4-column collectible-card layouts in mind.
- **Technical:** locally bundled raster/vector art only; no remote asset URLs or paid libraries. Preserve existing file IDs/import paths or migrate them deliberately in one change.
- **Truthful previews:** promotional concept art and generated UI mockups are not Android screenshots. Only capture real gameplay screens after a tester APK has been installed.

## Prioritized work

### P1 — Distinct engineer portraits
**Status: generated source sheet staged; repository integration and in-game QA still pending.**
- Replace the generic bust templates with 16 visibly distinct engineering-team characters, mapped in current roster order to Mika, Enzo, Aya, Noah, Bea, Rafael, Alex, Sam, Kit, Toni, Jules, Rei, Camila, Luis, Priya, and Theo.
- Retain the four role badges and current rarity styling/data. Portrait art must not change engineer names, roles, rarity, recruitment odds, boosts, or balance.
- A 4×4 transparent portrait sheet was generated and split into 16 local 384×384 PNG crops in an earlier working session. Those crops are not committed in the repository; the existing 16 portrait files remain the runtime artwork until replacement crops are available, integrated under `assets/engineers/`, and visually checked in the app.

### P2 — Recognizable ECE equipment illustrations
**Status: pending.**
- Replace all 24 generic tool symbols with recognizable hardware silhouettes and details.
- Cover Bench (6), PCB/Factory (6), RF/Comms (6), and Semiconductor Fab (6).
- Preserve the existing equipment IDs and one-to-one lookup in src/assets/artwork.ts; no change to equipment boosts, category, stat, rarity, or drop weights.
- Include identifiable multimeter/probes, oscilloscope, logic analyzer, rework station, SMT pick-and-place, reflow oven, AOI/X-ray equipment, spectrum analyzer, VNA, EMC chamber, wafer slicer, spin coater, photomask aligner, etcher, probe station, and EUV stepper.

### P3 — Fifteen facility/building illustrations
**Status: pending.**
- Create one distinct building or facility illustration for each entry in src/data/facilities.ts.
- Cover repair bench, diagnostic bay, phone repair, audio amplifier shop, PSU lab, PLC workshop, avionics depot, SMT line, reflow hall, AOI center, RF chamber, power-conversion lab, IoT plant, sensor foundry, and wafer fab.
- Integrate into the Facilities node cards and selected-facility detail panel without changing unlock order, prices, passive income, or sector requirements.

### P4 — Production-floor environments and station feedback
**Status: phase 1 implemented on `feature/animated-production-floor-current-base`; richer scene art remains pending.**
- The live Floor scene now changes its color treatment and sector illustration for repair, PCB assembly, RF/Comms, embedded/IoT, and semiconductor-fab facilities.
- Four animated floor-worker roles (Lead, Diagnostics, Supply, and QA) remain visible. An active hired engineer's portrait replaces the generic technician for that role; otherwise a generic floor technician is shown. The movement is a lightweight native-driver work loop, not a gameplay/stat simulation.
- Each of the four workstations now displays sector-matched bundled equipment art and a pulsing machine/status cue. The active manufacturing stage follows the existing batch-progress value, and station taps still use the existing 4-second production-boost action.
- When Unit Paths is enabled, three PCB panels move along the conveyor. The switch controls only this optional visual effect.
- The underlying floor-tile texture is still used as a subtle surface. Original full-scene facility environments, richer character/tool articulation, and detailed individual machine-cycle animations remain future art work.
- Keep production, batch capacity, dispatch/payout rules, and station cooldown in the existing game store/economy. Animation must remain visual-only and lightweight React Native; do not bake UI text into artwork.

### P5 — Semiconductor fabrication environment
**Status: pending.**
- Build a cleanroom-focused wafer-fab scene with wafer carriers, lithography track, photomask alignment, etch, metrology, automated probing, and packaging cues.
- Show only machinery and process stages that match implemented progression/data.
- Reuse the same art language and performance budget as the other sector scenes.

### P6 — Country campaign visual identities
**Status: planned for phased release.**
- Philippines is the first and only playable country in this build. Finish its campaign identity first.
- Prepare distinct future visual themes for South Korea and Taiwan only when those campaigns are scheduled for release.
- A new country must start independently from the Philippines opening pattern: 420 Credits, Garage Bench, no inherited facilities/upgrades/R&D/Patent Tree/Tape-Out progression. Do not make national flags or artwork a reason to unlock a country early.
- Shared player-wide career progress, Gems, engineers, equipment, perks, and settings remain shared.

## Acceptance gate for every art batch

- Run `npm run check:assets` after changing the artwork manifest or imported PNGs. The check must pass before visual review; it verifies file presence, PNG headers/dimensions, and catalog-to-artwork ID coverage.
1. Every output maps to a real app asset ID and has no embedded UI copy, fake metrics, or button labels.
2. Transparent padding and crop boundaries are clean; assets remain legible at their actual card size.
3. Visual style and lighting are consistent across the category.
4. The in-app card/map/scene renders the asset; unused files do not count as completed work.
5. TypeScript/Expo checks are reviewed before a tester build; no build or Actions run is triggered automatically.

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
**Status: 16 new portraits integrated at the existing paths; in-app visual QA still pending.**
- Drawn by `scripts/generate_portraits.py` (SVG sources in `design/bench-to-fab-assets/assets/engineers/`), rendered to 384x384 transparent PNGs in `assets/engineers/`.
- The earlier 4x4 source sheet was not in the repository and was not used.
- Baked rarity frames were removed; cards already draw rarity borders. Engineer data and role badges are unchanged.

### P2 — Recognizable ECE equipment illustrations
**Status: 24 illustrations integrated at the existing paths; in-app visual QA still pending.** Drawn by `scripts/generate_equipment.py`; SVG sources in `design/bench-to-fab-assets/assets/equipment/`, 384x384 transparent PNGs in `assets/equipment/`.

- Replace all 24 generic tool symbols with recognizable hardware silhouettes and details.
- Cover Bench (6), PCB/Factory (6), RF/Comms (6), and Semiconductor Fab (6).
- Preserve the existing equipment IDs and one-to-one lookup in src/assets/artwork.ts; no change to equipment boosts, category, stat, rarity, or drop weights.
- Include identifiable multimeter/probes, oscilloscope, logic analyzer, rework station, SMT pick-and-place, reflow oven, AOI/X-ray equipment, spectrum analyzer, VNA, EMC chamber, wafer slicer, spin coater, photomask aligner, etcher, probe station, and EUV stepper.

### P3 — Fifteen facility/building illustrations
**Status: 15 illustrations integrated into the Facilities node cards and detail panel; in-app visual QA still pending.** Drawn by `scripts/generate_facilities.py`; PNGs in `assets/facilities/`.

- Create one distinct building or facility illustration for each entry in src/data/facilities.ts.
- Cover repair bench, diagnostic bay, phone repair, audio amplifier shop, PSU lab, PLC workshop, avionics depot, SMT line, reflow hall, AOI center, RF chamber, power-conversion lab, IoT plant, sensor foundry, and wafer fab.
- Integrate into the Facilities node cards and selected-facility detail panel without changing unlock order, prices, passive income, or sector requirements.

### P4 — Production-floor environments and station feedback
**Art update: five 1080x270 sector environment bands (`assets/floor/`, `scripts/generate_floor.py`) now show above the workcell; APK and device visual QA still pending. The notes below about a floor sector illustration predate this.**

**Status: phase 1 merged; circular serpentine pipeline upgrade implemented on `feat/circular-serpentine-workcell` and awaiting APK validation.**
- The live Floor scene now changes its color treatment and sector illustration for repair, PCB assembly, RF/Comms, embedded/IoT, and semiconductor-fab facilities.
- The workcell now uses a 2×2 serpentine line with four circular worker nodes. Each node shows the assigned team engineer portrait or a role-icon fallback, a 40-segment radial stage-progress ring, status badge, and tap-to-boost feedback.
- The nodes project the one saved batch-progress value in four sequential quarters. This remains visual-only; production, payout, XP, dispatch, and the 4-second tap cooldown remain controlled by the existing game store.
- Three PCB tokens move through the path. Unit Paths hides the dashed/chevron guides only; it does not stop token movement. Token speed follows production-upgrade multipliers and the active Speed ×2 boost.
- The dispatch tray fills according to the real dynamic boards-per-batch value (12 at the starting Garage Bench) and flashes/pops only when the existing dispatch counter advances. No mock dispatch or separate queue is created.
- The underlying floor-tile texture is still used as a subtle surface. Original full-scene facility environments, richer character/tool articulation, and detailed individual machine-cycle animations remain future art work.
- Keep production, batch capacity, dispatch/payout rules, and station cooldown in the existing game store/economy. Animation must remain visual-only and lightweight React Native; do not bake UI text into artwork.

### P5 — Semiconductor fabrication environment
**Status: cleanroom floor band and new sector-five badge integrated; device visual QA still pending.**
- Build a cleanroom-focused wafer-fab scene with wafer carriers, lithography track, photomask alignment, etch, metrology, automated probing, and packaging cues.
- Show only machinery and process stages that match implemented progression/data.
- Reuse the same art language and performance budget as the other sector scenes.

### P6 — Country campaign visual identities
**Art update: Philippines campaign banner integrated on the Facilities campaign card (`assets/campaign/`, `scripts/generate_campaign.py`); device visual QA still pending. No South Korea or Taiwan art was made.**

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

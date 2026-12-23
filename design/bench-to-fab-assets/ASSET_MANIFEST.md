# Bench to Fab: ECE Tycoon — Asset & Android Icon Pack

Self-contained vector-rendered PNG + editable SVG media pack matching the unified **tactile hardware flat-vector / soft-isometric** palette (`design_tokens.json`).

> **Tip:** Download the 10 rich shaded hero illustrations generated directly in chat (App Icon, Vertical Splash Scene, 3 Shop Banners, Engineer Briefcase, Equipment Crate, Coin, Gem, and Patent Wafer) and swap them into `store/`, `assets/banners/`, `assets/gacha/`, and `assets/currencies/` if you prefer the shaded raster artwork over the flat-vector versions.

## Contents
- `android/res/mipmap-*/` — Android launcher icons (`mdpi`–`xxxhdpi`: `ic_launcher.png`, `ic_launcher_round.png`, `ic_launcher_foreground.png`, `ic_launcher_background.png`) + `mipmap-anydpi-v26/*.xml` (with monochrome layer).
- `store/` — `app_icon_1024x1024.png`, `playstore_icon_512x512.png`, `adaptive_icon_preview.png`, `playstore_feature_graphic_1024x500.png`.
- `assets/backgrounds/` — `splash_1080x1920.png`, tileable `floor_pcb_tile_512x512.png` (+ `.svg`), `map_campus_bg_1080x1920.png`.
- `assets/currencies/` — `coin_credit`, `gem_silicon_core`, `patent_wafer`, `wildcard_shard` (`.svg` + 256px transparent `.png`).
- `assets/banners/` — 5 shop/grant hero card backgrounds (`1200×420` PNG + SVG, left half open for UI copy).
- `assets/gacha/` — Basic & Premium Engineer Hire briefcases + Equipment crates (`.svg` + 384px transparent `.png`).
- `assets/sectors/` — All 5 ECE sectors (`Repair Bench`, `PCB & EMS`, `RF & Comms`, `Embedded & IoT`, `Semiconductor Fab`).
- `assets/ui/` — Fixed nav icons, boost icons, HUD icons, and **6 distinct Daily Task icons**.
- `assets/equipment/` — All 24 ECE hardware icons (`Bench`, `Factory`, `RF/Comms`, `Fab`).
- `assets/engineers/` — 4 role badges + 16 distinct rarity-framed engineer portraits.
- `design_tokens.json` — Exact hex palette and rarity tokens.

## Android / Expo Drop-In
1. **Bare Android / Kotlin / React Native:** Copy `android/res/*` into `android/app/src/main/res/`.
2. **Expo (`app.json`):** Set `icon` to `./store/app_icon_1024x1024.png`, `android.adaptiveIcon.foregroundImage` to `./android/res/mipmap-xxxhdpi/ic_launcher_foreground.png`, `android.adaptiveIcon.backgroundImage` to `./android/res/mipmap-xxxhdpi/ic_launcher_background.png`, and `splash.image` to `./assets/backgrounds/splash_1080x1920.png`.

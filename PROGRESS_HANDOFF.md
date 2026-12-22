# Kanto Chronicles — Complete Campaign, Post-Game & Android APK Handoff

## Status: ALL 5 ACTS COMPLETE, VALIDATED, SIMULATED & APK-READY

### 1. PokéAPI Database & Pure-Text Engine
- [pokemon_data.json](file:///C:/Users/patri/.gemini/antigravity/scratch/kanto-chronicles/data/pokemon_data.json): **151 Kanto Pokémon** and **284 Gen 1–3 moves** fetched live from `pokeapi.co/api/v2`.
- Pure-text mobile-first PWA (`index.html`, `styles.css`, `manifest.json`, `sw.js`, `js/items.js`, `js/battle.js`, `js/engine.js`, `js/app.js`).

### 2. Modular Kanto Story Acts (114 Total Rooms)
- **Act I** (`data/kanto_act1.json` — 27 rooms): Pallet Town → Cerulean City.
- **Act II** (`data/kanto_act2.json` — 33 rooms): Vermilion City, S.S. Anne, Rock Tunnel, Lavender Town, Celadon City & Rocket Hideout.
- **Act III** (`data/kanto_act3.json` — 30 rooms): Pokémon Tower, Saffron City / Silph Co. / Sabrina, Snorlax, Fuchsia Safari Zone / Koga, Seafoam Islands, Cinnabar Island / Blaine.
- **Act IV** (`data/kanto_act4.json` — 11 rooms): Viridian Gym (Giovanni #3), Route 23 8-Badge Gates, Victory Road (Moltres), Elite Four, Champion Blue & Hall of Fame.
- **Act V — Post-Game** (`data/kanto_act5.json` — 13 rooms): Sevii Islands (One–Seven Island, Tri-Pass → Rainbow Pass, Mt. Ember Ruby, Lostelle & Berry Forest, Icefall Cave, Dotted Hole, Five Island Rocket Warehouse Sapphire, Celio's Network Machine) + **Cerulean Cave (Lv. 70 Mewtwo)**.

### 3. Standalone Android APK & GitHub Actions CI
- **Android WebView Wrapper**: `app/src/main/java/com/kantochronicles/app/MainActivity.kt` loads bundled offline assets from `app/src/main/assets/www/` via `WebViewAssetLoader` (`https://appassets.androidplatform.net/assets/www/index.html`) with native `localStorage` persistence.
- **Asset Sync**: `scripts/sync_android_assets.js` bundles the PWA into Android assets.
- **GitHub Actions CI**: `.github/workflows/build-apk.yml` validates all 5 Acts, runs the end-to-end playthrough test, builds `KantoChronicles.apk`, uploads it as an Actions Artifact, and publishes it to GitHub Releases on `v*` tags.

### 4. Verification
- `node scripts/validate_acts.js`: **PASSED** (114/114 rooms, 0 dead links, 100% bidirectional symmetry, 0 orphans).
- `node scripts/simulate_playthrough.mjs`: **PASSED 100%** (Pallet Town → 8 Badges → Hall of Fame → Sevii Islands Ruby/Sapphire → Cerulean Cave Lv. 70 Mewtwo caught).

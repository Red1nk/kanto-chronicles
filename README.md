# Kanto Chronicles — Pure Text Pokémon RPG (Android APK & PWA)

A mobile-first, pure-text Pokémon RPG with **zero sprites or map tiles**, covering the complete canon storyline of **Pokémon Red / Blue / FireRed / LeafGreen** across **5 modular JSON Acts (114 rooms)** — including the **Sevii Islands & Cerulean Cave (Mewtwo)** post-game — backed by real Generation 1 PokéAPI stats and learnsets for all **151 Kanto Pokémon**.

## Get the Standalone Android APK from GitHub

Every push to `main` (or any `v*` release tag) automatically validates all 5 Acts, runs a full Pallet Town → Hall of Fame → Mewtwo playthrough simulation, and builds **`KantoChronicles.apk`** via [build-apk.yml](.github/workflows/build-apk.yml).

### Option A: Download from GitHub Actions (every push)
1. Push this repository to your GitHub account:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: Kanto Chronicles Acts I-V + Android APK"
   git branch -M main
   git remote add origin https://github.com/<YOUR_USERNAME>/<YOUR_REPO>.git
   git push -u origin main
   ```
2. Open your repository on GitHub → click the **Actions** tab → click the latest **Build Android APK** workflow run.
3. Scroll to **Artifacts** and download **`KantoChronicles-APK`** (contains `KantoChronicles.apk`).
4. Transfer or download on your Android phone and tap to install (enable *Install unknown apps* if prompted).

### Option B: Automatic GitHub Release (direct phone download link)
Tag a release and push:
```bash
git tag v1.0.0
git push origin v1.0.0
```
GitHub Actions will automatically create a **Release** with **`KantoChronicles.apk`** attached so you can download it straight onto your Android phone from your repository's **Releases** page.

## Story Chapters (`data/`)
- `data/pokemon_data.json` — All 151 Gen 1 Pokémon & 284 moves fetched from `pokeapi.co/api/v2`.
- `data/kanto_act1.json` — Pallet Town to Cerulean City (27 rooms)
- `data/kanto_act2.json` — Vermilion City, S.S. Anne, Rock Tunnel, Lavender Town & Celadon City (33 rooms)
- `data/kanto_act3.json` — Pokémon Tower, Saffron City, Silph Co., Fuchsia City, Seafoam Islands & Cinnabar Island (30 rooms)
- `data/kanto_act4.json` — Viridian Gym, Victory Road, Elite Four, Champion & Hall of Fame (11 rooms)
- `data/kanto_act5.json` — Post-Game: Sevii Islands (Ruby & Sapphire Network Machine) & Cerulean Cave / Lv. 70 Mewtwo (13 rooms)

## Local Development & Verification
```bash
# Validate all 5 Acts (bidirectional exits, zero orphans, valid species)
node scripts/validate_acts.js

# Run full automated playthrough (Pallet Town -> Hall of Fame -> Mewtwo)
node scripts/simulate_playthrough.mjs

# Sync PWA files into Android assets
node scripts/sync_android_assets.js

# Build APK locally
./gradlew assembleDebug
```

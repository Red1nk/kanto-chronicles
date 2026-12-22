---
name: kanto-mod-architect
description: >-
  Architectural and continuity rules for building the pure-text Kanto Pokémon RPG.
  Use whenever generating or editing story acts, locations, encounters, battles,
  or session handoffs for the Kanto text adventure.
---

# Kanto Mod & Continuity Architect

Follow these strict rules for every feature, act, and data file in the Kanto pure-text Pokémon RPG.

## 1. Pure Text Narrative & Zero Visual Clutter

- **Zero sprites, map tiles, canvas grids, or image assets**: Every scene, location transition, encounter, and battle must be rendered strictly as clean, evocative narrative prose and plain-text logs.
- **Plain-text battle logs**: Format combat turns as concise, readable text lines (e.g., `Charmander used Ember! It's super effective! Bulbasaur took 18 damage (HP: 4/22).`). Do not embed sprite placeholders, ASCII maps, or tile grids.
- **Minimalist mobile-first presentation**: Keep text scannable with short paragraphs, clear speaker labels for dialogue, and distraction-free action buttons.

## 2. Modular JSON Act Architecture

Split world, story, trainer, and quest content into four modular JSON data files loaded by the engine:

- `kanto_act1.json` — Pallet Town, Route 1, Viridian City, Route 22, Route 2, Viridian Forest, Pewter City (Boulder Badge)
- `kanto_act2.json` — Route 3, Mt. Moon, Route 4, Cerulean City, Nugget Bridge, Bill's Sea Cottage, Vermilion City & S.S. Anne (Cascade & Thunder Badges)
- `kanto_act3.json` — Rock Tunnel, Lavender Town, Celadon City, Rocket Game Corner, Pokémon Tower, Cycling Road, Fuchsia City, Saffron City & Silph Co. (Rainbow, Soul & Marsh Badges)
- `kanto_act4.json` — Seafoam Islands, Cinnabar Island & Pokémon Mansion, Viridian Gym, Victory Road, Indigo Plateau & Elite Four (Volcano, Earth Badges & Champion)

### Bidirectional Exit Link Validation (Mandatory)

After **every** Act JSON file is created or modified, run a validation check confirming:

1. Every `location.exits[direction]` target ID resolves to a defined location ID (either in the same Act or a declared cross-act anchor).
2. For every exit `A -> B` (unless explicitly marked `"oneWay": true`, such as a ledge jump), location `B` has a reciprocal exit `B -> A`.
3. Every referenced `speciesId`, `moveId`, `itemId`, `trainerId`, and `questId` exists in the master catalogs.
4. No orphaned locations exist (every location is reachable from `pallet_town` via valid exits).

Do not mark an Act complete until validation passes with zero broken links.

## 3. Session Continuity (`PROGRESS_HANDOFF.md`)

After completing each Act (or ending a major milestone), update `PROGRESS_HANDOFF.md` at the project root with:

- **Completed Acts & Verified Files**: Exact file paths and validation status.
- **Implemented Systems**: Engine modules, data schemas, and UI screens completed.
- **Story Flags & Cross-Act Anchors**: All flag IDs, quest IDs, badge IDs, and border location IDs that the next Act must connect to.
- **Known Gaps & Next Action**: Exact next step so a fresh session can resume immediately without re-reading the entire codebase.

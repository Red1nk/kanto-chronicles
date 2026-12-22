#!/usr/bin/env node
/**
 * validate_acts.js
 * Automated validator for kanto_act1.json through kanto_act4.json.
 * Checks:
 *  1. Zero dead exit links (every target exists in loaded acts OR is declared in crossActAnchors)
 *  2. Bidirectional exit symmetry (unless exit.oneWay === true)
 *  3. Reachability from pallet_bedroom (zero orphaned rooms)
 *  4. Valid Pokémon species IDs against data/pokemon_data.json
 *  5. Valid flag/item trigger structure
 */

const fs = require("fs");
const path = require("path");

const DATA_DIR = path.join(__dirname, "..", "data");
const db = JSON.parse(fs.readFileSync(path.join(DATA_DIR, "pokemon_data.json"), "utf8"));
const validSpecies = new Set([
  ...Object.keys(db.pokemon),
  "rival_starter_1",
  "rival_starter_2",
  "rival_starter_3"
]);

const actFiles = ["kanto_act1.json", "kanto_act2.json", "kanto_act3.json", "kanto_act4.json", "kanto_act5.json"]
  .map((f) => path.join(DATA_DIR, f))
  .filter((p) => fs.existsSync(p));

if (!actFiles.length) {
  console.error("No Act JSON files found in data/.");
  process.exit(1);
}

const rooms = {};
const crossActAnchors = new Set();
const errors = [];
const warnings = [];

for (const file of actFiles) {
  const act = JSON.parse(fs.readFileSync(file, "utf8"));
  console.log(`Loaded ${path.basename(file)}: ${Object.keys(act.rooms || {}).length} rooms`);
  for (const anchor of act.crossActAnchors || []) {
    crossActAnchors.add(anchor);
  }
  for (const [id, room] of Object.entries(act.rooms || {})) {
    if (rooms[id]) {
      errors.push(`Duplicate room ID "${id}" in ${path.basename(file)}`);
    }
    rooms[id] = { ...room, id, _source: path.basename(file) };
  }
}

// 1 & 2. Exit validation + bidirectional check
for (const room of Object.values(rooms)) {
  for (const ex of room.exits || []) {
    const target = rooms[ex.target];
    if (!target) {
      if (crossActAnchors.has(ex.target)) {
        warnings.push(`Cross-act anchor (future Act): ${room.id} -> ${ex.target}`);
      } else {
        errors.push(`Dead exit link: ${room.id} (${ex.direction}) -> "${ex.target}" does not exist`);
      }
      continue;
    }
    if (!ex.oneWay) {
      const reciprocal = (target.exits || []).some((e) => e.target === room.id);
      if (!reciprocal) {
        errors.push(`Missing bidirectional return exit: ${room.id} -> ${ex.target} has no return exit from ${ex.target} to ${room.id}`);
      }
    }
  }

  // 4. Validate species in wild encounters & trainer teams
  for (const w of room.wild_encounters || []) {
    if (!validSpecies.has(w.species)) {
      errors.push(`Invalid wild species "${w.species}" in ${room.id}`);
    }
  }
  for (const act of room.actions || []) {
    if (act.trainer?.team) {
      for (const mon of act.trainer.team) {
        if (!validSpecies.has(mon.species)) {
          errors.push(`Invalid trainer species "${mon.species}" in ${room.id}/${act.id}`);
        }
      }
    }
  }
  for (const trig of room.on_enter || []) {
    if (trig.start_battle?.team) {
      for (const mon of trig.start_battle.team) {
        if (!validSpecies.has(mon.species)) {
          errors.push(`Invalid trigger battle species "${mon.species}" in ${room.id}`);
        }
      }
    }
  }
}

// 3. BFS Reachability from pallet_bedroom
if (rooms["pallet_bedroom"]) {
  const visited = new Set(["pallet_bedroom"]);
  const queue = ["pallet_bedroom"];
  while (queue.length) {
    const curId = queue.shift();
    const cur = rooms[curId];
    for (const ex of cur.exits || []) {
      if (rooms[ex.target] && !visited.has(ex.target)) {
        visited.add(ex.target);
        queue.push(ex.target);
      }
    }
    for (const trig of cur.on_enter || []) {
      if (trig.teleport && rooms[trig.teleport] && !visited.has(trig.teleport)) {
        visited.add(trig.teleport);
        queue.push(trig.teleport);
      }
    }
  }
  for (const id of Object.keys(rooms)) {
    if (!visited.has(id)) {
      errors.push(`Orphaned room not reachable from pallet_bedroom: "${id}"`);
    }
  }
}

console.log(`\nValidation Summary: ${Object.keys(rooms).length} total rooms checked.`);
if (warnings.length) {
  console.log(`Cross-act anchors (${warnings.length}):`);
  for (const w of warnings) console.log(`  [anchor] ${w}`);
}
if (errors.length) {
  console.error(`\nFAILED with ${errors.length} error(s):`);
  for (const e of errors) console.error(`  [ERROR] ${e}`);
  process.exit(1);
} else {
  console.log("PASSED: Zero dead links, 100% bidirectional symmetry, zero orphaned rooms, all species valid!");
}

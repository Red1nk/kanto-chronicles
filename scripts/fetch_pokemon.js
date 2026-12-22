#!/usr/bin/env node
/**
 * fetch_pokemon.js
 * Fetches exact Generation 1 (Red/Blue/Yellow) Pokémon stats, types,
 * evolutions, and level-up learnsets directly from https://pokeapi.co/api/v2/
 *
 * Usage:
 *   node scripts/fetch_pokemon.js pikachu
 *   node scripts/fetch_pokemon.js bulbasaur charmander squirtle
 *   node scripts/fetch_pokemon.js 1 4 7 --out data/starters.json
 */

const fs = require("fs");
const path = require("path");

const API_BASE = "https://pokeapi.co/api/v2";
const GEN1_GROUPS = ["red-blue", "yellow"];

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} fetching ${url}`);
  }
  return res.json();
}

function extractEvolution(chainNode, targetName) {
  if (!chainNode) return null;
  if (chainNode.species?.name === targetName) {
    const next = chainNode.evolves_to?.[0];
    if (!next) return null;
    const detail = next.evolution_details?.[0] || {};
    return {
      targetSpeciesId: next.species.name,
      trigger: detail.trigger?.name || "unknown",
      minLevel: detail.min_level ?? null,
      item: detail.item?.name ?? null,
    };
  }
  for (const child of chainNode.evolves_to || []) {
    const found = extractEvolution(child, targetName);
    if (found) return found;
  }
  return null;
}

async function getGen1Pokemon(query) {
  const pokemon = await fetchJson(`${API_BASE}/pokemon/${String(query).toLowerCase()}`);
  const species = await fetchJson(pokemon.species.url);
  const evoChain = species.evolution_chain?.url
    ? await fetchJson(species.evolution_chain.url)
    : null;

  const statsMap = {};
  for (const s of pokemon.stats) {
    statsMap[s.stat.name] = s.base_stat;
  }

  // Extract Gen 1 level-up learnset (prefer red-blue, fallback to yellow)
  const learnsetMap = new Map();
  for (const m of pokemon.moves) {
    const gen1Detail =
      m.version_group_details.find(
        (d) => d.move_learn_method.name === "level-up" && d.version_group.name === "red-blue"
      ) ||
      m.version_group_details.find(
        (d) => d.move_learn_method.name === "level-up" && GEN1_GROUPS.includes(d.version_group.name)
      );

    if (gen1Detail) {
      learnsetMap.set(m.move.name, gen1Detail.level_learned_at);
    }
  }

  const learnset = Array.from(learnsetMap.entries())
    .map(([moveId, level]) => ({ level, moveId }))
    .sort((a, b) => a.level - b.level || a.moveId.localeCompare(b.moveId));

  const flavorEntry =
    species.flavor_text_entries.find(
      (f) => f.language.name === "en" && f.version.name === "red"
    ) ||
    species.flavor_text_entries.find((f) => f.language.name === "en");

  const flavorText = flavorEntry
    ? flavorEntry.flavor_text.replace(/[\n\f\r]+/g, " ").replace(/\s+/g, " ").trim()
    : "";

  return {
    id: pokemon.name,
    dexNumber: pokemon.id,
    name: pokemon.name.charAt(0).toUpperCase() + pokemon.name.slice(1),
    types: pokemon.types
      .sort((a, b) => a.slot - b.slot)
      .map((t) => t.type.name),
    baseStats: {
      hp: statsMap["hp"],
      attack: statsMap["attack"],
      defense: statsMap["defense"],
      spAttack: statsMap["special-attack"],
      spDefense: statsMap["special-defense"],
      speed: statsMap["speed"],
    },
    catchRate: species.capture_rate,
    baseExpYield: pokemon.base_experience,
    evolution: evoChain ? extractEvolution(evoChain.chain, pokemon.name) : null,
    learnset,
    flavorText,
  };
}

async function main() {
  const args = process.argv.slice(2);
  let outFile = null;
  const targets = [];

  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--out" && args[i + 1]) {
      outFile = args[++i];
    } else {
      targets.push(args[i]);
    }
  }

  if (targets.length === 0) {
    console.error("Usage: node scripts/fetch_pokemon.js <name-or-id>... [--out file.json]");
    process.exit(1);
  }

  const results = [];
  for (const t of targets) {
    results.push(await getGen1Pokemon(t));
  }

  const output = JSON.stringify(results.length === 1 && !outFile ? results[0] : results, null, 2);
  if (outFile) {
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    fs.writeFileSync(outFile, output, "utf8");
    console.log(`Wrote ${results.length} Pokémon record(s) to ${outFile}`);
  } else {
    console.log(output);
  }
}

main().catch((err) => {
  console.error("Error:", err.message);
  process.exit(1);
});

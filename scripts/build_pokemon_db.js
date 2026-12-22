#!/usr/bin/env node
/**
 * build_pokemon_db.js
 * Fetches all 151 Generation 1 Pokémon (stats, types, catch rate, base EXP,
 * evolution rules, Red/Blue/Yellow learnsets, flavor text) and all referenced
 * moves (type, power, accuracy, PP, category, status effects, stat changes)
 * directly from https://pokeapi.co/api/v2/ into data/pokemon_data.json.
 */

const fs = require("fs");
const path = require("path");

const API_BASE = "https://pokeapi.co/api/v2";
const CONCURRENCY = 12;

const SPECIAL_TYPES_GEN1_3 = new Set([
  "fire",
  "water",
  "grass",
  "electric",
  "ice",
  "psychic",
  "dragon",
  "dark",
]);

async function fetchJson(url, retries = 3) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      return await res.json();
    } catch (err) {
      if (attempt === retries) throw err;
      await new Promise((r) => setTimeout(r, 400 * attempt));
    }
  }
}

async function mapPool(items, limit, fn) {
  const results = new Array(items.length);
  let idx = 0;
  async function worker() {
    while (idx < items.length) {
      const current = idx++;
      results[current] = await fn(items[current], current);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

const evoChainCache = new Map();
async function getEvoChain(url) {
  if (!url) return null;
  if (!evoChainCache.has(url)) {
    evoChainCache.set(url, fetchJson(url));
  }
  return evoChainCache.get(url);
}

function extractEvolutions(chainNode, targetName) {
  if (!chainNode) return [];
  if (chainNode.species?.name === targetName) {
    const out = [];
    for (const next of chainNode.evolves_to || []) {
      // Only keep Gen 1 targets (will filter by valid 151 set later)
      const detail = next.evolution_details?.[0] || {};
      out.push({
        targetSpeciesId: next.species.name,
        trigger: detail.trigger?.name || "level-up",
        minLevel: detail.min_level ?? null,
        item: detail.item?.name ?? null,
      });
    }
    return out;
  }
  for (const child of chainNode.evolves_to || []) {
    const found = extractEvolutions(child, targetName);
    if (found.length) return found;
  }
  return [];
}

function titleCase(slug) {
  return slug
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

async function fetchPokemon(dexNum) {
  const pokemon = await fetchJson(`${API_BASE}/pokemon/${dexNum}`);
  const species = await fetchJson(pokemon.species.url);
  const evoChain = await getEvoChain(species.evolution_chain?.url);

  const statsMap = {};
  for (const s of pokemon.stats) {
    statsMap[s.stat.name] = s.base_stat;
  }

  const learnsetMap = new Map();
  for (const m of pokemon.moves) {
    const rb = m.version_group_details.find(
      (d) => d.move_learn_method.name === "level-up" && d.version_group.name === "red-blue"
    );
    const yl = m.version_group_details.find(
      (d) => d.move_learn_method.name === "level-up" && d.version_group.name === "yellow"
    );
    const frlg = m.version_group_details.find(
      (d) =>
        d.move_learn_method.name === "level-up" &&
        d.version_group.name === "firered-leafgreen"
    );
    const detail = rb || yl || frlg;
    if (detail) {
      learnsetMap.set(m.move.name, detail.level_learned_at);
    }
  }

  const learnset = Array.from(learnsetMap.entries())
    .map(([moveId, level]) => ({ level, moveId }))
    .sort((a, b) => a.level - b.level || a.moveId.localeCompare(b.moveId));

  const flavorEntry =
    species.flavor_text_entries.find(
      (f) => f.language.name === "en" && f.version.name === "firered"
    ) ||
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
    name: titleCase(pokemon.name),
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
    baseExpYield: pokemon.base_experience || 64,
    evolutions: evoChain ? extractEvolutions(evoChain.chain, pokemon.name) : [],
    learnset,
    flavorText,
  };
}

async function fetchMove(moveSlug) {
  const m = await fetchJson(`${API_BASE}/move/${moveSlug}`);
  const type = m.type?.name || "normal";
  const rawClass = m.damage_class?.name || "status";
  // Classic Gen 1-3 physical/special split by type for damaging moves
  const category =
    rawClass === "status"
      ? "status"
      : SPECIAL_TYPES_GEN1_3.has(type)
      ? "special"
      : "physical";

  const ailment = m.meta?.ailment?.name || "none";
  const ailmentMap = {
    burn: "burn",
    poison: "poison",
    paralysis: "paralysis",
    sleep: "sleep",
    freeze: "freeze",
  };
  const statusEffect = ailmentMap[ailment] || "none";
  const statusChance =
    statusEffect !== "none"
      ? m.meta?.ailment_chance || (category === "status" ? 100 : 10)
      : 0;

  const statChanges = (m.stat_changes || []).map((sc) => ({
    stat: sc.stat.name,
    stages: sc.change,
    targetsSelf: m.target?.name === "user" || sc.change > 0,
  }));

  const healing = (m.meta?.healing || 0) / 100;
  const drain = (m.meta?.drain || 0) / 100;
  const highCrit = (m.meta?.crit_rate || 0) > 0;

  return {
    id: m.name,
    name: titleCase(m.name),
    type,
    category,
    power: m.power || 0,
    accuracy: m.accuracy || 100,
    maxPp: m.pp || 15,
    priority: m.priority || 0,
    statusEffect,
    statusChance,
    statChanges,
    healing,
    drain,
    highCrit,
  };
}

async function main() {
  console.log("Fetching 151 Kanto Pokémon from PokéAPI...");
  const ids = Array.from({ length: 151 }, (_, i) => i + 1);
  const pokemonList = await mapPool(ids, CONCURRENCY, fetchPokemon);
  const validSpeciesIds = new Set(pokemonList.map((p) => p.id));

  // Filter evolutions to Gen 1 species only & collect all unique move slugs
  const moveSlugs = new Set([
    "struggle",
    "cut",
    "fly",
    "surf",
    "strength",
    "flash",
    "dig",
    "rock-tomb",
    "bide",
    "bubble-beam",
    "water-pulse",
    "thunderbolt",
    "shock-wave",
    "mega-drain",
    "giga-drain",
    "psychic",
    "sludge-bomb",
    "toxic",
    "fire-blast",
    "earthquake",
    "ice-beam",
    "blizzard",
    "hyper-beam",
    "thunder",
    "solar-beam",
    "body-slam",
    "shadow-ball",
    "aerial-ace",
    "brick-break",
  ]);

  const pokemonMap = {};
  for (const p of pokemonList) {
    p.evolutions = p.evolutions.filter((e) => validSpeciesIds.has(e.targetSpeciesId));
    for (const l of p.learnset) {
      moveSlugs.add(l.moveId);
    }
    pokemonMap[p.id] = p;
  }

  console.log(`Fetching ${moveSlugs.size} Gen 1–3 moves from PokéAPI...`);
  const moveList = await mapPool(Array.from(moveSlugs), CONCURRENCY, fetchMove);
  const movesMap = {};
  for (const m of moveList) {
    movesMap[m.id] = m;
  }

  const outPath = path.join(__dirname, "..", "data", "pokemon_data.json");
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(
    outPath,
    JSON.stringify(
      {
        version: "1.0.0",
        source: "pokeapi.co/api/v2",
        pokemonCount: pokemonList.length,
        moveCount: moveList.length,
        pokemon: pokemonMap,
        moves: movesMap,
      },
      null,
      2
    ),
    "utf8"
  );
  console.log(
    `Success! Saved ${pokemonList.length} Pokémon and ${moveList.length} moves to ${outPath}`
  );
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});

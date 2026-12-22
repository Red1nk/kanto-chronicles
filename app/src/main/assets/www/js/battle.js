import { ITEMS } from "./items.js";

const TYPE_CHART = {
  normal:   { rock: 0.5, ghost: 0, steel: 0.5 },
  fire:     { fire: 0.5, water: 0.5, grass: 2, ice: 2, bug: 2, rock: 0.5, dragon: 0.5, steel: 2 },
  water:    { fire: 2, water: 0.5, grass: 0.5, ground: 2, rock: 2, dragon: 0.5 },
  electric: { water: 2, electric: 0.5, grass: 0.5, ground: 0, flying: 2, dragon: 0.5 },
  grass:    { fire: 0.5, water: 2, grass: 0.5, poison: 0.5, ground: 2, flying: 0.5, bug: 0.5, rock: 2, dragon: 0.5, steel: 0.5 },
  ice:      { fire: 0.5, water: 0.5, grass: 2, ice: 0.5, ground: 2, flying: 2, dragon: 2, steel: 0.5 },
  fighting: { normal: 2, ice: 2, poison: 0.5, flying: 0.5, psychic: 0.5, bug: 0.5, rock: 2, ghost: 0, dark: 2, steel: 2 },
  poison:   { grass: 2, poison: 0.5, ground: 0.5, rock: 0.5, ghost: 0.5, steel: 0 },
  ground:   { fire: 2, electric: 2, grass: 0.5, poison: 2, flying: 0, bug: 0.5, rock: 2, steel: 2 },
  flying:   { electric: 0.5, grass: 2, fighting: 2, bug: 2, rock: 0.5, steel: 0.5 },
  psychic:  { fighting: 2, poison: 2, psychic: 0.5, dark: 0, steel: 0.5 },
  bug:      { fire: 0.5, grass: 2, fighting: 0.5, poison: 0.5, flying: 0.5, psychic: 2, ghost: 0.5, dark: 2, steel: 0.5 },
  rock:     { fire: 2, ice: 2, fighting: 0.5, ground: 0.5, flying: 2, bug: 2, steel: 0.5 },
  ghost:    { normal: 0, psychic: 2, ghost: 2, dark: 0.5, steel: 0.5 },
  dragon:   { dragon: 2, steel: 0.5 },
  dark:     { fighting: 0.5, psychic: 2, ghost: 2, dark: 0.5, steel: 0.5 },
  steel:    { fire: 0.5, water: 0.5, electric: 0.5, ice: 2, rock: 2, steel: 0.5 }
};

export function getTypeEffectiveness(moveType, defenderTypes) {
  const row = TYPE_CHART[moveType] || {};
  let mult = 1.0;
  for (const t of defenderTypes) {
    if (row[t] !== undefined) mult *= row[t];
  }
  return mult;
}

export function expForLevel(level) {
  if (level <= 1) return 0;
  return Math.floor(Math.pow(level, 3) * 0.85);
}

export function calcMaxHp(baseHp, level) {
  return Math.floor(((2 * baseHp + 15) * level) / 100) + level + 10;
}

export function calcStat(baseStat, level) {
  return Math.max(5, Math.floor(((2 * baseStat + 15) * level) / 100) + 5);
}

export function createPokemonInstance(db, speciesId, level, customMoves = null) {
  const sp = db.pokemon[speciesId];
  if (!sp) throw new Error(`Unknown Pokémon species: ${speciesId}`);
  const maxHp = calcMaxHp(sp.baseStats.hp, level);

  let moveIds;
  if (customMoves && customMoves.length) {
    moveIds = customMoves.slice(0, 4);
  } else {
    const eligible = sp.learnset
      .filter((l) => l.level <= level)
      .map((l) => l.moveId);
    const dedup = [...new Set(eligible)];
    moveIds = dedup.slice(-4);
    if (moveIds.length === 0) moveIds = ["tackle"];
  }

  const moves = moveIds.map((id) => {
    const m = db.moves[id] || db.moves["tackle"];
    return { moveId: m.id, currentPp: m.maxPp, maxPp: m.maxPp };
  });

  return {
    uid: `${speciesId}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    speciesId: sp.id,
    name: sp.name,
    level,
    exp: expForLevel(level),
    currentHp: maxHp,
    maxHp,
    attack: calcStat(sp.baseStats.attack, level),
    defense: calcStat(sp.baseStats.defense, level),
    spAttack: calcStat(sp.baseStats.spAttack, level),
    spDefense: calcStat(sp.baseStats.spDefense, level),
    speed: calcStat(sp.baseStats.speed, level),
    status: "none",
    sleepTurns: 0,
    moves
  };
}

export function recalculateStats(db, mon) {
  const sp = db.pokemon[mon.speciesId];
  const oldMax = mon.maxHp;
  const newMax = calcMaxHp(sp.baseStats.hp, mon.level);
  const hpDiff = Math.max(0, newMax - oldMax);
  mon.maxHp = newMax;
  if (mon.currentHp > 0) {
    mon.currentHp = Math.min(newMax, mon.currentHp + hpDiff);
  }
  mon.attack = calcStat(sp.baseStats.attack, mon.level);
  mon.defense = calcStat(sp.baseStats.defense, mon.level);
  mon.spAttack = calcStat(sp.baseStats.spAttack, mon.level);
  mon.spDefense = calcStat(sp.baseStats.spDefense, mon.level);
  mon.speed = calcStat(sp.baseStats.speed, mon.level);
}

export function stageMultiplier(stage) {
  const clamped = Math.max(-6, Math.min(6, stage || 0));
  return clamped >= 0 ? (2 + clamped) / 2 : 2 / (2 - clamped);
}

export function renderTextHpBar(current, max, width = 12) {
  const ratio = max > 0 ? Math.max(0, Math.min(1, current / max)) : 0;
  const filled = Math.round(ratio * width);
  const empty = width - filled;
  const cls = ratio > 0.5 ? "hp-good" : ratio > 0.2 ? "hp-warn" : "hp-low";
  return {
    bar: `[${"█".repeat(filled)}${"░".repeat(empty)}]`,
    text: `${current}/${max}`,
    cls
  };
}

export function applyExpAndGrowth(db, mon, gainedExp, logs, pendingMovesQueue = null) {
  mon.exp += gainedExp;
  logs.push({ text: `${mon.name} gained ${gainedExp} EXP.`, kind: "system" });

  while (mon.level < 100 && mon.exp >= expForLevel(mon.level + 1)) {
    mon.level += 1;
    recalculateStats(db, mon);
    logs.push({ text: `${mon.name} grew to Lv. ${mon.level}!`, kind: "important" });

    // Learn any moves at this exact level
    const sp = db.pokemon[mon.speciesId];
    for (const entry of sp.learnset) {
      if (entry.level === mon.level && !mon.moves.some((m) => m.moveId === entry.moveId)) {
        const moveData = db.moves[entry.moveId];
        if (!moveData) continue;
        const slot = { moveId: moveData.id, currentPp: moveData.maxPp, maxPp: moveData.maxPp };
        if (mon.moves.length < 4) {
          mon.moves.push(slot);
          logs.push({ text: `${mon.name} learned ${moveData.name}!`, kind: "important" });
        } else if (pendingMovesQueue) {
          const alreadyQueued = pendingMovesQueue.some(
            (q) => q.partyUid === mon.uid && q.moveId === moveData.id
          );
          if (!alreadyQueued) {
            pendingMovesQueue.push({
              partyUid: mon.uid,
              pokemonName: mon.name,
              moveId: moveData.id
            });
            logs.push({ text: `${mon.name} wants to learn ${moveData.name}!`, kind: "important" });
          }
        } else {
          // Fallback only if called without a queue (e.g., headless)
          let replaceIdx = mon.moves.findIndex((s) => (db.moves[s.moveId]?.power || 0) === 0);
          if (replaceIdx === -1) replaceIdx = 0;
          const forgotten = db.moves[mon.moves[replaceIdx].moveId]?.name || mon.moves[replaceIdx].moveId;
          mon.moves.splice(replaceIdx, 1);
          mon.moves.push(slot);
          logs.push({
            text: `${mon.name} forgot ${forgotten} and learned ${moveData.name}!`,
            kind: "important"
          });
        }
      }
    }

    // Check level-up evolution
    const evo = sp.evolutions.find((e) => e.trigger === "level-up" && e.minLevel && mon.level >= e.minLevel);
    if (evo && db.pokemon[evo.targetSpeciesId]) {
      evolvePokemon(db, mon, evo.targetSpeciesId, logs);
    }
  }
}

export function evolvePokemon(db, mon, targetSpeciesId, logs) {
  const oldName = mon.name;
  const newSp = db.pokemon[targetSpeciesId];
  if (!newSp) return false;
  mon.speciesId = newSp.id;
  mon.name = newSp.name;
  recalculateStats(db, mon);
  logs.push({ text: `What? ${oldName} is evolving!`, kind: "important" });
  logs.push({ text: `Congratulations! Your ${oldName} evolved into ${newSp.name}!`, kind: "important" });
  return true;
}

export function chooseEnemyMove(db, enemyMon, playerMon) {
  const spPlayer = db.pokemon[playerMon.speciesId];
  const usable = enemyMon.moves.filter((m) => m.currentPp > 0);
  if (!usable.length) return { moveId: "struggle", currentPp: 1, maxPp: 1 };

  let best = usable[0];
  let bestScore = -1;
  for (const slot of usable) {
    const m = db.moves[slot.moveId];
    if (!m) continue;
    let score = 20 + Math.random() * 20;
    if (m.category !== "status" && m.power > 0) {
      const eff = getTypeEffectiveness(m.type, spPlayer.types);
      score = m.power * eff + Math.random() * 15;
    } else if (m.statusEffect !== "none" && playerMon.status === "none") {
      score = 45 + Math.random() * 15;
    }
    if (score > bestScore) {
      bestScore = score;
      best = slot;
    }
  }
  return best;
}

export function executeMove(db, attacker, defender, atkStages, defStages, moveSlot, logs, isPlayerAttacker) {
  const labelAtk = isPlayerAttacker ? attacker.name : `Foe ${attacker.name}`;
  const labelDef = isPlayerAttacker ? `Foe ${defender.name}` : defender.name;

  // Pre-move status checks
  if (attacker.status === "sleep") {
    if (attacker.sleepTurns > 0) {
      attacker.sleepTurns -= 1;
      logs.push({ text: `${labelAtk} is fast asleep.` });
      return;
    } else {
      attacker.status = "none";
      logs.push({ text: `${labelAtk} woke up!` });
    }
  }
  if (attacker.status === "freeze") {
    if (Math.random() < 0.2) {
      attacker.status = "none";
      logs.push({ text: `${labelAtk} thawed out!` });
    } else {
      logs.push({ text: `${labelAtk} is frozen solid!` });
      return;
    }
  }
  if (attacker.status === "paralysis" && Math.random() < 0.25) {
    logs.push({ text: `${labelAtk} is paralyzed! It can't move!` });
    return;
  }

  const move = db.moves[moveSlot.moveId] || db.moves["struggle"];
  if (moveSlot.currentPp > 0 && move.id !== "struggle") {
    moveSlot.currentPp -= 1;
  }

  logs.push({ text: `${labelAtk} used ${move.name}!` });

  // Accuracy check
  if (move.accuracy && move.accuracy < 100 && Math.random() * 100 > move.accuracy) {
    logs.push({ text: `${labelAtk}'s attack missed!` });
    return;
  }

  const atkSpecies = db.pokemon[attacker.speciesId];
  const defSpecies = db.pokemon[defender.speciesId];

  // Damaging move
  if (move.category !== "status" && move.power > 0) {
    const eff = getTypeEffectiveness(move.type, defSpecies.types);
    if (eff === 0) {
      logs.push({ text: `It doesn't affect ${labelDef}...` });
      return;
    }

    const isCrit = Math.random() < (move.highCrit ? 0.125 : 0.0625);
    const isPhys = move.category === "physical";
    const atkStat =
      (isPhys ? attacker.attack : attacker.spAttack) *
      stageMultiplier(isCrit && atkStages.attack < 0 ? 0 : isPhys ? atkStages.attack : 0) *
      (isPhys && attacker.status === "burn" ? 0.5 : 1);
    const defStat =
      (isPhys ? defender.defense : defender.spDefense) *
      stageMultiplier(isCrit && defStages.defense > 0 ? 0 : isPhys ? defStages.defense : 0);

    const stab = atkSpecies.types.includes(move.type) ? 1.5 : 1.0;
    const rand = 0.85 + Math.random() * 0.15;
    const baseDmg = (((2 * attacker.level) / 5 + 2) * move.power * (atkStat / Math.max(1, defStat))) / 50 + 2;
    const damage = Math.max(1, Math.floor(baseDmg * stab * eff * (isCrit ? 1.5 : 1.0) * rand));

    defender.currentHp = Math.max(0, defender.currentHp - damage);

    if (isCrit) logs.push({ text: "A critical hit!", kind: "important" });
    if (eff > 1) logs.push({ text: "It's super effective!", kind: "important" });
    else if (eff < 1) logs.push({ text: "It's not very effective..." });

    logs.push({ text: `${labelDef} took ${damage} damage (HP: ${defender.currentHp}/${defender.maxHp}).` });

    // Drain / Recoil
    if (move.drain > 0 && attacker.currentHp > 0) {
      const heal = Math.max(1, Math.floor(damage * move.drain));
      attacker.currentHp = Math.min(attacker.maxHp, attacker.currentHp + heal);
      logs.push({ text: `${labelAtk} drained ${heal} HP!` });
    } else if (move.drain < 0 && attacker.currentHp > 0) {
      const recoil = Math.max(1, Math.floor(damage * Math.abs(move.drain)));
      attacker.currentHp = Math.max(0, attacker.currentHp - recoil);
      logs.push({ text: `${labelAtk} is hit with recoil (${recoil} HP)!` });
    }
  }

  // Self healing
  if (move.healing > 0 && attacker.currentHp > 0) {
    const heal = Math.max(1, Math.floor(attacker.maxHp * move.healing));
    attacker.currentHp = Math.min(attacker.maxHp, attacker.currentHp + heal);
    logs.push({ text: `${labelAtk} restored ${heal} HP!` });
  }

  // Secondary or primary status effect
  if (
    defender.currentHp > 0 &&
    move.statusEffect !== "none" &&
    defender.status === "none" &&
    Math.random() * 100 < move.statusChance
  ) {
    defender.status = move.statusEffect;
    if (move.statusEffect === "sleep") {
      defender.sleepTurns = 1 + Math.floor(Math.random() * 3);
    }
    logs.push({ text: `${labelDef} was afflicted with ${move.statusEffect}!`, kind: "important" });
  }

  // Stat stage changes
  for (const sc of move.statChanges || []) {
    const key = sc.stat === "attack" ? "attack" : sc.stat === "defense" ? "defense" : sc.stat === "speed" ? "speed" : null;
    if (!key) continue;
    const targetStages = sc.targetsSelf ? atkStages : defStages;
    const targetLabel = sc.targetsSelf ? labelAtk : labelDef;
    const nextVal = Math.max(-6, Math.min(6, (targetStages[key] || 0) + sc.stages));
    targetStages[key] = nextVal;
    const dir = sc.stages > 0 ? "rose" : "fell";
    logs.push({ text: `${targetLabel}'s ${key} ${dir}!` });
  }
}

export function applyEndOfTurnStatus(mon, label, logs) {
  if (mon.currentHp <= 0) return;
  if (mon.status === "burn" || mon.status === "poison") {
    const dmg = Math.max(1, Math.floor(mon.maxHp / 8));
    mon.currentHp = Math.max(0, mon.currentHp - dmg);
    const reason = mon.status === "burn" ? "its burn" : "poison";
    logs.push({ text: `${label} is hurt by ${reason} (-${dmg} HP).`, kind: "danger" });
  }
}

export function attemptCatch(db, wildMon, ballId) {
  const item = ITEMS[ballId];
  if (!item || !item.catchMultiplier) return { caught: false, shakes: 0 };
  if (ballId === "master-ball") return { caught: true, shakes: 3 };

  const sp = db.pokemon[wildMon.speciesId];
  const statusBonus =
    wildMon.status === "sleep" || wildMon.status === "freeze"
      ? 2.0
      : wildMon.status !== "none"
      ? 1.5
      : 1.0;

  const hpFactor = (3 * wildMon.maxHp - 2 * wildMon.currentHp) / (3 * wildMon.maxHp);
  const catchValue = hpFactor * (sp.catchRate || 45) * item.catchMultiplier * statusBonus;
  const probability = Math.min(0.98, Math.max(0.05, catchValue / 255));

  if (Math.random() < probability) {
    return { caught: true, shakes: 3 };
  }
  const shakes = Math.min(3, Math.floor(probability * 3.5));
  return { caught: false, shakes };
}

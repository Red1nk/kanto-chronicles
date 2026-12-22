import { ITEMS, BADGES, getBadgeRankInfo } from "./items.js";
import {
  createPokemonInstance,
  recalculateStats,
  applyExpAndGrowth,
  evolvePokemon,
  chooseEnemyMove,
  executeMove,
  applyEndOfTurnStatus,
  attemptCatch,
  stageMultiplier
} from "./battle.js";

const NON_BATTLER_DECLINES = {
  talk_mom: "Oh sweetheart, I'm not much of a battler—I'll leave the Pokémon battles to you! Just remember to rest whenever you're tired.",
  talk_daisy: "Hehe, I prefer tea and Town Maps over battling! Save your energy for my little brother Blue!",
  two_island_father: "I'm far too worried about Lostelle to battle right now—please check Berry Forest on Three Island!",
  talk_homeowner: "My Pokémon are still shaken up from Team Rocket's break-in! Please stop that Grunt in the backyard!",
  safari_warden_teeth: "Hefoo... my teeth! Once I can speak properly again, maybe—not right now!"
};

const SPECIAL_NPC_TEAMS = {
  talk_oak_before_parcel: {
    name: "Professor Oak",
    intro: "Oho! Challenging me already?! Very well—I still keep my old championship squad sharp. I won't hold back!",
    after_text: "Magnificent!! Truly magnificent! Your bond with your Pokémon surpasses even my prime! That was the finest battle I've had in decades!",
    prizeMoney: 10000,
    team: [
      { species: "tauros", level: 66, moves: ["body-slam", "hyper-beam", "earthquake", "blizzard"] },
      { species: "exeggutor", level: 67, moves: ["psychic", "giga-drain", "sleep-powder", "solar-beam"] },
      { species: "arcanine", level: 68, moves: ["fire-blast", "body-slam", "dig", "take-down"] },
      { species: "gyarados", level: 68, moves: ["hydro-pump", "hyper-beam", "blizzard", "bite"] },
      { species: "alakazam", level: 69, moves: ["psychic", "recover", "thunder-wave", "seismic-toss"] },
      { species: "nidoking", level: 72, moves: ["earthquake", "sludge-bomb", "ice-beam", "thunderbolt"] }
    ]
  },
  talk_oak_general: {
    name: "Professor Oak",
    intro: "Oho! You want to test your mettle against my full team? Splendid—Tauros, Nidoking, and the rest have been itching for a real challenge!",
    after_text: "Magnificent!! Truly magnificent! You defeated my Nidoking and my entire championship squad! Kanto's future is in extraordinary hands!",
    prizeMoney: 10000,
    team: [
      { species: "tauros", level: 66, moves: ["body-slam", "hyper-beam", "earthquake", "blizzard"] },
      { species: "exeggutor", level: 67, moves: ["psychic", "giga-drain", "sleep-powder", "solar-beam"] },
      { species: "arcanine", level: 68, moves: ["fire-blast", "body-slam", "dig", "take-down"] },
      { species: "gyarados", level: 68, moves: ["hydro-pump", "hyper-beam", "blizzard", "bite"] },
      { species: "alakazam", level: 69, moves: ["psychic", "recover", "thunder-wave", "seismic-toss"] },
      { species: "nidoking", level: 72, moves: ["earthquake", "sludge-bomb", "ice-beam", "thunderbolt"] }
    ]
  }
};

const SKIP_ASK_BATTLE_IDS = new Set([
  "choose_starter",
  "deliver_oaks_parcel",
  "choose_fossil",
  "choose_hitmon",
  "cinnabar_quiz_machine",
  "help_bill",
  "help_captain",
  "rescue_mr_fuji",
  "magikarp_salesman",
  "oaks_aide_flash",
  "celadon_tea_lady"
]);

const REGION_NPC_POOLS = [
  { match: /pallet|route 1|viridian/i, minLv: 4, maxLv: 8, count: 1, pool: ["pidgey", "rattata", "caterpie", "nidoran-m", "nidoran-f", "spearow", "pikachu"] },
  { match: /pewter|mt\. moon|route 3|route 2/i, minLv: 10, maxLv: 14, count: 2, pool: ["geodude", "sandshrew", "jigglypuff", "clefairy", "zubat", "mankey"] },
  { match: /cerulean|route 4|route 24|route 25/i, minLv: 16, maxLv: 20, count: 2, pool: ["psyduck", "oddish", "bellsprout", "abra", "horsea", "staryu", "pidgeotto"] },
  { match: /vermilion|s\.s\. anne|rock tunnel|route 5|route 6|route 9|route 10|route 11/i, minLv: 20, maxLv: 25, count: 2, pool: ["pikachu", "voltorb", "machop", "drowzee", "growlithe", "diglett", "magnemite"] },
  { match: /lavender|celadon|rocket hideout|route 7|route 8/i, minLv: 26, maxLv: 32, count: 2, pool: ["vulpix", "gloom", "meowth", "gastly", "cubone", "eevee", "poliwhirl", "kadabra"] },
  { match: /saffron|silph|fuchsia|safari|cycling|route 12|route 13|route 16/i, minLv: 34, maxLv: 40, count: 3, pool: ["hypno", "machoke", "venomoth", "weezing", "scyther", "dodrio", "haunter", "golduck"] },
  { match: /cinnabar|seafoam|victory|indigo|route 19|route 23/i, minLv: 42, maxLv: 50, count: 3, pool: ["rapidash", "arcanine", "dewgong", "magmar", "electabuzz", "rhydon", "alakazam", "lapras"] },
  { match: /sevii|island|berry|cerulean cave/i, minLv: 46, maxLv: 56, count: 3, pool: ["rapidash", "fearow", "machamp", "gengar", "dragonair", "lapras", "snorlax", "rhydon"] }
];

const GYM_LEADER_META = {
  gym_brock: {
    badgeId: "boulder-badge",
    reinforcements: ["rhyhorn", "kabutops", "omastar", "aerodactyl", "golem"]
  },
  gym_misty: {
    badgeId: "cascade-badge",
    reinforcements: ["golduck", "seadra", "gyarados", "lapras", "vaporeon"]
  },
  gym_surge: {
    badgeId: "thunder-badge",
    reinforcements: ["magneton", "electabuzz", "jolteon", "electrode"]
  },
  gym_erika: {
    badgeId: "rainbow-badge",
    reinforcements: ["exeggutor", "venusaur", "parasect"]
  },
  gym_koga: {
    badgeId: "soul-badge",
    reinforcements: ["venomoth", "nidoking", "tentacruel"]
  },
  gym_sabrina: {
    badgeId: "marsh-badge",
    reinforcements: ["hypno", "slowbro", "jynx"]
  },
  gym_blaine: {
    badgeId: "volcano-badge",
    reinforcements: ["magmar", "ninetales", "flareon", "charizard"]
  },
  gym_giovanni: {
    badgeId: "earth-badge",
    reinforcements: ["rhydon", "kangaskhan", "persian"]
  }
};

const SAVE_KEY = "kanto_chronicles_save_v1";
const MODS_KEY = "kanto_chronicles_mods_v1";

const HM_BADGE_REQ = {
  cut: "cascade-badge",
  fly: "thunder-badge",
  surf: "soul-badge",
  strength: "rainbow-badge",
  flash: "boulder-badge"
};

const HM_ITEM_ID = {
  cut: "hm01-cut",
  fly: "hm02-fly",
  surf: "hm03-surf",
  strength: "hm04-strength",
  flash: "hm05-flash"
};

export function createInitialState() {
  return {
    version: "1.0.0",
    playerName: "Red",
    rivalName: "Blue",
    starterId: null,
    currentRoomId: "pallet_bedroom",
    respawnRoomId: "pallet_house_1f",
    money: 3000,
    coins: 0,
    party: [],
    pcBox: [],
    bag: { "fishing-rod": 1 },
    badges: [],
    badgeRanks: {},
    flags: {},
    defeatedTrainers: {},
    trainerWins: {},
    visitedRooms: ["pallet_bedroom"],
    pokedexSeen: [],
    pokedexCaught: [],
    log: [
      {
        text: "Today is the day you finally set out as a Pokémon Trainer. Professor Oak next door invited both you and his grandson Blue to his lab to receive your very first Pokémon.",
        kind: "system"
      }
    ],
    activeDialogue: null,
    activeBattle: null,
    activeShop: null,
    activePc: false,
    activeFly: false,
    activeSlots: false,
    lastSlotResult: null,
    expShareEnabled: true,
    pendingMoveLearns: []
  };
}

export class GameEngine {
  constructor() {
    this.db = null;
    this.rooms = {};
    this.loadedActs = [];
    this.state = createInitialState();
    this.listeners = new Set();
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit() {
    this.saveToStorage();
    for (const fn of this.listeners) fn(this.state);
  }

  async init() {
    const dbRes = await fetch("./data/pokemon_data.json");
    this.db = await dbRes.json();

    await this.loadAllActs();
    this.loadFromStorage();

    // Ensure current room exists
    if (!this.rooms[this.state.currentRoomId]) {
      const firstId = Object.keys(this.rooms)[0] || "pallet_bedroom";
      this.state.currentRoomId = firstId;
    }

    this.emit();
  }

  async loadAllActs() {
    this.rooms = {};
    this.loadedActs = [];
    const actFiles = [
      "./data/kanto_act1.json",
      "./data/kanto_act2.json",
      "./data/kanto_act3.json",
      "./data/kanto_act4.json",
      "./data/kanto_act5.json"
    ];

    for (const file of actFiles) {
      try {
        const res = await fetch(file);
        if (!res.ok) continue;
        const data = await res.json();
        this.registerAct(data, file);
      } catch {
        // Act not generated yet; skip cleanly
      }
    }

    // Load any custom user mods saved in localStorage
    try {
      const rawMods = localStorage.getItem(MODS_KEY);
      if (rawMods) {
        const mods = JSON.parse(rawMods);
        for (const mod of mods) {
          this.registerAct(mod, mod.actId || "custom-mod");
        }
      }
    } catch {
      // Ignore malformed mod cache
    }
  }

  registerAct(actJson, sourceLabel) {
    if (!actJson || !actJson.rooms) return;
    for (const [id, room] of Object.entries(actJson.rooms)) {
      this.rooms[id] = { ...room, id };
    }
    this.loadedActs.push({
      id: actJson.actId || sourceLabel,
      title: actJson.title || sourceLabel,
      roomCount: Object.keys(actJson.rooms).length
    });
  }

  saveToStorage() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.state));
    } catch {
      // Storage full or unavailable
    }
  }

  loadFromStorage() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.currentRoomId) {
        this.state = { ...createInitialState(), ...parsed };
        if (!this.state.bag["fishing-rod"]) {
          this.state.bag["fishing-rod"] = 1;
        }
        // Migrate legacy boolean defeatedTrainers & badges to numeric win counts & badgeRanks
        if (!this.state.trainerWins) this.state.trainerWins = {};
        for (const [tid, done] of Object.entries(this.state.defeatedTrainers || {})) {
          if (done && !this.state.trainerWins[tid]) this.state.trainerWins[tid] = 1;
        }
        if (!this.state.badgeRanks) this.state.badgeRanks = {};
        for (const bId of this.state.badges || []) {
          if (!this.state.badgeRanks[bId]) this.state.badgeRanks[bId] = 1;
        }
      }
    } catch {
      // Fall back to fresh state
    }
  }

  resetGame() {
    this.state = createInitialState();
    localStorage.removeItem(SAVE_KEY);
    this.emit();
  }

  exportSaveJson() {
    return JSON.stringify(this.state, null, 2);
  }

  importJsonPayload(rawText) {
    const parsed = JSON.parse(rawText);
    // Support importing either a full save file OR a custom Act/Mod chapter
    if (parsed.rooms && typeof parsed.rooms === "object") {
      this.registerAct(parsed, parsed.actId || "imported-mod");
      const existing = JSON.parse(localStorage.getItem(MODS_KEY) || "[]");
      const filtered = existing.filter((m) => m.actId !== parsed.actId);
      filtered.push(parsed);
      localStorage.setItem(MODS_KEY, JSON.stringify(filtered));
      this.addLog(`Loaded custom story chapter "${parsed.title || parsed.actId}" (${Object.keys(parsed.rooms).length} rooms).`, "important");
      this.emit();
      return { type: "mod", count: Object.keys(parsed.rooms).length };
    }
    if (parsed.currentRoomId && Array.isArray(parsed.party)) {
      this.state = { ...createInitialState(), ...parsed };
      this.addLog("Save file imported successfully.", "important");
      this.emit();
      return { type: "save" };
    }
    throw new Error("JSON must be either a Kanto Save File or a story Act with a 'rooms' object.");
  }

  getCurrentRoom() {
    return this.rooms[this.state.currentRoomId] || null;
  }

  addLog(text, kind = "normal") {
    this.state.log.push({ text, kind });
    if (this.state.log.length > 80) {
      this.state.log = this.state.log.slice(-80);
    }
  }

  hasItem(itemId) {
    return (this.state.bag[itemId] || 0) > 0;
  }

  hasBadge(badgeId) {
    return this.state.badges.includes(badgeId);
  }

  canUseHm(hmName) {
    const reqBadge = HM_BADGE_REQ[hmName];
    const hmItem = HM_ITEM_ID[hmName];
    if (reqBadge && !this.hasBadge(reqBadge)) return false;
    if (this.hasItem(hmItem)) return true;
    return this.state.party.some((p) => p.moves.some((m) => m.moveId === hmName));
  }

  checkConditions(obj) {
    if (!obj) return true;
    const reqFlags = Array.isArray(obj.requires_flag)
      ? obj.requires_flag
      : obj.requires_flag
      ? [obj.requires_flag]
      : [];
    for (const f of reqFlags) {
      if (!this.state.flags[f]) return false;
    }

    const missFlags = Array.isArray(obj.requires_flag_missing)
      ? obj.requires_flag_missing
      : obj.requires_flag_missing
      ? [obj.requires_flag_missing]
      : [];
    for (const f of missFlags) {
      if (this.state.flags[f]) return false;
    }

    const reqItems = Array.isArray(obj.requires_item)
      ? obj.requires_item
      : obj.requires_item
      ? [obj.requires_item]
      : [];
    for (const item of reqItems) {
      if (!this.hasItem(item)) return false;
    }

    const reqBadges = Array.isArray(obj.requires_badge)
      ? obj.requires_badge
      : obj.requires_badge
      ? [obj.requires_badge]
      : [];
    for (const b of reqBadges) {
      if (!this.hasBadge(b)) return false;
    }

    if (obj.requires_hm && !this.canUseHm(obj.requires_hm)) {
      return false;
    }

    return true;
  }

  resolveRivalSpecies(token) {
    const starter = this.state.starterId || "charmander";
    const map = {
      rival_starter_1: starter === "bulbasaur" ? "charmander" : starter === "charmander" ? "squirtle" : "bulbasaur",
      rival_starter_2: starter === "bulbasaur" ? "charmeleon" : starter === "charmander" ? "wartortle" : "ivysaur",
      rival_starter_3: starter === "bulbasaur" ? "charizard" : starter === "charmander" ? "blastoise" : "venusaur"
    };
    return map[token] || token;
  }

  addItem(itemId, qty = 1) {
    this.state.bag[itemId] = (this.state.bag[itemId] || 0) + qty;
    const item = ITEMS[itemId];
    this.addLog(`Obtained ${qty > 1 ? `${qty}x ` : ""}${item ? item.name : itemId}.`, "important");
  }

  removeItem(itemId, qty = 1) {
    const cur = this.state.bag[itemId] || 0;
    const next = cur - qty;
    if (next <= 0) delete this.state.bag[itemId];
    else this.state.bag[itemId] = next;
  }

  registerPokedexSeen(speciesId, targetLogs = null) {
    const sp = this.db?.pokemon?.[speciesId];
    if (!sp) return false;
    if (!this.state.pokedexSeen.includes(speciesId)) {
      this.state.pokedexSeen.push(speciesId);
      const num = String(sp.dexNumber).padStart(3, "0");
      const msg = `Pokédex entry registered: #${num} ${sp.name} (${sp.types.join(" / ")})!`;
      if (targetLogs) targetLogs.push({ text: msg, kind: "system" });
      else this.addLog(msg, "system");
      return true;
    }
    return false;
  }

  givePokemon(speciesId, level) {
    const resolved = this.resolveRivalSpecies(speciesId);
    const mon = createPokemonInstance(this.db, resolved, level);
    this.registerPokedexSeen(resolved);
    if (!this.state.pokedexCaught.includes(resolved)) this.state.pokedexCaught.push(resolved);

    if (this.state.party.length < 6) {
      this.state.party.push(mon);
      this.addLog(`${mon.name} (Lv. ${level}) joined your party!`, "important");
    } else {
      this.state.pcBox.push(mon);
      this.addLog(`Your party is full! ${mon.name} (Lv. ${level}) was sent to Bill's PC.`, "system");
    }
    return mon;
  }

  healParty(silent = false) {
    for (const mon of this.state.party) {
      mon.currentHp = mon.maxHp;
      mon.status = "none";
      mon.sleepTurns = 0;
      for (const m of mon.moves) {
        m.currentPp = m.maxPp;
      }
    }
    if (!silent) {
      this.addLog("Your Pokémon have been restored to full health and PP.", "important");
    }
  }

  applyEffects(eff) {
    if (!eff) return;

    if (eff.set_flag) {
      const list = Array.isArray(eff.set_flag) ? eff.set_flag : [eff.set_flag];
      for (const f of list) this.state.flags[f] = true;
    }
    if (eff.clear_flag) {
      const list = Array.isArray(eff.clear_flag) ? eff.clear_flag : [eff.clear_flag];
      for (const f of list) delete this.state.flags[f];
    }
    if (eff.set_starter) {
      this.state.starterId = eff.set_starter;
    }
    // Log narrative prose FIRST so rewards appear after the action description
    if (eff.log) {
      this.addLog(eff.log, eff.logKind || "normal");
    }
    if (eff.take_item) {
      const items = Array.isArray(eff.take_item) ? eff.take_item : [eff.take_item];
      for (const entry of items) {
        if (typeof entry === "string") this.removeItem(entry, 1);
        else this.removeItem(entry.id, entry.qty || 1);
      }
    }
    if (eff.give_pokemon) {
      this.givePokemon(eff.give_pokemon.species, eff.give_pokemon.level || 5);
    }
    if (eff.give_item) {
      const items = Array.isArray(eff.give_item) ? eff.give_item : [eff.give_item];
      for (const entry of items) {
        if (typeof entry === "string") this.addItem(entry, 1);
        else this.addItem(entry.id, entry.qty || 1);
      }
    }
    if (eff.give_badge) {
      if (!this.state.badges.includes(eff.give_badge)) {
        this.state.badges.push(eff.give_badge);
        const b = BADGES[eff.give_badge];
        this.addLog(`You received the ${b ? b.name : eff.give_badge}!`, "important");
      }
    }
    if (eff.give_money) {
      this.state.money += eff.give_money;
      this.addLog(
        eff.give_money >= 0 ? `Received ₽${eff.give_money}.` : `Paid ₽${Math.abs(eff.give_money)}.`,
        "important"
      );
    }
    if (eff.heal_party) {
      this.healParty();
    }
    if (eff.teleport) {
      this.moveToRoom(eff.teleport, true);
    }
    if (eff.start_battle) {
      this.startBattle(eff.start_battle);
    }
    if (eff.open_dialogue) {
      this.state.activeDialogue = eff.open_dialogue;
    }
  }

  moveToRoom(targetId, skipExitCheck = false) {
    if (this.state.activeBattle) return;
    this.state.activeShop = null;
    this.state.activeDialogue = null;
    this.state.activePc = false;
    this.state.activeFly = false;
    this.state.activeSlots = false;

    if (!skipExitCheck) {
      const cur = this.getCurrentRoom();
      const exitObj = (cur?.exits || []).find((e) => e.target === targetId);
      if (!exitObj) return;
      if (!this.checkConditions(exitObj)) {
        this.addLog(exitObj.blocked_text || "The path ahead is currently blocked.", "system");
        this.emit();
        return;
      }
    }

    const nextRoom = this.rooms[targetId];
    if (!nextRoom) {
      this.addLog("This path leads into an unloaded chapter of Kanto. Load the next Act JSON to continue.", "system");
      this.emit();
      return;
    }

    this.state.currentRoomId = targetId;
    if (!this.state.visitedRooms.includes(targetId)) {
      this.state.visitedRooms.push(targetId);
    }
    if (nextRoom.pokecenter || nextRoom.respawn) {
      this.state.respawnRoomId = targetId;
    }

    // Check if an on_enter trigger immediately teleports us (e.g., Oak's Route 1 ambush)
    const teleportTrigger = (nextRoom.on_enter || []).find(
      (t) => t.teleport && this.checkConditions(t)
    );
    if (teleportTrigger) {
      this.applyEffects(teleportTrigger);
      this.emit();
      return;
    }

    // Keep log crisp: on normal travel start fresh for the new room; on story teleport preserve the trigger text
    if (skipExitCheck) {
      this.addLog(`Entered ${nextRoom.name}.`, "system");
    } else {
      this.state.log = [{ text: `Entered ${nextRoom.name}.`, kind: "system" }];
    }

    // Fire remaining conditional on_enter events
    for (const trigger of nextRoom.on_enter || []) {
      if (this.checkConditions(trigger)) {
        this.applyEffects(trigger);
        if (this.state.activeBattle || this.state.activeDialogue || this.state.currentRoomId !== targetId) {
          break;
        }
      }
    }

    this.emit();
  }

  isTalkableNpcAction(act) {
    if (!act || SKIP_ASK_BATTLE_IDS.has(act.id)) return false;
    if (act.type === "trainer") return false;
    if (act.type === "dialogue") return true;
    if (act.subtitle === "NPC") return true;
    return /^(talk to|chat with|speak with)/i.test(act.label || "");
  }

  buildNpcBattleConfig(actionId, speakerName) {
    if (SPECIAL_NPC_TEAMS[actionId]) {
      const s = SPECIAL_NPC_TEAMS[actionId];
      return {
        id: `npc_special_${actionId}_${Date.now()}`,
        ...s
      };
    }
    const room = this.getCurrentRoom();
    const regionKey = `${room?.region || ""} ${room?.name || ""}`;
    const tier = REGION_NPC_POOLS.find((t) => t.match.test(regionKey)) || REGION_NPC_POOLS[0];
    const team = [];
    const used = new Set();
    for (let i = 0; i < tier.count; i++) {
      let pick = tier.pool[Math.floor(Math.random() * tier.pool.length)];
      if (used.has(pick)) {
        pick = tier.pool[(i + Math.floor(Math.random() * tier.pool.length)) % tier.pool.length];
      }
      used.add(pick);
      const level = tier.minLv + Math.floor(Math.random() * (tier.maxLv - tier.minLv + 1));
      team.push({ species: pick, level });
    }
    const maxLv = Math.max(...team.map((t) => t.level));
    return {
      id: `npc_spar_${actionId}_${Date.now()}`,
      name: speakerName || "Local Trainer",
      intro: "You want a friendly Pokémon battle? Sure thing—let's see what your team can do!",
      after_text: "Whoa, great match! Your Pokémon are really well trained—come spar again anytime!",
      prizeMoney: maxLv * 24,
      team
    };
  }

  attachNpcBattleChoice(actionId, dlg) {
    if (!dlg || SKIP_ASK_BATTLE_IDS.has(actionId)) return dlg;
    const hasAsk = (dlg.choices || []).some((c) => c._npcBattleOption);
    if (hasAsk) return dlg;
    const decline = NON_BATTLER_DECLINES[actionId];
    const battleChoice = decline
      ? { label: "Ask to battle", _npcBattleOption: true, reply: decline }
      : {
          label: "Ask to battle",
          _npcBattleOption: true,
          _startNpcSpar: { actionId, speaker: dlg.speaker }
        };
    return {
      ...dlg,
      choices: [...(dlg.choices || []), battleChoice]
    };
  }

  evolveSpeciesForLevel(speciesId, targetLevel) {
    let cur = speciesId;
    for (let step = 0; step < 3; step++) {
      const sp = this.db?.pokemon?.[cur];
      if (!sp) break;
      const lvlEvo = (sp.evolutions || []).find(
        (e) => e.trigger === "level-up" && e.minLevel && targetLevel >= e.minLevel
      );
      if (lvlEvo && this.db.pokemon[lvlEvo.targetSpeciesId]) {
        cur = lvlEvo.targetSpeciesId;
        continue;
      }
      // Also evolve stone-based forms once rematch levels get high (>= 40)
      if (targetLevel >= 40) {
        const stoneEvo = (sp.evolutions || []).find(
          (e) => e.trigger === "use-item" && this.db.pokemon[e.targetSpeciesId]
        );
        if (stoneEvo) {
          cur = stoneEvo.targetSpeciesId;
          continue;
        }
      }
      break;
    }
    return cur;
  }

  buildScaledTrainerConfig(baseTrainer) {
    const wins = this.state.trainerWins?.[baseTrainer.id] || (this.state.defeatedTrainers?.[baseTrainer.id] ? 1 : 0);
    if (wins === 0) return baseTrainer;

    const gymMeta = GYM_LEADER_META[baseTrainer.id];
    if (gymMeta) {
      const nextRank = Math.min(10, wins + 1);
      const rankInfo = getBadgeRankInfo(nextRank);
      const rankSteps = nextRank - 1; // 1..9
      const baseMax = Math.max(...baseTrainer.team.map((m) => m.level));
      // Smoothly scale from original level up toward Lv. 95-100 by Rank X
      const levelBump = Math.round((rankSteps / 9) * Math.max(28, 98 - baseMax));

      const scaledTeam = baseTrainer.team.map((slot) => {
        const lv = Math.min(100, slot.level + levelBump);
        const sp = this.evolveSpeciesForLevel(this.resolveRivalSpecies(slot.species), lv);
        return { species: sp, level: lv };
      });

      // Add signature reinforcements at higher ranks (up to 6 Pokémon)
      const desiredSize = Math.min(6, baseTrainer.team.length + Math.floor(nextRank / 2));
      let rIdx = 0;
      while (scaledTeam.length < desiredSize && rIdx < gymMeta.reinforcements.length) {
        const refSp = gymMeta.reinforcements[rIdx++];
        if (!scaledTeam.some((m) => m.species === refSp)) {
          const lv = Math.min(100, baseMax + levelBump);
          scaledTeam.push({ species: refSp, level: lv });
        }
      }

      return {
        ...baseTrainer,
        gymRankChallenge: nextRank,
        gymBadgeId: gymMeta.badgeId,
        name: `${baseTrainer.name} (Rank ${rankInfo.roman})`,
        intro: `Back for a Rank ${rankInfo.roman} (${rankInfo.title}) Badge challenge? My team has trained relentlessly—show me your strength!`,
        after_text: `Unbelievable! You conquered my Rank ${rankInfo.roman} (${rankInfo.title}) squad! Your ${BADGES[gymMeta.badgeId]?.name} shines brighter than ever!`,
        prizeMoney: Math.round((baseTrainer.prizeMoney || 1500) * (1 + rankSteps * 0.45)),
        team: scaledTeam,
        // Don't re-grant one-time TM/story flags on rematches
        win_effects: null
      };
    }

    // Standard repeatable trainer rematch scaling (+4 levels per prior win, up to Lv. 100)
    const levelBump = Math.min(60, wins * 4);
    const scaledTeam = baseTrainer.team.map((slot) => {
      const lv = Math.min(100, slot.level + levelBump);
      const sp = this.evolveSpeciesForLevel(this.resolveRivalSpecies(slot.species), lv);
      return { species: sp, level: lv };
    });

    return {
      ...baseTrainer,
      intro: `Ready for rematch #${wins + 1}? My Pokémon have been training hard since last time!`,
      after_text: `Still too strong! I'll keep training for our next rematch!`,
      prizeMoney: Math.round((baseTrainer.prizeMoney || 200) * (1 + wins * 0.35)),
      team: scaledTeam,
      win_effects: null
    };
  }

  triggerRoomAction(actionId) {
    if (this.state.activeBattle) return;
    const room = this.getCurrentRoom();
    const act = (room?.actions || []).find((a) => a.id === actionId);
    if (!act) return;

    if (!this.checkConditions(act)) {
      this.addLog(act.blocked_text || "You cannot do that right now.", "system");
      this.emit();
      return;
    }

    if (act.type === "dialogue" && act.dialogue) {
      this.state.activeDialogue = this.attachNpcBattleChoice(act.id, act.dialogue);
      this.emit();
      return;
    }

    if (act.type === "trainer" && act.trainer) {
      const scaled = this.buildScaledTrainerConfig(act.trainer);
      this.startBattle(scaled);
      this.emit();
      return;
    }

    // Turn plain log-only NPCs ("Talk to ...", subtitle: "NPC") into interactive dialogues with an optional "Ask to battle" choice!
    if (this.isTalkableNpcAction(act) && act.log && !act.give_item && !act.give_pokemon && !act.set_flag) {
      const colonIdx = act.log.indexOf(":");
      const speaker = colonIdx > 0 && colonIdx < 32 ? act.log.slice(0, colonIdx).trim() : act.label.replace(/^(Talk to|Chat with|Speak with)\s+(the\s+)?/i, "");
      const body = colonIdx > 0 && colonIdx < 32 ? act.log.slice(colonIdx + 1).trim().replace(/^["']|["']$/g, "") : act.log;
      this.state.activeDialogue = this.attachNpcBattleChoice(act.id, {
        speaker,
        text: body,
        choices: [{ label: "Say goodbye", reply: "Take care out there!" }]
      });
      this.emit();
      return;
    }

    this.applyEffects(act);
    this.emit();
  }

  chooseDialogueOption(choiceIndex) {
    const dlg = this.state.activeDialogue;
    if (!dlg) return;
    const visibleChoices = (dlg.choices || []).filter((c) => this.checkConditions(c));
    const choice = visibleChoices[choiceIndex];
    if (!choice) return;

    this.state.activeDialogue = null;
    if (choice._startNpcSpar) {
      if (!this.state.party.some((p) => p.currentHp > 0)) {
        this.addLog(`${dlg.speaker}: "Looks like you don't have a healthy Pokémon right now—come back once you're ready to battle!"`, "system");
        this.emit();
        return;
      }
      const cfg = this.buildNpcBattleConfig(choice._startNpcSpar.actionId, choice._startNpcSpar.speaker);
      this.startBattle(cfg);
      this.emit();
      return;
    }
    if (choice.reply) {
      this.addLog(`${dlg.speaker}: "${choice.reply}"`);
    }
    this.applyEffects(choice);
    if (choice.next) {
      this.state.activeDialogue = choice.next;
    }
    this.emit();
  }

  closeDialogue() {
    this.state.activeDialogue = null;
    this.emit();
  }

  searchTallGrass() {
    if (this.state.activeBattle) return;
    const room = this.getCurrentRoom();
    const table = room?.wild_encounters || [];
    if (!table.length) return;
    if (!this.state.party.some((p) => p.currentHp > 0)) {
      this.addLog("You have no healthy Pokémon! Visit a Pokémon Center first.", "danger");
      this.emit();
      return;
    }

    const totalWeight = table.reduce((sum, e) => sum + (e.weight || 10), 0);
    let roll = Math.random() * totalWeight;
    let chosen = table[0];
    for (const entry of table) {
      roll -= entry.weight || 10;
      if (roll <= 0) {
        chosen = entry;
        break;
      }
    }

    const minLv = chosen.minLevel || chosen.level || 3;
    const maxLv = chosen.maxLevel || chosen.level || minLv;
    const level = minLv + Math.floor(Math.random() * (maxLv - minLv + 1));
    const mon = createPokemonInstance(this.db, chosen.species, level);

    this.startBattle({
      isWild: true,
      name: `Wild ${mon.name}`,
      team: [{ species: chosen.species, level }]
    });
    this.emit();
  }

  fishWater() {
    if (this.state.activeBattle) return;
    const room = this.getCurrentRoom();
    if (!room?.has_water && !(room?.water_encounters || []).length) return;
    if (!this.state.party.some((p) => p.currentHp > 0)) {
      this.addLog("You have no healthy Pokémon! Visit a Pokémon Center first.", "danger");
      this.emit();
      return;
    }

    const defaultPool = [
      { species: "magikarp", weight: 14 },
      { species: "poliwag", weight: 10 },
      { species: "goldeen", weight: 10 },
      { species: "tentacool", weight: 10 },
      { species: "psyduck", weight: 8 },
      { species: "krabby", weight: 8 },
      { species: "horsea", weight: 8 },
      { species: "shellder", weight: 7 },
      { species: "staryu", weight: 7 },
      { species: "slowpoke", weight: 6 },
      { species: "seel", weight: 5 },
      { species: "poliwhirl", weight: 3 },
      { species: "seadra", weight: 3 },
      { species: "kingler", weight: 3 },
      { species: "dratini", weight: 3 },
      { species: "gyarados", weight: 2 },
      { species: "lapras", weight: 2 }
    ];

    const pool = (room.water_encounters && room.water_encounters.length) ? room.water_encounters : defaultPool;
    const totalWeight = pool.reduce((sum, e) => sum + (e.weight || 10), 0);
    let roll = Math.random() * totalWeight;
    let chosen = pool[0];
    for (const entry of pool) {
      roll -= entry.weight || 10;
      if (roll <= 0) {
        chosen = entry;
        break;
      }
    }

    const leadLv = this.state.party[0]?.level || 5;
    const minLv = chosen.minLevel || Math.max(3, leadLv - 3);
    const maxLv = chosen.maxLevel || Math.min(55, Math.max(minLv + 2, leadLv + 2));
    const level = minLv + Math.floor(Math.random() * (maxLv - minLv + 1));
    const mon = createPokemonInstance(this.db, chosen.species, level);

    this.startBattle({
      isWild: true,
      name: `Wild ${mon.name}`,
      intro: `You cast your Fishing Rod into the water... Oh! A bite! You reeled in a wild ${mon.name}!`,
      team: [{ species: chosen.species, level }]
    });
    this.emit();
  }

  usePokeCenter() {
    const room = this.getCurrentRoom();
    if (!room?.pokecenter && !room?.rest_spot) return;
    if (room.pokecenter || room.respawn) {
      this.state.respawnRoomId = room.id;
    }
    this.healParty(Boolean(room.rest_log));
    if (room.rest_spot) {
      this.addLog(room.rest_log || "You take a brief rest. Your Pokémon are restored to full health and PP.", "important");
    } else {
      this.addLog("Nurse Joy: \"Thank you for waiting. We've restored your fighting Pokémon to full health!\"");
    }
    this.emit();
  }

  openSlots() {
    this.state.activeSlots = true;
    this.state.activeShop = null;
    this.state.activeDialogue = null;
    this.state.activePc = false;
    this.state.activeFly = false;
    this.emit();
  }

  closeSlots() {
    this.state.activeSlots = false;
    this.emit();
  }

  buyGameCoins(amount, cost) {
    if (this.state.money < cost) {
      this.state.lastSlotResult = { reels: ["—", "—", "—"], message: `Not enough Pokédollars! Need ₽${cost}.`, kind: "danger" };
      this.emit();
      return;
    }
    this.state.money -= cost;
    this.state.coins = (this.state.coins || 0) + amount;
    this.state.lastSlotResult = { reels: ["★", "★", "★"], message: `Bought ${amount} Coins for ₽${cost}.`, kind: "important" };
    this.emit();
  }

  spinSlots(bet = 3) {
    const coins = this.state.coins || 0;
    if (coins < bet) {
      this.state.lastSlotResult = { reels: ["—", "—", "—"], message: `You need at least ${bet} Coins to spin! Buy more at the cashier below.`, kind: "danger" };
      this.emit();
      return;
    }
    this.state.coins = coins - bet;
    const mult = Math.max(1, Math.floor(bet / 3));
    const symbols = ["7", "★", "BAR", "⚡", "●", "🍒"];
    const weights = [10, 14, 18, 20, 20, 18];
    const pick = () => {
      let r = Math.random() * 100;
      for (let i = 0; i < symbols.length; i++) {
        r -= weights[i];
        if (r <= 0) return symbols[i];
      }
      return "🍒";
    };
    const reels = [pick(), pick(), pick()];
    let payout = 0;
    let message = "No match this spin. Try again!";
    let kind = "normal";

    if (reels[0] === reels[1] && reels[1] === reels[2]) {
      if (reels[0] === "7") {
        payout = 300 * mult;
        message = `JACKPOT!! 7-7-7! You won ${payout} Coins!`;
        kind = "important";
      } else if (reels[0] === "★") {
        payout = 100 * mult;
        message = `Triple Stars! You won ${payout} Coins!`;
        kind = "important";
      } else if (reels[0] === "BAR") {
        payout = 60 * mult;
        message = `Triple BAR! You won ${payout} Coins!`;
        kind = "important";
      } else if (reels[0] === "🍒") {
        payout = 45 * mult;
        message = `Triple Cherries! You won ${payout} Coins!`;
        kind = "important";
      } else {
        payout = 30 * mult;
        message = `Three of a kind! You won ${payout} Coins!`;
        kind = "important";
      }
    } else if (reels.filter((s) => s === "🍒").length === 2) {
      payout = 12 * mult;
      message = `Double Cherries! Won ${payout} Coins!`;
      kind = "important";
    } else if (reels[0] === "🍒") {
      payout = 6 * mult;
      message = `Cherry on reel 1! Won ${payout} Coins.`;
      kind = "system";
    } else if (reels[0] === "7" && reels[1] === "7") {
      payout = 15 * mult;
      message = `Double 7s! Won ${payout} Coins!`;
      kind = "important";
    }

    this.state.coins += payout;
    this.state.lastSlotResult = { reels, message, kind };
    this.emit();
  }

  redeemGamePrize(prizeId) {
    const prizes = {
      abra: { cost: 180, type: "pokemon", species: "abra", level: 9, label: "Abra (Lv. 9)" },
      clefairy: { cost: 500, type: "pokemon", species: "clefairy", level: 12, label: "Clefairy (Lv. 12)" },
      dratini: { cost: 2800, type: "pokemon", species: "dratini", level: 18, label: "Dratini (Lv. 18)" },
      scyther: { cost: 5500, type: "pokemon", species: "scyther", level: 25, label: "Scyther (Lv. 25)" },
      porygon: { cost: 6500, type: "pokemon", species: "porygon", level: 26, label: "Porygon (Lv. 26)" },
      "rare-candy": { cost: 400, type: "item", itemId: "rare-candy", label: "Rare Candy" },
      "tm13-ice-beam": { cost: 1500, type: "item", itemId: "tm13-ice-beam", label: "TM13 Ice Beam" },
      "tm24-thunderbolt": { cost: 1500, type: "item", itemId: "tm24-thunderbolt", label: "TM24 Thunderbolt" }
    };
    const p = prizes[prizeId];
    if (!p) return;
    if ((this.state.coins || 0) < p.cost) {
      this.state.lastSlotResult = { reels: ["—", "—", "—"], message: `Not enough Coins for ${p.label} (need ${p.cost} Coins).`, kind: "danger" };
      this.emit();
      return;
    }
    this.state.coins -= p.cost;
    if (p.type === "pokemon") {
      this.givePokemon(p.species, p.level);
      this.state.lastSlotResult = { reels: ["★", "★", "★"], message: `Redeemed ${p.label} for ${p.cost} Coins!`, kind: "important" };
    } else {
      this.addItem(p.itemId, 1);
      this.state.lastSlotResult = { reels: ["★", "★", "★"], message: `Redeemed ${p.label} for ${p.cost} Coins!`, kind: "important" };
    }
    this.emit();
  }

  openShop() {
    const room = this.getCurrentRoom();
    if (!room?.pokemart) return;
    this.state.activeShop = room.pokemart;
    this.emit();
  }

  closeShop() {
    this.state.activeShop = null;
    this.emit();
  }

  buyItem(itemId) {
    const item = ITEMS[itemId];
    if (!item || item.price <= 0) return;
    if (this.state.money < item.price) {
      this.addLog("You don't have enough Pokédollars for that.", "system");
      this.emit();
      return;
    }
    this.state.money -= item.price;
    this.addItem(itemId, 1);
    this.emit();
  }

  sellItem(itemId) {
    const item = ITEMS[itemId];
    if (!item || item.price <= 0 || !this.hasItem(itemId)) return;
    const refund = Math.floor(item.price / 2);
    this.removeItem(itemId, 1);
    this.state.money += refund;
    this.addLog(`Sold ${item.name} for ₽${refund}.`, "system");
    this.emit();
  }

  // ==================== BATTLE FLOW ====================
  startBattle(config) {
    const leadIdx = this.state.party.findIndex((p) => p.currentHp > 0);
    if (leadIdx === -1) {
      this.addLog("You have no Pokémon able to battle!", "danger");
      return;
    }

    const enemyTeam = (config.team || []).map((slot) => {
      const spId = this.resolveRivalSpecies(slot.species);
      return createPokemonInstance(this.db, spId, slot.level, slot.moves || null);
    });

    const isWild = Boolean(config.isWild);
    const firstEnemy = enemyTeam[0];
    const introLogs = [];
    if (config.intro) {
      introLogs.push({
        text: isWild ? config.intro : `${config.name || "Trainer"}: "${config.intro}"`,
        kind: "normal"
      });
    }
    introLogs.push({
      text: isWild
        ? `A wild ${firstEnemy.name} (Lv. ${firstEnemy.level}) appeared!`
        : `${config.name || "Trainer"} sent out ${firstEnemy.name} (Lv. ${firstEnemy.level})!`,
      kind: "important"
    });
    // Register the encountered Pokémon in the Pokédex immediately on sight!
    this.registerPokedexSeen(firstEnemy.speciesId, introLogs);

    this.state.activeBattle = {
      isWild,
      id: config.id || null,
      trainerName: config.name || "Wild",
      afterText: config.after_text || null,
      prizeMoney: config.prizeMoney || 0,
      winEffects: config.win_effects || null,
      gymRankChallenge: config.gymRankChallenge || null,
      gymBadgeId: config.gymBadgeId || null,
      uncatchable: Boolean(config.uncatchable),
      enemyTeam,
      enemyIndex: 0,
      playerIndex: leadIdx,
      playerStages: { attack: 0, defense: 0, speed: 0 },
      enemyStages: { attack: 0, defense: 0, speed: 0 },
      mustSwitch: false,
      subMenu: null,
      logs: introLogs
    };
  }

  setBattleSubMenu(menu) {
    if (!this.state.activeBattle) return;
    this.state.activeBattle.subMenu = menu;
    this.emit();
  }

  battleUseMove(moveIdx) {
    const b = this.state.activeBattle;
    if (!b || b.mustSwitch) return;
    b.subMenu = null;

    const playerMon = this.state.party[b.playerIndex];
    const enemyMon = b.enemyTeam[b.enemyIndex];
    const playerSlot = playerMon.moves[moveIdx] || { moveId: "struggle", currentPp: 1, maxPp: 1 };
    const enemySlot = chooseEnemyMove(this.db, enemyMon, playerMon);

    const pMove = this.db.moves[playerSlot.moveId] || { priority: 0 };
    const eMove = this.db.moves[enemySlot.moveId] || { priority: 0 };

    const pSpeed =
      playerMon.speed * stageMultiplier(b.playerStages.speed) * (playerMon.status === "paralysis" ? 0.25 : 1);
    const eSpeed =
      enemyMon.speed * stageMultiplier(b.enemyStages.speed) * (enemyMon.status === "paralysis" ? 0.25 : 1);

    const playerFirst =
      pMove.priority !== eMove.priority ? pMove.priority > eMove.priority : pSpeed >= eSpeed;

    if (playerFirst) {
      executeMove(this.db, playerMon, enemyMon, b.playerStages, b.enemyStages, playerSlot, b.logs, true);
      if (enemyMon.currentHp > 0 && playerMon.currentHp > 0) {
        executeMove(this.db, enemyMon, playerMon, b.enemyStages, b.playerStages, enemySlot, b.logs, false);
      }
    } else {
      executeMove(this.db, enemyMon, playerMon, b.enemyStages, b.playerStages, enemySlot, b.logs, false);
      if (playerMon.currentHp > 0 && enemyMon.currentHp > 0) {
        executeMove(this.db, playerMon, enemyMon, b.playerStages, b.enemyStages, playerSlot, b.logs, true);
      }
    }

    if (playerMon.currentHp > 0 && enemyMon.currentHp > 0) {
      applyEndOfTurnStatus(playerMon, playerMon.name, b.logs);
      applyEndOfTurnStatus(enemyMon, `Foe ${enemyMon.name}`, b.logs);
    }

    this.resolveBattlePostTurn();
    this.emit();
  }

  battleUseItem(itemId, targetPartyIdx = null) {
    const b = this.state.activeBattle;
    if (!b || !this.hasItem(itemId)) return;
    const item = ITEMS[itemId];
    if (!item) return;

    // Throwing a Poké Ball
    if (item.catchMultiplier) {
      if (!b.isWild || b.uncatchable) {
        b.logs.push({ text: "You can't catch that Pokémon!", kind: "system" });
        this.emit();
        return;
      }
      this.removeItem(itemId, 1);
      b.subMenu = null;
      const wildMon = b.enemyTeam[b.enemyIndex];
      b.logs.push({ text: `You threw a ${item.name} at wild ${wildMon.name}!` });
      const res = attemptCatch(this.db, wildMon, itemId);
      if (res.caught) {
        b.logs.push({ text: `Gotcha! ${wildMon.name} was caught!`, kind: "important" });
        if (!this.state.pokedexCaught.includes(wildMon.speciesId)) {
          this.state.pokedexCaught.push(wildMon.speciesId);
        }
        if (this.state.party.length < 6) {
          this.state.party.push(wildMon);
          this.addLog(`Caught wild ${wildMon.name} (Lv. ${wildMon.level})! Added to your party.`, "important");
        } else {
          this.state.pcBox.push(wildMon);
          this.addLog(`Caught wild ${wildMon.name} (Lv. ${wildMon.level})! Sent to Bill's PC.`, "system");
        }
        if (b.winEffects) this.applyEffects(b.winEffects);
        this.state.activeBattle = null;
        this.emit();
        return;
      } else {
        b.logs.push({
          text: res.shakes >= 2 ? `Argh! Almost had it! ${wildMon.name} broke free!` : `${wildMon.name} broke free!`
        });
      }
    } else {
      // Medicine in battle
      const idx = targetPartyIdx !== null ? targetPartyIdx : b.playerIndex;
      const mon = this.state.party[idx];
      if (!mon) return;
      const used = this.applyMedicineToPokemon(itemId, mon, b.logs);
      if (!used) {
        this.emit();
        return;
      }
      b.subMenu = null;
    }

    // Enemy takes its turn
    const playerMon = this.state.party[b.playerIndex];
    const enemyMon = b.enemyTeam[b.enemyIndex];
    if (enemyMon.currentHp > 0 && playerMon.currentHp > 0) {
      const enemySlot = chooseEnemyMove(this.db, enemyMon, playerMon);
      executeMove(this.db, enemyMon, playerMon, b.enemyStages, b.playerStages, enemySlot, b.logs, false);
      applyEndOfTurnStatus(playerMon, playerMon.name, b.logs);
      applyEndOfTurnStatus(enemyMon, `Foe ${enemyMon.name}`, b.logs);
    }
    this.resolveBattlePostTurn();
    this.emit();
  }

  battleSwitchPokemon(newIdx) {
    const b = this.state.activeBattle;
    if (!b) return;
    const target = this.state.party[newIdx];
    if (!target || target.currentHp <= 0 || newIdx === b.playerIndex) return;

    const wasForced = b.mustSwitch;
    b.playerIndex = newIdx;
    b.playerStages = { attack: 0, defense: 0, speed: 0 };
    b.mustSwitch = false;
    b.subMenu = null;
    b.logs.push({ text: `Go! ${target.name}!`, kind: "important" });

    if (!wasForced) {
      const enemyMon = b.enemyTeam[b.enemyIndex];
      const enemySlot = chooseEnemyMove(this.db, enemyMon, target);
      executeMove(this.db, enemyMon, target, b.enemyStages, b.playerStages, enemySlot, b.logs, false);
      applyEndOfTurnStatus(target, target.name, b.logs);
      applyEndOfTurnStatus(enemyMon, `Foe ${enemyMon.name}`, b.logs);
      this.resolveBattlePostTurn();
    }
    this.emit();
  }

  battleRun() {
    const b = this.state.activeBattle;
    if (!b) return;
    if (!b.isWild) {
      b.logs.push({ text: "No! There's no running from a Trainer battle!", kind: "system" });
      this.emit();
      return;
    }
    this.addLog("Got away safely!", "system");
    this.state.activeBattle = null;
    this.emit();
  }

  resolveBattlePostTurn() {
    const b = this.state.activeBattle;
    if (!b) return;
    const playerMon = this.state.party[b.playerIndex];
    const enemyMon = b.enemyTeam[b.enemyIndex];

    // Check enemy faint
    if (enemyMon.currentHp <= 0) {
      b.logs.push({ text: `Foe ${enemyMon.name} fainted!`, kind: "important" });
      const sp = this.db.pokemon[enemyMon.speciesId];
      const expGain = Math.max(
        12,
        Math.floor(((sp.baseExpYield || 64) * enemyMon.level) / 5 * (b.isWild ? 1 : 1.5))
      );
      const growthLogs = [];
      if (!Array.isArray(this.state.pendingMoveLearns)) this.state.pendingMoveLearns = [];
      if (playerMon.currentHp > 0) {
        applyExpAndGrowth(this.db, playerMon, expGain, growthLogs, this.state.pendingMoveLearns);
        this.registerPokedexSeen(playerMon.speciesId, growthLogs);
        if (!this.state.pokedexCaught.includes(playerMon.speciesId)) {
          this.state.pokedexCaught.push(playerMon.speciesId);
        }
      }

      // Built-in Exp. Share: all other healthy party Pokémon earn 50% EXP
      if (this.state.expShareEnabled !== false) {
        const sharedExp = Math.max(6, Math.floor(expGain * 0.5));
        const bench = this.state.party.filter((m, idx) => idx !== b.playerIndex && m.currentHp > 0);
        if (bench.length) {
          growthLogs.push({ text: `Exp. Share distributed ${sharedExp} EXP to the rest of your party!`, kind: "system" });
          for (const mon of bench) {
            applyExpAndGrowth(this.db, mon, sharedExp, growthLogs, this.state.pendingMoveLearns);
            this.registerPokedexSeen(mon.speciesId, growthLogs);
            if (!this.state.pokedexCaught.includes(mon.speciesId)) {
              this.state.pokedexCaught.push(mon.speciesId);
            }
          }
        }
      }

      for (const gl of growthLogs) {
        b.logs.push(gl);
        // Save milestone messages (level-ups, new moves, evolutions) so they also show right after battle ends!
        if (gl.kind === "important") {
          b.milestoneLogs = b.milestoneLogs || [];
          b.milestoneLogs.push(gl);
        }
      }

      if (b.enemyIndex + 1 < b.enemyTeam.length) {
        b.enemyIndex += 1;
        b.enemyStages = { attack: 0, defense: 0, speed: 0 };
        const nextEnemy = b.enemyTeam[b.enemyIndex];
        b.logs.push({
          text: `${b.trainerName} sent out ${nextEnemy.name} (Lv. ${nextEnemy.level})!`,
          kind: "important"
        });
        this.registerPokedexSeen(nextEnemy.speciesId, b.logs);
      } else {
        // Battle won!
        if (!b.isWild) {
          if (b.id) {
            this.state.defeatedTrainers[b.id] = true;
            if (!this.state.trainerWins) this.state.trainerWins = {};
            this.state.trainerWins[b.id] = (this.state.trainerWins[b.id] || 0) + 1;
            const gymMeta = GYM_LEADER_META[b.id];
            if (gymMeta) {
              if (!this.state.badgeRanks) this.state.badgeRanks = {};
              const newRank = Math.min(10, this.state.trainerWins[b.id]);
              this.state.badgeRanks[gymMeta.badgeId] = Math.max(
                this.state.badgeRanks[gymMeta.badgeId] || 0,
                newRank
              );
              const rInfo = getBadgeRankInfo(newRank);
              const badgeName = BADGES[gymMeta.badgeId]?.name || gymMeta.badgeId;
              if (newRank > 1) {
                this.addLog(
                  `★ ${badgeName} upgraded to Rank ${rInfo.roman} · ${rInfo.title} (${this.state.trainerWins[b.id]} wins)!`,
                  "important"
                );
              }
            }
          }
          if (b.prizeMoney > 0) {
            this.addLog(`Defeated ${b.trainerName}! Won ₽${b.prizeMoney}.`, "important");
            this.state.money += b.prizeMoney;
          } else {
            this.addLog(`Defeated ${b.trainerName}!`, "important");
          }
          if (b.afterText) {
            this.addLog(`${b.trainerName}: "${b.afterText}"`, "normal");
          }
        } else {
          this.addLog(`Defeated wild ${enemyMon.name}!`, "normal");
          if (b.afterText) {
            this.addLog(b.afterText, "normal");
          }
        }
        const winEff = b.winEffects;
        const milestones = b.milestoneLogs || [];
        this.state.activeBattle = null;
        for (const m of milestones) {
          this.addLog(m.text, m.kind || "important");
        }
        if (winEff) this.applyEffects(winEff);
        return;
      }
    }

    // Check player faint
    if (playerMon.currentHp <= 0) {
      b.logs.push({ text: `${playerMon.name} fainted!`, kind: "danger" });
      const hasHealthy = this.state.party.some((p) => p.currentHp > 0);
      if (!hasHealthy) {
        const lost = Math.floor(this.state.money * 0.25);
        this.state.money = Math.max(0, this.state.money - lost);
        this.state.activeBattle = null;
        this.healParty(true);
        this.state.currentRoomId = this.state.respawnRoomId || "pallet_house_1f";
        this.addLog(
          `You scurried back to safety to protect your exhausted Pokémon (dropped ₽${lost}).`,
          "danger"
        );
      } else {
        b.mustSwitch = true;
        b.subMenu = "party";
        b.logs.push({ text: "Choose your next Pokémon.", kind: "system" });
      }
    }
  }

  // ==================== PARTY & BAG OUTSIDE BATTLE ====================
  applyMedicineToPokemon(itemId, mon, targetLog = null) {
    const item = ITEMS[itemId];
    if (!item || !this.hasItem(itemId)) return false;
    const logOut = (text, kind = "normal") =>
      targetLog ? targetLog.push({ text, kind }) : this.addLog(text, kind);

    if (item.revives) {
      if (mon.currentHp > 0) {
        logOut(`${mon.name} has not fainted.`, "system");
        return false;
      }
      mon.currentHp = Math.max(1, Math.floor(mon.maxHp * (item.reviveFraction || 0.5)));
      mon.status = "none";
      this.removeItem(itemId, 1);
      logOut(`${mon.name} was revived!`, "important");
      return true;
    }

    if (mon.currentHp <= 0) {
      logOut(`${mon.name} has fainted! Use a Revive first.`, "system");
      return false;
    }

    if (item.levelUp) {
      this.removeItem(itemId, 1);
      const needed = Math.max(1, Math.floor(Math.pow(mon.level + 1, 3) * 0.85) - mon.exp);
      const tempLogs = [];
      if (!Array.isArray(this.state.pendingMoveLearns)) this.state.pendingMoveLearns = [];
      applyExpAndGrowth(this.db, mon, needed, tempLogs, this.state.pendingMoveLearns);
      for (const l of tempLogs) logOut(l.text, l.kind);
      return true;
    }

    if (item.evolutionStone) {
      const sp = this.db.pokemon[mon.speciesId];
      const evo = sp.evolutions.find((e) => e.item === item.evolutionStone);
      if (!evo) {
        logOut(`${item.name} had no effect on ${mon.name}.`, "system");
        return false;
      }
      this.removeItem(itemId, 1);
      const tempLogs = [];
      evolvePokemon(this.db, mon, evo.targetSpeciesId, tempLogs);
      for (const l of tempLogs) logOut(l.text, l.kind);
      return true;
    }

    let changed = false;
    if ((item.fullHealHp || item.healAmount) && mon.currentHp < mon.maxHp) {
      const before = mon.currentHp;
      mon.currentHp = item.fullHealHp ? mon.maxHp : Math.min(mon.maxHp, mon.currentHp + item.healAmount);
      logOut(`${mon.name} recovered ${mon.currentHp - before} HP!`, "important");
      changed = true;
    }
    if ((item.curesAllStatus || item.curesStatus === mon.status) && mon.status !== "none") {
      mon.status = "none";
      mon.sleepTurns = 0;
      logOut(`${mon.name} was cured of its status condition!`, "important");
      changed = true;
    }

    if (!changed) {
      logOut(`It won't have any effect on ${mon.name}.`, "system");
      return false;
    }
    this.removeItem(itemId, 1);
    return true;
  }

  useItemOutsideBattle(itemId, partyIdx) {
    if (this.state.activeBattle) return;
    const item = ITEMS[itemId];
    if (!item || !this.hasItem(itemId)) return;

    if (item.moveId) {
      const mon = this.state.party[partyIdx];
      if (!mon) return;
      const move = this.db.moves[item.moveId];
      if (!move) return;
      if (mon.moves.some((m) => m.moveId === move.id)) {
        this.addLog(`${mon.name} already knows ${move.name}.`, "system");
        this.emit();
        return;
      }
      const slot = { moveId: move.id, currentPp: move.maxPp, maxPp: move.maxPp };
      if (mon.moves.length < 4) {
        mon.moves.push(slot);
        if (!item.isHm) this.removeItem(itemId, 1);
        this.addLog(`${mon.name} learned ${move.name}!`, "important");
      } else {
        if (!Array.isArray(this.state.pendingMoveLearns)) this.state.pendingMoveLearns = [];
        this.state.pendingMoveLearns.push({
          partyUid: mon.uid,
          pokemonName: mon.name,
          moveId: move.id,
          fromItemId: item.isHm ? null : itemId
        });
        this.addLog(`${mon.name} already knows 4 moves. Choose which move to replace with ${move.name}!`, "important");
      }
      this.emit();
      return;
    }

    const mon = this.state.party[partyIdx];
    if (!mon) return;
    this.applyMedicineToPokemon(itemId, mon);
    this.emit();
  }

  resolvePendingMoveLearn(replaceIdx) {
    if (!Array.isArray(this.state.pendingMoveLearns) || !this.state.pendingMoveLearns.length) return;
    const req = this.state.pendingMoveLearns.shift();
    const mon = this.state.party.find((p) => p.uid === req.partyUid);
    const move = this.db.moves[req.moveId];
    if (!mon || !move) {
      this.emit();
      return;
    }

    if (replaceIdx >= 0 && replaceIdx < mon.moves.length) {
      const oldMove = this.db.moves[mon.moves[replaceIdx].moveId];
      const oldName = oldMove ? oldMove.name : mon.moves[replaceIdx].moveId;
      mon.moves[replaceIdx] = { moveId: move.id, currentPp: move.maxPp, maxPp: move.maxPp };
      if (req.fromItemId) this.removeItem(req.fromItemId, 1);
      this.addLog(`${mon.name} forgot ${oldName} and learned ${move.name}!`, "important");
    } else {
      this.addLog(`${mon.name} did not learn ${move.name}.`, "system");
    }
    this.emit();
  }

  toggleExpShare() {
    this.state.expShareEnabled = this.state.expShareEnabled === false;
    this.addLog(
      `Exp. Share turned ${this.state.expShareEnabled ? "ON" : "OFF"}.`,
      "system"
    );
    this.emit();
  }

  setLeadPokemon(partyIdx) {
    if (partyIdx <= 0 || partyIdx >= this.state.party.length) return;
    const [picked] = this.state.party.splice(partyIdx, 1);
    this.state.party.unshift(picked);
    this.addLog(`${picked.name} is now leading your party.`, "system");
    this.emit();
  }

  openPc() {
    const room = this.getCurrentRoom();
    if (!room?.pokecenter) return;
    this.state.activePc = true;
    this.state.activeShop = null;
    this.state.activeDialogue = null;
    this.emit();
  }

  closePc() {
    this.state.activePc = false;
    this.emit();
  }

  depositPokemon(partyIdx) {
    if (this.state.party.length <= 1) {
      this.addLog("You must keep at least one Pokémon in your party!", "system");
      this.emit();
      return;
    }
    const [mon] = this.state.party.splice(partyIdx, 1);
    if (!mon) return;
    this.state.pcBox.push(mon);
    this.addLog(`Deposited ${mon.name} (Lv. ${mon.level}) into Bill's PC.`, "system");
    this.emit();
  }

  withdrawPokemon(boxIdx) {
    if (this.state.party.length >= 6) {
      this.addLog("Your party is full (6/6). Deposit a Pokémon first.", "system");
      this.emit();
      return;
    }
    const [mon] = this.state.pcBox.splice(boxIdx, 1);
    if (!mon) return;
    this.state.party.push(mon);
    this.addLog(`Withdrew ${mon.name} (Lv. ${mon.level}) from Bill's PC.`, "important");
    this.emit();
  }

  getDiscoveredCities() {
    return this.state.visitedRooms
      .map((id) => this.rooms[id])
      .filter((r) => r && r.flyable);
  }

  canFastTravelNow() {
    if (this.state.activeBattle) return false;
    const cur = this.state.currentRoomId || "";
    if (cur.startsWith("elite_four_") || cur === "champion_room") return false;
    if (this.state.flags?.needs_lab_battle_block) return false;
    return this.getDiscoveredCities().length > 0;
  }

  openFastTravel() {
    if (!this.canFastTravelNow()) return;
    this.state.activeFly = true;
    this.state.activePc = false;
    this.state.activeShop = null;
    this.state.activeDialogue = null;
    this.emit();
  }

  closeFly() {
    this.state.activeFly = false;
    this.emit();
  }

  flyToTown(roomId) {
    if (!this.canFastTravelNow() || !this.rooms[roomId]) return;
    if (!this.state.visitedRooms.includes(roomId)) return;
    this.state.activeFly = false;
    this.state.log = [{ text: `Fast traveled to ${this.rooms[roomId].name}.`, kind: "important" }];
    this.moveToRoom(roomId, true);
  }

  useFieldHm(hmName) {
    if (this.state.activeBattle) return;
    if (!this.canUseHm(hmName)) {
      this.addLog(`You need the required Badge and HM to use ${hmName.toUpperCase()} outside battle.`, "system");
      this.emit();
      return;
    }
    if (hmName === "fly") {
      this.state.activeFly = true;
      this.emit();
      return;
    } else if (hmName === "flash") {
      this.state.flags["rock_tunnel_lit"] = true;
      this.addLog("A blinding Flash illuminates the surrounding darkness!", "important");
    } else {
      this.addLog(`Your party is ready to use ${hmName.toUpperCase()} whenever an obstacle blocks the path.`, "system");
    }
    this.emit();
  }
}

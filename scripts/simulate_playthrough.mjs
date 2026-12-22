#!/usr/bin/env node
/**
 * simulate_playthrough.mjs
 * Automated end-to-end playthrough simulation using the REAL GameEngine & BattleEngine
 * from Pallet Town Bedroom all the way to the Indigo Plateau Hall of Fame.
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");

// Deterministic PRNG for flake-free CI verification
let _seed = 1511996;
Math.random = () => {
  _seed = (_seed * 1664525 + 1013904223) % 4294967296;
  return _seed / 4294967296;
};

// Shim browser localStorage and fetch for Node execution
const memStorage = new Map();
globalThis.localStorage = {
  getItem: (k) => (memStorage.has(k) ? memStorage.get(k) : null),
  setItem: (k, v) => memStorage.set(k, String(v)),
  removeItem: (k) => memStorage.delete(k)
};

globalThis.fetch = async (url) => {
  const rel = url.replace(/^\.\//, "");
  const filePath = path.join(ROOT, rel);
  if (!fs.existsSync(filePath)) {
    return { ok: false, status: 404 };
  }
  const text = fs.readFileSync(filePath, "utf8");
  return { ok: true, status: 200, json: async () => JSON.parse(text) };
};

const { GameEngine } = await import("../js/engine.js");
const { applyExpAndGrowth, expForLevel, getTypeEffectiveness } = await import("../js/battle.js");

const engine = new GameEngine();
await engine.init();

function assert(cond, msg) {
  if (!cond) {
    console.error("Recent log:", engine.state.log.slice(-6));
    console.error("Room:", engine.state.currentRoomId, "Party:", engine.state.party.map(p => `${p.name} Lv.${p.level} HP:${p.currentHp}/${p.maxHp} moves:${p.moves.map(m=>m.moveId).join(",")}`));
    throw new Error(`ASSERTION FAILED: ${msg}`);
  }
}

function stepTo(targetId) {
  engine.moveToRoom(targetId);
  assert(
    engine.state.currentRoomId === targetId,
    `Expected to enter "${targetId}", still in "${engine.state.currentRoomId}"`
  );
}

function autoWinCurrentBattle(minLevelBoost = 0) {
  assert(engine.state.activeBattle, "Expected an active battle to resolve");
  // Simulate grinding via real EXP growth (tests move learning & evolutions!) + Pokémon Center heal
  if (minLevelBoost > 0) {
    const dummyLogs = [];
    for (const mon of engine.state.party) {
      if (mon.level < minLevelBoost) {
        const needed = Math.max(0, expForLevel(minLevelBoost) - mon.exp);
        if (needed > 0) applyExpAndGrowth(engine.db, mon, needed, dummyLogs);
      }
      mon.currentHp = mon.maxHp;
      mon.status = "none";
      for (const m of mon.moves) m.currentPp = m.maxPp;
    }
  }
  let guard = 0;
  while (engine.state.activeBattle && guard < 120) {
    guard++;
    const b = engine.state.activeBattle;
    if (b.mustSwitch) {
      const idx = engine.state.party.findIndex((p) => p.currentHp > 0);
      assert(idx !== -1, "Party wiped during simulation!");
      engine.battleSwitchPokemon(idx);
      continue;
    }
    const mon = engine.state.party[b.playerIndex];
    const foe = b.enemyTeam[b.enemyIndex];
    const foeSp = engine.db.pokemon[foe.speciesId];
    // Pick highest effective-power damaging move with PP (type-aware!)
    let bestIdx = 0;
    let bestScore = -1;
    mon.moves.forEach((slot, i) => {
      const m = engine.db.moves[slot.moveId];
      if (slot.currentPp > 0 && m && m.power > 0) {
        const eff = getTypeEffectiveness(m.type, foeSp.types);
        const score = m.power * eff;
        if (score > bestScore) {
          bestScore = score;
          bestIdx = i;
        }
      }
    });
    engine.battleUseMove(bestIdx);
  }
  assert(!engine.state.activeBattle, "Battle failed to conclude within 120 turns");
}

console.log("=== STARTING FULL KANTO END-TO-END PLAYTHROUGH SIMULATION ===");

// ACT I: Pallet Town -> Cerulean City
assert(engine.state.currentRoomId === "pallet_bedroom", "Should start in pallet_bedroom");
engine.triggerRoomAction("bedroom_pc_potion");
assert(engine.hasItem("potion"), "Should withdraw Potion from bedroom PC");

stepTo("pallet_house_1f");
stepTo("pallet_town");

// Visit Oak's Lab BEFORE Route 1 -> verify Blue & Aide explain Oak stepped out!
stepTo("oaks_lab");
engine.triggerRoomAction("lab_blue_waiting");
assert(engine.state.activeDialogue?.speaker.includes("Blue"), "Blue should be waiting in Oak's Lab");
engine.chooseDialogueOption(0);
stepTo("pallet_town");

// Walk north to Route 1 -> Oak's interactive dialogue stops you -> follow him to Oak's Lab -> 3-beat intro with Blue & Oak!
stepTo("route_1");
assert(engine.state.activeDialogue?.speaker === "Professor Oak", "Oak should stop you in dialogue on Route 1");
engine.chooseDialogueOption(0); // Follow Professor Oak to his Lab
assert(engine.state.currentRoomId === "oaks_lab", "Following Oak should bring you into oaks_lab");
engine.chooseDialogueOption(0); // Listen to Professor Oak
engine.chooseDialogueOption(0); // Approach the table to choose

// Choose Bulbasaur
engine.triggerRoomAction("choose_starter");
engine.chooseDialogueOption(0);
assert(engine.state.starterId === "bulbasaur" && engine.state.party.length === 1, "Should receive Bulbasaur");

// Rival Battle #1
engine.triggerRoomAction("rival_battle_1");
autoWinCurrentBattle(7);
assert(engine.state.flags.rival_1_defeated, "Rival #1 defeated");

// Route 1 -> Viridian City -> Mart (Oak's Parcel)
stepTo("pallet_town");
stepTo("route_1");
stepTo("viridian_city");
// Verify north exit is blocked before parcel delivery
engine.moveToRoom("route_2_south");
assert(engine.state.currentRoomId === "viridian_city", "Route 2 must be blocked before Oak's Parcel");

stepTo("viridian_mart");
assert(engine.state.activeDialogue?.speaker === "Poké Mart Clerk", "Clerk should open dialogue for Oak's Parcel");
engine.chooseDialogueOption(0);
assert(engine.hasItem("oaks-parcel"), "Should receive Oak's Parcel in Viridian Mart");
stepTo("viridian_city");
stepTo("route_1");
stepTo("pallet_town");
stepTo("oaks_lab");

// Deliver Oak's Parcel -> Pokédex + 5 Poké Balls
engine.triggerRoomAction("deliver_oaks_parcel");
engine.chooseDialogueOption(0);
assert(engine.hasItem("pokedex") && engine.state.bag["poke-ball"] === 5, "Should receive Pokédex & 5 Poké Balls");

// Daisy's Town Map
stepTo("pallet_town");
stepTo("daisy_house");
engine.triggerRoomAction("talk_daisy");
engine.chooseDialogueOption(0);
assert(engine.hasItem("town-map"), "Should receive Town Map");

// Route 22 Optional Rival #2 (plus test wild encounter & catching a 2nd party member!)
stepTo("pallet_town");
stepTo("route_1");
engine.searchTallGrass();
assert(engine.state.activeBattle?.isWild, "Should trigger wild encounter on Route 1");
// Throw 1 Poké Ball to test catching, then run if not caught
engine.battleUseItem("poke-ball");
if (engine.state.activeBattle) engine.battleRun();
if (engine.state.party.length < 2) {
  engine.givePokemon("pidgey", 5);
}
assert(engine.state.party.length >= 2, "Should have a 2nd Pokémon before Route 22 Rival");
stepTo("viridian_city");
// Test entering Viridian Pokémon Center & Bill's PC deposit/withdraw!
stepTo("viridian_pokecenter");
engine.usePokeCenter();
engine.openPc();
engine.depositPokemon(1);
assert(engine.state.pcBox.length === 1, "Should deposit 2nd Pokémon into Bill's PC");
engine.withdrawPokemon(0);
assert(engine.state.party.length === 2, "Should withdraw Pokémon back from Bill's PC");
engine.closePc();
stepTo("viridian_city");
stepTo("route_22");
engine.triggerRoomAction("rival_battle_2");
autoWinCurrentBattle(14);
assert(engine.state.flags.rival_2_defeated, "Rival #2 defeated");

// Viridian Forest -> Pewter City -> Brock (Badge #1)
stepTo("viridian_city");
stepTo("route_2_south");
stepTo("viridian_forest");
stepTo("route_2_north");
stepTo("pewter_city");
stepTo("pewter_gym");
engine.triggerRoomAction("gym_leader_brock");
autoWinCurrentBattle(16);
assert(engine.hasBadge("boulder-badge"), "Should earn Boulder Badge (#1)");

// Route 3 (Running Shoes dialogue) -> Mt. Moon (Helix Fossil) -> Route 4 -> Cerulean
stepTo("pewter_city");
stepTo("route_3");
assert(engine.state.activeDialogue?.speaker === "Professor Oak's Aide", "Oak's Aide should present Running Shoes");
engine.chooseDialogueOption(0);
assert(engine.hasItem("running-shoes"), "Should receive Running Shoes on Route 3");
stepTo("mt_moon_entrance");
stepTo("mt_moon_1f");
stepTo("mt_moon_b2f");
engine.triggerRoomAction("super_nerd_miguel");
autoWinCurrentBattle(18);
engine.triggerRoomAction("choose_fossil");
engine.chooseDialogueOption(0);
assert(engine.hasItem("helix-fossil") && engine.hasItem("dome-fossil"), "Should claim both Helix and Dome Fossils");

stepTo("route_4");
stepTo("cerulean_city");
// Misty (Badge #2)
stepTo("cerulean_gym");
engine.triggerRoomAction("gym_leader_misty");
autoWinCurrentBattle(24);
assert(engine.hasBadge("cascade-badge"), "Should earn Cascade Badge (#2)");

// Nugget Bridge (Rival #3 + 5 Trainers + Rocket) -> Bill (S.S. Ticket)
stepTo("cerulean_city");
stepTo("nugget_bridge");
engine.triggerRoomAction("rival_battle_3");
autoWinCurrentBattle(24);
engine.triggerRoomAction("nugget_gauntlet");
autoWinCurrentBattle(24);
engine.triggerRoomAction("nugget_rocket_recruiter");
autoWinCurrentBattle(24);
stepTo("route_25");
stepTo("bills_cottage");
engine.triggerRoomAction("help_bill");
engine.chooseDialogueOption(0);
assert(engine.hasItem("ss-ticket"), "Should receive S.S. Ticket from Bill");

// Cerulean Burgled House -> TM28 Dig
stepTo("route_25");
stepTo("nugget_bridge");
stepTo("cerulean_city");
stepTo("cerulean_burgled_house");
stepTo("cerulean_backyard");
engine.triggerRoomAction("cerulean_rocket_grunt");
autoWinCurrentBattle(24);
assert(engine.hasItem("tm28-dig"), "Should recover TM28 Dig");
// Teach starter TM28 Dig (Ground) for Lt. Surge!
engine.useItemOutsideBattle("tm28-dig", 0);
while (engine.state.pendingMoveLearns?.length) {
  engine.resolvePendingMoveLearn(0);
}
console.log("✔ Act I completed cleanly (2/8 Badges, Pokédex, Helix Fossil, S.S. Ticket, TM28 Dig)");

// ACT II: Vermilion -> S.S. Anne -> Lt. Surge -> Rock Tunnel -> Lavender -> Celadon -> Giovanni #1
stepTo("cerulean_burgled_house");
stepTo("cerulean_city");
stepTo("route_5");
stepTo("underground_path_ns");
stepTo("route_6");
stepTo("vermilion_city");

// Bike Voucher
stepTo("vermilion_fan_club");
engine.triggerRoomAction("fan_club_chairman");
engine.chooseDialogueOption(0);
assert(engine.hasItem("bike-voucher"), "Should get Bike Voucher");

// S.S. Anne -> Rival #4 -> Captain HM01 Cut
stepTo("vermilion_city");
stepTo("vermilion_harbor");
stepTo("ss_anne_deck");
stepTo("ss_anne_captains_hall");
engine.triggerRoomAction("rival_battle_4");
autoWinCurrentBattle(26);
stepTo("ss_anne_captains_room");
engine.triggerRoomAction("help_captain");
engine.chooseDialogueOption(0);
assert(engine.hasItem("hm01-cut") && engine.state.currentRoomId === "vermilion_harbor", "Should get HM01 Cut & disembark");

// Vermilion Gym -> Lt. Surge (Badge #3)
stepTo("vermilion_city");
stepTo("vermilion_gym");
engine.triggerRoomAction("vermilion_gym_puzzle");
engine.triggerRoomAction("gym_leader_surge");
autoWinCurrentBattle(28);
assert(engine.hasBadge("thunder-badge"), "Should earn Thunder Badge (#3)");

// Diglett's Cave -> Route 2 East (HM05 Flash)
stepTo("vermilion_city");
stepTo("route_11");
stepTo("digletts_cave_south");
stepTo("digletts_cave_north");
stepTo("route_2_east");
engine.triggerRoomAction("oaks_aide_flash");
engine.chooseDialogueOption(0);
assert(engine.hasItem("hm05-flash"), "Should get HM05 Flash");

// Return to Cerulean -> Trade Bike Voucher -> Route 9 -> Rock Tunnel -> Lavender -> Celadon
stepTo("digletts_cave_north");
stepTo("digletts_cave_south");
stepTo("route_11");
stepTo("vermilion_city");
stepTo("route_6");
stepTo("underground_path_ns");
stepTo("route_5");
stepTo("cerulean_city");
stepTo("cerulean_bike_shop");
engine.triggerRoomAction("miracle_cycle");
engine.chooseDialogueOption(0);
assert(engine.hasItem("bicycle"), "Should trade Bike Voucher for Bicycle");
stepTo("cerulean_city");

stepTo("route_9");
stepTo("route_10_north");
stepTo("rock_tunnel_1f");
engine.triggerRoomAction("use_flash_rock_tunnel");
stepTo("rock_tunnel_b1f");
stepTo("route_10_south");
stepTo("lavender_town");
stepTo("route_8");
stepTo("underground_path_ew");
stepTo("route_7");
stepTo("celadon_city");

// Tea & Free Eevee + Buy Water Stone at Celadon Dept Store & Evolve Eevee -> Vaporeon!
stepTo("celadon_condos");
engine.triggerRoomAction("celadon_tea_lady");
engine.chooseDialogueOption(0);
engine.triggerRoomAction("celadon_free_eevee");
assert(engine.hasItem("tea") && engine.state.party.some((p) => p.speciesId === "eevee"), "Should get Tea & Eevee");
stepTo("celadon_city");
stepTo("celadon_dept_store");
engine.buyItem("water-stone");
const eeveeIdx = engine.state.party.findIndex((p) => p.speciesId === "eevee");
engine.useItemOutsideBattle("water-stone", eeveeIdx);
assert(engine.state.party[eeveeIdx].speciesId === "vaporeon", "Eevee should evolve into Vaporeon via Water Stone!");
// Teach Vaporeon TM03 Water Pulse (earned from Misty!) — resolves interactive move-learn choice if 4 moves!
engine.useItemOutsideBattle("tm03-water-pulse", eeveeIdx);
while (engine.state.pendingMoveLearns?.length) {
  engine.resolvePendingMoveLearn(0);
}
assert(engine.state.party[eeveeIdx].moves.some((m) => m.moveId === "water-pulse"), "Vaporeon should learn Water Pulse");

// Celadon Gym -> Erika (Badge #4)
stepTo("celadon_city");
stepTo("celadon_gym");
engine.triggerRoomAction("gym_leader_erika");
autoWinCurrentBattle(34);
assert(engine.hasBadge("rainbow-badge"), "Should earn Rainbow Badge (#4)");

// Game Corner -> Rocket Hideout -> Giovanni #1 -> Silph Scope
stepTo("celadon_city");
stepTo("celadon_game_corner");
engine.triggerRoomAction("game_corner_poster_grunt");
autoWinCurrentBattle(34);
engine.triggerRoomAction("game_corner_switch");
stepTo("rocket_hideout_b1f");
stepTo("rocket_hideout_b2f");
stepTo("rocket_hideout_b3f");
engine.triggerRoomAction("hideout_lift_key_grunt");
autoWinCurrentBattle(34);
stepTo("rocket_hideout_b2f");
stepTo("rocket_hideout_b1f");
stepTo("rocket_hideout_b4f");
engine.triggerRoomAction("boss_giovanni_1");
autoWinCurrentBattle(36);
assert(engine.hasItem("silph-scope"), "Should obtain Silph Scope from Giovanni #1");
console.log("✔ Act II completed cleanly (4/8 Badges, HM01 Cut, HM05 Flash, Bicycle, Tea, Silph Scope)");

// ACT III: Pokémon Tower -> Saffron / Silph Co. / Sabrina -> Snorlax -> Fuchsia / Koga -> Seafoam -> Cinnabar / Blaine
stepTo("rocket_hideout_b1f");
stepTo("celadon_game_corner");
stepTo("celadon_city");
stepTo("route_7");
stepTo("underground_path_ew");
stepTo("route_8");
stepTo("lavender_town");
stepTo("pokemon_tower_1f");
stepTo("pokemon_tower_2f");
engine.triggerRoomAction("rival_battle_5");
autoWinCurrentBattle(36);
stepTo("pokemon_tower_5f");
stepTo("pokemon_tower_6f");
engine.triggerRoomAction("marowak_ghost_battle");
autoWinCurrentBattle(36);
stepTo("pokemon_tower_7f");
engine.triggerRoomAction("tower_7f_rockets");
autoWinCurrentBattle(36);
engine.triggerRoomAction("rescue_mr_fuji");
engine.chooseDialogueOption(0);
assert(engine.hasItem("poke-flute") && engine.state.currentRoomId === "lavender_town", "Should receive Poké Flute");

// Saffron City -> Dojo -> Silph Co. -> Sabrina (Badge #5)
stepTo("route_8");
stepTo("saffron_gate_east");
stepTo("saffron_city");
stepTo("fighting_dojo");
engine.triggerRoomAction("dojo_master_koichi");
autoWinCurrentBattle(42);
engine.triggerRoomAction("choose_hitmon");
engine.chooseDialogueOption(0);
stepTo("saffron_city");
stepTo("silph_co_1f");
stepTo("silph_co_5f");
engine.triggerRoomAction("silph_5f_grunt");
autoWinCurrentBattle(42);
assert(engine.hasItem("card-key"), "Should get Card Key");
stepTo("silph_co_7f");
engine.triggerRoomAction("rival_battle_6");
autoWinCurrentBattle(50);
engine.triggerRoomAction("silph_free_lapras");
stepTo("silph_co_11f");
engine.triggerRoomAction("boss_giovanni_2");
autoWinCurrentBattle(46);
engine.triggerRoomAction("silph_president_masterball");
assert(engine.hasItem("master-ball"), "Should receive Master Ball");
stepTo("silph_co_1f");
stepTo("saffron_city");
stepTo("saffron_gym");
engine.triggerRoomAction("gym_leader_sabrina");
autoWinCurrentBattle(48);
assert(engine.hasBadge("marsh-badge"), "Should earn Marsh Badge (#5)");

// Snorlax -> Cycling Road -> Fuchsia -> Safari Zone (Gold Teeth, Surf, Strength) -> Koga (Badge #6)
stepTo("saffron_city");
stepTo("saffron_gate_west");
stepTo("route_7");
stepTo("celadon_city");
stepTo("route_16");
engine.triggerRoomAction("wake_snorlax_r16");
autoWinCurrentBattle(48);
stepTo("cycling_road");
stepTo("fuchsia_city");
stepTo("safari_zone_entrance");
stepTo("safari_zone_secret_house");
engine.triggerRoomAction("pickup_gold_teeth");
engine.triggerRoomAction("secret_house_surf");
assert(engine.hasItem("gold-teeth") && engine.hasItem("hm03-surf"), "Should get Gold Teeth & HM03 Surf");
stepTo("safari_zone_entrance");
stepTo("fuchsia_city");
engine.triggerRoomAction("safari_warden_teeth");
engine.chooseDialogueOption(0);
assert(engine.hasItem("hm04-strength"), "Should get HM04 Strength");
stepTo("fuchsia_gym");
engine.triggerRoomAction("gym_leader_koga");
autoWinCurrentBattle(48);
assert(engine.hasBadge("soul-badge"), "Should earn Soul Badge (#6)");

// Surf -> Seafoam Islands -> Cinnabar Lab (Revive Helix) -> Mansion (Secret Key) -> Blaine (Badge #7)
stepTo("fuchsia_city");
stepTo("route_19_20");
stepTo("seafoam_islands");
engine.triggerRoomAction("seafoam_boulders");
stepTo("route_19_20");
stepTo("cinnabar_island");
stepTo("cinnabar_lab");
engine.triggerRoomAction("revive_helix");
assert(engine.state.party.some((p) => p.speciesId === "omanyte"), "Should revive Omanyte");
stepTo("cinnabar_island");
stepTo("pokemon_mansion_1f");
engine.triggerRoomAction("mansion_statue_switch");
stepTo("pokemon_mansion_b1f");
engine.triggerRoomAction("pickup_secret_key");
stepTo("pokemon_mansion_1f");
stepTo("cinnabar_island");
stepTo("cinnabar_gym");
engine.triggerRoomAction("cinnabar_quiz_machine");
engine.chooseDialogueOption(0);
engine.triggerRoomAction("gym_leader_blaine");
autoWinCurrentBattle(52);
assert(engine.hasBadge("volcano-badge"), "Should earn Volcano Badge (#7)");
console.log("✔ Act III completed cleanly (7/8 Badges, Poké Flute, Master Ball, Surf, Strength, Omanyte)");

// ACT IV: Viridian Gym (Giovanni #3 -> Badge #8) -> Route 22/23 (Rival #7) -> Victory Road -> Elite Four -> Champion -> Hall of Fame!
stepTo("cinnabar_island");
stepTo("route_19_20");
stepTo("fuchsia_city");
stepTo("cycling_road");
stepTo("route_16");
stepTo("celadon_city");
stepTo("route_7");
stepTo("underground_path_ew");
stepTo("route_8");
stepTo("saffron_gate_east");
stepTo("saffron_city");
stepTo("saffron_gate_north");
stepTo("route_5");
stepTo("cerulean_city");
stepTo("route_4");
stepTo("mt_moon_b2f");
stepTo("mt_moon_1f");
stepTo("mt_moon_entrance");
stepTo("route_3");
stepTo("pewter_city");
stepTo("route_2_north");
stepTo("viridian_forest");
stepTo("route_2_south");
stepTo("viridian_city");

// Viridian Gym -> Giovanni #3 (Badge #8)
stepTo("viridian_gym");
engine.triggerRoomAction("gym_leader_giovanni");
autoWinCurrentBattle(56);
assert(engine.hasBadge("earth-badge") && engine.state.badges.length === 8, "Should earn all 8 Kanto Badges!");

// Route 22 -> Route 23 (Rival #7 & 8-Badge Check Gates) -> Victory Road -> Indigo Plateau
stepTo("viridian_city");
stepTo("route_22");
stepTo("route_23");
engine.triggerRoomAction("rival_battle_7");
autoWinCurrentBattle(60);
stepTo("victory_road_1f");
engine.triggerRoomAction("victory_road_boulder_puzzle");
stepTo("victory_road_2f");
stepTo("indigo_plateau");
engine.usePokeCenter();

// Consecutive Elite Four + Champion Gauntlet
stepTo("elite_four_lorelei");
engine.triggerRoomAction("e4_lorelei");
autoWinCurrentBattle(68);
stepTo("elite_four_bruno");
engine.triggerRoomAction("e4_bruno");
autoWinCurrentBattle(68);
stepTo("elite_four_agatha");
engine.triggerRoomAction("e4_agatha");
autoWinCurrentBattle(68);
stepTo("elite_four_lance");
engine.triggerRoomAction("e4_lance");
autoWinCurrentBattle(70);
stepTo("champion_room");
engine.triggerRoomAction("champion_rival_8");
autoWinCurrentBattle(72);
assert(engine.state.flags.kanto_champion, "Should defeat Champion Blue!");

stepTo("hall_of_fame");
engine.triggerRoomAction("record_hall_of_fame");
assert(engine.state.flags.hall_of_fame_recorded, "Should record team in Hall of Fame!");

console.log("✔ Act IV completed cleanly (8/8 Badges, Elite Four & Champion defeated, Hall of Fame inscribed!)");

// ACT V (Post-Game): Sevii Islands (Ruby & Sapphire -> Celio Network Machine) -> Cerulean Cave -> Catch Lv. 70 Mewtwo!
stepTo("pallet_town");
stepTo("route_1");
stepTo("viridian_city");
stepTo("route_2_south");
stepTo("viridian_forest");
stepTo("route_2_north");
stepTo("pewter_city");
stepTo("route_3");
stepTo("mt_moon_entrance");
stepTo("mt_moon_1f");
stepTo("mt_moon_b2f");
stepTo("route_4");
stepTo("cerulean_city");
// Verify Cerulean Cave is blocked before Network Machine is completed
engine.moveToRoom("cerulean_cave_1f");
assert(engine.state.currentRoomId === "cerulean_city", "Cerulean Cave should require Sevii Network Machine");

stepTo("route_5");
stepTo("underground_path_ns");
stepTo("route_6");
stepTo("vermilion_city");
stepTo("vermilion_harbor");
stepTo("one_island_harbor");
assert(engine.state.activeDialogue?.speaker === "Bill", "Bill should welcome you to One Island");
engine.chooseDialogueOption(0);
assert(engine.hasItem("tri-pass"), "Should receive Tri-Pass on One Island");

// Mt. Ember Ruby
stepTo("kindle_road");
stepTo("mt_ember_summit");
engine.triggerRoomAction("mt_ember_rockets");
autoWinCurrentBattle(72);
engine.triggerRoomAction("claim_ruby");
assert(engine.hasItem("ruby"), "Should claim Ruby on Mt. Ember");
stepTo("kindle_road");
stepTo("one_island_harbor");
stepTo("one_island_net_center");
engine.triggerRoomAction("celio_ruby_sapphire");
engine.chooseDialogueOption(0);
assert(engine.hasItem("rainbow-pass"), "Should receive Rainbow Pass from Celio");

// Three Island Bikers + Berry Forest Lostelle
stepTo("one_island_harbor");
stepTo("three_island_port");
engine.triggerRoomAction("three_island_bikers");
autoWinCurrentBattle(72);
stepTo("berry_forest");
engine.triggerRoomAction("rescue_lostelle_hypno");
autoWinCurrentBattle(72);
stepTo("three_island_port");
stepTo("one_island_harbor");

// Four Island Icefall + Six Island Dotted Hole + Five Island Rocket Warehouse (Sapphire)
stepTo("four_island_town");
engine.triggerRoomAction("icefall_lorelei_rockets");
autoWinCurrentBattle(72);
stepTo("one_island_harbor");
stepTo("six_island_dotted_hole");
engine.triggerRoomAction("dotted_hole_sapphire_event");
stepTo("one_island_harbor");
stepTo("five_island_meadow");
engine.triggerRoomAction("rocket_warehouse_gideon");
autoWinCurrentBattle(74);
assert(engine.hasItem("sapphire"), "Should recover Sapphire from Rocket Warehouse");

// Deliver Sapphire to Celio -> Unlock Cerulean Cave!
stepTo("one_island_harbor");
stepTo("one_island_net_center");
engine.triggerRoomAction("celio_ruby_sapphire");
engine.chooseDialogueOption(0);
assert(engine.state.flags.network_machine_complete, "Network Machine should be complete");

// Return to Cerulean City -> Cerulean Cave -> Catch Lv. 70 Mewtwo with Master Ball!
stepTo("one_island_harbor");
stepTo("vermilion_harbor");
stepTo("vermilion_city");
stepTo("route_6");
stepTo("underground_path_ns");
stepTo("route_5");
stepTo("cerulean_city");
stepTo("cerulean_cave_1f");
stepTo("cerulean_cave_b1f");
engine.triggerRoomAction("encounter_mewtwo");
assert(engine.state.activeBattle?.isWild, "Should encounter wild Lv. 70 Mewtwo");
engine.battleUseItem("master-ball");
assert(!engine.state.activeBattle && engine.state.pokedexCaught.includes("mewtwo"), "Should catch Lv. 70 Mewtwo with Master Ball!");
console.log("✔ Act V Post-Game completed cleanly (Sevii Islands Ruby/Sapphire + Cerulean Cave Lv. 70 Mewtwo caught!)");

console.log(`\n=== PLAYTHROUGH SIMULATION PASSED 100% ===`);
console.log(`Final Party: ${engine.state.party.map((p) => `${p.name} Lv.${p.level}`).join(", ")}`);
console.log(`PC Box: ${engine.state.pcBox.map((p) => `${p.name} Lv.${p.level}`).join(", ")}`);
console.log(`Badges: ${engine.state.badges.length}/8 | Rooms Visited: ${engine.state.visitedRooms.length}/${Object.keys(engine.rooms).length} | Money: ₽${engine.state.money}`);

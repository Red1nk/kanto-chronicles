export const ITEMS = {
  // Poké Balls
  "poke-ball": {
    id: "poke-ball",
    name: "Poké Ball",
    pocket: "items",
    price: 200,
    catchMultiplier: 1.0,
    description: "A device for catching wild Pokémon. Thrown like a ball at the target."
  },
  "great-ball": {
    id: "great-ball",
    name: "Great Ball",
    pocket: "items",
    price: 600,
    catchMultiplier: 1.5,
    description: "A high-performance Ball with a higher catch rate than a standard Poké Ball."
  },
  "ultra-ball": {
    id: "ultra-ball",
    name: "Ultra Ball",
    pocket: "items",
    price: 1200,
    catchMultiplier: 2.0,
    description: "An ultra-performance Ball with a much higher catch rate than a Great Ball."
  },
  "safari-ball": {
    id: "safari-ball",
    name: "Safari Ball",
    pocket: "items",
    price: 0,
    catchMultiplier: 1.5,
    description: "A special Ball used inside the Fuchsia Safari Zone."
  },
  "master-ball": {
    id: "master-ball",
    name: "Master Ball",
    pocket: "items",
    price: 0,
    catchMultiplier: 255.0,
    description: "The best Ball with the ultimate level of performance. Catches any wild Pokémon without fail."
  },

  // Medicine
  "potion": {
    id: "potion",
    name: "Potion",
    pocket: "items",
    price: 300,
    healAmount: 20,
    description: "Restores 20 HP to a single Pokémon."
  },
  "super-potion": {
    id: "super-potion",
    name: "Super Potion",
    pocket: "items",
    price: 700,
    healAmount: 50,
    description: "Restores 50 HP to a single Pokémon."
  },
  "hyper-potion": {
    id: "hyper-potion",
    name: "Hyper Potion",
    pocket: "items",
    price: 1200,
    healAmount: 200,
    description: "Restores 200 HP to a single Pokémon."
  },
  "max-potion": {
    id: "max-potion",
    name: "Max Potion",
    pocket: "items",
    price: 2500,
    fullHealHp: true,
    description: "Fully restores the HP of a single Pokémon."
  },
  "full-restore": {
    id: "full-restore",
    name: "Full Restore",
    pocket: "items",
    price: 3000,
    fullHealHp: true,
    curesAllStatus: true,
    description: "Fully restores HP and heals any status condition."
  },
  "antidote": {
    id: "antidote",
    name: "Antidote",
    pocket: "items",
    price: 100,
    curesStatus: "poison",
    description: "Cures a poisoned Pokémon."
  },
  "paralyze-heal": {
    id: "paralyze-heal",
    name: "Paralyze Heal",
    pocket: "items",
    price: 200,
    curesStatus: "paralysis",
    description: "Cures a paralyzed Pokémon."
  },
  "burn-heal": {
    id: "burn-heal",
    name: "Burn Heal",
    pocket: "items",
    price: 250,
    curesStatus: "burn",
    description: "Heals a Pokémon suffering from a burn."
  },
  "awakening": {
    id: "awakening",
    name: "Awakening",
    pocket: "items",
    price: 250,
    curesStatus: "sleep",
    description: "Awakens a sleeping Pokémon."
  },
  "ice-heal": {
    id: "ice-heal",
    name: "Ice Heal",
    pocket: "items",
    price: 250,
    curesStatus: "freeze",
    description: "Defrosts a frozen Pokémon."
  },
  "full-heal": {
    id: "full-heal",
    name: "Full Heal",
    pocket: "items",
    price: 600,
    curesAllStatus: true,
    description: "Cures all status problems of a single Pokémon."
  },
  "revive": {
    id: "revive",
    name: "Revive",
    pocket: "items",
    price: 1500,
    revives: true,
    reviveFraction: 0.5,
    description: "Revives a fainted Pokémon and restores half of its max HP."
  },
  "max-revive": {
    id: "max-revive",
    name: "Max Revive",
    pocket: "items",
    price: 4000,
    revives: true,
    reviveFraction: 1.0,
    description: "Revives a fainted Pokémon with full HP."
  },
  "nugget": {
    id: "nugget",
    name: "Nugget",
    pocket: "items",
    price: 10000,
    description: "A nugget of pure gold. Can be sold at any Poké Mart for a high price."
  },
  "rare-candy": {
    id: "rare-candy",
    name: "Rare Candy",
    pocket: "items",
    price: 4800,
    levelUp: true,
    description: "A candy packed with energy. Raises a Pokémon's level by one."
  },
  "escape-rope": {
    id: "escape-rope",
    name: "Escape Rope",
    pocket: "items",
    price: 550,
    description: "A long, durable rope for escaping from caves and dungeons."
  },
  "fresh-water": {
    id: "fresh-water",
    name: "Fresh Water",
    pocket: "items",
    price: 200,
    healAmount: 50,
    description: "Water with high mineral content. Restores 50 HP."
  },

  // Evolution Stones
  "fire-stone": { id: "fire-stone", name: "Fire Stone", pocket: "items", price: 2100, evolutionStone: "fire-stone", description: "A peculiar stone that makes certain species of Pokémon evolve." },
  "water-stone": { id: "water-stone", name: "Water Stone", pocket: "items", price: 2100, evolutionStone: "water-stone", description: "A peculiar stone that makes certain species of Pokémon evolve." },
  "thunder-stone": { id: "thunder-stone", name: "Thunder Stone", pocket: "items", price: 2100, evolutionStone: "thunder-stone", description: "A peculiar stone that makes certain species of Pokémon evolve." },
  "leaf-stone": { id: "leaf-stone", name: "Leaf Stone", pocket: "items", price: 2100, evolutionStone: "leaf-stone", description: "A peculiar stone that makes certain species of Pokémon evolve." },
  "moon-stone": { id: "moon-stone", name: "Moon Stone", pocket: "items", price: 2100, evolutionStone: "moon-stone", description: "A peculiar stone that makes certain species of Pokémon evolve." },

  // Key Items
  "oaks-parcel": { id: "oaks-parcel", name: "Oak's Parcel", pocket: "key", price: 0, description: "A parcel addressed to Professor Oak in Pallet Town." },
  "pokedex": { id: "pokedex", name: "Pokédex", pocket: "key", price: 0, description: "A high-tech encyclopedia that automatically records Pokémon encountered." },
  "town-map": { id: "town-map", name: "Town Map", pocket: "key", price: 0, description: "A folded map of the Kanto region showing towns and routes." },
  "running-shoes": { id: "running-shoes", name: "Running Shoes", pocket: "key", price: 0, description: "Sturdy athletic shoes for brisk travel across Kanto's routes." },
  "helix-fossil": { id: "helix-fossil", name: "Helix Fossil", pocket: "key", price: 0, description: "A spiral fossil of an ancient marine Pokémon from Mt. Moon." },
  "dome-fossil": { id: "dome-fossil", name: "Dome Fossil", pocket: "key", price: 0, description: "A domed shell fossil of an ancient marine Pokémon from Mt. Moon." },
  "old-amber": { id: "old-amber", name: "Old Amber", pocket: "key", price: 0, description: "A translucent stone containing prehistoric Pokémon DNA." },
  "ss-ticket": { id: "ss-ticket", name: "S.S. Ticket", pocket: "key", price: 0, description: "A boarding pass for the luxury liner S.S. Anne docked in Vermilion City." },
  "bike-voucher": { id: "bike-voucher", name: "Bike Voucher", pocket: "key", price: 0, description: "Redeemable for a free Bicycle at Miracle Cycle in Cerulean City." },
  "bicycle": { id: "bicycle", name: "Bicycle", pocket: "key", price: 0, description: "A folding touring bike required to ride down Cycling Road." },
  "tea": { id: "tea", name: "Tea", pocket: "key", price: 0, description: "A warm, fragrant brew from Celadon Mansion. Thirsty guards love it." },
  "silph-scope": { id: "silph-scope", name: "Silph Scope", pocket: "key", price: 0, description: "A specialized visor that reveals the true form of restless spirits." },
  "poke-flute": { id: "poke-flute", name: "Poké Flute", pocket: "key", price: 0, description: "A sweet-toned flute whose melody awakens even the deepest sleepers." },
  "card-key": { id: "card-key", name: "Card Key", pocket: "key", price: 0, description: "Unlocks security shutter doors inside Silph Co. headquarters." },
  "gold-teeth": { id: "gold-teeth", name: "Gold Teeth", pocket: "key", price: 0, description: "A set of golden dentures lost by the Fuchsia Safari Zone Warden." },
  "secret-key": { id: "secret-key", name: "Secret Key", pocket: "key", price: 0, description: "The master key to the locked Cinnabar Island Gym." },
  "fishing-rod": { id: "fishing-rod", name: "Fishing Rod", pocket: "key", price: 0, description: "An all-waters Fishing Rod capable of hooking any Water Pokémon in Kanto's rivers, ponds, harbors, and seas." },
  "tri-pass": { id: "tri-pass", name: "Tri-Pass", pocket: "key", price: 0, description: "A ferry pass granting passage aboard the Seagallop to One, Two, and Three Island." },
  "rainbow-pass": { id: "rainbow-pass", name: "Rainbow Pass", pocket: "key", price: 0, description: "An upgraded ferry pass granting access to all seven Sevii Islands." },
  "ruby": { id: "ruby", name: "Ruby", pocket: "key", price: 0, description: "A radiant crimson gemstone unearthed beneath Mt. Ember for Celio's Network Machine." },
  "sapphire": { id: "sapphire", name: "Sapphire", pocket: "key", price: 0, description: "A luminous azure gemstone recovered from Team Rocket's Five Island Warehouse." },

  // HMs & Key TMs
  "hm01-cut": { id: "hm01-cut", name: "HM01 Cut", pocket: "tmhm", price: 0, moveId: "cut", isHm: true, fieldAction: "cut", description: "Teaches Cut. Slices down thin saplings blocking paths (requires Cascade Badge)." },
  "hm02-fly": { id: "hm02-fly", name: "HM02 Fly", pocket: "tmhm", price: 0, moveId: "fly", isHm: true, fieldAction: "fly", description: "Teaches Fly. Soars swiftly to any visited town (requires Thunder Badge)." },
  "hm03-surf": { id: "hm03-surf", name: "HM03 Surf", pocket: "tmhm", price: 0, moveId: "surf", isHm: true, fieldAction: "surf", description: "Teaches Surf. Crosses open water routes (requires Soul Badge)." },
  "hm04-strength": { id: "hm04-strength", name: "HM04 Strength", pocket: "tmhm", price: 0, moveId: "strength", isHm: true, fieldAction: "strength", description: "Teaches Strength. Moves heavy boulders in caves (requires Rainbow Badge)." },
  "hm05-flash": { id: "hm05-flash", name: "HM05 Flash", pocket: "tmhm", price: 0, moveId: "flash", isHm: true, fieldAction: "flash", description: "Teaches Flash. Illuminates pitch-dark caverns like Rock Tunnel (requires Boulder Badge)." },
  "tm39-rock-tomb": { id: "tm39-rock-tomb", name: "TM39 Rock Tomb", pocket: "tmhm", price: 0, moveId: "rock-tomb", description: "Teaches Rock Tomb. Hurls boulders that lower the foe's Speed." },
  "tm03-water-pulse": { id: "tm03-water-pulse", name: "TM03 Water Pulse", pocket: "tmhm", price: 0, moveId: "water-pulse", description: "Teaches Water Pulse. Attacks with a pulsing ring of water." },
  "tm28-dig": { id: "tm28-dig", name: "TM28 Dig", pocket: "tmhm", price: 0, moveId: "dig", description: "Teaches Dig. Burrows underground to strike on the next turn." },
  "tm34-shock-wave": { id: "tm34-shock-wave", name: "TM34 Shock Wave", pocket: "tmhm", price: 0, moveId: "shock-wave", description: "Teaches Shock Wave. A swift electric jolt that never misses." },
  "tm19-giga-drain": { id: "tm19-giga-drain", name: "TM19 Giga Drain", pocket: "tmhm", price: 0, moveId: "giga-drain", description: "Teaches Giga Drain. Steals half the damage dealt as HP." },
  "tm04-psychic": { id: "tm04-psychic", name: "TM29 Psychic", pocket: "tmhm", price: 0, moveId: "psychic", description: "Teaches Psychic. A powerful telekinetic blast." },
  "tm06-toxic": { id: "tm06-toxic", name: "TM06 Toxic", pocket: "tmhm", price: 0, moveId: "toxic", description: "Teaches Toxic. Inflicts severe poison." },
  "tm38-fire-blast": { id: "tm38-fire-blast", name: "TM38 Fire Blast", pocket: "tmhm", price: 0, moveId: "fire-blast", description: "Teaches Fire Blast. An intense inferno that may burn." },
  "tm26-earthquake": { id: "tm26-earthquake", name: "TM26 Earthquake", pocket: "tmhm", price: 0, moveId: "earthquake", description: "Teaches Earthquake. A devastating seismic tremor." },
  "tm13-ice-beam": { id: "tm13-ice-beam", name: "TM13 Ice Beam", pocket: "tmhm", price: 0, moveId: "ice-beam", description: "Teaches Ice Beam. Fires a freezing beam that may freeze the target." },
  "tm24-thunderbolt": { id: "tm24-thunderbolt", name: "TM24 Thunderbolt", pocket: "tmhm", price: 0, moveId: "thunderbolt", description: "Teaches Thunderbolt. A strong electric blast that may paralyze." }
};

export const BADGE_RANKS = [
  { rank: 1, roman: "I", title: "Initiate" },
  { rank: 2, roman: "II", title: "Challenger" },
  { rank: 3, roman: "III", title: "Contender" },
  { rank: 4, roman: "IV", title: "Veteran" },
  { rank: 5, roman: "V", title: "Ace" },
  { rank: 6, roman: "VI", title: "Elite" },
  { rank: 7, roman: "VII", title: "Master" },
  { rank: 8, roman: "VIII", title: "Grandmaster" },
  { rank: 9, roman: "IX", title: "Champion" },
  { rank: 10, roman: "X", title: "Legend" }
];

export function getBadgeRankInfo(wins) {
  const clamped = Math.max(1, Math.min(10, wins || 1));
  return BADGE_RANKS[clamped - 1];
}

export const BADGES = {
  "boulder-badge": { id: "boulder-badge", name: "Boulder Badge", gym: "Pewter Gym", leader: "Brock", hm: "Flash" },
  "cascade-badge": { id: "cascade-badge", name: "Cascade Badge", gym: "Cerulean Gym", leader: "Misty", hm: "Cut" },
  "thunder-badge": { id: "thunder-badge", name: "Thunder Badge", gym: "Vermilion Gym", leader: "Lt. Surge", hm: "Fly" },
  "rainbow-badge": { id: "rainbow-badge", name: "Rainbow Badge", gym: "Celadon Gym", leader: "Erika", hm: "Strength" },
  "soul-badge": { id: "soul-badge", name: "Soul Badge", gym: "Fuchsia Gym", leader: "Koga", hm: "Surf" },
  "marsh-badge": { id: "marsh-badge", name: "Marsh Badge", gym: "Saffron Gym", leader: "Sabrina", hm: "Obey Lv.70" },
  "volcano-badge": { id: "volcano-badge", name: "Volcano Badge", gym: "Cinnabar Gym", leader: "Blaine", hm: "Sp.Boost" },
  "earth-badge": { id: "earth-badge", name: "Earth Badge", gym: "Viridian Gym", leader: "Giovanni", hm: "All Obey" }
};

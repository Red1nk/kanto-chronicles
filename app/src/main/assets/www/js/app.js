import { GameEngine } from "./engine.js";
import { ITEMS, BADGES, getBadgeRankInfo } from "./items.js";
import { renderTextHpBar, expForLevel } from "./battle.js";

const engine = new GameEngine();

let activeTab = "explore";
let activeBagPocket = "items";
let pendingItemTargetId = null;

const topBarEl = document.getElementById("top-bar");
const mainPaneEl = document.getElementById("main-pane");
const controlDeckEl = document.getElementById("control-deck");
const tabBarEl = document.getElementById("tab-bar");

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function scrollMainToBottom() {
  const doScroll = () => {
    mainPaneEl.scrollTop = mainPaneEl.scrollHeight;
    const last = mainPaneEl.lastElementChild;
    if (last && typeof last.scrollIntoView === "function") {
      last.scrollIntoView({ block: "end", behavior: "auto" });
    }
  };
  doScroll();
  requestAnimationFrame(() => {
    doScroll();
    requestAnimationFrame(doScroll);
  });
}

function renderTopBar(state) {
  if (state.activeBattle) {
    const b = state.activeBattle;
    const enemy = b.enemyTeam[b.enemyIndex];
    const player = state.party[b.playerIndex];
    const eHp = renderTextHpBar(enemy.currentHp, enemy.maxHp);
    const pHp = renderTextHpBar(player.currentHp, player.maxHp);
    const eStatus = enemy.status !== "none" ? `<span class="status-tag">${esc(enemy.status)}</span>` : "";
    const pStatus = player.status !== "none" ? `<span class="status-tag">${esc(player.status)}</span>` : "";
    const foeCount = !b.isWild ? ` (${b.enemyTeam.filter((m) => m.currentHp > 0).length}/${b.enemyTeam.length})` : "";

    topBarEl.innerHTML = `
      <div class="battle-hud">
        <div class="combatant-row">
          <div class="combatant-meta">
            <span class="combatant-name">${b.isWild ? "Wild " : ""}${esc(enemy.name)}${eStatus}</span>
            <span class="combatant-sub">Lv. ${enemy.level}${foeCount}</span>
          </div>
          <div class="hp-text-bar ${eHp.cls}">
            <span>HP ${eHp.bar}</span>
            <span>${eHp.text}</span>
          </div>
        </div>
        <div class="battle-divider"></div>
        <div class="combatant-row">
          <div class="combatant-meta">
            <span class="combatant-name">${esc(player.name)}${pStatus}</span>
            <span class="combatant-sub">Lv. ${player.level}</span>
          </div>
          <div class="hp-text-bar ${pHp.cls}">
            <span>HP ${pHp.bar}</span>
            <span>${pHp.text}</span>
          </div>
        </div>
      </div>
    `;
    return;
  }

  const room = engine.getCurrentRoom();
  topBarEl.innerHTML = `
    <div class="header-explore">
      <div>
        <h1 class="location-title">${esc(room?.name || "Kanto")}</h1>
        <div class="location-region">${esc(room?.region || "Kanto Region")}</div>
      </div>
      <div class="header-stats">
        <span><strong>₽${state.money}</strong></span>
        <span>Badges: <strong>${state.badges.length}/8</strong></span>
      </div>
    </div>
  `;
}

function renderExploreTab(state) {
  const room = engine.getCurrentRoom();
  const dlg = state.activeDialogue;

  let html = "";

  if (state.activeSlots) {
    const coins = state.coins || 0;
    const res = state.lastSlotResult || { reels: ["7", "★", "7"], message: "Insert Coins and spin the reels! Match symbols to win Coins for the Prize Exchange.", kind: "system" };
    const msgCls = res.kind === "important" ? "log-important" : res.kind === "danger" ? "log-danger" : "log-system";
    html += `
      <h2 class="section-heading">Celadon Game Corner</h2>
      <div class="roster-item">
        <div class="roster-header">
          <span class="roster-name">Slot Machine</span>
          <span class="combatant-sub">Coins: ${coins} · Money: ₽${state.money}</span>
        </div>
        <div style="font-family:var(--font-mono);font-size:1.55rem;text-align:center;letter-spacing:0.18em;padding:14px 0;color:var(--accent-amber);">
          [ ${esc(res.reels[0])} ] [ ${esc(res.reels[1])} ] [ ${esc(res.reels[2])} ]
        </div>
        <div class="log-line ${msgCls}" style="border-bottom:none;text-align:center;">${esc(res.message)}</div>
        <div class="inline-actions">
          <button class="action-btn primary center-label" data-slot-spin="3">Spin (3 Coins)</button>
          <button class="action-btn primary center-label" data-slot-spin="15">5× Spin (15 Coins)</button>
        </div>
        <div class="inline-actions">
          <button class="action-btn center-label" data-buy-coins="50:1000">Buy 50 Coins (₽1000)</button>
          <button class="action-btn center-label" data-buy-coins="500:10000">Buy 500 Coins (₽10000)</button>
        </div>
      </div>

      <h3 class="section-heading" style="margin-top:14px;">Prize Exchange</h3>
      <div class="btn-stack">
        <button class="action-btn" data-redeem-prize="abra" ${coins < 180 ? "disabled" : ""}><span>Abra (Lv. 9)</span><span class="btn-sub">180 Coins</span></button>
        <button class="action-btn" data-redeem-prize="rare-candy" ${coins < 400 ? "disabled" : ""}><span>Rare Candy</span><span class="btn-sub">400 Coins</span></button>
        <button class="action-btn" data-redeem-prize="clefairy" ${coins < 500 ? "disabled" : ""}><span>Clefairy (Lv. 12)</span><span class="btn-sub">500 Coins</span></button>
        <button class="action-btn" data-redeem-prize="tm13-ice-beam" ${coins < 1500 ? "disabled" : ""}><span>TM13 Ice Beam</span><span class="btn-sub">1,500 Coins</span></button>
        <button class="action-btn" data-redeem-prize="tm24-thunderbolt" ${coins < 1500 ? "disabled" : ""}><span>TM24 Thunderbolt</span><span class="btn-sub">1,500 Coins</span></button>
        <button class="action-btn" data-redeem-prize="dratini" ${coins < 2800 ? "disabled" : ""}><span>Dratini (Lv. 18)</span><span class="btn-sub">2,800 Coins</span></button>
        <button class="action-btn" data-redeem-prize="scyther" ${coins < 5500 ? "disabled" : ""}><span>Scyther (Lv. 25)</span><span class="btn-sub">5,500 Coins</span></button>
        <button class="action-btn" data-redeem-prize="porygon" ${coins < 6500 ? "disabled" : ""}><span>Porygon (Lv. 26)</span><span class="btn-sub">6,500 Coins</span></button>
      </div>
    `;
    mainPaneEl.innerHTML = html;
    controlDeckEl.classList.remove("hidden");
    controlDeckEl.innerHTML = `<button class="action-btn center-label" data-close-slots="1">Step away from the machines</button>`;
    return;
  }

  if (state.activePc) {
    html += `<h2 class="section-heading">Bill's PC — Pokémon Storage</h2>`;
    html += `<div class="deck-label" style="margin-bottom:6px;">Your Party (${state.party.length}/6)</div><div class="btn-stack" style="margin-bottom:14px;">`;
    state.party.forEach((mon, idx) => {
      html += `
        <button class="action-btn" data-pc-deposit="${idx}" ${state.party.length <= 1 ? "disabled" : ""}>
          <span>${esc(mon.name)} (Lv. ${mon.level})</span>
          <span class="btn-sub">Deposit</span>
        </button>
      `;
    });
    html += `</div><div class="deck-label" style="margin-bottom:6px;">PC Box (${state.pcBox.length})</div>`;
    if (!state.pcBox.length) {
      html += `<p class="empty-note">No Pokémon stored in Bill's PC yet.</p>`;
    } else {
      html += `<div class="btn-stack">`;
      state.pcBox.forEach((mon, idx) => {
        html += `
          <button class="action-btn primary" data-pc-withdraw="${idx}" ${state.party.length >= 6 ? "disabled" : ""}>
            <span>${esc(mon.name)} (Lv. ${mon.level})</span>
            <span class="btn-sub">Withdraw</span>
          </button>
        `;
      });
      html += `</div>`;
    }
    mainPaneEl.innerHTML = html;
    controlDeckEl.classList.remove("hidden");
    controlDeckEl.innerHTML = `<button class="action-btn center-label" data-close-pc="1">Log off Bill's PC</button>`;
    return;
  }

  if (state.activeFly) {
    const flyable = engine.getDiscoveredCities();
    html += `<h2 class="section-heading">Fast Travel — Discovered Cities</h2>`;
    if (!flyable.length) {
      html += `<p class="empty-note">Explore Kanto to discover cities and towns you can fast travel to.</p>`;
    } else {
      html += `<div class="btn-stack">`;
      for (const r of flyable) {
        const isHere = r.id === state.currentRoomId;
        html += `
          <button class="action-btn ${isHere ? "" : "primary"}" data-fly-target="${esc(r.id)}" ${isHere ? "disabled" : ""}>
            <span>${esc(r.name)}</span>
            <span class="btn-sub">${isHere ? "Current location" : esc(r.region || "Kanto")}</span>
          </button>
        `;
      }
      html += `</div>`;
    }
    mainPaneEl.innerHTML = html;
    controlDeckEl.classList.remove("hidden");
    controlDeckEl.innerHTML = `<button class="action-btn center-label" data-close-fly="1">Cancel Fast Travel</button>`;
    return;
  }

  if (state.activeShop) {
    html += `<h2 class="section-heading">Poké Mart — ₽${state.money}</h2>`;
    html += `<div class="btn-stack">`;
    for (const itemId of state.activeShop) {
      const item = ITEMS[itemId];
      if (!item) continue;
      const owned = state.bag[itemId] || 0;
      html += `
        <button class="action-btn" data-buy="${esc(itemId)}" ${state.money < item.price ? "disabled" : ""}>
          <span>${esc(item.name)} <span class="btn-sub">(Owned: ${owned})</span></span>
          <span>₽${item.price}</span>
        </button>
      `;
    }
    html += `</div>`;
    mainPaneEl.innerHTML = html;
    controlDeckEl.classList.remove("hidden");
    controlDeckEl.innerHTML = `<button class="action-btn center-label" data-close-shop="1">Leave Poké Mart</button>`;
    return;
  }

  // Room prose (shown once cleanly at the top)
  if (room?.description) {
    html += `<p class="prose-block">${esc(room.description)}</p>`;
  }

  // Recent narrative log (events in this room in chronological order)
  const recent = state.log.slice(-10);
  if (recent.length) {
    html += `<div class="log-stream">`;
    for (const entry of recent) {
      const cls =
        entry.kind === "system"
          ? "log-system"
          : entry.kind === "important"
          ? "log-important"
          : entry.kind === "danger"
          ? "log-danger"
          : "";
      html += `<div class="log-line ${cls}">${esc(entry.text)}</div>`;
    }
    html += `</div>`;
  }

  // Active dialogue box at the bottom so auto-scroll always keeps it visible
  if (dlg) {
    html += `
      <div class="dialogue-box">
        <div class="dialogue-speaker">${esc(dlg.speaker)}</div>
        <p class="dialogue-text">${esc(dlg.text)}</p>
      </div>
    `;
  }

  mainPaneEl.innerHTML = html;
  scrollMainToBottom();

  // Thumb-zone control deck
  controlDeckEl.classList.remove("hidden");
  if (dlg) {
    const choices = (dlg.choices || []).filter((c) => engine.checkConditions(c));
    let deck = `<div class="btn-stack">`;
    choices.forEach((c, idx) => {
      deck += `<button class="action-btn primary" data-dialogue-choice="${idx}"><span>${esc(c.label)}</span></button>`;
    });
    if (!choices.length) {
      deck += `<button class="action-btn center-label" data-close-dialogue="1">Continue</button>`;
    }
    deck += `</div>`;
    controlDeckEl.innerHTML = deck;
    return;
  }

  let deck = "";

  // Room actions (Search Grass, Heal, Shop, NPCs, Inspect)
  const actions = (room?.actions || []).filter((a) => !a.hide_when_unavailable || engine.checkConditions(a));
  const hasGrass = (room?.wild_encounters || []).length > 0;
  const hasWater = Boolean(room?.has_water || (room?.water_encounters || []).length > 0);
  const hasCenter = Boolean(room?.pokecenter);
  const hasRestSpot = Boolean(room?.rest_spot);
  const hasMart = Array.isArray(room?.pokemart) && room.pokemart.length > 0;
  const hasGameCorner = Boolean(room?.game_corner);

  if (hasGrass || hasWater || hasCenter || hasRestSpot || hasMart || hasGameCorner || actions.length) {
    deck += `<div class="deck-label">Actions</div><div class="btn-stack">`;
    if (hasCenter) {
      deck += `<button class="action-btn heal" data-pokecenter="1"><span>Talk to Nurse Joy</span><span class="btn-sub">Heal all</span></button>`;
      deck += `<button class="action-btn" data-open-pc="1"><span>Access Bill's PC</span><span class="btn-sub">Box (${state.pcBox.length})</span></button>`;
    } else if (hasRestSpot) {
      deck += `<button class="action-btn heal" data-pokecenter="1"><span>${esc(room.rest_label || "Rest & recover")}</span><span class="btn-sub">Heal all</span></button>`;
    }
    if (hasMart) {
      deck += `<button class="action-btn" data-open-shop="1"><span>Browse Poké Mart</span><span class="btn-sub">Buy supplies</span></button>`;
    }
    if (hasGameCorner) {
      deck += `<button class="action-btn primary" data-open-slots="1"><span>Play Slots & Prize Exchange</span><span class="btn-sub">${state.coins || 0} Coins</span></button>`;
    }
    if (hasGrass) {
      deck += `<button class="action-btn primary" data-search-grass="1"><span>Search tall grass</span><span class="btn-sub">Wild encounter</span></button>`;
    }
    if (hasWater) {
      deck += `<button class="action-btn primary" data-fish-water="1"><span>Cast Fishing Rod</span><span class="btn-sub">Fish water</span></button>`;
    }
    for (const act of actions) {
      let sub = act.subtitle || "";
      if (act.type === "trainer" && act.trainer?.id) {
        const wins = state.trainerWins?.[act.trainer.id] || (state.defeatedTrainers?.[act.trainer.id] ? 1 : 0);
        if (wins > 0) {
          if (act.trainer.id.startsWith("gym_")) {
            const nextRank = Math.min(10, wins + 1);
            const rInfo = getBadgeRankInfo(nextRank);
            sub = wins >= 10 ? `Rank X · Legend (Rematch)` : `Rank ${rInfo.roman} · ${rInfo.title}`;
          } else {
            sub = `Rematch #${wins + 1}`;
          }
        }
      }
      deck += `
        <button class="action-btn" data-room-action="${esc(act.id)}">
          <span>${esc(act.label)}</span>
          ${sub ? `<span class="btn-sub">${esc(sub)}</span>` : ""}
        </button>
      `;
    }
    deck += `</div>`;
  }

  // Separate Exits into Compass/Roads vs. Enterable Buildings/Doors for open-world feel
  const exits = room?.exits || [];
  const compassRegex = /^(north|south|east|west|upstairs|downstairs|outside|exit|back|climb|descend|ladder|stairs|proceed|return)/i;
  const buildingExits = exits.filter((ex) => ex.kind === "building" || (!ex.kind && !compassRegex.test(ex.direction)));
  const travelExits = exits.filter((ex) => !buildingExits.includes(ex));

  if (buildingExits.length) {
    deck += `<div class="deck-label">Buildings & Doors</div><div class="btn-grid-2">`;
    for (const ex of buildingExits) {
      const targetName = engine.rooms[ex.target]?.name || ex.label || ex.target;
      deck += `
        <button class="action-btn" data-move-target="${esc(ex.target)}">
          <span>${esc(ex.direction)}</span>
          <span class="btn-sub">${esc(targetName)}</span>
        </button>
      `;
    }
    deck += `</div>`;
  }

  if (travelExits.length || (engine.canFastTravelNow() && engine.getDiscoveredCities().length >= 2)) {
    deck += `<div class="deck-label">Walk / Directions</div><div class="btn-grid-2">`;
    for (const ex of travelExits) {
      const targetName = engine.rooms[ex.target]?.name || ex.label || ex.target;
      deck += `
        <button class="action-btn" data-move-target="${esc(ex.target)}">
          <span>${esc(ex.direction)}</span>
          <span class="btn-sub">${esc(targetName)}</span>
        </button>
      `;
    }
    if (engine.canFastTravelNow() && engine.getDiscoveredCities().length >= 2) {
      deck += `
        <button class="action-btn primary" data-open-fast-travel="1">
          <span>Fast Travel</span>
          <span class="btn-sub">${engine.getDiscoveredCities().length} cities</span>
        </button>
      `;
    }
    deck += `</div>`;
  }

  controlDeckEl.innerHTML = deck;
}

function renderBattleView(state) {
  const b = state.activeBattle;
  const player = state.party[b.playerIndex];

  // Combat log in middle pane
  let html = `<div class="log-stream">`;
  for (const entry of b.logs.slice(-20)) {
    const cls =
      entry.kind === "system"
        ? "log-system"
        : entry.kind === "important"
        ? "log-important"
        : entry.kind === "danger"
        ? "log-danger"
        : "";
    html += `<div class="log-line ${cls}">${esc(entry.text)}</div>`;
  }
  html += `</div>`;
  mainPaneEl.innerHTML = html;
  scrollMainToBottom();

  // Bottom 2x2 grid or sub-menu
  controlDeckEl.classList.remove("hidden");

  if (b.subMenu === "fight") {
    let deck = `<div class="btn-grid-2">`;
    player.moves.forEach((slot, idx) => {
      const m = engine.db.moves[slot.moveId] || { name: slot.moveId, type: "normal" };
      deck += `
        <button class="action-btn primary" data-battle-move="${idx}" ${slot.currentPp <= 0 ? "disabled" : ""}>
          <span>${esc(m.name)}<br><span class="btn-sub">${esc(m.type)}</span></span>
          <span class="btn-sub">${slot.currentPp}/${slot.maxPp}</span>
        </button>
      `;
    });
    deck += `</div><button class="action-btn center-label" data-battle-menu="root">Back</button>`;
    controlDeckEl.innerHTML = deck;
    return;
  }

  if (b.subMenu === "bag") {
    const usable = Object.entries(state.bag)
      .filter(([id, qty]) => {
        const it = ITEMS[id];
        return qty > 0 && it && it.pocket === "items" && (it.catchMultiplier || it.healAmount || it.fullHealHp || it.curesStatus || it.curesAllStatus);
      });
    let deck = `<div class="btn-stack">`;
    if (!usable.length) {
      deck += `<div class="empty-note">No usable battle items in your Bag.</div>`;
    } else {
      for (const [id, qty] of usable) {
        const it = ITEMS[id];
        deck += `
          <button class="action-btn" data-battle-item="${esc(id)}">
            <span>${esc(it.name)}</span>
            <span class="btn-sub">x${qty}</span>
          </button>
        `;
      }
    }
    deck += `<button class="action-btn center-label" data-battle-menu="root">Back</button></div>`;
    controlDeckEl.innerHTML = deck;
    return;
  }

  if (b.subMenu === "party") {
    let deck = `<div class="btn-stack">`;
    state.party.forEach((mon, idx) => {
      const disabled = mon.currentHp <= 0 || idx === b.playerIndex;
      deck += `
        <button class="action-btn" data-battle-switch="${idx}" ${disabled ? "disabled" : ""}>
          <span>${esc(mon.name)} (Lv. ${mon.level})</span>
          <span class="btn-sub">HP ${mon.currentHp}/${mon.maxHp}</span>
        </button>
      `;
    });
    if (!b.mustSwitch) {
      deck += `<button class="action-btn center-label" data-battle-menu="root">Back</button>`;
    }
    deck += `</div>`;
    controlDeckEl.innerHTML = deck;
    return;
  }

  controlDeckEl.innerHTML = `
    <div class="btn-grid-2">
      <button class="action-btn primary center-label" data-battle-menu="fight">Fight</button>
      <button class="action-btn center-label" data-battle-menu="bag">Bag</button>
      <button class="action-btn center-label" data-battle-menu="party">Pokémon</button>
      <button class="action-btn center-label" data-battle-run="1">Run</button>
    </div>
  `;
}

function renderPartyTab(state) {
  controlDeckEl.classList.add("hidden");
  const expOn = state.expShareEnabled !== false;
  let html = `<h2 class="section-heading">Party (${state.party.length}/6) <span class="btn-sub">· Exp. Share ${expOn ? "ON" : "OFF"}</span></h2>`;

  if (pendingItemTargetId) {
    const it = ITEMS[pendingItemTargetId];
    html += `<p class="prose-muted">Select a Pokémon to use ${esc(it?.name || pendingItemTargetId)} on:</p>`;
  }

  if (!state.party.length) {
    html += `<p class="empty-note">You don't have any Pokémon yet. Step outside Pallet Town to meet Professor Oak.</p>`;
  } else {
    state.party.forEach((mon, idx) => {
      const hp = renderTextHpBar(mon.currentHp, mon.maxHp);
      const nextExp = expForLevel(mon.level + 1);
      const sp = engine.db.pokemon[mon.speciesId];
      const statusTag = mon.status !== "none" ? `<span class="status-tag">${esc(mon.status)}</span>` : "";

      html += `
        <div class="roster-item">
          <div class="roster-header">
            <span class="roster-name">${idx === 0 ? "★ " : ""}${esc(mon.name)}${statusTag}</span>
            <span class="combatant-sub">Lv. ${mon.level} · ${esc((sp?.types || []).join(" / "))}</span>
          </div>
          <div class="hp-text-bar ${hp.cls}">
            <span>HP ${hp.bar}</span>
            <span>${hp.text}</span>
          </div>
          <div class="roster-stats">
            ATK ${mon.attack} · DEF ${mon.defense} · SPA ${mon.spAttack} · SPD ${mon.spDefense} · SPE ${mon.speed}<br>
            EXP ${mon.exp} / ${nextExp}
          </div>
          <div class="move-list">
            ${mon.moves
              .map((s) => {
                const m = engine.db.moves[s.moveId] || { name: s.moveId, type: "normal" };
                return `<div class="move-pill">${esc(m.name)} <span class="btn-sub">(${s.currentPp}/${s.maxPp})</span></div>`;
              })
              .join("")}
          </div>
          <div class="inline-actions">
            ${
              pendingItemTargetId
                ? `<button class="action-btn primary center-label" data-apply-item-idx="${idx}">Use ${esc(ITEMS[pendingItemTargetId]?.name)}</button>`
                : idx > 0
                ? `<button class="action-btn center-label" data-set-lead="${idx}">Make lead</button>`
                : ""
            }
          </div>
        </div>
      `;
    });
  }

  // Field HMs available
  const hms = ["cut", "fly", "surf", "strength", "flash"].filter((h) => engine.canUseHm(h));
  if (hms.length) {
    html += `<h3 class="section-heading">Field HMs</h3><div class="inline-actions">`;
    for (const h of hms) {
      html += `<button class="action-btn center-label" data-field-hm="${h}">Use ${h.charAt(0).toUpperCase() + h.slice(1)}</button>`;
    }
    html += `</div>`;
  }

  if (state.pcBox.length) {
    html += `<h3 class="section-heading" style="margin-top:16px;">Bill's PC (${state.pcBox.length})</h3>`;
    html += `<p class="prose-muted">${state.pcBox.map((p) => `${p.name} (Lv.${p.level})`).join(", ")}</p>`;
  }

  if (pendingItemTargetId) {
    html += `<button class="action-btn center-label" data-cancel-item="1" style="margin-top:10px;">Cancel item</button>`;
  }

  mainPaneEl.innerHTML = html;
}

function renderBagTab(state) {
  controlDeckEl.classList.add("hidden");
  let html = `
    <h2 class="section-heading">Bag</h2>
    <div class="sub-tabs">
      <button class="sub-tab ${activeBagPocket === "items" ? "active" : ""}" data-pocket="items">Items</button>
      <button class="sub-tab ${activeBagPocket === "key" ? "active" : ""}" data-pocket="key">Key</button>
      <button class="sub-tab ${activeBagPocket === "tmhm" ? "active" : ""}" data-pocket="tmhm">TM/HM</button>
      <button class="sub-tab ${activeBagPocket === "badges" ? "active" : ""}" data-pocket="badges">Badges</button>
    </div>
  `;

  if (activeBagPocket === "badges") {
    if (!state.badges.length) {
      html += `<p class="empty-note">No Gym Badges earned yet. Challenge Brock at the Pewter City Gym for your first badge.</p>`;
    } else {
      html += `<div class="btn-stack">`;
      for (const bId of state.badges) {
        const b = BADGES[bId];
        const wins = state.badgeRanks?.[bId] || 1;
        const rInfo = getBadgeRankInfo(wins);
        html += `
          <div class="roster-item">
            <div class="roster-header">
              <span class="roster-name">${esc(b?.name || bId)} — Rank ${rInfo.roman}</span>
              <span class="combatant-sub">${esc(rInfo.title)}</span>
            </div>
            <div class="roster-stats">Leader: ${esc(b?.leader || "")} (${esc(b?.gym || "")}) · Wins: ${wins}/10 · Unlocks: ${esc(b?.hm || "")}</div>
          </div>
        `;
      }
      html += `</div>`;
    }
    mainPaneEl.innerHTML = html;
    return;
  }

  const entries = Object.entries(state.bag)
    .filter(([id, qty]) => qty > 0 && ITEMS[id]?.pocket === activeBagPocket);

  if (!entries.length) {
    html += `<p class="empty-note">This pocket is empty.</p>`;
  } else {
    html += `<div class="btn-stack">`;
    for (const [id, qty] of entries) {
      const it = ITEMS[id];
      const usableOnParty = Boolean(
        it.healAmount || it.fullHealHp || it.curesStatus || it.curesAllStatus || it.revives || it.levelUp || it.evolutionStone || it.moveId
      );
      html += `
        <div class="roster-item">
          <div class="roster-header">
            <span class="roster-name">${esc(it.name)}</span>
            <span class="combatant-sub">x${qty}</span>
          </div>
          <div class="roster-stats">${esc(it.description)}</div>
          ${
            usableOnParty && state.party.length
              ? `<button class="action-btn center-label" data-pick-item="${esc(id)}">Use on Pokémon</button>`
              : ""
          }
        </div>
      `;
    }
    html += `</div>`;
  }

  mainPaneEl.innerHTML = html;
}

function renderDexTab(state) {
  controlDeckEl.classList.add("hidden");
  const seenList = state.pokedexSeen
    .map((id) => engine.db.pokemon[id])
    .filter(Boolean)
    .sort((a, b) => a.dexNumber - b.dexNumber);

  let html = `
    <h2 class="section-heading">Pokédex</h2>
    <p class="prose-muted" style="margin-top:-6px;margin-bottom:14px;">
      Entries unlocked on encounter — Seen: ${seenList.length}/151 · Caught: ${state.pokedexCaught.length}/151
    </p>
  `;

  if (!seenList.length) {
    html += `<p class="empty-note">No Pokémon encountered yet. Every new Pokémon you meet in tall grass or trainer battles automatically unlocks its Pokédex entry here.</p>`;
  } else {
    for (const sp of seenList) {
      const num = String(sp.dexNumber).padStart(3, "0");
      const caught = state.pokedexCaught.includes(sp.id);
      const s = sp.baseStats;
      html += `
        <div class="roster-item">
          <div class="roster-header">
            <span class="roster-name">#${num} ${esc(sp.name)}</span>
            <span class="combatant-sub">${esc(sp.types.join(" / "))} · ${caught ? "Caught ★" : "Seen"}</span>
          </div>
          <p class="prose-block" style="font-size:0.92rem;margin:6px 0 8px;">${esc(sp.flavorText || "No Pokédex notes recorded.")}</p>
          <div class="roster-stats">
            Base Stats — HP ${s.hp} · ATK ${s.attack} · DEF ${s.defense} · SPA ${s.spAttack} · SPD ${s.spDefense} · SPE ${s.speed}
          </div>
        </div>
      `;
    }
  }

  mainPaneEl.innerHTML = html;
}

function renderSystemTab(state) {
  controlDeckEl.classList.add("hidden");
  const actsSummary = engine.loadedActs
    .map((a) => `${a.title} (${a.roomCount} rooms)`)
    .join("<br>");

  mainPaneEl.innerHTML = `
    <h2 class="section-heading">System & Story Mods</h2>
    <div class="roster-item">
      <div class="roster-header">
        <span class="roster-name">Auto-save active</span>
        <span class="combatant-sub">Pokédex ${state.pokedexCaught.length}/${state.pokedexSeen.length}</span>
      </div>
      <div class="roster-stats">
        Loaded chapters:<br>${actsSummary || "None"}
      </div>
    </div>

    <div class="roster-item">
      <div class="roster-header">
        <span class="roster-name">Export / Import JSON</span>
      </div>
      <div class="roster-stats">Paste a save export or a custom Kanto Act JSON chapter below to load it directly on your phone.</div>
      <textarea id="json-io" class="json-box" placeholder="Paste Save JSON or Act Mod JSON here..."></textarea>
      <div class="inline-actions">
        <button class="action-btn center-label" data-export-json="1">Export save</button>
        <button class="action-btn primary center-label" data-import-json="1">Import JSON</button>
      </div>
    </div>

    <div class="roster-item">
      <div class="roster-header">
        <span class="roster-name">Exp. Share (Built-in)</span>
        <span class="combatant-sub">${state.expShareEnabled !== false ? "Active (50% bench EXP)" : "Off"}</span>
      </div>
      <div class="roster-stats">All healthy party Pokémon automatically share 50% EXP from every battle.</div>
      <button class="action-btn center-label" data-toggle-exp-share="1">
        ${state.expShareEnabled !== false ? "Turn Exp. Share OFF" : "Turn Exp. Share ON"}
      </button>
    </div>

    <div class="roster-item">
      <button class="action-btn center-label" data-reset-game="1">Start new adventure</button>
    </div>
  `;
}

function renderPendingMoveLearn(state) {
  const req = state.pendingMoveLearns[0];
  const mon = state.party.find((p) => p.uid === req.partyUid);
  const newMove = engine.db.moves[req.moveId];
  if (!mon || !newMove) {
    engine.resolvePendingMoveLearn(-1);
    return;
  }

  const powerTxt = newMove.power > 0 ? `Power ${newMove.power}` : "Status";
  mainPaneEl.innerHTML = `
    <h2 class="section-heading">${esc(mon.name)} wants to learn ${esc(newMove.name)}!</h2>
    <p class="prose-block">
      ${esc(mon.name)} already knows 4 moves. Choose an existing move to replace, or keep its current moveset.
    </p>
    <div class="roster-item">
      <div class="roster-header">
        <span class="roster-name">New: ${esc(newMove.name)}</span>
        <span class="combatant-sub">${esc(newMove.type)} · ${esc(newMove.category)}</span>
      </div>
      <div class="roster-stats">${powerTxt} · Accuracy ${newMove.accuracy || 100}% · PP ${newMove.maxPp}</div>
    </div>
  `;

  controlDeckEl.classList.remove("hidden");
  let deck = `<div class="deck-label">Replace which move?</div><div class="btn-stack">`;
  mon.moves.forEach((slot, idx) => {
    const m = engine.db.moves[slot.moveId] || { name: slot.moveId, type: "normal", power: 0 };
    const pTxt = m.power > 0 ? `Pow ${m.power}` : "Status";
    deck += `
      <button class="action-btn primary" data-replace-move="${idx}">
        <span>Forget ${esc(m.name)}</span>
        <span class="btn-sub">${esc(m.type)} · ${pTxt}</span>
      </button>
    `;
  });
  deck += `<button class="action-btn center-label" data-replace-move="-1">Do not learn ${esc(newMove.name)}</button></div>`;
  controlDeckEl.innerHTML = deck;
  scrollMainToBottom();
}

function render(state) {
  renderTopBar(state);

  // Lock tabs during battle or move-learn choice
  const inBattle = Boolean(state.activeBattle);
  const hasPendingMove = !inBattle && Array.isArray(state.pendingMoveLearns) && state.pendingMoveLearns.length > 0;
  for (const btn of tabBarEl.querySelectorAll(".tab-btn")) {
    btn.disabled = inBattle || hasPendingMove;
    btn.classList.toggle("active", !inBattle && !hasPendingMove && btn.dataset.tab === activeTab);
  }

  if (inBattle) {
    renderBattleView(state);
    return;
  }

  if (hasPendingMove) {
    renderPendingMoveLearn(state);
    return;
  }

  if (activeTab === "explore") renderExploreTab(state);
  else if (activeTab === "party") renderPartyTab(state);
  else if (activeTab === "bag") renderBagTab(state);
  else if (activeTab === "dex") renderDexTab(state);
  else if (activeTab === "system") renderSystemTab(state);
}

// Event delegation
document.addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;

  if (btn.dataset.tab) {
    pendingItemTargetId = null;
    activeTab = btn.dataset.tab;
    render(engine.state);
    return;
  }
  if (btn.dataset.moveTarget) {
    engine.moveToRoom(btn.dataset.moveTarget);
    return;
  }
  if (btn.dataset.roomAction) {
    engine.triggerRoomAction(btn.dataset.roomAction);
    return;
  }
  if (btn.dataset.searchGrass) {
    engine.searchTallGrass();
    return;
  }
  if (btn.dataset.fishWater) {
    engine.fishWater();
    return;
  }
  if (btn.dataset.pokecenter) {
    engine.usePokeCenter();
    return;
  }
  if (btn.dataset.openSlots) {
    engine.openSlots();
    return;
  }
  if (btn.dataset.closeSlots) {
    engine.closeSlots();
    return;
  }
  if (btn.dataset.slotSpin) {
    engine.spinSlots(Number(btn.dataset.slotSpin));
    return;
  }
  if (btn.dataset.buyCoins) {
    const [amt, cost] = btn.dataset.buyCoins.split(":").map(Number);
    engine.buyGameCoins(amt, cost);
    return;
  }
  if (btn.dataset.redeemPrize) {
    engine.redeemGamePrize(btn.dataset.redeemPrize);
    return;
  }
  if (btn.dataset.openShop) {
    engine.openShop();
    return;
  }
  if (btn.dataset.closeShop) {
    engine.closeShop();
    return;
  }
  if (btn.dataset.openPc) {
    engine.openPc();
    return;
  }
  if (btn.dataset.closePc) {
    engine.closePc();
    return;
  }
  if (btn.dataset.pcDeposit !== undefined) {
    engine.depositPokemon(Number(btn.dataset.pcDeposit));
    return;
  }
  if (btn.dataset.pcWithdraw !== undefined) {
    engine.withdrawPokemon(Number(btn.dataset.pcWithdraw));
    return;
  }
  if (btn.dataset.openFastTravel) {
    engine.openFastTravel();
    return;
  }
  if (btn.dataset.flyTarget) {
    activeTab = "explore";
    engine.flyToTown(btn.dataset.flyTarget);
    return;
  }
  if (btn.dataset.closeFly) {
    engine.closeFly();
    return;
  }
  if (btn.dataset.buy) {
    engine.buyItem(btn.dataset.buy);
    return;
  }
  if (btn.dataset.dialogueChoice !== undefined) {
    engine.chooseDialogueOption(Number(btn.dataset.dialogueChoice));
    return;
  }
  if (btn.dataset.closeDialogue) {
    engine.closeDialogue();
    return;
  }

  // Battle controls
  if (btn.dataset.replaceMove !== undefined) {
    engine.resolvePendingMoveLearn(Number(btn.dataset.replaceMove));
    return;
  }
  if (btn.dataset.battleMenu) {
    engine.setBattleSubMenu(btn.dataset.battleMenu === "root" ? null : btn.dataset.battleMenu);
    return;
  }
  if (btn.dataset.battleMove !== undefined) {
    engine.battleUseMove(Number(btn.dataset.battleMove));
    return;
  }
  if (btn.dataset.battleItem) {
    engine.battleUseItem(btn.dataset.battleItem);
    return;
  }
  if (btn.dataset.battleSwitch !== undefined) {
    engine.battleSwitchPokemon(Number(btn.dataset.battleSwitch));
    return;
  }
  if (btn.dataset.battleRun) {
    engine.battleRun();
    return;
  }

  // Party & Bag controls
  if (btn.dataset.pocket) {
    activeBagPocket = btn.dataset.pocket;
    render(engine.state);
    return;
  }
  if (btn.dataset.pickItem) {
    pendingItemTargetId = btn.dataset.pickItem;
    activeTab = "party";
    render(engine.state);
    return;
  }
  if (btn.dataset.applyItemIdx !== undefined && pendingItemTargetId) {
    const id = pendingItemTargetId;
    pendingItemTargetId = null;
    engine.useItemOutsideBattle(id, Number(btn.dataset.applyItemIdx));
    return;
  }
  if (btn.dataset.cancelItem) {
    pendingItemTargetId = null;
    render(engine.state);
    return;
  }
  if (btn.dataset.setLead !== undefined) {
    engine.setLeadPokemon(Number(btn.dataset.setLead));
    return;
  }
  if (btn.dataset.fieldHm) {
    if (btn.dataset.fieldHm === "fly") activeTab = "explore";
    engine.useFieldHm(btn.dataset.fieldHm);
    return;
  }

  // System controls
  if (btn.dataset.exportJson) {
    const box = document.getElementById("json-io");
    if (box) {
      box.value = engine.exportSaveJson();
      box.select();
    }
    return;
  }
  if (btn.dataset.importJson) {
    const box = document.getElementById("json-io");
    if (box && box.value.trim()) {
      try {
        const res = engine.importJsonPayload(box.value.trim());
        alert(res.type === "mod" ? `Loaded mod (${res.count} rooms)!` : "Save imported!");
        activeTab = "explore";
        render(engine.state);
      } catch (err) {
        alert(`Import failed: ${err.message}`);
      }
    }
    return;
  }
  if (btn.dataset.toggleExpShare) {
    engine.toggleExpShare();
    return;
  }
  if (btn.dataset.resetGame) {
    if (confirm("Reset your Kanto save file and begin a new adventure?")) {
      engine.resetGame();
      activeTab = "explore";
      render(engine.state);
    }
  }
});

// Register PWA service worker (skip inside Android WebView wrapper)
if ("serviceWorker" in navigator && !navigator.userAgent.includes("KantoChroniclesAndroid")) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

engine.subscribe(render);
engine.init().catch((err) => {
  mainPaneEl.innerHTML = `<p class="prose-block">Failed to load Kanto data: ${esc(err.message)}. Serve this folder over HTTP (e.g. npx serve .) to run the PWA.</p>`;
});

import { pressure } from "./encounters.mjs";
import { mutationDamage, mutationReach, mutateLanding } from "./mutations.mjs";
import { onLanding, resolvePoint } from "./momentum.mjs";
import { powerBounce, maxCharge } from "./techniques.mjs";
import { bases, fused, powers, recipes, possible, fusionKey } from "./fusion.mjs";
export { bases, recipes } from "./fusion.mjs";
// Serializable rules. All clocks are completed points, never animation frames.
export const floors = [
  [
    "Kai",
    80,
    "Volt",
    "Magnet",
    "Standard",
    4,
    "Move him wide. Three Magnet returns arm +15 damage.",
  ],
  [
    "Mira",
    110,
    "Fire",
    "Magma",
    "Standard",
    3,
    "Watch for her raised bat. Block the smash early and aim away from her.",
  ],
  [
    "Yuna",
    145,
    "Ice",
    "Standard",
    "Cryo",
    3,
    "Use short movements while frosted. Mix drives with soft pushes.",
  ],
  [
    "Vikram",
    185,
    "Venom",
    "Vampire",
    "Standard",
    2,
    "Lift his chop and attack the corner. His winning returns heal 10 HP.",
  ],
  [
    "Ezra",
    205,
    "Thunder",
    "Magnet",
    "Standard",
    3,
    "Block his fast drives early. Thunder chips your HP and slows your recovery.",
  ],
  [
    "Rex",
    250,
    "Gravity",
    "Standard",
    "Mirror",
    2,
    "Bait Mirror with a plain shot. Expect wide attacks below 125 HP.",
  ],
].map(([name, hp, element, FH, BH, cadence, tip]) => ({
  name,
  hp,
  element,
  FH,
  BH,
  cadence,
  tip,
}));
export const elements = {
  Fire: [
    "#ff6620",
    "Inferno",
    "20% faster bounce. Untouched winners deal double and burn for two ticks.",
  ],
  Ice: [
    "#84daff",
    "Frostbite",
    "Slows lateral recovery by 25% this rally and next.",
  ],
  Volt: ["#ffd33a", "Shock", "Deals 5 chip on paddle contact."],
  Venom: [
    "#b2f234",
    "Acid",
    "Poison on a direct loss or contact over the puddle. 4 per stack for two ticks.",
  ],
  Gravity: [
    "#bd86ff",
    "Void",
    "35% lower rebound and a 20% smaller sweet spot.",
  ],
  Gale: ["#39e6d3", "Crosswind", "Kicks 1.25 m/s to your right after the bounce."],
  Bloom: ["#ff8bad", "Renewal", "Heal 5 HP and clear frost, burn and poison on a legal bounce."],
  Echo: ["#e0acff", "Overtone", "+18 mm reach this rally. Win after a return for +7 damage."],
  ...fused,
};
export const rubbers = {
  Magnet: [
    "FH/BH",
    "35 mm extra reach. Three legal returns arm +15 on your next win.",
  ],
  Magma: ["FH", "Smash at 8 m/s to fire Inferno. Winning smashes add 5 against burning rivals."],
  Cryo: ["BH", "Block at 6 m/s to send Ice. A fast block also clears your frost."],
  Vampire: ["FH", "Heal 10 HP with a winning return, plus 5 against a poisoned rival."],
  Cyclone: ["FH", "Drive, loop or smash for a Gale kick. Win wide of 45 cm for +8."],
  Lotus: ["BH", "Your first block cleanses and gains 6 shield. A soft block sends Bloom."],
  Prism: ["FH/BH", "Switch faces between legal returns for +6 damage, twice per rally. First hit sends Echo."],
  Mirror: [
    "BH",
    "Reflect a base ball on a block, cancel its chip and add 5 on a reflected win.",
  ],
};
export const perks = {
  Shatter: "Beat a frosted rival with Fire, Steam or a smash for ×2.5 damage.",
  Wildfire: "Beat a burning rival to refresh Burn at 10 per tick.",
  "Static Shield":
    "Your first Magnet block each rally absorbs up to 10 damage.",
  Slipstream: "Land beyond 45 cm from centre for +7 on a winning shot.",
  Rooted: "Win with a shield left to heal 8 HP.",
  Rhythm: "At four legal returns deal +10 on a rally win.",
  Adrenaline: "Win below 30 HP for +10 damage.",
};
const basics = bases;
export const trials = [
  ["Rush", "Both sides bounce 12% faster.", "Fire", "Gale"],
  ["Fortress", "Your rival starts each rally with 7 shield. Pierce or build momentum.", "Bloom", "Gravity"],
  ["Crosswind", "Every bounce kicks toward alternating sidelines.", "Gale", "Venom"],
  ["Attrition", "Your healing during rallies is halved. Protect your HP.", "Venom", "Echo"],
  ["High stakes", "Every rally starts at 25 damage.", "Volt", "Fire"],
  ["Blackout", "Every rival serve is fused. Win longer rallies for bonus damage.", "Echo", "Ice"],
];
const owns = (r, name) => r.road?.relics.includes(name);
export function trial(r) {
  if (r.road) return trials[r.road.foe?.rule] || null;
  return r.lap ? trials[(r.floor + r.lap - 1) % trials.length] : null;
}
export function rivalFor(r, floor = r.floor) {
  if (r.road?.foe) return r.road.foe;
  const rival = floors[floor];
  if (!r.lap) return rival;
  const [, , a, b] = trial({ ...r, floor });
  return { ...rival, hp: rival.hp + 20 * r.lap,
    element: fusionKey(a, b), cadence: trial({ ...r, floor })[0] === "Blackout" ? 1 : 2 };
}
export function climb(r) {
  if (r.phase !== "won") return;
  r.lap = (r.lap || 0) + 1;
  r.floor = -1;
  r.phase = "route";
  r.team[0].hp = r.team[0].max;
  advance(r);
  r.stats.history.pop();
}
export function toggleTrial(r) {
  if (r.id || r.phase !== "intro") return;
  r.lap = r.lap ? 0 : 1;
  const f = rivalFor(r);
  r.team[1] = fighter(f.hp, f.FH, f.BH);
}
export function selectKit(r, kit, first, second) {
  if (r.phase !== "intro" || r.id || !bases.includes(first) || !bases.includes(second)) return;
  r.pocket = [first, second];
  r.starter = first;
  r.team[0] = fighter(100);
  r.team[0][kit.face] = kit.rubber;
  r.team[0].perks = [kit.perk];
  r.loaded = -1;
}
function draw(r, list) {
  r.draft = (Math.imul(1664525, r.draft) + 1013904223) >>> 0;
  return list[Math.floor((r.draft / 4294967296) * list.length)];
}
export function fighter(hp, FH = "Standard", BH = "Standard") {
  return {
    hp,
    max: hp,
    FH,
    BH,
    perks: [],
    mag: 0,
    frost: 0,
    burn: 0,
    heat: 0,
    poison: 0,
    stacks: 0,
    pool: null,
    shield: 0,
  };
}
export function createRun(seed = Date.now() >>> 0) {
  return {
    version: 2,
    seed,
    draft: seed ^ 0xa511e9b3,
    ai: seed,
    floor: 0,
    coins: 0,
    pocket: ["Fire", "Fire"],
    loaded: -1,
    team: [fighter(100), fighter(80, "Magnet")],
    point: 0,
    id: 0,
    phase: "intro",
    stats: { dealt: 0, longest: 0, rallies: 0, history: [] },
  };
}
export const serving = (r) => Math.floor(r.point / 2) % 2;
export function enraged(r) {
  return !!r.road?.foe?.boss && r.team[1].hp <= r.team[1].max / 2;
}
export const firstClub = r => !!r.road && !r.lap && !r.road.path.length && !r.road.foe?.boss;
export function charge(r) {
  if (!serving(r)) return r.pocket[r.loaded] || null;
  const f = rivalFor(r),
    nth = Math.floor(r.point / 4) * 2 + (r.point % 2) + 1;
  // Introduce powered service after the player has faced a standard serve.
  if (firstClub(r) && nth === 1) return null;
  const cadence = f.tactic==="Tempo" ? Math.min(2,f.cadence) : f.cadence;
  return enraged(r) || nth === 1 || nth % cadence === 0 ? f.element : null;
}
export const pot = (r) => pressure(r) + (trial(r)?.[0] === "High stakes" ? 25 : 15) +
  (trial(r)?.[0] === "Blackout" ? 8 : 5) * Math.min(3, Math.floor((r.returns || 0) / 3));
function damage(r, i, amount, reason, ignore = false) {
  const p = r.team[i],
    blocked = ignore ? 0 : Math.min(amount, p.shield);
  p.shield -= blocked;
  const loss = Math.min(p.hp, amount - blocked);
  p.hp -= loss;
  if (!i && !p.hp && owns(r,"Phoenix Feather") && !r.road.revived) {
    p.hp = 15;
    r.road.revived = true;
    reason = "Phoenix Feather";
  }
  if (i) r.stats.dealt += loss;
  const event = { id: r.id + "-" + r.events.length, i, loss, blocked, reason };
  r.events.push(event);
  return event;
}
function opening(r) {
  r.events = [];
  r.used = [false, false];
  r.guarded = [false, false];
  r.chip = [0, 0];
  r.returns = 0;
  r.coldBlock = false;
  r.techBonus = 0;
  if (r.road) {
    r.combo = r.perfectStreak = 0;
    r.mutationHits = [0, 0];
    r.arcStart = null;
    r.railPierce = r.emberWall = r.regrow = r.windWall = r.tailwind = false;
  }
  r.last = null;
  r.enchants = [{}, {}];
  r.chain = [0, 0];
  r.lastFace = [null, null];
  r.lotus = [false, false];
  r.shot = null;
  r.team[1].shield = (trial(r)?.[0] === "Fortress" ? 7 : 0) +
    (r.road?.foe?.tactic==="Armor" ? 5 : 0);
  if (r.road && !r.point) r.team[0].shield =
    (r.road.blade === "Allround" ? 5 : 0) + (owns(r,"Dragon Scale") ? 12 : 0);
  r.result = null;
}
export function begin(r) {
  if (!["intro", "settled"].includes(r.phase)) return;
  opening(r);
  r.phase = "ready";
  r.id++;
  for (const [i, p] of r.team.entries()) {
    const burn = p.burn ? p.heat : 0,
      poison = p.poison ? p.stacks * 4 : 0;
    if (burn + poison)
      damage(
        r,
        i,
        burn + poison,
        burn && poison ? "Burn + Poison" : burn ? "Burn" : "Poison",
        true,
      );
    if (p.burn && !--p.burn) p.heat = 0;
    if (p.poison && !--p.poison) p.stacks = 0;
  }
  if (r.team.some((p) => !p.hp)) {
    const winner = +!r.team[0].hp;
    finish(
      r,
      winner,
      r.events.find((e) => e.i !== winner),
      false,
    );
  }
}
export function launch(r, i = serving(r), tag = charge(r)) {
  if (r.phase !== "ready") return;
  // Older checkpoints can resume at the pre-serve state.
  if (!r.enchants) opening(r);
  r.phase = "live";
  r.used[i] = !!tag;
  r.shot = { i, tag, serve: true, frozen: !!r.team[1 - i].frost };
}
export function letServe(r) {
  if (r.phase !== "live" || !r.shot.serve || r.shot.legal) return;
  opening(r);
  r.shot = null;
  r.phase = "ready";
}
export function land(r, b) {
  const s = r.shot;
  if (r.phase !== "live" || s.legal) return;
  s.legal = true;
  r.last = s;
  const a = r.team[s.i],
    d = r.team[1 - s.i];
  if (!s.serve) {
    r.returns++;
    if (s.rubber === "Magnet") a.mag = Math.min(3, a.mag + 1);
    if (s.rubber === "Prism" && r.lastFace[s.i] && r.lastFace[s.i] !== s.face)
      r.chain[s.i] = Math.min(12, r.chain[s.i] + 6);
    r.lastFace[s.i] = s.face;
  }
  s.wide = Math.abs(b.x) > .45;
  const rule = trial(r)?.[0];
  if (rule === "Rush") b.vz *= 1.12;
  if (rule === "Crosswind" && !(s.i && owns(r,"Windbreaker"))) b.vx = (b.vx || 0) + (r.returns % 2 ? .76 : -.76);
  mutateLanding(r, b, heal, cleanse);
  onLanding(r,b);
  const recovered = powerBounce(r,b);
  if(recovered) heal(r,0,recovered);
  const fx = powers[s.tag];
  if (!fx) return;
  Object.assign(r.enchants[s.i], fx);
  b.vz *= 1 + ((fx.speed || 0) - (fx.slow || 0)) / 100;
  b.vy *= 1 + ((fx.high || 0) - (fx.low || 0)) / 100;
  if (fx.kick) b.vx = (b.vx || 0) + (s.i ? -1 : 1) * fx.kick;
  if (fx.frost) d.frost = Math.max(d.frost, fx.frost);
  if (fx.poison || fx.venomHit) d.pool = { x: b.x, z: b.z, life: 3, spent: false };
  if (fx.clean) cleanse(a);
  if (fx.heal) heal(r, s.i, fx.heal);
  if (fx.shield) a.shield = Math.max(a.shield, fx.shield);
  if (fx.bank) a.mag = Math.min(3, a.mag + fx.bank);
}
export function reachFor(r, i, rubber, radius) {
  const fx = powers[r.shot?.tag];
  const extra = (rubber === "Magnet" && !fx?.silence && !r.shot?.seal ? .035 : 0) + (r.enchants?.[i]?.reach || 0) / 1000;
  const control = !i && r.road?.blade === "Willow" ? .012 : 0;
  const wall = !i && r.windWall ? .04 : 0;
  return (radius + extra + control + wall + mutationReach(r, i)) * (1 - (fx?.narrow || 0) / 100) * (r.shot?.trap ? .7 : 1);
}
function cleanse(p) {
  p.burn = p.heat = p.frost = p.poison = p.stacks = 0;
  p.pool = null;
}
function heal(r, i, amount) {
  const p = r.team[i];
  if (!p.hp) return 0;
  const value = Math.min(p.max - p.hp, !i && trial(r)?.[0] === "Attrition" ? Math.ceil(amount / 2) : amount);
  p.hp += value;
  return value;
}
function poison(p, stacks = 1) {
  if (!p.pool || p.pool.spent) return;
  p.pool.spent = true;
  p.stacks = Math.min(2, p.stacks + stacks);
  p.poison = 2;
}
// Resolve the incoming ball before creating the outgoing tag.
export function contact(r, i, face, stroke, incoming, exit, b, perfect = false) {
  const s = r.shot;
  if (r.phase !== "live" || !s.legal || s.i === i) return;
  const p = r.team[i],
    fx = powers[s.tag] || {},
    rubber = fx.silence || s.seal ? "Standard" : p[face],
    block = stroke === "Block",
    smash = stroke === "Smash";
  if (!i && block && owns(r,"Cold Snap") && !r.coldBlock) {
    p.frost = 0;
    r.coldBlock = true;
  }
  if (fx.venomHit) poison(p, fx.venomHit);
  if (p.pool && Math.hypot(p.pool.x - b.x, p.pool.z - b.z) <= 0.18) poison(p);
  if (block && rubber === "Lotus" && !r.lotus[i]) {
    cleanse(p);
    p.shield = Math.max(p.shield, 6);
    r.lotus[i] = true;
  }
  if (rubber === "Cryo" && block && incoming >= 6) p.frost = 0;
  if (
    block &&
    rubber === "Magnet" &&
    p.perks.includes("Static Shield") &&
    !r.guarded[i]
  ) {
    r.guarded[i] = true;
    p.shield = Math.max(10, p.shield);
  }
  const reflect =
    block && !s.reflect && (
      (!i && r.road && perfect && !!s.tag) ||
      (!r.used[i] && rubber === "Mirror" && bases.includes(s.tag))
    );
  if (!reflect && fx.chip) {
    const amount = Math.min(10 - r.chip[s.i], fx.chip);
    r.chip[s.i] += amount;
    const event = damage(r, i, amount, elements[s.tag][1] + " chip");
    if (!p.hp) return finish(r, s.i, event);
  }
  let tag = null;
  if (!r.used[i]) {
    if (reflect) tag = s.tag;
    else if (rubber === "Magma" && smash && exit >= 8) tag = "Fire";
    else if (rubber === "Cryo" && block && incoming >= 6) tag = "Ice";
    else if (rubber === "Cyclone" && ["Drive", "Loop", "Smash"].includes(stroke)) tag = "Gale";
    else if (rubber === "Lotus" && block && incoming < 6) tag = "Bloom";
    else if (rubber === "Prism") tag = "Echo";
    if (tag) r.used[i] = true;
  }
  r.shot = {
    i,
    tag,
    rubber,
    face,
    reflect,
    smash,
    stroke,
    frozen: !!r.team[1 - i].frost,
    perfect,
  };
}
function roadBonus(r, winner, strike) {
  const w = r.road;
  if (!w) return 0;
  let amount = mutationDamage(r, winner, strike) + (owns(r,"Glass Blade") ? 7 : 0);
  if (winner) return amount + (w.foe?.tactic==="Finisher" && r.returns>=3 ? 5 : 0);
  amount += r.techBonus || 0;
  if (r.arcStart != null) amount += Math.min(20, 5 * (1 + r.returns - r.arcStart));
  if (strike?.jet && strike === r.shot) amount += 18;
  if (owns(r,"Golden Paddle") && r.returns >= 4) r.coins += 2;
  if (owns(r,"Corner Pocket") && strike?.wide) r.coins += 2;
  if (owns(r,"Long Game")) amount += 12 * Math.floor(r.returns / 6);
  if (owns(r,"Rex’s Crown") && r.team[0].hp < 25) amount += 16;
  if (owns(r,"Counterweight") && strike?.stroke === "Block") amount += 12;
  if (w.blade === "Carbon" && strike?.smash) amount += 9;
  if (w.blade === "Titan" && w.firstWin) amount += 12;
  w.firstWin = false;
  if (strike?.face) amount += 4 * w[strike.face];
  if (["Loop","Push"].includes(strike?.stroke)) amount += w.spin * 8;
  return amount;
}
export function settle(r, winner, cause, fault = false) {
  if (r.phase !== "live") return;
  const a = r.team[winner],
    d = r.team[1 - winner],
    s = r.last;
  const strike = !fault && s?.i === winner ? s : null;
  const direct = strike && strike === r.shot ? powers[strike.tag] : null;
  const fire = strike?.tag === "Fire" && !!direct;
  const fx = r.enchants[winner];
  const shatter =
    strike?.frozen &&
    a.perks.includes("Shatter") &&
    (strike.smash || powers[strike.tag]?.burn || strike.tag === "Steam");
  const mult = (shatter ? 2.5 : fire ? 2 : 1) * (!winner && !fault && r.combo >= 3 ? 1.1 : 1);
  const bonus = fault
    ? 0
    : roadBonus(r, winner, strike) + (a.mag === 3 ? 15 : 0) +
      (direct?.bonus || 0) + r.chain[winner] +
      (r.returns ? fx.rally || 0 : 0) +
      (strike?.smash ? fx.smash || 0 : 0) +
      (strike?.stroke === "Block" ? fx.block || 0 : 0) +
      (strike?.rubber === "Cyclone" && strike.wide ? 8 : 0) +
      (strike?.rubber === "Magma" && strike.smash && d.burn ? 5 : 0) +
      (strike?.wide && a.perks.includes("Slipstream") ? 7 : 0) +
      (r.returns >= 4 && a.perks.includes("Rhythm") ? 10 : 0) +
      (strike?.reflect ? 5 : 0) +
      (a.hp < 30 && a.perks.includes("Adrenaline") ? 10 : 0);
  if (!fault && a.mag === 3) a.mag = 0;
  const base = fault ? 15 : pot(r);
  const event = damage(
    r,
    1 - winner,
    Math.min(90, Math.round((base + bonus) * mult)),
    fault ? "Serve fault" : shatter ? "Shatter" : cause,
    !fault && (!!fx.pierce || (!winner && r.railPierce)),
  );
  Object.assign(event, { base, bonus, mult, cause });
  if (!fault && winner && r.emberWall) {
    a.burn = Math.max(1, a.burn);
    a.heat = Math.max(8, a.heat);
  }
  if (!fault) {
    const recovery = (r.road?.match?.event === "cursed" ? 6 : 0) +
      (strike?.rubber === "Vampire" ? (d.poison ? 15 : 10) : 0) +
      (!winner && owns(r,"Blood Sponge") && r.returns >= 4 ? 6 : 0) +
      (!winner && r.road?.blade === "Cedar" && strike?.stroke === "Block" ? 4 : 0) +
      (fx.lifesteal || 0) + (a.shield && a.perks.includes("Rooted") ? 8 : 0);
    if (recovery) event.heal = heal(r, winner, recovery);
    const rescue = r.enchants[1 - winner].rescue;
    if (rescue) heal(r, 1 - winner, rescue);
  }
  if (d.hp && !fault) {
    if (direct?.poison) poison(d, direct.poison);
    if (d.burn && a.perks.includes("Wildfire")) {
      d.heat = 10;
      d.burn = 2;
    }
    if (direct?.burn) {
      d.burn = 2;
      d.heat = Math.max(direct.burn, d.heat);
    }
  }
  finish(r, winner, event);
}
export function rallyCharge(r, pocket) {
  if (r.returns < 4 || pocket.length >= 4) return;
  const charge = draw(r, bases);
  pocket.push(charge);
  return charge;
}
function finish(r, winner, event, played = true) {
  if (played) {
    if (!serving(r) && r.loaded >= 0) r.pocket.splice(r.loaded, 1);
    r.loaded = -1;
    r.point++;
    r.stats.rallies++;
    if (r.road && winner===1)
      r.road.charge = Math.min(maxCharge, (r.road.charge??maxCharge)+1);
    r.stats.longest = Math.max(r.stats.longest, r.returns);
    for (const p of r.team) {
      p.frost = Math.max(0, p.frost - 1);
      if (p.pool && !--p.pool.life) p.pool = null;
      p.shield = 0;
    }
  }
  r.result = { ...event, winner };
  r.phase = !r.team[0].hp
    ? "lost"
    : r.team[1].hp
      ? "settled"
      : !r.road && r.floor === floors.length - 1
        ? "won"
        : "ko";
  if (!r.road && r.phase === "ko") r.coins += 6;
  resolvePoint(r, winner, played);
}
function offers(r, shop) {
  const p = r.team[0],
    available = Object.keys(rubbers).filter((k) => ![p.FH, p.BH].includes(k));
  const skills = Object.keys(perks).filter((k) => !p.perks.includes(k));
  const balls = basics.slice();
  const items = shop ? ["rubber", "pack", "rubber"] : ["rubber", "pack", "perk"];
  if (!shop && owns(r,"Loaded Coin")) items.push("perk");
  return items.map(
    (type) => {
      const list =
        type === "rubber" ? available : type === "perk" ? skills : balls;
      if (!list.length) type = "pack";
      const pool = type === "pack" ? balls : list;
      const name = draw(r, pool);
      pool.splice(pool.indexOf(name), 1);
      const item = { type, name, cost: shop ? (type === "pack" ? 2 : 4) : 0 };
      if (r.road && !shop) {
        const roll = draw(r, [0,0,0,0,0,0,1,1,1,2]);
        item.rarity = roll;
      }
      return item;
    },
  );
}
export function draft(r) {
  if (r.phase !== "ko") return;
  r.phase = "draft";
  r.offers = offers(r, false);
  if (r.road) r.road.rerolled = false;
}
export function reroll(r) {
  if (!r.road || r.phase !== "draft" || r.coins < 15 || r.road.rerolled) return;
  r.coins -= 15;
  r.road.rerolled = true;
  r.offers = offers(r, false);
}
export function take(r, index, slot, discard = []) {
  if (!["draft", "shop"].includes(r.phase)) return;
  const item = r.offers[index],
    p = r.team[0];
  if (
    !item ||
    item.sold ||
    r.coins < item.cost ||
    r.offers.filter((o) => o.sold).length >= 2
  )
    return;
  const { type, name } = item;
  if (type === "rubber") {
    if (!["FH", "BH"].includes(slot) || !rubbers[name][0].includes(slot))
      return;
    p[slot] = name;
  } else if (type === "perk") {
    if (p.perks.length === 3) {
      if (!p.perks.includes(slot)) return;
      p.perks.splice(p.perks.indexOf(slot), 1);
    }
    p.perks.push(name);
  } else {
    const keep = r.pocket.filter((_, i) => !discard.includes(i));
    if (keep.length !== Math.min(2, r.pocket.length)) return;
    r.pocket = [...keep, name, name];
  }
  if (item.rarity && r.phase === "draft") {
    heal(r, 0, item.rarity * 6);
    if (item.rarity === 2) r.coins += 5;
  }
  item.sold = true;
  r.coins -= item.cost;
  if (r.phase === "draft") r.phase = "route";
}
export function canFuse(r, key) {
  return possible(r.pocket).includes(key);
}
export function stop(r, choice) {
  if (r.phase !== "route") return;
  if (choice === "shop") {
    r.phase = "shop";
    r.offers = offers(r, true);
  }
  if (choice === "workshop" && possible(r.pocket).length)
    r.phase = "workshop";
  if (choice === "rest" || choice === "skip") advance(r, choice);
}
export function advance(r, choice = "skip") {
  if (!["shop", "workshop", "route"].includes(r.phase)) return;
  const p = r.team[0];
  if (choice === "rest" && r.phase === "route") p.hp = Math.min(100, p.hp + 35);
  else if (choice !== "skip") {
    if (r.phase !== "workshop" || !canFuse(r, choice)) return;
    for (const k of recipes[choice]) r.pocket.splice(r.pocket.indexOf(k), 1);
    r.pocket.push(choice);
    r.coins += 2;
  }
  r.stats.history.push({
    hp: p.hp,
    point: r.point,
    room: r.phase === "route" ? choice : r.phase,
  });
  r.floor++;
  const f = rivalFor(r);
  if (r.pocket.length < 2) {
    while (r.pocket.length < 2) r.pocket.push(draw(r, basics));
  }
  r.team = [
    { ...fighter(100, p.FH, p.BH), hp: p.hp, perks: p.perks },
    fighter(f.hp, f.FH, f.BH),
  ];
  r.phase = "intro";
  r.point = 0;
  r.offers = [];
  r.shot = null;
  opening(r);
}

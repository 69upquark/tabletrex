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
  Steam: [
    "#f2ece0",
    "Steam Burst",
    "Fades briefly at the net. 15% faster bounce. Triggers Shatter.",
  ],
  Thunder: [
    "#81e7ff",
    "Thunderfrost",
    "3 chip on contact and Frost for this rally.",
  ],
};
export const rubbers = {
  Magnet: [
    "FH/BH",
    "35 mm extra reach. Three legal returns arm +15 on your next win.",
  ],
  Magma: ["FH", "Smash at 8 m/s or faster to fire an Inferno."],
  Cryo: ["BH", "Block a ball at 6 m/s or faster to send Ice."],
  Vampire: ["FH", "Heal 10 HP with a winning return."],
  Mirror: [
    "BH",
    "Block to reflect Fire, Ice or Volt. Cancel chip and add 5 on a reflected winner.",
  ],
};
export const perks = {
  Shatter: "Beat a frosted rival with Fire, Steam or a smash for ×2.5 damage.",
  Wildfire: "Beat a burning rival to refresh Burn at 10 per tick.",
  "Static Shield":
    "Your first Magnet block each rally absorbs up to 10 damage.",
  Adrenaline: "Win below 30 HP for +10 damage.",
};
export const recipes = { Steam: ["Fire", "Ice"], Thunder: ["Ice", "Volt"] };
const basics = Object.keys(elements).slice(0, 5);
function draw(r, list) {
  r.draft = (Math.imul(1664525, r.draft) + 1013904223) >>> 0;
  return list[Math.floor((r.draft / 4294967296) * list.length)];
}
function fighter(hp, FH = "Standard", BH = "Standard") {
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
export function charge(r) {
  if (!serving(r)) return r.pocket[r.loaded] || null;
  const f = floors[r.floor],
    nth = Math.floor(r.point / 4) * 2 + (r.point % 2) + 1;
  return nth === 1 || nth % f.cadence === 0 ? f.element : null;
}
export const pot = (r) => 15 + 5 * Math.min(3, Math.floor(r.returns / 3));
function damage(r, i, amount, reason, ignore = false) {
  const p = r.team[i],
    blocked = ignore ? 0 : Math.min(amount, p.shield);
  p.shield -= blocked;
  const loss = Math.min(p.hp, amount - blocked);
  p.hp -= loss;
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
  r.last = null;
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
export function launch(r) {
  if (r.phase !== "ready") return;
  r.phase = "live";
  const i = serving(r),
    tag = charge(r);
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
  }
  if (s.tag === "Fire" || s.tag === "Steam")
    b.vz *= s.tag === "Fire" ? 1.2 : 1.15;
  if (s.tag === "Gravity") b.vy *= 0.65;
  if (s.tag === "Ice" || s.tag === "Thunder")
    d.frost = Math.max(d.frost, s.tag === "Ice" ? 2 : 1);
  if (s.tag === "Venom") d.pool = { x: b.x, z: b.z, life: 3, spent: false };
}
function poison(p) {
  if (!p.pool || p.pool.spent) return;
  p.pool.spent = true;
  p.stacks = Math.min(2, p.stacks + 1);
  p.poison = 2;
}
// Resolve the incoming ball before creating the outgoing tag.
export function contact(r, i, face, stroke, incoming, exit, b) {
  const s = r.shot;
  if (r.phase !== "live" || !s.legal || s.i === i) return;
  const p = r.team[i],
    rubber = p[face],
    block = stroke === "Block",
    smash = stroke === "Smash";
  if (p.pool && Math.hypot(p.pool.x - b.x, p.pool.z - b.z) <= 0.18) poison(p);
  if (
    block &&
    rubber === "Magnet" &&
    p.perks.includes("Static Shield") &&
    !r.guarded[i]
  ) {
    r.guarded[i] = true;
    p.shield = 10;
  }
  const reflect =
    !r.used[i] &&
    rubber === "Mirror" &&
    block &&
    !s.reflect &&
    ["Fire", "Ice", "Volt"].includes(s.tag);
  if (!reflect && (s.tag === "Volt" || s.tag === "Thunder")) {
    const amount = Math.min(10 - r.chip[s.i], s.tag === "Volt" ? 5 : 3);
    r.chip[s.i] += amount;
    const event = damage(r, i, amount, s.tag + " chip");
    if (!p.hp) return finish(r, s.i, event);
  }
  let tag = null;
  if (!r.used[i]) {
    if (reflect) tag = s.tag;
    else if (rubber === "Magma" && smash && exit >= 8) tag = "Fire";
    else if (rubber === "Cryo" && block && incoming >= 6) tag = "Ice";
    if (tag) r.used[i] = true;
  }
  r.shot = {
    i,
    tag,
    rubber,
    reflect,
    smash,
    stroke,
    frozen: !!r.team[1 - i].frost,
  };
}
export function settle(r, winner, cause, fault = false) {
  if (r.phase !== "live") return;
  const a = r.team[winner],
    d = r.team[1 - winner],
    s = r.last;
  const strike = !fault && s?.i === winner ? s : null;
  const fire = strike?.tag === "Fire" && r.shot === strike;
  const shatter =
    strike?.frozen &&
    a.perks.includes("Shatter") &&
    (strike.smash || ["Fire", "Steam"].includes(strike.tag));
  const mult = shatter ? 2.5 : fire ? 2 : 1;
  const bonus = fault
    ? 0
    : (a.mag === 3 ? 15 : 0) +
      (strike?.reflect ? 5 : 0) +
      (a.hp < 30 && a.perks.includes("Adrenaline") ? 10 : 0);
  if (!fault && a.mag === 3) a.mag = 0;
  const base = fault ? 15 : pot(r);
  const event = damage(
    r,
    1 - winner,
    Math.min(90, Math.round((base + bonus) * mult)),
    fault ? "Serve fault" : shatter ? "Shatter" : cause,
  );
  Object.assign(event, { base, bonus, mult, cause });
  if (strike?.rubber === "Vampire" && !strike.serve && a.hp) {
    event.heal = Math.min(10, a.max - a.hp);
    a.hp += event.heal;
  }
  if (d.hp && !fault) {
    if (strike?.tag === "Venom") poison(d);
    if (d.burn && a.perks.includes("Wildfire")) {
      d.heat = 10;
      d.burn = 2;
    }
    if (fire) {
      d.burn = 2;
      d.heat = Math.max(5, d.heat);
    }
  }
  finish(r, winner, event);
}
function finish(r, winner, event, played = true) {
  if (played) {
    if (!serving(r) && r.loaded >= 0) r.pocket.splice(r.loaded, 1);
    r.loaded = -1;
    r.point++;
    r.stats.rallies++;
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
      : r.floor === floors.length - 1
        ? "won"
        : "ko";
  if (r.phase === "ko") r.coins += 6;
}
function offers(r, shop) {
  const p = r.team[0],
    available = Object.keys(rubbers).filter((k) => ![p.FH, p.BH].includes(k));
  const skills = Object.keys(perks).filter((k) => !p.perks.includes(k));
  const balls = basics.slice();
  return (shop ? ["rubber", "pack", "rubber"] : ["rubber", "pack", "perk"]).map(
    (type) => {
      const list =
        type === "rubber" ? available : type === "perk" ? skills : balls;
      if (!list.length) type = "pack";
      const pool = type === "pack" ? balls : list;
      const name = draw(r, pool);
      pool.splice(pool.indexOf(name), 1);
      return { type, name, cost: shop ? (type === "pack" ? 2 : 4) : 0 };
    },
  );
}
export function draft(r) {
  if (r.phase !== "ko") return;
  r.phase = "draft";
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
  item.sold = true;
  r.coins -= item.cost;
  if (r.phase === "draft") r.phase = "route";
}
export function canFuse(r, key) {
  return recipes[key]?.every((k) => r.pocket.includes(k));
}
export function stop(r, choice) {
  if (r.phase !== "route") return;
  if (choice === "shop") {
    r.phase = "shop";
    r.offers = offers(r, true);
  }
  if (choice === "workshop" && Object.keys(recipes).some((k) => canFuse(r, k)))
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
  }
  r.stats.history.push({
    hp: p.hp,
    point: r.point,
    room: r.phase === "route" ? choice : r.phase,
  });
  const f = floors[++r.floor];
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

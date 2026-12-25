import { bases, elements, recipes, draft, fighter, floors, stop, trials } from "./combat.mjs";
import { startMatch } from "./momentum.mjs";
import { maxCharge, initShots } from "./techniques.mjs";
import { fusionKey, possible } from "./fusion.mjs";

export const districts = [
  { name: "Club District", boss: 0, rule: null, venue: "Club finals", element: "Volt" },
  { name: "Frozen Heights", boss: 2, rule: 1, venue: "Ice Pavilion", element: "Ice" },
  { name: "Ember Valley", boss: 1, rule: 0, venue: "Furnace Hall", element: "Fire" },
  { name: "Overgrowth", boss: 3, rule: 2, venue: "Canopy Dome", element: "Venom" },
  { name: "Grand Circuit", boss: 5, rule: 5, venue: "Grand Final", element: "Gravity" },
];
export const locations = {
  club: "TT Ground",
  elite: "Elite Arena",
  boss: "Championship",
  shop: "Pro Shop",
  lab: "Rubber Lab",
  forge: "Fusion Lab",
  coach: "Coach",
  rest: "Recovery",
  street: "Street Cup",
  haunted: "Horror House",
  rival: "Rival Club",
  market: "Night Market",
  trial: "Challenge",
  research: "Research",
  office: "Office",
  vault: "Vault",
  garage: "Workshop",
  spin: "Spin School",
  hall: "City Hall",
  secret: "Secret Arena",
};
export const relics = {
  "Phoenix Feather": "Survive a fatal hit at 15 HP once this run.",
  "Dragon Scale": "Start each match with 12 shield for the opening rally.",
  "Golden Paddle": "Earn 2 coins on every rally win after four returns.",
  "Blood Sponge": "Heal 6 HP when you win after four returns.",
  "Glass Blade": "Both sides deal 7 extra damage on rally wins.",
  "Rex’s Crown": "Deal 16 extra damage below 25 HP.",
  "Long Game": "Every sixth return adds 12 to your rally win.",
  "Corner Pocket": "Wide winners earn 2 coins.",
  "Loaded Coin": "Gain an extra perk choice after each match.",
  "Cold Snap": "Your first block each rally removes frost.",
  Windbreaker: "Ignore the Crosswind rule on incoming balls.",
  "Club Pass": "Save 2 coins on all shop items.",
  "Spare Sleeve": "Start each match with at least three balls.",
  Counterweight: "Block winners deal 12 extra damage.",
  "First Light": "Heal 10 HP before each match.",
};
export const blades = {
  Allround: "Start the first rally with 5 shield.",
  Carbon: "Smash winners deal 9 extra damage.",
  Willow: "Gain 12 mm of reach on both faces.",
  Cedar: "Heal 4 HP on block winners.",
  Balsa: "Move 12% faster while tracking the ball.",
  Titan: "Your first winning rally deals 12 extra damage.",
};
const tales = [
  ["The lights go out mid-practice.", "Search the basement", 12, 8],
  ["A ghost offers a match at midnight.", "Play for the pot", 18, 12],
  ["An old locker hums behind the wall.", "Break the lock", 8, 6],
  ["A paddle floats above the stairs.", "Catch it", 10, 7],
  ["Fog rolls in under the door.", "Follow the footprints", 14, 9],
  ["Someone is serving in the attic.", "Return the serve", 16, 11],
  ["A scorekeeper calls your name.", "Settle the debt", 20, 14],
  ["You hear coins rattling in a bat case.", "Reach inside", 9, 7],
  ["A shadow guards the prize vault.", "Run past it", 15, 10],
  ["The mirror challenges you to a rally.", "Face your double", 22, 16],
];
export const briefing = {
  office: "The club sponsor pays for clean wins. Take a contract or collect a smaller advance now.",
  hall: "Claim a district grant or stay overnight for treatment.",
  haunted: "A detour after dark. Risk HP for coins, or spend a day recovering.",
  garage: "Swap your blade for the rest of this run. Club HQ unlocks permanent starting choices.",
  forge: "Fuse a pair in either order or restock your pocket for the next fight.",
  lab: "Tune one side of your racket. The bonus stays when you replace that rubber.",
  coach: "Train one racket face. Repeat visits stack damage on winning returns.",
  spin: "Build spin for curved returns, or take a break before the next match.",
  research: "Try a regional fusion or invest in a relic that lasts the whole run.",
  shop: "Spend club coins on new rubbers and elemental serve packs.",
  rest: "Choose a quick recovery or stay overnight before the district final.",
  market: "The dealer visits on odd days. Extra days give your rival more training time.",
  vault: "Keep a relic for the rest of the run or sell the location to another player.",
};
const fights = ["club", "elite", "rival", "trial", "street", "secret", "boss"];
export const battle = (node) => fights.includes(node.kind);
export const complete = (r) => r.road.path.length;
export const region = (r) => Math.min(4, Math.floor(complete(r) / 8));
export const day = (r) => 1 + Math.floor(complete(r) / 2) + r.road.delay;
export const nodes = (r, area = region(r)) => r.road.world[area];
export const current = (r) => nodes(r).find((n) => n.id === r.road.active);
export const visited = (r, area = region(r)) => r.road.path.slice(area * 8, area * 8 + 8);
export const connects = (a, b) => a.step + 1 === b.step && Math.abs(a.lane - b.lane) <= 1;
export function unlocked(r, n) {
  const path = visited(r);
  const last = nodes(r).find((v) => v.id === path.at(-1));
  return (
    n &&
    nodes(r).includes(n) &&
    !r.road.active &&
    n.step === path.length &&
    (!last || connects(last, n)) &&
    (n.kind !== "secret" || r.road.elites >= 2)
  );
}
function generate(seed) {
  let state = seed ^ 0x3526235b;
  const roll = (n) => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return Math.floor((state / 4294967296) * n);
  };
  function mix(list) {
    const pool = list.slice();
    return list.map(() => pool.splice(roll(pool.length), 1)[0]);
  }
  // Deal without replacement across each pair of districts so every seed
  // contains all six specialist services, even on the shortest branches.
  const services = ["coach", "garage", "spin", "lab", "research", "vault"];
  let rotation;
  return districts.map(({ boss }, area) => {
    if (area % 2 === 0) rotation = mix(services);
    const utilities = area % 2 ? rotation.slice(3) : rotation;
    const columns = [
      ["club"],
      ["office", "haunted", utilities[0]],
      ["elite", "club", "trial"],
      ["forge", "shop", utilities[1]],
      ["rival", "street", "elite"],
      ["hall", "market", utilities[2]],
      ["rest", area ? "secret" : utilities[3], "forge"],
      ["boss"],
    ];
    return columns.flatMap((col, step) =>
      mix(col).map((kind, i) => {
        const lane = col.length === 1 ? 1 : i;
        const opponent =
          kind === "boss"
            ? boss
            : kind === "rival"
              ? 4
              : mix([0, 1, 2, 3, 4].filter((x) => x !== boss))[0];
        return {
          kind,
          step,
          lane,
          id: area + "-" + step + "-" + lane,
          opponent,
          roll: roll(10000),
          x: 70 + step * 134 + (roll(21) - 10),
          y: 264 + (lane - 1) * 154 + roll(29) - 14 + Math.round(Math.sin(step * 1.31 + area * 2) * 24),
        };
      }),
    );
  });
}
export function startRoad(r, career = {}) {
  r.road = {
    world: generate(r.seed),
    path: [],
    rep: [0, 0, 0, 0, 0],
    delay: 0,
    elites: 0,
    rivals: 0,
    relics: [],
    blade: "Allround",
    FH: 0,
    BH: 0,
    spin: 0,
    career,
    note: "Win your first match to open three routes.",
  };
  initShots(r);
}
export function difficulty(r, lap) {
  if (
    !r.road.active &&
    !complete(r) &&
    Number.isInteger(lap) &&
    lap >= 0 &&
    lap <= (r.road.career.legend || 1)
  )
    r.lap = lap;
}
export function chooseBlade(r, blade) {
  if (complete(r) || r.road.active || r.id) return;
  const index = Object.keys(blades).indexOf(blade);
  if (index >= 0 && index <= (r.road.career.best || 0)) r.road.blade = blade;
}
export const tactics = {
  Pressure: "Rival attacks the corners more often.",
  Armor: "Rival opens each rally with 5 shield.",
  Tempo: "Rival tracks returns faster and serves a power ball every other serve.",
  Finisher: "Rival deals 5 more damage after three returns.",
};
export function opponent(r, n, wave = 0) {
  const a = Number(n.id[0]),
    d = districts[a],
    w = r.road;
  const index = wave ? (n.opponent + 1) % 5 : n.opponent;
  const boss = n.kind === "boss",
    elite = ["elite", "secret"].includes(n.kind);
  const rematch = n.kind === "rival" ? w.rivals : 0;
  const hp = boss
    ? [85, 120, 155, 190, 250][a]
    : (n.kind === "street"
        ? 32
        : n.kind === "secret"
          ? 100
          : elite
            ? 74
            : n.kind === "rival"
              ? 68 + rematch * 10 + w.delay * 5
              : 45) +
      a * 13 +
      n.step * 3;
  const rule =
    n.kind === "trial"
      ? n.roll % trials.length
      : r.lap || n.kind === "secret"
        ? (a + n.step + (r.lap || 0)) % trials.length
        : boss || elite
          ? d.rule
          : null;
  const f = floors[index];
  const elemental = boss ? d.element : bases[(n.roll + wave + rematch) % bases.length];
  const fused = rule === 5 || rematch || r.lap || n.kind === "secret";
  return {
    ...f,
    index,
    rule,
    hp: hp + (r.lap || 0) * 15 + 5 + a*3 + (boss?10:0),
    boss,
    tactic: a===0 && n.step===0 ? null : Object.keys(tactics)[(n.roll+a+wave)%4],
    level: Math.min(5, a + Number(elite || boss) + Number(!!r.lap)),
    cadence: rule === 5 ? 1 : elite || boss || rematch ? 2 : 3,
    element: fused ? fusionKey(elemental, d.element) : elemental,
    FH: rematch ? "Prism" : f.FH,
    prize: boss ? 16 : n.kind === "secret" ? 18 : elite ? 12 : n.kind === "club" ? 6 : 9,
  };
}
function trophy(r, n) {
  const pool = Object.keys(relics).filter((k) => !r.road.relics.includes(k));
  return pool[n.roll % pool.length];
}
function heal(r, hp) {
  const p = r.team[0],
    amount = Math.min(100 - p.hp, hp);
  p.hp += amount;
  return amount;
}
function award(r, n) {
  const prize = trophy(r, n);
  if (!prize) {
    r.coins += 10;
    return "+10 coins";
  }
  r.road.relics.push(prize);
  return prize + " · " + relics[prize];
}
function finishStop(r, n, note) {
  const w = r.road,
    a = region(r);
  const reputation = n.kind === "boss" ? 30 : n.kind === "club" ? 16 : battle(n) ? 20 : 6;
  w.rep[a] = Math.min(100, w.rep[a] + reputation);
  w.path.push(n.id);
  w.note = note;
  w.active = null;
  w.foe = null;
  w.wave = 0;
  r.phase = "map";
  r.offers = [];
  r.loaded = -1;
  if (n.kind === "boss") {
    w.career.best = Math.max(w.career.best || 0, a + 1);
    w.note =
      floors[districts[a].boss].name + " defeated · " + Object.keys(blades)[a + 1] + " unlocked at HQ";
    if (a === 4) {
      w.career.legend = Math.max(w.career.legend || 0, (r.lap || 0) + 1);
      r.phase = "won";
    } else {
      r.team[0].hp = 100;
      w.note += " · HP restored";
    }
  }
}
export { encounters } from "./encounters.mjs";
const rotation = ["survival", "gold", "mystery", "underground"];
export function encounter(n) {
  if (n.kind === "shop") return "cursed";
  if (!n.step || n.kind === "boss" || n.kind === "street" || !battle(n)) return null;
  // The rival always offers the room missing from the three stop-3 branches.
  const slot = n.kind === "rival" ? 3 : n.lane;
  return rotation[(Number(n.id[0]) + slot) % rotation.length];
}

export function exhibition(r, event) {
  if (!rotation.includes(event) && event !== "cursed") throw new Error("Unknown special room");
  const copy = structuredClone(r);
  const n = nodes(copy).find(node => encounter(node) === event);
  copy.team[0].hp = 100;
  enterMatch(copy, n, 0, event);
  return copy;
}
function enterMatch(r, n, wave = 0, event = null) {
  const w = r.road,
    p = r.team[0],
    f = opponent(r, n, wave);
  if (event === "underground") {
    f.hp += 20;
    f.level = Math.min(5, f.level + 1);
    f.prize *= 2;
  } else if (event === "cursed") {
    f.FH = "Vampire";
    f.element = "Venom";
  } else if (event === "gold") f.tactic = "Armor";
  else if (event === "mystery") {
    const index = (n.roll + 1) % 5;
    Object.assign(f, {
      index, name: floors[index].name, prize: f.prize + 8,
      FH: ["Vampire","Cyclone","Prism","Magnet"][n.roll % 4],
      BH: ["Cryo","Lotus","Mirror"][n.roll % 3],
      element: fusionKey(bases[n.roll % 8], bases[(n.roll >>> 4) % 8]),
    });
  }
  w.active = n.id;
  w.wave = wave;
  w.foe = f;
  w.charge = maxCharge;
  w.firstWin = true;
  r.floor = f.index;
  r.point = 0;
  r.phase = "intro";
  r.result = null;
  r.shot = null;
  r.loaded = -1;
  if (w.relics.includes("First Light")) heal(r, 10);
  r.team = [{ ...fighter(100, p.FH, p.BH), hp: p.hp, perks: p.perks }, fighter(f.hp, f.FH, f.BH)];
  while (r.pocket.length < (w.relics.includes("Spare Sleeve") ? 3 : 2))
    r.pocket.push(bases[(n.roll + r.pocket.length + wave) % bases.length]);
  startMatch(r, event);
}
export function claim(r) {
  if (r.phase !== "ko") return;
  const w = r.road,
    n = current(r);
  if (n.kind === "street" && !w.wave) return enterMatch(r, n, 1);
  r.coins += w.foe.prize;
  const bonus = [];
  if (w.match?.event === "cursed") bonus.push("Cursed Shop · " + award(r, n));
  if (w.match?.survived) bonus.push("Survival · " + award(r, n));
  if (n.kind === "rival") w.rivals++;
  if (["elite", "secret", "street"].includes(n.kind)) {
    if (n.kind === "elite") w.elites++;
    bonus.push(award(r, n));
  }
  if (w.contract) {
    bonus.push("Contract " + (r.team[0].hp >= 50 ? "paid · +12 coins" : "missed"));
    if (r.team[0].hp >= 50) r.coins += 12;
    w.contract = false;
  }
  if (n.kind === "boss") return finishStop(r, n);
  const hp = heal(r, n.kind === "trial" ? 28 : 15);
  bonus.push(hp ? "Recovered " + hp + " HP" : "Full HP");
  w.note = bonus.join(" · ");
  draft(r);
}
export function bank(r) {
  if (r.phase !== "draft") return;
  r.coins += 3;
  finishStop(r, current(r), r.road.note + " · +3 coins");
}
export function afterPick(r) {
  if (r.phase === "route") finishStop(r, current(r), r.road.note);
}
export function leave(r, recipe) {
  const n = current(r);
  if (r.phase === "workshop" && recipe) {
    if (!possible(r.pocket).includes(recipe)) return;
    // Use the same ordered pair as the serve picker.
    const [a, b] = recipes[recipe];
    for (const ball of [a, b]) r.pocket.splice(r.pocket.indexOf(ball), 1);
    r.pocket.push(recipe);
    r.coins += 2;
  } else if (!["shop", "workshop"].includes(r.phase)) return;
  finishStop(r, n, recipe ? "Fusion complete · +2 coins" : "Next destination unlocked.");
}

// The preview and the action use the same price, restrictions and outcomes.
export function choices(r, n) {
  const w = r.road,
    p = r.team[0],
    rich = w.rep[region(r)] >= (n.kind === "hall" ? 65 : 40);
  const [story, action, risk, profit] = tales[n.roll % tales.length];
  const prize = trophy(r, n),
    reward = prize ? prize + " · " + relics[prize] : "+10 coins";
  const options = [];
  function add(label, detail, fn, cost = 0, disabled = false) {
    options.push({ label, detail, cost, disabled: disabled || r.coins < cost, fn });
  }
  const mend = (amount) => () => "+" + heal(r, amount) + " HP";
  const pay = (amount) => () => {
    r.coins += amount;
    return "+" + amount + " coins";
  };
  switch (n.kind) {
    case "office":
      add("Sign contract", "Win your next match with 50+ HP for 12 coins.", () => {
        w.contract = true;
        return "Contract signed";
      });
      add("Cash advance", "Collect 5 coins immediately.", pay(5));
      break;
    case "hall":
      add(
        "Claim grant",
        "Collect " + (rich ? 12 : 6) + " coins. Double at 65 district rep.",
        pay(rich ? 12 : 6),
      );
      add("Public clinic", "Restore 35 HP for one extra day.", () => {
        w.delay++;
        return mend(35)();
      });
      break;
    case "haunted":
      add(
        action,
        story + " Lose " + risk + " HP for " + profit + " coins.",
        () => {
          p.hp -= risk;
          return pay(profit)();
        },
        0,
        p.hp <= risk,
      );
      add("Find shelter", "Stay one extra day to heal 25 HP.", () => {
        w.delay++;
        return mend(25)();
      });
      break;
    case "rest":
      add("Rest", "Restore 40 HP.", mend(40));
      add("Full recovery", "Return to 100 HP. Spend one extra day.", () => {
        w.delay++;
        return mend(100)();
      });
      break;
    case "lab":
    case "coach":
      for (const face of ["FH", "BH"])
        add(
          "Train " + face,
          "+" + 4 * (w[face] + 1) + " total damage on " + face + " return winners.",
          () => {
            w[face]++;
            return face + " improved";
          },
          n.kind === "lab" ? 3 : 0,
        );
      break;
    case "spin":
      add("Learn sidespin", "+8 damage on loop or push winners, +15% sidespin.", () => {
        w.spin++;
        return "Spin training complete";
      });
      add("Cool down", "Restore 25 HP.", mend(25));
      break;
    case "garage":
      for (const name of Object.keys(blades)
        .filter((k) => w.blade !== k)
        .slice(0, 3))
        add(
          name,
          blades[name],
          () => {
            w.blade = name;
            return name + " equipped";
          },
          3,
        );
      break;
    case "vault":
    case "market":
      if (n.kind === "market" && day(r) % 2 === 0)
        add(
          "Late dealer",
          "Open on odd days only. Spend one day waiting. " + reward,
          () => {
            w.delay++;
            return award(r, n);
          },
          7,
        );
      else add("Take relic", reward, () => award(r, n), n.kind === "market" ? 7 : 0);
      add("Sell tip", "Collect 5 coins.", pay(5));
      break;
    case "research": {
      const ball = fusionKey(districts[region(r)].element, bases[n.roll % 8]);
      add("Test prototype", "Receive " + elements[ball][1] + ". Replaces the last ball if full.", () => {
        r.pocket[Math.min(r.pocket.length, 3)] = ball;
        return elements[ball][1] + " acquired";
      });
      add("Fund research", reward, () => award(r, n), 6);
      break;
    }
    case "shop":
      add("Enter shop", "Buy up to two items. Save 1 coin at 40 district rep.", () => {
        r.phase = "route";
        stop(r, "shop");
        const discount = Number(rich) + (w.relics.includes("Club Pass") ? 2 : 0);
        for (const offer of r.offers) offer.cost = Math.max(1, offer.cost - discount);
      });
      add("Buy a relic", "Pay 18 HP for " + reward, () => {
        p.hp -= 18;
        return award(r, n);
      }, 0, p.hp <= 18);
      break;
    case "forge":
      add(
        "Fuse balls",
        "Combine two base balls for a powered serve and 2 coins.",
        () => {
          r.phase = "workshop";
        },
        0,
        !possible(r.pocket).length,
      );
      add(
        "Stock up",
        "Fill empty slots with base balls.",
        () => {
          while (r.pocket.length < 4) r.pocket.push(bases[(n.roll + r.pocket.length) % 8]);
          return "Four balls ready";
        },
        0,
        r.pocket.length === 4,
      );
      break;
  }
  if (!options.some((o) => !o.disabled)) add("Move on", "Take 2 coins instead.", pay(2));
  return options;
}
export function travel(r, id, index = 0) {
  const n = nodes(r).find((node) => node.id === id);
  if (!["map", "intro"].includes(r.phase) || !unlocked(r, n)) return;
  if (battle(n)) return enterMatch(r, n, 0, index === 1 ? encounter(n) : null);
  if (n.kind === "shop" && index === 2) return enterMatch(r, n, 0, "cursed");
  const option = choices(r, n)[index];
  if (!option || option.disabled) return;
  r.road.active = id;
  r.coins -= option.cost;
  const note = option.fn();
  if (!["workshop", "shop"].includes(r.phase)) finishStop(r, n, note);
}

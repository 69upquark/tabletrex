import { powers, recipes } from "./fusion.mjs";
import { maxCharge, technique } from "./techniques.mjs";

// All persistent state is plain data. No UI timers or random draws enter a checkpoint.
export const tiers = [
  [3, "Heated", "Fire", "+10% win damage"],
  [5, "On fire", "Volt", "Extra charge per return"],
  [8, "Overdrive", "Gale", "Next return freezes"],
  [12, "Unstoppable", "Echo", "Free power return"],
];
export function frenzy(count) {
  let level = 0;
  while (level < tiers.length && count >= tiers[level][0]) level++;
  return level;
}
export const mutations = {
  Thunderstorm: ["Volt", "Every third return chains 6 damage on a win."],
  "Vampire Bat": ["Venom", "Perfect blocks restore 7 HP."],
  "Meteor Strike": ["Fire", "Smashes burst forward and kick outward."],
  "Time Warp": ["Gravity", "Powered incoming bounces slow by 22%."],
};
export const builds = {
  Volcano: ["Fire", "Fire + Magma + Carbon", "Smashes erupt, burning the rival.", "Magma", "Carbon"],
  Blizzard: ["Ice", "Ice + Cryo + Willow", "Blocks freeze the rival for two rallies.", "Cryo", "Willow"],
  "Black Hole": ["Gravity", "Gravity + Magnet", "Incoming bounces bend toward your bat.", "Magnet"],
  "Plague Doctor": ["Venom", "Venom + Vampire", "First return poisons, heals 4 HP and adds 4 damage on a win.", "Vampire"],
  "Storm King": ["Volt", "Thunderfrost + Volt", "Every second return chains 8 win damage."],
  Trickster: ["Echo", "Mist ball + Mirror", "Split returns into decoys that confuse the rival.", "Mirror"],
};
export function activeBuilds(r) {
  const p = r.team[0], w = r.road;
  return Object.keys(builds).filter(name => {
    const [element, , , rubber, blade] = builds[name];
    if (name === "Storm King") return r.pocket.includes("Thunder") && r.pocket.includes("Volt");
    if (![p.FH, p.BH].includes(rubber) || (blade && w.blade !== blade)) return false;
    return r.pocket.some(k => name === "Trickster" ? powers[k]?.mist : k === element || recipes[k]?.includes(element));
  });
}
export function linkBuilds(r) {
  const w = r.road;
  if (!w?.match) return;
  for (const name of activeBuilds(r)) {
    if (!w.match.builds.includes(name)) w.match.builds.push(name);
    if (!w.match.hero) continue;
    const book = w.career.book ??= [];
    if (!book.includes(name)) {
      book.push(name);
      w.match.found.push(name);
    }
  }
}
export const mastery = [
  [30, "Solar", "Gold jersey and match wristband", "Fire"],
  [75, "Aurora", "Iridescent plain ball", "Echo"],
  [130, "Tension", "Racket variant · +3 drive win damage", "workshop"],
  [200, "Grip", "Rubber variant · +8 mm reach", "Gravity"],
  [280, "Crossfire", "Alternate smash · angled kick and +6 win damage", "Volt"],
];
export function experience(r, hero) {
  return r.road?.career.xp?.[hero] || 0;
}
export function equipped(r, hero, id) {
  const reward = mastery.find(row => row[1] === id);
  return !!reward && experience(r, hero) >= reward[0] && !!r.road.career.gear?.[hero]?.[id];
}
export function toggleGear(r, hero, id) {
  const reward = mastery.find(row => row[1] === id);
  if (!reward || !r.road || r.road.active || experience(r, hero) < reward[0]) return;
  const gear = r.road.career.gear ??= {};
  const kit = gear[hero] ??= {};
  kit[id] = !kit[id];
}
export function selectedShot(r, hero, slot) {
  const shot = technique(hero, slot);
  if (slot || !equipped(r, hero, "Crossfire")) return shot;
  return { ...shot, name: "Crossfire", stat: "Kick · +6 DMG", text: "Angled smash with a sideways kick and +6 on a win.",
    pace: 7.8, depth: 2.42, aim: .47, curve: 35, alternate: true };
}
export function startMatch(r, event = null) {
  const w = r.road;
  w.match = { builds: [], found: [], xp: 0, best: 0, perfects: 0, event, gold: 0 };
  linkBuilds(r);
}
export function bossStage(r) {
  if (!r.road?.foe?.boss) return 0;
  const p = r.team[1];
  return p.hp <= p.max * .25 ? 3 : p.hp <= p.max * .6 ? 2 : 1;
}
export const phases = {
  Kai: ["Steady", "Static field", "Lightning rush"],
  Yuna: ["Finesse", "Cold front", "Whiteout"],
  Mira: ["Pressure", "Heat wave", "Firestorm"],
  Vikram: ["Control", "Toxic spin", "Venom tide"],
  Rex: ["Heavy drive", "Dino rage", "Meteor rain"],
};
export function chooseMutation(r, key) {
  const m = r.road?.match;
  if (!m?.choices?.includes(key) || !["ready", "settled"].includes(r.phase)) return;
  m.mutation = key;
  delete m.choices;
}
export function resolvePoint(r, winner, played) {
  const w = r.road, m = w?.match;
  if (!m) return;
  const rival = r.team[1];
  if (r.phase === "settled" && w.path.length && !m.mutation && !m.choices && rival.hp <= rival.max * .6) {
    const keys = Object.keys(mutations);
    const skip = (r.seed ^ Math.imul(w.path.length + 1, 277) ^ r.id) >>> 0;
    m.choices = keys.filter((_, i) => i !== skip % keys.length);
  }
  if (r.phase !== "settled") delete m.choices;
  if (!m.hero) return;
  const xp = w.career.xp ??= {};
  const gain = (played ? (winner ? 1 : 3) + Math.min(3, r.perfectStreak || 0) : 0)
    + (r.phase === "ko" ? (w.foe.boss ? 40 : 18) : r.phase === "lost" ? 6 : 0);
  m.xp += gain;
  xp[m.hero] = (xp[m.hero] || 0) + gain;
}

// Count only the player's legal returns. Serve bounces and opponent returns do not charge Frenzy.
export function onLanding(r, b) {
  const w = r.road, m = w?.match, s = r.shot;
  if (!m) return;
  const [p, d] = r.team;
  r.combo ??= 0;
  r.perfectStreak ??= 0;
  if (m.event === "survival" && r.returns >= 15) m.survived = true;
  if (s.i) {
    if (s.tag && m.mutation === "Time Warp") {
      // Reduce speed while preserving enough range to reach the bat before a second bounce.
      b.vz *= .78;
      b.vy *= 1.18;
    }
    if (m.builds.includes("Black Hole")) b.vx = (b.vx || 0) + Math.max(-1, Math.min(1, (s.batX - b.x || 0) * 2));
    const phase = bossStage(r);
    if (phase >= 2 && !s.serve) {
      const scale = phase === 3 ? 1 : .55;
      const effect = recipes[w.foe.element]?.[1] || w.foe.element;
      if (effect === "Gravity") { b.vy *= 1 - .22 * scale; b.vz *= 1 + .14 * scale; }
      if (effect === "Ice") b.vy *= 1 - .28 * scale;
      if (effect === "Volt" || effect === "Fire") b.vz *= 1 + .15 * scale;
      if (effect === "Venom") b.vx = (b.vx || 0) + (b.x < 0 ? -1 : 1) * scale * .95;
      s.flare = phase === 3 && effect === "Gravity" ? "FireGravity" : effect;
    }
    return;
  }
  if (s.perfect) {
    m.perfects++;
    r.perfectStreak++;
    if (s.serve) p.shield += 6;
    if (s.smash) r.techBonus += 12;
    if (s.stroke === "Block" && m.mutation === "Vampire Bat") p.hp = Math.min(100, p.hp + 7);
    if (r.perfectStreak > 1) w.charge = Math.min(maxCharge, w.charge + 1);
  } else r.perfectStreak = 0;
  if (s.serve) return;
  const count = ++r.combo;
  m.best = Math.max(m.best, count);
  if (count >= 5) w.charge = Math.min(maxCharge, w.charge + 1);
  if (count === 9) {
    d.frost = Math.max(2, d.frost);
    s.flare = "Ice";
  }
  if (count === 12) w.charge = maxCharge;
  if (m.event === "gold" && m.gold < 15) { m.gold++; r.coins++; }
  if (s.stroke === "Drive" && equipped(r, m.hero, "Tension")) r.techBonus += 3;
  if (s.tech?.alternate) {
    b.vx = (b.vx || 0) + Math.sign(b.x || 1) * 1.35;
    r.techBonus += 6;
    s.flare = s.tech.color;
  }
  if (s.smash && (m.mutation === "Meteor Strike" || m.builds.includes("Volcano"))) {
    b.vz *= 1.14;
    b.vx = (b.vx || 0) + Math.sign(b.x || 1) * 1.1;
    s.flare = "FireGravity";
    if (m.builds.includes("Volcano")) { d.burn = 2; d.heat = Math.max(5, d.heat); }
  }
  if (s.stroke === "Block" && m.builds.includes("Blizzard")) {
    d.frost = Math.max(2, d.frost);
    s.flare = "Ice";
  }
  if (count === 1 && m.builds.includes("Plague Doctor")) {
    d.poison = 2;
    d.stacks = Math.min(2, d.stacks + 1);
    p.hp = Math.min(100, p.hp + 4);
    r.techBonus += 4;
    s.flare = "Venom";
  }
  if (count % 3 === 0 && m.mutation === "Thunderstorm") { r.techBonus += 6; s.flare = "Volt"; }
  if (count % 2 === 0 && m.builds.includes("Storm King")) { r.techBonus += 8; s.flare = "Thunder"; }
}

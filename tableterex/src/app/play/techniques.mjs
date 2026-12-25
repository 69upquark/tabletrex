// Charge is spent only on paddle contact. Effects resolve on a legal bounce,
// independently of the once-per-rally rubber and elemental serve allowance.
export const maxCharge = 4;
export const moves = [
  { type: "Smash", text: "Fast, deep finish. +10 on a rally win.", pace: 8.35, depth: 2.46 },
  { type: "Block", text: "Counter with 12 shield this rally.", pace: 5.45, depth: 2.18 },
  {
    type: "Loop",
    text: "Bend toward a corner. +12 if it lands wide and you win.",
    pace: 6.45,
    depth: 2.36,
  },
  { type: "Push", text: "Short, low bounce. Recover 5 HP.", pace: 4.12, depth: 1.94 },
];
const kits = {
  Kai: [
    "Volt",
    "Charge Magnet by one. A full meter adds 15 damage on a win.",
    "Rail Strike",
    "Flux Guard",
    "Arc Loop",
    "Static Drop",
  ],
  Mira: [
    "Fire",
    "Ignite your rival for 4 damage next rally.",
    "Sun Hammer",
    "Ember Wall",
    "Flare Loop",
    "Cinder Drop",
  ],
  Yuna: [
    "Ice",
    "Freeze your rival for this rally and the next.",
    "Frost Lance",
    "Ice Shell",
    "Snow Spiral",
    "Glacier Cut",
  ],
  Ezra: ["Gale", "Kick sideways after the bounce.", "Jet Drive", "Wind Wall", "Cyclone", "Drift Cut"],
  Vikram: [
    "Bloom",
    "Cleanse burn, poison and frost. Recover 4 HP.",
    "Root Break",
    "Banyan Guard",
    "Vine Whip",
    "Lotus Drop",
  ],
  Rex: [
    "Gravity",
    "Strip the rival’s shield. Lower the rebound by 12%.",
    "Meteor",
    "Fossil Wall",
    "Orbit",
    "Sinkhole",
  ],
};
export function technique(player, slot = 0) {
  const kit = kits[player] || kits.Kai;
  return { ...moves[slot], slot, name: kit[2 + slot], color: kit[0], effect: kit[1] };
}
export function training(r) {
  return r.road?.training || [0, 0, 0, 0];
}
export function train(r, slot) {
  if (!r.road || r.phase !== "draft" || !Number.isInteger(slot) || !moves[slot]) return;
  const ranks = training(r);
  if (ranks[slot] >= 3) return;
  ranks[slot]++;
  r.road.training = ranks;
  r.road.selected = slot;
  r.road.note =
    moves[slot].type + " power · Rank " + ranks[slot] + " · +" + 4 * ranks[slot] + " win damage";
  r.phase = "route";
}
export function equipMove(r, slot) {
  if (!r.road || !Number.isInteger(slot) || !moves[slot]) return;
  r.road.selected = slot;
}
export function powerBounce(r, b) {
  const w = r.road,
    shot = r.shot;
  if (!w || shot.i || shot.serve) return;
  const charge = shot.tech;
  if (!charge) {
    w.charge = Math.min(maxCharge, (w.charge ?? maxCharge) + 1);
    return;
  }
  const [p, d] = r.team;
  const slot = charge.slot;
  r.techBonus = (r.techBonus || 0) + training(r)[slot] * 4;
  if (slot === 0) r.techBonus += 10;
  if (slot === 1) p.shield = Math.max(p.shield, 12);
  if (slot === 2 && shot.wide) r.techBonus += 12;
  if (slot === 3) b.vy *= 0.78;
  switch (charge.color) {
    case "Volt":
      p.mag = Math.min(3, p.mag + 1);
      break;
    case "Fire":
      d.burn = Math.max(d.burn, 1);
      d.heat = Math.max(d.heat, 4);
      break;
    case "Ice":
      d.frost = Math.max(d.frost, 2);
      break;
    case "Gale":
      b.vx = (b.vx || 0) + (b.x < 0 ? -0.95 : 0.95);
      break;
    case "Bloom":
      p.heat = p.stacks = p.burn = p.poison = p.frost = 0;
      p.pool = null;
      break;
    case "Gravity":
      d.shield = 0;
      b.vy *= 0.88;
      break;
  }
  return (slot === 3 ? 5 : 0) + (charge.color === "Bloom" ? 4 : 0);
}

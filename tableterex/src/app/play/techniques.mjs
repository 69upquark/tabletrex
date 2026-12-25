// Only data travels with the ball. Callbacks stay here so checkpoints and
// the live duel can both be cloned. All secondary effects require a legal bounce.
export const maxCharge = 4;
export const moves = ["Smash", "Block", "Loop", "Push"].map(type => ({ type }));

function shot(name, stat, text, pace, depth, aim, curve, land) {
  return { data: { name, stat, text, pace, depth, aim, curve }, land };
}
function ignite(d, ticks, heat) {
  d.burn = Math.max(d.burn, ticks);
  d.heat = Math.max(d.heat, heat);
}
function kick(b, speed) {
  b.vx = (b.vx || 0) + (b.x < 0 ? -speed : speed);
}

const kits = {
  Kai: {
    color: "Volt", row: 0,
    shots: [
      shot("Rail Strike", "Pierce · +8–20", "Punch through shields. Gain 8 win damage plus 4 per Magnet stack.", 8.55, 2.46, .39, 0,
        ({r, p, b}) => {
          b.vz *= 1.16;
          r.railPierce = true;
          r.techBonus += 8 + p.mag * 4;
        }),
      shot("Flux Guard", "Magnet +2 · Guard", "Pull the ball inward. Bank 2 Magnet and gain 5 shield per stored stack.", 5.6, 2.2, .29, 62,
        ({p, b}) => {
          p.mag = Math.min(3, p.mag + 2);
          p.shield += p.mag * 5;
          kick(b, -.64);
        }),
      shot("Arc Loop", "Chain · +5 per hit", "Kick wide. Starting with this shot, each return by either side adds 5 win damage, up to 20.", 6.6, 2.36, .69, 158,
        ({r, b}) => {
          kick(b, .72);
          r.arcStart ??= r.returns;
        }),
      shot("Static Drop", "Drain · +2 charge", "Skid low. Drain the rival’s Magnet and refill 2 charge bars.", 4.15, 1.96, .32, -38,
        ({w, d, b}) => {
          d.mag = 0;
          b.vy *= .72;
          w.charge = Math.min(maxCharge, w.charge + 2);
        }),
    ],
  },
  Mira: {
    color: "Fire", row: 1,
    shots: [
      shot("Sun Hammer", "Ignite / Detonate", "Set a 2-rally burn for 6 per tick. Against a burning rival, add 16 win damage instead.", 8.38, 2.47, .45, 58,
        ({r, d, b}) => {
          if (d.burn) r.techBonus += 16;
          else ignite(d, 2, 6);
          b.vy *= 1.16;
        }),
      shot("Ember Wall", "Guard · Burn back", "Gain 10 shield. If hit this rally, inflict 8 burn next rally even if the shield absorbs it.", 5.32, 2.21, .19, -44,
        ({r, p, b}) => {
          p.shield += 10;
          r.emberWall = true;
          b.vz *= .85;
        }),
      shot("Flare Loop", "Wide · Heat up", "Curl outwards. Burn for 2 rallies at 4 per tick, or 8 per tick on a wide landing.", 6.52, 2.35, .68, 128,
        ({r, d, b}) => {
          ignite(d, 2, r.shot.wide ? 8 : 4);
          b.vy *= 1.24;
        }),
      shot("Cinder Drop", "Siphon · 6–12 HP", "Heal 6 HP. Consume one tick of enemy burn to double the heal.", 4.08, 1.93, .27, 85,
        ({d, b}) => {
          b.vy *= .8;
          if (!d.burn) return 6;
          if (!--d.burn) d.heat = 0;
          return 12;
        }),
    ],
  },
  Yuna: {
    color: "Ice", row: 2,
    shots: [
      shot("Frost Lance", "Freeze / Shatter", "Freeze for 2 rallies. Against a frozen rival, shatter the ice for 22 extra win damage.", 8.26, 2.45, .34, 18,
        ({r, d, b}) => {
          if (d.frost) {
            r.techBonus += 22;
            d.frost = 0;
          } else d.frost = 2;
          b.vy *= .77;
        }),
      shot("Ice Shell", "Cleanse · Armor", "Clear your frost and burn. Gain 12 shield plus 5 per condition cleared.", 5.18, 2.15, .16, 30,
        ({p, b}) => {
          p.shield += 12 + 5 * (Number(!!p.burn) + Number(!!p.frost));
          p.burn = p.heat = p.frost = 0;
          b.vy *= 1.14;
        }),
      shot("Snow Spiral", "Wide · Deep freeze", "Reverse the curve on landing. Freeze for 3 rallies if wide, otherwise 1.", 6.32, 2.31, .69, 184,
        ({r, d, b}) => {
          b.vx = -(b.vx || 0) * .65;
          d.frost = Math.max(d.frost, r.shot.wide ? 3 : 1);
        }),
      shot("Glacier Cut", "Skid · Seal rubber", "Slide under the bat. Silence the rival’s rubber for this return.", 4.34, 2.02, .36, 66,
        ({r, b}) => {
          b.vy *= .63;
          b.vz *= 1.17;
          r.shot.seal = true;
        }),
    ],
  },
  Ezra: {
    color: "Gale", row: 3,
    shots: [
      shot("Jet Drive", "Burst · Fast finish", "Accelerate on landing. Gain 18 damage if the rival misses this ball.", 8.6, 2.44, .47, 24,
        ({r, b}) => {
          b.vz *= 1.35;
          r.shot.jet = true;
        }),
      shot("Wind Wall", "Guard · +40 mm", "Brake in mid-court. Gain 8 shield and 40 mm extra reach this rally.", 5.72, 2.11, .27, 110,
        ({r, p, b}) => {
          p.shield += 8;
          r.windWall = true;
          b.vz *= .68;
        }),
      shot("Cyclone", "Hook · +12 wide", "Launch off the sideline with a strong outward kick. Wide landings add 12 win damage.", 6.75, 2.39, .7, 170,
        ({r, b}) => {
          kick(b, 1.55);
          if (r.shot.wide) r.techBonus += 12;
        }),
      shot("Drift Cut", "Crosswind · Haste", "Cut sharply back across the table. Move 30% faster for the rest of the rally.", 4.22, 1.91, .41, -60,
        ({r, b}) => {
          b.vx = b.x < 0 ? 1.46 : -1.46;
          b.vy *= .85;
          r.tailwind = true;
        }),
    ],
  },
  Vikram: {
    color: "Bloom", row: 4,
    shots: [
      shot("Root Break", "Break · +9–21", "Crush the rival’s shield. Add 9 win damage plus up to 12 from broken shield.", 8.14, 2.43, .42, -24,
        ({r, d, b}) => {
          r.techBonus += 9 + Math.min(12, d.shield);
          d.shield = 0;
          b.vy *= .86;
        }),
      shot("Banyan Guard", "Guard · Regrow", "Gain 14 shield. Each normal return you land this rally restores 3 HP.", 5.14, 2.24, .21, 53,
        ({r, p, b}) => {
          p.shield += 14;
          r.regrow = true;
          b.vz *= .9;
        }),
      shot("Vine Whip", "Snare · Poison", "Hook inward and poison for 2 rallies. Wide landings deal 8 per tick instead of 4.", 6.24, 2.33, .67, 118,
        ({r, d, b}) => {
          d.stacks = Math.min(2, d.stacks + (r.shot.wide ? 2 : 1));
          d.poison = 2;
          kick(b, -1.18);
        }),
      shot("Lotus Drop", "Cleanse · 7–16 HP", "Clear burn, poison and frost. Recover 7 HP plus 3 per condition cleared.", 4.02, 1.97, .2, 96,
        ({p, b}) => {
          const count = [p.burn, p.poison, p.frost].filter(Boolean).length;
          p.heat = p.stacks = p.burn = p.poison = p.frost = 0;
          p.pool = null;
          b.vy *= .74;
          return 7 + count * 3;
        }),
    ],
  },
  Rex: {
    color: "Gravity", row: 5,
    shots: [
      shot("Meteor", "Crush · Execute", "Slam down for 10 extra win damage. Double that bonus below half rival HP.", 8.31, 2.41, .36, 44,
        ({r, d, b}) => {
          b.vy *= .6;
          r.techBonus += d.hp * 2 < d.max ? 20 : 10;
        }),
      shot("Fossil Wall", "Steal shield", "Pull the ball to a stop sideways. Gain 10 shield and steal the rival’s shield.", 5.25, 2.16, .32, 78,
        ({p, d, b}) => {
          p.shield += 10 + d.shield;
          d.shield = 0;
          b.vx = 0;
        }),
      shot("Orbit", "Gravity · +6–24", "Spring high and hook toward centre. Add 3 win damage per return so far, minimum 6 and maximum 24.", 6.12, 2.38, .68, 146,
        ({r, b}) => {
          b.vy *= 1.36;
          b.vx = -b.x * 1.4;
          r.techBonus += Math.min(24, Math.max(6, 3 * r.returns));
        }),
      shot("Sinkhole", "Dead bounce · Trap", "Kill the bounce and cut the rival’s reach by 30% on this return.", 3.97, 1.9, .24, -22,
        ({r, b}) => {
          b.vz *= .64;
          b.vy *= .52;
          r.shot.trap = true;
        }),
    ],
  },
};

export function technique(player, slot = 0) {
  const kit = kits[player] || kits.Kai;
  return { ...moves[slot], ...kit.shots[slot].data, slot, color: kit.color, row: kit.row };
}

// An independent deck keeps AI, map and reward randomness unchanged. Switching
// shots changes only the current selection, never the order of future draws.
export function dealShot(r) {
  const w = r.road;
  if (!w.deck?.length) {
    w.deck = moves.map((_, i) => i);
    w.drawSeed ??= Math.imul(r.seed ^ 0x61c88647, 0x9e3779b1);
    const random = () => {
      w.drawSeed = (Math.imul(w.drawSeed, 1664525) + 1013904223) >>> 0;
      return w.drawSeed / 4294967296;
    };
    for (let i = w.deck.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [w.deck[i], w.deck[j]] = [w.deck[j], w.deck[i]];
    }
    if (w.deck[0] === w.dealt) {
      const j = 1 + Math.floor(random() * (w.deck.length - 1));
      [w.deck[0], w.deck[j]] = [w.deck[j], w.deck[0]];
    }
  }
  w.selected = w.dealt = w.deck.shift();
}

export function initShots(r) {
  if (!r.road || r.road.dealt != null) return;
  const old = r.road.selected;
  dealShot(r);
  if (moves[old]) r.road.selected = old;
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
  r.road.note =
    moves[slot].type + " power · Rank " + ranks[slot] + " · +" + 4 * ranks[slot] + " win damage";
  r.phase = "route";
}
export function equipMove(r, slot) {
  if (!r.road || !Number.isInteger(slot) || !moves[slot]) return;
  r.road.selected = slot;
}

export function powerBounce(r, b) {
  const w = r.road, shot = r.shot;
  if (!w || shot.i || shot.serve) return;
  const tech = shot.tech;
  if (!tech) {
    w.charge = Math.min(maxCharge, (w.charge ?? maxCharge) + 1);
    return r.regrow ? 3 : 0;
  }
  const [p, d] = r.team;
  r.techBonus = (r.techBonus || 0) + training(r)[tech.slot] * 4;
  if (shot.drawn) w.charge = Math.min(maxCharge, w.charge + 1);
  if (tech.alternate) return 0;
  const kit = Object.values(kits).find(k => k.color === tech.color);
  return kit.shots[tech.slot].land({ r, w, p, d, b });
}

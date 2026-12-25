// The map, HUD and room renderer share these rules with the point simulation.
export const encounters = {
  survival: ["Survival Room", "+5 shield every 5 returns. Reach 15 in one rally and win the match for a relic.", "Survival", "#60f5ed"],
  gold: ["Golden Table", "Armor. +1 coin per return. Ring hits give 3 coins and 5 shield. Max 15 coins.", "Golden Table", "#ffce56"],
  underground: ["Underground Club", "Double prize. Both sides gain +2 damage per return (max +16) and 12% speed from return 4.", "Underground", "#ff8353"],
  mystery: ["Mystery Challenger", "Random rival and fusion. Bounces shift left, right or high each point. +8 coins.", "Mystery", "#d598ff"],
  cursed: ["Cursed Shop", "Rally winner heals 6 HP. Beat the shopkeeper for a relic.", "Cursed Shop", "#a3ee79"],
};
export const target = { x: .34, z: -.88, radius: .245 };
export function targetX(r) {
  return ((r.combo || 0) + r.point) % 2 ? -target.x : target.x;
}
export function shift(r) {
  return (r.point + (r.seed >>> 0)) % 3;
}
export function pressure(r) {
  return r.road?.match?.event === "underground" ? 2 * Math.min(8, r.returns || 0) : 0;
}
export function roomStatus(r) {
  const m = r.road?.match;
  switch (m?.event) {
    case "survival": return (m.survived ? "15 reached" : r.returns + "/15") + " · +5 shield every 5";
    case "gold": return m.gold + "/15 coins · Aim for gold";
    case "underground": return "+" + pressure(r) + " DMG · " + (r.returns >= 4 ? "Speed +12%" : "Speed up at 4");
    case "mystery": return ["← Drift left", "Drift right →", "↑ High bounce"][shift(r)];
    case "cursed": return "Rally winner heals 6 HP";
  }
  return null;
}

export function roomBounce(r, b) {
  const m = r.road?.match, s = r.shot;
  if (!m?.event || s.serve) return;
  switch (m.event) {
    case "survival":
      if (r.returns >= 15) m.survived = true;
      if (r.returns % 5 === 0) {
        r.team[0].shield += 5;
        s.roomCue = r.returns === 15 ? "15 reached · +5 shield" : "+5 shield";
      }
      break;
    case "gold": {
      if (s.i) break;
      const hit = Math.hypot(b.x - targetX(r), b.z - target.z) <= target.radius;
      const gain = Math.min(15 - m.gold, hit ? 3 : 1);
      m.gold += gain;
      r.coins += gain;
      if (hit) {
        r.team[0].shield += 5;
        s.roomCue = (gain ? "+" + gain + " coins · " : "") + "+5 shield";
      }
      break;
    }
    case "underground":
      if (r.returns >= 4) b.vz *= 1.12;
      if (r.returns === 4) s.roomCue = "Overdrive · +12% speed";
      break;
    case "mystery": {
      const effect = shift(r);
      if (effect === 2) b.vy *= 1.24;
      else b.vx = (b.vx || 0) + (effect ? .72 : -.72);
      break;
    }
  }
}

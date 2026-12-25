// Benefits and costs use the same rules on either side of the table.
export const mutations = {
  Thunderstorm: ["Volt", "+6 damage per 3 returns", "−3 damage before 3 returns"],
  "Vampire Bat": ["Venom", "Perfect blocks heal 7 HP", "−4 damage on wins"],
  "Meteor Strike": ["Fire", "Smashes kick out 14% faster", "12 mm less reach"],
  "Time Warp": ["Gravity", "Incoming power balls slow 22%", "Own returns slow 8%"],
  "Glass Cannon": ["Shatter", "+7 damage on wins", "Take 5 extra damage"],
  "Iron Shell": ["Static Shield", "First return grants 7 shield", "15 mm less reach"],
  Deadeye: ["Echo", "Wide winners deal +9 damage", "Other wins deal −4 damage"],
  "Long Arms": ["Gale", "20 mm more reach", "−5 damage on wins"],
  "Second Wind": ["Adrenaline", "At 35% HP or less, first return heals 6", "Take 3 extra damage"],
  Sidewinder: ["flip", "Returns kick left, then right", "Returns bounce 15% higher"],
  "Fast Start": ["Bloom", "+7 damage through 1 return", "−5 damage after 2+ returns"],
  Icebreaker: ["Ice", "First return clears frost, burn and poison", "Take 4 extra damage"],
};
const names = Object.keys(mutations);

// The rival's roll must survive reloads without advancing the AI or reward streams.
export function restoreMutations(r) {
  const m = r.road?.match;
  if (!m || !(m.choices || m.mutation)) return;
  if (!names.includes(m.rivalMutation)) {
    let seed = r.seed ^ Math.imul(r.road.path.length + 1, 277) ^ r.id;
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    m.rivalMutation = names[(seed >>> 0) % names.length];
  }
  // Preserve the original offers at the front of an older checkpoint.
  if (m.choices) m.choices = [...new Set([...m.choices.filter(k => names.includes(k)), ...names])];
}

export function chooseMutation(r, key) {
  const m = r.road?.match;
  if (!m?.choices || m.mutation || !["ready", "settled"].includes(r.phase)) return;
  restoreMutations(r);
  if (!m.choices.includes(key)) return;
  m.mutation = key;
  delete m.choices;
}

export function mutationOf(r, i) {
  const m = r.road?.match;
  if (m?.mutation) return i ? m.rivalMutation : m.mutation;
}

export function mutationReach(r, i) {
  switch (mutationOf(r, i)) {
    case "Long Arms": return .020;
    case "Iron Shell": return -.015;
    case "Meteor Strike": return -.012;
    default: return 0;
  }
}

export function mutationDamage(r, winner, strike) {
  const other = mutationOf(r, 1 - winner);
  const exposed = other === "Glass Cannon" ? 5 : other === "Second Wind" ? 3 : other === "Icebreaker" ? 4 : 0;
  const count = r.mutationHits?.[winner] || 0;
  switch (mutationOf(r, winner)) {
    case "Thunderstorm": return exposed + (count < 3 ? -3 : Math.floor(count / 3) * 6);
    case "Vampire Bat": return exposed - 4;
    case "Glass Cannon": return exposed + 7;
    case "Deadeye": return exposed + (strike?.wide ? 9 : -4);
    case "Long Arms": return exposed - 5;
    case "Fast Start": return exposed + (count <= 1 ? 7 : -5);
    default: return exposed;
  }
}

export function meteorBounce(s, b) {
  b.vz *= 1.14;
  b.vx = (b.vx || 0) + Math.sign(b.x || 1) * 1.1;
  s.flare = "FireGravity";
}

// Only called for a legal first bounce. Count each side's own returns per rally.
export function mutateLanding(r, b, heal, cleanse) {
  if (!r.road?.match?.mutation) return;
  const s = r.shot, i = s.i, p = r.team[i];
  if (s.tag && mutationOf(r, 1 - i) === "Time Warp") {
    b.vz *= .78;
    b.vy *= 1.18;
  }
  if (s.serve) return;
  const count = ++(r.mutationHits ??= [0, 0])[i];
  switch (mutationOf(r, i)) {
    case "Thunderstorm":
      if (count % 3 === 0) s.flare = "Volt";
      break;
    case "Vampire Bat":
      if (s.perfect && s.stroke === "Block" && heal(r, i, 7)) s.flare = "Venom";
      break;
    case "Meteor Strike":
      if (s.smash) meteorBounce(s, b);
      break;
    case "Time Warp":
      b.vz *= .92;
      break;
    case "Iron Shell":
      if (count === 1) {
        p.shield += 7;
        s.flare = "Ice";
      }
      break;
    case "Second Wind":
      if (count === 1 && p.hp <= p.max * .35 && heal(r, i, 6)) s.flare = "Bloom";
      break;
    case "Sidewinder":
      b.vx = (b.vx || 0) + (i ? -1 : 1) * (count % 2 ? -1 : 1) * 1.25;
      b.vy *= 1.15;
      s.flare = "Gale";
      break;
    case "Icebreaker":
      if (count === 1) {
        cleanse(p);
        s.flare = "Ice";
      }
      break;
  }
}

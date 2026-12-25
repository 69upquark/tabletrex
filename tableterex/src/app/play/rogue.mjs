// Shared, deterministic run state. Distances in metres, durations in seconds.
export const heroes = {
  Kai: ['H', 'Steady Hand', 'One late block saved per floor.', 'Mira Yuna Ezra Vikram Rex'],
  Mira: ['B', 'Quick Step', 'Move 20% faster after a return.', 'Kai Yuna Ezra Vikram Rex'],
  Yuna: ['G', 'Spin Artist', '20% more spin on brush strokes.', 'Mira Kai Ezra Vikram Rex'],
  Ezra: ['H', 'Power Drive', 'Flat drives launch 12% faster.', 'Kai Mira Yuna Vikram Rex'],
  Vikram: ['G', 'Soft Hands', 'Blocks reduce sideways errors by 25%.', 'Kai Mira Yuna Ezra Rex'],
  Rex: ['T', 'Second Wind', 'An extra Plain after your first loss.', 'Mira Yuna Ezra Vikram Kai'],
};
export const floors = [
  ['Warm-up', 120, 0.27, 0.265, 0.21],
  ['Read it', 140, 0.25, 0.23, 0.185],
  ['Crosscourt', 170, 0.23, 0.21, 0.16],
  ['Switch', 190, 0.21, 0.19, 0.145],
  ['Mirror', 220, 0.2, 0.175, 0.125],
];
export const bases = ['H', 'G', 'B', 'T'];
export const balls = {
  P: { name: 'Plain', hint: 'A regular ball without a power.' },
  H: { name: 'Hot Shot', hint: '35% faster after the bounce', speed: 0.35 },
  G: { name: 'Ghost Shot', hint: 'Vanishes at the net for 160 ms', fade: 0.16 },
  B: { name: 'Banana Shot', hint: 'Kicks sideways at 2.2 m/s', kick: 2.2 },
  T: {
    name: 'Triple Trouble',
    hint: 'Two decoys split at the net',
    alpha: 0.62,
    split: 0.38,
  },
  H2: { name: 'Hot Shot II', hint: '55% faster after the bounce', speed: 0.55 },
  G2: { name: 'Ghost Shot II', hint: 'Vanishes for 220 ms', fade: 0.22 },
  B2: { name: 'Banana Shot II', hint: 'Side kick at 3 m/s', kick: 3 },
  T2: {
    name: 'Triple Trouble II',
    hint: 'Brighter decoys last 480 ms',
    alpha: 0.84,
    split: 0.48,
  },
  HG: {
    name: 'Ghost Pepper',
    hint: '145 ms fade and 30% more pace',
    fade: 0.145,
    speed: 0.3,
  },
  HB: {
    name: 'Flambé',
    hint: '25% more pace and a side kick',
    speed: 0.25,
    kick: 1.9,
  },
  HT: {
    name: 'Meteor Shower',
    hint: 'Two fire decoys and 28% more pace',
    speed: 0.28,
    alpha: 0.68,
    split: 0.38,
  },
  GB: {
    name: 'Phantom Peel',
    hint: '150 ms fade and a side kick',
    fade: 0.15,
    kick: 2,
  },
  GT: {
    name: 'Haunted House',
    hint: 'Fades, then splits on the bounce',
    fade: 0.14,
    alpha: 0.74,
    split: 0.3,
    late: true,
  },
  BT: {
    name: 'Fruit Salad',
    hint: 'Two decoys and a side kick',
    alpha: 0.68,
    split: 0.39,
    kick: 2,
  },
};
export const recipes = Object.keys(balls).filter((k) => k.length === 2 && k[1] !== '2');
export function combine(a, b) {
  if (!bases.includes(a) || !bases.includes(b)) return null;
  if (a === b) return a + '2';
  return bases.indexOf(a) < bases.indexOf(b) ? a + b : b + a;
}
export function random(seed) {
  let x = seed >>> 0;
  return () => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    return x / 4294967296;
  };
}
function shuffle(list, seed) {
  const r = random(seed);
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
export function startRun(hero, seed) {
  if (!Object.hasOwn(heroes, hero)) hero = 'Kai';
  return attempt({
    hero,
    seed,
    route: heroes[hero][3].split(' '),
    floor: 0,
    hearts: 2,
    rack: [...bases, heroes[hero][0]],
    stats: {
      points: 0,
      serves: 0,
      gold: 0,
      wins: 0,
      redraws: 0,
      copies: 0,
      unused: 0,
      misses: {},
      best: 0,
    },
  });
}
export function attempt(run, stop = '') {
  const order = shuffle([0, 1, 2, 3, 4], run.seed + run.floor * 997);
  return {
    ...run,
    stop,
    order,
    queue: [...order],
    redraws: stop === 'rest' && run.hearts === 2 ? 2 : 1,
    hearts: stop === 'rest' ? Math.min(2, run.hearts + 1) : run.hearts,
    slot: null,
    score: 0,
    used: 0,
    bonus: false,
    saved: false,
    copy: null,
    warned: false,
    last: null,
    receipt: null,
    result: null,
    landings: [],
    draft: null,
  };
}
export const rings = (run, returns = 0) => {
  const swap = !!(run.used % 2) !== (run.floor === 3 && returns >= 2);
  return [-1, 1].map((s, i) => ({
    x: s * 0.44,
    z: run.floor === 2 || run.floor === 3 ? (i === +swap ? -0.47 : -1.07) : -0.88,
    r: floors[run.floor][2] * (run.stop === 'dare' ? 0.7 : 1),
  }));
};
// Existing checkpoints and live rooms retain the original thresholds.
const soloGoals = [80, 110, 150, 180, 220];
export const target = (run) => run.solo ? soloGoals[run.floor] : floors[run.floor][1];
export const card = (run, slot) => run.rack[slot] || 'P';
export function draw(run, slot, redraw = false) {
  const i = run.queue.indexOf(slot);
  if (i < 0 || i > 2 || run.slot !== null) return false;
  if (redraw) {
    if (!run.redraws || run.queue.length <= 3) return false;
    run.queue[i] = run.queue.splice(3, 1)[0];
    run.queue.push(slot);
    run.redraws--;
    run.stats.redraws++;
  } else {
    run.slot = run.queue.splice(i, 1)[0];
  }
  return true;
}
export function landing(run, point, x, z, power, catchBall) {
  const gold = rings(run, point.returns).some((t) => Math.hypot(x - t.x, z - t.z) <= t.r);
  run.landings.push([x, z, gold]);
  point.returns++;
  if (gold) point.gold = run.stop === 'dare' ? 60 : 30;
  if (point.returns === 3) point.streak = 10;
  if (power?.endsWith('2')) point.tier = 10;
  if (gold && catchBall && !run.copy) {
    run.copy = catchBall[0];
    point.copy = run.copy;
    run.stats.copies++;
  }
  return gold;
}
export function settle(run, point, win, reason) {
  if (run.slot === null) return;
  const { gold = 0, streak = 0, tier = 0 } = point;
  const gain = (win ? 20 : 0) + gold + streak + tier;
  const ball = card(run, run.slot);
  run.receipt = { ...point, win, reason, gain, ball };
  run.score += gain;
  run.used++;
  run.slot = null;
  const stats = run.stats;
  stats.serves++;
  stats.points += gain;
  stats.wins += +win;
  stats.gold += Number(!!gold);
  if (!point.spent && ball !== 'P') stats.unused++;
  if (!win) stats.misses[reason] = (stats.misses[reason] || 0) + 1;
  if (gain > stats.best) {
    stats.best = gain;
    stats.combo = ball;
  }
  if (!win && run.hero === 'Rex' && !run.bonus) {
    run.bonus = true;
    run.queue.push(5);
  }
  if (run.score >= target(run)) run.result = run.floor === 4 ? 'won' : 'clear';
  else if (!run.queue.length) run.result = --run.hearts ? 'retry' : 'over';
  return run.result;
}
export function offers(run) {
  const pool = shuffle(
    bases.filter((x) => x !== run.copy),
    run.seed ^ ((run.floor + 1) * 349993),
  );
  if (run.copy) pool.unshift(run.copy);
  return pool.slice(0, 3);
}
// Rebuild the preview from the entering rack. The same validation runs on the server.
export function reward(run, claims = [], pair = []) {
  const rack = [...run.rack],
    options = offers(run);
  if (!Array.isArray(claims) || !Array.isArray(pair) || claims.length > (run.copy ? 2 : 1))
    return null;
  for (const [i, c] of claims.entries()) {
    if (c === null) continue;
    if (
      !c ||
      !Number.isInteger(c.slot) ||
      c.slot < 0 ||
      c.slot > 4 ||
      !(run.copy && i === 0 ? [run.copy] : options.filter((x) => x !== run.copy)).includes(c.id)
    )
      return null;
    rack[c.slot] = rack[c.slot] === c.id ? c.id + '2' : c.id;
  }
  if (pair.length) {
    const [a, b] = pair;
    if (pair.length !== 2 || a === b || !pair.every((n) => Number.isInteger(n) && n >= 0 && n < 5))
      return null;
    const id = combine(rack[a], rack[b]);
    if (!id) return null;
    rack[a] = id;
    rack[b] = 'P';
  }
  return rack;
}
export function climb(run, claims, stop, pair) {
  if (
    run.result !== 'clear' ||
    !['rest', 'dare', 'workshop'].includes(stop) ||
    !Array.isArray(claims) ||
    claims.length !== (run.copy ? 2 : 1) ||
    !Array.isArray(pair) ||
    pair.length !== (stop === 'workshop' ? 2 : 0)
  )
    return null;
  const rack = reward(run, claims, pair);
  return rack && attempt({ ...run, rack, floor: run.floor + 1 }, stop);
}

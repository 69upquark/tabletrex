// Rows choose the core, columns choose the second charge. Order is meaningful.
// Both the room and the browser use these definitions, including the guide.
export const bases = ['Fire', 'Ice', 'Volt', 'Venom', 'Gravity', 'Gale', 'Bloom', 'Echo'];
const rows = [
  [
    ['Solar Flare', '#ff4c12', { speed: 24, burn: 8, bonus: 12 }],
    ['Steam Burst', '#f2ece0', { mist: true, speed: 15, bonus: 10 }],
    ['Arc Flash', '#ffae12', { speed: 18, chip: 8, burn: 4 }],
    ['Dragon Breath', '#ff743b', { burn: 6, poison: 1, high: 12 }],
    ['Meteor', '#ff523b', { low: 36, burn: 5, pierce: true }],
    ['Firestorm', '#ff992d', { speed: 18, kick: 1.45, burn: 5 }],
    ['Phoenix', '#ff9b85', { burn: 6, rescue: 14 }],
    ['Afterburn', '#ff804f', { speed: 12, burn: 4, rally: 12 }],
  ],
  [
    ['Thermal Shock', '#93e5eb', { frost: 2, smash: 20, speed: 10 }],
    ['Whiteout', '#c6f6ff', { frost: 3, mist: true, low: 16 }],
    ['Thunderfrost', '#81e7ff', { chip: 3, frost: 1 }],
    ['Black Ice', '#7be3cf', { frost: 2, poison: 1, low: 20 }],
    ['Glacier', '#89b5ff', { frost: 2, narrow: 24, slow: 12 }],
    ['Blizzard', '#6ce4ff', { frost: 1, kick: -1.8, high: 16 }],
    ['Snowdrop', '#b6f6ee', { frost: 1, clean: true, heal: 7 }],
    ['Cold Snap', '#a0baff', { frost: 2, block: 12, bank: 1 }],
  ],
  [
    ['Plasma', '#ffca45', { chip: 7, speed: 23, bonus: 7 }],
    ['Circuit Breaker', '#d3faff', { chip: 6, silence: true, frost: 1 }],
    ['Chain Lightning', '#ffe338', { chip: 10, bank: 2 }],
    ['Live Wire', '#d8f646', { chip: 5, venomHit: 2 }],
    ['Railgun', '#edcaff', { speed: 26, narrow: 18, chip: 4 }],
    ['Ball Lightning', '#fbf266', { kick: 1.35, chip: 6, high: 23 }],
    ['Battery', '#ffe69b', { chip: 5, shield: 10, bank: 1 }],
    ['Double Tap', '#ffc66c', { chip: 6, rally: 10, slow: 10 }],
  ],
  [
    ['Cinder Rot', '#e6c44e', { venomHit: 1, burn: 7, speed: 9 }],
    ['Hemlock', '#8cfec1', { frost: 2, venomHit: 2 }],
    ['Neurotoxin', '#c8fa35', { poison: 2, silence: true, chip: 4 }],
    ['Pandemic', '#85f42a', { poison: 2, venomHit: 2, slow: 14 }],
    ['Tar Pit', '#a5bf57', { low: 32, poison: 2, narrow: 13 }],
    ['Spore Cloud', '#abef70', { mist: true, kick: -1.4, venomHit: 1 }],
    ['Nightshade', '#d8f58b', { poison: 1, lifesteal: 13, low: 12 }],
    ['Snakebite', '#bdee63', { venomHit: 1, rally: 14, kick: .8 }],
  ],
  [
    ['Impact Crater', '#e389ff', { low: 33, bonus: 19, speed: 10 }],
    ['Event Horizon', '#a8aaff', { low: 28, narrow: 28, frost: 1 }],
    ['Pulsar', '#cd9dfa', { high: 30, chip: 7, narrow: 14 }],
    ['Quicksand', '#bea4c6', { low: 37, slow: 16, venomHit: 2 }],
    ['Singularity', '#994dff', { low: 40, narrow: 32, pierce: true }],
    ['Slingshot', '#9f89ff', { high: 20, speed: 20, kick: -1.2 }],
    ['Sanctuary', '#eabaff', { low: 17, shield: 14, clean: true }],
    ['Time Dilation', '#ac78fa', { slow: 21, reach: 45, block: 13 }],
  ],
  [
    ['Sirocco', '#ffbf8f', { kick: -1.65, speed: 13, burn: 6 }],
    ['Polar Wind', '#9bf6ff', { kick: 1.7, frost: 2, low: 15 }],
    ['Tempest', '#8af5de', { kick: -1.5, chip: 8, speed: 14 }],
    ['Miasma', '#66e9a9', { kick: 1.6, poison: 1, silence: true }],
    ['Downburst', '#63ccff', { kick: -1.9, low: 29, narrow: 12 }],
    ['Tornado', '#28ffe0', { kick: 2.2, high: 24, bonus: 11 }],
    ['Tailwind', '#81ffd6', { kick: 1.1, reach: 40, heal: 6 }],
    ['Phantom Gust', '#5bdbec', { kick: -1.35, mist: true, smash: 16 }],
  ],
  [
    ['Sunflower', '#ff8574', { heal: 9, burn: 5, high: 13 }],
    ['Winter Rose', '#f1c6ff', { clean: true, shield: 8, frost: 2 }],
    ['Heartshock', '#ffc1ac', { heal: 6, chip: 7, bank: 1 }],
    ['Antidote', '#f3cf94', { clean: true, poison: 2, heal: 5 }],
    ['Root Wall', '#f7a3de', { shield: 13, narrow: 21, low: 15 }],
    ['Windflower', '#ffbcd0', { kick: -.95, high: 21, rescue: 16 }],
    ['Rebirth', '#ff77a9', { heal: 12, clean: true, shield: 6 }],
    ['Second Spring', '#fea3ce', { rescue: 12, lifesteal: 12, block: 8 }],
  ],
  [
    ['Flashback', '#ff9ab1', { mist: true, burn: 5, rally: 9 }],
    ['Ice Mirror', '#b1cfff', { mist: true, frost: 1, reach: 35, smash: 14 }],
    ['Resonance', '#ecc5ff', { bank: 3, chip: 4, slow: 8 }],
    ['Haunting', '#d3a4ce', { mist: true, poison: 2, silence: true }],
    ['Rewind', '#ae91fc', { mist: true, low: 26, block: 15 }],
    ['Mirage', '#7ceaff', { mist: true, kick: 1.9, narrow: 16 }],
    ['Refrain', '#ffbfed', { lifesteal: 10, bank: 2, rally: 8 }],
    ['Encore', '#f3a2ff', { rally: 18, reach: 30, silence: true }],
  ],
];

const describe = {
  speed: n => '+' + n + '% pace',
  slow: n => '−' + n + '% pace',
  high: n => '+' + n + '% bounce',
  low: n => '−' + n + '% bounce',
  kick: n => (n > 0 ? 'Right' : 'Left') + ' kick ' + Math.abs(n) + ' m/s',
  frost: n => 'Slow movement for ' + n + (n === 1 ? ' rally' : ' rallies'),
  chip: n => n + ' damage on contact',
  burn: n => 'Direct win burns for ' + n + ' twice',
  poison: n => 'Direct win poisons for ' + n * 4 + ' twice',
  venomHit: n => 'Contact poisons for ' + n * 4 + ' twice',
  mist: () => 'Fades at the net',
  silence: () => 'Stops rubber powers on the return',
  narrow: n => '−' + n + '% rival reach',
  bonus: n => '+' + n + ' on a direct win',
  shield: n => 'Block ' + n + ' damage this rally',
  heal: n => 'Heal ' + n + ' HP on bounce',
  rescue: n => 'Recover ' + n + ' HP if you lose and survive',
  clean: () => 'Cleanse burn, poison and frost',
  lifesteal: n => 'Heal ' + n + ' on a rally win',
  bank: n => '+' + n + ' Magnet ' + (n === 1 ? 'stack' : 'stacks') + ' (3 gives +15 on a win)',
  pierce: () => 'Bypass shields this rally',
  reach: n => '+' + n + ' mm reach this rally',
  rally: n => '+' + n + ' damage if you win after a return',
  block: n => '+' + n + ' on a winning block',
  smash: n => '+' + n + ' on a winning smash',
};

export const powers = {
  Fire: { speed: 20, burn: 5 },
  Ice: { frost: 2 },
  Volt: { chip: 5 },
  Venom: { poison: 1 },
  Gravity: { low: 35, narrow: 20 },
  Gale: { kick: 1.25 },
  Bloom: { heal: 5, clean: true },
  Echo: { rally: 7, reach: 18 },
};
export const recipes = {};
export const fused = {};
export function fusionKey(a, b) {
  if (!bases.includes(a) || !bases.includes(b)) return null;
  // Keep existing inventory IDs valid for saved runs.
  if (a === 'Fire' && b === 'Ice') return 'Steam';
  if (a === 'Ice' && b === 'Volt') return 'Thunder';
  return a + b;
}
for (const [i, core] of bases.entries()) {
  for (const [j, second] of bases.entries()) {
    const [name, color, effect] = rows[i][j];
    const key = fusionKey(core, second);
    recipes[key] = [core, second];
    powers[key] = effect;
    fused[key] = [color, name, Object.entries(effect).map(([k, v]) => describe[k](v)).join(' · ')];
  }
}

export function fuseSlots(pocket, first, second) {
  if (!Number.isInteger(first) || !Number.isInteger(second) || first === second ||
      first < 0 || second < 0 || first >= pocket.length || second >= pocket.length) return -1;
  const id = fusionKey(pocket[first], pocket[second]);
  if (!id) return -1;
  pocket[first] = id;
  pocket.splice(second, 1);
  return first - Number(second < first);
}

export function possible(pocket) {
  const ids = new Set();
  pocket.forEach((a, i) => pocket.forEach((b, j) => {
    const id = fusionKey(a, b);
    if (i !== j && id) ids.add(id);
  }));
  return [...ids];
}

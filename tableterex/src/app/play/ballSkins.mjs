import { bases, recipes } from './fusion.mjs';

export const ballIds = [...bases, ...Object.keys(recipes)];
export const columns = 8;
export const tile = 224;
export const rows = Math.ceil(ballIds.length / columns);
export const atlas = '/rally/combat-orbs.webp';
export const skins = Object.fromEntries(ballIds.map((name, i) => [name, {
  number: String(i + 1).padStart(2, '0'),
  x: i % columns,
  y: Math.floor(i / columns),
  css: {
    backgroundImage: 'url(' + atlas + ')',
    backgroundSize: columns * 100 + '% ' + rows * 100 + '%',
    backgroundPosition: i % columns * 100 / (columns - 1) + '% ' + Math.floor(i / columns) * 100 / (rows - 1) + '%',
  },
}]));

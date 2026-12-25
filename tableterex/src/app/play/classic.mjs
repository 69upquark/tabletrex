import { bases, recipes, fused } from './fusion.mjs';

// Pace and bounce are percentages, kick is cm/s to the server's right.
// Each ordered pair keeps its core's full effect and half its partner's.
const profiles = {
  Fire:    [ 8,  0,   0, '#ff752b'],
  Ice:     [-6,  4,   0, '#8bdeff'],
  Volt:    [ 5, -4,  18, '#ffdf38'],
  Venom:   [ 0, -3, -40, '#b0ed50'],
  Gravity: [ 2, -8,   0, '#c896ff'],
  Gale:    [ 0,  0,  54, '#62eed3'],
  Bloom:   [ 0,  9,   0, '#ff9db1'],
  Echo:    [-3,  5, -32, '#eeacff'],
};

export const classicBalls = Object.fromEntries([...bases, ...Object.keys(recipes)].map(id => {
  const [a,b] = recipes[id] || [id];
  const [pace, lift, kick] = profiles[a].slice(0,3).map((v,i) =>
    Math.round(v + (b ? profiles[b][i] / 2 : 0)));
  const [color, name] = fused[id] || [profiles[a][3], a];
  const detail = [
    pace && (pace > 0 ? '+' : '') + pace + '% pace',
    lift && (lift > 0 ? '+' : '') + lift + '% bounce',
    kick && (kick > 0 ? 'Right' : 'Left') + ' kick ' + Math.abs(kick) + ' cm/s',
  ].filter(Boolean).join(' · ');
  return [id, { name, color, pace, lift, kick, detail }];
}));

export function classicId(id) {
  return typeof id === 'string' && Object.hasOwn(classicBalls, id) ? id : null;
}

export function classicBounce(ball, id) {
  const power = classicBalls[classicId(id)];
  if (!power) return;
  ball.vx -= Math.sign(ball.vz) * power.kick / 100;
  ball.vz *= 1 + power.pace / 100;
  ball.vy *= 1 + power.lift / 100;
}

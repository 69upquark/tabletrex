import { clamp } from './simulation.mjs';

// Only the display uses this clock. Keep the server snapshot intact for
// controls, scores, effects and turn changes. Never retain a chain of frames.
export function receivedFrame(previous, frame, now) {
  if (frame.phase !== 'live' && frame.phase !== 'toss') return frame;
  const step = previous ? frame.t - previous.t : 0;
  const last = previous?.motion;
  const continuous = last && previous.phase === frame.phase &&
    step > .008 && step < .1 && now - last.received < 150;
  // Follow the room clock through packet jitter. Adapt gently to a longer
  // route, reset immediately on a pause, reconnect or fresh toss.
  const expected = continuous ? last.at + step * 1000 : now;
  const at = now - expected > 80 ? now : Math.min(now, expected + .25);
  const motion = { at, received: now };
  if (continuous && frame.hits === previous.hits && frame.turn === previous.turn &&
      frame.phase === 'live' && now - expected <= 80) {
    motion.velocity = frame.ball.map((x, i) => (x - previous.ball[i]) / step);
  }
  return { ...frame, motion };
}

export function renderFrame(frame, now) {
  const m = frame.motion;
  if (!m) return frame;
  // Leave a small margin for early packets. Stop after about one broadcast
  // interval, even if the connection stalls or a tab goes into the background.
  const age = clamp((now - m.at - 8) / 1000, m.velocity ? -.008 : 0, .048);
  if (!age) return frame;
  const t = frame.t + age;
  const [x, y, z] = frame.ball;
  if (frame.phase === 'toss') {
    const left = Math.max(0, frame.left - age);
    const f = clamp(left / .83, 0, 1);
    return { ...frame, t, left, ball: [x, .29 + .94 * f * (1 - f), z] };
  }
  if (!m.velocity) return frame;
  const [vx, vy, vz] = m.velocity;
  // Don't invent rebounds, returns, or a crossing below the top of the net.
  let travel = age;
  if (vy < 0) travel = Math.min(travel, Math.max(0, (y - .02) / -vy));
  if (vz && vz * z >= 0)
    travel = Math.min(travel, Math.max(0, (1.375 - Math.abs(z)) / Math.abs(vz)));
  if (vz * z < 0 && -z / vz < travel && y - vy * z / vz <= .1725)
    travel = -z / vz;
  return { ...frame, t, ball: [x + vx * travel, y + vy * travel, z + vz * travel] };
}

// Feed pointer events directly as well as keyboard updates from the render
// loop. Keep the 25 Hz budget independent of screen refresh, without queuing
// stale positions when the user stops moving or the browser drops a frame.
export function sendPosition(control, send, now) {
  if (control.x === control.sentX) return;
  if (control.due != null && (now < control.due || now - control.lastSent < 24)) return;
  send({ type: 'input', x: control.x });
  control.sentX = control.x;
  control.lastSent = now;
  const late = control.due == null || now - control.due >= 40;
  control.due = (late ? now : control.due) + 40;
}

export function smoothCourt(next, previous, dt, local, rogue = false) {
  if (!previous || next.t < previous.t || next.t - previous.t > .15) return;
  const fast = Math.exp(-dt / .019);
  const remote = Math.exp(-dt * (rogue ? 41 : 22));
  const follow = Math.exp(-dt * 32);
  for (const key of ['ball', 'player', 'bot', 'partner']) {
    if (!next[key] || !previous[key] || (rogue && key === 'player')) continue;
    const rest = key === 'ball' ? Math.exp(-dt * 70) : key === 'player' ? follow : remote;
    for (const k of ['x', 'y', 'z', 'stance', 'rest', 'ready', 'turn']) {
      if (!Number.isFinite(next[key][k]) || !Number.isFinite(previous[key][k])) continue;
      const weight = local && key === 'player' && k === 'x' ? fast : rest;
      next[key][k] += (previous[key][k] - next[key][k]) * weight;
    }
  }
}

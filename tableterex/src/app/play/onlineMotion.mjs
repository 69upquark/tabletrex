import { courtSize, roomSpeed, returnPlane } from './courtSize.mjs';
import { clamp, dt, flight, rebound } from './simulation.mjs';

// Only the display uses this clock. Keep the server snapshot intact for
// controls, scores, effects and turn changes. Never retain a chain of frames.
export function receivedFrame(previous, frame, now, latency = 0) {
  if (Array.isArray(frame)) {
    if (!previous) return null;
    const [t, left, ball, pads, v] = frame;
    frame = { ...previous, t, left, ball, pads, v };
  }
  if (frame.phase !== 'live' && frame.phase !== 'toss') return frame;
  const step = previous ? frame.t - previous.t : 0;
  const last = previous?.motion;
  const continuous = last && previous.phase === frame.phase &&
    step > .008 && step < .1 && now - last.received < 150;
  // Follow the room clock through packet jitter. Adapt gently to a longer
  // route, reset immediately on a pause, reconnect or fresh toss.
  const expected = continuous ? last.at + step * 1000 : now;
  const at = now - expected > 80 ? now : Math.min(now, expected + .25);
  const motion = { at, received: now, lead: clamp(latency, 0, 55) };
  if (!frame.v && continuous && frame.hits === previous.hits && frame.turn === previous.turn &&
      frame.phase === 'live' && now - expected <= 80) {
    motion.velocity = frame.ball.map((x, i) => (x - previous.ball[i]) / step);
  }
  return { ...frame, motion };
}

// Advance a copy with the same 240 Hz drag and spin equations as the room.
// The last fractional step interpolates at the display refresh rate. Never
// speculate on a paddle hit, an elemental bounce, a let or a point.
function projectedBall(frame, age, specialServe) {
  const [x,y,z] = frame.ball;
  const [vx,vy,vz,spin,sideSpin,roll,bounces,carry] = frame.v;
  const b = { x,y,z,vx,vy,vz,spin,sideSpin,roll };
  const { half } = courtSize(frame.pads.length === 4);
  let seconds = age * roomSpeed + carry / 10000;
  while (seconds > 0) {
    const px = b.x, py = b.y, pz = b.z;
    flight(b);
    if (pz * b.z <= 0 && b.y <= .1725) return [px, py, pz];
    if (b.y <= .02 && b.vy < 0) {
      if (bounces > 0 || Math.abs(b.z) > 1.37 || Math.abs(b.x) > half ||
          (b.z * vz > 0) !== (bounces === 0) ||
          (bounces === 0 && (frame.combat?.tag || specialServe))) return [b.x, .02, b.z];
      rebound(b);
    }
    if (b.z * b.vz > 0 && Math.abs(b.z) >= returnPlane)
      return [b.x, b.y, Math.sign(b.z) * returnPlane];
    if (seconds < dt) {
      const f = seconds / dt;
      return [px + (b.x-px)*f, py + (b.y-py)*f, pz + (b.z-pz)*f];
    }
    seconds -= dt;
  }
  return [b.x,b.y,b.z];
}

export function renderFrame(frame, now, specialServe = false) {
  const m = frame.motion;
  if (!m) return frame;
  if (frame.v) {
    const age = clamp(now - m.at + m.lead, 0, Math.min(105, m.lead + 65)) / 1000;
    return { ...frame, t: frame.t + age, ball: projectedBall(frame, age, specialServe) };
  }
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
    travel = Math.min(travel, Math.max(0, (returnPlane - Math.abs(z)) / Math.abs(vz)));
  if (vz * z < 0 && -z / vz < travel && y - vy * z / vz <= .1725)
    travel = -z / vz;
  return { ...frame, t, ball: [x + vx * travel, y + vy * travel, z + vz * travel] };
}

// Send a committed flick while the pointer is still down if waiting for
// release would risk missing contact. Include both legs of the trip.
export function commitFlick(frame, gesture, now) {
  if (!frame.motion || frame.v?.[6] !== 1 || frame.phase !== 'live') return false;
  if (gesture.kind === 'Drive' && Math.abs(gesture.angle) < .32) return false;
  const flightMs = (returnPlane - Math.abs(frame.ball[2])) * 1000 / (Math.abs(frame.v[2]) * roomSpeed);
  const remaining = flightMs - (now - frame.motion.at) - 2 * frame.motion.lead;
  return remaining > 0 && remaining < 85;
}

// Feed pointer events directly as well as keyboard updates from the render
// loop. Keep the normal 25 Hz budget independent of screen refresh, without queuing
// stale positions when the user stops moving or the browser drops a frame.
export function sendPosition(control, send, now, urgent = false) {
  if (control.x === control.sentX) return;
  const interval = urgent ? 20 : 40;
  if (control.due != null && (now - control.lastSent < (urgent ? 18 : 24) ||
      (!urgent && now < control.due))) return;
  if (send({ type: 'input', x: control.x }) === false) return;
  control.sentX = control.x;
  control.lastSent = now;
  const late = urgent || control.due == null || now - control.due >= interval;
  control.due = (late ? now : control.due) + interval;
}

export function smoothCourt(next, previous, dt, local, rogue = false) {
  if (!previous || next.t < previous.t || next.t - previous.t > .15) return;
  const fast = Math.exp(-dt / .010);
  const remote = Math.exp(-dt * (rogue ? 41 : 22));
  const follow = Math.exp(-dt * 32);
  for (const key of ['ball', 'player', 'bot', 'partner']) {
    if (!next[key] || !previous[key] || (rogue && key === 'player')) continue;
    const rest = key === 'ball' ? Math.exp(-dt * (next.predicted ? 145 : 70)) : key === 'player' ? follow : remote;
    for (const k of ['x', 'y', 'z', 'stance', 'rest', 'ready', 'turn', 'yaw', 'pitch']) {
      if (!Number.isFinite(next[key][k]) || !Number.isFinite(previous[key][k])) continue;
      const weight = local && key === 'player' && k === 'x' ? fast : rest;
      next[key][k] += (previous[key][k] - next[key][k]) * weight;
    }
  }
}

// Each player aims in screen space. Positive always means to their right.
const unit = n => Math.max(-1, Math.min(1, n));

// Keep the last 96 ms of actual pointer travel. Interpolate the oldest
// sample so a 30 Hz touch panel and a 240 Hz mouse get the same flick.
export function startStroke(e, size, anchor) {
  return { id: e.pointerId, start: e.timeStamp, size: Math.max(1, size), anchor,
    path: [[e.timeStamp, e.clientX, e.clientY]] };
}

export function trackStroke(press, e) {
  const path = press.path;
  const cut = e.timeStamp - 96;
  while (path.length > 1 && path[1][0] <= cut) path.shift();
  const last = path.at(-1);
  // A stationary pointer emits no moves. Keep its starting coordinate
  // when the first sample after a long hold is already part of the flick.
  if (last[0] < cut && (last[1] !== e.clientX || last[2] !== e.clientY))
    last[0] = e.timeStamp - 16;
  if (last[0] !== e.timeStamp || last[1] !== e.clientX || last[2] !== e.clientY)
    path.push([e.timeStamp, e.clientX, e.clientY]);
  const [t, x, y] = path[0];
  const next = path[1];
  const f = next && t < cut ? (cut - t) / (next[0] - t) : 0;
  const dx = (e.clientX - x - (f ? f * (next[1] - x) : 0)) / press.size;
  const dy = (y - e.clientY + (f ? f * (next[2] - y) : 0)) / press.size;
  const angle = unit(Math.sign(dx) * Math.max(0, Math.abs(dx) - .012) / .102);
  const kind = dy < -.045 ? 'Push' : dy > .055 && Math.abs(dx) > .03 ? 'Loop'
    : dy > .085 ? 'Smash' : 'Drive';
  return { angle, kind, tap: Math.abs(dx) < .04 && Math.abs(dy) < .04 };
}

// A deliberate, short flick can cross the ball without dragging an already
// aligned blade off it. Long drags and corrections still move at full speed.
export function strokePosition(press, target, now) {
  if (press?.anchor == null) return target;
  const d = target - press.anchor;
  const release = Math.max(0, (now - press.start - 85) / 60, (Math.abs(d) - .18) / .16);
  return press.anchor + d * Math.min(1, .23 + .77 * release);
}

// Project a contact to a lateral landing point in metres. A quiet blade
// redirects towards centre. Deliberate strokes take priority over the
// opposite offset created by sweeping the paddle across the ball.
export function placement(x, offset, sweep, angle, scale = 1, attacking = false) {
  const flick = unit(angle);
  const brush = Math.sign(sweep) * Math.max(0, Math.abs(sweep) - .32);
  const intent = flick + (1 - Math.abs(flick)) * .57 * Math.tanh(brush / 2.2);
  const bias = (offset * 2.9 + x * (attacking ? .48 : -.24)) * (1 - Math.abs(intent) * .81);
  const aim = scale * .55 * intent + bias;
  return { aim, curve: -intent * 94, intent };
}

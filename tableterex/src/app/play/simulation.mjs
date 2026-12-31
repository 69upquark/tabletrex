// Metres above table centre, +z toward the human. Generic training response.
import { placement } from './strokes.mjs';
import { classicId, classicBounce } from './classic.mjs';
import { pointReactions } from './motion.mjs';
export const dt = 1 / 240;
export const targetGoals = [80, 110, 140, 180, 220];
export const clamp = (x, a, b) => Math.max(a, Math.min(x, b));
const half = 0.7625,
  end = 1.37,
  radius = 0.02;
export function gameWon(a, b, limit) {
  return Math.max(a, b) >= limit && Math.abs(a - b) >= 2;
}
export function server(a, b, limit, first) {
  const deuce = 2 * (limit - 1);
  return (first + (a + b >= deuce ? a + b - deuce : Math.floor((a + b) / 2))) % 2;
}

export function flight(b) {
  const speed = Math.hypot(b.vx, b.vy, b.vz);
  // Generic spin vector (rad/s): X topspin, Y sidespin, Z lateral roll.
  const side = b.sideSpin || 0,
    roll = b.roll || 0;
  const drag = -0.094 * speed;
  const ay = -9.81 + drag * b.vy + 0.0028 * (roll * b.vx - b.spin * b.vz);
  const az = drag * b.vz + 0.0028 * (b.spin * b.vy - side * b.vx);
  const ax = drag * b.vx + 0.0028 * (side * b.vz - roll * b.vy);
  b.x += dt * (b.vx + (ax * dt) / 2);
  b.y += dt * (b.vy + (ay * dt) / 2);
  b.z += dt * (b.vz + (az * dt) / 2);
  b.vx += dt * ax;
  b.vy += dt * ay;
  b.vz += dt * az;
  b.spin *= 1 - 0.38 * dt;
  b.sideSpin = side * (1 - 0.38 * dt);
  b.roll = roll * (1 - 0.38 * dt);
}

// Tangential impulse for a thin shell. Limit friction by the normal impact.
export function rebound(b) {
  const slipX = b.vx + radius * (b.roll || 0),
    slipZ = b.vz - radius * b.spin;
  const normal = -1.875 * b.vy;
  const grip = Math.min(0.171, (0.109 * normal) / Math.max(0.001, Math.hypot(slipX, slipZ)));
  b.y = radius + (radius - b.y) * 0.875;
  b.vy += normal;
  b.vx -= grip * slipX;
  b.vz -= grip * slipZ;
  b.spin += (1.5 * grip * slipZ) / radius;
  b.roll = (b.roll || 0) - (1.5 * grip * slipX) / radius;
}

// Distance to the moving, tilted playing face. Positive after crossing.
function separation(b, p, dir) {
  const yaw = ((p.yaw || 0) * Math.PI) / 180,
    pitch = ((p.pitch || 0) * Math.PI) / 180;
  return (
    dir *
      ((b.z - p.z) * Math.cos(yaw) * Math.cos(pitch) -
        (b.y - p.y) * Math.sin(pitch) -
        (b.x - p.x) * Math.sin(yaw) * Math.cos(pitch)) +
    0.027
  );
}
export function strokeDepth(age) {
  if (age < 0 || age >= 0.29) return 0;
  const f = age < 0.13 ? age / 0.13 : (0.29 - age) / 0.16;
  return 0.153 * f * f * (3 - 2 * f);
}

// Sample between fixed steps for display and between recorded frames for slow motion.
export function interpolate(a, b, f) {
  if (!a || !b || f <= 0) return a || b;
  if (f >= 1) return b;
  const lerp = (x, y) => x + (y - x) * f;
  function pose(start, end, keys) {
    const out = { ...start };
    for (const k of keys)
      if (Number.isFinite(start[k]) && Number.isFinite(end[k])) out[k] = lerp(start[k], end[k]);
    return out;
  }
  return {
    t: lerp(a.t, b.t),
    impact: a.impact,
    reactions: a.reactions,
    other: b.other < a.other ? b.other : lerp(a.other, b.other),
    ball: pose(a.ball, b.ball, ['x', 'y', 'z']),
    bot: pose(a.bot, b.bot, ['x', 'y', 'z', 'stride', 'stance', 'prep']),
    player: pose(a.player, b.player, ['x', 'y', 'z', 'pitch', 'yaw', 'ready', 'lift', 'drive', 'turn', 'rest', 'aim']),
  };
}
export class Rally {
  constructor(options) {
    this.o = options;
    this.run = options.mode === 'run' ? {
      floor: 1, lives: 2, score: 0, goal: targetGoals[0], left: 3, radius: 0.17, gold: 30,
    } : null;
    this.drill = !this.run && options.mode !== 'match';
    this.serveDrill = options.mode === 'serve';
    this.score = [0, 0];
    this.games = [0, 0];
    this.stats = { returns: 0, longest: 0, landings: [], net: 0, long: 0, wide: 0, missed: 0 };
    this.player = { x: 0, y: 0.24, z: 1.4, pitch: 0, yaw: 0, face: 1, brush: 0, sweep: 0 };
    this.bot = { x: 0, y: 0.24, z: -1.42 };
    this.time = 0;
    this.misses = 0;
    this.turn = 1;
    this.seed = options.seed || 42;
    this.reset();
  }
  random() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }
  // Give players two centre-biased rallies, then widen placement through the game.
  get introduction() {
    if (this.run) return Math.max(0, 1 - (this.run.floor - 1) / 3);
    if (this.o.mode !== 'match' || this.o.level || this.games[0] || this.games[1]) return 0;
    return clamp((5 - this.score[0] - this.score[1]) / 4, 0, 1);
  }
  get serveCue() {
    if (this.phase === 'serve') return 'Toss · Space';
    if (this.ball.vy > 0) return 'Wait…';
    return this.ball.y >= .23 ? 'Strike now' : 'Too low';
  }
  reset() {
    const { mode, placement, limit, hand, style } = this.o;
    this.serving = this.run ? 0 : this.drill
      ? +!this.serveDrill
      : server(...this.score, limit, (this.games[0] + this.games[1]) % 2);
    this.resetAt = this.breakAt == null ? -1 : this.time;
    this.breakAt = null;
    this.reactions = null;
    this.notice = null;
    this.impact = null;
    this.miss = null;
    this.legalReturns = 0;
    this.goldHits = 0;
    this.attempt = 0;
    this.bonus = 0;
    this.targets = this.run
      ? [-0.31, 0.31].map(x => ({ x, z: -1.02, r: this.run.radius }))
      : ['serve', 'practice'].includes(mode)
        ? [{ x: -placement * hand * 0.4, z: -0.68, r: 0.13 }]
        : [];
    this.phase = this.serving ? 'ready' : 'serve';
    this.message = this.serving ? 'Get ready' : 'Toss with Space or tap Toss';
    this.wait = 0.82 + this.introduction * .28;
    this.hits = 0;
    this.contact = null;
    this.history = [];
    this.netTouch = false;
    this.isServe = false;
    this.assisted = false;
    this.swingTime = -1;
    this.flick = this.player.sweep = this.player.brush = 0;
    this.botTime = -1;
    this.side = 1;
    this.bounces = 0;
    this.bot.z = style === 'Noor' ? -1.62 : -1.42;
    this.bot.stance = this.serving ? 0 : 0.32;
    this.bot.x = this.bot.stance;
    this.bot.stride = 0;
    this.bot.prep = 0;
    this.bot.service = false;
    this.bot.backhand = false;
    this.botPace = 0;
    this.tossTime = -1;
    this.serveContact = null;
    this.previousBat = null;
    this.bot.y = 0.24;
    this.target = mode === 'challenge' ? (this.random() - 0.5) * 0.95 : placement * hand;
    this.tip = '';
    if (this.o.guided && mode === 'practice') {
      const n = this.score[0] + this.score[1];
      this.target = [0, 0, 0, 0.23, 0.34, -0.18, -0.32, 0.27, -0.28, 0][n] * hand;
      this.tip =
        [
          'Keep still for a block',
          'Brush up as the ball reaches you',
          'Open the face with + and brush down',
        ][n] || (this.target > 0 ? 'Move right' : this.target < 0 ? 'Move left' : 'Return to centre');
      this.message = this.tip;
    }
    this.ball = {
      x: this.serving ? 0 : -0.12 * hand,
      y: this.drill && !this.serveDrill ? 0.23 : 0.29,
      z: this.serving ? -1.43 : 1.48,
      vx: 0,
      vy: 0,
      vz: 0,
      spin: 0,
      sideSpin: 0,
      roll: 0,
    };
    if (mode === 'match' && classicId(this.o.classicBall)) this.ball.classicBall = this.o.classicBall;
  }
  nextFloor(reward) {
    const r = this.run;
    if (!r || !this.finished || !r.lives) return;
    if (r.score >= r.goal) {
      if (r.floor === 5) return;
      r.floor++;
      r.goal = targetGoals[r.floor - 1];
    }
    r.left = reward === 'serve' ? 4 : 3;
    r.gold = reward === 'gold' ? 45 : 30;
    r.radius = reward === 'wide' ? 0.235 : 0.17;
    r.score = 0;
    this.score = [0, 0];
    this.finished = false;
    this.lastReplay = null;
    this.reset();
  }
  flash(icon, title, hint, good = false, duration = 0.74) {
    this.notice = { icon, title, hint, good, t: this.time, until: this.time + duration };
  }
  mark(kind, position = this.ball) {
    this.impact = { kind, x: position.x, y: position.y, z: position.z, t: this.time };
  }
  flip() {
    this.player.face *= -1;
    this.sound?.('flip');
  }
  tilt(delta) {
    this.player.pitch = clamp(this.player.pitch + delta, -55, 55);
  }
  aim(delta) {
    this.player.yaw = clamp(this.player.yaw + delta, -28, 28);
  }
  neutral() {
    this.player.pitch = 0;
    this.player.yaw = 0;
  }
  move(x, y, depth) {
    const p = this.player;
    // Exponential tracking smooths pointer event bursts independently of render rate.
    const blend = 1 - Math.exp(-dt / 0.019);
    const vx = clamp(((clamp(x, -0.99, 0.99) - p.x) * blend) / dt, -4, 4);
    const vy = clamp(((y - p.y) * blend) / dt, -3, 3);
    p.x += vx * dt;
    p.y += vy * dt;
    p.brush += (vy - p.brush) * dt * 17;
    p.sweep += (vx - p.sweep) * dt * 17;
    p.z += (1.4 + depth - p.z) * blend;
  }
  action() {
    if (this.phase === 'align') {
      this.phase = 'live';
      this.message = '';
    } else this.swing(0.55);
  }
  toss() {
    if (this.phase !== 'serve') return;
    this.phase = 'toss';
    this.tossTime = this.time;
    this.ball.vy = 2.35;
    this.message = 'Strike on the way down';
  }
  swing(power, angle = 0, kind = null) {
    if (this.phase === 'serve') {
      this.toss();
      return;
    }
    if (this.phase === 'toss') {
      if (this.ball.vy > 0) return this.point(1, 'Early serve · let the ball start falling', 'missed');
      if (this.ball.y < 0.05) return this.point(1, 'Late serve · strike above the table', 'missed');
      this.launchServe(1);
      this.hits++;
    }
    if (this.phase !== 'live') return;
    if (this.time - this.swingTime < 0.185) return;
    this.swingTime = this.time;
    if (this.side > 0) this.attempt = this.time;
    this.power = power;
    this.flick = clamp(angle, -1, 1);
    this.strokeKind = kind || null;
  }
  serveAim() {
    return this.player.yaw * 0.009 + this.player.x * 0.6;
  }
  launchServe(dir) {
    const b = this.ball;
    this.phase = 'live';
    this.message = '';
    this.side = -dir;
    this.bot.service = dir < 0;
    this.bot.prep = 0;
    this.isServe = true;
    this.botDelay = 0.16;
    this.botAim = null;
    this.bounces = -1;
    const aim = dir === 1 ? this.serveAim() : (this.random() - .5) * (.48 - .23 * this.introduction);
    const speed = clamp(5.45 - (b.y - 0.29) * 4.1, 4.35, 6.1);
    // Aim for the first bounce roughly 0.65m before the net.
    const t = (Math.abs(b.z) - 0.65) / speed;
    b.vy = (radius - b.y) / t + 4.85 * t;
    b.vx = (aim - b.x) * 2.05;
    b.vz = -dir * speed;
    this.sound?.('hit',speed,b.x,dir<0);
    b.spin = 0;
    if (dir === 1) {
      this.serveContact = { x: b.x, y: b.y, z: b.z + 0.027, t: this.time };
      this.recordContact();
    }
  }
  feed() {
    if (!this.drill) {
      this.launchServe(-1);
      this.botTime = this.time;
      this.attempt = 0;
      return;
    }
    const spin =
      this.o.mode === 'challenge'
        ? 0
        : this.o.feed === 'Topspin'
          ? 110
          : this.o.feed === 'Backspin'
            ? -85
            : 0;
    Object.assign(this.ball, { vy: 1.98 + spin * 0.004, vz: 4.25, vx: this.target * 1.54, spin });
    this.phase = 'live';
    this.attempt = 0;
    this.message = this.tip;
  }
  pose() {
    const p = this.player;
    const smooth = (x) => {
      const u = clamp(x, 0, 1);
      return u * u * (3 - 2 * u);
    };
    const age = this.time - this.swingTime;
    const pose = {
      ...p, z: p.z - strokeDepth(age), ready: 0, lift: 0, rest: 0, turn: this.turn,
      drive: strokeDepth(age) / 0.153,
    };
    const h = this.o.hand;
    if (this.phase === 'serve' || this.phase === 'toss') {
      const elapsed = this.phase === 'serve' ? 0 : this.time - this.tossTime;
      const k = 1 - smooth(elapsed / 0.255);
      // Approximate lateral landing at a mid-height strike. Depth depends on timing.
      if (this.run) pose.aim = this.serveAim() * 1.17 + 0.02 * h;
      pose.ready = 1 - smooth(Math.max(0, elapsed - 0.045) / 0.196);
      pose.lift = Math.sin(Math.PI * clamp(elapsed / 0.21, 0, 1));
      pose.rest = k;
      pose.x = this.ball.x + h * (0.564 * k + 0.028 * (1 - k));
      pose.y = (this.ball.y - 0.01) * (1 - k) + 0.135 * k;
      pose.z = 1.508 + 0.073 * k + 0.09 * pose.lift;
    } else if (this.phase === 'ready' && this.resetAt >= 0) {
      pose.rest = 1 - smooth((this.time - this.resetAt) / 0.32);
      pose.x += (0.444 * h - pose.x) * pose.rest;
      pose.y += (0.135 - pose.y) * pose.rest;
      pose.z += (1.581 - pose.z) * pose.rest;
    } else if (this.phase === 'break' || this.phase === 'done') {
      const recovery = smooth((this.time - this.breakAt) / 0.34);
      const end = this.finishPose;
      pose.rest = end.rest + (1 - end.rest) * recovery;
      pose.ready = end.ready * (1 - recovery);
      pose.lift = end.lift * (1 - recovery);
      for (const [key, target] of [['x', 0.444 * h], ['y', 0.135], ['z', 1.581]]) {
        pose[key] = end[key] + (target - end[key]) * recovery;
      }
    } else if (this.serveContact) {
      const k = 1 - smooth((this.time - this.serveContact.t) / 0.27);
      for (const axis of ['x', 'y', 'z']) pose[axis] += (this.serveContact[axis] - pose[axis]) * k;
    }
    return pose;
  }
  snapshot() {
    return {
      t: this.time,
      impact: this.impact,
      reactions: this.reactions,
      ball: { ...this.ball },
      player: this.pose(),
      bot: { ...this.bot },
      other: this.time - this.botTime,
    };
  }
  recordContact() {
    const frame = this.snapshot();
    this.history.push(frame);
    this.contact = {
      ...frame.player,
      service: this.isServe,
      height: this.ball.y,
      spin: this.ball.spin,
      sideSpin: this.ball.sideSpin,
      time: this.history.length - 1,
      speed: Math.hypot(this.ball.vx, this.ball.vy, this.ball.vz),
    };
  }
  strike(dir) {
    this.sound?.('hit',Math.abs(this.ball.vz),this.ball.x,dir<0);
    const b = this.ball,
      p = this.player;
    if (b.classicBall) delete b.classicBall;
    this.side = -dir;
    this.attempt = 0;
    this.miss = null;
    this.bounces = 0;
    this.netTouch = false;
    this.hits++;
    if (dir === 1) {
      const touch = clamp(1 - Math.abs(this.time - this.swingTime - .065) / .18, 0, 1);
      const clicked = touch > 0;
      const swing =
        clamp(1 - Math.abs(this.time - this.swingTime - 0.065) / 0.17, 0, 1) * (this.power || 0);
      this.message = '';
      const distance = Math.hypot(b.x - p.x, b.y - p.y);
      const offset = b.x - p.x;
      if (!clicked) {
        // No click = safe defensive block (absorbs smashes, no wild sweep/power)
        const blockSpeed = clamp(3.85 + Math.abs(b.vz) * 0.12 - Math.max(0, distance - 0.06) * 2.5, 3.8, 4.75);
        const safeAim = clamp(-b.x * 0.25 + offset * 0.9, -0.36, 0.36);
        b.vx = (safeAim - b.x) / 2.45 * blockSpeed + blockSpeed * Math.sin((p.yaw * Math.PI) / 180) * 0.4;
        b.vy = 1.98 + (0.24 - b.y) * 2.1 + p.pitch * 0.025;
        b.vz = -blockSpeed;
        b.spin = clamp(0.12 * b.spin + 14, -45, 45);
        b.sideSpin = clamp((b.sideSpin || 0) * 0.2, -35, 35);
      } else {
        // Left click = attacking hit steered by mouse direction (left/right & up/down)
        const speed = clamp(
          3.45 + Math.abs(b.vz) * 0.33 + swing * 2.6 - Math.max(0, distance - 0.05) * 4,
          3.85,
          8,
        );
        const tangent = p.sweep - b.vx - (b.sideSpin || 0) * radius;
        const swipe = clamp(tangent, -2.8, 2.8);
        b.sideSpin = clamp((b.sideSpin || 0) * 0.42 + swipe * 52, -250, 250);
        b.vx =
          -b.x * 0.54 +
          offset * 5 +
          swipe * 0.32 +
          b.vx * 0.13 +
          speed * Math.sin((p.yaw * Math.PI) / 180);
        const activeSweep = Math.abs(p.sweep) > 0.35;
        if (this.flick || activeSweep) {
          const sweepAngle = clamp(Math.sign(p.sweep) * Math.max(0, Math.abs(p.sweep) - 0.28) / 1.45, -1, 1);
          const flickAngle = this.flick ? this.flick : sweepAngle;
          const shot = placement(b.x, offset, p.sweep, flickAngle, 1, true);
          const sweepWeight = activeSweep ? clamp((Math.abs(p.sweep) - 0.35) / 1.15, 0, 0.95) : 0;
          const flickWeight = this.flick ? Math.min(1, touch * 1.75) * Math.min(1, Math.abs(this.flick) * 2) : 0;
          const weight = Math.max(flickWeight, sweepWeight);
          const vx = speed * ((shot.aim - b.x) / 2.32 + Math.sin(p.yaw * Math.PI / 180));
          b.vx += (vx - b.vx) * weight;
          b.sideSpin += (shot.curve - b.sideSpin) * weight;
        }
        const kind = this.strokeKind;
        const isPush = kind === 'Push';
        const isLoop = kind === 'Loop';
        const isSmash = kind === 'Smash';
        const kindVy = isPush ? 0.34 : isLoop ? 0.28 : isSmash ? -0.35 : 0;
        const kindSpin = isPush ? 115 : isLoop ? -110 : isSmash ? -75 : 0;
        const kindVz = isPush ? Math.max(3.6, speed * 0.72) : isSmash ? Math.min(8.2, speed * 1.14) : speed;
        b.vy =
          1.94 + (0.24 - b.y) * 2.4 + p.pitch * 0.052 + p.brush * 0.48 + kindVy + b.spin * 0.002 - swing * 0.46;
        b.vz = -kindVz;
        b.spin = clamp(-p.brush * 95 + p.pitch * 1.4 - swing * 42 + kindSpin + 0.17 * b.spin, -280, 280);
      }
      this.recordContact();
      this.bot.service = false;
      this.bot.prep = 0;
      this.botDelay = [0.26, 0.185, 0.125][this.o.level];
      this.botAim = null;
    } else {
      const { style, level } = this.o;
      const intro = this.introduction;
      const spread = [.34, .56, .86][level] - intro * .13;
      const aim = (this.random() * 2 - 1) * spread;
      const fast = style === 'Dev' || (style === 'Kai' && b.y > 0.24 && Math.abs(b.x) < 0.45),
        chop = style === 'Noor';
      const ease = intro * (fast ? .82 : .24) + (level === 1 && fast ? .24 : 0);
      b.vz = (fast ? 5.8 : chop ? 4.35 : 4.65) + level * 0.25 - ease;
      b.vx = ((aim - b.x) * b.vz) / 2.8;
      b.vy = (chop ? 2.05 : fast ? 1.65 : 1.83) - level * 0.105 + (0.23 - b.y) * 2 + .26 * ease;
      b.spin = chop ? -90 : fast ? 100 : 10;
      b.sideSpin = aim * 38;
      this.bot.prep = 0;
      this.botTime = this.time;
    }
  }
  point(winner, message, error) {
    const won = winner === 0;
    const letServe = winner === null;
    const finish = this.pose();
    const [reason, tip] = message.split(' · ');
    if (letServe) {
      this.flash('let', 'Let', 'Replay serve · no serve used', true);
    } else if (won) {
      const title = this.drill ? reason : 'Winner';
      this.flash(this.drill ? 'target' : 'win', title,
        this.run ? '+20 points' : this.drill ? 'Good placement' : 'Point won', true);
    } else if (error === 'net') {
      this.flash('net', reason, reason === 'Net' ? 'Lift your return' : 'Check the first bounce');
      this.sound?.('net',4,this.ball.x);
      this.mark('net');
    } else if (error === 'wide' || error === 'long') {
      this.flash('out', 'Out', error === 'wide' ? 'Aim closer to centre' : 'Use less power');
      this.mark('out');
    } else if (reason === 'Missed' && this.miss) {
      const { dx, dy, time } = this.miss;
      const delay = this.attempt ? time - this.attempt : 0;
      const direction = Math.abs(dx) > Math.abs(dy)
        ? dx > 0 ? 'Move right' : 'Move left'
        : dy > 0 ? 'Raise your bat' : 'Lower your bat';
      if (delay > 0.19) this.flash('early', 'Too early', 'Wait for the bounce');
      else if (this.attempt && delay < 0.018) this.flash('late', 'Too late', 'Swing sooner');
      else this.flash('out', 'Missed', direction + ' · ' + Math.round(100 * Math.hypot(dx, dy)) + ' cm');
      this.mark('miss', this.miss);
    } else {
      const early = reason === 'Early serve';
      this.flash(early ? 'early' : 'late', early ? 'Too early' : reason === 'Second bounce' ? 'Missed' : 'Too late',
        tip ? tip[0].toUpperCase() + tip.slice(1) : 'Reach the first bounce');
    }
    if (this.run && !letServe) {
      this.run.left--;
      if (won) {
        this.run.score += 20;
        this.bonus += 20;
      }
      this.run.card = { won, bonus: this.bonus };
      if (this.run.score >= this.run.goal || !this.run.left) {
        this.finished = true;
        if (this.run.score < this.run.goal) this.run.lives--;
      }
    }
    if (error === 'missed' && !won && this.miss) message = this.notice.title + ' · ' + this.notice.hint;
    this.history.push(this.snapshot());
    this.finishPose = finish;
    this.pointWinner = winner;
    this.reactions = pointReactions(winner, this.time);
    this.breakAt = this.time;
    this.phase = 'break';
    if (error === 'net') {
      this.ball.vz *= -0.12;
      this.ball.vy = Math.min(0, this.ball.vy);
    }
    this.wait = this.run ? 2.2 : this.o.interval;
    this.notice.until = this.time + this.wait;
    this.message = message;
    if (error && winner === 1) this.stats[error]++;
    this.lastReplay = { frames: this.history, contact: this.contact, reason: message };
    if (winner === null) return;
    this.misses = winner === 1 && !this.contact ? this.misses + 1 : 0;
    this.score[winner]++;
    this.stats.longest = Math.max(this.stats.longest, this.hits);
    if (this.run) return;
    if (this.drill) {
      if (this.score[0] + this.score[1] >= 10) this.finished = true;
    } else if (gameWon(...this.score, this.o.limit)) {
      this.games[winner]++;
      if (this.games[winner] >= this.o.best / 2) this.finished = true;
      else {
        this.message = 'Game ' + this.score.join(' – ');
        this.score = [0, 0];
        this.wait = 2;
      }
    }
  }
  bounce(x = this.ball.x, z = this.ball.z) {
    const b = this.ball;
    const landing = { x, y: radius, z };
    this.sound?.('bounce',Math.abs(b.vy),x,z<0);
    this.mark('bounce', landing);
    const correctSide = this.bounces < 0 ? -this.side : this.side;
    if (this.bounces > 0) return this.point(this.side === 1 ? 1 : 0, 'Second bounce', 'missed');
    if (z * correctSide <= 0)
      return this.point(this.side === 1 ? 0 : 1, 'Wrong half · check the first bounce', 'net');
    rebound(b);
    this.bounces++;
    if (this.bounces === 1) {
      if (this.netTouch && this.isServe) return this.point(null, 'Let · serve again');
      if (this.isServe && b.classicBall) classicBounce(b, b.classicBall);
      this.isServe = false;
      if (this.side < 0) {
        this.stats.landings.push([x, z]);
        this.stats.returns++;
        const onTarget = this.targets.some(p => Math.hypot(x - p.x, z - p.z) <= p.r);
        this.legalReturns++;
        if (onTarget) this.goldHits++;
        const streak = this.legalReturns % 3 === 0;
        this.mark(onTarget ? 'gold' : 'bounce', landing);
        if (this.run) {
          const earned = 10 + (onTarget ? this.run.gold : 0) + (streak ? 10 : 0);
          this.run.score += earned;
          this.bonus += earned;
          this.flash(onTarget ? 'target' : 'streak',
            onTarget ? 'Gold target' : streak ? this.legalReturns + ' returns' : 'On table',
            '+' + earned + ' points', true);
        } else if (streak) this.flash('streak', this.legalReturns + ' returns', 'Keep it going', true);
        if (this.drill)
          return this.point(
            0,
            this.serveDrill
              ? 'Legal serve'
              : onTarget && this.o.mode === 'practice'
                ? 'Target hit'
                : 'On the table',
          );
      }
    }
  }
  planBot() {
    if (this.drill) return;
    const bot = this.bot;
    const recovering = this.side === 1 && this.time - this.botTime > 0.22;
    const goal = recovering ? 0 : bot.x;
    const pace = [1.3, 1.72, 2.2][this.o.level];
    const speed = clamp((goal - bot.stance) * 13, -pace, pace);
    this.botPace += clamp(speed - this.botPace, -dt * 19, dt * 19);
    bot.stance += this.botPace * dt;
    bot.stride = Math.sin(this.time * 20) * Math.min(1, Math.abs(this.botPace) * 0.68);
    if (this.side !== -1) {
      if (recovering) {
        bot.x += (0 - bot.x) * dt * 6;
        bot.y += (0.24 - bot.y) * dt * 6;
      }
      return;
    }
    this.botDelay -= dt;
    if (this.botDelay > 0) return;
    if (this.botAim === null) {
      const forecast = { ...this.ball };
      for (let i = 0; i < 250 && forecast.z > this.bot.z; i++) {
        flight(forecast);
        if (forecast.y < radius && forecast.vy < 0 && Math.abs(forecast.z) <= end) {
          rebound(forecast);
          if (this.isServe && forecast.classicBall && forecast.z < 0) {
            classicBounce(forecast, forecast.classicBall);
            delete forecast.classicBall;
          }
        }
      }
      bot.backhand = forecast.x > bot.stance + 0.08;
      // Even a centred club bot should have a finite chance of missing a long rally.
      const pressure = Math.min(1, Math.max(0, this.hits - 2) / 12);
      const noise = [.28, .19, .092][this.o.level] + pressure * [.02, .062, .135][this.o.level];
      this.botAim = {
        x: forecast.x + (this.random() - 0.5) * noise,
        y: forecast.y + (this.random() - 0.5) * noise * 0.6,
      };
    }
    bot.prep = clamp(1 - (this.ball.z - bot.z) / Math.max(0.01, -this.ball.vz * 0.31), 0, 1);
    const reach = [1.28, 1.95, 2.55][this.o.level] * dt;
    this.bot.x = clamp(this.bot.x + clamp(this.botAim.x - this.bot.x, -reach, reach), -0.96, 0.96);
    this.bot.y = clamp(this.bot.y + clamp(this.botAim.y - this.bot.y, -reach, reach), 0.06, 0.62);
  }
  step() {
    this.time += dt;
    this.turn += clamp(this.player.face - this.turn, -dt * 10, dt * 10);
    if (this.phase === 'break') {
      // Continue the loose ball after adjudication without emitting another point.
      const b = this.ball;
      if (b.y > -0.74) {
        flight(b);
        const plane = Math.abs(b.x) <= half && Math.abs(b.z) <= end ? radius : -0.74;
        if (b.y < plane && b.vy < 0) {
          b.y = plane;
          b.vy *= -0.58;
          b.vz *= 0.8;
        }
      }
      this.bot.prep = Math.max(0, this.bot.prep - dt * 4);
      this.bot.stride *= 0.96;
      const nextServer = this.run ? 0 : server(...this.score, this.o.limit, (this.games[0] + this.games[1]) % 2);
      const home = nextServer ? 0 : 0.32;
      this.bot.stance += (home - this.bot.stance) * 0.021;
      this.bot.x += (home - this.bot.x) * 0.021;
      this.bot.y += (0.24 - this.bot.y) * 0.025;
      if ((this.wait -= dt) <= 0) {
        if (this.finished) this.phase = 'done';
        else this.reset();
      }
      return;
    }
    if (this.phase === 'ready') {
      if (!this.drill) {
        this.bot.service = true;
        this.bot.prep = clamp(1 - this.wait / 0.38, 0, 1);
        const u = clamp(this.wait / 0.46, 0, 1);
        this.ball.y = 0.29 + 0.96 * u * (1 - u);
      }
      if ((this.wait -= dt) <= 0) this.feed();
      return;
    }
    if (this.phase === 'toss') {
      this.bot.stance *= 1 - 5 * dt;
      this.bot.x = this.bot.stance;
    }
    if (this.phase === 'serve' || this.phase === 'align' || this.phase === 'done') return;
    const b = this.ball;
    const other = this.time - this.botTime;
    const bat = this.pose();
    if (this.history.length === 0 || this.time - this.history.at(-1).t >= 0.016) {
      this.history.push({ t: this.time, impact: this.impact, ball: { ...b }, player: bat, bot: { ...this.bot }, other });
      if (this.history.length > 1800) {
        this.history.shift();
        if (this.contact) this.contact.time--;
      }
    }
    if (this.phase === 'toss') {
      flight(b);
      if (b.y < 0.03) this.point(1, 'Missed toss · strike as it falls', 'missed');
      return;
    }
    if (
      this.side === 1 &&
      this.misses >= 2 &&
      this.o.mode === 'practice' &&
      !this.assisted &&
      b.z > bat.z - 0.18
    ) {
      this.phase = 'align';
      this.message = 'Line up with the ball, then resume';
      this.assisted = true;
      return;
    }
    const oldBall = { x: b.x, y: b.y, z: b.z };
    const prev = this.side > 0 ? this.previousBat || bat : { ...this.bot };
    this.previousBat = bat;
    const before = separation(oldBall, prev, this.side);
    this.planBot();
    flight(b);
    // A drive can cover several centimetres per tick. Judge tape and edges
    // at the plane crossing, not where the ball ends up after the tick.
    if (oldBall.z * this.side < 0 && b.z * this.side >= 0) {
      const u = oldBall.z / (oldBall.z - b.z);
      const x = oldBall.x + (b.x - oldBall.x) * u;
      const height = oldBall.y + (b.y - oldBall.y) * u;
      if (Math.abs(x) < .915 && height <= .1525 + radius) {
        this.sound?.('net', Math.abs(b.vz), x);
        if (height <= .158) return this.point(this.side > 0 ? 0 : 1, 'Net · open the face slightly', 'net');
        b.y = .174;
        b.vy = Math.abs(b.vy) * .44;
        b.vz *= .65;
        this.netTouch = true;
      }
    }
    if (b.y <= radius && b.vy < 0) {
      const u = clamp((oldBall.y - radius) / (oldBall.y - b.y), 0, 1);
      const x = oldBall.x + (b.x - oldBall.x) * u;
      const z = oldBall.z + (b.z - oldBall.z) * u;
      if (Math.abs(x) <= half && Math.abs(z) <= end) {
        this.bounce(x, z);
        if (this.phase !== 'live') return;
      }
    }
    const racket = this.side > 0 ? bat : this.bot;
    const gap = (b.z - racket.z) * this.side;
    const after = separation(b, racket, this.side);
    const reachable = this.side > 0 || Math.abs(this.bot.x - this.bot.stance) < 0.335;
    if (reachable && this.bounces === 1 && before <= 0 && after >= 0) {
      const u = -before / Math.max(1e-8, after - before);
      const dx = (oldBall.x - prev.x) * (1 - u) + (b.x - racket.x) * u;
      const dy = (oldBall.y - prev.y) * (1 - u) + (b.y - racket.y) * u;
      const assist = this.side === 1 && !this.drill
        ? ([.011, .005, 0][this.o.level] + this.introduction * .01) : 0;
      const reach = this.o.mode === 'practice' ? .145 : .103 + assist;
      if (Math.hypot(dx, dy * (.92 - assist * 7)) <= reach) {
        this.strike(this.side);
        return;
      }
      if (this.side === 1) this.miss = { dx, dy, x: b.x, y: b.y, z: b.z, time: this.time };
    }
    if ((b.y < radius && b.vy < 0) || gap > 0.23 || Math.abs(b.x) > 1.45) {
      const miss = this.bounces === 1;
      const userFault = this.side > 0 === miss;
      const wide = Math.abs(b.x) > half;
      this.point(
        userFault ? 1 : 0,
        miss
          ? userFault
            ? 'Missed · move the bat into line'
            : 'Opponent missed'
          : wide
            ? 'Wide · aim closer to centre'
            : 'Long · close the face slightly',
        miss ? 'missed' : wide ? 'wide' : 'long',
      );
    }
  }
}

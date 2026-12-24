// Metres above table centre, +z toward the human. Generic training response.
export const dt = 1 / 240;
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
    other: b.other < a.other ? b.other : lerp(a.other, b.other),
    ball: pose(a.ball, b.ball, ['x', 'y', 'z']),
    bot: pose(a.bot, b.bot, ['x', 'y', 'z', 'stride', 'stance', 'prep']),
    player: pose(a.player, b.player, ['x', 'y', 'z', 'pitch', 'yaw', 'ready']),
  };
}
export class Rally {
  constructor(options) {
    this.o = options;
    this.drill = options.mode !== 'match';
    this.serveDrill = options.mode === 'serve';
    this.score = [0, 0];
    this.games = [0, 0];
    this.stats = { returns: 0, longest: 0, landings: [], net: 0, long: 0, wide: 0, missed: 0 };
    this.player = { x: 0, y: 0.24, z: 1.4, pitch: 0, yaw: 0, face: 1, brush: 0, sweep: 0 };
    this.bot = { x: 0, y: 0.24, z: -1.42 };
    this.time = 0;
    this.misses = 0;
    this.seed = options.seed || 42;
    this.reset();
  }
  random() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }
  reset() {
    const { mode, placement, limit, hand, style } = this.o;
    this.serving = this.drill
      ? +!this.serveDrill
      : server(...this.score, limit, (this.games[0] + this.games[1]) % 2);
    this.phase = this.serving ? 'ready' : 'serve';
    this.message = this.serving ? 'Get ready' : 'Toss with Space or tap Toss';
    this.wait = 0.82;
    this.hits = 0;
    this.contact = null;
    this.history = [];
    this.netTouch = false;
    this.isServe = false;
    this.assisted = false;
    this.swingTime = -1;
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
  }
  flip() {
    this.player.face *= -1;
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
  swing(power) {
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
    this.power = power;
  }
  launchServe(dir) {
    const b = this.ball;
    this.phase = 'live';
    this.message = '';
    this.side = -dir;
    this.bot.service = dir < 0;
    this.isServe = true;
    this.botDelay = 0.16;
    this.botAim = null;
    this.bounces = -1;
    const aim = dir === 1 ? this.player.yaw * 0.009 + this.player.x * 0.6 : this.random() * 0.48 - 0.24;
    const speed = clamp(5.45 - (b.y - 0.29) * 4.1, 4.35, 6.1);
    // Aim for the first bounce roughly 0.65m before the net.
    const t = (Math.abs(b.z) - 0.65) / speed;
    b.vy = (radius - b.y) / t + 4.85 * t;
    b.vx = (aim - b.x) * 2.05;
    b.vz = -dir * speed;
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
    this.message = this.tip;
  }
  pose() {
    const p = this.player;
    const pose = { ...p, z: p.z - strokeDepth(this.time - this.swingTime), ready: 0 };
    if (this.phase === 'serve' || this.phase === 'toss') {
      const amount = this.phase === 'serve' ? 1 : clamp(1 - (this.time - this.tossTime) / 0.24, 0, 1);
      const k = amount * amount * (3 - 2 * amount);
      pose.ready = k;
      pose.x = this.ball.x + this.o.hand * (0.555 * k + 0.055 * (1 - k));
      pose.y = (this.ball.y - 0.025) * (1 - k) + 0.135 * k;
      pose.z = 1.527 + 0.067 * k;
    } else if (this.serveContact) {
      const k = clamp(1 - (this.time - this.serveContact.t) / 0.19, 0, 1);
      for (const axis of ['x', 'y', 'z']) pose[axis] += (this.serveContact[axis] - pose[axis]) * k * k;
    }
    return pose;
  }
  snapshot() {
    return {
      t: this.time,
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
    const b = this.ball,
      p = this.player;
    this.side = -dir;
    this.bounces = 0;
    this.netTouch = false;
    this.hits++;
    if (dir === 1) {
      const swing =
        clamp(1 - Math.abs(this.time - this.swingTime - 0.065) / 0.17, 0, 1) * (this.power || 0);
      this.message = '';
      const distance = Math.hypot(b.x - p.x, b.y - p.y);
      const speed = clamp(
        3.45 + Math.abs(b.vz) * 0.33 + swing * 2.6 - Math.max(0, distance - 0.05) * 4,
        3.85,
        8,
      );
      const tangent = p.sweep - b.vx - (b.sideSpin || 0) * radius;
      const swipe = clamp(tangent, -2.8, 2.8);
      b.sideSpin = clamp((b.sideSpin || 0) * 0.42 + swipe * 52, -250, 250);
      const offset = b.x - p.x;
      b.vx =
        -b.x * 0.54 +
        offset * 5 +
        swipe * 0.32 +
        b.vx * 0.13 +
        speed * Math.sin((p.yaw * Math.PI) / 180);
      b.vy =
        1.94 + (0.24 - b.y) * 2.4 + p.pitch * 0.052 + p.brush * 0.42 + b.spin * 0.002 - swing * 0.52;
      b.vz = -speed;
      b.spin = clamp(-p.brush * 72 + p.pitch * 1.4 - swing * 42 + 0.17 * b.spin, -280, 280);
      this.recordContact();
      this.bot.service = false;
      this.bot.prep = 0;
      this.botDelay = [0.26, 0.185, 0.125][this.o.level];
      this.botAim = null;
    } else {
      const { style, level } = this.o;
      const spread = [0.34, 0.65, 0.86][level];
      const aim = (this.random() * 2 - 1) * spread;
      const fast = style === 'Dev' || (style === 'Kai' && b.y > 0.24 && Math.abs(b.x) < 0.45),
        chop = style === 'Noor';
      b.vz = (fast ? 5.8 : chop ? 4.35 : 4.65) + level * 0.25;
      b.vx = ((aim - b.x) * b.vz) / 2.8;
      b.vy = (chop ? 2.05 : fast ? 1.65 : 1.83) - level * 0.105 + (0.23 - b.y) * 2;
      b.spin = chop ? -90 : fast ? 100 : 10;
      b.sideSpin = aim * 38;
      this.bot.prep = 0;
      this.botTime = this.time;
    }
  }
  point(winner, message, error) {
    this.phase = 'break';
    if (error === 'net') {
      this.ball.vz *= -0.12;
      this.ball.vy = Math.min(0, this.ball.vy);
    }
    this.wait = this.o.interval;
    this.message = message;
    if (error && winner === 1) this.stats[error]++;
    this.lastReplay = { frames: this.history, contact: this.contact, reason: message };
    if (winner === null) return;
    this.misses = winner === 1 && !this.contact ? this.misses + 1 : 0;
    this.score[winner]++;
    this.stats.longest = Math.max(this.stats.longest, this.hits);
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
  bounce() {
    const b = this.ball;
    const correctSide = this.bounces < 0 ? -this.side : this.side;
    if (this.bounces > 0) return this.point(this.side === 1 ? 1 : 0, 'Second bounce', 'missed');
    if (b.z * correctSide <= 0)
      return this.point(this.side === 1 ? 0 : 1, 'Wrong half · check the first bounce', 'net');
    rebound(b);
    this.bounces++;
    if (this.bounces === 1) {
      if (this.netTouch && this.isServe) return this.point(null, 'Let · serve again');
      this.isServe = false;
      if (this.side < 0) {
        this.stats.landings.push([b.x, b.z]);
        this.stats.returns++;
        const onTarget = Math.hypot(b.x + this.o.placement * this.o.hand * 0.4, b.z + 0.68) < 0.13;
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
        if (forecast.y < radius && forecast.vy < 0 && Math.abs(forecast.z) <= end) rebound(forecast);
      }
      bot.backhand = forecast.x > bot.stance + 0.08;
      const noise = [0.28, 0.155, 0.067][this.o.level];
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
      this.bot.stance *= 0.987;
      this.bot.x *= 0.987;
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
      this.history.push({ t: this.time, ball: { ...b }, player: bat, bot: { ...this.bot }, other });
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
    const z = b.z;
    flight(b);
    if (b.z * z <= 0 && Math.abs(b.x) < 0.915 && b.y < 0.1525 + radius) {
      if (b.y > 0.158) {
        b.y = 0.174;
        b.vy = Math.abs(b.vy) * 0.44;
        b.vz *= 0.65;
        this.netTouch = true;
      } else return this.point(this.side > 0 ? 0 : 1, 'Net · open the face slightly', 'net');
    }
    if (b.y <= radius && b.vy < 0 && Math.abs(b.x) <= half && Math.abs(b.z) <= end) {
      this.bounce();
      if (this.phase !== 'live') return;
    }
    const racket = this.side > 0 ? bat : this.bot;
    const gap = (b.z - racket.z) * this.side;
    const after = separation(b, racket, this.side);
    const reachable = this.side > 0 || Math.abs(this.bot.x - this.bot.stance) < 0.335;
    if (reachable && this.bounces === 1 && before <= 0 && after >= 0) {
      const u = -before / Math.max(1e-8, after - before);
      const dx = (oldBall.x - prev.x) * (1 - u) + (b.x - racket.x) * u;
      const dy = (oldBall.y - prev.y) * (1 - u) + (b.y - racket.y) * u;
      const reach = this.o.mode === 'practice' ? 0.145 : 0.103;
      if (Math.hypot(dx, dy * 0.92) <= reach) {
        this.strike(this.side);
        return;
      }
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

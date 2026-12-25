import { clamp, dt, flight, rebound } from './simulation.mjs';
import { courtSize } from './courtSize.mjs';
import {
  heroes,
  balls,
  startRun,
  attempt,
  climb,
  card,
  draw,
  settle,
  landing,
  random,
  rings,
  floors,
} from './rogue.mjs';

const dir = (i) => (i % 2 ? -1 : 1);
const active = ['serve', 'toss', 'live'];
const pad = () => ({
  x: 0,
  target: 0,
  hit: -5,
  swing: -5,
  dx: 0,
  dy: 0,
  boost: 0,
});
const cleanBall = () => ({
  x: 0,
  y: 0.29,
  z: 1.48,
  vx: 0,
  vy: 0,
  vz: 0,
  spin: 0,
  sideSpin: 0,
  roll: 0,
});
const round = (x) => Math.round(1000 * x) / 1000;

export function poweredBounce(b, id, sign) {
  const fx = balls[id];
  if (!fx) return;
  b.vz *= 1 + (fx.speed || 0);
  b.vx += (fx.kick || 0) * sign;
  const ratio = Math.min(1, 11 / Math.hypot(b.vx, b.vy, b.vz));
  b.vx *= ratio;
  b.vy *= ratio;
  b.vz *= ratio;
}

// One court, one physical ball. Live rooms use this same engine on the Worker.
// A side banks only on its attack. Cleared sides defend until the other side finishes.
export class Rogue {
  constructor(players, seed, online = false, checkpoint = null) {
    this.players = players;
    this.online = online;
    this.size = online ? players.length : 2;
    this.table = courtSize(this.size === 4);
    this.runs = checkpoint
      ? [checkpoint.run]
      : players.slice(0, online ? 2 : 1).map((h) => startRun(h, seed));
    if (!online && !checkpoint) this.runs[0].solo = true;
    this.team = 0;
    this.clock = 0;
    this.acc = 0;
    this.rev = 0;
    this.turn = this.server = 0;
    this.ball = cleanBall();
    this.pads = Array.from({ length: this.size }, pad);
    this.enter(checkpoint?.phase || 'preview');
  }
  get run() {
    return this.runs[this.team];
  }
  get rival() {
    return this.online
      ? this.players[(this.server + 1) % this.size]
      : this.run.route[this.run.floor];
  }
  get choice() {
    return card(this.run, this.run.slot);
  }
  get score() {
    return this.runs.map((r) => r.stats.points);
  }
  checkpoint() {
    if (['live', 'toss'].includes(this.phase)) return this.snapshot;
    return { version: 1, run: this.run, phase: this.phase };
  }
  enter(phase) {
    const r = this.run;
    this.server = this.team + (this.size === 4 && r.stats.serves % 2 ? 2 : 0);
    if (phase === 'draw' && r.queue.length === 1) {
      draw(r, r.queue[0]);
      phase = 'serve';
    }
    this.phase = phase;
    this.rev++;
    this.acc = 0;
    this.timeout = this.online
      ? { receipt: 7, preview: 18, draw: 24, reward: 55, serve: 15, clear: 12 }[phase]
      : null;
    if (phase === 'serve') {
      this.aim = 1;
      this.turn = this.server;
      this.hits = 0;
      this.pads = Array.from({ length: this.size }, pad);
      this.ball = cleanBall();
      this.ball.z *= dir(this.server);
      if (this.size === 4) this.ball.x = dir(this.server) * 0.2;
      this.point = { returns: 0, effects: [] };
      this.burst = null;
      this.netTime = this.bounceTime = null;
      this.fx = null;
      this.warning = null;
      this.armed = false;
      this.net = false;
      this.impact = null;
      this.late = null;
      this.toCopy = null;
      this.notice = null;
      this.rand = random(r.seed + Math.imul(31337, r.floor + 1) + r.used * 1777);
      this.snapshot = structuredClone(this.checkpoint());
    }
  }
  continue() {
    const r = this.run;
    if (!this.online) {
      if (r.result === 'retry') {
        this.runs[0] = attempt(r);
        this.enter('preview');
      } else this.enter(r.result || 'draw');
      return;
    }
    const other = this.runs[1 - this.team];
    const resolved = (x) => ['won', 'over', 'clear'].includes(x.result);
    if (resolved(r) && resolved(other)) {
      const [a, b] = this.runs;
      if (this.runs.some((x) => x.result !== 'clear')) {
        const value = (x) => (x.result === 'over' ? 0 : 100000) + x.stats.points;
        this.winner = value(a) === value(b) ? null : value(a) > value(b) ? 0 : 1;
        return this.enter('done');
      }
      this.team = 0;
      return this.enter('clear');
    }
    if (!resolved(other)) this.team = 1 - this.team;
    if (this.run.result === 'retry') {
      this.runs[this.team] = attempt(this.run);
      return this.enter('preview');
    }
    this.enter(this.run.used ? 'draw' : 'preview');
  }
  dispatch(seat, m) {
    const r = this.run,
      p = this.pads[seat];
    if (!p || this.phase === 'done') return;
    if (m.type === 'input' && active.includes(this.phase)) {
      const reach = this.size === 4 ? this.table.reach : .95;
      if (Number.isFinite(m.x)) p.target = clamp(m.x, -reach, reach);
      if (m.swing && this.phase === 'live' && this.turn === seat && this.clock - p.swing > 0.085) {
        p.swing = this.clock;
        p.dx = Number.isFinite(m.dx) ? clamp(m.dx, -4, 4) : 0;
        p.dy = Number.isFinite(m.dy) ? clamp(m.dy, -4, 4) : 1;
      }
      return;
    }
    if (
      m.type === 'arm' &&
      seat % 2 === this.team &&
      this.phase === 'live' &&
      !this.point.spent &&
      this.choice !== 'P'
    ) {
      this.armed = !this.armed;
      this.rev++;
      return;
    }
    if (seat !== this.server || m.rev !== this.rev) return;
    if (m.type === 'next') {
      if (this.phase === 'preview') this.enter('draw');
      else if (this.phase === 'receipt') this.continue();
      else if (this.phase === 'clear') this.enter('reward');
    } else if (m.type === 'commit' && this.phase === 'reward') {
      const next = climb(r, m.claims, m.stop, m.pair);
      if (!next) return;
      this.runs[this.team] = next;
      if (this.online && this.team === 0) {
        this.team = 1;
        this.enter('clear');
      } else {
        this.team = 0;
        this.enter('preview');
      }
    } else if (this.phase === 'draw' && ['pick', 'redraw'].includes(m.type)) {
      if (draw(r, m.slot, m.type === 'redraw')) this.enter(m.type === 'pick' ? 'serve' : 'draw');
    } else if (this.phase === 'serve' && m.type === 'serve') {
      this.aim = this.size === 4 ? -1 : m.side < 0 ? -1 : 1;
      this.timeout = 0;
      this.phase = 'toss';
      this.until = this.clock + 0.83;
      this.rev++;
    }
  }
  end(win, reason) {
    const r = this.run;
    settle(r, this.point, win, reason);
    this.phase = 'receipt';
    this.timeout = this.online ? 7 : 0;
    this.rev++;
    this.fx = null;
    this.warning = null;
    this.armed = false;
    this.notice = null;
    this.impact = {
      ...this.ball,
      t: this.clock,
      kind: reason === 'Net' ? 'net' : reason === 'Out' ? 'out' : 'miss',
    };
  }
  cpuStroke(incoming) {
    const r = this.run,
      hero = this.rival;
    const gaussian = () =>
      Math.sqrt(-2 * Math.log(Math.max(this.rand(), 1e-6))) * Math.cos(2 * Math.PI * this.rand());
    const error = floors[r.floor][4];
    const turn = this.point.returns + r.used;
    const open = this.pads[0].x > 0 ? -1 : 1;
    const opening = r.floor === 0 && r.used < 2;
    const gentle = opening && this.hits === 1;
    let x =
      (hero === 'Mira' && this.repeats < 2 ? (turn % 2 ? 1 : -1) : open) * (0.25 + 0.048 * r.floor);
    const short = r.floor > 0 && (hero === 'Yuna' ? turn % 2 === 0 : turn % 4 === 1);
    // Teach the block first, then require a small read to either side.
    if (gentle) x = r.used ? Math.sign(x) * .16 : 0;
    const scatter = gaussian() * error * (gentle ? .25 : opening ? .55 : 1);
    const place = r.floor === 0 && !gentle
      ? Math.sign(x) * clamp(Math.abs(x) + scatter, .19, .43)
      : clamp(x + scatter, -.84, .84);
    const depth = (short ? 0.55 : 0.91) + error * gaussian() * 0.62;
    // A receiver rushed by pace punches back. Lost sight prompts a softer
    // lift, and a sideways kick pulls the receiver wide for a crosscourt reply.
    const power = balls[incoming];
    const pace = power?.speed || 0;
    const lift = power?.fade ? 1 : 0;
    const drag = power?.kick ? Math.sign(this.ball.x) * 0.22 : 0;
    const reach = power?.split ? 0.11 : 0;
    const counter = hero === 'Ezra' ? 0.45 : 0;
    const velocity = clamp(
      (short ? 4 : 4.25 + r.floor * 0.29) + counter + pace * (opening ? 1.8 : 3.6) - lift * 0.65 - reach,
      3.75,
      6.45,
    );
    this.launch(
      -1,
      clamp(place + drag, -0.78, 0.78),
      clamp(depth + pace * 0.31 - lift * 0.08 + reach, 0.49, 1.16),
      velocity,
      short ? 32 : pace ? 55 : -42,
      drag * 280,
    );
    // Keep the paddle where it met the ball.
  }
  // Approximate the initial flight time including drag. The actual bounce is integrated.
  launch(s, x, d, speed, spin, side) {
    const b = this.ball;
    const t = Math.max(0.22, ((Math.abs(b.z) + d) / speed) * (1 + 0.052 * (Math.abs(b.z) + d)));
    b.vz = -s * speed;
    b.vx = ((s * x - b.x) * speed) / (Math.abs(b.z) + d);
    b.vy = (0.02 - b.y) / t + (0.5 * 9.81 + 0.0014 * spin * speed) * t;
    const k = Math.min(1, 9 / Math.hypot(b.vx, b.vy, b.vz));
    b.vx *= k;
    b.vy *= k;
    b.vz *= k;
    b.spin = -s * spin;
    b.sideSpin = side;
    b.roll = 0;
  }
  get shotWindow() {
    if (this.online || this.turn !== 0) return .085;
    return [.12, .10][this.run.floor] ?? .085;
  }
  strike(service = false, rescue = false) {
    const seat = this.turn,
      s = dir(seat),
      p = this.pads[seat],
      r = this.run,
      b = this.ball;
    const attacking = seat % 2 === this.team;
    const actor = this.online ? this.players[seat] : r.hero;
    const incoming = this.fx;
    this.fx = null;
    this.shotAt = this.clock;
    this.netTime = null;
    this.bounceTime = null;
    this.toCopy = null;
    this.kick = this.aim * s;
    this.net = false;
    this.late = null;
    if (service) {
      // A free signature serve makes the draft matter even on a one-hit rally.
      // The separate charge is still available for a deliberate return or copy.
      if (this.choice !== 'P') this.fx = this.choice;
      const t = (1.48 - 0.65) / 5.45;
      b.vz = -s * 5.45;
      b.vx = (s * this.aim * 0.29 - b.x) * 2.05;
      b.vy = (0.02 - b.y) / t + 4.85 * t;
      this.repeats = 0;
      this.lastPlacement = Infinity;
    } else {
      const block = rescue || this.clock - p.swing > this.shotWindow || Math.hypot(p.dx, p.dy) < 0.28;
      if (!attacking && !this.online) this.cpuStroke(incoming);
      else {
        const brush = !block && (p.dy < 0 || Math.abs(p.dx) > 0.35);
        const spin = brush ? (p.dy < 0 ? -52 : 84) * (actor === 'Yuna' ? 1.2 : 1) : block ? 12 : 35;
        const side = brush ? clamp(p.dx * 45 * (actor === 'Yuna' ? 1.2 : 1), -190, 190) : 0;
        const x =
          (s * b.x - p.x) * 3.1 * (actor === 'Vikram' && block ? 0.75 : 1) +
          (block ? this.aim * 0.39 : clamp(p.dx * 0.27, -0.68, 0.68) + this.aim * 0.16);
        const depth = block ? 0.98 : p.dy < 0 ? 0.51 : clamp(0.68 + p.dy * 0.11, 0.68, 1.15);
        const drive = actor === 'Ezra' && !block && !brush ? 1.12 : 1;
        this.launch(
          s,
          clamp(x, -1.1, 1.1),
          depth,
          block ? 4.5 : clamp(4.5 + p.dy * 0.8, 4, 7.6) * drive,
          spin,
          side,
        );
        if (brush && Math.abs(p.dx) > 0.35) this.kick = s * Math.sign(p.dx);
        if (actor === 'Mira') p.boost = this.clock + 0.4;
      }
      if (attacking) {
        if (block && !this.armed && incoming) this.toCopy = incoming;
        if (this.armed && !rescue) {
          r.last = this.fx = this.choice;
          this.armed = false;
          this.point.spent = true;
        }
      } else if (this.warning) {
        this.fx = this.warning;
        this.warning = null;
        r.warned = true;
      }
    }
    if (this.fx) {
      this.point.effects.push({
        id: this.fx,
        role: service ? 'serve' : attacking ? 'return' : 'rival',
        kick: balls[this.fx].kick ? this.kick : 0,
      });
    }
    p.hit = this.clock;
    this.turn = (seat + 1) % this.size;
    this.hits++;
    this.phase = 'live';
    this.bounces = service ? -1 : 0;
    if (attacking) {
      const warnAfter = !this.online && r.floor === 0 ? 3 : r.floor < 2 ? 2 : 1;
      if (!r.warned && r.used >= warnAfter) {
        this.warning = (r.floor === 4 && r.last) || heroes[this.rival]?.[0] || 'H';
      }
      this.observeAt = this.clock + floors[r.floor][3];
      this.fakeRead = false;
      this.observation = null;
      // The CPU commits to an imperfect intercept. Fast and disguised shots are harder to read.
      if (!this.online) {
        const sigma =
          floors[r.floor][4] *
          (service ? 0.22 : (this.fx ? 0.85 : 0.59) + Math.min(0.72, this.point.returns * 0.085));
        this.readError =
          sigma *
          Math.sqrt(-2 * Math.log(Math.max(this.rand(), 1e-6))) *
          Math.cos(2 * Math.PI * this.rand());
      }
    }
    this.rev++;
  }
  observe() {
    if (this.clock < this.observeAt) return;
    const b = this.ball,
      p = this.pads[1],
      fx = balls[this.fx],
      v = this.visual();
    if (v.hide) return;
    // Predict a readable kick from the brush, then correct after the real bounce.
    // On service the receiver has seen the chosen ball throughout the toss.
    const time = clamp((1.375 + b.z) / Math.max(1, -b.vz), 0, 1);
    let x = b.x + b.vx * time;
    if (fx?.kick && !this.bounceTime && this.netTime != null) {
      x += this.kick * fx.kick * (this.hits === 1 ? 0.105 : 0.036);
    }
    if (v.split && !this.fakeRead) {
      this.fakeRead = true;
      if (this.rand() < (this.hits === 1 ? 0.16 : 0.58) * fx.alpha) {
        x += (this.rand() > 0.5 ? 1 : -1) * 0.31;
        this.observeAt = this.clock + 0.14;
      }
    }
    p.target = clamp(-x + this.readError, -0.95, 0.95);
    this.observation = x;
    this.observeAt = Math.max(this.observeAt, this.clock + 0.06);
  }
  visual() {
    const fx = balls[this.fx];
    if (!fx) return {};
    const age = this.netTime == null ? -1 : this.clock - this.netTime;
    const start = fx.late ? this.bounceTime : this.netTime;
    const split = fx.split && start != null ? (this.clock - start) / fx.split : 2;
    const hide = !!fx.fade && age >= 0 && age < fx.fade && this.bounceTime == null;
    const fork = split < 1;
    const landed = this.bounceTime != null;
    return {
      id: this.fx,
      at: this.shotAt,
      hide,
      landed,
      stage: hide ? 'Vanished' : fork ? 'Split' : landed ? 'Bounce' : age >= 0 ? 'Net' : 'Flight',
      split: fork ? fx.alpha : 0,
      spread: fork ? 0.38 * Math.sin((Math.min(1, split * 1.45) * Math.PI) / 2) : 0,
      kick: fx.kick ? this.kick : 0,
    };
  }
  bounce() {
    const b = this.ball,
      r = this.run,
      s = dir(this.turn);
    const attacking = this.turn % 2 !== this.team;
    if (this.bounces === 1) return this.end(attacking, 'Second bounce');
    if (
      Math.abs(b.x) > this.table.half ||
      Math.abs(b.z) > 1.37 ||
      b.z * s * (this.bounces === -1 ? -1 : 1) <= 0 ||
      (this.size === 4 && this.hits === 1 && b.x * b.z < 0)
    )
      return this.end(!attacking, this.hits === 1 ? 'Serve fault' : 'Out');
    rebound(b);
    this.bounces++;
    if (this.bounces !== 1) return;
    this.bounceTime = this.clock;
    if (this.hits === 1 && this.net) {
      this.enter('serve');
      this.notice = 'Let · replay the same ball';
      return;
    }
    if (this.hits > 1 && attacking) {
      const x = -s * b.x;
      this.repeats = Math.abs(x - this.lastPlacement) < 0.12 ? this.repeats + 1 : 0;
      this.lastPlacement = x;
      const gold = landing(r, this.point, x, -s * b.z, this.fx, this.toCopy);
      this.impact = { ...b, t: this.clock, kind: gold ? 'gold' : 'bounce' };
      this.notice =
        this.point.copy && this.toCopy && gold
          ? 'Catch & Copy'
          : gold
            ? 'Gold target'
            : this.point.returns === 3
              ? '3 returns'
              : null;
      this.rev++;
    }
    if (this.fx) {
      const event = this.point.effects.at(-1);
      event.landed = true;
      poweredBounce(b, this.fx, this.kick);
      this.burst = { x: b.x, z: b.z, t: this.clock, id: this.fx, sign: this.kick };
      // Latch this stage for both the receiver and the attacker.
      this.rev++;
    }
  }
  step() {
    const b = this.ball,
      s = dir(this.turn),
      p = this.pads[this.turn],
      r = this.run;
    const attacking = this.turn % 2 === this.team;
    const learning = attacking && !this.online && r.floor < 2;
    const reach = learning ? (r.floor ? .165 : .18) : .155;
    if (this.late) {
      if (Math.abs(s * this.late.x - p.x) <= reach && p.swing >= this.late.time) {
        Object.assign(b, this.late.ball);
        r.saved = true;
        this.notice = 'Steady Hand';
        return this.strike(false, true);
      }
      if (this.clock - this.late.time > 0.055) return this.end(false, 'Too late');
    }
    if (!attacking && !this.online) this.observe();
    const { x, y, z } = b;
    flight(b);
    // Interpolate contact coordinates within the tick before checking a boundary.
    const tableTime = b.y <= 0.02 && b.vy < 0 ? clamp((y - 0.02) / (y - b.y), 0, 1) : Infinity;
    const netTime = z * s < 0 && b.z * s >= 0 ? -z / (b.z - z) : Infinity;
    const batTime = z * s < 1.375 && b.z * s >= 1.375 ? (s * 1.375 - z) / (b.z - z) : Infinity;
    const crossing = (t) => {
      b.x = x + (b.x - x) * t;
      b.y = y + (b.y - y) * t;
      b.z = z + (b.z - z) * t;
    };
    if (Number.isFinite(tableTime) && tableTime <= Math.min(netTime, batTime)) {
      crossing(tableTime);
      return this.bounce();
    }
    if (z * s < 0 && b.z * s >= 0) {
      this.netTime = this.clock;
      if (this.fx) {
        this.point.effects.at(-1).net = true;
        this.rev++;
      }
      const netHeight = y + (b.y - y) * netTime;
      if (Math.abs(x + (b.x - x) * netTime) < this.table.post && netHeight < 0.1725) {
        crossing(netTime);
        if (b.y <= 0.158) return this.end(attacking, 'Net');
        b.y = 0.174;
        b.vy = Math.abs(b.vy) * 0.44;
        b.vz *= 0.65;
        this.net = true;
      }
    }
    if (!Number.isFinite(batTime) || this.late) return;
    crossing(batTime);
    if (this.bounces !== 1) return this.end(attacking, 'Out');
    const gap = Math.abs(s * b.x - p.x);
    if (gap > reach) return this.end(!attacking, 'Out of reach');
    const early = this.clock - p.swing > this.shotWindow && this.clock - p.swing < 0.21;
    if (early && attacking && this.players[this.turn] === 'Kai' && !r.saved) {
      this.late = { time: this.clock, x: b.x, ball: { ...b } };
      return;
    }
    if (early) return this.end(!attacking, 'Too early');
    this.strike();
  }
  advance(delta) {
    if (this.online && this.timeout > 0 && !['live', 'toss'].includes(this.phase)) {
      this.timeout -= delta;
      if (this.timeout <= 0) {
        const m = { type: 'next', rev: this.rev };
        if (this.phase === 'draw') Object.assign(m, { type: 'pick', slot: this.run.queue[0] });
        if (this.phase === 'serve') Object.assign(m, { type: 'serve', side: 1 });
        if (this.phase === 'reward')
          Object.assign(m, {
            type: 'commit',
            stop: 'rest',
            claims: this.run.copy ? [null, null] : [null],
            pair: [],
          });
        this.dispatch(this.server, m);
      }
    }
    if (!active.includes(this.phase)) return;
    this.acc += Math.min(delta, 0.12);
    while (this.acc >= dt && active.includes(this.phase)) {
      this.acc -= dt;
      this.clock += dt;
      for (const p of this.pads) {
        const cap = 3.2 * dt * (p.boost > this.clock ? 1.2 : 1);
        p.x += clamp(p.target - p.x, -cap, cap);
      }
      if (this.phase === 'toss') {
        const f = clamp(1 - (this.until - this.clock) / 0.83, 0, 1);
        this.ball.y = 0.29 + 0.94 * f * (1 - f);
        if (f === 1) this.strike(true);
      } else if (this.phase === 'live') this.step();
    }
  }
  frame() {
    const b = this.ball,
      r = this.run;
    return {
      type: 'frame',
      timeout:
        this.online && !['toss', 'live'].includes(this.phase) ? Math.ceil(this.timeout || 0) : 0,
      phase: this.phase,
      rev: this.rev,
      // Do not stream the entire landing history on every in-flight update.
      run:
        this.online && active.includes(this.phase)
          ? { ...r, landings: undefined, order: undefined, route: undefined, receipt: undefined }
          : r,
      team: this.team,
      rival: this.rival,
      otherScore: this.runs[1 - this.team]?.score,
      score: this.score,
      winner: this.winner,
      armed: this.armed,
      t: round(this.clock),
      left: round((this.until || 0) - this.clock),
      server: this.server,
      turn: this.turn,
      hits: this.hits,
      point: this.point,
      warning: this.warning,
      notice: this.notice,
      impact: this.impact,
      fx: this.visual(),
      burst: this.burst,
      aim: this.aim,
      ball: [round(b.x), round(b.y), round(b.z)],
      pads: this.pads.map((p) => [round(p.x), round(p.hit), round(p.swing)]),
      rings: rings(r, this.point?.returns),
    };
  }
}

import { clamp, flight, rebound, dt, gameWon } from '../tableterex/src/app/play/simulation.mjs';
import { classicBounce, classicId } from '../tableterex/src/app/play/classic.mjs';
import { courtSize } from '../tableterex/src/app/play/courtSize.mjs';

// Even seats face -Z. Odd seats see the same court rotated 180 degrees.
// The server owns the ball, contacts, turn order and score.
const sign = seat => seat % 2 ? -1 : 1;
export class Match {
  constructor(size, limit, first = 0, balls = []) {
    this.serveBalls = balls.map(classicId);
    this.size = size;
    this.table = courtSize(size === 4);
    this.limit = limit;
    this.first = first;
    this.score = [0, 0];
    this.clock = 0;
    this.pads = Array.from({ length: size }, () => ({
      x: 0, target: 0, hit: -2, swing: -2, sweep: 0,
    }));
    this.prepareServe(first);
  }
  reset() {
    const points = this.score[0] + this.score[1];
    const deuce = (this.limit - 1) * 2;
    const changes = Math.floor(Math.min(points, deuce) / 2) + Math.max(0, points - deuce);
    this.prepareServe((changes + this.first) % this.size);
  }
  prepareServe(seat) {
    this.server = this.turn = seat;
    this.phase = 'serve';
    this.until = this.clock + 12;
    this.last = this.server;
    this.hits = 0;
    this.reason = '';
    this.ball = { x: sign(this.turn) * (this.size === 4 ? 0.2 : 0),
      y: 0.29, z: sign(this.turn) * 1.48, vx: 0, vy: 0, vz: 0, spin: 0, sideSpin: 0 };
    for (const p of this.pads) p.swing = p.hit = -2;
  }
  input(seat, x, swing) {
    if (!Number.isFinite(x) || !this.pads[seat]) return;
    const p = this.pads[seat];
    p.target = clamp(x, -this.table.reach, this.table.reach);
    if (!swing || seat !== this.turn || this.phase !== 'live') return;
    if (this.clock - p.swing > 0.27) p.swing = this.clock;
  }
  serve(seat) {
    if (this.phase !== 'serve' || seat !== this.server) return;
    this.phase = 'toss';
    this.until = this.clock + 0.83;
  }
  strike(service) {
    const b = this.ball, p = this.pads[this.turn], dir = sign(this.turn);
    const power = !service && this.clock - p.swing < 0.23;
    if (service) {
      const aim = this.size === 4 ? -0.27 : p.x * 0.48;
      b.vx = dir * (aim - dir * b.x) * 1.92;
      b.vz = -dir * 5.45;
      const t = (1.48 - 0.65) / 5.45;
      b.vy = (0.02 - b.y) / t + 4.85 * t;
      b.spin = 0;
    } else {
      const offset = b.x - dir * p.x;
      b.vz = -dir * (power ? 6.05 : 4.6);
      const angle = Math.abs(b.x) < 0.01 && Math.abs(offset) < 0.01 ? dir * 0.16 : 0;
      b.vx = -b.x * 0.86 + offset * 5.8 + dir * p.sweep * 0.32 + angle;
      b.vy = (power ? 1.6 : 1.96) + (0.24 - b.y) * 2;
      b.spin = -dir * (power ? 72 : 14);
      b.sideSpin = p.sweep * 32;
    }
    this.hits++;
    p.hit = this.clock;
    this.last = this.turn;
    this.turn = (this.turn + 1) % this.size;
    this.bounces = service ? -1 : 0;
    this.net = false;
    this.phase = 'live';
  }
  point(team, reason) {
    if (team !== null) this.score[team]++;
    this.reason = reason;
    this.winner = team;
    this.phase = gameWon(...this.score, this.limit) ? 'done' : 'break';
    this.until = this.clock + 1.6;
  }
  step() {
    const b = this.ball, dir = sign(this.turn);
    const prev = b.z;
    flight(b);
    if (prev * b.z <= 0 && Math.abs(b.x) < this.table.post && b.y < 0.1725) {
      if (b.y <= 0.158) return this.point(this.turn % 2, 'Net');
      this.net = true;
      b.y = 0.174;
      b.vy = Math.abs(b.vy) * 0.44;
      b.vz *= 0.65;
    }
    if (b.y <= 0.02 && b.vy < 0) {
      if (this.bounces === 1) return this.point(this.last % 2, 'Second bounce');
      if (Math.abs(b.x) > this.table.half || Math.abs(b.z) > 1.37 ||
          b.z * dir * (this.bounces === -1 ? -1 : 1) <= 0) {
        return this.point(this.turn % 2, 'Out');
      }
      if (this.hits === 1 && this.size === 4 && b.x * b.z < 0)
        return this.point(this.turn % 2, 'Serve wide');
      rebound(b);
      this.bounces++;
      if (this.bounces === 1 && this.hits === 1 && this.net)
        return this.point(null, 'Let');
      if (this.bounces === 1) {
        if (this.hits === 1 && this.serveBalls[this.server]) classicBounce(b, this.serveBalls[this.server]);
        this.landed?.(b);
      }
    }
    if (dir * b.z >= 1.375) {
      if (this.bounces !== 1) return this.point(this.turn % 2, 'Long');
      // Height is assisted so touch and keyboard players only need to aim laterally.
      if (Math.abs(dir * b.x - this.pads[this.turn].x) > this.contactRadius())
        return this.point(this.last % 2, 'Missed');
      this.strike(false);
    }
  }
  contactRadius() { return .155; }
  paddleSpeed() { return 3.9; }
  advance(seconds) {
    this.clock += seconds;
    for (const p of this.pads) {
      const distance = seconds * this.paddleSpeed(p);
      const dx = clamp(p.target - p.x, -distance, distance);
      p.x += dx;
      p.sweep += (dx / seconds - p.sweep) * Math.min(1, seconds * 14);
    }
    if (this.phase === 'break' && this.clock >= this.until) this.reset();
    if (this.phase === 'serve' && this.clock >= this.until) this.serve(this.server);
    if (this.phase === 'toss') {
      const f = clamp(1 - (this.until - this.clock) / 0.83, 0, 1);
      this.ball.y = 0.29 + 0.94 * f * (1 - f);
      if (f >= 1) this.strike(true);
    } else if (this.phase === 'live') {
      this.acc = (this.acc || 0) + seconds * 0.68;
      while (this.acc >= dt && this.phase === 'live') {
        this.acc -= dt;
        this.step();
      }
    }
  }
  frame() {
    const round = n => Math.round(n * 1000) / 1000;
    const b = this.ball;
    return { type: 'frame', t: round(this.clock), phase: this.phase, score: this.score,
      turn: this.turn, server: this.server, hits: this.hits, reason: this.reason,
      winner: this.winner, left: round(Math.max(0, this.until - this.clock)),
      ball: [round(b.x), round(b.y), round(b.z)],
      pads: this.pads.map(p => [round(p.x), round(p.hit), round(p.swing)]) };
  }
}

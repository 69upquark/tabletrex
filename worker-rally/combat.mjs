import { Match } from './match.mjs';
import { createRun, fighter, begin, launch, land, contact, settle, letServe, pot, reachFor, rallyCharge }
  from '../tableterex/src/app/play/combat.mjs';
import { kits } from '../tableterex/src/app/play/combatKits.mjs';
import { fuseSlots, bases } from '../tableterex/src/app/play/fusion.mjs';

const speed = b => Math.hypot(b.vx, b.vy, b.vz);
const hp = 75;

// Both ends use the same hit, status, and damage rules as the solo campaign.
// The room owns the draft, charges and health. Clients only choose and aim.
export class CombatRoom extends Match {
  constructor(size, first = 0, seed = 1) {
    super(size, 2, first);
    this.r = createRun(seed);
    this.history = [[], []];
    this.round = 0;
    this.draft();
  }
  draft() {
    this.round++;
    this.phase = 'draft';
    this.until = this.clock + 18;
    this.captains = [0, 1].map(i => (i + 2 * (this.round - 1)) % this.size);
    this.picks = [null, null];
    this.seconds = [null, null];
    this.reactions = [];
    this.fx = null;
    this.winner = null;
    this.reason = '';
    const r = this.r;
    r.team = [fighter(hp), fighter(hp)];
    r.phase = 'intro';
    r.point = 0;
    const pool = Object.keys(kits);
    // Identical shuffled order for both teams before filtering previous picks.
    for (let i = pool.length - 1; i > 0; i--) {
      r.draft = (Math.imul(1664525, r.draft) + 1013904223) >>> 0;
      const j = r.draft % (i + 1);
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    this.offers = this.history.map(prev => pool.filter(k => !prev.includes(k)).slice(0, 3));
    this.pockets = [[], []];
    this.loaded = -1;
  }
  lock() {
    this.history.forEach((prev, team) => {
      const choice = this.picks[team] || this.offers[team][0];
      prev.push(choice);
      const p = this.r.team[team];
      for (const key of prev) {
        const { face, rubber, perk } = kits[key];
        p[face] = rubber;
        if (!p.perks.includes(perk)) p.perks.push(perk);
      }
      this.pockets[team] = [...prev, this.seconds[team] || choice];
      for (let i = team; i < this.size; i += 2) this.pads[i].face = kits[choice].face;
    });
    this.reset();
  }
  dispatch(seat, m) {
    const team = seat % 2;
    if (this.phase === 'draft') {
      if (m.type !== 'pick' || m.round !== this.round || seat !== this.captains[team] ||
          this.picks[team] || !this.offers[team].includes(m.kit)) return;
      this.picks[team] = m.kit;
      if (bases.includes(m.second)) this.seconds[team] = m.second;
      if (this.picks.every(Boolean)) this.lock();
      return;
    }
    if (m.type === 'input') this.input(seat, m.x, m.swing === true);
    if (m.type === 'flip' && ['serve', 'live'].includes(this.phase)) {
      const p = this.pads[seat];
      p.face = p.face === 'FH' ? 'BH' : 'FH';
    }
    if (this.phase !== 'serve' || seat !== this.server) return;
    if (m.type === 'fuse' && m.round === this.round && m.point === this.r.id &&
        m.inventory === this.pockets[team].join('/')) {
      const slot = fuseSlots(this.pockets[team], m.first, m.second);
      if (slot >= 0) this.loaded = slot;
    }
    if (m.type === 'arm' && Number.isInteger(m.slot) && this.pockets[team][m.slot])
      this.loaded = this.loaded === m.slot ? -1 : m.slot;
    if (m.type === 'serve') this.serve(seat);
  }
  reset() {
    const r = this.r;
    this.prepareServe((this.first + this.round - 1 + Math.floor(r.point / 2)) % this.size);
    if (this.pockets[this.server % 2].length > 1) this.until = this.clock + 18;
    this.acc = 0;
    this.reactions = [];
    this.fx = null;
    begin(r);
    this.react(0);
    if (r.phase !== 'ready') this.pause();
  }
  react(start) {
    const r = this.r;
    for (const e of r.events.slice(start)) {
      if (e.loss) this.reactions[e.i] = {
        at: this.clock, damage: e.loss, ko: !r.team[e.i].hp,
        side: this.ball.x < 0 ? -1 : 1, live: r.phase === 'live' || r.phase === 'ready',
      };
    }
  }
  paddleSpeed(p) {
    return this.r.team[this.pads.indexOf(p) % 2].frost ? 2.925 : 3.9;
  }
  contactRadius() {
    const f = this.r.team[this.turn % 2];
    return reachFor(this.r, this.turn % 2, f[this.pads[this.turn].face], .155);
  }
  effect(tag, kind) {
    const { x, y, z } = this.ball;
    this.fx = { x, y, z, tag, kind, t: this.clock, mirror: !!this.r.shot.reflect };
  }
  landed(b) {
    land(this.r, b);
    if (this.r.shot.tag) this.effect(this.r.shot.tag, 'bounce');
  }
  strike(service) {
    const i = this.turn % 2, p = this.pads[this.turn], r = this.r;
    const smash = this.clock - p.swing < .23;
    const incoming = speed(this.ball);
    super.strike(service);
    if (service) {
      launch(r, i, this.pockets[i][this.loaded] || null);
      return;
    }
    const start = r.events.length, tag = r.shot.tag;
    // A timed smash is fast enough to activate Magma. Recalculate the arc
    // for a deep landing instead of speeding the ball through the baseline.
    if (smash) {
      const b = this.ball, time = 2.5 / 8.1;
      b.vz = Math.sign(b.vz) * 8.1;
      b.vy = (.02 - b.y) / time + 6.75 * time;
      b.spin = Math.sign(b.vz) * 135;
    }
    contact(r, i, p.face, smash ? 'Smash' : 'Block', incoming, speed(this.ball), this.ball);
    this.effect(tag, 'hit');
    this.react(start);
    if (r.phase !== 'live') this.pause();
  }
  point(team, reason) {
    const r = this.r;
    const start = r.events.length;
    if (team === null) letServe(r);
    else settle(r, team, reason, this.hits === 1 && this.bounces < 1);
    this.react(start);
    this.pause();
  }
  pause() {
    const r = this.r;
    this.phase = 'break';
    this.winner = r.result?.winner ?? null;
    this.reason = r.result?.reason || 'Let';
    if (r.result && this.loaded >= 0) {
      this.pockets[this.server % 2].splice(this.loaded, 1);
      this.loaded = -1;
    }
    this.ko = r.team.some(p => !p.hp);
    if (r.result && !this.ko) r.result.earned = rallyCharge(r, this.pockets[this.winner]);
    if (this.ko && !r.team.every(p => !p.hp)) this.score[this.winner]++;
    else if (this.ko) this.winner = null;
    this.until = this.clock + (this.ko ? 2.5 : 1.6);
  }
  advance(seconds) {
    if (this.phase === 'done') return;
    if (this.phase === 'draft' || this.phase === 'break') {
      this.clock += seconds;
      if (this.clock < this.until) return;
      if (this.phase === 'draft') return this.lock();
      if (!this.ko) return this.reset();
      if (this.score.includes(2) || this.round === 3) {
        this.phase = 'done';
        this.winner = this.score[0] === this.score[1] ? null : +(this.score[1] > this.score[0]);
      } else this.draft();
      return;
    }
    super.advance(seconds);
  }
  frame() {
    const r = this.r;
    return { ...super.frame(), combat: {
      round: this.round, point: r.id, team: r.team, faces: this.pads.map(p => p.face || 'FH'),
      pockets: this.pockets, loaded: this.loaded, fx: this.fx, reactions: this.reactions,
      tag: this.phase === 'live' ? r.shot.tag : null, pot: pot(r) || 15,
      result: this.phase === 'break' ? r.result : null,
      draft: this.phase === 'draft' ? {
        offers: this.offers, captains: this.captains, locked: this.picks.map(Boolean), previous: this.history,
      } : null,
    }};
  }
}

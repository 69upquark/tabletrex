import { DurableObject } from 'cloudflare:workers';
import { classicId } from '../tableterex/src/app/play/classic.mjs';
import { roster } from '../tableterex/src/app/play/players.mjs';
import { Match } from './match.mjs';
import { CombatRoom } from './combat.mjs';

const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), n => alphabet[n % 32]).join('');
const send = (ws, data) => {
  if (ws?.readyState === 1) ws.send(JSON.stringify(data));
};
function reject(ws, error) {
  send(ws, { type: 'error', error });
  ws.close(4000, error);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket')
      return new Response('WebSocket required', { status: 426 });
    if (request.headers.get('Origin') !== url.origin)
      return new Response('Wrong origin', { status: 403 });
    const create = url.pathname.match(/^\/rally-live\/create\/(2|4)\/(5|11|combat)$/);
    const join = url.pathname.match(/^\/rally-live\/join\/([A-HJ-NP-Z2-9]{6})$/);
    if (!create && !join) return new Response('Invalid room', { status: 404 });
    const key = request.headers.get('CF-Connecting-IP') || 'local';
    if (!(await env.OPENS.limit({ key })).success) return new Response('Slow down', { status: 429 });
    const code = create ? newCode() : join[1];
    const room = env.ROOMS.get(env.ROOMS.idFromName(code));
    // Only the public router can mint a new code.
    return room.fetch('https://room/' + code + (create ? '/' + create[1] + '/' + create[2] : ''), {
      headers: { Upgrade: 'websocket' },
    });
  },
};

// Ephemeral private rooms. A standard WebSocket keeps the simulation in memory.
// No accounts, invitation secrets or player names are written to storage.
export class RallyRoom extends DurableObject {
  fetch(request) {
    const [, code, size, limit] = new URL(request.url).pathname.split('/');
    const [client, ws] = Object.values(new WebSocketPair());
    ws.accept();
    const result = new Response(null, { status: 101, webSocket: client });
    if (size && this.seats) {
      reject(ws, 'Code taken. Create another room.');
      return result;
    }
    if (!size && !this.seats) {
      reject(ws, 'Room not found. Check the code or create a new room.');
      return result;
    }
    let player, start = Date.now(), count = 0;
    const deadline = setTimeout(() => reject(ws, 'Join timed out'), 8000);
    const close = () => {
      clearTimeout(deadline);
      if (!player || player.ws !== ws) return;
      player.ws = null;
      player.gone = Date.now();
      this.broadcast();
    };
    ws.addEventListener('close', close);
    ws.addEventListener('error', close);
    ws.addEventListener('message', ({ data }) => {
      const now = Date.now();
      if (now - start >= 1000) { count = 0; start = now; }
      if (++count > 65 || typeof data !== 'string' || data.length > 512)
        return reject(ws, 'Invalid traffic');
      let m;
      try { m = JSON.parse(data); } catch { return reject(ws, 'Invalid message'); }
      if (!m || typeof m.type !== 'string') return;
      if (!player) {
        clearTimeout(deadline);
        if (m.type !== 'join' || typeof m.token !== 'string' || !/^[a-f0-9-]{36}$/.test(m.token))
          return reject(ws, 'Invalid session');
        if (size && !this.seats) {
          this.seats = Array(Number(size)).fill(null);
          this.code = code;
          this.combat = limit === 'combat';
          this.limit = this.combat ? 2 : Number(limit);
          this.first = 0;
          this.lastActivity = now;
          this.timer = setInterval(() => this.tick(), 1000);
        } else if (size || !this.seats) return reject(ws, 'Room unavailable');
        player = this.seats.find(p => p?.token === m.token);
        if (!player) {
          const slot = this.seats.indexOf(null);
          if (slot === -1) return reject(ws, 'Room full. Ask the host for a new room.');
          const name = String(m.name || '').replace(/[^\p{L}\p{M}\p{N} ._-]/gu, '').trim().slice(0, 18);
          const avatar = roster.includes(m.avatar) ? m.avatar : 'Kai';
          player = { token: m.token, avatar, name: name || 'Player ' + (slot + 1), ready: false };
          this.seats[slot] = player;
          this.host ||= player;
        }
        const old = player.ws;
        player.ws = ws;
        player.compact = m.motion === 1;
        player.seen = now;
        if (old) reject(old, 'Connected in another tab');
        this.broadcast();
        return;
      }
      if (player.ws !== ws) return;
      player.seen = now;
      if (m.type === 'ping') return send(ws, { type: 'pong' });
      this.lastActivity = now;
      const seat = this.seats.indexOf(player);
      if (m.type === 'leave') {
        ws.close(1000, 'Left room');
        return this.remove(player);
      }
      if (this.match && this.match.phase !== 'done') {
        if (this.paused()) return;
        if (this.combat) return this.match.dispatch(seat, m);
        if (m.type === 'input') this.match.input(seat, m.x, m.swing === true, m);
        if (m.type === 'serve') this.match.serve(seat);
        return;
      }
      if (m.type === 'ready') {
        player.ready = m.ready === true;
        if (!this.combat) player.classicBall = classicId(m.classicBall);
      } else if (m.type === 'switch' && !this.match && this.seats.length === 4) {
        const free = this.seats.findIndex((p, i) => !p && i % 2 !== seat % 2);
        if (free < 0) return;
        this.seats[free] = player;
        this.seats[seat] = null;
        player.ready = false;
      } else if (m.type === 'partner' && player === this.host && !this.match &&
          this.seats.length === 4 && Number.isInteger(m.seat) && this.seats[m.seat]?.ws &&
          seat % 2 !== m.seat % 2) {
        const mate = (seat + 2) % 4;
        [this.seats[mate], this.seats[m.seat]] = [this.seats[m.seat], this.seats[mate]];
        for (const p of this.seats) if (p) p.ready = false;
      } else if (m.type === 'start' && this.host === player && this.seats.every(p => p?.ws && p.ready)) {
        const seed = crypto.getRandomValues(new Uint32Array(1))[0];
        if (this.combat) this.match = new CombatRoom(this.seats.length, this.first, seed);
        else this.match = new Match(this.seats.length, this.limit, this.first, this.seats.map(p => p.classicBall));
        this.first = (this.first + 1) % this.seats.length;
        for (const p of this.seats) p.ready = false;
        this.lastTick = now;
        this.loop = setInterval(() => {
          const time = Date.now();
          const dt = Math.min(0.12, (time - this.lastTick) / 1000);
          this.lastTick = time;
          if (this.paused() || dt <= 0) return;
          this.match.advance(dt);
          // Menus only need an update when a choice changes.
          if (this.combat && this.match.phase === 'draft') {
            const key = [this.match.round, Math.ceil(this.match.until - this.match.clock), ...this.match.picks].join('/');
            if (this.match.sent === key) return;
            this.match.sent = key;
          }
          const key = this.match.motionKey();
          const delta = key !== null && key === this.baseline;
          this.baseline = key;
          // Encode each format at most once, including mixed-version rooms.
          let full, compact;
          for (const p of this.seats) {
            if (p.ws.readyState !== 1) continue;
            if (delta && p.compact) {
              if (!compact) {
                const { t, left, ball, pads, v } = this.match.motionFrame();
                compact = JSON.stringify([t, left, ball, pads, v]);
              }
              p.ws.send(compact);
            } else {
              full ??= JSON.stringify(this.match.frame());
              p.ws.send(full);
            }
          }
          if (this.match.phase === 'done') {
            clearInterval(this.loop);
            this.broadcast();
          }
        }, 40);
      } else return;
      this.broadcast();
    });
    return result;
  }
  paused() {
    return this.seats.some(p => !p?.ws);
  }
  broadcast() {
    this.baseline = null;
    const players = this.seats.map(p => p && ({
      name: p.name, avatar: p.avatar, classicBall: p.classicBall, ready: p.ready, online: !!p.ws, host: p === this.host,
    }));
    this.seats.forEach((p, me) => {
      if (p?.ws) send(p.ws, { type: 'room', code: this.code, combat: this.combat, limit: this.limit, me, players,
        game: this.match?.frame() || null });
    });
  }
  remove(player) {
    const seat = this.seats.indexOf(player);
    if (seat < 0) return;
    player.ws = null;
    this.seats[seat] = null;
    if (player === this.host) this.host = this.seats.find(p => p?.ws) || this.seats.find(Boolean);
    if (this.match) {
      clearInterval(this.loop);
      this.match = null;
      for (const p of this.seats) if (p) p.ready = false;
    }
    if (!this.seats.some(Boolean)) {
      clearInterval(this.timer);
      this.seats = null;
    } else this.broadcast();
  }
  tick() {
    const now = Date.now();
    for (const p of this.seats.filter(Boolean)) {
      if (now - this.lastActivity > 15 * 60 * 1000) {
        if (p.ws) reject(p.ws, 'Room expired after inactivity');
        this.remove(p);
      } else if (p.ws && now - p.seen > 35000) {
        p.ws.close(4001, 'Connection lost');
        p.ws = null;
        p.gone = now;
        this.broadcast();
      } else if (!p.ws && now - p.gone > 25000) this.remove(p);
    }
  }
}

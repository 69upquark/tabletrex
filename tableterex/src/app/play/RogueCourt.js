'use client';
import { useState, useEffect, useRef } from 'react';
import { Rogue } from './rogueEngine.mjs';
import { balls, card, target, heroes, recipes } from './rogue.mjs';
import { SelectHero, Index, Draw, Reward, Summary, Orb } from './RogueMenus';
import { displayFrame } from './OnlineCourt';
import { loadClub } from './club';
import { court } from './court';
import { clamp } from './simulation.mjs';
import './rogue.css';

const key = 'rl-rogue-v1';
const playing = (f) => ['serve', 'toss', 'live'].includes(f?.phase);
function read(k, fallback) {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? fallback;
  } catch {
    return fallback;
  }
}
function save(k, data) {
  try {
    localStorage.setItem(k, JSON.stringify(data));
  } catch {}
}
function checkpoint() {
  const c = read(key, null),
    r = c?.run;
  return c?.version === 1 &&
    Object.hasOwn(heroes, r?.hero) &&
    r.rack?.length === 5 &&
    r.rack.every((id) => Object.hasOwn(balls, id)) &&
    Array.isArray(r.queue) &&
    r.floor >= 0 &&
    r.floor < 5 &&
    ['preview', 'draw', 'serve', 'receipt', 'clear', 'reward'].includes(c.phase)
    ? c
    : null;
}
function record(f) {
  const r = f.run;
  if (r.stats.points > read('rr-best', 0)) save('rr-best', r.stats.points);
  const found = r.rack.filter((id) => recipes.includes(id));
  const badges = [
    ...found,
    ...(r.floor === 4 && r.copy ? ['Mirror thief'] : []),
    ...(f.phase === 'won' ? ['Champion'] : []),
  ];
  if (badges.length) save('rr-book', [...new Set([...read('rr-book', []), ...badges])]);
}

export default function RogueCourt(props) {
  const { room, exit, friends } = props;
  const [game, setGame] = useState(null);
  const [round, nextRound] = useState(0);
  const [resume] = useState(checkpoint);
  const [guide, show] = useState(false);
  function start(hero, seed, snapshot) {
    const g = new Rogue(
      [hero],
      seed ?? crypto.getRandomValues(new Uint32Array(1))[0],
      false,
      snapshot,
    );
    save(key, g.checkpoint());
    nextRound((i) => i + 1);
    setGame(g);
  }
  if (room || game)
    return <Session key={room?.code || round} {...props} game={game} again={start} />;
  return (
    <div className="rr">
      {guide ? (
        <Index close={() => show(false)} journal={read('rr-book', [])} />
      ) : (
        <SelectHero
          start={start}
          exit={exit}
          friends={friends}
          best={read('rr-best', 0)}
          open={() => show(true)}
          resume={
            resume && {
              floor: resume.run.floor + 1,
              hero: resume.run.hero,
              play: () => start(resume.run.hero, resume.run.seed, resume),
            }
          }
        />
      )}
    </div>
  );
}

function Session({ room, stream, source, send, onLeave, game, again, exit, options }) {
  const canvas = useRef(null),
    control = useRef({ x: 0 }),
    freeze = useRef(false);
  const [f, update] = useState(() => (game ? game.frame() : stream.current));
  const [pause, setPause] = useState(false),
    [guide, show] = useState(false);
  const [reduced, reduce] = useState(() => read('rr-reduced', false));
  const [contrast, boost] = useState(() => read('rr-contrast', options.contrast));
  const [error, fail] = useState(false),
    [loaded, ready] = useState(null);
  const [opened, open] = useState(false);
  const r = f.run,
    me = room?.me ?? 0,
    team = me % 2,
    own = team === f.team;
  const hero = room ? options.player : r.hero;
  const rival = room ? 'online' : f.rival,
    hand = options.hand;
  const active = playing(f),
    owner = me === f.server;
  const name = (i) => room?.players[i].name || f.rival;
  function action(type, data = {}) {
    const message = { type, rev: f.rev, ...data };
    if (game) game.dispatch(0, message);
    else send(message);
  }
  function toggle() {
    if (room) return onLeave();
    freeze.current = !freeze.current;
    setPause(freeze.current);
    show(false);
  }
  useEffect(() => {
    let live = true,
      view,
      raf,
      prev = 0,
      lastSend = 0,
      lastX,
      lastRev = -1,
      lastSeconds,
      lastPhase,
      display,
      trail = [],
      ringPos = [];
    const keys = new Set(),
      c = control.current;
    const leave = () => {
      keys.clear();
      if (game) {
        freeze.current = true;
        setPause(true);
      }
    };
    const keydown = (e) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        toggle();
        return;
      }
      if (freeze.current || e.repeat) return;
      const frame = game ? game.frame() : stream.current;
      if (!frame) return;
      if (playing(frame)) {
        keys.add(e.code);
        if (e.code === 'Space' || e.code === 'Enter') {
          e.preventDefault();
          const message =
            frame.phase === 'serve'
              ? { type: 'serve', side: c.x, rev: frame.rev }
              : e.code === 'Space'
                ? { type: 'arm' }
                : { type: 'input', x: c.x, swing: true, dy: 1 };
          if (game) game.dispatch(0, message);
          else send(message);
        }
      }
    };
    const keyup = (e) => keys.delete(e.code);
    window.addEventListener('keydown', keydown);
    window.addEventListener('keyup', keyup);
    document.addEventListener('visibilitychange', leave);
    function draw(now) {
      raf = requestAnimationFrame(draw);
      const dt = clamp((now - prev) / 1000, 0, 0.1);
      prev = now;
      if (freeze.current) return;
      if (game && view) game.advance(dt);
      if (game && game.rev === lastRev && !playing(game) && game.phase !== 'receipt') return;
      const frame = game ? game.frame() : stream.current;
      if (!frame) return;
      if (frame.rev !== lastRev || lastPhase !== frame.phase || lastSeconds !== frame.timeout) {
        if (frame.phase === 'serve' && frame.rev !== lastRev) lastX = undefined;
        lastSeconds = frame.timeout;
        lastRev = frame.rev;
        lastPhase = frame.phase;
        update(frame);
        if (!playing(frame) || frame.phase === 'serve') {
          if (game) save(key, ['won', 'over'].includes(frame.phase) ? null : game.checkpoint());
          if (!room || frame.team === team) record(frame);
        }
      }
      if (!view || (!playing(frame) && frame.phase !== 'receipt')) return;
      const axis =
        Number(keys.has('ArrowRight') || keys.has('KeyD')) -
        Number(keys.has('ArrowLeft') || keys.has('KeyA'));
      c.x = clamp(c.x + axis * dt * 1.8 * options.sensitivity, -0.95, 0.95);
      if (c.x !== lastX && (game || now - lastSend > 40)) {
        if (game) game.dispatch(0, { type: 'input', x: c.x });
        else send({ type: 'input', x: c.x });
        lastSend = now;
        lastX = c.x;
      }
      const next = displayFrame(frame, team, hand, game ? frame.pads[me][0] : c.x, me);
      const s = team ? -1 : 1;
      next.fx = frame.fx;
      next.reduced = reduced;
      if (frame.impact)
        next.impact = {
          ...frame.impact,
          x: s * frame.impact.x,
          z: s * frame.impact.z,
        };
      if (frame.phase !== 'live' || frame.fx?.hide) trail = [];
      else if (frame.t !== trail.at(-1)?.t) {
        trail.push({ t: frame.t, ball: next.ball });
        if (trail.length > 14) trail.shift();
      }
      if (!game && display && frame.phase === 'live') {
        for (const item of ['ball', 'bot', 'partner']) {
          if (!next[item] || !display[item]) continue;
          for (const k of ['x', 'y', 'z'])
            next[item][k] += (display[item][k] - next[item][k]) * Math.exp(-dt * 41);
        }
      }
      display = next;
      const flip = team === frame.team ? 1 : -1;
      ringPos = frame.rings.map((p, i) => ({
        ...p,
        x: p.x * flip,
        z:
          !ringPos[i] || !playing(frame) || frame.phase === 'serve'
            ? p.z * flip
            : p.z * flip + (ringPos[i].z - p.z * flip) * Math.exp(-dt * 16),
      }));
      view.pace(dt);
      view.draw(next, false, trail, false, ringPos);
    }
    raf = requestAnimationFrame(draw);
    Promise.resolve(source || loadClub(rival, hero))
      .then((data) => {
        if (!live) return;
        view = court(
          canvas.current,
          {
            ...options,
            player: hero,
            style: 'Kai',
            mode: 'match',
            rogue: true,
            contrast,
            doubles: room?.players.length === 4,
          },
          data,
        );
        ready(rival);
      })
      .catch(() => {
        if (live) fail(true);
      });
    return () => {
      live = false;
      cancelAnimationFrame(raf);
      view?.dispose();
      window.removeEventListener('keydown', keydown);
      window.removeEventListener('keyup', keyup);
      document.removeEventListener('visibilitychange', leave);
    };
    // Court assets only change between floors. Commands read the latest engine frame.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rival, hero, source, game, contrast, reduced]);

  const id = card(r, r.slot);
  const power = id === 'P' ? 'Plain' : f.point?.spent ? 'Spent' : f.armed ? 'Armed' : 'Ready';
  const serve = f.phase === 'serve';
  function move(e) {
    const c = control.current;
    if ((e.pointerType !== 'mouse' && c.pointer !== e.pointerId) || !active) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const k = Math.min(rect.width * 0.85, rect.height * 1.5);
    c.x = clamp(((e.clientX - rect.left - rect.width / 2) * 1.525) / k, -0.95, 0.95);
    if (c.pointer !== e.pointerId || !c.path) return;
    if (c.path.length && e.timeStamp - c.path.at(-1)[2] > 90) c.path = [];
    c.path.push([e.clientX, e.clientY, e.timeStamp]);
    while (c.path.length > 2 && e.timeStamp - c.path[1][2] > 90) c.path.shift();
    const [x, y, t] = c.path[0];
    if (serve || f.phase === 'toss') return;
    const scale = (Math.min(rect.width, rect.height) * Math.max(16, e.timeStamp - t)) / 1000;
    const dx = (e.clientX - x) / scale,
      dy = (y - e.clientY) / scale;
    if (
      e.timeStamp - t >= 24 &&
      Math.hypot(dx, dy) > 0.28 &&
      Math.abs(dy) > 0.16 &&
      e.timeStamp - (c.last || 0) > 90
    ) {
      c.last = e.timeStamp;
      action('input', { x: c.x, swing: true, dx, dy });
    }
  }
  const actor = owner ? null : name(f.server);
  const copy = f.warning || (!own ? null : f.fx?.id && f.turn % 2 === team ? f.fx.id : null);
  return (
    <div className={'rr rl-game' + (contrast ? ' rr-contrast' : '')}>
      <canvas
        ref={canvas}
        aria-label="Rogue Rally court"
        onPointerMove={move}
        onPointerDown={(e) => {
          if (!active || control.current.pointer != null) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          const c = control.current;
          c.pointer = e.pointerId;
          c.path = [];
          move(e);
          if (serve && owner) action('serve', { side: c.x });
        }}
        onPointerUp={move}
        onLostPointerCapture={() => {
          control.current.pointer = null;
          control.current.path = null;
        }}
      />
      {active && (
        <>
          <div className="rr-score">
            <div>
              Score <b>{r.score}</b>
            </div>
            <div>
              Target <b>{target(r)}</b>
            </div>
            <span>{r.hearts === 2 ? '♥ ♥' : '♥ ♡'}</span>
            {room && (
              <small>
                {own ? 'Attack' : 'Defend'} · {own ? 'Rival' : 'Yours'} {f.otherScore}
              </small>
            )}
          </div>
          <div className="rr-floor">
            Floor 0{r.floor + 1} <b>/</b> {room ? 'Team ' + (f.team ? 'B' : 'A') : rival}
          </div>
          <div className="rr-left">
            <b>{r.queue.length}</b> left · need {Math.max(0, target(r) - r.score)}
          </div>
          <button
            className={'rr-power ' + (hand === -1 ? 'mirror ' : '') + power}
            disabled={!own || f.phase !== 'live' || !['Ready', 'Armed'].includes(power)}
            aria-label="Power"
            aria-pressed={f.armed}
            onPointerDown={e => {
              if(e.button===0) {
                e.preventDefault();
                action('arm');
              }
            }}
            onClick={e => { if(e.detail===0) action('arm'); }}
          >
            <Orb id={id} />
            <span>
              {balls[id].name}
              <small>{own ? 'Power · ' + power : 'Rival rack'}</small>
            </span>
          </button>
          {serve && (
            <div className="rr-prompt">
              {f.notice ||
                (owner
                  ? 'Tap ' +
                    (room?.players.length === 4 ? 'to serve diagonally' : 'left or right to serve')
                  : actor + ' serves')}
            </div>
          )}
          {f.phase === 'live' && (
            <div className="rr-hint" key={f.rev}>
              {copy
                ? balls[copy].name + (own ? ' · Block into gold to copy' : ' · Counter')
                : f.fx?.kick
                  ? (team ? -1 : 1) * f.fx.kick < 0
                    ? '← Kick left'
                    : 'Kick right →'
                  : room
                    ? name(f.turn) + ' to play'
                    : f.notice ||
                      (!r.used && !f.point?.spent
                        ? 'Arm with Space or Power · Align to block'
                        : '')}
            </div>
          )}
        </>
      )}
      {!active &&
        (owner || !room) &&
        (f.phase === 'draw' ? (
          <Draw key={f.rev} run={r} action={action} />
        ) : f.phase === 'reward' ? (
          <Reward run={r} action={action} />
        ) : (
          <Summary frame={f} action={action} again={again} exit={exit} online={!!room} />
        ))}
      {!active && !owner && room && (
        <section className="rr-page">
          <div className="rr-panel">
            <small>
              Floor 0{r.floor + 1} · Team {f.team ? 'B' : 'A'}
            </small>
            <h2>
              {actor}{' '}
              {
                {
                  draw: 'is choosing a ball',
                  reward: 'is building a rack',
                  preview: 'starts this floor',
                  clear: 'cleared the floor',
                  receipt: 'reviews the point',
                }[f.phase]
              }
            </h2>
            <strong>
              {r.score} / {target(r)} · {r.queue.length} left
            </strong>
            {f.phase === 'receipt' && (
              <p>
                {r.receipt.reason} · +{r.receipt.gain}
              </p>
            )}
            <p>
              {own
                ? 'You alternate returns.'
                : 'Defend this rally. Your team scores on its own serves.'}
            </p>
          </div>
        </section>
      )}
      <button className="rr-pause" aria-label={room ? 'Leave' : 'Pause'} onClick={toggle}>
        {room ? 'Leave' : 'Ⅱ'}
      </button>
      {active && loaded !== rival && !error && <div className="rr-prompt">Opening court…</div>}
      {error && (
        <div className="rr-page">
          <div className="rr-panel">
            Court unavailable.
            <button onClick={room ? onLeave : exit}>Back to lobby</button>
          </div>
        </div>
      )}
      {pause &&
        (guide ? (
          <Index journal={read('rr-book', [])} close={() => show(false)} />
        ) : (
          <section className="rr-page rr-paused">
            <div className="rr-panel">
              <h2>Paused</h2>
              <p>
                Move to block. Flick up to drive, diagonally to loop or down to cut. Space arms your
                next return.
              </p>
              <button className="rr-cta" onClick={toggle}>
                Resume
              </button>
              <button onClick={() => show(true)}>Ball guide</button>
              <footer>
                <button
                  aria-pressed={contrast}
                  onClick={() => {
                    save('rr-contrast', !contrast);
                    boost(!contrast);
                  }}
                >
                  High contrast
                </button>
                <button
                  aria-pressed={reduced}
                  onClick={() => {
                    save('rr-reduced', !reduced);
                    reduce(!reduced);
                  }}
                >
                  Reduced trails
                </button>
              </footer>
              <button onClick={exit}>Save & exit</button>
            </div>
          </section>
        ))}
      {!!f.timeout && (
        <span className="rr-countdown">
          {f.phase === 'reward'
            ? 'Auto Rest'
            : f.phase === 'draw'
              ? 'Auto pick'
              : f.phase === 'serve'
                ? 'Auto serve'
                : 'Continue'}{' '}
          · {f.timeout}s
        </span>
      )}
      {serve && !opened && (
        <button className="rr-rotate" onClick={() => open(true)}>
          Rotate for a wider court · Dismiss
        </button>
      )}
    </div>
  );
}

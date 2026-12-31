'use client';
import { useCourtMusic } from './useCourtMusic';
import { frameSound } from './courtSound.mjs';
import { useState, useEffect, useRef } from 'react';
import { Rogue } from './rogueEngine.mjs';
import MatchReactions from './MatchReactions';
import { roguePoint } from './reactions.mjs';
import { balls, card, target, heroes, recipes } from './rogue.mjs';
import { SelectHero, Index, Draw, Reward, Summary, Orb, EffectBadge } from './RogueMenus';
import { displayFrame } from './OnlineCourt';
import { renderFrame, sendPosition, smoothCourt } from './onlineMotion.mjs';
import { loadClub } from './club';
import { pointReactions } from './motion.mjs';
import { court } from './court';
import { clamp } from './simulation.mjs';
import { courtSize, pointerX } from './courtSize.mjs';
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
  const [lab, setLab] = useState(null);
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
  if (lab) return <BallLab initial={lab} options={props.options} close={() => setLab(null)} />;
  if (room || game)
    return <Session key={room?.code || round} {...props} game={game} again={start} />;
  return (
    <div className="rr">
      {guide ? (
        <Index tryBall={setLab} close={() => show(false)} journal={read('rr-book', [])} />
      ) : (
        <SelectHero
          hero={props.options.player}
          select={props.pick}
          start={start}
          exit={exit}
          friends={friends}
          best={read('rr-best', 0)}
          open={() => show(true)}
          tryBall={setLab}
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
  const doubles = room?.players.length === 4;
  const reach = doubles ? courtSize(true).reach : .95;
  const rival = room ? 'online' : f.rival,
    hand = options.hand;
  const active = playing(f),
    owner = me === f.server;
  useCourtMusic('battle', pause || !active);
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
      lastX,
      lastRev = -1,
      lastSeconds,
      lastPhase,
      lastStage,
      receiptTime = 0,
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
          else {
            send(message);
            if (message.type === 'input') c.sentX = message.x;
          }
        }
      }
    };
    const keyup = (e) => keys.delete(e.code);
    window.addEventListener('keydown', keydown);
    window.addEventListener('keyup', keyup);
    document.addEventListener('visibilitychange', leave);
    const impacts=frameSound(options.volume,team);
    function draw(now) {
      raf = requestAnimationFrame(draw);
      const dt = clamp((now - prev) / 1000, 0, 0.1);
      prev = now;
      if (freeze.current) return;
      if (game && view) game.advance(dt);
      if (game && game.rev === lastRev && !playing(game) && game.phase !== 'receipt') return;
      const frame = game ? game.frame() : stream.current;
      if (!frame) return;
      impacts(frame);
      if (
        frame.rev !== lastRev ||
        lastPhase !== frame.phase ||
        lastSeconds !== frame.timeout ||
        frame.fx.stage !== lastStage
      ) {
        lastStage = frame.fx.stage;
        if (frame.phase === 'serve' && frame.rev !== lastRev) lastX = c.sentX = undefined;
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
      c.x = clamp(c.x + axis * dt * 1.8 * options.sensitivity, -reach, reach);
      if (!game) sendPosition(c, send, now);
      else if (c.x !== lastX) {
        game.dispatch(0, { type: 'input', x: c.x });
        lastX = c.x;
      }
      const shown = game ? frame : renderFrame(frame, now);
      const next = displayFrame(shown, team, hand, game ? frame.pads[me][0] : c.x, me);
      // The solver is stopped while the point receipt is open.
      if (frame.phase === 'receipt' && frame.run.receipt) {
        receiptTime = Math.min(1, receiptTime + dt);
        const won = frame.run.receipt.win === (team === frame.team);
        next.reactions = pointReactions(won ? 0 : 1, frame.t);
        next.t += receiptTime;
        next.other += receiptTime;
        if (next.partner) next.partner.age += receiptTime;
      } else receiptTime = 0;
      const s = team ? -1 : 1;
      const picked = card(frame.run, frame.run.slot);
      next.fx =
        ['serve', 'toss'].includes(frame.phase) && picked !== 'P'
          ? { id: picked, preview: true }
          : frame.fx;
      next.burst = frame.burst && {
        ...frame.burst,
        x: s * frame.burst.x,
        z: s * frame.burst.z,
        sign: s * frame.burst.sign,
      };
      next.reduced = reduced;
      if (frame.impact)
        next.impact = {
          ...frame.impact,
          x: s * frame.impact.x,
          z: s * frame.impact.z,
        };
      if (!game && frame.phase === 'live') smoothCourt(next, display, dt, false, true);
      sampleShot(trail, shown, next.ball);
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
    c.x = doubles ? pointerX(rect, e.clientX, true) :
      clamp(((e.clientX - rect.left - rect.width / 2) * 1.525) / k, -reach, reach);
    if (!game && stream.current?.phase === 'live') sendPosition(c, send, performance.now());
    const trackHover = e.pointerType === 'mouse' && f.phase === 'live';
    if (!trackHover && (c.pointer !== e.pointerId || !c.path)) return;
    if (!c.path) c.path = [];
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
      (Math.abs(dy) > 0.16 || Math.abs(dx) > 0.35) &&
      e.timeStamp - (c.last || 0) > 90
    ) {
      c.last = e.timeStamp;
      action('input', { x: c.x, swing: true, dx, dy });
      if (!game) c.sentX = c.x;
    }
  }
  const actor = owner ? null : name(f.server);
  const copying = own && f.turn % 2 === team && !!f.fx?.id;
  const activeId = f.fx?.id || (f.phase === 'live' ? null : id);
  const incoming = f.turn % 2 === team && f.phase === 'live';
  return (
    <div className={'rr rl-game' + (contrast ? ' rr-contrast' : '')}>
      <MatchReactions options={options} team={team} paused={pause || guide}
        players={room ? room.players.map(p => p?.avatar) : [hero, rival]}
        winner={roguePoint(f, !!room)} final={!room && !!r.result} />
      <canvas
        ref={canvas}
        className={active && !pause ? 'rl-playing' : undefined}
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
          {activeId && activeId !== 'P' && (
            <EffectBadge
              id={activeId}
              fx={f.fx}
              side={team ? -1 : 1}
              label={
                f.phase === 'live'
                  ? incoming
                    ? 'Incoming'
                    : f.hits === 1
                      ? 'Power serve'
                      : 'Power return'
                  : 'Auto serve'
              }
            />
          )}
          <button
            className={'rr-power ' + (hand === -1 ? 'mirror ' : '') + power}
            disabled={!own || f.phase !== 'live' || !['Ready', 'Armed'].includes(power)}
            aria-label="Power"
            aria-pressed={f.armed}
            onPointerDown={(e) => {
              if (e.button === 0) {
                e.preventDefault();
                action('arm');
              }
            }}
            onClick={(e) => {
              if (e.detail === 0) action('arm');
            }}
          >
            <Orb id={id} />
            <span>
              {balls[id].name}
              <small>
                {own
                  ? id === 'P'
                    ? 'No power'
                    : power === 'Spent'
                      ? 'Return spent'
                      : power === 'Armed'
                        ? 'Return armed'
                        : 'Return · Tap / Space'
                  : 'Rival rack'}
              </small>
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
              {f.warning
                ? balls[f.warning].name +
                  ' incoming · ' +
                  (own ? 'Block on gold to copy' : 'Auto counter')
                : copying && !f.armed
                  ? 'Block on gold to copy'
                  : room
                    ? name(f.turn) + ' to play'
                    : f.notice ||
                      (f.armed
                        ? 'Next return charged'
                        : !r.used && !f.point?.spent && id !== 'P'
                          ? 'Space or Power charges one more shot'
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
                Every special ball powers your serve. Tap Power or press Space to charge one return.
                Leave it off and block a rival trick onto gold to copy it.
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

function sampleShot(history, f, ball) {
  if (f.phase !== 'live' || history.at(-1)?.at !== f.fx.at) history.length = 0;
  if (f.phase === 'live' && history.at(-1)?.t !== f.t) {
    history.push({ t: f.t, ball, ...f.fx });
    if (history.length > 64) history.shift();
  }
}

// Feed a repeatable opponent shot through the actual match solver, without
// touching the player's checkpoint, reward stream or online session.
function BallLab({ initial, options, close }) {
  const canvas = useRef(null);
  const [id, choose] = useState(initial);
  const [slow, toggle] = useState(true);
  const [fx, status] = useState({});
  const [error, fail] = useState(false);
  const selection = useRef(initial),
    reset = useRef(true);
  const selectBall = (next) => {
    selection.current = next;
    reset.current = true;
    choose(next);
  };
  const speed = useRef(0.35);
  useEffect(() => {
    let live = true,
      view,
      raf,
      g,
      last = 0,
      wait = 0,
      stage;
    const trail = [];
    function feed() {
      g = new Rogue([options.player, options.opponent], 3, true);
      g.run.slot = 0;
      g.enter('serve');
      g.turn = 1;
      g.hits = 1;
      g.aim = -1;
      Object.assign(g.ball, { x: -0.22, z: -1.375, y: 0.29 });
      g.pads[1].x = 0.22;
      g.warning = selection.current === 'P' ? null : selection.current;
      g.strike();
      trail.length = 0;
      stage = null;
    }
    function tick(now) {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.08, (now - last) / 1000);
      last = now;
      if (reset.current) {
        feed();
        wait = 0;
        reset.current = false;
      }
      if (now < wait) return;
      if (wait) {
        feed();
        wait = 0;
      }
      g.advance(dt * speed.current);
      const f = g.frame();
      if (f.phase !== 'live' || f.turn !== 0) {
        wait = now + 500;
        return;
      }
      if (stage !== f.fx.stage) {
        stage = f.fx.stage;
        status(f.fx);
      }
      const next = displayFrame(f, 0, options.hand, -0.71, 0);
      next.fx = f.fx;
      next.burst = f.burst;
      sampleShot(trail, f, next.ball);
      view.pace(dt);
      view.draw(next, false, trail);
    }
    loadClub(options.opponent, options.player)
      .then((data) => {
        if (!live) return;
        view = court(
          canvas.current,
          { ...options, rogue: true, mode: 'match', style: 'Kai' },
          data,
        );
        reset.current = true;
        raf = requestAnimationFrame(tick);
      })
      .catch(() => {
        if (live) fail(true);
      });
    return () => {
      live = false;
      cancelAnimationFrame(raf);
      view?.dispose();
    };
  }, [options]);
  const list = Object.keys(balls);
  function step(dir) {
    selectBall(list[(list.indexOf(id) + dir + list.length) % list.length]);
  }
  return (
    <div className="rr rl-game rr-lab">
      <canvas ref={canvas} aria-label="Ball lab court" />
      <button className="rr-lab-back" onClick={close}>
        ← Back
      </button>
      <EffectBadge id={id} fx={fx.id === id ? fx : {}} side={1} label="Ball lab" />
      <button
        className="rr-lab-speed"
        onClick={() => {
          speed.current = slow ? 1 : 0.35;
          toggle(!slow);
        }}
      >
        {slow ? '0.35×' : '1×'}
      </button>
      {error && <p className="rr-prompt">Unable to load the court</p>}
      <div className="rr-lab-picker">
        <button aria-label="Previous ball" onClick={() => step(-1)}>
          ←
        </button>
        <select aria-label="Test ball" value={id} onChange={(e) => selectBall(e.target.value)}>
          {list.map((x) => (
            <option value={x} key={x}>
              {balls[x].name}
            </option>
          ))}
        </select>
        <button aria-label="Next ball" onClick={() => step(1)}>
          →
        </button>
        <button
          onClick={() => {
            reset.current = true;
          }}
        >
          Replay
        </button>
      </div>
    </div>
  );
}

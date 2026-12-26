import { startStroke, trackStroke } from './strokes.mjs';
import { classicBalls } from './classic.mjs';
import MatchReactions from './MatchReactions';
import { useCourtMusic } from './useCourtMusic';
import { courtSound } from './courtSound.mjs';
import Link from 'next/link';
import { useEffect, useState, useRef } from 'react';
import { court } from './court';
import { Rally, clamp, dt, interpolate } from './simulation.mjs';
import { Invite } from './Lobby';

const lines = {
  out: 'M12 12l16 16M28 12L12 28',
  early: 'M20 5v4M15 3h10M31 10l3-3M20 15v8l5 3 M34 23a14 14 0 1 1-28 0 14 14 0 0 1 28 0Z',
  late: 'M9 4h22M9 36h22M12 5c0 11 4 12 8 15-4 3-8 5-8 15M28 5c0 11-4 12-8 15 4 3 8 5 8 15M15 11h10M16 31l4-4 4 4',
  net: 'M3 32V9h34v23M3 17h34M3 25h34M11 9v16M20 9v16M29 9v16',
  let: 'M33 8v10H23M33 18a13 13 0 1 0-2 11',
  win: 'M10 5h20v9c0 16-20 16-20 0ZM10 9H4c0 9 3 12 8 12M30 9h6c0 9-3 12-8 12M20 26v8m-8 1h16',
  target: 'M36 20a16 16 0 1 1-32 0 16 16 0 0 1 32 0ZM28 20a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z',
  streak: 'M4 30L16 10M14 30L26 10M24 30L36 10',
};
function Signal({ icon }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="3.4"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {icon === 'out' && <circle cx="20" cy="20" r="17" />}
      <path d={lines[icon]} />
    </svg>
  );
}

function RunScore({ run }) {
  return (
    <div className="rl-run-score" aria-label={'Floor ' + run.floor + ', ' + run.lives + ' lives remaining'}>
      <div><b>{run.score}</b> / {run.goal}</div>
      <div>
        {[1, 2].map(i => (
          <svg key={i} viewBox="0 0 28 25" aria-hidden="true" fill={i <= run.lives ? '#ff573c' : 'none'}
            stroke={i <= run.lives ? '#ff957a' : '#fff3dc'} strokeWidth="1.6">
            <path d="M14 23C10 19 2 14 2 8 2 1 10 0 14 6 18 0 26 1 26 8 26 14 18 19 14 23Z" />
          </svg>
        ))}
        <small>Floor {run.floor}</small>
      </div>
    </div>
  );
}

function RunResult({ run, advance }) {
  const won = run.score >= run.goal;
  const final = !run.lives || (won && run.floor === 5);
  return (
    <div className="rl-run-result">
      <Signal icon={won ? 'win' : 'out'} />
      <h2>{final ? (won ? 'Run won' : 'Run over') : won ? 'Floor clear' : 'Life lost'}</h2>
      <RunScore run={run} />
      {final ? <p>{won ? 'All five floors cleared' : 'Reached floor ' + run.floor}</p>
        : won ? (
          <>
            <p>Pick a reward for floor {run.floor + 1}</p>
            <button className="rl-primary" onClick={() => advance('serve')}>One extra serve</button>
            <button onClick={() => advance('wide')}>Wider targets</button>
            <button onClick={() => advance('gold')}>Gold targets +45</button>
          </>
        ) : <button className="rl-primary" onClick={() => advance()}>Retry floor</button>}
    </div>
  );
}
function results(g) {
  const { stats: s, score, games, drill, o } = g;
  return (
    <>
      <small>{drill ? 'Session result' : 'Match result'}</small>
      <h2>
        {drill ? score[0] + ' / 10' : games[0] > games[1] ? 'You win' : 'You lose'}{' '}
        {!drill && <em>{score.join(' – ')}</em>}
      </h2>
      {o.best === 3 && !drill && <p>Games &nbsp; {games.join(' – ')}</p>}
      {o.mode === 'challenge' && o.target != null && <p>Friend’s score &nbsp; {o.target} / 10</p>}
      <p>
        {s.returns} legal landings · {s.longest} longest rally
      </p>
      <p>
        Net {s.net} &nbsp; Long {s.long} &nbsp; Wide {s.wide} &nbsp; Missed {s.missed}
      </p>
      <svg className="rl-map" viewBox="0 0 153 137" role="img" aria-label="Your landing map">
        <path d="M76.5 0v137" stroke="#fff9" />
        {s.landings.map(([x, z], i) => (
          <circle key={i} cx={76.5 + x * 100} cy={137 + z * 100} r={3} fill="#ff812c" />
        ))}
      </svg>
      {o.mode === 'challenge' && <Invite seed={o.seed} score={score[0]} />}
    </>
  );
}
function hud(g) {
  return {
    phase: g.phase,
    classicBall: g.ball.classicBall,
    winner: g.phase === 'break' ? g.pointWinner : null,
    final: !!g.finished && !g.drill,
    notice: g.notice && g.time < g.notice.until ? g.notice : null,
    summary: !!g.run && g.phase === 'break' && g.time - g.breakAt > 0.92 && g.notice?.icon !== 'let',
    run: g.run && { ...g.run },
    serveCue: g.phase === 'toss' || g.phase === 'serve' ? g.serveCue : '',
    score: g.score.slice(),
    games: g.games.slice(),
    message: g.message,
    pitch: Math.round(g.player.pitch),
    face: g.player.face,
    serve: g.serving,
    hits: g.hits,
    canReplay: !!g.lastReplay?.frames.length,
  };
}
export default function Game({ source, options, exit, restart, equipment }) {
  const [g] = useState(() => {
    const game=new Rally(options);
    game.sound=courtSound(options.volume);
    return game;
  });
  const [ui, refresh] = useState(() => hud(g));
  const [menu, setMenu] = useState(g.serveDrill ? 'lesson' : '');
  useCourtMusic('match', !!menu);
  const [lesson, next] = useState(0);
  const [detail, zoom] = useState(false);
  const [replay, seek] = useState(0);
  const [running, run] = useState(true);
  const [rate, speed] = useState(0.5);
  const canvas = useRef(null);
  const ctl = useRef({ keys: new Set(), press: null, x: 0, y: 0.24, foot: 0, depth: 0 });
  useEffect(() => {
    let view;
    const el = canvas.current;
    const control = ctl.current,
      keys = control.keys;
    let previous = g.snapshot();
    let prev = performance.now(),
      acc = 0,
      id,
      display = '',
      lastDraw = 0;
    function lost(e) {
      e.preventDefault();
      setMenu('error');
    }
    try {
      view = court(el, options, source);
    } catch {
      queueMicrotask(() => setMenu('error'));
      return;
    }
    const pause = () => {
      control.stopped = true;
      keys.clear();
      control.press = null;
      control.pad = null;
      setMenu((old) => old || 'pause');
    };
    function key(e) {
      if (e.key === 'Escape') {
        setMenu((old) =>
          old === 'pause' ? '' : g.phase === 'done' ? 'result' : old === 'error' ? old : 'pause',
        );
        return;
      }
      if (
        control.stopped ||
        e.target.tagName === 'INPUT' ||
        (e.target.tagName === 'BUTTON' && e.key === ' ' && e.target.matches(':focus-visible'))
      )
        return;
      const k = e.key.toLowerCase();
      if (k === ' ') {
        e.preventDefault();
        if (!e.repeat) g.action();
      }
      if (k === 'f' && !e.repeat) g.flip();
      if (k === 'shift') {
        g.neutral();
      }
      keys.add(k);
    }
    function up(e) {
      keys.delete(e.key.toLowerCase());
    }
    function wheel(e) {
      if (!control.stopped) {
        e.preventDefault();
        g.tilt(Math.sign(e.deltaY) * 3);
      }
    }
    function frame(now) {
      const seconds = clamp((now - prev) / 1000, 0, 0.075);
      prev = now;
      if (control.replay) {
        const frames = g.lastReplay.frames;
        if (control.play && !document.hidden) {
          control.pos += seconds * control.rate * 60;
          if (control.pos >= frames.length - 1) {
            control.pos = frames.length - 1;
            control.play = false;
            run(false);
          }
          seek(Math.floor(control.pos));
        }
        const index = Math.floor(control.pos);
        view.draw(
          interpolate(frames[index], frames[index + 1], control.pos - index),
          true,
          frames,
          control.detail,
        );
      } else if (!control.stopped) {
        view.pace(seconds);
        acc += seconds * (g.phase === 'toss' ? 0.48 : g.drill ? 0.79 : 1);
        const axis = (a, b) => Number(keys.has(a)) - Number(keys.has(b));
        while (acc >= dt) {
          control.foot = clamp(
            control.foot + (axis('d', 'a') + (control.pad?.dx || 0)) * dt * 1.3,
            -0.68,
            0.68,
          );
          control.depth = clamp(
            control.depth + (axis('s', 'w') + (control.pad?.dy || 0)) * dt,
            -0.22,
            0.19,
          );
          control.x = clamp(control.x + axis('arrowright', 'arrowleft') * dt * 1.45, -0.92, 0.92);
          control.y = clamp(control.y + axis('arrowup', 'arrowdown') * dt, 0.06, 0.61);
          if (acc < dt * 2) previous = g.snapshot();
          g.tilt(axis('e', 'q') * dt * 58);
          g.move(control.x + control.foot, control.y, control.depth);
          g.step();
          acc -= dt;
          if (g.phase === 'done') {
            control.stopped = true;
            setMenu('result');
            break;
          }
        }
        const state = hud(g);
        const encoded = JSON.stringify(state);
        if (encoded !== display) {
          refresh(state);
          display = encoded;
        }
      }
      if (!control.replay && (!control.stopped || now - lastDraw > 200)) {
        const current = g.snapshot();
        view.draw(
          current.t - previous.t > dt * 1.1 || current.player.ready === 1
            ? current
            : interpolate(previous, current, acc / dt),
          false, g.history, false, g.targets,
        );
        lastDraw = now;
      }
      id = requestAnimationFrame(frame);
    }
    function hidden() {
      if (document.hidden) pause();
    }
    window.addEventListener('keydown', key);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', pause);
    document.addEventListener('visibilitychange', hidden);
    el.addEventListener('wheel', wheel, { passive: false });
    el.addEventListener('webglcontextlost', lost);
    id = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(id);
      view.dispose();
      window.removeEventListener('keydown', key);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', pause);
      document.removeEventListener('visibilitychange', hidden);
      el.removeEventListener('wheel', wheel);
      el.removeEventListener('webglcontextlost', lost);
    };
  }, [g, options, source]);
  useEffect(() => {
    const c = ctl.current;
    c.stopped = !!menu;
    c.replay = menu === 'replay';
    c.play = running;
    c.rate = rate;
    c.detail = detail;
    if (menu) {
      c.keys.clear();
      c.press = null;
      c.pad = null;
    }
  }, [menu, running, rate, detail]);
  function pointer(e) {
    const c = ctl.current;
    if (e.type === 'pointerdown') {
      e.currentTarget.setPointerCapture(e.pointerId);
      if (e.pointerType === 'touch' && e.clientX < innerWidth * 0.26 && !(g.run && g.phase === 'serve')) {
        c.pad = { id: e.pointerId, x: e.clientX, y: e.clientY };
        return;
      }
      c.press = { ...startStroke(e, Math.min(innerWidth,innerHeight)), startX: e.clientX, x: e.clientX, y: e.clientY, at: performance.now() };
    } else if (c.pad?.id === e.pointerId) {
      if (e.type === 'pointermove') {
        c.pad.dx = clamp((e.clientX - c.pad.x) / 45, -1, 1);
        c.pad.dy = clamp((e.clientY - c.pad.y) / 45, -1, 1);
      } else c.pad = null;
    } else if (e.type === 'pointermove') {
      const t = c.press;
      if (!t && (g.phase === 'break' || g.phase === 'toss' || g.phase === 'serve')) return;
      if (e.pointerType !== 'mouse' && t?.id !== e.pointerId) return;
      const dx = t ? e.clientX - t.x : e.movementX,
        dy = t ? e.clientY - t.y : e.movementY;
      if (t) {
        trackStroke(t,e);
        t.x = e.clientX;
        t.y = e.clientY;
      }
      const scale = options.sensitivity * (e.pointerType === 'mouse' ? 1.8 : 3.1);
      if (g.run && g.phase === 'serve' && t) {
        if (Math.abs(e.clientX - t.startX) >= 6) t.aiming = true;
        if (t.aiming) c.x = clamp(c.x + (dx * scale) / innerWidth, -0.94, 0.94);
      } else if (e.buttons === 2) {
        if(t && (Math.abs(e.clientX-t.startX)>4 || t.aiming)) {
          t.aiming=true;
          g.aim(dx * .2);
        }
      }
      else {
        const aligned = t && g.phase === 'live' && g.side > 0 && g.ball.z > .5 &&
          e.timeStamp - t.start < 125 && Math.abs(g.ball.x - g.player.x) < .13;
        c.x = clamp(c.x + (dx * scale) / innerWidth * (aligned ? .31 : 1), -0.94, 0.94);
        c.y = clamp(c.y - (dy * scale * 0.42) / innerHeight, 0.055, 0.6);
      }
    } else if (c.press?.id === e.pointerId) {
      if(e.type === 'pointerup' && e.button===2 && !c.press.aiming) g.flip();
      if (e.type === 'pointerup' && e.button === 0 && !c.press.aiming && g.phase !== 'align')
        g.swing(clamp((performance.now() - c.press.at) / 260, 0.1, 1), trackStroke(c.press,e).angle);
      c.press = null;
    }
  }
  const last = g.lastReplay;
  const contact = last?.contact;
  function jump(n) {
    ctl.current.pos = n;
    seek(n);
  }
  function review() {
    zoom(false);
    jump(0);
    run(true);
    setMenu('replay');
  }
  const title = options.mode === 'challenge' ? 'Challenge' : g.serveDrill ? 'Serve' : options.feed;
  const serving = ui.phase === 'serve' || ui.phase === 'toss';
  const isBreak = ui.phase === 'break';
  return (
    <>
      <MatchReactions options={options} players={g.drill ? [options.player] : [options.player, options.opponent]}
        winner={ui.final && ui.run ? Number(ui.run.score < ui.run.goal) : ui.winner}
        final={ui.final} paused={!!menu && menu !== 'result'} />
      <canvas
        ref={canvas}
        className={menu ? undefined : 'rl-playing'}
        tabIndex={0}
        aria-label="Table tennis court"
        onContextMenu={(e) => e.preventDefault()}
        onPointerMove={pointer}
        onPointerDown={pointer}
        onPointerUp={pointer}
        onPointerCancel={pointer}
        onLostPointerCapture={pointer}
      />
      {!menu && (
        <>
          {ui.run ? <RunScore run={ui.run} /> : <div className="rl-score">
            <div>
              {g.drill ? title : 'You' + (ui.serve === 0 ? ' •' : '')}
              <b>{g.drill ? ui.score[0] + ' / 10' : ui.score[0]}</b>
            </div>
            <div>
              {g.drill ? 'Ball' : (options.opponent || options.style) + (ui.serve ? ' •' : '')}
              <b>{g.drill ? Math.min(10, ui.score[0] + ui.score[1] + Number(!isBreak)) : ui.score[1]}</b>
            </div>
            {ui.classicBall && !isBreak && <small>{classicBalls[ui.classicBall].name}</small>}
            {!g.drill && options.best === 3 && <small>Games {ui.games.join(' – ')}</small>}
          </div>}
          {ui.notice && !ui.summary && (
            <div key={ui.notice.t} role="status" className={'rl-signal' + (ui.notice.good ? ' positive' : '')}>
              <Signal icon={ui.notice.icon} />
              <div><strong>{ui.notice.title}</strong><span>{ui.notice.hint}</span></div>
            </div>
          )}
          {ui.summary && (
            <div className="rl-round" role="status">
              <strong>{ui.run.card.won ? 'Point won' : 'Rally lost'}</strong>
              {!ui.run.card.bonus && <span>{ui.notice.title} · {ui.notice.hint}</span>}
              {ui.run.card.won && <div>Winner <b>+20</b></div>}
              {g.legalReturns > 0 && <div>Returns <b>+{10 * g.legalReturns}</b></div>}
              {g.goldHits > 0 && <div>Gold target <b>+{ui.run.gold * g.goldHits}</b></div>}
              {g.legalReturns >= 3 && <div>Streak <b>+{10 * Math.floor(g.legalReturns / 3)}</b></div>}
              <div>Total <b>+{ui.run.card.bonus}</b></div>
            </div>
          )}
          <button className="rl-pause" onClick={() => setMenu('pause')} aria-label="Pause">
            Ⅱ
          </button>
          {!isBreak && !serving && <div className="rl-touch" aria-hidden="true">
            <span>
              <svg
                viewBox="0 0 24 24"
                width="24"
                height="24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M12 2v20M2 12h20M8 6l4-4 4 4M8 18l4 4 4-4M6 8l-4 4 4 4m12-8 4 4-4 4" />
              </svg>
              <small>Move</small>
            </span>
            <span>
              <svg
                viewBox="0 0 24 24"
                width="24"
                height="24"
                stroke="currentColor"
                fill="none"
                strokeWidth="2"
              >
                <path d="M3 19Q6 5 21 5M15 1l6 4-5 6" />
              </svg>
              <small>Drag</small>
            </span>
          </div>}
          {!isBreak && <div className="rl-face">
            <button aria-label="Close face" onClick={() => g.tilt(-5)}>
              −
            </button>
            <button onClick={() => g.flip()}>
              {ui.face === 1 ? 'FH' : 'BH'} {ui.pitch}°
            </button>
            <button aria-label="Open face" onClick={() => g.tilt(5)}>
              +
            </button>
          </div>}
          {g.drill && (
            <div className="rl-repeat">
              <button
                onClick={() => {
                  if (isBreak && !g.finished) g.reset();
                  else setMenu('pause');
                }}
              >
                {isBreak && !g.finished ? 'Next →' : 'Controls'}
              </button>
              {ui.canReplay && <button onClick={review}>Replay</button>}
            </div>
          )}
          <div className="rl-cue" role="status">
            {serving ? (
              <button className="rl-primary" onClick={() => g.action()}>
                {ui.serveCue}
              </button>
            ) : ui.phase === 'align' ? (
              <button onClick={() => g.action()}>Resume feed</button>
            ) : null}
            {ui.run && ui.phase !== 'live' && !g.finished && (
              <span className="rl-remaining">
                {ui.run.left === 1 ? 'Last serve · ' + Math.max(0, ui.run.goal - ui.run.score) + ' needed'
                  : ui.run.left + ' serves left'}
              </span>
            )}
            {!ui.run && isBreak && <span className="rl-remaining">
              {ui.notice?.icon === 'let' ? 'Replay serve' : g.drill
                ? Math.max(0, 10 - ui.score[0] - ui.score[1]) + ' balls left'
                : ui.message.startsWith('Game ') ? ui.message
                  : ui.notice?.good ? 'Point won' : 'Point lost'}
            </span>}
            {!isBreak && !serving && !ui.notice && (ui.message || (!ui.hits && g.drill)) && (
              <span>{ui.message || 'Move or drag to block · release to drive'}</span>
            )}
          </div>
        </>
      )}
      {menu === 'replay' ? (
        <>
          <div className="rl-top">
            <button onClick={() => setMenu(g.phase === 'done' ? 'result' : 'pause')}>← Back</button>
            <b>Training replay</b>
          </div>
          <div className={detail ? 'rl-analysis' : 'rl-analysis rl-overview'}>
            <strong>{last.reason}</strong>
            {contact && contact.time >= 0 ? (
              <>
                <p>
                  Simulated · {contact.face === 1 ? 'FH' : 'BH'} · {Math.round(contact.pitch)}° face
                </p>
                <p>
                  {contact.speed.toFixed(1)} m/s · {Math.abs(contact.spin / 6.283).toFixed(1)} rev/s{' '}
                  {contact.spin < 0 ? 'topspin' : contact.spin > 0 ? 'backspin' : ''}
                </p>
                {Math.abs(contact.sideSpin) > 6 && (
                  <p>{(contact.sideSpin / 6.283).toFixed(1)} rev/s sidespin</p>
                )}
                {detail && (
                  <p>
                    {contact.service
                      ? 'Serve'
                      : Math.abs(contact.brush) < 0.15
                        ? 'Steady block'
                        : contact.brush > 0
                          ? 'Upward brush'
                          : 'Downward brush'}{' '}
                    &middot; {Math.round(contact.height * 100)} cm high
                  </p>
                )}
                <button
                  onClick={() => {
                    run(false);
                    zoom(!detail);
                    jump(Math.min(contact.time, last.frames.length - 1));
                  }}
                >
                  {detail ? 'Side view' : 'View contact'}
                </button>
              </>
            ) : (
              <p>No recorded contact</p>
            )}
          </div>
          <div className="rl-timeline">
            <button
              onClick={() => {
                if (replay >= last.frames.length - 1) jump(0);
                zoom(false);
                run(!running);
              }}
            >
              {running ? 'Ⅱ' : '▶'}
            </button>
            <input
              aria-label="Replay frame"
              type="range"
              min="0"
              max={last.frames.length - 1}
              value={replay}
              onChange={(e) => {
                run(false);
                zoom(false);
                jump(+e.target.value);
              }}
            />
            {[0.25, 0.5, 1, 2].map((r) => (
              <button key={r} aria-pressed={r === rate} onClick={() => speed(r)}>
                {r}×
              </button>
            ))}
          </div>
        </>
      ) : (
        menu && (
          <div className="rl-cover">
            <div className="rl-stack rl-panel">
              {menu === 'lesson' ? (
                <>
                  <small>Serve tutorial &nbsp; {lesson + 1} / 4</small>
                  <h2>
                    {['Get ready', 'Toss vertically', 'Strike as it falls', 'Two bounces'][lesson]}
                  </h2>
                  <p>
                    {
                      [
                        'Start with the ball on your open palm, above the table and behind the end line.',
                        'Tap Toss or press Space. The ball rises more than 16 cm.',
                        'Tap Strike or press Space again when the ball starts falling. The toss is slowed for practice.',
                        'The ball must bounce on your half, clear the net and land on the other half. Try ten serves.',
                      ][lesson]
                    }
                  </p>
                  <button
                    className="rl-primary"
                    onClick={() => (lesson < 3 ? next(lesson + 1) : setMenu(''))}
                  >
                    {lesson === 3 ? 'Serve' : 'Next'} →
                  </button>
                </>
              ) : menu === 'error' ? (
                <>
                  <h2>Court unavailable</h2>
                  <p>Enable WebGL and try again. Your saved racket stays on this device.</p>
                  <button onClick={restart}>Retry</button>
                  <Link href="/products">Browse equipment</Link>
                </>
              ) : (
                <>
                  {menu === 'result' ? (
                    g.run ? <RunResult run={g.run} advance={(reward) => {
                      g.nextFloor(reward);
                      refresh(hud(g));
                      setMenu('');
                    }} /> : results(g)
                  ) : (
                    <>
                      <h2>Paused</h2>
                      <p>
                        Move or drag to block. Release to drive. Flick sideways to aim or brush up for topspin. Move your
                        feet with WASD or your left thumb. Tilt with Q/E, flip with F and reset angles
                        with Shift.
                      </p>
                      {g.run && <p>Drag sideways before the toss or use the arrow keys to aim the white marker. Strike height changes how deep the ball lands.</p>}
                      <p>Space to toss, then Space again as the ball falls. Press Esc to pause.</p>
                      <button className="rl-primary" onClick={() => setMenu('')}>
                        Resume
                      </button>
                    </>
                  )}
                  {ui.canReplay && <button onClick={review}>Replay last point</button>}
                  <button onClick={restart}>{g.run ? 'New run' : menu === 'result' ? 'Play again' : 'Restart'}</button>
                  <button onClick={equipment}>My racket</button>
                </>
              )}
              <button onClick={exit}>Back to lobby</button>
            </div>
          </div>
        )
      )}
    </>
  );
}

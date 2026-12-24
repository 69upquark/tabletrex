import Link from 'next/link';
import { useEffect, useState, useRef } from 'react';
import { court } from './court';
import { Rally, clamp, dt, interpolate } from './simulation.mjs';
import { Invite } from './Lobby';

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
    rising: g.ball.vy > 0,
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
  const [g] = useState(() => new Rally(options));
  const [ui, refresh] = useState(() => hud(g));
  const [menu, setMenu] = useState(g.serveDrill ? 'lesson' : '');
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
      if (e.pointerType === 'touch' && e.clientX < innerWidth * 0.26) {
        c.pad = { id: e.pointerId, x: e.clientX, y: e.clientY };
        return;
      }
      c.press = { id: e.pointerId, x: e.clientX, y: e.clientY, at: performance.now() };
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
        t.x = e.clientX;
        t.y = e.clientY;
      }
      const scale = options.sensitivity * (e.pointerType === 'mouse' ? 1.8 : 3.1);
      if (e.buttons === 2) g.aim(dx * 0.2);
      else {
        c.x = clamp(c.x + (dx * scale) / innerWidth, -0.94, 0.94);
        c.y = clamp(c.y - (dy * scale * 0.42) / innerHeight, 0.055, 0.6);
      }
    } else if (c.press?.id === e.pointerId) {
      if (e.type === 'pointerup' && e.button === 0 && g.phase !== 'align')
        g.swing(clamp((performance.now() - c.press.at) / 260, 0.1, 1));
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
      <canvas
        ref={canvas}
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
          <div className="rl-score">
            <div>
              {g.drill ? title : 'You' + (ui.serve === 0 ? ' •' : '')}
              <b>{g.drill ? ui.score[0] + ' / 10' : ui.score[0]}</b>
            </div>
            <div>
              {g.drill ? 'Ball' : options.style + (ui.serve ? ' •' : '')}
              <b>{g.drill ? Math.min(10, ui.score[0] + ui.score[1] + Number(!isBreak)) : ui.score[1]}</b>
            </div>
            {!g.drill && options.best === 3 && <small>Games {ui.games.join(' – ')}</small>}
          </div>
          <button className="rl-pause" onClick={() => setMenu('pause')} aria-label="Pause">
            Ⅱ
          </button>
          <div className="rl-touch" aria-hidden="true">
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
          </div>
          <div className="rl-face">
            <button aria-label="Close face" onClick={() => g.tilt(-5)}>
              −
            </button>
            <button onClick={() => g.flip()}>
              {ui.face === 1 ? 'FH' : 'BH'} {ui.pitch}°
            </button>
            <button aria-label="Open face" onClick={() => g.tilt(5)}>
              +
            </button>
          </div>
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
                {ui.phase === 'serve' ? 'Toss · Space' : ui.rising ? 'Wait…' : 'Strike now'}
              </button>
            ) : ui.phase === 'align' ? (
              <button onClick={() => g.action()}>Resume feed</button>
            ) : null}
            {(ui.message || (!ui.hits && g.drill)) && (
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
          <div className="rl-analysis">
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
                    results(g)
                  ) : (
                    <>
                      <h2>Paused</h2>
                      <p>
                        Move or drag to block. Hold and release to drive. Drag up for topspin. Move your
                        feet with WASD or your left thumb. Tilt with Q/E, flip with F and reset angles
                        with Shift.
                      </p>
                      <p>Space to toss, then Space again as the ball falls. Press Esc to pause.</p>
                      <button className="rl-primary" onClick={() => setMenu('')}>
                        Resume
                      </button>
                    </>
                  )}
                  {ui.canReplay && <button onClick={review}>Replay last point</button>}
                  <button onClick={restart}>{menu === 'result' ? 'Play again' : 'Restart'}</button>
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

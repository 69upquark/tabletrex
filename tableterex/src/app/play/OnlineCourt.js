import MatchReactions from './MatchReactions';
import { onlinePoint } from './reactions.mjs';
import { useCourtMusic } from './useCourtMusic';
import { frameSound } from './courtSound.mjs';
import { useEffect, useRef, useState } from 'react';
import { court } from './court';
import { clamp, strokeDepth } from './simulation.mjs';
import { startStroke, trackStroke, strokePosition } from './strokes.mjs';
import { commitFlick, renderFrame, sendPosition, smoothCourt } from './onlineMotion.mjs';
import { pointReactions } from './motion.mjs';
import { courtSize, pointerX } from './courtSize.mjs';
import { classicBalls } from './classic.mjs';
import { combatFX } from './combatFX';
import BattleHud from './BattleHud';

export function displayFrame(frame, team, hand, input, me) {
  const { pads, turn, phase, t, server, left } = frame;
  const dir = team ? -1 : 1;
  const ball = { x: dir * frame.ball[0], y: frame.ball[1], z: dir * frame.ball[2] };
  const serving = phase === 'serve' || phase === 'toss';
  const toss = phase === 'toss' ? clamp(1 - left / 0.83, 0, 1) : 0;
  // Each team watches the player's end that is currently in rotation.
  const near = turn % 2 === team ? turn : (turn + 1) % pads.length;
  const far = turn % 2 !== team ? turn : (turn + 1) % pads.length;
  const ownServe = serving && server === near;
  const [, hit, swing] = pads[near];
  const drive = Math.max(0, 1 - Math.abs(t - Math.max(hit, swing) - 0.07) / 0.21);
  const contact = clamp((ball.z - 0.76) / 0.57, 0, 1);
  const rest = ownServe ? 1 - Math.min(1, toss * 1.4) : phase === 'break' ? 1 : 0;
  const player = {
    x: ownServe ? ball.x + (0.44 * hand - ball.x) * rest :
      rest ? 0.44 * hand : near === me ? input : pads[near][0],
    y: ownServe ? 0.135 * rest + ball.y * (1 - rest) :
      rest ? 0.135 : 0.23 + (Math.max(0.075, ball.y) - 0.23) * contact,
    z: ownServe ? 1.507 + 0.074 * rest : 1.405 + rest * 0.176 - 0.05 * drive,
    ready: ownServe ? Math.max(0, 1 - toss * 3) : 0, palmX: ball.x,
    lift: ownServe ? Math.sin(Math.PI * Math.min(1, toss * 3)) : 0,
    rest, drive, pitch: 0, yaw: 0, face: 1, turn: 1,
  };
  function opponent(i) {
    const active = i === far;
    const age = t - pads[i][1];
    const service = server === i && serving;
    // Give each opponent a stable shirt and a clear lane behind the hitter.
    const bench = i < 2 ? 1 : -1;
    const x = service ? ball.x : active ? -pads[i][0] : bench * 1.19;
    const reach = clamp((-ball.z - 0.6) / 0.75, 0, 1);
    return { x, stance: x, stride: 0, z: active ? -1.405 : -1.98, age,
      y: active ? 0.24 + (Math.max(0.07, ball.y) - 0.24) * reach : 0.18,
      prep: service ? toss : turn === i ? reach : 0,
      backhand: frame.combat ? frame.combat.faces[i] === 'BH' : x > 0, service };
  }
  const bot = opponent(1 - team);
  const reactions = phase === 'break' && frame.winner != null
    ? pointReactions(frame.winner === team ? 0 : 1, t - (1.6 - left)) : null;
  const state = { t, ball, player, bot, other: bot.age, predicted: !!frame.v,
    reactions,
    partner: pads.length === 4 ? opponent(3 - team) : null };
  const c = frame.combat;
  if (c) {
    const rotate = obj => obj && ({ ...obj, x: dir * obj.x, z: dir * obj.z });
    player.face = player.turn = c.faces[near] === 'BH' ? -1 : 1;
    const order = [team, 1 - team];
    state.combat = {
      tag: c.tag, fx: rotate(c.fx),
      armed: phase === 'serve' || phase === 'toss' ? c.pockets[frame.server % 2][c.loaded] : null,
      team: order.map(i => ({ ...c.team[i], pool: rotate(c.team[i].pool) })),
      shatter: c.result?.reason === 'Shatter' ? t - c.reactions[c.result.i]?.at : 2,
    };
    state.reactions = order.map(i => c.reactions[i] && ({
      ...c.reactions[i], side: dir * c.reactions[i].side,
    }));
  }
  return state;
}

export default function OnlineCourt({ room, stream, source, options, send, onLeave, onError }) {
  const canvas = useRef(null);
  const [hud, setHud] = useState(room.game);
  useCourtMusic(room.combat ? 'battle' : 'match', hud.phase === 'draft');
  const me = room.me, team = me % 2;
  const doubles = room.players.length === 4;
  const table = courtSize(doubles);
  const control = useRef({ x: 0 });
  function urgent(frame) {
    return frame.phase === 'live' && frame.turn === me && (team ? -1 : 1) * frame.ball[2] > .5;
  }
  const act = (gesture) => {
    const state = stream.current;
    if (state?.turn !== me) return;
    if (state.phase === 'serve') send({ type: 'serve' });
    if (state.phase === 'live') {
      const c = control.current;
      const now = performance.now();
      if (now - c.stroke?.at < 270) return;
      const kind = !gesture || gesture.tap ? (room.combat ? 'Smash' : 'Drive') : gesture.kind;
      const angle = gesture?.angle ?? (c.axis || 0) * .78;
      if (!send({ type: 'input', x: c.x, swing: true, kind, angle, hit: state.hits })) return;
      c.stroke = { at: now, angle, kind };
      c.lastSent = now;
      c.due = now + 20;
      c.sentX = c.x;
      return true;
    }
  };
  function move(e) {
    if (!e.isPrimary || (e.pointerType !== 'mouse' && !e.buttons && e.type !== 'pointerup')) return;
    const frame = stream.current;
    if (!frame || frame.phase === 'draft') return;
    const c = control.current;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = pointerX(rect, e.clientX, doubles, options.sensitivity);
    if (e.type === 'pointerdown') {
      const ballX = frame.ball[0] * (team ? -1 : 1);
      const aligned = urgent(frame) && Math.abs(x - ballX) < .15;
      c.press = startStroke(e, Math.min(rect.width,rect.height), aligned ? x : null);
    }
    const held = c.press?.id === e.pointerId;
    c.x = held ? strokePosition(c.press, x, e.timeStamp) : x;
    if (held) {
      const gesture = trackStroke(c.press,e);
      if (e.type === 'pointerup') {
        const fired = c.press.fired;
        c.press = null;
        if (!fired) act(gesture);
      } else if (!c.press.fired && urgent(frame) && commitFlick(frame, gesture, performance.now())) {
        c.press.fired = act(gesture);
      }
    }
    if (frame.phase === 'live') sendPosition(c, send, performance.now(), urgent(frame));
  }
  useEffect(() => {
    let view;
    try {
      view = court(canvas.current, { ...options, mode: 'match', style: 'Kai', doubles,
        classicBall: !room.combat && room.players.some(p => p?.classicBall),
        combatFX: room.combat ? combatFX : null }, source);
    } catch {
      onError('Court unavailable. Enable WebGL and reload.');
      return;
    }
    const keys = new Set();
    const down = e => {
      if (e.target.tagName === 'BUTTON' && e.target.matches(':focus-visible')) return;
      if (room.combat && e.code === 'KeyF' && !e.repeat) send({ type: 'flip' });
      if (e.code === 'Space') {
        e.preventDefault();
        if (!e.repeat) act();
      }
      keys.add(e.code);
    };
    const up = e => keys.delete(e.code);
    const clear = () => {
      keys.clear();
      control.current.press = null;
      control.current.axis = 0;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', clear);
    let id, prev = performance.now(), lastHud, state, lastFrame;
    const trail = [];
    const c = control.current;
    const impacts=frameSound(options.volume,team);
    function draw(now) {
      id = requestAnimationFrame(draw);
      const frame = stream.current;
      if (!frame) return;
      impacts(frame);
      const dt = clamp((now - prev) / 1000, 0, 0.1);
      prev = now;
      view.pace(dt);
      const axis = Number(keys.has('ArrowRight') || keys.has('KeyD')) -
        Number(keys.has('ArrowLeft') || keys.has('KeyA'));
      c.axis = axis;
      c.x = clamp(c.x + axis * dt * 1.45 * options.sensitivity * table.scale, -table.reach, table.reach);
      if (frame.phase !== 'draft') sendPosition(c, send, now, urgent(frame));
      if (frame !== lastFrame) {
        lastFrame = frame;
        const battle = frame.combat;
        const tag = [frame.turn, frame.hits, frame.phase, frame.phase === 'live' ? 0 : Math.ceil(frame.left),
          battle?.draft?.locked, battle?.faces, battle?.loaded, battle?.pockets[team], battle?.pot, battle?.tag,
          battle?.team.map(p => [p.hp, p.frost, p.mag, p.shield, p.poison])].join('/');
        if (tag !== lastHud) {
          setHud(frame);
          lastHud = tag;
        }
      }
      if (frame.phase === 'draft') {
        c.sentX = undefined;
        state = null;
        return;
      }
      const special = !room.combat && frame.hits <= 1 && room.players[frame.server]?.classicBall;
      const next = displayFrame(renderFrame(frame, now, special), team, options.hand, c.x, me);
      const local = frame.turn === me || (frame.turn + 1) % frame.pads.length === me;
      if (special) next.ball.classicBall = special;
      if (frame.phase !== 'live') c.stroke = null;
      if (local && c.stroke) {
        // Animate the release on the next paint. Don't replay the same
        // gesture when its delayed server timestamp comes back.
        const age = Math.max(0, (now - c.stroke.at) / 1000);
        if (age < .48) {
          const drive = strokeDepth(age + .027) / .153;
          next.player.drive = drive;
          next.player.z = 1.405 - .09 * drive;
          next.player.yaw = c.stroke.angle * 19 * drive;
          next.player.pitch = (c.stroke.kind === 'Push' ? 14 : c.stroke.kind === 'Loop' ? -16 : -7) * drive;
        } else c.stroke = null;
      }
      smoothCourt(next, state, dt, local && frame.phase === 'live');
      state = next;
      if (frame.phase !== 'live') trail.length = 0;
      else if (!trail.length || next.t - trail.at(-1).t >= .012) {
        trail.push({ t: next.t, ball: next.ball });
        if (trail.length > 9) trail.shift();
      }
      view.draw(next, false, trail);
    }
    id = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', clear);
      view.dispose();
    };
    // The room and assets stay fixed for the match. Frames flow through stream.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const yourTurn = hud.turn === me;
  const serve = hud.phase === 'serve';
  const label = i => room.players[i]?.name;
  const title = hud.phase === 'break' ?
    (hud.winner === null ? 'Let' : hud.winner === team ? 'Point won' : 'Point lost') :
    yourTurn ? (serve ? 'Your serve' : hud.phase === 'toss' ? 'Serving' : 'Your return') :
      label(hud.turn) + (serve ? ' serves' : ' to play');
  return (
    <>
      <MatchReactions options={options} team={team} players={room.players.map(p => p?.avatar)}
        winner={onlinePoint(hud)} />
      <canvas ref={canvas} aria-label="Online table tennis" onPointerMove={move}
        className={['serve', 'toss', 'live', 'break'].includes(hud.phase) ? 'rl-playing' : undefined}
        onContextMenu={e=>e.preventDefault()}
        onPointerDown={e => {
          if(e.button===2 && room.combat) send({type:'flip'});
          if(e.button!==0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          move(e);
        }}
        onPointerUp={e=>{if(e.button===0) move(e);}}
        onPointerCancel={() => { control.current.press = null; }}
        onLostPointerCapture={() => { control.current.press = null; }} />
      {hud.combat ? (
        <BattleHud room={room} hud={hud} send={send} act={act} onLeave={onLeave} />
      ) : <>
      <div className="rl-score">
        {[team, 1 - team].map(k => <div key={k}>
          <span>{doubles ? 'Team ' + (k ? 'B' : 'A') : k === team ? 'You' : label(k)}
            {k === hud.server % 2 && ' •'}</span><b>{hud.score[k]}</b>
        </div>)}
        <small>Room {room.code} · To {room.limit}</small>
        {hud.hits <= 1 && room.players[hud.server]?.classicBall &&
          <small>{classicBalls[room.players[hud.server].classicBall]?.name}</small>}
      </div>
      <button className="rl-pause" onClick={onLeave}>Leave</button>
      <div className="rl-cue" role="status">
        {serve && yourTurn ?
          <button className="rl-primary" onClick={e => { e.currentTarget.blur(); act(); }}>
            Serve · {Math.ceil(hud.left)}
          </button> :
          <span className={'rl-remaining' + (yourTurn ? ' active' : '')}>
            {title}{hud.phase === 'break' && hud.reason !== 'Let' && ' · ' + hud.reason}
          </span>}
        {doubles && <small>You · Team {team ? 'B' : 'A'} · Partner {label((me + 2) % 4)}</small>}
      </div>
      </>}
    </>
  );
}

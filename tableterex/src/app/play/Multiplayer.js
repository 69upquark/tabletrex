'use client';

import { useEffect, useRef, useState } from 'react';
import { Roster, Portrait } from './Roster';
import { loadClub } from './club';
import ClassicPicker from './ClassicPicker';
import MatchReactions from './MatchReactions';
import OnlineCourt from './OnlineCourt';
import { receivedFrame } from './onlineMotion.mjs';
import BallGallery from './BallGallery';

const valid = /^[A-HJ-NP-Z2-9]{6}$/;
function read(key) {
  try { return sessionStorage.getItem(key) || ''; } catch { return ''; }
}
function save(key, value) {
  try { sessionStorage.setItem(key, value); } catch {}
}
function inviteCode() {
  return location.hash.match(/^#room=([a-z0-9]{6})$/i)?.[1].toUpperCase() || '';
}

export default function Multiplayer({ options, exit, pick }) {
  const [name, rename] = useState(() => read('rl-alias'));
  const [code, edit] = useState(inviteCode);
  const [mode, setMode] = useState('combat');
  const [classicBall, selectBall] = useState(null);
  const [gallery, browse] = useState(false);
  const [joining, setJoining] = useState(() => !!inviteCode());
  const [size, seats] = useState(2);
  const [limit, points] = useState(5);
  const [room, update] = useState(null);
  const [status, report] = useState('');
  const [error, fail] = useState('');
  const [copied, copiedLink] = useState(false);
  const [assets, loaded] = useState(null);
  const [confirm, ask] = useState(false);
  const socket = useRef(null);
  const stream = useRef(null);
  const retry = useRef(null);
  const send = message => {
    const ws = socket.current;
    if (ws?.readyState !== 1) return false;
    // Coalesce stale movement on a congested socket. Always send actions.
    if (message.type === 'input' && !message.swing && ws.bufferedAmount > 256) return false;
    ws.send(JSON.stringify(message));
    return true;
  };

  function disconnect() {
    clearTimeout(retry.current);
    const ws = socket.current;
    socket.current = null;
    ws?.close();
  }

  function leave() {
    send({ type: 'leave' });
    save('rl-seat-' + room.code, '');
    disconnect();
    history.replaceState(history.state, '', '/play#multiplayer');
    update(null);
    report('');
    edit('');
    ask(false);
    fail('');
    copiedLink(false);
  }

  function connect(join, token = crypto.randomUUID(), attempt = 0) {
    disconnect();
    fail('');
    report(attempt ? 'Reconnecting…' : join ? 'Joining room…' : 'Creating room…');
    save('rl-alias', name.trim());
    const path = join ? 'join/' + join : 'create/' + size + '/' + (mode === 'normal' ? limit : mode);
    const url = new URL('/rally-live/' + path, location.href);
    url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(url);
    socket.current = ws;
    let current = join;
    let joined = false;
    let seen = Date.now(), probe, latency = 0;
    function ping() {
      probe = performance.now();
      send({ type: 'ping' });
    }
    const timer = setInterval(() => {
      if (Date.now() - seen > (joined ? 23000 : 9000)) ws.close();
      else if (joined && socket.current === ws) ping();
    }, 5000);
    ws.onopen = () => {
      if (socket.current === ws) send({ type: 'join', name: name.trim(), avatar: options.player, token, motion: 1 });
    };
    ws.onmessage = e => {
      if (socket.current !== ws) return;
      seen = Date.now();
      const data = JSON.parse(e.data);
      if (data.type === 'pong' && probe != null) {
        const sample = (performance.now() - probe) / 2;
        probe = null;
        // Follow lower delays immediately. A single slow echo should never
        // jump the ball forwards, especially after a background tab resumes.
        if (sample < 500) latency = !latency || sample < latency ? sample : .85 * latency + .15 * sample;
      } else if (data.type === 'error') {
        fail(data.error);
        if (current) edit(current);
        report('');
        update(null);
        disconnect();
      } else if (data.type === 'room') {
        if (!joined) {
          joined = true;
          ping();
          current = data.code;
          if (data.players[data.me]?.classicBall) selectBall(data.players[data.me].classicBall);
          save('rl-seat-' + current, token);
          history.replaceState(history.state, '', '/play#room=' + current);
          report('');
        }
        if (!data.game) ask(false);
        stream.current = data.game;
        update(data);
      } else if (data.type === 'frame' || Array.isArray(data)) {
        stream.current = receivedFrame(stream.current, data, performance.now(), latency);
      }
    };
    ws.onclose = () => {
      clearInterval(timer);
      if (socket.current !== ws) return;
      const n = joined ? 0 : attempt;
      if (current && (joined || attempt) && n < 6) {
        report('Reconnecting…');
        retry.current = setTimeout(() => connect(current, token, n + 1), Math.min(3500, 500 * 2 ** n));
      } else {
        update(null);
        report('');
        if (current) edit(current);
        fail('Could not connect. Check your network and try again.');
      }
    };
  }

  useEffect(() => {
    // Delay reattachment until after React has finished mounting the screen.
    const timer = setTimeout(() => {
      const id = inviteCode();
      const seat = read('rl-seat-' + id);
      if (valid.test(id) && seat) connect(id, seat, 1);
    }, 0);
    return () => {
      clearTimeout(timer);
      disconnect();
    };
    // Only the initial invite can restore a seat. Later joins are explicit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const game = room?.game;
  const playing = game && game.phase !== 'done';
  const team = room && room.me % 2;
  const me = room?.players[room.me];
  const players = room?.players || [];
  const opponent = players[1 - team]?.avatar || 'Kai';
  const second = players[3 - team]?.avatar;
  const player = me?.avatar || options.player;
  const codeId = room?.code;
  const lineup = [codeId, player, opponent, second].join('/');
  const source = assets?.lineup === lineup ? assets.source : null;
  useEffect(() => {
    if (!codeId) return;
    let active = true;
    loadClub(opponent, player, second).then(data => {
      if (active && data) loaded({ lineup, source: data });
      else if (active) fail('Court unavailable. Reload to retry.');
    }).catch(() => { if (active) fail('Could not load players. Reload to retry.'); });
    return () => { active = false; };
  }, [codeId, player, opponent, second, lineup]);
  const waiting = players.filter(p => p && !p.online);
  const full = room && players.every(p => p?.online);
  const ready = full && players.every(p => p.ready);
  const url = room && location.origin + '/play#room=' + room.code;
  const playersOnline = players.filter(p => p?.online).length;
  const canSwitch = !game && players.length === 4 && players.some((p, i) => !p && i % 2 !== team);
  if (playing) return (
    <div className="rl-game rl-live">
      {source && <OnlineCourt key={room.code} source={source} room={room} stream={stream}
        options={{ ...options, player }} send={send} onLeave={() => ask(true)} onError={fail} />}
      {(status || waiting.length || confirm || !source || error) ? (
        <div className="rl-cover">
          <section className="rl-stack rl-panel">
            <small>Room {room.code}</small>
            <h2>{confirm ? 'Leave match?' : error || status || (!source ? 'Opening court…' : 'Match paused')}</h2>
            {confirm ? <p>Everyone will return to the room.</p> :
              waiting.length > 0 && <p>Waiting for {waiting.map(p => p.name).join(', ')} to reconnect.</p>}
            {confirm && <button className="rl-primary" onClick={() => ask(false)}>Keep playing</button>}
            <button onClick={leave}>Leave room</button>
          </section>
        </div>
      ) : null}
    </div>
  );

  return (
    <div className="rl-online-wrap">
      {game?.phase === 'done' && <MatchReactions options={options} team={team}
        players={players.map(p => p?.avatar)} winner={game.winner} final />}
      {gallery && !room && <BallGallery close={() => browse(false)} />}
      <section className="rl-panel rl-stack rl-rooms">
        <header>
          <button onClick={room ? leave : exit}>← {room ? 'Leave room' : 'Lobby'}</button>
          <small>Rally Lab / Online</small>
        </header>
        {!room ? (
          <>
            <h2>Multiplayer</h2>
            <div className="rl-segments" role="group" aria-label="Room">
              <button aria-pressed={!joining} onClick={() => { setJoining(false); fail(''); }}>Host a game</button>
              <button aria-pressed={joining} onClick={() => { setJoining(true); fail(''); }}>Join by code</button>
            </div>
            <Roster label="Your player" value={options.player} choose={pick} />
            <label>Player name
              <input value={name} maxLength={18} autoComplete="nickname" placeholder="Guest"
                onChange={e => rename(e.target.value)} />
            </label>
            {!joining ? <>
              <div className="rl-choice">
                <small>Game mode</small>
                <div className="rl-segments" role="group" aria-label="Game mode">
                  {Object.entries({ combat: 'Roguelike Combat', normal: 'Classic' }).map(([key, text]) => (
                    <button key={key} aria-pressed={mode === key}
                      onClick={() => setMode(key)}>{text}</button>
                  ))}
                </div>
              </div>
              <div className="rl-choice-row">
                <div className="rl-choice">
                  <small>Format</small>
                  <div className="rl-segments" role="group" aria-label="Format">
                    {[2, 4].map(n => <button key={n} aria-pressed={size === n}
                      onClick={() => seats(n)}>{n === 2 ? '1v1' : '2v2'}</button>)}
                  </div>
                </div>
                {mode === 'combat' && <button onClick={() => browse(true)}>Ball gallery</button>}
                {mode === 'normal' && <div className="rl-choice">
                  <small>First to</small>
                  <div className="rl-segments" role="group" aria-label="Points">
                    {[5, 11].map(n => <button key={n} aria-pressed={limit === n}
                      onClick={() => points(n)}>{n}</button>)}
                  </div>
                </div>}
              </div>
              <p>{mode === 'combat' ? 'Roguelike Combat · Draft upgrades and knock out your rivals twice to win.' :
                'Classic · Fuse a serve ball before readying up. Win by two.'} {size === 4 && 'Partners take turns on a wider table.'}</p>
              <button disabled={!!status} className="rl-primary" onClick={() => connect('')}>Create room</button>
            </> :
            <form className="rl-room-join" onSubmit={e => {
              e.preventDefault();
              if (!valid.test(code)) return fail('Enter the six characters on the host’s screen.');
              connect(code, read('rl-seat-' + code) || crypto.randomUUID());
            }}>
              <label>{inviteCode() ? 'Your invitation' : 'Have a room code?'}
                <input aria-label="Room code" maxLength={6} placeholder="ABC234" autoComplete="off"
                  value={code} onChange={e => edit(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} />
              </label>
              <button disabled={!!status} className={code.length === 6 ? 'rl-primary' : ''}>Join room</button>
            </form>}
          </>
        ) : (
          <>
            <small>{players.length / 2}v{players.length / 2} · {room.combat ? 'Roguelike Combat · Best of three' :
              'Classic · First to ' + room.limit + ' · Win by two'}</small>
            {game ? (
              <h2>{game.winner === null ? 'Draw' : game.winner === team ? 'You win' : 'You lose'} <em>{game.score[team]} – {game.score[1-team]}</em></h2>
            ) : (
              <>
                <div className="rl-room-code">
                  <div><small>Room code</small><strong>{room.code}</strong></div>
                  <button onClick={async () => {
                    try { await navigator.clipboard.writeText(url); copiedLink(true); }
                    catch { window.prompt('Copy invite link', url); }
                  }}>{copied ? 'Copied ✓' : 'Copy link'}</button>
                  <a className="rl-btn" data-game-invite="" href={'https://wa.me/?text=' +
                    encodeURIComponent('Join my Rally Lab room ' + room.code + ' ' + url)}
                    target="_blank" rel="noreferrer">WhatsApp ↗</a>
                </div>
              </>
            )}
            <div className="rl-pair">
              {[0, 1].map(side => (
                <div key={side} className={'rl-team' + (team === side ? ' mine' : '')}>
                  <small>Team {side ? 'B' : 'A'}</small>
                  {players.map((p, i) => i % 2 === side && (
                    <div key={i}>
                      {p && <Portrait name={p.avatar} size={44} />}
                      <strong>{p ? p.name + (room.me === i ? ' (you)' : '') : 'Open seat'}</strong>
                      <span className={p?.online && p.ready ? 'ready' : ''}>
                        {p ? (p.avatar || 'Kai') + ' · ' + (p.host ? 'Host · ' : '') + (!p.online ? 'Reconnecting' : p.ready ? 'Ready' : 'Waiting') : 'Invite a friend'}
                      </span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
            {me.host && full && !game && players.length === 4 && (
              <label>Your doubles partner
                <select value={(room.me + 2) % 4}
                  onChange={e => send({ type: 'partner', seat: Number(e.target.value) })}>
                  {players.map((p, i) => i !== room.me && (
                    <option key={i} value={i}>{p.name} · Seat {i + 1}</option>
                  ))}
                </select>
              </label>
            )}
            {canSwitch && <button onClick={() => send({ type: 'switch' })}>Switch team</button>}
            <p role="status">{!full ? playersOnline + ' / ' + players.length + ' connected · Waiting for players' :
              ready ? (me.host ? 'Everyone is ready.' : 'Waiting for the host to start.') : 'Everyone must be ready to start.'}</p>
            {room.combat ? <p>Draft an upgrade each round. Hold steady to block. Tap to smash, flick sideways to aim, up diagonally to loop or down to push. F flips. {players.length === 4 && 'Share 75 HP and alternate hits with your partner.'}</p> :
              <p>Tap or press Space to serve or drive. Flick left or right to aim, up to smash or down to push.
              {players.length === 4 && ' Partners take turns. Serve goes diagonally right to right.'}</p>}
            {!room.combat && <ClassicPicker online disabled={me.ready} value={me.ready ? me.classicBall : classicBall}
              onChange={selectBall} />}
            <div className="rl-pair">
              <button aria-pressed={me.ready} disabled={!!status || !source} onClick={() => send({ type: 'ready', ready: !me.ready, classicBall: room.combat ? null : classicBall })}>
                {!source ? 'Loading court…' : me.ready ? 'Ready ✓' : game ? 'Ready again' : 'Ready'}
              </button>
              {me.host && <button className="rl-primary" disabled={!!status || !ready}
                onClick={() => send({ type: 'start' })}>{game ? 'Rematch' : 'Start match'}</button>}
            </div>
          </>
        )}
        {status && <p role="status">{status}</p>}
        {error && <p role="alert">{error}</p>}
      </section>
    </div>
  );
}

'use client';
import { sendTelemetry } from '@/utils/analytics';
import ClassicPicker from './ClassicPicker';
import { targetGoals } from './simulation.mjs';
import { enableSound } from './courtSound.mjs';
import { useState, useEffect, useMemo, useRef } from 'react';
import { music, musicLevels, defaultMusic, savedMusic } from './music.mjs';
import { Roster, roster, tactics } from './Roster';
import Link from 'next/link';
import Image from 'next/image';
import dynamic from 'next/dynamic';

const loading = () => (
  <div className="rl-cover" role="status">
    Opening the court…
  </div>
);
function withClub(load) {
  return dynamic(
    async () => {
      const [screen, assets] = await Promise.all([load(), import('./club')]);
      const source = await assets.loadClub();
      const Screen = screen.default;
      return function CourtScreen(props) {
        return <Screen {...props} source={source} />;
      };
    },
    { ssr: false, loading },
  );
}
const Combat = dynamic(() => import('./Combat'), { ssr: false, loading });
const Multiplayer = dynamic(() => import('./Multiplayer'), { ssr: false, loading });
const Game = dynamic(() => import('./PlayerMatch'), { ssr: false, loading });
const PlayerPreview = dynamic(() => import('./PlayerPreview'), { ssr: false });
const Gear = withClub(() => import('./Gear'));
const defaults = {
  style: 'Kai',
  opponent: 'Kai',
  player: 'Mira',
  level: 0,
  limit: 5,
  best: 1,
  feed: 'Flat',
  placement: 0,
  interval: 1.6,
  hand: 1,
  sensitivity: 1,
  volume: .55,
  reactions: 'voice',
  contrast: false,
  red: true,
};
const icons = {
  music: 'M9 18V5l11-2v13M9 18a3 2.6 0 1 1-6 0 3 2.6 0 1 1 6 0M20 16a3 2.6 0 1 1-6 0 3 2.6 0 1 1 6 0M9 9l11-2',
  muted: 'M3 3l18 18M9 18v-5m0-8 11-2v12M9 18a3 2.6 0 1 1-6 0 3 2.6 0 1 1 6 0M18 19q-5 0-4-4',
  combat: 'M3 3l4 1 13 16m-5-2 4-4m-3-9 5-2-1 5-5 5m-5 2-6 6m1-8 6 6M3 3l1 5 6 5',
  lesson: 'M2 7l10-5 10 5-10 5L2 7ZM6 10v6q6 6 12 0v-6m4-2v9',
  target: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM12 10v4m-2-2h4',
  bot: 'M6 4L20 12 6 20Z',
  invite:
    'M2 20v-2a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v2H2ZM8 3a4 4 0 1 0 .01 8A4 4 0 0 0 8 3M15 4a4 4 0 0 1 0 7m2 3a5 5 0 0 1 5 5h-5',
  practice:
    'M12 3a9 9 0 1 0 .01 18A9 9 0 0 0 12 3M12 8a4 4 0 1 0 .01 8A4 4 0 0 0 12 8M12 1v4m0 14v4M1 12h4m14 0h4',
  gear: 'M4 5c5-6 17-2 13 7l-3 3 6 5-2 2-6-6-3 1C3 17 0 10 4 5Zm1 9L15 4M20 4a1.5 1.5 0 1 0 .01 3A1.5 1.5 0 0 0 20 4',
  settings: 'M3 6h7m5 0h6M3 18h3m5 0h10M3 12h11m5 0h2M13 4v4m3 2v4m-8 2v4',
};
export function Icon({ name }) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill={name === 'bot' ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={icons[name]} />
    </svg>
  );
}
export function Invite({ seed, score }) {
  const [label, setLabel] = useState('Copy challenge link');
  const url = 'https://tabletrex.in/play#drill=' + seed + (score == null ? '' : '-' + score);
  return (
    <>
      <button
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            setLabel('Link copied ✓');
          } catch {
            window.prompt('Copy your challenge link', url);
          }
        }}
      >
        {label}
      </button>
      <a
        data-game-invite=""
        className="rl-btn"
        href={
          'https://wa.me/?text=' + encodeURIComponent('Play my ten-ball TableTrex challenge! ' + url)
        }
        target="_blank"
        rel="noreferrer"
      >
        Share via WhatsApp ↗
      </a>
    </>
  );
}
export default function Lobby() {
  const [ready, setReady] = useState(false);
  const [screen, show] = useState('home');
  const online = () => {
    history.replaceState(history.state, '', '/play#multiplayer');
    show('online');
  };
  const [options, setOptions] = useState(defaults);
  const [gear, setGear] = useState(null);
  // Toggling music must keep the same options object for running sessions.
  const courtOptions = useMemo(() => ({ ...options, red: gear?.red !== false }), [options, gear]);
  const [level, setLevel] = useState(defaultMusic);
  const lastMusic = useRef(defaultMusic);
  function toggleMusic() {
    enableSound();
    const restore = lastMusic.current;
    setLevel(prev => prev ? 0 : restore);
  }
  useEffect(() => {
    if (!ready) return;
    if (level) lastMusic.current = level;
    music.volume(level);
    try { localStorage.setItem('rl-music', JSON.stringify(level)); } catch {}
  }, [level, ready]);
  useEffect(() => {
    const visibility = () => music.visibility(document.hidden);
    const hide = () => music.visibility(true);
    function shortcut(e) {
      if (e.code !== 'KeyM' || e.repeat || e.metaKey || e.ctrlKey || e.altKey ||
        e.target.isContentEditable || e.target.closest?.('input, textarea, select')) return;
      toggleMusic();
    }
    visibility();
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('pagehide', hide);
    window.addEventListener('pageshow', visibility);
    window.addEventListener('keydown', shortcut);
    return () => {
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('pagehide', hide);
      window.removeEventListener('pageshow', visibility);
      window.removeEventListener('keydown', shortcut);
      music.dispose();
    };
  }, []);
  const [classicBall, selectBall] = useState(null);
  const matchOptions = useMemo(() => options.mode === 'match'
    ? { ...options, classicBall } : options, [options, classicBall]);
  const [round, setRound] = useState(0);
  const [challenge, setChallenge] = useState({ seed: 42 });
  const update = (patch) => setOptions((prev) => ({ ...prev, ...patch }));
  function pick(player) {
    update({ player });
    try { localStorage.setItem('rl-player', player); } catch {}
  }
  const playerChoices = <Roster label="Your player" value={options.player} choose={pick} />;
  const opponents = <Roster label="Opponent" value={options.opponent}
    choose={opponent => update({ opponent, style: tactics[opponent] })} />;
  function save(setup) {
    setGear(setup);
    try {
      localStorage.setItem('rl-gear', JSON.stringify(setup));
    } catch {}
  }
  function start(mode, setup = gear, guided = false) {
    sendTelemetry({ event_type: 'game_start', path: '/play', meta: { mode } });
    update({
      ...(mode === 'challenge' ? challenge : { seed: 1 + Math.floor(Math.random() * 999999) }),
      mode,
      guided,
      red: setup?.red !== false,
    });
    setRound((n) => n + 1);
    show('game');
  }
  useEffect(() => {
    function init() {
      setReady(true);
      try {
        const player = localStorage.getItem('rl-player');
        if (roster.includes(player)) update({ player });
        const stored = JSON.parse(localStorage.getItem('rl-gear'));
        if (
          stored?.items?.length === 3 &&
          stored.items.every((i) => typeof i.id === 'string' && typeof i.name === 'string')
        )
          setGear(stored);
        const prefs = JSON.parse(localStorage.getItem('rl-settings'));
        setLevel(savedMusic(Number.parseFloat(localStorage.getItem('rl-music')), prefs?.volume));
        if (prefs && [1, -1].includes(prefs.hand) && [0.65, 1, 1.45].includes(prefs.sensitivity))
          update({ hand: prefs.hand, sensitivity: prefs.sensitivity, contrast: !!prefs.contrast,
            reactions: ['off','emoji','voice'].includes(prefs.reactions) ? prefs.reactions : 'voice',
            volume: [0,.3,.55,1].includes(prefs.volume) ? prefs.volume : .55 });
      } catch {}
      const link = location.hash.match(/^#drill=(\d{1,9})(?:-(10|[0-9]))?$/);
      if (location.hash === '#combat' || location.hash === '#rogue') {
        if (location.hash === '#rogue') history.replaceState(history.state, '', '/play#combat');
        show('combat');
      } else if (/^#(?:room=|multiplayer$)/i.test(location.hash)) show('online');
      else if (link) {
        setChallenge({ seed: +link[1] || 42, target: link[2] === undefined ? null : +link[2] });
        show('invite');
      } else if (new URLSearchParams(location.search).has('sku')) show('gear');
    }
    init();
  }, []);
  useEffect(() => {
    function key(e) {
      if (e.key === 'Escape' && !['game','online','combat'].includes(screen)) show('home');
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [screen]);
  const choose = (title, key, values, labels = values) => (
    <label>
      {title}
      <select value={options[key]} onChange={(e) => update({ [key]: values[e.target.selectedIndex] })}>
        {values.map((x, i) => (
          <option key={String(x)} value={x}>
            {labels[i]}
          </option>
        ))}
      </select>
    </label>
  );
  const combat = () => {
    sendTelemetry({ event_type: 'game_start', path: '/play', meta: { mode: 'combat' } });
    history.replaceState(history.state, '', '/play#combat');
    show('combat');
  };
  const home = () => {
    history.replaceState(history.state, '', '/play');
    show('home');
  };
  return (
    <main className={'rl rl-' + screen} onPointerDownCapture={enableSound}
      onKeyDownCapture={enableSound} onClickCapture={enableSound}>
      {screen === 'combat' ? <Combat options={options} pick={pick} exit={home} friends={online} /> : screen === 'online' ? (
        <Multiplayer pick={pick} options={courtOptions} exit={home} />
      ) : screen === 'game' ? (
        <Game
          key={round}
          options={matchOptions}
          exit={home}
          restart={() => setRound((n) => n + 1)}
          equipment={() => show('gear')}
        />
      ) : screen === 'gear' ? (
        <Gear saved={gear} save={save} exit={home} play={(setup) => start('practice', setup)} />
      ) : screen === 'home' ? (
        <div className="arena" aria-busy={!ready}>
          <header>
            <div className="arena-brand">
              <Image src="/images/tableterex-logo.webp" width={792} height={458}
                alt="" draggable={false} loading="eager" unoptimized />
              <span>TABLETRE<span>X</span></span>
            </div>
            <Link href="/" prefetch={false}>Store ↗</Link>
            <button disabled={!ready} aria-label="Music" aria-pressed={!!level} aria-keyshortcuts="M"
              title={level ? 'Mute music (M)' : 'Play music (M)'} onClick={toggleMusic}>
              <Icon name={level ? 'music' : 'muted'} />
            </button>
            <button disabled={!ready} onClick={() => show('settings')} aria-label="Settings"><Icon name="settings" /></button>
          </header>
          <div className="arena-main">
            <div className="arena-menu">
              <h1>RALLY <span>LAB</span></h1>
              <nav aria-label="Game modes">
                {[
                  ['combat', 'Roguelike Combat', 'Road to Legend', combat],
                  ['invite', 'Multiplayer', '1v1  /  2v2', () => {
                    sendTelemetry({ event_type: 'game_start', path: '/play', meta: { mode: 'online' } });
                    online();
                  }],
                  ['bot', 'Classic', 'Quick match vs bot', () => show('bot')],
                ].map(([icon, name, detail, action]) =>
                  <button key={name} className={'mode-' + icon} disabled={!ready} onClick={action} aria-label={name}>
                    <Icon name={icon} /><strong>{name}</strong><small>{detail}</small><i aria-hidden />
                  </button>
                )}
              </nav>
            </div>
            <div className="arena-player">
              <div className="arena-hero">
                <div className="arena-mark" />
                {ready && <PlayerPreview name={options.player} showcase />}
              </div>
              <div className="arena-team">
                <button className="arena-name" onClick={() => show('player')} disabled={!ready}>
                  <strong>{options.player}</strong><span>Change ↗</span>
                </button>
                {playerChoices}
              </div>
            </div>
          </div>
          <footer>
            {[
              ['practice', 'Practice', () => start('practice', gear, true)],
              ['target', 'Target run', () => show('run')],
              ['lesson', 'Training', () => show('training')],
              ['gear', 'My racket', () => show('gear')],
            ].map(([icon, name, action]) =>
              <button key={name} disabled={!ready} onClick={action}><Icon name={icon} />{name}</button>
            )}
          </footer>
        </div>
      ) : (
        <>
          <div className="rl-top">
            <button onClick={home}>← &nbsp; Lobby</button>
            <button disabled={!ready} onClick={() => show('settings')} aria-label="Settings">
              <Icon name="settings" />
            </button>
          </div>
          <section className="rl-rail">
              <div className="rl-panel rl-stack">
                <small>TableTrex &nbsp; / &nbsp; {screen === 'bot' ? 'Classic' : 'Rally Lab'}</small>
                {screen === 'player' && (
                  <>
                    <h2>Choose your player</h2>
                    <PlayerPreview name={options.player} />
                    {playerChoices}
                    <button className="rl-primary" onClick={home}>Play as {options.player}</button>
                  </>
                )}
                {screen === 'bot' && (
                  <>
                    <h2>{options.player} <em>vs</em> {options.opponent}</h2>
                    {playerChoices}
                    {opponents}
                    <div className="rl-pair">
                    {choose('Playing style', 'style', ['Kai','Mira','Dev','Noor'],
                      ['All-round', 'Close blocker', 'Attacker', 'Deep defender'])}
                    {choose('Difficulty', 'level', [0, 1, 2], ['Learn', 'Club', 'Advanced'])}
                    {choose('Points', 'limit', [5, 11], ['Quick game · 5', 'Full game · 11'])}
                    {choose('Format', 'best', [1, 3], ['Single game', 'Best of three'])}
                    </div>
                    <ClassicPicker value={classicBall} onChange={selectBall} />
                    <button className="rl-primary" onClick={() => start('match')}>
                      Start match →
                    </button>
                  </>
                )}
                {screen === 'run' && (
                  <>
                    <small>Arcade · 5 floors</small>
                    <h2>Target run</h2>
                    {playerChoices}
                    {opponents}
                    <p>Three serves to reach {targetGoals[0]} points on floor one. Land a return for 10, hit a gold ring for 30 extra and win a rally for 20. Every third return adds 10.</p>
                    <p>Drag sideways or use the arrow keys to aim the white marker before you toss. Strike as the ball falls.</p>
                    <p>Goals rise to {targetGoals.at(-1)}. Pick a reward after each floor. Miss the goal and lose one of two lives.</p>
                    <button className="rl-primary" onClick={() => {
                      update({ level: 0 });
                      start('run');
                    }}>Start run →</button>
                  </>
                )}
                {screen === 'invite' && (
                  <>
                    <h2>Friend challenge</h2>
                    {playerChoices}
                    <p>
                      Return ten balls. Share the link to play the same sequence on separate devices,
                      each in your own time.
                    </p>
                    {challenge.target != null && (
                      <strong>Friend’s score &nbsp; {challenge.target} / 10</strong>
                    )}
                    <Invite seed={challenge.seed} />
                    <button className="rl-primary" onClick={() => start('challenge')}>
                      Play challenge →
                    </button>
                  </>
                )}
                {screen === 'training' && (
                  <>
                    <h2>Training</h2>
                    {playerChoices}
                    <button onClick={() => {
                      setChallenge({ seed: Math.floor(Math.random() * 999999) + 1 });
                      show('invite');
                    }}>Friend challenge · 10 balls</button>
                    {choose('Feed', 'feed', ['Flat', 'Topspin', 'Backspin'])}
                    {choose(
                      'Placement',
                      'placement',
                      [0, 0.38, -0.38],
                      ['Middle', 'Forehand', 'Backhand'],
                    )}
                    {choose('Interval', 'interval', [1, 1.6, 3], ['Fast', 'Normal', 'Slow'])}
                    <button className="rl-primary" onClick={() => start('practice')}>
                      Start ten feeds →
                    </button>
                    <button onClick={() => start('serve')}>Serve tutorial</button>
                  </>
                )}
                {screen === 'settings' && (
                  <>
                    <h2>Controls &amp; audio</h2>
                    {choose('Hand', 'hand', [1, -1], ['Right', 'Left'])}
                    {choose('Sensitivity', 'sensitivity', [0.65, 1, 1.45], ['Low', 'Normal', 'High'])}
                    {choose('Ball size', 'contrast', [false, true], ['Standard', 'Large'])}
                    {choose('Reactions', 'reactions', ['voice','emoji','off'], ['Voice + emoji','Emoji only','Off'])}
                    {choose('Court sounds', 'volume', [0,.3,.55,1], ['Off','Quiet','Normal','Loud'])}
                    <label>
                      Music · M
                      <select aria-label="Music volume" value={level} onChange={e => setLevel(Number(e.target.value))}>
                        {musicLevels.map((v, i) => <option key={v} value={v}>{['Off','Quiet','Normal','Loud'][i]}</option>)}
                      </select>
                    </label>
                    <p>
                      Drag to block. Release to drive. Brush up for topspin.
                      WASD moves, Q/E tilts, right-click or F flips, Space serves.
                      In Road to Legend, Q cycles shots and left-click arms a charged return.
                    </p>
                    <button
                      className="rl-primary"
                      onClick={() => {
                        const { hand, sensitivity, contrast, volume, reactions } = options;
                        try {
                          localStorage.setItem(
                            'rl-settings',
                            JSON.stringify({ hand, sensitivity, contrast, volume, reactions }),
                          );
                        } catch {}
                        home();
                      }}
                    >
                      Save settings
                    </button>
                    <button onClick={() => { setLevel(defaultMusic); setOptions(defaults); pick(defaults.player); }}>Reset defaults</button>
                  </>
                )}
              </div>
          </section>
        </>
      )}
    </main>
  );
}

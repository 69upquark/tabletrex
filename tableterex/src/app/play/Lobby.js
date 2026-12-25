'use client';
import { useState, useEffect } from 'react';
import { Portrait, Roster, roster, tactics } from './Roster';
import Link from 'next/link';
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
const RogueCourt = dynamic(() => import('./RogueCourt'), { ssr: false, loading });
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
  contrast: false,
  red: true,
};
const icons = {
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
  const [options, setOptions] = useState(defaults);
  const [gear, setGear] = useState(null);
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
        if (prefs && [1, -1].includes(prefs.hand) && [0.65, 1, 1.45].includes(prefs.sensitivity))
          update({ hand: prefs.hand, sensitivity: prefs.sensitivity, contrast: !!prefs.contrast });
      } catch {}
      const link = location.hash.match(/^#drill=(\d{1,9})(?:-(10|[0-9]))?$/);
      if (location.hash === '#combat') show('combat');
      if (location.hash === '#rogue') show('rogue');
      else if (/^#(?:room=|multiplayer$)/i.test(location.hash)) show('online');
      else if (link) {
        setChallenge({ seed: +link[1] || 42, target: link[2] === undefined ? null : +link[2] });
        show('invite');
      } else if (new URLSearchParams(location.search).has('sku')) show('gear');
    }
    init();
  }, []);
  useEffect(() => {
    function key(e) {
      if (e.key === 'Escape' && screen !== 'game' && screen !== 'online' && screen !== 'duel' && screen !== 'rogue' && screen !== 'combat') show('home');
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
  const rogue = () => {
    history.replaceState(history.state, '', '/play#rogue');
    show('rogue');
  };
  const home = () => {
    history.replaceState(history.state, '', '/play');
    show('home');
  };
  return (
    <main className={'rl rl-' + screen}>
      {screen === 'combat' ? <Combat options={options} pick={pick} exit={home} /> : screen === 'rogue' ? (
        <RogueCourt options={{...options, red:gear?.red!==false}} pick={pick} exit={home} friends={() => {
          history.replaceState(history.state, '', '/play#multiplayer');
          show('duel');
        }} />
      ) : screen === 'online' || screen === 'duel' ? (
        <Multiplayer rogueDefault={screen==='duel'} pick={pick} options={{ ...options, red: gear?.red !== false }} exit={home} />
      ) : screen === 'game' ? (
        <Game
          key={round}
          options={options}
          exit={home}
          restart={() => setRound((n) => n + 1)}
          equipment={() => show('gear')}
        />
      ) : screen === 'gear' ? (
        <Gear saved={gear} save={save} exit={home} play={(setup) => start('practice', setup)} />
      ) : (
        <>
          <div className="rl-top">
            {screen === 'home' ? (
              <Link href="/" prefetch={false}>
                ← &nbsp; Store
              </Link>
            ) : (
              <button onClick={home}>← &nbsp; Lobby</button>
            )}
            {screen === 'home' && (
              <button className="rl-profile" disabled={!ready} onClick={() => show('player')}>
                <Portrait name={options.player} size={42} /> {options.player} · Change
              </button>
            )}
            <button disabled={!ready} onClick={() => show('settings')} aria-label="Settings">
              <Icon name="settings" />
            </button>
          </div>
          <section className="rl-rail">
            {screen === 'home' ? (
              <>
                <h1>
                  TABLETRE<span>X</span>
                  <small>RALLY LAB</small>
                </h1>
                <div className="rl-stack" aria-busy={!ready}>
                  <button disabled={!ready} className="rl-primary" onClick={() => show('bot')}>
                    <Icon name="bot" />
                    Play bot
                  </button>
                  <button disabled={!ready} aria-label="Multiplayer" onClick={() => {
                    history.replaceState(history.state, '', '/play#multiplayer');
                    show('online');
                  }}>
                    <Icon name="invite" />
                    Multiplayer <small className="rl-formats">1v1 · 2v2</small>
                  </button>
                  <button disabled={!ready} className="rr-launch" onClick={rogue}>
                    <Icon name="target" /> Rogue Rally <small>5 floors</small>
                  </button>
                  <button disabled={!ready} className="rc-launch" onClick={() => {
                    history.replaceState(history.state, '', '/play#combat');
                    show('combat');
                  }}>
                    <Icon name="practice" /> Roughlike Combat <small>Solo</small>
                  </button>
                  <button disabled={!ready} onClick={() => start('practice', gear, true)}>
                    <Icon name="practice" />
                    Practice
                  </button>
                  <button disabled={!ready} onClick={() => show('run')}>
                    <Icon name="target" />
                    Target run
                  </button>
                  <button disabled={!ready} onClick={() => show('gear')}>
                    <Icon name="gear" />
                    My racket
                  </button>
                </div>
                <button disabled={!ready} className="rl-text" onClick={() => show('training')}>
                  Training &amp; serve lessons &nbsp; →
                </button>
                <p>{gear?.items[0].name || 'Neutral practice racket'} · Generic</p>
              </>
            ) : (
              <div className="rl-panel rl-stack">
                <small>TableTrex &nbsp; / &nbsp; Rally Lab</small>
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
                    <button className="rl-primary" onClick={() => start('match')}>
                      Start match →
                    </button>
                    <button onClick={rogue}>Rogue Rally · 5-floor run →</button>
                  </>
                )}
                {screen === 'run' && (
                  <>
                    <small>Arcade · 5 floors</small>
                    <h2>Target run</h2>
                    {playerChoices}
                    {opponents}
                    <p>You have three serves to reach 120 points. Land a return for 10, hit a gold ring for 30 extra and win a rally for 20. Every third return adds 10.</p>
                    <p>Drag sideways or use the arrow keys to aim the white marker before you toss. Strike as the ball falls.</p>
                    <p>Pick a reward after each floor. Miss the goal and lose one of two lives.</p>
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
                    <h2>Controls</h2>
                    {choose('Hand', 'hand', [1, -1], ['Right', 'Left'])}
                    {choose('Sensitivity', 'sensitivity', [0.65, 1, 1.45], ['Low', 'Normal', 'High'])}
                    {choose('Ball size', 'contrast', [false, true], ['Standard', 'Large'])}
                    <p>
                      Move the mouse or drag to block. Hold and release to drive. Brush up for topspin.
                      Use WASD to move, Q/E to tilt, F to flip and Space to serve.
                    </p>
                    <button
                      className="rl-primary"
                      onClick={() => {
                        const { hand, sensitivity, contrast } = options;
                        try {
                          localStorage.setItem(
                            'rl-settings',
                            JSON.stringify({ hand, sensitivity, contrast }),
                          );
                        } catch {}
                        home();
                      }}
                    >
                      Save settings
                    </button>
                    <button onClick={() => { setOptions(defaults); pick(defaults.player); }}>Reset defaults</button>
                  </>
                )}
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}

import { useState, useEffect } from 'react';
import {
  heroes,
  balls,
  recipes,
  bases,
  target,
  card,
  combine,
  offers,
  reward,
  floors,
} from './rogue.mjs';
import { Portrait } from './Roster';

// CSS viewports over the supplied, full-resolution turnaround and ball sheets.
export function Orb({ id }) {
  const fusion = recipes.indexOf(id),
    base = bases.indexOf(id?.[0]);
  if (base < 0) return <i className="rr-orb plain" />;
  const d = fusion >= 0 ? 238 : 183;
  const x = fusion >= 0 ? [453, 841, 1238][fusion % 3] : [393, 704, 1015, 1326][base];
  const y = fusion >= 0 ? (fusion < 3 ? 289 : 644) : id.endsWith('2') ? 681 : 436;
  return (
    <i
      aria-hidden="true"
      className={'rr-orb rr-' + id[0]}
      style={{
        backgroundImage: 'url(/rally/rogue/' + (fusion >= 0 ? 'recipes' : 'tiers') + '.webp)',
        backgroundSize: 167200 / d + '% auto',
        backgroundPosition:
          ((x - d / 2) / (1672 - d)) * 100 + '% ' + ((y - d / 2) / (941 - d)) * 100 + '%',
      }}
    />
  );
}
export function Face({ hero }) {
  if (hero === 'Ezra') return <div className="rr-face rr-ezra" />;
  const i = ['Kai', 'Mira', 'Yuna', 'Rex'].indexOf(hero);
  return i < 0 ? (
    <Portrait name={hero} />
  ) : (
    <div
      className="rr-face"
      style={{ backgroundPosition: ((178 + i * 333) / 1368) * 100 + '% 25%' }}
    />
  );
}
export function Index({ close, journal, tryBall }) {
  const [page, change] = useState('tiers');
  const ids = page === 'tiers' ? [...bases, ...bases.map((id) => id + '2')] : recipes;
  return (
    <section className="rr-page rr-index">
      <nav>
        <button onClick={close}>← Back</button>
        <button aria-pressed={page === 'tiers'} onClick={() => change('tiers')}>
          Ball tiers
        </button>
        <button aria-pressed={page === 'recipes'} onClick={() => change('recipes')}>
          Fusion index
        </button>
      </nav>
      {journal.some((k) => !recipes.includes(k)) && (
        <small>{journal.filter((k) => !recipes.includes(k)).join(' · ')}</small>
      )}
      <div className={'rr-library ' + page}>
        {ids.map((id) => (
          <div key={id}>
            <Orb id={id} />
            <strong>{balls[id].name}</strong>
            {page === 'recipes' && (
              <small>
                {journal.includes(id) ? '✓ ' : ''}
                {balls[id[0]].name} + {balls[id[1]].name}
              </small>
            )}
            <span>{balls[id].hint}</span>
            {tryBall && (
              <button
                className="rr-test"
                aria-label={'Test ' + balls[id].name}
                onClick={() => tryBall(id)}
              >
                ▶ Test
              </button>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
export function SelectHero({ start, resume, exit, friends, open, best, tryBall }) {
  const [hero, select] = useState('Kai');
  return (
    <section className="rr-page rr-heroes">
      <nav>
        <button onClick={exit}>← Lobby</button>
        <small>Rogue Rally {best > 0 ? ' · Best ' + best : ''}</small>
        <button onClick={() => tryBall('H')}>▶ Ball lab</button>
        <button onClick={open}>Ball guide</button>
      </nav>
      <h2>Choose your player</h2>
      <div className="rr-cast">
        {Object.entries(heroes).map(([h, [, passive]]) => (
          <button key={h} aria-pressed={hero === h} onClick={() => select(h)}>
            <Face hero={h} />
            <b>{h}</b>
            <span>{passive}</span>
          </button>
        ))}
      </div>
      <p>
        {heroes[hero][2]} · Extra {balls[heroes[hero][0]].name}
      </p>
      <footer>
        {resume && (
          <button className="rr-cta" onClick={resume.play}>
            Resume · F{resume.floor} {resume.hero}
          </button>
        )}
        <button className={resume ? '' : 'rr-cta'} onClick={() => start(hero)}>
          {resume ? 'New run' : 'Start run'}
        </button>
        <button onClick={friends}>Friend duel</button>
      </footer>
    </section>
  );
}

export function Draw({ run: r, action }) {
  const [i, highlight] = useState(0);
  const hand = r.queue.slice(0, 3);
  const picked = card(r, hand[i]);
  useEffect(() => {
    const key = (e) => {
      if (e.repeat || document.querySelector('.rr-paused,.rr-index')) return;
      const index = Number(e.key) - 1;
      if (hand[index] !== undefined) action('pick', { slot: hand[index] });
      if (e.code === 'KeyR' && r.redraws && r.queue.length > 3) action('redraw', { slot: hand[i] });
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [hand, i, action, r]);
  return (
    <section className={'rr-page rr-draw ' + (r.used ? 'compact' : '')}>
      <div className="rr-drawer">
        <small>
          Floor 0{r.floor + 1}　/　Serve 0{r.used + 1} of 0{r.used + r.queue.length}
        </small>
        <h2>Choose a ball</h2>
        <p>
          {r.used
            ? r.score + ' / ' + target(r) + ' · Need ' + (target(r) - r.score)
            : 'Auto power on serve · Space charges one return.'}
        </p>
        <div className="rr-hand">
          {hand.map((slot, j) => {
            const id = card(r, slot);
            return (
              <button key={slot} aria-pressed={i === j} onClick={() => highlight(j)}>
                <Orb id={id} />
                <div>
                  <b>
                    {j + 1} · {balls[id].name}
                  </b>
                  <span>{balls[id].hint}</span>
                </div>
              </button>
            );
          })}
        </div>
        <footer>
          <button
            disabled={!r.redraws || r.queue.length <= 3}
            onClick={() => action('redraw', { slot: hand[i] })}
          >
            Redraw · {r.redraws}
          </button>
          <button className="rr-cta" onClick={() => action('pick', { slot: hand[i] })}>
            Select ball →
          </button>
        </footer>
      </div>
      {!r.used && (
        <div className="rr-showcase">
          <div className="rr-tray">
            {hand.map((slot, j) => (
              <button
                key={slot}
                aria-label={'Highlight ' + balls[card(r, slot)].name}
                aria-pressed={i === j}
                onClick={() => highlight(j)}
              >
                <Orb id={card(r, slot)} />
              </button>
            ))}
          </div>
          <strong>{balls[picked].name}</strong>
        </div>
      )}
    </section>
  );
}
function Rack({ ids, choose, selected = [], workshop = false }) {
  return (
    <div className="rr-rack">
      {ids.map((id, i) => (
        <button
          key={i}
          disabled={!choose || (workshop && !bases.includes(id))}
          aria-pressed={selected.includes(i)}
          onClick={() => choose(i)}
        >
          <Orb id={id} />
          <span>{balls[id].name}</span>
        </button>
      ))}
    </div>
  );
}
export function Reward({ run: r, action }) {
  const [claims, claim] = useState([]),
    [ball, setBall] = useState(null),
    [slot, setSlot] = useState(null);
  const [room, visit] = useState(null),
    [pair, join] = useState([]);
  const catchFirst = r.copy && !claims.length;
  const done = claims.length === (r.copy ? 2 : 1);
  const options = catchFirst ? [r.copy] : offers(r).filter((x) => x !== r.copy);
  const rack = reward(r, claims),
    next = pair.length === 2 ? reward(r, claims, pair) : rack;
  const old = rack[slot],
    result = old === ball ? ball + '2' : ball;
  const canMix = rack.filter((id) => bases.includes(id)).length >= 2;
  const radius = floors[r.floor + 1][2] * 100;
  function take(c) {
    claim([...claims, c]);
    setBall(null);
    setSlot(null);
  }
  function back() {
    if (room) {
      visit(null);
      join([]);
    } else if (ball) {
      setBall(null);
      setSlot(null);
    } else claim(claims.slice(0, -1));
  }
  const title =
    room === 'workshop'
      ? 'Workshop'
      : room
        ? 'Confirm rack'
        : done
          ? 'Club lift'
          : ball
            ? 'Choose a slot'
            : catchFirst
              ? 'Catch & Copy'
              : 'Pick one';
  const ready = room && (room !== 'workshop' || pair.length === 2);
  return (
    <section className="rr-page rr-reward">
      <nav>
        <button onClick={back} disabled={!claims.length && !ball}>
          ← Undo
        </button>
        <small>
          Floor clear　{r.score} / {target(r)}
        </small>
      </nav>
      <h2>{title}</h2>
      {!done && !ball && (
        <>
          <p>
            {catchFirst
              ? 'Bank your copy before choosing a free reward.'
              : 'Match a tier I ball to upgrade it, or replace a slot.'}
          </p>
          <div className="rr-offers">
            {options.map((id) => (
              <button key={id} onClick={() => setBall(id)}>
                <Orb id={id} />
                <strong>{balls[id].name}</strong>
                <span>{balls[id].hint}</span>
              </button>
            ))}
          </div>
          <button onClick={() => take(null)}>Skip {catchFirst ? 'copy' : 'reward'}</button>
        </>
      )}
      {ball && (
        <>
          <div className="rr-equation">
            <Orb id={ball} />
            {old && (
              <>
                <b>{old === ball ? '+' : '→'}</b>
                <Orb id={old} />
                <b>→</b>
                <Orb id={result} />
              </>
            )}
          </div>
          <Rack ids={rack} selected={[slot]} choose={setSlot} />
          <p>
            {!old
              ? 'Pick a slot in your rack.'
              : old === ball
                ? 'Merge into ' + balls[result].name
                : (old.length > 1 ? 'Warning · ' : '') +
                  'Replace ' +
                  balls[old].name +
                  ' with ' +
                  balls[ball].name +
                  '?'}
          </p>
          <button className="rr-cta" disabled={!old} onClick={() => take({ id: ball, slot })}>
            {old === ball ? 'Upgrade to II' : 'Accept reward'}
          </button>
        </>
      )}
      {done && !room && (
        <>
          <p>Choose one stop before floor 0{r.floor + 2}.</p>
          <div className="rr-stops">
            {[
              ['rest', '♡', r.hearts === 2 ? 'Extra redraw next attempt' : 'Heal one heart'],
              [
                'workshop',
                '⚒',
                canMix ? 'Merge or fuse two tier I balls' : 'Needs two tier I balls',
              ],
              [
                'dare',
                '◎',
                'Gold +60 · ' + radius + ' → ' + (radius * 0.7).toFixed(1) + ' cm next attempt',
              ],
            ].map(([id, icon, desc]) => (
              <button key={id} disabled={id === 'workshop' && !canMix} onClick={() => visit(id)}>
                <b>{icon}</b>
                <strong>{id}</strong>
                <span>{desc}</span>
              </button>
            ))}
          </div>
          <Rack ids={rack} />
        </>
      )}
      {room === 'workshop' && (
        <>
          <p>First slot takes the result. Second becomes Plain.</p>
          <Rack
            ids={rack}
            workshop
            selected={pair}
            choose={(i) =>
              join(
                pair.includes(i)
                  ? pair.filter((n) => n !== i)
                  : pair.length === 2
                    ? [i]
                    : [...pair, i],
              )
            }
          />
          {pair.length === 2 && (
            <>
              <div className="rr-equation">
                <Orb id={rack[pair[0]]} />
                <b>+</b>
                <Orb id={rack[pair[1]]} />
                <b>→</b>
                <Orb id={combine(...pair.map((i) => rack[i]))} />
              </div>
              <strong>{balls[next[pair[0]]].name}</strong>
            </>
          )}
        </>
      )}
      {room && room !== 'workshop' && (
        <>
          <strong>
            {room} · Floor 0{r.floor + 2}
          </strong>
          <Rack ids={next} />
        </>
      )}
      {room && (
        <button
          className="rr-cta"
          disabled={!ready}
          onClick={() => action('commit', { claims, stop: room, pair })}
        >
          Confirm & climb →
        </button>
      )}
    </section>
  );
}
export function Summary({ frame: f, action, again, exit, online }) {
  const { run: r, phase, rival } = f,
    receipt = r.receipt;
  const stats = r.stats;
  const won = phase === 'won',
    end = won || phase === 'over';
  if (phase === 'preview')
    return (
      <section className="rr-page rr-preview">
        <h2>
          {r.floor === 4 ? 'Final floor' : 'Floor 0' + (r.floor + 1)}　/　
          {floors[r.floor][0]}
        </h2>
        <div className="rr-vs">
          <div>
            <Face hero={r.hero} />
            <strong>{r.hero}</strong>
          </div>
          <div>
            <small>Target</small>
            <b>{target(r)}</b>
            <strong>VS</strong>
          </div>
          <div>
            <Face hero={rival} />
            <strong>{rival}</strong>
          </div>
        </div>
        <p>
          {r.floor === 4
            ? 'Mirror · Your last power comes back at you.'
            : balls[heroes[rival]?.[0] || 'H'].name +
              ' · ' +
              [
                'Aim at gold after the serve.',
                'Watch for short returns.',
                'The deep ring alternates each serve.',
                'Rings swap after your second return.',
              ][r.floor]}
        </p>
        <button className="rr-cta" onClick={() => action('next')}>
          Play →
        </button>
      </section>
    );
  if (phase === 'receipt') {
    const q = receipt;
    return (
      <section className="rr-page">
        <div className="rr-panel" role="status">
          <small>
            {q.win ? 'Point won' : 'Rally lost'} · {q.reason}
          </small>
          <h2>{q.gain ? '+' + q.gain : 'No points'}</h2>
          {!q.win && (
            <p>
              {
                {
                  'Out of reach': 'Move across earlier. Follow the solid shadow.',
                  Net: 'Lift the return with an upward flick.',
                  'Too early': 'Wait for the bounce before you flick.',
                  'Too late': 'Swing sooner.',
                  'Second bounce': 'Cover the short return.',
                  Out: 'Use a gentler stroke.',
                }[q.reason]
              }
            </p>
          )}
          {[
            [q.win && 20, 'Winner'],
            [q.gold, 'Gold target'],
            [q.streak, '3 returns'],
            [q.tier, 'Tier II'],
          ].map(([n, k]) =>
            n ? (
              <div className="rr-line" key={k}>
                {k}
                <b>+{n}</b>
              </div>
            ) : null,
          )}
          {q.copy && <p>Catch & Copy · {balls[q.copy].name}</p>}
          {!!q.effects?.length && (
            <div className="rr-log">
              {q.effects.map((e, i) => (
                <div key={i}>
                  <Orb id={e.id} />
                  <span>
                    {e.role} · {balls[e.id].name}
                  </span>
                  <small>{effectText(e.id, e)}</small>
                </div>
              ))}
            </div>
          )}
          <strong>
            {r.score} / {target(r)} · {r.queue.length} left
          </strong>
          {r.result === 'retry' && <p>Life lost · Retry with your original rack</p>}
          <button className="rr-cta" onClick={() => action('next')}>
            {online
              ? 'Continue'
              : {
                  retry: 'Retry floor',
                  clear: 'Floor clear',
                  won: 'Run won',
                  over: 'Run over',
                }[r.result] || 'Next serve'}
          </button>
        </div>
      </section>
    );
  }
  return (
    <section className="rr-page">
      <div className="rr-panel rr-result">
        <h2>{end ? (won ? 'Run won' : 'Run over') : 'Floor clear'}</h2>
        <strong>
          {r.score} / {target(r)} · {r.used} serves
        </strong>
        <div className="rr-map">
          {r.landings.map(([x, z, g], i) => (
            <i
              key={i}
              className={g ? 'gold' : ''}
              style={{ left: 50 + x * 65 + '%', top: 100 + z * 72 + '%' }}
            />
          ))}
        </div>
        {end ? (
          <>
            <p>
              {r.hero} · {stats.points} points · {stats.gold} gold · {stats.wins} wins ·{' '}
              {stats.serves} serves
            </p>
            {stats.combo && (
              <p>
                Best rally · {balls[stats.combo].name} +{stats.best}
              </p>
            )}
            <small>Seed {r.seed}</small>
            <footer>
              <button onClick={exit}>Lobby</button>
              <button onClick={() => again(r.hero, r.seed)}>Replay seed</button>
              <button className="rr-cta" onClick={() => again(r.hero)}>
                New run
              </button>
            </footer>
          </>
        ) : (
          <button className="rr-cta" onClick={() => action('next')}>
            Pick reward →
          </button>
        )}
      </div>
    </section>
  );
}

function effectText(id, event) {
  const fx = balls[id],
    lines = [];
  if (fx.fade && event.net) lines.push('Vanish');
  if (fx.split && (fx.late ? event.landed : event.net)) lines.push('Split ×3');
  if (fx.speed && event.landed) lines.push('+' + Math.round(100 * fx.speed) + '% pace');
  if (fx.kick && event.landed) lines.push('Kick ' + fx.kick + ' m/s');
  return lines.join(' · ') || 'Missed';
}
export function EffectBadge({ id, fx, side, label }) {
  const power = balls[id],
    flight = fx.id === id;
  const stages = [];
  const direction = flight && fx.kick ? (fx.kick * side < 0 ? '←' : '→') : '↔';
  if (power.fade) stages.push(['Fade ' + Math.round(power.fade * 1000) + ' ms', fx.hide]);
  if (power.split) stages.push(['Split ×3', fx.split]);
  if (power.speed) stages.push(['+' + Math.round(100 * power.speed) + '% pace', fx.landed]);
  if (power.kick) stages.push([direction + ' ' + power.kick + ' m/s', fx.landed]);
  return (
    <div className={'rr-effect rr-effect-' + id[0]} data-shot={id} data-stage={fx.stage || 'Ready'}>
      <Orb id={id} />
      <div>
        <small>
          {label}
          {flight ? ' / ' + fx.stage : ''}
        </small>
        <b>{power.name}</b>
        <div>
          {stages.map(([text, on]) => (
            <span className={on ? 'lit' : ''} key={text}>
              {text}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

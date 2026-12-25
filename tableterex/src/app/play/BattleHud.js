import { kits } from './combatKits.mjs';
import { elements } from './combat.mjs';
import { Portrait } from './Roster';
import './battle.css';

function Effects({ side }) {
  const list = [side.frost && 'Frost', side.burn && 'Burn', side.poison && 'Poison',
    side.shield && 'Shield', side.mag && 'Magnet ' + side.mag + '/3'].filter(Boolean);
  return list.length > 0 && <small>{list.join(' · ')}</small>;
}

export default function BattleHud({ room, hud, send, act, onLeave }) {
  const { me, players } = room;
  const team = me % 2, doubles = players.length === 4;
  const { combat: c, phase, left, turn } = hud;
  const { draft, round, result } = c;
  const label = i => doubles ? 'Team ' + (i ? 'B' : 'A') : i === team ? 'You' : players[i].name;
  const own = me === turn;
  const serving = phase === 'serve';
  const face = c.faces[me];
  if (draft) {
    const captain = draft.captains[team];
    const locked = draft.locked[team];
    const canPick = me === captain && !locked;
    return (
      <div className="battle-draft">
        <section>
          <header><small>Combat　 /　 Round {round} of 3</small>
            <button onClick={onLeave}>Leave</button>
          </header>
          <div className="battle-versus">
            {[team, 1 - team].map(i => <div key={i}>
              <Portrait name={players[draft.captains[i]].avatar} size={64} />
              <strong>{label(i)}</strong>
              <small>{draft.locked[i] ? 'Locked in' : 'Choosing'}</small>
              <b>{hud.score[i]}</b>
            </div>)}
          </div>
          <h2>{canPick ? 'Choose your upgrade' : locked ? 'Upgrade locked' : players[captain].name + ' is choosing'}</h2>
          <p>{locked ? 'Waiting for the other team.' : 'First option locks automatically in ' + Math.ceil(left) + 's.'}
            {' '}First to two knockouts wins.</p>
          <div className="battle-kits">
            {draft.offers[team].map(kit => {
              const { rubber, face, tip, perk } = kits[kit];
              return <button key={kit} disabled={!canPick} style={{ '--tone': elements[kit][0] }}
                onClick={() => send({ type: 'pick', round, kit })}>
                <i className="battle-orb" />
                <strong>{kit}</strong>
                <small>{face} · {rubber} / {perk}</small>
                <span>{tip}</span>
              </button>;
            })}
          </div>
          <p>{round > 1 ? 'Perks stack. New rubber replaces the same face.' : 'Each kit gives two powered serves, a rubber and a perk.'}
            {doubles && ' Partners share HP and alternate picks.'}</p>
        </section>
      </div>
    );
  }
  const title = phase === 'break' ? !result ? 'Let · Replay serve' :
    (hud.winner == null ? 'Draw' : hud.winner === team ? 'Hit dealt' : 'Hit taken') +
    '  ·  ' + result.loss + ' HP' :
    own ? (phase === 'toss' ? 'Serving' : 'Your return') :
    players[turn].name + (serving || phase === 'toss' ? ' serves' : ' to return');
  return (
    <div className="battle-ui">
      <div className="battle-top">
        {[team, 1 - team].map(i => <div className="battle-life" key={i}>
          <div><strong>{label(i)}</strong><b>{c.team[i].hp} HP</b></div>
          <i><span style={{ width: 100 * c.team[i].hp / c.team[i].max + '%' }} /></i>
          <Effects side={c.team[i]} />
        </div>)}
        <div className="battle-round"><small>Round {round}</small>{hud.score[team]} – {hud.score[1 - team]}</div>
        <button onClick={onLeave}>Leave</button>
      </div>
      <div className="battle-bottom">
        <div className="battle-pocket">
          {serving && own ? c.pockets[team].map((name, slot) =>
            <button key={slot} aria-pressed={slot === c.loaded} aria-label={'Arm ' + name}
              style={{ '--tone': elements[name][0] }}
              onClick={e => { e.currentTarget.blur(); send({ type: 'arm', slot }); }}>
              <i className="battle-orb" />{name}
            </button>) : <span>{c.tag || 'Damage ' + c.pot}</span>}
        </div>
        <div className="battle-prompt" role="status">
          {serving && own ? <button className="rl-primary" onClick={e => { e.currentTarget.blur(); act(); }}>
            Serve · {Math.ceil(left)}
          </button> : <strong>{title}</strong>}
          <small>{phase === 'break' ? (c.team.some(p => !p.hp) ? 'Knockout' : hud.reason) :
            serving && own && c.pockets[team].length ? 'Tap a ball to arm' :
            phase === 'live' && own ? 'Move to block · Tap to smash' : 'Best of three'}</small>
        </div>
        <button onClick={e => { e.currentTarget.blur(); send({ type: 'flip' }); }}>
          {face} · {c.team[team][face]}<small>Flip　F</small>
        </button>
      </div>
    </div>
  );
}

import { kits } from './combatKits.mjs';
import { useState } from 'react';
import { bases, fusionKey } from './fusion.mjs';
import { elements } from './combat.mjs';
import { Portrait } from './Roster';
import { Charges, Glyph, HP, Racket } from './CombatHud';
import './battle.css';
import { ServeFusion } from './Fusion';

export default function BattleHud({ room, hud, send, act, onLeave }) {
  const { me, players } = room;
  const team = me % 2, doubles = players.length === 4;
  const { combat: c, phase, left, turn } = hud;
  const { draft, round, result } = c;
  const [partner, choosePartner] = useState('');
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
          {canPick && <label>Second ball　<select aria-label="Second ball" value={partner}
            onKeyDown={e => e.stopPropagation()} onChange={e => choosePartner(e.target.value)}>
            <option value="">Match my kit</option>
            {bases.map(name => <option key={name}>{name}</option>)}
          </select></label>}
          <div className="battle-kits">
            {draft.offers[team].map(kit => {
              const { rubber, face, tip, perk } = kits[kit];
              const fusion = elements[fusionKey(kit, partner || kit)];
              return <button key={kit} disabled={!canPick} style={{ '--tone': elements[kit][0] }}
                onClick={() => send({ type: 'pick', round, kit, second: partner || kit })}>
                <i className="battle-orb" />
                <strong>{kit}</strong>
                <small>{face} · {rubber} / {perk}</small>
                <span>{tip}</span>
                {canPick && <small title={fusion[2]}>Fusion · {fusion[1]}</small>}
              </button>;
            })}
          </div>
          <p>{round > 1 ? 'Perks stack. New rubber replaces the same face.' : 'Each kit gives two powered serves, a rubber and a perk.'}
            {' '}Fuse two bases before serving. Order matters.
            {doubles && ' Partners share HP and alternate picks.'}</p>
        </section>
      </div>
    );
  }
  const title = phase === 'break' ? !result ? 'Let · Replay serve' :
    (hud.winner == null ? 'Draw' : hud.winner === team ? 'Hit dealt' : 'Hit taken') +
    '  ·  ' + result.loss + ' HP' + (result.earned && hud.winner === team ? ' · +' + result.earned : '') :
    own ? (phase === 'toss' ? 'Serving' : 'Your return') :
    players[turn].name + (serving || phase === 'toss' ? ' serves' : ' to return');
  const arm = serving && own ? slot => send({ type: 'arm', slot }) : null;
  const power = arm ? c.pockets[team][c.loaded] : c.tag;
  return (
    <div className="rc-match battle-ui">
      <div className="rc-top">
        {[team, 1 - team].map(i => (
          <HP key={i} p={c.team[i]} name={label(i)} />
        ))}
      </div>
      <div className="rc-center">
        <button onClick={onLeave} aria-label="Leave match" title="Leave match">
          Round 0{round} <span aria-hidden="true">↗</span>
        </button>
        <b>Rally damage <span>{c.pot}</span></b>
        <small className="rc-round-score" aria-label="Rounds won">{hud.score[team]}–{hud.score[1-team]}</small>
      </div>
      <Racket player={c.team[team]} face={face} flip={() => send({type: 'flip'})} />
      <div className="rc-bottom">
        {arm ? (
          <div className="rc-service">
            <ServeFusion pocket={c.pockets[team]} seconds={left}
              fuse={(first,second) => send({ type: 'fuse', first, second, round, point: c.point, inventory: c.pockets[team].join('/') })} />
            <p>{power ? <><Glyph name={power} /> {elements[power][1]}</> :
              c.pockets[team].length ? 'Tap a ball to arm' : 'Your serve'}</p>
            <button className="rl-primary" onClick={e => { e.currentTarget.blur(); act(); }}>
              Serve · {Math.ceil(left)}
            </button>
          </div>
        ) : (
          <b role="status">
            {power && <><Glyph name={power} /> {elements[power][1]} · </>}
            {phase === 'break' && c.team.some(p => !p.hp) && 'K.O. · '}{title}
          </b>
        )}
        <Charges pocket={c.pockets[team]} loaded={arm ? c.loaded : -1} arm={arm} />
      </div>
    </div>
  );
}

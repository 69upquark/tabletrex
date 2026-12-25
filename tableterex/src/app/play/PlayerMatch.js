import { useEffect, useState } from 'react';
import { loadClub } from './club';
import Game from './Game';

export default function PlayerMatch(props) {
  const { player, mode } = props.options;
  const opponent = ['match', 'run'].includes(mode) ? props.options.opponent : null;
  const [source, set] = useState(null);
  useEffect(() => {
    let active = true;
    loadClub(opponent, player).then(data => { if (active) set(data || false); })
      .catch(() => { if (active) set(false); });
    return () => { active = false; };
  }, [player, opponent]);
  if (source) return <Game {...props} source={source} />;
  return <div className="rl-cover" role="status">
    {source === null ? 'Opening the court…' :
      <section className="rl-stack rl-panel">
        <h2>Couldn’t load the players</h2>
        <button onClick={props.restart}>Retry</button>
        <button onClick={props.exit}>Back to lobby</button>
      </section>}
  </div>;
}

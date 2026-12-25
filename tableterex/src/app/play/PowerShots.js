import { moves, training, technique, maxCharge, train } from "./techniques.mjs";
import { elements } from "./combat.mjs";
import { Glyph } from "./CombatHud";
import "./powerShots.css";

// The atlas stores one row per signature, with the four moves in solver order.
const signatures = {
  Volt: [0, "Magnet +1 · +15 on win when full"],
  Fire: [1, "Burn · 4 damage next rally"],
  Ice: [2, "Freeze · 2 rallies"],
  Gale: [3, "Side kick on bounce"],
  Bloom: [4, "Cleanse · +4 HP"],
  Gravity: [5, "Break shield · −12% bounce"],
};
const stats = ["+10 on win", "12 shield", "+12 on wide win", "+5 HP"];

export function ShotArt({ player, slot = 0 }) {
  const { color, name } = technique(player, slot);
  return (
    <span
      className="ps-art"
      aria-hidden="true"
      data-shot={name}
      style={{ backgroundPosition: `${(slot * 100) / 3}% ${signatures[color][0] * 20}%` }}
    />
  );
}

function Rank({ value, reward }) {
  return (
    <span className="ps-rank" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <i key={i} className={i < value ? "filled" : reward && i === value ? "next" : ""} />
      ))}
      {(reward || value > 0) && (
        <span>{reward && value === 3 ? "Max" : "+" + 4 * (value + Number(reward)) + " DMG"}</span>
      )}
    </span>
  );
}

export function PowerList({ r, player, select, reward = false, locked = false }) {
  const ranks = training(r),
    chosen = r.road.selected || 0;
  const { color, effect } = technique(player);
  return (
    <div className="ps-list" style={{ "--energy": elements[color][0] }}>
      <div className="ps-signature">
        <Glyph name={color} />
        <span>{player}</span>
        <span>{signatures[color][1]}</span>
      </div>
      <div className="ps-grid">
        {moves.map((move, i) => {
          const shot = technique(player, i),
            rank = ranks[i];
          const label = shot.name + " · " + move.type + " · Rank " + rank;
          const max = rank === 3;
          return (
            <button
              key={i}
              type="button"
              className="ps-card"
              aria-pressed={reward ? undefined : chosen === i}
              disabled={reward ? max : locked}
              aria-label={label + (reward && !max ? " → " + (rank + 1) : "") + " · " + move.text}
              title={label + " · " + move.text}
              onClick={() => select(i)}
            >
              <ShotArt player={player} slot={i} />
              <span className="ps-copy">
                <span className="ps-name">{shot.name}</span>
                <span className="ps-stat">{stats[i]}</span>
                <Rank value={rank} reward={reward} />
              </span>
              {!reward && chosen === i && (
                <span className="ps-check" aria-hidden="true">
                  ✓
                </span>
              )}
            </button>
          );
        })}
      </div>
      {reward && <p className="ps-reward">One upgrade · +4 win damage per rank this run</p>}
      {locked && <p className="ps-reward">Armed · switch after contact</p>}
      <details className="ps-guide">
        <summary>{reward ? "Shot details" : "Controls & effects"}</summary>
        <p>{effect}</p>
        {reward ? (
          moves.map((m, i) => (
            <p key={i}>
              {technique(player, i).name} · {m.text}
            </p>
          ))
        ) : (
          <>
            <p>
              {moves[chosen].type} · {moves[chosen].text}
              {ranks[chosen] > 0 && " +" + 4 * ranks[chosen] + " from training."}
            </p>
            <div className="ps-keys">
              <span>
                <kbd>Click / Tap</kbd> Power return
              </span>
              <span>
                <kbd>Q / Shot icon</kbd> Cycle
              </span>
              <span>
                <kbd>Right-click / F</kbd> Flip
              </span>
              <span>
                <kbd>Space</kbd> Drive
              </span>
            </div>
            <p>
              Start fully charged. Arm on an incoming ball and make contact to fire. Each normal return
              you land or point you lose refills one bar.
            </p>
            <p>Each rank adds 4 damage when the shot lands and you win the rally.</p>
          </>
        )}
      </details>
    </div>
  );
}

export function PowerTraining({ r, player, act, close }) {
  return (
    <div className="rc-glass ps-training">
      <PowerList {...{ r, player }} reward select={(i) => act(train, i)} />
      <button onClick={close}>Back to rewards</button>
    </div>
  );
}

export function ShotMeter({ player, slot, charge, armed, cycle, rank }) {
  const move = technique(player, slot);
  const state = armed ? "Armed" : charge === maxCharge ? "Ready" : charge + "/" + maxCharge;
  return (
    <button
      className="ps-meter"
      aria-label={"Cycle power shot · " + move.name + " · " + state}
      data-ready={charge === maxCharge}
      data-armed={armed}
      style={{ "--energy": elements[move.color][0] }}
      title={"Q · Cycle power shot · " + move.text + " " + move.effect}
      onClick={(e) => {
        e.currentTarget.blur();
        cycle();
      }}
    >
      <ShotArt player={player} slot={slot} />
      <span className="ps-gauge">
        <span>
          {move.name}
          {rank > 0 ? " +" + rank : ""}
        </span>
        <small>{state}</small>
        <span className="ps-charge">
          {Array.from({ length: maxCharge }, (_, i) => (
            <i key={i} data-lit={charge > i} />
          ))}
        </span>
      </span>
      <kbd>Q</kbd>
    </button>
  );
}

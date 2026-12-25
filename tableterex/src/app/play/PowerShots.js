import { moves, training, technique, maxCharge, train } from "./techniques.mjs";
import { elements } from "./combat.mjs";
import { Glyph } from "./CombatHud";
import "./powerShots.css";

export function PowerList({ r, player, select, reward = false }) {
  const ranks = training(r),
    chosen = r.road.selected || 0;
  return (
    <div className="ps-list">
      <h4>{player} · Power shots</h4>
      <p>{technique(player).effect}</p>
      <div>
        {moves.map((move, i) => {
          const shot = technique(player, i);
          return (
            <button
              type="button"
              key={i}
              aria-pressed={reward ? undefined : chosen === i}
              disabled={reward && ranks[i] >= 3}
              onClick={() => select(i)}
            >
              <span>
                <Glyph name={shot.color} /> {shot.name}
              </span>
              <small>{move.text}</small>
              <small>
                {reward
                  ? ranks[i] === 3
                    ? "Max rank"
                    : "Rank " + ranks[i] + " → " + (ranks[i] + 1)
                  : move.type + " · Rank " + ranks[i]}
              </small>
            </button>
          );
        })}
      </div>
      <p>
        {reward
          ? "Choose one instead of a gear reward. Each rank adds 4 damage when you land this power and win the rally. Lasts for this run."
          : "Left-click or tap on an incoming ball to arm a full charge. Return it to fire. Q or the shot button cycles moves. Right-click or F flips your rubber. Gain a charge for each normal return you land and each point you lose."}
      </p>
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
  return (
    <button
      className="ps-meter"
      aria-label={"Cycle power shot · " + move.name}
      style={{ "--energy": elements[move.color][0] }}
      title={move.text + " " + move.effect}
      onClick={(e) => {
        e.currentTarget.blur();
        cycle();
      }}
    >
      <Glyph name={move.color} />
      <span>
        {move.name}
        {rank > 0 ? " +" + rank : ""}
        <small>
          {armed ? "Armed" : charge === maxCharge ? "Ready" : "Charge " + charge + "/" + maxCharge}
        </small>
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

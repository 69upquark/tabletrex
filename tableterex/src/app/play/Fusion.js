import { useState } from "react";
import { elements, perks, rubbers, selectKit } from "./combat.mjs";
import { bases, fusionKey, possible, recipes } from "./fusion.mjs";
import { kits } from "./combatKits.mjs";
import { Orb } from "./CombatHud";
import "./fusion.css";

function Preview({ id }) {
  const [color, title, text] = elements[id];
  return (
    <article className="rc-outcome" aria-live="polite">
      <Orb name={id} />
      <span><strong style={{ color }}>{title}</strong>{text}</span>
    </article>
  );
}

export function RecipePicker({ pocket, confirm, label, close }) {
  const choices = possible(pocket);
  const [choice, set] = useState("");
  const key = choices.includes(choice) ? choice : choices[0];
  return (
    <aside className="rc-fusion" onKeyDown={e => e.stopPropagation()}>
      <header>Fuse balls <button onClick={close} aria-label="Close fusion">×</button></header>
      {key ? <>
        <select aria-label="Fusion recipe" value={key} onChange={e => set(e.target.value)}>
          {choices.map(id => <option key={id} value={id}>
            {recipes[id].join(" + ")} → {elements[id][1]}
          </option>)}
        </select>
        <Preview id={key} />
        <small>Uses two base balls for one powered serve. Order matters.</small>
        <button className="rl-primary" onClick={() => confirm(key)}>{label}</button>
      </> : <small>You need two base balls. Win after four legal returns to earn one. Fused balls are ready to serve.</small>}
    </aside>
  );
}

export function ServeFusion({ pocket, fuse, seconds }) {
  const [open, show] = useState(false);
  const ready = possible(pocket).length > 0;
  return <>
    <button className="rc-fuse-btn" aria-expanded={open} data-ready={ready}
      onClick={e => { e.currentTarget.blur(); show(!open); }}>Fuse balls</button>
    {open && <RecipePicker pocket={pocket} close={() => show(false)}
      label={"Fuse & arm" + (seconds ? " · " + Math.ceil(seconds) + "s" : "")}
      confirm={id => {
        const [a, b] = recipes[id], first = pocket.indexOf(a);
        fuse(first, pocket.findIndex((v, i) => v === b && i !== first));
        show(false);
      }} />}
  </>;
}

export function BuildGuide({ r, act, close, pair = [] }) {
  const [a, first] = useState(pair[0] || r.starter || "Fire");
  const [b, second] = useState(pair[1] || (bases.includes(r.pocket[1]) ? r.pocket[1] : "Ice"));
  const kit = kits[a];
  const fresh = !r.id && r.phase === "intro";
  return (
    <div className="rl-cover">
      <aside className="rc-fusion rc-guide" role="dialog" aria-label="Balls and fusion">
        <header>Balls & fusion <button onClick={close} aria-label="Close guide">×</button></header>
        <small>8 base balls · 64 fusions. Use each ball separately or choose Fuse balls on your serve. Reverse the order for a different power.</small>
        {[[a, first], [b, second]].map(([value, change], i) =>
          <label key={i}>
            <Orb name={value} />
            <select aria-label={i ? "Second ball" : "First ball"} value={value} onChange={e => change(e.target.value)}>
              {bases.map(name => <option key={name}>{name}</option>)}
            </select>
            <span><strong style={{color: elements[value][0]}}>{elements[value][1]}</strong>{elements[value][2]}</span>
          </label>)}
        <Preview id={fusionKey(a,b)} />
        {a !== b && <button onClick={() => { first(b); second(a); }}>
          ⇄ Reverse · {elements[fusionKey(b,a)][1]}
        </button>}
        <small>Win after four legal returns to earn another ball. Your first ball sets the starter kit.</small>
        <article>
          <strong>{kit.face} · {kit.rubber}</strong> {rubbers[kit.rubber][1]}
          <br/><strong>{kit.perk}</strong> {perks[kit.perk]}
        </article>
        {fresh ? <button className="rl-primary" onClick={() => {
          act(selectKit, kit, a, b);
          close();
        }}>Equip {a} + {b} →</button> : <button onClick={close}>Back to run</button>}
      </aside>
    </div>
  );
}

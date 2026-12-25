import { useState } from "react";
import { Glyph } from "./CombatHud";
import { Portrait } from "./Roster";
import { elements } from "./combat.mjs";
import { activeBuilds, builds, experience, equipped, frenzy, mastery, mutations, phases, tiers, toggleGear } from "./momentum.mjs";
import { encounters } from "./road.mjs";
import "./momentum.css";

export function Collection({ r, hero, act }) {
  const w = r.road, xp = experience(r, hero);
  const next = mastery.find(([goal]) => goal > xp);
  const book = w.career.book || [], active = w.active ? w.match?.builds || [] : activeBuilds(r);
  return <>
    <div className="mx-profile">
      <Portrait name={hero} />
      <div>
        <strong>{hero} · Mastery {1 + mastery.filter(([goal]) => goal <= xp).length}</strong>
        <progress value={next ? xp : 1} max={next?.[0] || 1} />
      </div>
      <span>{xp}{next && " / " + next[0]} XP</span>
    </div>
    <div className="mx-gear">
      {mastery.map(([goal, name, hint, icon]) => {
        const on = equipped(r, hero, name);
        return <button key={name} aria-pressed={on} disabled={xp < goal || !!w.active}
          onClick={() => act(toggleGear, hero, name)}>
          <Glyph name={icon} /><span>{name}<small>{hint}</small></span>
          <em>{xp < goal ? goal + " XP" : on ? "On" : "Off"}</em>
        </button>;
      })}
    </div>
    <h4>Build book · {book.length} / 6</h4>
    <div className="mx-book">
      {Object.entries(builds).map(([name, [icon, recipe, effect]]) => (
        <article key={name} style={{"--tone": elements[icon][0]}} data-linked={active.includes(name)}>
          <Glyph name={icon} />
          <strong>{name}</strong>
          <small>{active.includes(name) ? "Active" : book.includes(name) ? "Found" : "Hidden"}</small>
          <span>{recipe}</span><p>{effect}</p>
        </article>
      ))}
    </div>
    <small>Bring a combination into a match to activate it until the match ends. XP and discoveries stay on this device.</small>
  </>;
}

const tones = { Shatter: "#ff826a", "Static Shield": "#6fbaff", Adrenaline: "#ff6586", flip: "#65efbd" };
function MutationInfo({owner, name}) {
  const [icon, gain, cost] = mutations[name];
  return <article style={{"--tone": tones[icon] || elements[icon][0]}}>
    <small>{owner}</small>
    <strong><Glyph name={icon} />{name}</strong>
    <span>{gain}</span>
    <span>{cost}</span>
  </article>;
}

export function MutationPick({ match, rival, choose }) {
  const [selected, select] = useState(match.choices[0]);
  return <div className="rl-cover mx-cover">
    <section className="mx-pick" role="dialog" aria-modal="true" aria-label="Choose a mutation">
      <small>CHOOSE 1 OF {match.choices.length} · THIS MATCH ONLY</small>
      <h2>Choose a mutation</h2>
      <div className="mx-options">{match.choices.map((name, i) => {
        const [icon] = mutations[name];
        return <button key={name} aria-pressed={name === selected} autoFocus={!i}
          style={{"--tone": tones[icon] || elements[icon][0], "--order": Math.floor(i / 4)}}
          onClick={() => select(name)}>
          <Glyph name={icon} />{name}
        </button>;
      })}</div>
      <div className="mx-versus" aria-live="polite">
        <MutationInfo owner="You" name={selected} />
        <MutationInfo owner={rival + " · Rival"} name={match.rivalMutation} />
      </div>
      <button className="rl-primary" onClick={() => choose(selected)}>Equip {selected}</button>
    </section>
  </div>;
}

export function RallyMeter({ui, rival}) {
  const level = frenzy(ui.combo), tier = tiers[level - 1];
  const next = tiers[level]?.[0] || 12;
  const phase = phases[rival]?.[ui.stage - 1];
  return <>
    {ui.combo > 0 && <div className="mx-meter" data-hot={!!tier} style={{"--tone": tier ? elements[tier[2]][0] : "#70efda"}}>
      <span>{tier?.[1] || "Rally"} ×{ui.combo}</span>
      <i style={{width: Math.min(100, 100 * ui.combo / next) + "%"}} />
    </div>}
    {phase && <div key={phase} className="mx-stage">P{ui.stage} · {phase}</div>}
    {ui.sideGoal && <div className="mx-stage">{ui.sideGoal}</div>}
  </>;
}
export function MatchStats({r}) {
  const m = r.road?.match;
  if (!m?.hero) return null;
  const xp = experience(r, m.hero);
  return <>
    <div className="mx-stats">
      <span>{m.hero} <strong>+{m.xp} XP</strong></span>
      <span>Perfect <strong>{m.perfects}</strong></span>
      <span>Best combo <strong>×{m.best}</strong></span>
    </div>
    {mastery.filter(([at]) => at > xp - m.xp && at <= xp).map(([,name]) =>
      <p key={name}>Unlocked {name} · Club HQ / Mastery</p>)}
    {!!m.found.length && <p>Discovered · {m.found.join(" + ")}</p>}
    {m.event && <p>{encounters[m.event][0]}{m.gold ? " · +" + m.gold + " coins" : m.survived ? " · Survived" : ""}</p>}
  </>;
}
export function RallyGuide({r}) {
  const m = r.road.match;
  return <details className="ps-guide">
    <summary>Rally Frenzy · timing, builds &amp; mutations</summary>
    {m?.mutation && <div className="mx-versus">
      <MutationInfo owner="You" name={m.mutation} />
      <MutationInfo owner="Rival" name={m.rivalMutation} />
    </div>}
    {m?.builds.map(key => <p key={key}>{key} · {builds[key][2]}</p>)}
    <p>Tap again on the falling toss for 6 shield. Centre a still block to reflect a powered ball. Time a smash for +12 damage. Chain perfect shots for charge.</p>
    {tiers.map(([at,name,,effect]) => <p key={name}>{at} returns · {name} · {effect}</p>)}
  </details>;
}

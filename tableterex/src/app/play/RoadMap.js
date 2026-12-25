import { useState, useRef, useEffect } from "react";
import { PowerList } from "./PowerShots";
import { equipMove, technique } from "./techniques.mjs";
import { Portrait, Roster } from "./Roster";
import { BuildGuide } from "./Fusion";
import BallGallery from "./BallGallery";
import { Glyph, Orb } from "./CombatHud";
import { elements, floors, trials, rubbers, perks } from "./combat.mjs";
import {
  battle,
  tactics,
  briefing,
  difficulty,
  blades,
  choices,
  chooseBlade,
  complete,
  current,
  day,
  districts,
  locations,
  nodes,
  opponent,
  region,
  relics,
  travel,
  unlocked,
  visited,
} from "./road.mjs";
import { Landscape, Landmark } from "./DistrictArt";
import "./road.css";

function Atlas({ r, area, selected, select, available }) {
  const frame = useRef(null);
  const list = nodes(r, area),
    path = visited(r, area);
  const focus = list.find((n) => n.id === selected);
  useEffect(() => {
    const el = frame.current;
    if (el && focus) el.scrollLeft = (focus.x / 1080) * el.scrollWidth - el.clientWidth * 0.5;
  }, [focus]);
  return (
    <div className="rt-window" ref={frame}>
      <div className="rt-canvas">
        <Landscape area={area} list={list} path={path} available={available} selected={selected} />
        {list.map((n) => {
          const active = selected === n.id,
            won = path.includes(n.id);
          const status = won
            ? "done"
            : n.id === r.road.active || available.includes(n.id)
              ? "open"
              : "future";
          const name = n.kind === "boss" ? floors[n.opponent].name : locations[n.kind];
          return (
            <button
              key={n.id}
              className={"rt-pin " + status + " " + n.kind}
              aria-pressed={active}
              aria-label={
                name +
                " · stop " +
                (n.step + 1) +
                (won ? " · cleared" : status === "open" ? " · available" : "")
              }
              style={{ left: n.x / 10.8 + "%", top: n.y / 5.4 + "%" }}
              onClick={() => select(n.id)}
            >
              <Landmark node={n} />
              <span>
                {won ? "✓ " : ""}
                {name}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Headquarters({ r, act, close, reset, options, pick, legacy }) {
  const w = r.road,
    fresh = !w.active && !complete(r);
  return (
    <div className="rl-cover">
      <div role="dialog" aria-label="Club HQ" className="rt-hq">
        <div>
          <h3>Club HQ</h3>
          <button onClick={close} aria-label="Close HQ">
            ×
          </button>
        </div>
        <Roster label="Your player" value={options.player} choose={pick} />
        <PowerList r={r} player={options.player} select={slot=>act(equipMove,slot)}/>
        <h4>Racket · {w.blade}</h4>
        {fresh ? (
          <div className="rt-blades">
            {Object.entries(blades).map(([name, text], i) => (
              <button
                key={name}
                disabled={i > (w.career.best || 0)}
                onClick={() => act(chooseBlade, name)}
                aria-pressed={name === w.blade}
              >
                {name}
                <small>
                  {i > (w.career.best || 0) ? "Beat " + floors[districts[i - 1].boss].name : text}
                </small>
              </button>
            ))}
          </div>
        ) : (
          <p>{blades[w.blade]}</p>
        )}
        {["FH", "BH"].map((k) => (
          <p key={k}>
            <b>
              {k} · {r.team[0][k]} +{w[k] * 4}
            </b>{" "}
            {rubbers[r.team[0][k]]?.[1]}
          </p>
        ))}
        {w.spin > 0 && <p>Spin school · +{w.spin * 8} damage on loop or push winners.</p>}
        {r.team[0].perks.map((k) => (
          <p key={k}>
            <b>{k}</b> · {perks[k]}
          </p>
        ))}
        <h4>Relics · {w.relics.length}</h4>
        {w.relics.length === 0 ? (
          <p>Win an Elite Arena or Street Cup to collect a relic.</p>
        ) : (
          w.relics.map((k) => (
            <p key={k}>
              <b>{k}</b> · {k === "Phoenix Feather" && w.revived ? "Used" : relics[k]}
            </p>
          ))
        )}
        <h4>Career · {w.career.best || 0} / 5 champions</h4>
        <p>
          {districts.map((d, i) => (i < w.career.best ? "✓ " : "") + floors[d.boss].name).join(" · ")}
        </p>
        <p>
          Travel takes half a day. Each extra day adds 5 HP to Ezra in Rival Club. TT Grounds earn 16
          rep, tougher matches earn 20 and other visits earn 6. Reach 40 for shop discounts and 65 for
          double grants.
        </p>
        {fresh && (
          <label>
            Difficulty · higher levels add fused serves and 15 HP per level
            <select value={r.lap || 0} onChange={(e) => act(difficulty, Number(e.target.value))}>
              <option value="0">Standard</option>
              {Array.from({ length: w.career.legend || 1 }, (_, i) => (
                <option value={i + 1} key={i}>
                  {w.career.legend ? "Legend " + (i + 1) : "Challenge"}
                </option>
              ))}
            </select>
          </label>
        )}
        {legacy && <button onClick={legacy}>Resume classic six-floor save</button>}
        <button onClick={reset}>New run</button>
        <button className="rl-primary" onClick={close}>
          Back to map
        </button>
      </div>
    </div>
  );
}

function Destination({ r, node, allowed, go, refocus, area }) {
  const live = current(r),
    playing = live?.id === node.id;
  const foe = battle(node) && (playing ? r.road.foe : opponent(r, node));
  const rule = foe && trials[foe.rule];
  const boss = node.kind === "boss";
  const title = boss ? districts[area].venue : locations[node.kind];
  const wave = node.kind === "street" && (!playing || !r.road.wave);
  return (
    <aside className="rt-dest" aria-live="polite">
      <div className="rt-info">
        <small>
          {playing ? "In progress" : allowed ? "Next stop" : "Route preview"} · {node.step + 1}/8
        </small>
        <h3>{title}</h3>
        {!foe && (
          <div className="rt-story">
            <Landmark node={node} />
            <p>{briefing[node.kind]}</p>
          </div>
        )}
        {node.kind === "rival" && (
          <p>
            Ezra · {r.road.rivals} previous wins · +{r.road.delay * 5} HP from delays
          </p>
        )}
        {foe && (
          <div className="rt-foe">
            <Portrait name={foe.name} />
            <div>
              <b>
                {foe.name} · {playing ? r.team[1].hp : foe.hp} HP
              </b>
              <span>
                <Glyph name={foe.element} /> {elements[foe.element][1]}
              </span>
              <span>{foe.FH === "Standard" ? foe.BH : foe.FH} rubber</span>
            </div>
          </div>
        )}
        {foe && (
          <p>
            {wave
              ? "Two opponents in a row. HP carries over. "
              : node.kind === "street"
                ? "Final opponent. "
                : ""}
            {rule ? (
              <>
                <b>{rule[0]}</b> · {rule[1]}
              </>
            ) : (
              elements[foe.element][2]
            )}
          </p>
        )}
        {foe?.tactic && <p className="ps-tactic"><b>{foe.tactic}</b> · {tactics[foe.tactic]}
          {foe.boss && " At half HP, every serve is powered and attacks go wider."}</p>}
        {foe && (
          <div className="rt-prize">
            +{foe.prize} coins ·{" "}
            {boss
              ? area === 4
                ? "Legend mode"
                : "Full recovery"
              : ["secret", "street", "elite"].includes(node.kind)
                ? "Relic + draft"
                : "Pick a reward"}
          </div>
        )}
      </div>
      {allowed || playing ? (
        foe ? (
          <button className="rl-primary" onClick={() => go(0, true)}>
            {playing ? "Continue" : !complete(r) ? "Start run" : boss ? "Play final" : "Play match"} →
          </button>
        ) : (
          <div className="rt-options">
            {choices(r, node).map((o, i) => (
              <button key={i} disabled={o.disabled} onClick={() => go(i, false)}>
                {o.label}
                {o.cost > 0 && " · " + o.cost + " coins"}
                <small>{o.detail}</small>
              </button>
            ))}
          </div>
        )
      ) : (
        <>
          <p>
            {visited(r, area).includes(node.id)
              ? "Location cleared."
              : node.kind === "secret" && r.road.elites < 2
                ? "Beat two elites to unlock this arena. " + r.road.elites + "/2"
                : area !== region(r)
                  ? "Previewing another district."
                  : foe
                    ? "Follow the connected stops to get here."
                    : choices(r, node)
                        .map((o) => o.label)
                        .join(" / ")}
          </p>
          <button onClick={refocus}>Return to route</button>
        </>
      )}
    </aside>
  );
}

export default function RoadMap({
  r,
  act,
  play,
  exit,
  friends,
  reset,
  options,
  pick,
  gallery,
  browse,
  practice,
  legacy,
}) {
  const [panel, open] = useState(null),
    [guide, show] = useState(null);
  const [focus, select] = useState(null);
  const w = r.road,
    here = region(r);
  const area = focus ? Number(focus[0]) : here;
  const available = nodes(r)
    .filter((n) => unlocked(r, n))
    .map((n) => n.id);
  const selected = focus || w.active || available[0];
  const node = nodes(r, area).find((n) => n.id === selected);
  const refocus = () => select(null);
  if (guide) return <BuildGuide r={r} act={act} pair={guide} close={() => show(null)} />;
  return (
    <div className="rt-page">
      <div className="rt-wrap">
        <div className="rt-bar">
          <button onClick={exit} aria-label="Back to lobby">
            ←
          </button>
          <div>
            <small>Tabletrex / {r.lap ? "Legend " + r.lap : "Combat"}</small>
            <h3>
              Road to <em>Legend</em>
            </h3>
          </div>
          <div className="rt-stats">
            <span>Day {day(r)}</span>
            <span>{r.team[0].hp} HP</span>
            <span>◉ {r.coins}</span>
          </div>
          <button onClick={() => open("hq")}>
            <Portrait name={options.player} /> Club HQ
          </button>
        </div>
        <nav className="rt-tabs" aria-label="Districts">
          {districts.map((d, i) => (
            <button
              key={i}
              aria-pressed={area === i}
              onClick={() => select(i === here ? null : nodes(r, i)[0].id)}
            >
              <span>{i < here ? "✓" : "0" + (i + 1)}</span>
              {d.name}
            </button>
          ))}
        </nav>
        <div className="rt-main">
          <div className="rt-board">
            <div className="rt-strip">
              <b>{districts[area].name}</b>
              <span>{w.rep[area]} rep</span>
              <span>{visited(r, area).length}/8 stops</span>
            </div>
            <Atlas {...{ r, area, selected, select, available }} />
            <div className="rt-hint">
              <button onClick={refocus}>◎ My route</button>
              <span>
                {area !== here
                  ? area < here
                    ? "District cleared"
                    : "District preview · Beat " + floors[districts[here].boss].name + " to advance"
                  : w.contract
                    ? "Contract · Win with 50+ HP for 12 coins"
                    : w.note}
              </span>
            </div>
          </div>
          <Destination
            {...{ r, node, area, refocus }}
            allowed={available.includes(selected)}
            go={(index, fight) => {
              if (!w.active) act(travel, selected, index);
              if (fight) play(true);
            }}
          />
        </div>
        <div className="rt-tools">
          <button onClick={() => open("hq")}>
            {w.blade} · {r.team[0].FH} / {r.team[0].BH}
          </button>
          <button onClick={() => show([])}>
            {r.pocket.map((k, i) => (
              <Orb key={i} name={k} />
            ))}{" "}
            Balls & fusion
          </button>
          <button onClick={() => browse(r.pocket[0] || "Fire")}>Ball gallery</button>
          <button className="ps-map" onClick={()=>open("hq")}>
            <Glyph name={technique(options.player).color}/> Power · {technique(options.player,w.selected).name}
          </button>
          <button onClick={friends}>Multiplayer ↗</button>
        </div>
      </div>
      {panel && (
        <Headquarters
          {...{ r, act, options, pick, legacy }}
          close={() => open(null)}
          reset={() => {
            open(null);
            reset();
          }}
        />
      )}
      {gallery && (
        <BallGallery
          initial={gallery}
          close={() => browse(null)}
          onPractice={practice}
          onBuild={
            w.active || complete(r)
              ? null
              : (pair) => {
                  browse(false);
                  show(pair);
                }
          }
        />
      )}
    </div>
  );
}

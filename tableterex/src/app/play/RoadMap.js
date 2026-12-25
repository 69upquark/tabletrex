import { useState, useRef, useEffect } from "react";
import { PowerList, ShotArt } from "./PowerShots";
import { Collection } from "./Momentum";
import { selectedShot } from "./momentum.mjs";
import { equipMove } from "./techniques.mjs";
import { Portrait, Roster } from "./Roster";
import { BuildGuide } from "./Fusion";
import BallGallery from "./BallGallery";
import { Glyph, Orb, Sheet } from "./CombatHud";
import { elements, floors, trials, rubbers, perks } from "./combat.mjs";
import {
  encounter, encounters, battle,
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
          const room = n.id === r.road.active ? r.road.match?.event : encounter(n);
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
                (room ? " · " + encounters[room][0] : "") +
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
              {room && !won && <strong className="rt-room-tag" style={{"--room":encounters[room][3]}}>
                ✦ {encounters[room][2]}
              </strong>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const bladeStats = [
  "5 opening shield",
  "+9 smash damage",
  "+12 mm reach",
  "+4 HP on block win",
  "+12% tracking",
  "+12 first win",
];
const bladeColors = ["#f9bc72", "#75c9ff", "#a4e8a0", "#ff7955", "#ede9a9", "#c2a7ff"];

function RacketShelf({ r, act, fresh }) {
  const w = r.road;
  return (
    <>
      <div className="hq-blades">
        {Object.entries(blades).map(([name, text], i) => {
          const locked = i > (w.career.best || 0) && name !== w.blade;
          if (!fresh && w.blade !== name) return null;
          return (
            <button
              key={name}
              type="button"
              title={text}
              disabled={locked || !fresh}
              aria-pressed={name === w.blade}
              onClick={() => act(chooseBlade, name)}
            >
              <span className="hq-blade" aria-hidden="true" style={{ "--wood": bladeColors[i] }} />
              <span>
                {name}
                <small>{locked ? "Beat " + floors[districts[i - 1].boss].name : bladeStats[i]}</small>
              </span>
            </button>
          );
        })}
      </div>
      {["FH", "BH"].map((k) => {
        const name = r.team[0][k];
        return (
          <div className="hq-rubber" key={k}>
            <Sheet name={name} face={k} />
            <div>
              <span>{k}</span> {name} {w[k] > 0 && " +" + w[k] * 4}
              {rubbers[name] && <small>{rubbers[name][1]}</small>}
            </div>
          </div>
        );
      })}
      {w.spin > 0 && <p>Spin school · +{w.spin * 8} loop and push damage</p>}
      <details className="ps-guide">
        <summary>Perks & relics · {r.team[0].perks.length + w.relics.length}</summary>
        {r.team[0].perks.map((k) => (
          <p key={k}>
            <b>{k}</b> · {perks[k]}
          </p>
        ))}
        {!w.relics.length && <p>Win an Elite Arena or Street Cup for a relic.</p>}
        {w.relics.map((k) => (
          <p key={k}>
            <b>{k}</b> · {k === "Phoenix Feather" && w.revived ? "Used" : relics[k]}
          </p>
        ))}
      </details>
    </>
  );
}

function Headquarters({ r, act, close, reset, options, pick, legacy, initial }) {
  const w = r.road,
    fresh = !w.active && !complete(r);
  const [tab, switchTab] = useState(initial);
  return (
    <div className="rl-cover">
      <div
        role="dialog"
        aria-label="Club HQ"
        aria-modal="true"
        className="rt-hq"
        onKeyDown={(e) => {
          if (e.key === "Escape") close();
        }}
      >
        <div className="hq-head">
          <h3>
            Club <em>HQ</em>
          </h3>
          <button onClick={close} aria-label="Close HQ">
            ×
          </button>
        </div>
        <nav className="hq-tabs" aria-label="Club HQ sections">
          {[
            ["hq", "Power shots", "Volt"],
            ["racket", "Racket", "workshop"],
            ["mastery", "Mastery", "Bloom"],
            ["career", "Career", "Shatter"],
          ].map(([id, title, icon]) => (
            <button key={id} aria-pressed={tab === id} onClick={() => switchTab(id)}>
              <Glyph name={icon} />
              {title}
            </button>
          ))}
        </nav>
        <div className="hq-body" key={tab}>
          {tab === "hq" ? (
            <>
              <Roster label="Your player" value={options.player} choose={pick} />
              <PowerList r={r} player={options.player} select={(slot) => act(equipMove, slot)} />
            </>
          ) : tab === "mastery" ? (
            <Collection r={r} act={act} hero={options.player} />
          ) : tab === "racket" ? (
            <RacketShelf {...{ r, act, fresh }} />
          ) : (
            <>
              <h4>Champions · {w.career.best || 0} / 5</h4>
              <div className="hq-titles">
                {districts.map((d, i) => (
                  <span key={d.name} data-won={i < w.career.best}>
                    <Portrait name={floors[d.boss].name} />
                    {i < w.career.best ? "✓ " : ""}
                    {floors[d.boss].name}
                  </span>
                ))}
              </div>
              {fresh && (
                <label>
                  Difficulty
                  <select value={r.lap || 0} onChange={(e) => act(difficulty, Number(e.target.value))}>
                    <option value="0">Standard</option>
                    {Array.from({ length: w.career.legend || 1 }, (_, i) => (
                      <option value={i + 1} key={i}>
                        {w.career.legend ? "Legend " + (i + 1) : "Challenge"}
                      </option>
                    ))}
                  </select>
                  <small>Higher levels add fused serves and 15 HP per level.</small>
                </label>
              )}
              <details className="ps-guide">
                <summary>Travel & reputation</summary>
                <p>Each trip takes half a day. Extra days give Ezra 5 HP each in Rival Club.</p>
                <p>
                  Earn 16 rep at TT Grounds, 20 in tougher matches and 6 at other stops. Reach 40 for
                  shop discounts and 65 for double grants.
                </p>
              </details>
              {legacy && <button onClick={legacy}>Resume classic six-floor save</button>}
              <button onClick={reset}>New run</button>
            </>
          )}
        </div>
        <button className="rl-primary hq-done" onClick={close}>
          Back to map →
        </button>
      </div>
    </div>
  );
}

function Destination({ r, node, allowed, go, refocus, area }) {
  const live = current(r),
    playing = live?.id === node.id;
  const foe = (battle(node) || playing) && (playing ? r.road.foe : opponent(r, node));
  const rule = foe && trials[foe.rule];
  const boss = node.kind === "boss";
  const special = playing ? r.road.match?.event : encounter(node);
  const title = playing && special ? encounters[special][0] : boss ? districts[area].venue : locations[node.kind];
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
        {special && (playing || !allowed) && <p className="rt-room-note" style={{"--room":encounters[special][3]}}>
          ✦ {encounters[special][0]} · {encounters[special][1]}
        </p>}
        {node.kind === "rival" && !playing && (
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
        {foe?.tactic && (
          <p className="ps-tactic">
            <b>{foe.tactic}</b> · {tactics[foe.tactic]}
            {foe.boss && " Phase 2 at 60% HP · powered serves at half · final rush at 25%."}
          </p>
        )}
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
          <div className="rt-options">
            {!playing && special && <RoomButton id={special} play={() => go(1, true)} />}
            <button className="rl-primary" onClick={() => go(0, true)}>
              {playing ? "Continue" : !complete(r) ? "Start run" : boss ? "Play final" : special ? "Standard match" : "Play match"} →
            </button>
          </div>
        ) : (
          <div className="rt-options">
            {special && <RoomButton id={special} play={() => go(2, true)} />}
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

function RoomButton({ id, play }) {
  const [name, rule, , color] = encounters[id];
  return <button className="rt-event" style={{"--room":color, "--art":`url(/rally/rooms/${id}-preview.webp)`}} onClick={play}>
    <strong>{name} →</strong><small>{rule}</small>
  </button>;
}

export default function RoadMap({
  rooms, showRooms, tryRoom,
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
      <div className="rt-wrap" inert={rooms}>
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
              <button className="rt-rooms-btn" onClick={() => showRooms(true)}>✦ Special rooms</button>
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
          <button onClick={() => open("racket")}>
            {w.blade} · {r.team[0].FH} / {r.team[0].BH}
          </button>
          <button onClick={() => show([])}>
            {r.pocket.map((k, i) => (
              <Orb key={i} name={k} />
            ))}{" "}
            Balls & fusion
          </button>
          <button onClick={() => browse(r.pocket[0] || "Fire")}>Ball gallery</button>
          <button className="ps-map" onClick={() => open("hq")}>
            <ShotArt player={options.player} slot={w.selected} /> {w.selected === w.dealt ? "Draw +1" : "Power"} ·{" "}
            {selectedShot(r, options.player, w.selected).name}
          </button>
          <button onClick={friends}>Multiplayer ↗</button>
        </div>
      </div>
      {rooms && <div className="rl-cover">
        <section className="rt-hq rt-rooms" role="dialog" aria-modal="true" aria-label="Special rooms" onKeyDown={e => { if (e.key === "Escape") showRooms(false); }}>
          <div><h3>Special rooms</h3><button autoFocus onClick={() => showRooms(false)}>Back to map</button></div>
          <p>Practice with full HP. Your run stays saved.</p>
          <div className="rt-options">
            {Object.keys(encounters).map(id => <RoomButton key={id} id={id} play={() => tryRoom(id)} />)}
          </div>
          <p>To earn rewards, choose a ✦ room on your route from stop 3.</p>
        </section>
      </div>}
      {panel && (
        <Headquarters
          initial={panel}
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

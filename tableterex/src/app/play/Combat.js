import { useState } from "react";
import {
  createRun,
  floors,
  recipes,
  perks,
  rubbers,
  elements,
  draft,
  stop,
  advance,
  take,
  canFuse,
} from "./combat.mjs";
import CombatMatch from "./CombatMatch";
import { Roster } from "./Roster";
import "./combat.css";

const key = "tt-combat-v1";
export function checkpoint(r) {
  try {
    localStorage.setItem(key, JSON.stringify(r));
    if (r.phase === "won") localStorage.setItem("tt-combat-champion", "1");
  } catch {}
}
function restore() {
  try {
    const r = JSON.parse(localStorage.getItem(key));
    // A saved fight on the old fifth floor is already facing Rex.
    if (r?.version === 1) {
      if (r.floor === 4) r.floor = floors.findIndex((f) => f.name === "Rex");
      r.version = 2;
    }
    if (
      r?.version === 2 &&
      floors[r.floor] &&
      r.team?.length === 2 &&
      Array.isArray(r.pocket)
    )
      return r;
  } catch {}
  return createRun();
}
const paths = {
  Fire: "M13 2c1 6-4 6-3 11 2-1 3-2 4-4 7 6 5 12-2 13 2-2 2-4 0-6-1 3-4 3-3 6C1 19 4 12 6 10c0 2 1 3 2 3-2-5 4-7 5-11Z",
  Ice: "M12 1v22M9 4l3 3 3-3M9 20l3-3 3 3M2 6l20 12M3 10l4-1-1-4M18 19l-1-4 4-1M22 6L2 18M18 5l-1 4 4 1M3 14l4 1-1 4",
  Volt: "M14 1 4 14h7l-1 9 10-13h-7Z",
  Venom: "M12 1Q4 12 5 16a7 7 0 0 0 14 0Q20 12 12 1ZM8 15l2 2m4 0 2-2",
  Gravity: "M22 10C18-3 0 2 3 15c2 11 20 8 17-3-2-8-15-5-11 2 2 4 8 0 4-2",
  Steam: "M5 19q-4-3 0-7t0-7m7 16q-4-4 0-9t0-9m7 16q-4-3 0-7t0-7",
  Thunder: "M13 2 6 14h6l-1 8 7-12h-6ZM2 5l4 3m12 8 4 3",
  rest: "M2 5v16m20 0v-8H2m0 4h20M6 12V9h4v3m3 0V8h6l3 4",
  workshop:
    "M3 3l6 6m4 4 8 8m-3-18a5 5 0 0 0-6 6l-10 10 3 3 10-10a5 5 0 0 0 6-6l-3 3-3-3Z",
  shop: "M1 3h3l4 13h11l3-10H5M9 20h1m7 0h1",
  Shatter: "M12 1 9 10l-7-2 6 6-3 7 8-5 7 4-3-7 5-6-8 2Z",
  "Static Shield": "M12 2 3 5v6q0 7 9 11 9-4 9-11V5Z",
  Adrenaline: "M2 12h5l3-9 4 18 3-9h5",
  flip: "M2 11A10 10 0 0 1 20 6m0-5v6h-6m8 6A10 10 0 0 1 4 18m0 5v-6h6",
};
export function Glyph({ name }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill={
        ["Fire", "Volt", "Wildfire"].includes(name) ? "currentColor" : "none"
      }
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ color: elements[name]?.[0] }}
    >
      <path d={paths[name] || paths.Fire} />
    </svg>
  );
}
export function Orb({ name }) {
  return (
    <span
      className={"rc-orb " + name}
      style={{ "--tint": elements[name]?.[0] || "#fff4de" }}
    >
      <Glyph name={name} />
    </span>
  );
}
export function Sheet({ name, face }) {
  return <span className={"rc-sheet " + (face || "") + " " + name} />;
}
function Build({ r }) {
  const p = r.team[0];
  return (
    <div className="rc-build">
      <b>{p.hp} / 100 HP</b>
      <span>FH · {p.FH}</span>
      <span>BH · {p.BH}</span>
      <span>{p.perks.join(" · ")}</span>
      <span>
        {r.pocket.map((k, i) => (
          <Orb key={i} name={k} />
        ))}{" "}
        {r.pocket.length}/4
      </span>
      <b>◉ {r.coins}</b>
    </div>
  );
}
function Card({ item }) {
  const { type, name } = item;
  return (
    <>
      <div className="rc-display">
        {type === "rubber" ? (
          <Sheet name={name} />
        ) : type === "pack" ? (
          <Orb name={name} />
        ) : (
          <Glyph name={name} />
        )}
      </div>
      <small>
        {type === "rubber"
          ? rubbers[name][0] + " rubber"
          : type === "pack"
            ? "Serve pack"
            : "Passive"}
      </small>
      <strong>
        {name}
        {type === "pack"
          ? " ×2"
          : name === "Cryo"
            ? "-Pips"
            : name === "Magma"
              ? " Sponge"
              : name === "Mirror"
                ? " Glass"
                : name === "Vampire"
                  ? " Tacky"
                  : ""}
      </strong>
      <p>{rubbers[name]?.[1] || elements[name]?.[2] || perks[name]}</p>
      {item.cost > 0 && <b>{item.sold ? "Equipped" : "◉ " + item.cost}</b>}
    </>
  );
}
function Offers({ r, act }) {
  const [index, choose] = useState(-1),
    [slot, select] = useState(""),
    [discard, drop] = useState([]);
  const p = r.team[0],
    item = r.offers[index],
    shop = r.phase === "shop";
  const reset = () => {
    choose(-1);
    drop([]);
    select("");
  };
  const full = r.offers.filter((o) => o.sold).length >= 2;
  if (item) {
    const { type, name } = item,
      need = type === "pack" ? Math.max(0, r.pocket.length - 2) : 0;
    const slots =
      type === "rubber"
        ? rubbers[name][0].split("/")
        : type === "perk" && p.perks.length === 3
          ? p.perks
          : [];
    return (
      <div className="rc-confirm rc-glass">
        <article>
          <Card item={item} />
        </article>
        <div>
          {!!slots.length && (
            <>
              <h3>Replace one</h3>
              {slots.map((k) => (
                <button
                  key={k}
                  aria-pressed={slot === k}
                  onClick={() => select(k)}
                >
                  {p[k] ? k + " · " + p[k] : k} → {name}
                </button>
              ))}
            </>
          )}
          {need > 0 && (
            <>
              <h3>Remove {need} to fit</h3>
              {r.pocket.map((k, i) => (
                <button
                  key={i}
                  aria-pressed={discard.includes(i)}
                  onClick={() =>
                    drop(
                      discard.includes(i)
                        ? discard.filter((x) => x !== i)
                        : [...discard, i].slice(-need),
                    )
                  }
                >
                  {k} · {i + 1}
                </button>
              ))}
            </>
          )}
          <p>
            {shop
              ? "Balance after purchase · " + (r.coins - item.cost)
              : "Free floor reward"}
          </p>
          <button
            className="rl-primary"
            disabled={(!!slots.length && !slot) || discard.length !== need}
            onClick={() => {
              act(take, index, slot, discard);
              reset();
            }}
          >
            {shop ? "Buy" : "Confirm"} →
          </button>
          <button onClick={reset}>Cancel</button>
        </div>
      </div>
    );
  }
  return (
    <>
      <div className="rc-grid">
        {r.offers.map((o, i) => (
          <button
            key={i}
            disabled={full || o.sold || o.cost > r.coins}
            onClick={() => choose(i)}
          >
            <Card item={o} />
          </button>
        ))}
      </div>
      {shop && (
        <button className="rl-primary" onClick={() => act(advance)}>
          Leave shop →
        </button>
      )}
    </>
  );
}
function Intermission({ r, act }) {
  if (r.phase === "draft" || r.phase === "shop")
    return <Offers r={r} act={act} />;
  const available = Object.keys(recipes).some((k) => canFuse(r, k));
  if (r.phase === "route")
    return (
      <>
        <div className="rc-grid">
          {["rest", "workshop", "shop"].map((k, i) => (
            <button
              key={k}
              disabled={i === 1 && !available}
              onClick={() => act(stop, k)}
            >
              <Glyph name={k} />
              <strong>{k}</strong>
              <p>
                {
                  [
                    "+" + Math.min(35, 100 - r.team[0].hp) + " HP",
                    available
                      ? "Fuse two charges for free"
                      : "Needs Ice + Fire or Volt",
                    "Buy up to two upgrades",
                  ][i]
                }
              </p>
            </button>
          ))}
        </div>
        <button onClick={() => act(stop, "skip")}>Skip stop →</button>
      </>
    );
  return (
    <>
      <div className="rc-grid">
        {Object.entries(recipes).map(([k, [a, b]]) => (
          <button
            key={k}
            disabled={!canFuse(r, k)}
            onClick={() => act(advance, k)}
          >
            <span className="rc-recipe">
              <Orb name={a} /> + <Orb name={b} /> → <Orb name={k} />
            </span>
            <small>
              {a} + {b}
            </small>
            <strong>{elements[k][1]}</strong>
            <p>{elements[k][2]}</p>
            <b>{canFuse(r, k) ? "Fuse & continue →" : "Missing charges"}</b>
          </button>
        ))}
      </div>
      <button onClick={() => act(advance)}>Leave workshop →</button>
    </>
  );
}
function MapScreen({ r, start }) {
  const [view, focus] = useState(r.floor);
  const f = floors[view];
  return (
    <>
      <div className="rc-roster">
        {floors.map(({ name, hp, element }, i) => (
          <button key={name} aria-pressed={i === view} onClick={() => focus(i)}>
            <span
              className="rc-character"
              style={{
                backgroundImage:
                  "url(/rally/players/" + name.toLowerCase() + ".webp)",
              }}
            />
            <strong>
              0{i + 1} {name}
            </strong>
            <span>{i < r.floor ? "Cleared" : hp + " HP"}</span>
            <Glyph name={element} />
          </button>
        ))}
      </div>
      <div className="rc-tip">
        <b>
          {f.element} · {f.FH === "Standard" ? f.BH : f.FH}
        </b>{" "}
        {f.tip}
      </div>
      <button className="rl-primary" onClick={start}>
        {r.id ? "Continue" : "Start run"} · {floors[r.floor].name} →
      </button>
    </>
  );
}
export default function Combat({ options, exit, pick, friends }) {
  const [r, set] = useState(restore),
    [live, play] = useState(false),
    [confirm, ask] = useState(false);
  const fresh = () => {
    const next = createRun();
    checkpoint(next);
    set(next);
    ask(false);
  };
  const act = (fn, ...args) => {
    const next = structuredClone(r);
    fn(next, ...args);
    checkpoint(next);
    set(next);
  };
  const map = ["ready", "settled", "intro"].includes(r.phase);
  const end = ["won", "lost", "ko"].includes(r.phase);
  if (live)
    return (
      <CombatMatch
        initial={r}
        options={options}
        exit={exit}
        finish={(next) => {
          set(next);
          play(false);
        }}
      />
    );
  return (
    <div className="rc-screen">
      <header>
        <button onClick={exit} aria-label="Back to lobby">
          ←
        </button>
        <span>Roguelike Combat</span>
        <button className="rl-fight-link" onClick={friends}>Multiplayer</button>
        {r.id > 0 && !end && <button onClick={() => ask(true)}>New run</button>}
      </header>
      <section>
        <h2>
          {map
            ? "The six floors"
            : {
                draft: "Pick one",
                route: "Next stop",
                shop: "Club shop",
                workshop: "Workshop / Fusion",
                won: "Champion",
                lost: "Run over",
                ko: "Floor clear",
              }[r.phase]}
        </h2>
        {(!map || r.id > 0) && <Build r={r} />}
        {map ? (
          <>
            <Roster label="Your player" value={options.player} choose={pick} />
            <MapScreen key={r.seed} r={r} start={() => play(true)} />
          </>
        ) : end ? (
          <div className="rc-result rc-glass">
            <small>
              Floor 0{r.floor + 1} · {floors[r.floor].name}
            </small>
            <strong>
              {r.team[0].hp} HP <span> / </span> {r.team[1].hp} HP
            </strong>
            <p>
              {r.result.reason} · {r.result.loss} HP
            </p>
            {r.phase === "ko" ? (
              <>
                <b>+6 Club Coins</b>
                <button className="rl-primary" onClick={() => act(draft)}>
                  Pick reward →
                </button>
              </>
            ) : (
              <>
                <p>
                  {r.stats.dealt} damage dealt · {r.stats.longest} best rally ·{" "}
                  {r.stats.rallies} rallies
                </p>
                {r.phase === "won" && <b>Champion badge earned</b>}
                <button className="rl-primary" onClick={fresh}>
                  New run
                </button>
              </>
            )}
            <button onClick={exit}>Back to lobby</button>
          </div>
        ) : (
          <Intermission r={r} act={act} />
        )}
      </section>
      {confirm && (
        <div className="rl-cover">
          <div className="rc-result rc-glass">
            <h3>Replace your saved run?</h3>
            <button className="rl-primary" onClick={fresh}>
              Start fresh
            </button>
            <button onClick={() => ask(false)}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}

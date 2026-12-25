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
import { Glyph, Orb, Sheet } from "./CombatHud";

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

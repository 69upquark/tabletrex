import { useCallback, useState } from "react";
import { useCourtMusic } from "./useCourtMusic";
import {
  createRun,
  selectKit,
  floors,
  trial, toggleTrial, climb, rivalFor,
  perks,
  rubbers,
  elements,
  draft, reroll,
  stop,
  advance,
  take,
} from "./combat.mjs";
import { initShots } from "./techniques.mjs";
import { PowerTraining } from "./PowerShots";
import { MatchStats } from "./Momentum";
import RoadMap from "./RoadMap";
import { exhibition, startRoad, afterPick, current, leave, claim, bank, complete, districts, region } from "./road.mjs";
import { possible } from "./fusion.mjs";
import { kits } from "./combatKits.mjs";
import { BuildGuide, RecipePicker } from "./Fusion";
import BallGallery from "./BallGallery";
import CombatMatch from "./CombatMatch";
import { playerAsset } from "./players.mjs";
import { Roster } from "./Roster";
import { Glyph, Orb, Sheet } from "./CombatHud";

const key = "tt-combat-v1";
const campaign = "tt-road-v1";
const record = "tt-road-career";
export function checkpoint(r) {
  try {
    localStorage.setItem(r.road ? campaign : key, JSON.stringify(r));
    if (r.road?.career) localStorage.setItem(record, JSON.stringify(r.road.career));
    if (r.phase === "won") localStorage.setItem("tt-combat-champion", "1");
  } catch {}
}
function starter(lap = 0) {
  const run = createRun();
  selectKit(run, kits.Fire, "Fire", "Ice");
  let career;
  try { career = JSON.parse(localStorage.getItem(record)) || {}; } catch {}
  startRoad(run, career);
  run.lap = lap;
  return run;
}
function restore(slot=campaign) {
  try {
    const r = JSON.parse(localStorage.getItem(slot));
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
    ) {
      initShots(r);
      return r;
    }
  } catch {}
  return slot === key ? null : starter();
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
      {item.rarity != null && <span className="mx-rarity">{["Rare","Epic · +6 HP","Legendary · +12 HP · +5 coins"][item.rarity]}</span>}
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
function Offers({ r, act, player }) {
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
  if(index===-2) return <PowerTraining {...{r,act,player}} close={reset}/>;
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
                  {elements[k][1]} · {i + 1}
                </button>
              ))}
            </>
          )}
          <p>
            {shop
              ? "Balance after purchase · " + (r.coins - item.cost)
              : "Free match reward"}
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
            key={o.name + i}
            className={o.rarity != null ? "mx-card" : undefined} data-grade={o.rarity}
            style={{"--order":i}}
            disabled={full || o.sold || o.cost > r.coins}
            onClick={() => choose(i)}
          >
            <Card item={o} />
          </button>
        ))}
      </div>
      {!shop && r.road && <div className="rc-tools">
        <button onClick={()=>choose(-2)}>Train a power shot</button>
        {!r.road.rerolled && <button disabled={r.coins < 15} onClick={()=>act(reroll)}>Reroll · 15 coins</button>}
        <button onClick={()=>act(bank)}>Skip reward · +3 coins</button>
      </div>}
      {shop && (
        <button className="rl-primary" onClick={() => act(r.road ? leave : advance)}>
          Leave shop →
        </button>
      )}
    </>
  );
}
function Intermission({ r, act, player }) {
  if (r.phase === "draft" || r.phase === "shop")
    return <Offers r={r} act={act} player={player} />;
  const available = possible(r.pocket).length > 0;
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
                      ? "Fuse two balls and earn 2 coins"
                      : "Needs two base balls",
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
  return <RecipePicker pocket={r.pocket} label="Fuse & continue · +2 coins"
    close={() => act(r.road ? leave : advance)} confirm={key => act(r.road ? leave : advance, key)} />;
}
function MapScreen({ r, start, act, children, gallery, browse, practice }) {
  const [view, focus] = useState(r.floor);
  const [guide, show] = useState(null);
  const rivals = floors.map((_, i) => rivalFor(r, i));
  const f = rivals[view];
  const rule = trial({ ...r, floor: view });
  if (guide) return <BuildGuide r={r} act={act} pair={guide} close={() => show(null)} />;
  return (
    <>
      {children}
      <div className="rc-roster">
        {rivals.map(({ name, hp, element }, i) => (
          <button key={name} aria-pressed={i === view} onClick={() => focus(i)}>
            <span
              className="rc-character"
              style={{
                backgroundImage: "url(" + playerAsset(name, "webp") + ")",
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
          {elements[f.element][1]} · {f.FH === "Standard" ? f.BH : f.FH}
        </b>{" "}
        {rule ? <>{elements[f.element][2]}<br/><b>{rule[0]}</b> · {rule[1]}</> : f.tip}
      </div>
      <div className="rc-tools">
        <button onClick={() => show([])}>Balls & fusion · {r.id ? "8 × 8" : r.pocket.join(" + ")}</button>
        <button onClick={() => browse(r.pocket[0] || "Fire")}><Orb name="FireGale" /> Ball gallery</button>
        {!r.id && <button aria-pressed={!!r.lap} onClick={() => act(toggleTrial)}>
          Challenge · {r.lap ? "On" : "Off"}
        </button>}
      </div>
      {gallery && <BallGallery initial={gallery} close={() => browse(null)} onPractice={practice}
        onBuild={r.id ? null : pair => { browse(false); show(pair); }} />}
      <button className="rl-primary" onClick={start}>
        {r.id ? "Continue" : "Start run"} · {floors[r.floor].name} →
      </button>
    </>
  );
}
export default function Combat({ options, exit, pick, friends }) {
  const [classic] = useState(()=>restore(key));
  const [gallery, browse] = useState(null);
  const [rooms, showRooms] = useState(false);
  const [demoRoom, setRoom] = useState(null);
  const [demo, practice] = useState(null);
  const [r, set] = useState(restore),
    [live, play] = useState(false),
    [confirm, ask] = useState(false);
  useCourtMusic("battle", !live && !demo && !demoRoom);
  const closeRoom = useCallback(() => setRoom(null), []);
  const finishMatch = useCallback((next) => {
    set(next);
    play(false);
  }, []);
  const fresh = (lap = 0) => {
    const next = starter(typeof lap === "number" ? lap : 0);
    checkpoint(next);
    set(next);
    ask(false);
  };
  const act = (fn, ...args) => {
    const next = structuredClone(r);
    fn(next, ...args);
    if (next.road) afterPick(next);
    checkpoint(next);
    set(next);
  };
  const map = ["map", "ready", "settled", "intro"].includes(r.phase);
  const end = ["won", "lost", "ko"].includes(r.phase);
  if (demoRoom) return <CombatMatch initial={demoRoom} exhibition options={options} exit={closeRoom} finish={closeRoom} />;
  if (demo) return <CombatMatch practice={demo} options={options}
    exit={() => { browse(demo); practice(null); }} />;
  if (live)
    return (
      <CombatMatch
        initial={r}
        options={options}
        exit={exit}
        finish={finishMatch}
      />
    );
  if (r.road && map && !confirm) return <RoadMap
    key={r.seed+"-"+complete(r)}
    {...{r,act,play,exit,friends,options,pick,gallery,browse,practice,rooms,showRooms}}
    tryRoom={key => setRoom(exhibition(r, key))}
    legacy={classic?.id ? ()=>set(restore(key)) : null}
    reset={()=>ask(true)} />;
  const wave = r.road && current(r)?.kind === "street" && !r.road.wave;
  return (
    <div className="rc-screen">
      <header>
        <button onClick={exit} aria-label="Back to lobby">
          ←
        </button>
        <span>Roguelike Combat</span>
        <button className="rl-fight-link" onClick={friends}>Multiplayer</button>
        {!r.road ? <button onClick={()=>set(restore())}>Road to Legend</button> :
          r.id > 0 && !end && <button onClick={() => ask(true)}>New run</button>}
      </header>
      <section>
        <h2>
          {map
            ? r.lap ? "Challenge · Lap " + r.lap : "The six floors"
            : {
                draft: "Pick one",
                route: "Next stop",
                shop: "Club shop",
                workshop: "Workshop / Fusion",
                won: "Champion",
                lost: "Run over",
                ko: r.road ? "Match won" : "Floor clear",
              }[r.phase]}
        </h2>
        {(!map || r.id > 0) && <Build r={r} />}
        {r.road && r.phase==="draft" && <div className="rc-tip">{r.road.note}</div>}
        {map ? (
          r.road ? null : <MapScreen key={r.seed} r={r} act={act} start={() => play(true)}
            gallery={gallery} browse={browse} practice={practice}>
            <Roster label="Your player" value={options.player} choose={pick} />
          </MapScreen>
        ) : end ? (
          <div className="rc-result rc-glass">
            <small>
              {r.road ? districts[region(r)].name+" · Stop "+Math.min(40,complete(r)+1) : "Floor 0"+(r.floor+1)} · {floors[r.floor].name}
            </small>
            <strong>
              {r.team[0].hp} HP <span> / </span> {r.team[1].hp} HP
            </strong>
            <p>
              {r.result.reason} · {r.result.loss} HP
            </p>
            <MatchStats r={r} />
            {r.phase === "ko" ? (
              <>
                <b>{wave?"Street Cup · 1 / 2":"+"+(r.road?.foe.prize ?? 6)+" Club Coins"}</b>
                <button className="rl-primary" onClick={() => act(r.road ? claim : draft)}>
                  {wave?"Next opponent":r.road&&current(r).kind==="boss"?"Claim title":"Pick reward"} →
                </button>
              </>
            ) : (
              <>
                <p>
                  {r.stats.dealt} damage dealt · {r.stats.longest} best rally ·{" "}
                  {r.stats.rallies} rallies
                </p>
                {r.road && <p>{complete(r)} / 40 stops · {r.road.relics.length} relics · {r.road.career.best || 0} career titles</p>}
                {r.phase === "won" && r.road && <>
                  <b>Legend {(r.lap||0)+1} unlocked</b>
                  <p>New route, tougher opponents and fused serves in every match.</p>
                  <button className="rl-primary" onClick={()=>fresh((r.lap||0)+1)}>Play Legend {(r.lap||0)+1} →</button>
                </>}
                {r.phase === "won" && !r.road && <>
                  <b>Champion badge earned</b>
                  <p>Keep your build, restore HP and face fused serves with a new rule on every floor.</p>
                  <button className="rl-primary" onClick={() => act(climb)}>
                    Continue climb · Lap {(r.lap || 0) + 1} →
                  </button>
                </>}
                <button className="rl-primary" onClick={()=>r.road?fresh():set(restore())}>
                  {r.road?"New run":"Road to Legend"}
                </button>
              </>
            )}
            <button onClick={exit}>Back to lobby</button>
          </div>
        ) : (
          <Intermission r={r} act={act} player={options.player} />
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

import { useState, useEffect, useRef } from "react";
import { PowerList, ShotMeter } from "./PowerShots";
import { equipMove, training } from "./techniques.mjs";
import { music } from "./music.mjs";
import { courtSound } from "./courtSound.mjs";
import { Duel } from "./combatEngine.mjs";
import { dt, interpolate, clamp } from "./simulation.mjs";
import { elements, charge, pot, floors, rubbers, trial, perks, enraged } from "./combat.mjs";
import { districts, region, complete, current, locations, blades, relics, tactics } from "./road.mjs";
import { court } from "./court";
import { loadClub } from "./club";
import { combatFX } from "./combatFX";
import { checkpoint } from "./Combat";
import { Charges, Glyph, HP, Racket } from "./CombatHud";
import { ServeFusion } from "./Fusion";

function hud(g) {
  const r = g.r;
  return {
    slot:r.road?.selected, drawn:r.road?.dealt === r.road?.selected, energy:r.road?.charge, armed:!!g.armedMove, rage:enraged(r),
    team: r.team,
    events: r.events,
    phase: g.phase,
    pot: pot(r),
    loaded: r.loaded,
    pocket: r.pocket,
    tag: g.phase === "live" ? r.shot.tag : g.phase === "serve" ? charge(r) : null,
    result: g.event,
    face: g.face(0),
    locked: g.manual,
    cue: g.cue?.until > g.time ? g.cue.text : "",
  };
}
export default function CombatMatch({ initial, options, exit, finish, practice }) {
  const [g] = useState(() => {
    const duel = practice ? Duel.practice(practice, options) :
      new Duel(structuredClone(initial), options, checkpoint);
    duel.sound = courtSound(options.volume);
    return duel;
  });
  const [ui, set] = useState(() => hud(g)),
    [menu, show] = useState("loading");
  useEffect(() => {
    music.soften(!!menu);
  }, [menu]);
  const canvas = useRef(),
    paused = useRef(false);
  const rival = floors[g.r.floor];
  function pause(value) {
    paused.current = value;
    show(value ? "pause" : "");
  }
  useEffect(() => {
    let disposed = false,
      view,
      id,
      last,
      prev = g.snapshot(),
      acc = 0,
      encoded = "",
      x = 0,
      press = null,
      axis = 0,
      point = g.r.id;
    function frame(now) {
      const elapsed = clamp((now - (last || now)) / 1000, 0, 0.1);
      last = now;
      if (!paused.current) {
        view.pace(elapsed);
        acc += elapsed * 0.85;
        while (acc >= dt && g.phase !== "done") {
          if (point !== g.r.id) {
            x = 0;
            point = g.r.id;
          }
          x = clamp(x + axis * dt * 1.65, -0.98, 0.98);
          if (acc < 2 * dt) prev = g.snapshot();
          g.move(x);
          g.step();
          acc -= dt;
        }
        if (g.phase === "done") {
          finish(g.r);
          return;
        }
        const next = JSON.stringify(hud(g));
        if (next !== encoded) {
          set(JSON.parse(next));
          encoded = next;
        }
        view.draw({
          ...interpolate(prev, g.snapshot(), acc / dt),
          combat: g.visual(),
        });
      }
      id = requestAnimationFrame(frame);
    }
    function key(e) {
      if (e.repeat || (e.key === " " && e.target.tagName === "BUTTON" && e.target.matches(":focus-visible"))) return;
      if (e.key === "Escape") {
        pause(!paused.current);
        return;
      }
      if (paused.current) return;
      if (e.key === " ") {
        e.preventDefault();
        g.swing("Drive", axis * 0.7);
      }
      if (e.key.toLowerCase() === "q") g.cycle();
      if (e.key.toLowerCase() === "e") g.powerShot();
      if (e.key.toLowerCase() === "f") g.flip();
      if (/^[1-4]$/.test(e.key)) g.load(+e.key - 1);
      if (e.key === "ArrowLeft" || e.key === "ArrowRight")
        axis = e.key === "ArrowLeft" ? -1 : 1;
    }
    function up(e) {
      if (e.key.startsWith("Arrow")) axis = 0;
    }
    function pointer(e) {
      if (paused.current) return;
      const h = Math.min(innerWidth, innerHeight),
        now = performance.now();
      if (e.type === "pointerdown") {
        if (e.button === 2 || !e.isPrimary) {
          g.flip();
          return;
        }
        if (e.button!==0) return;
        e.target.setPointerCapture(e.pointerId);
        press = [];
        if(e.pointerType==="mouse" && !e.shiftKey && g.powerShot()) press=null;
      }
      if (!e.isPrimary) return;
      if (e.type === "pointermove" || e.type === "pointerdown")
        x =
          ((e.clientX - innerWidth / 2) /
            Math.max(innerWidth / 1.75, innerHeight)) *
          1.06 *
          options.sensitivity;
      if (!press) return;
      press.push([now, e.clientX, e.clientY]);
      while (press.length > 1 && press[0][0] < now - 90) press.shift();
      if (e.type === "pointerup") {
        const [, a, b] = press[0],
          dx = (e.clientX - a) / h,
          dy = (b - e.clientY) / h;
        if(e.pointerType!=="mouse" && Math.abs(dx)<.04 && Math.abs(dy)<.04 && g.powerShot()) {
          press=null;
          return;
        }
        g.swing(
          dy < -0.045
            ? "Push"
            : dy > 0.055 && Math.abs(dx) > 0.03
              ? "Loop"
              : dy > 0.085
                ? "Smash"
                : "Drive",
          dx * 8,
        );
        press = null;
      }
      if (e.type === "pointercancel") press = null;
    }
    const el = canvas.current,
      blur = () => {
        axis = 0;
        press = null;
        pause(true);
      };
    const names = ["pointerdown", "pointermove", "pointerup", "pointercancel"];
    loadClub(rival.name, options.player)
      .then((source) => {
        if (disposed) return;
        view = court(el, { ...g.o, combatFX }, source);
        g.save(g.r);
        show("");
        names.forEach((n) => el.addEventListener(n, pointer));
        window.addEventListener("keydown", key);
        window.addEventListener("keyup", up);
        window.addEventListener("blur", blur);
        id = requestAnimationFrame(frame);
      })
      .catch((err) => {
        console.error(err);
        if (!disposed) show("error");
      });
    return () => {
      disposed = true;
      cancelAnimationFrame(id);
      view?.dispose();
      names.forEach((n) => el.removeEventListener(n, pointer));
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, [g, options, rival, finish]);
  const { phase, tag, team, result: e } = ui,
    own = phase === "serve";
  return (
    <div className="rc-match">
      <canvas
        ref={canvas}
        className={menu ? undefined : "rl-playing"}
        aria-label="Combat court"
        onContextMenu={(e) => e.preventDefault()}
      />
      <div className="rc-top">
        {team.map((p, i) => (
          <HP
            key={i}
            p={p}
            name={i ? rival.name : "You"}
            events={ui.events.filter((e) => e.i === i)}
          />
        ))}
      </div>
      <div className="rc-center">
        <button aria-label="Pause" onClick={() => pause(true)}>
          {practice ? "Practice" : initial.road ? "Stop " + (complete(initial)+1) : "Floor 0" + (initial.floor + 1)} <span aria-hidden="true">Ⅱ</span>
        </button>
        <b>
          Rally damage <span>{ui.pot}</span>
        </b>
      </div>
      {initial?.road && <ShotMeter player={options.player} slot={ui.slot} drawn={ui.drawn}
        charge={ui.energy} armed={ui.armed} cycle={()=>g.cycle()} rank={training(initial)[ui.slot]}/>}
      <Racket player={team[0]} face={ui.face} locked={ui.locked} flip={() => g.flip()} />
      <div className="rc-bottom">
        {own && initial?.road && !initial.road.path.length && !g.r.point &&
          <p className="ps-hint">Left-click a return for power · Right-click to flip</p>}
        {phase === "break" ? (
          <b role="status">
            {e ? (
              <>
                {team.some((p) => !p.hp) ? "K.O. · " : ""}
                {e.reason} · {e.winner ? "You" : rival.name} −{e.loss} HP
                {e.earned && " · +" + e.earned}
                {e.base && (
                  <small>
                    ({e.base} + {e.bonus}) × {e.mult}
                    {e.blocked ? " − " + e.blocked + " shield" : ""}
                    {e.heal ? " · +" + e.heal + " heal" : ""}
                  </small>
                )}
              </>
            ) : (
              "Let · Replay serve"
            )}
          </b>
        ) : phase === "ready" ? (
          <b>{ui.rage?"Boss surge · Powered serve":"Rival serve"}</b>
        ) : ui.cue ? (
          <b>{ui.cue}</b>
        ) : phase === "live" && tag ? <b><Glyph name={tag} /> {elements[tag][1]}</b> : null}
        {own && (
          <div className="rc-service">
            {practice ? <button onClick={exit}>← Gallery</button> :
              <ServeFusion pocket={ui.pocket} fuse={(a,b) => g.fuse(a,b)} />}
            <p>{tag ? <><Glyph name={tag} /> {elements[tag][1]}</> :
              ui.pocket.length ? "Tap a ball to arm" : "Your serve"}</p>
            <button className="rl-primary" onClick={() => g.swing()}>Serve →</button>
          </div>
        )}
        {practice ? own && <p>{elements[practice][2]}</p> :
          <Charges pocket={ui.pocket} loaded={ui.loaded} arm={own ? i => g.load(i) : null} />}
      </div>
      {menu && (
        <div className="rl-cover">
          <div className={"rc-result rc-glass"+(initial?.road && menu==="pause"?" ps-pause":"")}>
            <h3>
              {menu === "loading"
                ? "Opening court…"
                : menu === "error"
                  ? "Court unavailable"
                  : "Paused"}
            </h3>
            {menu === "pause" && (
              <>
                {initial?.road && <>
                  <b>{districts[region(initial)].name} · {locations[current(initial).kind]}</b>
                  <PowerList r={g.r} locked={ui.armed} player={options.player} select={slot=>{
                    if(g.armedMove) return;
                    equipMove(g.r,slot);
                    if (["ready", "settled"].includes(g.r.phase)) g.save(g.r);
                    set(hud(g));
                  }}/>
                </>}
                <details open={!initial?.road} className="ps-guide ps-notes"><summary>Match rules & gear</summary>
                {initial?.road && <>
                  {initial.road.foe.tactic && <p>{initial.road.foe.tactic} · {tactics[initial.road.foe.tactic]}</p>}
                  <p>{initial.road.blade} · {blades[initial.road.blade]}</p>
                  {initial.road.relics.map(k=><p key={k}>{k} · {relics[k]}</p>)}
                </>}
                {practice ? <p>Test serves repeat without using charges or changing your run.</p> :
                  trial(initial) && <p>{trial(initial).slice(0,2).join(" · ")}</p>}
                <p>
                  Move sideways to block. Press Space to drive. {initial?.road&&"Hold Shift for normal mouse strokes. E arms a charged shot."} Flick up
                  to smash, diagonally up to loop or down to push. Time the
                  stroke after the bounce.
                </p>
                <p>
                  Right-click or F locks the opposite face for one contact. Select a charge
                  with 1–4 or fuse two balls before serving. Each side can
                  launch one powered ball per rally. Win after four returns
                  to earn another ball if you have room.
                </p>
                {[...new Set(ui.pocket)].map(name =>
                  <p key={name}>{elements[name][1]} · {elements[name][2]}</p>
                )}
                {team[0].perks.map(name => <p key={name}>{name} · {perks[name]}</p>)}
                {["FH", "BH"].map((k) => (
                  <p key={k}>
                    {k} · {team[0][k]} {rubbers[team[0][k]]?.[1]}
                  </p>
                ))}
                </details>
                <button className="rl-primary" onClick={() => pause(false)}>
                  Resume
                </button>
              </>
            )}
            <button onClick={exit}>{practice ? "Back to gallery" : "Back to lobby"}</button>
          </div>
        </div>
      )}
    </div>
  );
}

import { useState, useEffect, useRef } from "react";
import { Duel } from "./combatEngine.mjs";
import { dt, interpolate, clamp } from "./simulation.mjs";
import { elements, charge, pot, floors, rubbers } from "./combat.mjs";
import { court } from "./court";
import { loadClub } from "./club";
import { combatFX } from "./combatFX";
import { checkpoint, Glyph, Orb, Sheet } from "./Combat";

function HP({ p, name, events }) {
  const statuses = [
    ["Fire", p.burn, "Burn · " + p.heat + " HP per tick"],
    ["Ice", p.frost, "Frost · slower recovery"],
    ["Venom", p.poison, "Poison · " + 4 * p.stacks + " HP per tick"],
    ["Static Shield", p.shield, "Shield"],
  ];
  return (
    <div className="rc-health">
      <div>
        {name}
        <span>
          <i style={{ width: (p.hp / p.max) * 100 + "%" }} />
        </span>
        {p.hp} / {p.max}
      </div>
      <aside>
        {statuses.map(
          ([k, n, label]) =>
            n > 0 && (
              <button key={k} title={label}>
                <Glyph name={k} />
                {n}
                <em>{label}</em>
              </button>
            ),
        )}
        {[p.FH, p.BH].includes("Magnet") && (
          <b>Magnet {p.mag === 3 ? "+15" : p.mag + "/3"}</b>
        )}
        {events.map((e) => (
          <strong key={e.id}>{e.loss ? "−" + e.loss : "Absorbed"}</strong>
        ))}
      </aside>
    </div>
  );
}
function hud(g) {
  const r = g.r;
  return {
    team: r.team,
    events: r.events,
    phase: g.phase,
    pot: pot(r),
    loaded: r.loaded,
    pocket: r.pocket,
    tag: g.phase === "live" ? r.shot.tag : charge(r),
    result: g.event,
    face: g.face(0),
    locked: g.manual,
    cue: g.cue?.until > g.time ? g.cue.text : "",
    point: r.point,
  };
}
export default function CombatMatch({ initial, options, exit, finish }) {
  const [g] = useState(() => new Duel(structuredClone(initial), options, checkpoint));
  const [ui, set] = useState(() => hud(g)),
    [menu, show] = useState("loading");
  const canvas = useRef(),
    paused = useRef(false);
  const rival = floors[initial.floor];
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
      if (e.repeat) return;
      if (e.key === "Escape") {
        pause(!paused.current);
        return;
      }
      if (paused.current) return;
      if (e.key === " ") {
        e.preventDefault();
        g.swing("Drive", axis * 0.7);
      }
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
        e.target.setPointerCapture(e.pointerId);
        press = [];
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
        checkpoint(g.r);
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
        aria-label="Combat court"
        onContextMenu={(e) => e.preventDefault()}
      />
      <div className="rc-top">
        {team.map((p, i) => (
          <HP
            key={i}
            p={p}
            name={i ? rival.name : options.player}
            events={ui.events.filter((e) => e.i === i)}
          />
        ))}
      </div>
      <div className="rc-center">
        <button aria-label="Pause" onClick={() => pause(true)}>
          Floor 0{initial.floor + 1}　Ⅱ
        </button>
        <b>
          Rally damage <span>{ui.pot}</span>
        </b>
        {phase === "break" ? (
          <b role="status">
            {e ? (
              <>
                {team.some((p) => !p.hp) ? "K.O. · " : ""}
                {e.reason} · {e.winner ? "You" : rival.name} −{e.loss} HP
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
          <b>Rival serve</b>
        ) : own && initial.floor === 0 && !ui.point ? (
          <b>Win a rally · 15 damage</b>
        ) : ui.cue ? (
          <b>{ui.cue}</b>
        ) : null}
      </div>
      <div className="rc-side">
        {["FH", "BH"].map((k) => (
          <button
            key={k}
            title={rubbers[team[0][k]]?.[1]}
            aria-pressed={ui.face === k}
            onClick={() => {
              if (ui.face !== k) g.flip();
            }}
          >
            <Sheet name={team[0][k]} face={k} />
            <span>
              {k}
              {ui.locked && ui.face === k ? " •" : ""}
              <small>{team[0][k]}</small>
            </span>
          </button>
        ))}
      </div>
      <button className="rc-flip" onClick={() => g.flip()}>
        <Glyph name="flip" /> Flip
      </button>
      <div className="rc-bottom">
        {tag && phase !== "break" && (
          <b>
            <Glyph name={tag} />
            {elements[tag][1]}
            {own && <small>{elements[tag][2]}</small>}
          </b>
        )}
        {own && (
          <>
            <p>
              {!ui.point
                ? "Move to block · Flick up to smash · F to flip"
                : "Your serve"}{" "}
              {ui.pocket.length ? "· Tap a ball to arm" : ""}
            </p>
            <div>
              {ui.pocket.map((k, i) => (
                <button
                  key={i}
                  aria-label={k + " " + (i + 1)}
                  aria-pressed={ui.loaded === i}
                  onClick={() => g.load(i)}
                >
                  <Orb name={k} />
                </button>
              ))}
              <button className="rl-primary" onClick={() => g.swing()}>
                Serve →
              </button>
            </div>
          </>
        )}
      </div>
      {menu && (
        <div className="rl-cover">
          <div className="rc-result rc-glass">
            <h3>
              {menu === "loading"
                ? "Opening court…"
                : menu === "error"
                  ? "Court unavailable"
                  : "Paused"}
            </h3>
            {menu === "pause" && (
              <>
                <p>
                  Move sideways to block. Tap or press Space to drive. Flick up
                  to smash, diagonally up to loop or down to push. Time the
                  stroke after the bounce.
                </p>
                <p>
                  F locks the opposite face for one contact. Select a charge
                  with 1–4 before serving. Tap again to cancel.
                </p>
                {["FH", "BH"].map((k) => (
                  <p key={k}>
                    {k} · {team[0][k]} {rubbers[team[0][k]]?.[1]}
                  </p>
                ))}
                <button className="rl-primary" onClick={() => pause(false)}>
                  Resume
                </button>
              </>
            )}
            <button onClick={exit}>Back to lobby</button>
          </div>
        </div>
      )}
    </div>
  );
}

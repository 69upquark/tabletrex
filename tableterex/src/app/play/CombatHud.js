import { elements, rubbers, recipes } from "./combat.mjs";
import "./combat.css";

const paths = {
  Gale: "M2 8h12a3 3 0 1 0-3-3M3 12h16a2 2 0 1 0-2-2M6 16h9a3 3 0 1 1-3 3",
  Bloom: "M12 21Q1 19 2 8q7 0 10 9 3-9 10-9 1 11-10 13ZM8 10q0-4 4-8 4 4 4 8",
  Echo: "M3 11v2m4-7v12m5-16v20m5-16v12m4-7v2",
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
  if (recipes[name]) return <span className="rc-duo">{recipes[name].map((v,i) => <Glyph key={i} name={v} />)}</span>;
  name = ({ Rhythm: "Echo", Rooted: "Bloom", Slipstream: "Gale" })[name] || name;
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
      title={elements[name]?.slice(1).join(" · ")}
      style={{ "--tint": elements[name]?.[0] || "#fff4de",
        ...(recipes[name] && { background: "linear-gradient(125deg," +
          recipes[name].map(v => elements[v][0]).join(",") + ")" }) }}
    >
      <Glyph name={name} />
    </span>
  );
}
export function Sheet({ name, face }) {
  return <span className={"rc-sheet " + (face || "") + " " + name} />;
}
export function HP({ p, name, events = [] }) {
  const statuses = [
    ["Fire", p.burn, "Burn · " + p.heat + " HP per tick"],
    ["Ice", p.frost, "Frost · slower recovery"],
    ["Venom", p.poison, "Poison · " + 4 * p.stacks + " HP per tick"],
    ["Static Shield", p.shield, "Shield"],
  ];
  return (
    <div className="rc-health">
      <div>
        <span className="rc-name" title={name}>{name}</span>
        <span className="rc-meter" role="meter" aria-label={name + " health"}
          aria-valuenow={p.hp} aria-valuemin={0} aria-valuemax={p.max}>
          <i style={{ width: (p.hp / p.max) * 100 + "%" }} />
          <span>{p.hp} / {p.max}</span>
        </span>
      </div>
      <aside>
        {statuses.map(
          ([k, n, label]) =>
            n > 0 && (
              <button key={k} aria-label={label + " · " + n}
                style={{ "--effect": elements[k]?.[0] || "#ffc16c" }}>
                <Glyph name={k} />
                {n > 1 && <span>{n}</span>}
                <em>{label}</em>
              </button>
            ),
        )}
        {p.mag > 0 && (
          <b>Magnet {p.mag === 3 ? "+15" : p.mag + "/3"}</b>
        )}
        {events.map((e) => (
          <strong key={e.id}>{e.loss ? "−" + e.loss : "Absorbed"}</strong>
        ))}
      </aside>
    </div>
  );
}
export function Racket({ player, face, locked, flip }) {
  return (
    <>
      <div className="rc-side">
        {["FH", "BH"].map((k) => (
          <button
            key={k}
            title={rubbers[player[k]]?.[1]}
            aria-pressed={face === k}
            onClick={(event) => {
              event.currentTarget.blur();
              if (face !== k) flip();
            }}
          >
            <Sheet name={player[k]} face={k} />
            <span>
              {k}
              {locked && face === k ? " •" : ""}
              <small>{player[k]}</small>
            </span>
          </button>
        ))}
      </div>
      <button className="rc-flip" onClick={(event) => { event.currentTarget.blur(); flip(); }}>
        <Glyph name="flip" /> Flip
      </button>
    </>
  );
}

export function Charges({ pocket, loaded, arm }) {
  if (!pocket.length) return null;
  return (
    <div className="rc-charges" role="group" aria-label="Elemental serves">
      {pocket.map((name, i) => (
        <button key={i} aria-label={(recipes[name] ? elements[name][1] : name) + " " + (i + 1)}
          aria-pressed={loaded === i} disabled={!arm}
          title={elements[name].slice(1).join(" · ")}
          onClick={(event) => { event.currentTarget.blur(); arm(i); }}>
          <Orb name={name} />
        </button>
      ))}
    </div>
  );
}

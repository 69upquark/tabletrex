import { useEffect, useRef, useState } from "react";
import * as T from "three";
import { ballIds, skins } from "./ballSkins.mjs";
import { ballFinish } from "./ballFinish";
import { elements } from "./combat.mjs";
import { recipes, fusionKey } from "./fusion.mjs";
import { Orb } from "./CombatHud";
import "./ballGallery.css";

function Turntable({ id }) {
  const canvas = useRef(null), current = useRef(id);
  useEffect(() => { current.current = id; }, [id]);
  useEffect(() => {
    const el = canvas.current;
    let renderer;
    try {
      renderer = new T.WebGLRenderer({ canvas: el, antialias: true, alpha: true });
    } catch { return; } // The static, shaded atlas tile is already in place.
    renderer.setSize(448,448,false);
    renderer.outputColorSpace = T.SRGBColorSpace;
    const camera = new T.OrthographicCamera(-1,1,1,-1,.1,10);
    camera.position.z = 4;
    const world = new T.Scene();
    const sphere = new T.Mesh(new T.SphereGeometry(1,80,56), new T.MeshStandardMaterial());
    world.add(sphere);
    const draw = ballFinish(sphere.material);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let selected, frame, last = -Infinity, down, yaw = 0, pitch = 0;
    function tick(t) {
      frame = requestAnimationFrame(tick);
      if (current.current !== selected) {
        selected = current.current;
        down = null;
        yaw = pitch = 0;
        last = -Infinity;
      }
      if (t - last < (down ? 15 : 33)) return;
      const idle = reduced.matches || down ? 0 : .17 * Math.sin(t / 1100);
      if (!draw(selected, yaw + idle, pitch)) return;
      renderer.render(world, camera);
      el.style.opacity = 1;
      last = t;
    }
    function start(e) {
      if (!e.isPrimary) return;
      el.setPointerCapture(e.pointerId);
      down = [e.clientX,e.clientY,yaw,pitch];
    }
    function move(e) {
      if (!down || !e.isPrimary) return;
      yaw = down[2] + (e.clientX-down[0])*3/el.clientWidth;
      pitch = down[3] - (e.clientY-down[1])*3/el.clientWidth;
    }
    function end() { down = null; }
    function reset() { yaw = pitch = 0; }
    el.addEventListener("pointerdown",start);
    el.addEventListener("pointermove",move);
    el.addEventListener("lostpointercapture",end);
    el.addEventListener("dblclick",reset);
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("pointerdown",start);
      el.removeEventListener("pointermove",move);
      el.removeEventListener("lostpointercapture",end);
      el.removeEventListener("dblclick",reset);
      sphere.material.dispose();
      sphere.geometry.dispose();
      renderer.dispose();
    };
  }, []);
  return <div className="orb-spin">
    <Orb name={id} />
    <canvas ref={canvas} aria-label={elements[id][1] + " · Drag to rotate"} />
  </div>;
}

const storage = "tt-combat-favorites";
function favorites() {
  try {
    const saved = JSON.parse(localStorage.getItem(storage));
    if (Array.isArray(saved)) return ballIds.filter(key => saved.includes(key));
  } catch {}
  return [];
}

export default function BallGallery({ initial, close, onBuild, onPractice }) {
  const dialog = useRef(null);
  const [chosen, choose] = useState(initial || "Fire");
  const [stars, change] = useState(favorites);
  const [filter, show] = useState("All");
  const [query, search] = useState("");
  const ids = ballIds.filter(key => {
    if (filter === "Saved" && !stars.includes(key)) return false;
    if (filter === "Base" && recipes[key]) return false;
    if (filter === "Fused" && !recipes[key]) return false;
    return [key, ...(recipes[key] || []), ...elements[key].slice(1)].join(" ")
      .toLowerCase().includes(query.toLowerCase().trim());
  });
  const id = ids.includes(chosen) ? chosen : ids[0] || chosen;
  const pair = recipes[id];
  const [tint, name, description] = elements[id];
  const saved = stars.includes(id);
  function favorite() {
    const next = saved ? stars.filter(key => key !== id) : [...stars, id];
    change(next);
    try { localStorage.setItem(storage,JSON.stringify(next)); } catch {}
  }
  useEffect(() => {
    const modal = dialog.current;
    modal.showModal();
    modal.querySelector(".orb-shelf [aria-pressed=true]")?.scrollIntoView({block:"nearest"});
    return () => modal.close();
  }, []);
  function swap() {
    show("All");
    search("");
    choose(fusionKey(pair[1],pair[0]));
  }
  return <dialog className="orb-gallery" ref={dialog} aria-label="Ball gallery"
    onCancel={close} style={{ "--glow": tint }}>
    <div className="orb-head">
      <div>Ball gallery <small>8 base · 64 fused</small></div>
      <button aria-label="Close gallery" onClick={close}>×</button>
    </div>
    <div className="orb-content">
      <div className="orb-feature">
        <div className="orb-stage">
          <span>#{skins[id].number}</span>
          <button aria-label={saved ? "Remove favorite" : "Save favorite"}
            aria-pressed={saved} onClick={favorite}>{saved ? "★" : "☆"}</button>
          <Turntable id={id} />
          <small>Drag to rotate</small>
        </div>
        <div className="orb-copy" aria-live="polite">
          <span>{pair ? pair.join(" + ") : id + " · Base"}</span>
          <strong>{name}</strong>
          <p>{description}</p>
          <div>
            {onPractice && <button onClick={() => onPractice(id)}>Test serve</button>}
            {onBuild && <button className="rl-primary" onClick={() => onBuild(pair || [id])}>Use in build</button>}
            {pair && pair[0] !== pair[1] && <button onClick={swap}>⇄ Reverse</button>}
          </div>
        </div>
      </div>
      <div className="orb-catalog">
        <input type="search" aria-label="Search balls" placeholder="Search by name, element or ability"
          value={query} onChange={e => search(e.target.value)} />
        <div className="orb-tabs">
          {["All","Base","Fused","Saved"].map(label =>
            <button key={label} aria-pressed={filter === label} onClick={() => show(label)}>
              {label === "Saved" ? "★ " : ""}{label}
            </button>)}
        </div>
        <div className="orb-shelf" key={filter + "/" + query}>
          {ids.map(key => <button key={key} aria-pressed={key === id} onClick={() => choose(key)}>
            <Orb name={key} />
            <span>{recipes[key] ? elements[key][1] : key}</span>
            {stars.includes(key) && <i aria-hidden="true">★</i>}
          </button>)}
          {!ids.length && <p>{filter === "Saved" && !stars.length ?
            "Tap the star on a ball to save it on this device." : "No matches. Try a different name or ability."}</p>}
        </div>
      </div>
    </div>
  </dialog>;
}

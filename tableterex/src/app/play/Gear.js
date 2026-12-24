import { useEffect, useRef, useState } from 'react';
import { ALL_PRODUCTS } from '@/data/allProducts';
import { getRubberThicknessOptions } from '@/utils/productOptions';
import { WHATSAPP_PHONE } from '@/utils/whatsapp';
import { court } from './court';

const slots = ['Blade', 'Forehand', 'Backhand'];
const pools = ['Blades', 'Rubbers', 'Rubbers'].map((cat) =>
  ALL_PRODUCTS.filter((p) => p.category === cat),
);
const presets = [/viscaria fl/i, /vega europe/i, /fastarc c-?1/i];
const find = (i, id) => pools[i].find((p) => p.id === id);
function initial(saved) {
  const params = new URLSearchParams(window.location.search);
  const sku = params.get('sku');
  const items = slots.map((_, i) => {
    const linked = i !== 2 && find(i, sku);
    const old = saved?.items[i];
    const product =
      linked || find(i, old?.id) || pools[i].find((p) => presets[i].test(p.name)) || pools[i][0];
    const thickness =
      i && !linked && getRubberThicknessOptions(product).includes(old?.thickness) ? old.thickness : '';
    return { id: product.id, name: product.name, thickness };
  });
  const tint = params.get('color');
  return {
    items,
    red: find(1, sku) && ['Red', 'Black'].includes(tint) ? tint === 'Red' : saved?.red !== false,
  };
}
export default function Gear({ source, saved, save, exit, play }) {
  const [setup, setSetup] = useState(() => initial(saved));
  const [slot, pick] = useState(null);
  const [query, search] = useState('');
  const [failed, fail] = useState(false);
  const canvas = useRef();
  const pose = useRef({ angle: 0.68, split: 0.136 });
  const { items, red } = setup;
  useEffect(() => {
    let view, id;
    try {
      view = court(canvas.current, { red }, source, true);
      function render() {
        view.draw(pose.current);
        id = requestAnimationFrame(render);
      }
      render();
    } catch {
      queueMicrotask(() => fail(true));
    }
    return () => {
      cancelAnimationFrame(id);
      view?.dispose();
    };
  }, [red, source]);
  const change = (i, part) =>
    setSetup({ ...setup, items: items.map((item, j) => (i === j ? { ...item, ...part } : item)) });
  const color = (i) => (i === 0 ? '' : (i === 1) === red ? 'Red' : 'Black');
  const message =
    'Hi TableTrex! Can you confirm stock, thickness and assembly for my Rally Lab setup?\n' +
    items.map((p, i) => [slots[i], p.name, color(i), p.thickness].join(' ')).join('\n');
  function apply(test) {
    save(setup);
    history.replaceState(null, '', '/play');
    if (test) play(setup);
    else exit();
  }
  return (
    <>
      <div className="rl-preview">
        {failed ? (
          <strong>3D preview unavailable</strong>
        ) : (
          <canvas
            ref={canvas}
            onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
            onPointerMove={(e) => {
              if (e.buttons) pose.current.angle += e.movementX * 0.01;
            }}
          />
        )}
        <div className="rl-tools">
          <button onClick={() => (pose.current.angle -= 0.4)} aria-label="Rotate left">
            ↶
          </button>
          <button onClick={() => (pose.current.angle += Math.PI)}>Flip</button>
          <button onClick={() => (pose.current.split = pose.current.split ? 0 : 0.136)}>Layers</button>
          <button onClick={() => (pose.current.angle += 0.4)} aria-label="Rotate right">
            ↷
          </button>
        </div>
      </div>
      <section className="rl-gearbar rl-stack">
        <button onClick={() => (slot === null ? exit() : pick(null))}>
          ← &nbsp; {slot === null ? 'Lobby' : 'My racket'}
        </button>
        <small>TableTrex / Rally Lab</small>
        <h2>{slot === null ? 'My racket' : slots[slot]}</h2>
        {slot === null ? (
          <>
            {items.map((p, i) => (
              <div className="rl-slot" key={i}>
                <button
                  onClick={() => {
                    pick(i);
                    search('');
                  }}
                >
                  <i
                    style={{ background: i ? (color(i) === 'Red' ? '#cc3223' : '#272727') : '#d3a572' }}
                  />
                  <span>
                    <small>
                      {slots[i]} {color(i)}
                    </small>
                    {p.name}
                  </span>
                  ⌄
                </button>
                <div>
                  {i > 0 && (
                    <select
                      aria-label={slots[i] + ' thickness'}
                      value={p.thickness}
                      onChange={(e) => change(i, { thickness: e.target.value })}
                    >
                      <option value="">Thickness · ask</option>
                      {getRubberThicknessOptions(find(i, p.id)).map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </select>
                  )}
                  <a href={'/products/' + p.id} onClick={() => save(setup)}>
                    View product ↗
                  </a>
                </div>
              </div>
            ))}
            <button onClick={() => setSetup({ ...setup, red: !red })}>Swap rubber colours</button>
            <p>
              Generic physics. These components have no measured response data. Confirm variants with the
              workshop.
            </p>
            <button className="rl-primary" onClick={() => apply(true)}>
              Test on table →
            </button>
            <button onClick={() => apply(false)}>Save setup</button>
            <div className="rl-tools">
              <a
                href={'https://wa.me/' + WHATSAPP_PHONE + '?text=' + encodeURIComponent(message)}
                onClick={() => save(setup)}
                target="_blank"
                rel="noreferrer"
              >
                Ask on WhatsApp ↗
              </a>
              <a href={'tel:+' + WHATSAPP_PHONE}>Call</a>
            </div>
          </>
        ) : (
          <>
            <input
              aria-label="Search equipment"
              placeholder="Search equipment"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
            {pools[slot]
              .filter((p) => p.name.toLowerCase().includes(query.trim().toLowerCase()))
              .map((p) => (
                <button
                  key={p.id}
                  onClick={() => {
                    change(slot, { id: p.id, name: p.name, thickness: '' });
                    pick(null);
                  }}
                >
                  {p.name}
                </button>
              ))}
            {!pools[slot].some((p) => p.name.toLowerCase().includes(query.trim().toLowerCase())) && (
              <p>No matching equipment.</p>
            )}
          </>
        )}
      </section>
    </>
  );
}

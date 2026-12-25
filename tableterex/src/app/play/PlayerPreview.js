import { useEffect, useRef, useState } from 'react';
import { loadClub } from './club';
import { court } from './court';
import { Portrait } from './Roster';

export default function PlayerPreview({ name, showcase = false }) {
  const canvas = useRef(null);
  const angle = useRef(-.22);
  const action = useRef(null);
  const [status, setStatus] = useState('');
  useEffect(() => {
    let active = true, view, id, previous = 0;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    function draw(now) {
      if (showcase && now - previous < 1000 / 32) {
        id = requestAnimationFrame(draw);
        return;
      }
      previous = now;
      const t = now / 1000;
      const move = action.current;
      const elapsed = move ? t - move.at : Infinity;
      view.draw({
        angle: angle.current + (showcase && !reduced.matches ? .1 * Math.sin(t * .73) : 0),
        t: reduced.matches ? 0 : t,
        drive: move?.type === 'Drive' ? elapsed : Infinity,
        hurt: move?.type === 'Hurt' ? elapsed : Infinity,
      });
      id = requestAnimationFrame(draw);
    }
    let solar = false;
    try {
      solar = !!JSON.parse(localStorage.getItem('tt-road-career'))?.gear?.[name]?.Solar;
    } catch {}
    loadClub(name).then(source => {
      if (!active) return;
      view = court(canvas.current, { red: true, player: name, showcase, solar }, source, 'player');
      action.current = null;
      setStatus(name);
      id = requestAnimationFrame(draw);
    }).catch(() => { if (active) setStatus('error'); });
    return () => {
      active = false;
      cancelAnimationFrame(id);
      view?.dispose();
    };
  }, [name, showcase]);

  return (
    <div className="rl-stage">
      <canvas ref={canvas} aria-label={name + ' in 3D. Drag to rotate.'}
        onPointerDown={e => e.currentTarget.setPointerCapture(e.pointerId)}
        onPointerMove={e => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) angle.current -= e.movementX * .013;
        }} />
      {showcase ? (status !== name && <Portrait name={name} size={384} />) : status === name ? (
        <>
        <small>Drag to rotate</small>
          <div>
            {['Drive', 'Hurt'].map(type => (
              <button type="button" key={type} onClick={() => {
                action.current = { type, at: performance.now() / 1000 };
              }}>{type}</button>
            ))}
          </div>
        </>
      ) : <span role="status">{status === 'error' ? 'Preview unavailable' : 'Loading ' + name + '…'}</span>}
    </div>
  );
}

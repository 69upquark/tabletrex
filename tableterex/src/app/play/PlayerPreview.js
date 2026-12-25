import { useEffect, useRef, useState } from 'react';
import { loadClub } from './club';
import { court } from './court';

export default function PlayerPreview({ name }) {
  const canvas = useRef(null);
  const angle = useRef(-.22);
  const action = useRef(null);
  const [status, setStatus] = useState('');
  useEffect(() => {
    let active = true, view, id;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    function draw(now) {
      const t = now / 1000;
      const move = action.current;
      const elapsed = move ? t - move.at : Infinity;
      view.draw({
        angle: angle.current,
        t: reduced.matches ? 0 : t,
        drive: move?.type === 'Drive' ? elapsed : Infinity,
        hurt: move?.type === 'Hurt' ? elapsed : Infinity,
      });
      id = requestAnimationFrame(draw);
    }
    loadClub(name).then(source => {
      if (!active) return;
      view = court(canvas.current, { red: true, player: name }, source, 'player');
      action.current = null;
      setStatus(name);
      id = requestAnimationFrame(draw);
    }).catch(() => { if (active) setStatus('error'); });
    return () => {
      active = false;
      cancelAnimationFrame(id);
      view?.dispose();
    };
  }, [name]);

  return (
    <div className="rl-stage">
      <canvas ref={canvas} aria-label={name + ' in 3D. Drag to rotate.'}
        onPointerDown={e => e.currentTarget.setPointerCapture(e.pointerId)}
        onPointerMove={e => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) angle.current -= e.movementX * .013;
        }} />
      {status === name ? (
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

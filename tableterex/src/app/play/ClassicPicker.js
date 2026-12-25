import { useRef, useState } from 'react';
import { classicBalls } from './classic.mjs';
import { bases, fusionKey, recipes } from './fusion.mjs';
import { skins } from './ballSkins.mjs';
import './classic.css';

function Ball({ id }) {
  return <i className="cl-ball" aria-hidden="true" style={skins[id]?.css} />;
}

export default function ClassicPicker({ value, onChange, disabled, online }) {
  const dialog = useRef(null);
  const [[core, mix], setPair] = useState([]);
  const id = fusionKey(core, mix) || core;
  const preview = classicBalls[id];
  const current = classicBalls[value];
  function open() {
    setPair(recipes[value] || [value || 'Fire', value ? null : 'Ice']);
    dialog.current.showModal();
  }
  function equip(ball) {
    onChange(ball);
    dialog.current.close();
  }
  return <>
    <button type="button" className="cl-load" disabled={disabled} onClick={open}>
      <Ball id={value} /><strong>{current?.name || 'Standard ball'}</strong>
      <span>{disabled ? 'Ready' : 'Fuse balls →'}</span>
    </button>
    <dialog ref={dialog} className="cl-dialog" aria-label="Classic serve ball"
      onKeyDown={e => e.stopPropagation()}>
      <header><h3>Fuse balls</h3>
        <button type="button" aria-label="Close" onClick={() => dialog.current.close()}>×</button>
      </header>
      <p>{online ? 'Your serves only.' : 'Both players serve with this ball.'} One special bounce per serve.</p>
      <div className="cl-preview" aria-live="polite" style={{'--hue':preview?.color}}>
        <Ball id={id} />
        <div><strong>{preview?.name}</strong><small>{preview?.detail}</small></div>
      </div>
      {['Core','Fusion'].map((label, i) => (
        <div className="cl-row" role="group" aria-label={label} key={label}>
          <strong>{label} <small>{i ? 'Half strength · tap again to clear' : 'Full strength'}</small></strong>
          <div>{bases.map(name => (
            <button type="button" key={name} aria-pressed={name === (i ? mix : core)}
              onClick={() => setPair(i ? [core, name === mix ? null : name] : [name, mix])}>
              <Ball id={name} />{name}
            </button>
          ))}</div>
        </div>
      ))}
      <footer>
        <button type="button" onClick={() => equip(null)}>Standard</button>
        <button type="button" className="rl-primary" onClick={() => equip(id)}>{mix ? 'Fuse & equip' : 'Equip ball'}</button>
      </footer>
    </dialog>
  </>;
}

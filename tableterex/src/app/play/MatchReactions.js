import { useEffect, useRef, useState } from 'react';
import { Portrait, roster } from './Roster';
import { speak, voiceBank } from './courtSound.mjs';
import { reactionPicker, slotSeconds } from './reactions.mjs';
import './reactions.css';

export default function MatchReactions({ options, players, winner, team = 0, final = false, paused = false }) {
  const [pick] = useState(() => reactionPicker());
  const [cue, show] = useState(null);
  const voice = useRef(null);
  const reacted = useRef(false);
  const lineup = players.join('/');
  const mode = options.reactions ?? 'voice';
  const volume = mode === 'voice' ? options.volume : 0;
  useEffect(() => {
    if (volume) for (const name of lineup.split('/')) if (roster.includes(name)) voiceBank(name);
  }, [lineup, volume]);

  // Let the last syllable finish when a short point break ends. Stop on pause or exit.
  useEffect(() => {
    const stop = () => {
      voice.current?.();
      voice.current = null;
    };
    document.addEventListener('visibilitychange', stop);
    return () => {
      stop();
      document.removeEventListener('visibilitychange', stop);
    };
  }, [paused, volume]);

  useEffect(() => {
    if (winner == null) reacted.current = false;
    if (mode === 'off' || paused || winner == null || reacted.current || document.hidden) return;
    let cancelled = false, hide;
    const clear = () => {
      cancelled = true;
      clearTimeout(hide);
      show(null);
    };
    const start = setTimeout(() => {
      if (cancelled || document.hidden) return;
      reacted.current = true;
      const now = performance.now();
      const next = pick(lineup.split('/'), winner, final, now);
      if (!next) return;
      show(next);
      hide = setTimeout(clear, 2150);
      if (volume) voiceBank(next.name)?.then(buffer => {
        // A late download must never interrupt the following rally.
        if (cancelled || performance.now() - now >= 280) return;
        voice.current?.();
        voice.current = speak(buffer, next.index * slotSeconds, slotSeconds, volume);
      });
    }, 50);
    document.addEventListener('visibilitychange', clear);
    return () => {
      clearTimeout(start);
      document.removeEventListener('visibilitychange', clear);
      clear();
    };
  }, [lineup, winner, final, pick, volume, mode, paused]);

  if (!cue || paused || winner == null) return null;
  const near = cue.seat % 2 === team;
  return (
    <div className="rl-reaction" data-near={near} data-won={cue.won} role="status">
      <Portrait name={cue.name} size={80} />
      <div><span>{cue.name}</span>{cue.line}</div>
      <span aria-hidden="true">{cue.emoji}</span>
    </div>
  );
}

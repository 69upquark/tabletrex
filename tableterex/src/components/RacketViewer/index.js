'use client';
import { useState, useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import CalloutOverlay from './CalloutOverlay';
import { LEVEL_CONFIGS } from './racketConfigs';
import CanvasErrorBoundary from '../CanvasErrorBoundary';
import { dynamicWithRetry } from '@/utils/dynamicRetry';

// Dynamically import 3D canvas to avoid SSR issues
const RacketCanvas = dynamic(() => dynamicWithRetry(() => import('./RacketCanvas')), { ssr: false });

const CANVAS_W = 520;
const CANVAS_H = 380;

// Build callouts from the racket's profile (per-racket specific data)
function buildCalloutsFromProfile(levelCallouts, profile) {
  if (!profile) return levelCallouts;
  return levelCallouts.map((c) => {
    const key = c.id; // 'sponge' | 'rubber' | 'blade' | 'handle'
    const p = profile[key];
    if (!p) return c;
    return {
      ...c,
      label: p.label || c.label,
      sub:   p.sub   || c.sub,
      val:   p.val,   // 0–100 stat bar value
    };
  });
}

export default function RacketViewer({ selectedLevel, selectedRacket }) {
  const [displayLevel,  setDisplayLevel]  = useState(selectedLevel);
  const [displayRacket, setDisplayRacket] = useState(selectedRacket);
  const [phase,         setPhase]         = useState('enter');
  const [hasEntered,    setHasEntered]    = useState(false);
  const containerRef = useRef(null);
  const prevLevel  = useRef(selectedLevel);
  const prevRacket = useRef(selectedRacket?.id);

  // ── Viewport-Gated WebGL Lazy Mounting (triggerOnce: true) ───────────────
  useEffect(() => {
    const el = containerRef.current;
    if (!el || hasEntered) return;

    if (typeof IntersectionObserver === 'undefined') {
      const t = setTimeout(() => setHasEntered(true), 0);
      return () => clearTimeout(t);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setHasEntered(true);
            observer.disconnect();
            break;
          }
        }
      },
      { rootMargin: '280px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [hasEntered]);

  // ── Animate transition when level OR racket changes ──────────────────────
  useEffect(() => {
    const levelChanged  = selectedLevel !== prevLevel.current;
    const racketChanged = selectedRacket?.id !== prevRacket.current;

    if (!levelChanged && !racketChanged) return;

    prevLevel.current  = selectedLevel;
    prevRacket.current = selectedRacket?.id;

    setPhase('exit');
    const t = setTimeout(() => {
      setDisplayLevel(selectedLevel);
      setDisplayRacket(selectedRacket);
      setPhase('enter');
    }, 150);

    return () => clearTimeout(t);
  }, [selectedLevel, selectedRacket]);

  const cfg = LEVEL_CONFIGS[displayLevel] || LEVEL_CONFIGS['BEGINNER'];

  // Merge per-racket profile into the level's base callouts
  const callouts = buildCalloutsFromProfile(
    cfg.callouts,
    displayRacket?.profile
  );

  // Key to force CalloutOverlay remount on each racket change (re-triggers animation)
  const overlayKey = `${displayLevel}-${displayRacket?.id || 'default'}`;

  return (
    <div className="rv-wrapper" ref={containerRef}>
      <div className="rv-canvas-wrap">
        {hasEntered ? (
          <CanvasErrorBoundary fallback={<div className="rv-placeholder" />}>
            <RacketCanvas config={cfg} />
          </CanvasErrorBoundary>
        ) : (
          <div
            className="rv-placeholder"
            style={{ margin: 0, height: '100%', minHeight: '240px' }}
            aria-hidden="true"
          />
        )}
        <CalloutOverlay
          callouts={callouts}
          activeKey={overlayKey}
          visible={hasEntered && phase === 'enter'}
          canvasW={CANVAS_W}
          canvasH={CANVAS_H}
        />
      </div>
    </div>
  );
}

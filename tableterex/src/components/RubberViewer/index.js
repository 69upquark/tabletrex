'use client';
import { useState, useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import CalloutOverlay from './CalloutOverlay';
import { RUBBER_CONFIGS } from './rubberConfigs';
import CanvasErrorBoundary from '../CanvasErrorBoundary';
import { dynamicWithRetry } from '@/utils/dynamicRetry';

// Dynamically import 3D rubber canvas to avoid SSR issues
const RubberCanvas = dynamic(() => dynamicWithRetry(() => import('./RubberCanvas')), { ssr: false });

const CANVAS_W = 520;
const CANVAS_H = 380;

// Merge per-rubber profile data into the base level callouts
function buildCalloutsFromProfile(levelCallouts, profile) {
  if (!profile) return levelCallouts;
  return levelCallouts.map((c) => {
    const p = profile[c.id]; // 'sponge' | 'topsheet' | 'pips' | 'ittf'
    if (!p) return c;
    return {
      ...c,
      label: p.label || c.label,
      sub:   p.sub   || c.sub,
      val:   p.val,   // 0–100 stat bar value
    };
  });
}

export default function RubberViewer({ selectedStyle, selectedRubber }) {
  const [displayStyle,  setDisplayStyle]  = useState(selectedStyle);
  const [displayRubber, setDisplayRubber] = useState(selectedRubber);
  const [phase,         setPhase]         = useState('enter');
  const [hasEntered,    setHasEntered]    = useState(false);
  const containerRef = useRef(null);
  const prevStyle  = useRef(selectedStyle);
  const prevRubber = useRef(selectedRubber?.id);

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

  useEffect(() => {
    const styleChanged  = selectedStyle   !== prevStyle.current;
    const rubberChanged = selectedRubber?.id !== prevRubber.current;

    if (!styleChanged && !rubberChanged) return;

    prevStyle.current  = selectedStyle;
    prevRubber.current = selectedRubber?.id;

    setPhase('exit');
    const t = setTimeout(() => {
      setDisplayStyle(selectedStyle);
      setDisplayRubber(selectedRubber);
      setPhase('enter');
    }, 150);

    return () => clearTimeout(t);
  }, [selectedStyle, selectedRubber]);

  const cfg = RUBBER_CONFIGS[displayStyle] || RUBBER_CONFIGS['SPIN'];

  // Merge per-rubber profile into the style's base callouts
  const callouts = buildCalloutsFromProfile(
    cfg.callouts,
    displayRubber?.profile
  );

  // Key forces CalloutOverlay remount (re-animates) on every rubber change
  const overlayKey = `${displayStyle}-${displayRubber?.id || 'default'}`;

  return (
    <div className="rv-wrapper" ref={containerRef}>
      <div className="rv-canvas-wrap">
        {hasEntered ? (
          <CanvasErrorBoundary fallback={<div className="rv-placeholder" />}>
            <RubberCanvas config={cfg} />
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

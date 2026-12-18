'use client';
import { useEffect, useRef, useState } from 'react';

// ── Callout Overlay ───────────────────────────────────────────────────────────
// Minimalist, crisp vector callouts anchored to table tennis racket parts.
// Pure white aesthetic: all dots, lines, and typography in #FFFFFF.
// Each callout now includes an animated stat bar that fills to c.val (0–100).
// Sequence per callout:
//   1. Dot spawns on racket part (380ms)
//   2. Line smoothly draws outward (550ms)
//   3. Words + bar blink once as they appear (380ms)
//   4. Bar animates from 0 → val width (600ms ease-out)
// ─────────────────────────────────────────────────────────────────────────────

const ANIM = {
  introDelay: 580,   // wait for 3D model entrance swoop to settle
  dotDelay:   260,   // ms stagger between successive callouts
  dotIn:      380,   // dot scale-in ms
  lineDelay:  240,   // pause after dot before line draws
  lineDraw:   550,   // line draw duration ms
  labelDelay: 80,    // wait after line finishes before word blinks in
  barDelay:   120,   // wait after label before bar fills
};

function smoothstep(t) {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

// Typewriter effect that types smoothly
function useTypewriter(text, active, speed = 30) {
  const [out, setOut] = useState('');
  const timer = useRef(null);
  useEffect(() => {
    clearInterval(timer.current);
    if (!active) return;
    let i = 0;
    timer.current = setInterval(() => {
      i++;
      setOut(text.slice(0, i));
      if (i >= text.length) clearInterval(timer.current);
    }, speed);
    return () => clearInterval(timer.current);
  }, [text, active, speed]);
  return out;
}

// Animated bar width hook — springs from 0 to target over duration
function useBarFill(targetPct, active) {
  const [width, setWidth] = useState(0);
  const rafRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => {
    cancelAnimationFrame(rafRef.current);
    clearTimeout(timerRef.current);
    if (!active) return;

    timerRef.current = setTimeout(() => {
      const t0 = performance.now();
      const dur = 680;
      function step(now) {
        const p = Math.min((now - t0) / dur, 1);
        setWidth(smoothstep(p) * targetPct);
        if (p < 1) {
          rafRef.current = requestAnimationFrame(step);
        }
      }
      rafRef.current = requestAnimationFrame(step);
    }, ANIM.barDelay);

    return () => {
      cancelAnimationFrame(rafRef.current);
      clearTimeout(timerRef.current);
    };
  }, [targetPct, active]);

  return width;
}

function wrapSubLines(text, maxChars = 17) {
  const clean = String(text || '').trim();
  if (!clean || clean.length <= maxChars) return [clean];
  const words = clean.split(/\s+/);
  if (words.length === 1) return [clean];

  let splitIdx = 1;
  let line1 = words[0];
  for (let i = 1; i < words.length; i++) {
    const candidate = `${line1} ${words[i]}`;
    if (candidate.length <= maxChars) {
      line1 = candidate;
      splitIdx = i + 1;
    } else {
      break;
    }
  }
  if (splitIdx >= words.length) return [line1];
  return [line1, words.slice(splitIdx).join(' ')];
}

function CalloutItem({ c, canvasW, canvasH, idx, visible }) {
  const [dotOn,    setDotOn]    = useState(false);
  const [lineProg, setLineProg] = useState(0);
  const [labelOn,  setLabelOn]  = useState(false);
  const rafRef = useRef(null);

  useEffect(() => {
    cancelAnimationFrame(rafRef.current);
    if (!visible) return;

    let t1, t2, t3;
    const delay = ANIM.introDelay + idx * ANIM.dotDelay;

    t1 = setTimeout(() => {
      setDotOn(true);
      t2 = setTimeout(() => {
        const t0 = performance.now();
        function step(now) {
          const p = Math.min((now - t0) / ANIM.lineDraw, 1);
          setLineProg(p);
          if (p < 1) {
            rafRef.current = requestAnimationFrame(step);
          } else {
            t3 = setTimeout(() => setLabelOn(true), ANIM.labelDelay);
          }
        }
        rafRef.current = requestAnimationFrame(step);
      }, ANIM.lineDelay);
    }, delay);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      cancelAnimationFrame(rafRef.current);
    };
  }, [visible, idx]);

  const mainTxt = useTypewriter(c.label, labelOn, 28);
  const subTxt  = useTypewriter(c.sub,   labelOn, 22);

  // Stat bar — only animate when labelOn
  const targetPct = typeof c.val === 'number' ? c.val : 0;
  const barPct = useBarFill(targetPct, labelOn);

  // SVG coordinates on the canvas
  const dotX = c.xNorm * canvasW;
  const dotY = c.yNorm * canvasH;

  const isRight = c.side === 'right';
  const subLines = wrapSubLines(c.sub, isRight ? 19 : 17);
  const subLine1Full = subLines[0] || '';
  const subLine2Full = subLines[1] || '';
  const isTwoLineSub = subLines.length > 1;
  const subLine1Txt = subTxt.slice(0, subLine1Full.length);
  const subLine2Txt =
    isTwoLineSub && subTxt.length > subLine1Full.length + 1
      ? subTxt.slice(subLine1Full.length + 1)
      : '';

  // Crisp vector line: short diagonal then horizontal
  const diagLen  = isRight ? 40 : 26;
  const horizLen = isRight ? 28 : 16;
  const dX       = isRight ? diagLen * 0.70 : -diagLen * 0.70;
  const dY       = -diagLen * 0.52;

  const midX = dotX + dX;
  const midY = dotY + dY;
  let endX = isRight ? midX + horizLen : midX - horizLen;

  // Bar dimensions — rendered in SVG for clean rounded appearance
  const BAR_W = 72;   // px in SVG units
  const BAR_H = 4;    // px in SVG units

  // Approximate width of longest line + stat bar & numeric value to ensure it NEVER clips or folds backwards
  const maxSubChars = Math.max(subLine1Full.length, subLine2Full.length);
  const estWidth = Math.max((c.label || '').length * 7.8, maxSubChars * 5.6, BAR_W + 20);

  let lx = isRight ? endX + 6 : endX - 6;
  const ta = isRight ? 'start' : 'end';

  if (!isRight) {
    const minSafeMargin = 10;
    if (lx - estWidth < minSafeMargin) {
      lx = Math.min(midX - 10, estWidth + minSafeMargin);
      endX = Math.min(midX - 6, lx + 4);
    }
  } else {
    const maxSafeRight = canvasW - 10;
    if (lx + estWidth > maxSafeRight) {
      lx = Math.max(midX + 10, maxSafeRight - estWidth);
      endX = Math.max(midX + 6, lx - 4);
    }
  }

  const pathLen = Math.hypot(midX - dotX, midY - dotY) + Math.abs(endX - midX) + 4;
  const dashOff = pathLen * (1 - smoothstep(lineProg));

  const ds = dotOn ? 1 : 0;

  // Bar x-start depends on text anchor
  const barX = isRight ? lx : lx - BAR_W;
  const barY = isTwoLineSub ? midY + 21 : midY + 12;   // below the sub-label text

  // Filled portion width
  const fillW = (barPct / 100) * BAR_W;

  return (
    <g>
      {/* ── 1. SOLID WHITE DOT on part (no glow) ── */}
      <circle
        cx={dotX}
        cy={dotY}
        r={2.4}
        fill="#FFFFFF"
        style={{
          transform: `scale(${ds})`,
          transformOrigin: `${dotX}px ${dotY}px`,
          transition: `transform ${ANIM.dotIn}ms cubic-bezier(0.16, 1, 0.3, 1), opacity ${ANIM.dotIn}ms ease`,
          opacity: dotOn ? 1 : 0,
        }}
      />

      {/* ── Outer ping ring (clean white, no glow/shadow) ── */}
      <circle
        cx={dotX}
        cy={dotY}
        r={2.4}
        fill="none"
        stroke="#FFFFFF"
        strokeWidth={0.75}
        style={{
          opacity: dotOn ? 0.35 : 0,
          transform: dotOn ? 'scale(2.2)' : 'scale(1)',
          transformOrigin: `${dotX}px ${dotY}px`,
          animation: dotOn ? 'rv-ping 2.6s ease-out infinite' : 'none',
        }}
      />

      {/* ── 2. SOLID WHITE LINE (no glow) ── */}
      <path
        d={`M${dotX},${dotY} L${midX},${midY} L${endX},${midY}`}
        fill="none"
        stroke="#FFFFFF"
        strokeWidth={1.1}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={pathLen}
        strokeDashoffset={dashOff}
      />

      {/* ── 3. WHITE WORDS: Blinks once on appearance (no black box backing) ── */}
      {labelOn && (
        <g
          className="rv-word-group"
          style={{
            animation: 'rv-word-blink 0.38s ease-out forwards',
            pointerEvents: 'none',
          }}
        >
          {/* Main Title (pure white, crisp display font) */}
          <text
            x={lx}
            y={midY - 8}
            textAnchor={ta}
            fill="#FFFFFF"
            style={{
              fontSize: '11.5px',
              fontFamily: "'Bebas Neue', 'Anton', sans-serif",
              letterSpacing: '0.11em',
              fontWeight: 400,
            }}
          >
            {mainTxt}
          </text>

          {/* Subtitle / Spec (crisp white, 2-line wrap for long specs) */}
          <text
            x={lx}
            y={midY + 5}
            textAnchor={ta}
            fill="#FFFFFF"
            style={{
              fontSize: '9px',
              fontFamily: "'Inter', sans-serif",
              letterSpacing: '0.06em',
              opacity: 0.88,
            }}
          >
            <tspan x={lx}>{subLine1Txt}</tspan>
            {isTwoLineSub && subLine2Txt && (
              <tspan x={lx} dy="10">
                {subLine2Txt}
              </tspan>
            )}
          </text>
        </g>
      )}

      {/* ── 4. STAT BAR — animated fill track below label ── */}
      {labelOn && (
        <g style={{ pointerEvents: 'none' }}>
          {/* Track (dim white background rail) */}
          <rect
            x={barX}
            y={barY}
            width={BAR_W}
            height={BAR_H}
            rx={BAR_H / 2}
            fill="rgba(255,255,255,0.18)"
          />
          {/* Fill (bright white animated bar) */}
          <rect
            x={barX}
            y={barY}
            width={Math.max(0, fillW)}
            height={BAR_H}
            rx={BAR_H / 2}
            fill="#FFFFFF"
            style={{ opacity: 0.92 }}
          />
          {/* Value label outside bar (left of bar on left callouts, right of bar on right callouts) */}
          <text
            x={isRight ? barX + BAR_W + 5 : barX - 5}
            y={barY + BAR_H - 0.3}
            textAnchor={isRight ? 'start' : 'end'}
            fill="#FFFFFF"
            style={{
              fontSize: '8px',
              fontFamily: "'Inter', 'Helvetica', sans-serif",
              letterSpacing: '0.04em',
              opacity: 0.78,
            }}
          >
            {Math.round(barPct)}
          </text>
        </g>
      )}
    </g>
  );
}

export default function CalloutOverlay({ callouts, activeKey = 'default', visible = true, canvasW, canvasH }) {
  return (
    <>
      <style>{`
        /* One-time word blink animation on entry */
        @keyframes rv-word-blink {
          0%   { opacity: 0; }
          22%  { opacity: 1; }
          48%  { opacity: 0; }
          72%  { opacity: 1; }
          100% { opacity: 1; }
        }
        @keyframes rv-ping {
          0%   { transform: scale(1);   opacity: 0.40; }
          65%  { transform: scale(2.8); opacity: 0;    }
          100% { transform: scale(1);   opacity: 0;    }
        }
      `}</style>
      <svg
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
          overflow: 'hidden',
          zIndex: 6,
        }}
        viewBox={`0 0 ${canvasW} ${canvasH}`}
        preserveAspectRatio="xMidYMid meet"
      >
        {callouts.map((c, i) => (
          <CalloutItem
            key={`${activeKey}-${c.id}-${i}-${visible}`}
            c={c}
            canvasW={canvasW}
            canvasH={canvasH}
            idx={i}
            visible={visible}
          />
        ))}
      </svg>
    </>
  );
}

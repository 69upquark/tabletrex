'use client';
import { useEffect, useRef, useSyncExternalStore } from 'react';

const FINE_POINTER_QUERY = '(hover: hover) and (pointer: fine)';

function subscribeFinePointer(callback) {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return () => {};
  }
  const mq = window.matchMedia(FINE_POINTER_QUERY);
  if (typeof mq.addEventListener === 'function') {
    mq.addEventListener('change', callback);
    return () => mq.removeEventListener('change', callback);
  }
  mq.addListener(callback);
  return () => mq.removeListener(callback);
}

function getFinePointerSnapshot() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia(FINE_POINTER_QUERY).matches;
}

export default function Cursor() {
  const dotRef  = useRef(null);
  const ringRef = useRef(null);
  const hasFinePointer = useSyncExternalStore(
    subscribeFinePointer,
    getFinePointerSnapshot,
    () => false
  );

  useEffect(() => {
    if (!hasFinePointer) return;
    const dot  = dotRef.current;
    const ring = ringRef.current;
    if (!dot || !ring) return;

    let mx = 0;
    let my = 0;
    let rx = 0;
    let ry = 0;
    let raf = null;

    const animate = () => {
      rx += (mx - rx) * 0.15;
      ry += (my - ry) * 0.15;
      dot.style.left  = mx + 'px';
      dot.style.top   = my + 'px';
      ring.style.left = rx + 'px';
      ring.style.top  = ry + 'px';

      if (Math.abs(mx - rx) > 0.1 || Math.abs(my - ry) > 0.1) {
        raf = requestAnimationFrame(animate);
      } else {
        rx = mx;
        ry = my;
        ring.style.left = rx + 'px';
        ring.style.top  = ry + 'px';
        raf = null;
      }
    };

    const onMove = (e) => {
      mx = e.clientX;
      my = e.clientY;
      dot.style.left = mx + 'px';
      dot.style.top  = my + 'px';
      if (!raf) {
        raf = requestAnimationFrame(animate);
      }
    };

    const onOver = (e) => {
      if (e.target && typeof e.target.closest === 'function' && e.target.closest('a, button, [data-cursor]')) {
        dot.classList.add('hover');
      }
    };

    const onOut = (e) => {
      const from = e.target && typeof e.target.closest === 'function' ? e.target.closest('a, button, [data-cursor]') : null;
      const to = e.relatedTarget && typeof e.relatedTarget.closest === 'function' ? e.relatedTarget.closest('a, button, [data-cursor]') : null;
      if (from && from !== to) {
        dot.classList.remove('hover');
      }
    };

    document.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('mouseover', onOver, { passive: true });
    document.addEventListener('mouseout', onOut, { passive: true });

    return () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseover', onOver);
      document.removeEventListener('mouseout', onOut);
      if (raf) {
        cancelAnimationFrame(raf);
      }
    };
  }, [hasFinePointer]);

  if (!hasFinePointer) return null;
  return (
    <>
      <div className="cursor"      ref={dotRef}  />
      <div className="cursor-ring" ref={ringRef} />
    </>
  );
}

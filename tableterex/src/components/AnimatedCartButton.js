'use client';
import { useState, useRef, useEffect } from 'react';

/**
 * AnimatedCartButton
 *
 * Visual sequence:
 * - Resting state: Earlier white squircle CTA button with cart icon centered (NO text).
 * - Click interaction:
 *   1. The cart icon goes from center to the right edge and exits.
 *   2. It immediately comes back from the left side edge and travels into the center.
 *   3. Upon arriving in the center, it settles with a bounce and a success checkmark appears.
 *   4. After a brief pause, it smoothly resets back to its resting state.
 */
export default function AnimatedCartButton({
  onAddToCart,
  inCart = false,
  ariaLabel = 'Add to cart',
  id,
  className = '',
}) {
  // 'idle' | 'running' | 'success'
  const [animState, setAnimState] = useState('idle');
  const timerRef = useRef([]);

  const clearAllTimers = () => {
    timerRef.current.forEach(clearTimeout);
    timerRef.current = [];
  };

  useEffect(() => {
    return () => clearAllTimers();
  }, []);

  const handleClick = (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (animState !== 'idle') return;

    if (onAddToCart) {
      onAddToCart(e);
    }

    clearAllTimers();

    // ── Phase 1: Center -> Right Edge -> Left Edge -> Center ──
    setAnimState('running');

    // ── Phase 2: Cart arrives in center from left edge (~720ms) ──
    // Show checkmark inside the cart basket
    const t1 = setTimeout(() => {
      setAnimState('success');
    }, 720);

    // ── Phase 3: Reset back to resting state ──
    const t2 = setTimeout(() => {
      setAnimState('idle');
    }, 1500);

    timerRef.current = [t1, t2];
  };

  const isRunning = animState === 'running';
  const isSuccess = animState === 'success';

  return (
    <button
      type="button"
      className={`nl-card-cart-btn ${animState !== 'idle' ? 'is-animating' : ''} ${className}`}
      onClick={handleClick}
      aria-label={ariaLabel}
      id={id}
      disabled={animState !== 'idle'}
    >
      <div className={`nl-cart-lap-wrap ${isRunning ? 'is-running' : isSuccess ? 'is-landed' : ''}`}>
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="nl-cart-icon-svg"
        >
          <circle cx="9" cy="20" r="1.5" fill="#111110" />
          <circle cx="19" cy="20" r="1.5" fill="#111110" />
          <path
            d="M2.5 3.5H5.5L7.9 15.1C8.05 15.8 8.67 16.3 9.4 16.3H18.8C19.5 16.3 20.1 15.83 20.28 15.15L21.8 8.5H6.5"
            stroke="#111110"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M11 11.8L13.2 14L17.6 9.6"
            stroke="#111110"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={`nl-cart-checkmark ${isSuccess ? 'is-visible' : ''}`}
          />
        </svg>
      </div>
    </button>
  );
}

'use client';
import { useState, useRef, useEffect } from 'react';
import { IsometricCartIcon } from '@/components/icons';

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
        <IsometricCartIcon
          size={30}
          showArrow={animState === 'idle'}
          isSuccess={isSuccess}
          className="nl-cart-icon-svg"
        />
      </div>
    </button>
  );
}

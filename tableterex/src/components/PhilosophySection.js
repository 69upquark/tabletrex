'use client';
import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import TornDivider from './TornDivider';

export default function PhilosophySection() {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    // Headline stagger
    gsap.fromTo('.phil-headline span',
      { opacity: 0, y: 80 },
      {
        opacity: 1, y: 0, duration: 1, stagger: 0.12, ease: 'power4.out',
        scrollTrigger: { trigger: '.philosophy-section', start: 'top 75%' },
      }
    );
    // Floating polaroid
    gsap.fromTo('.phil-polaroid',
      { opacity: 0, rotate: -18, scale: 0.85 },
      {
        opacity: 1, rotate: -8, scale: 1, duration: 1.2, ease: 'power3.out',
        scrollTrigger: { trigger: '.philosophy-section', start: 'top 70%' },
      }
    );
    // Polaroid 2
    gsap.fromTo('.phil-polaroid-2',
      { opacity: 0, rotate: 12, scale: 0.85 },
      {
        opacity: 1, rotate: 6, scale: 1, duration: 1.2, delay: 0.2, ease: 'power3.out',
        scrollTrigger: { trigger: '.philosophy-section', start: 'top 70%' },
      }
    );
    // Right text
    gsap.fromTo('.phil-right',
      { opacity: 0, x: 40 },
      {
        opacity: 1, x: 0, duration: 1, ease: 'power3.out',
        scrollTrigger: { trigger: '.philosophy-section', start: 'top 65%' },
      }
    );
    // Philosophy card
    gsap.fromTo('.phil-card',
      { opacity: 0, y: 50 },
      {
        opacity: 1, y: 0, duration: 1, ease: 'power3.out',
        scrollTrigger: { trigger: '.phil-card', start: 'top 80%' },
      }
    );
  }, []);

  return (
    <>
      {/* ── DARK SECTION ── */}
      <section className="philosophy-section" id="philosophy">
        <span className="phil-tag-right">
          PRECISION · SPEED · CONTROL
        </span>

        {/* Main headline */}
        <div className="phil-headline-wrap">
          <h2 className="phil-headline text-display">
            <span>NEW</span><br />
            <span className="phil-accent">GENERATION</span><br />
            <span>TABLE TENNIS</span>
          </h2>

          {/* Floating polaroid image 1 */}
          <div className="phil-polaroid" aria-hidden="true">
            <img
              src="/images/hero-action.webp"
              alt="Table tennis tournament action"
            />
          </div>
        </div>

        {/* Right description */}
        <div className="phil-right">
          <p className="phil-right-text">
            AUTHENTIC GEAR FOR BEGINNERS AND TOURNAMENT PLAYERS — NO NOISE, JUST PERFORMANCE.
          </p>

          {/* Floating polaroid image 2 */}
          <div className="phil-polaroid-2" aria-hidden="true">
            <img
              src="/images/custom-racket.webp"
              alt="Custom assembled pro racket"
            />
          </div>
        </div>

      </section>

      {/* Torn paper transition: Dark -> Cream */}
      <div style={{ background: 'var(--cream)', marginTop: '-3px', marginBottom: '-1px', lineHeight: 0, position: 'relative', zIndex: 5, overflow: 'hidden' }}>
        <TornDivider variant="top" fill="#111110" height={80} variantIndex={1} />
      </div>

      {/* ── CREAM TRANSITION BAND ── */}
      <section className="phil-cream-band">
        {/* GENUINE / PRICING / ASSEMBLY card */}
        <div className="phil-card">
          <div className="phil-card-header">
            <span>GENUINE</span>
            <span>PRICING</span>
            <span>ASSEMBLY</span>
          </div>
          <div className="phil-card-body">
            <p className="phil-card-col">
              Genuine Butterfly, Nittaku, Donic &amp; Tibhar stock.
            </p>
            <p className="phil-card-col">
              Wholesale-direct pricing with full GST invoice.
            </p>
            <p className="phil-card-col">
              Free VOC-free workshop assembly &amp; edge tape.
            </p>
          </div>
        </div>
      </section>

      {/* Torn paper transition: Cream -> Dark */}
      <div style={{ background: 'var(--black)', marginTop: '-3px', marginBottom: '-1px', lineHeight: 0, position: 'relative', zIndex: 5, overflow: 'hidden' }}>
        <TornDivider variant="top" fill="#E8E0D0" height={80} variantIndex={2} />
      </div>
    </>
  );
}

'use client';
import { useEffect } from 'react';
import Link from 'next/link';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export default function Hero() {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
      tl.fromTo('.hero-line-1',      { opacity: 1, y: 12 }, { opacity: 1, y: 0, duration: 0.55 }, 0)
        .fromTo('.hero-line-2',      { opacity: 1, y: 12 }, { opacity: 1, y: 0, duration: 0.55 }, 0.06)
        .fromTo('.hero-text-badge',  { opacity: 1, y: 8 },  { opacity: 1, y: 0, duration: 0.45 }, 0.08)
        .fromTo('.hero-tagline',     { opacity: 1, y: 10 }, { opacity: 1, y: 0, duration: 0.5 }, 0.12)
        .fromTo('.hero-cta-group',   { opacity: 1, y: 10 }, { opacity: 1, y: 0, duration: 0.5 }, 0.16)
        .fromTo('.hero-scroll-hint', { opacity: 1 },        { opacity: 1, duration: 0.4 }, 0.25);

      gsap.to('.hero-bg img', {
        yPercent: 22,
        ease: 'none',
        scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
      });
    });

    return () => ctx.revert();
  }, []);

  return (
    <section className="hero" id="hero">
      <div className="hero-bg">
        <img
          src="/images/hero-action.webp"
          alt="TableTrex tournament table tennis player in action"
          fetchPriority="high"
        />
        <div className="hero-bg-overlay" />
      </div>

      <div className="hero-content">
        <h1 className="hero-headline-wrap" style={{ marginTop: 0, fontWeight: 'inherit' }}>
          <span className="hero-line-1 text-display">PLAY BEYOND</span>
          <span className="hero-line-2 text-display hero-accent">LIMITS</span>
        </h1>

        <div className="hero-text-badge">
          GENUINE PRO TT GEAR · ₹0 INDIA SHIPPING
        </div>

        <p className="hero-tagline">
          Official Butterfly, Nittaku, Donic &amp; Tibhar gear. Free workshop assembly across India.
        </p>

        <div className="hero-cta-group" style={{ flexWrap: 'wrap' }}>
          <Link href="/products" className="btn-primary" id="hero-btn-rackets">
            SHOP RACKETS
          </Link>
          <Link href="/builder" className="btn-outline" id="hero-btn-builder">
            BUILD CUSTOM BAT
          </Link>
        </div>
      </div>

      <div className="hero-scroll-hint" aria-hidden="true">
        <div className="hero-scroll-line" />
        <span>SCROLL</span>
      </div>
    </section>
  );
}

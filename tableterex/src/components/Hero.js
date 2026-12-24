'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export default function Hero() {
  const router = useRouter();
  const [heroQuery, setHeroQuery] = useState('');

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const q = heroQuery.trim();
    if (!q) {
      router.push('/products');
      return;
    }
    router.push(`/products?q=${encodeURIComponent(q)}`);
  };
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
      tl.fromTo('.hero-line-1',      { opacity: 1, y: 12 }, { opacity: 1, y: 0, duration: 0.55 }, 0)
        .fromTo('.hero-line-2',      { opacity: 1, y: 12 }, { opacity: 1, y: 0, duration: 0.55 }, 0.06)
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
        <div className="hero-text-badge">
          BEST PRICES IN INDIA · EXTRA 5% OFF ₹10K+: TTXCLUB5
        </div>

        <h1 className="hero-headline-wrap" style={{ marginTop: 0, fontWeight: 'inherit' }}>
          <span className="hero-line-1 text-display">BEST PRICE</span>
          <span className="hero-line-2 text-display hero-accent">IN INDIA</span>
          <span style={{ position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clip: 'rect(0,0,0,0)', whiteSpace: 'nowrap' }}>
            {' '}— TableTrex India Table Tennis Blades, Rubbers &amp; Custom Rackets
          </span>
        </h1>

        <p className="hero-tagline">
          Verified lower than TT Empire, TT Lover &amp; TT Bazaar on flagship Butterfly, Tibhar, Nittaku &amp; Yasaka gear. Live hologram proof, GST invoice &amp; 4–5 day Pan-India shipping.
        </p>

        <form
          onSubmit={handleHeroSearch}
          role="search"
          aria-label="Search TableTrex equipment"
          style={{
            display: 'flex',
            gap: '8px',
            width: '100%',
            maxWidth: '520px',
            margin: '18px 0 14px',
          }}
        >
          <input
            type="search"
            value={heroQuery}
            onChange={(e) => setHeroQuery(e.target.value)}
            placeholder="Search model, brand or rubber (e.g. Viscaria FL, C-1, MX-P)..."
            aria-label="Search model, brand or rubber"
            style={{
              flex: 1,
              minWidth: 0,
              padding: '12px 14px',
              borderRadius: '10px',
              border: '1px solid rgba(255,255,255,0.28)',
              background: 'rgba(17,17,16,0.72)',
              color: '#FAF7F0',
              fontSize: '0.9rem',
              outline: 'none',
            }}
          />
          <button
            type="submit"
            style={{
              padding: '12px 18px',
              borderRadius: '10px',
              border: 'none',
              background: '#C9561E',
              color: '#FAF7F0',
              fontSize: '0.82rem',
              fontWeight: 800,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            Search
          </button>
        </form>

        <div className="hero-cta-group" style={{ flexWrap: 'wrap' }}>
          <Link href="/products" className="btn-primary" id="hero-btn-rackets">
            SHOP ALL GEAR
          </Link>
          <Link href="/price-comparison" className="btn-outline" id="hero-btn-compare">
            COMPARE PRICES
          </Link>
          <Link href="/builder" className="btn-outline" id="hero-btn-builder">
            BUILD CUSTOM BAT
          </Link>
        </div>

        <div className="hero-proof-strip" aria-label="Verified flagship prices and guarantees">
          <span className="hero-proof-pill">Tenergy 05 ₹5,450</span>
          <span className="hero-proof-pill">Dignics 09C ₹6,800</span>
          <span className="hero-proof-pill">Tibhar MX-P ₹3,600</span>
          <span className="hero-proof-pill">Hologram Proof</span>
          <span className="hero-proof-pill">Free Gluing</span>
        </div>
      </div>

      <div className="hero-scroll-hint" aria-hidden="true">
        <div className="hero-scroll-line" />
        <span>SCROLL</span>
      </div>
    </section>
  );
}

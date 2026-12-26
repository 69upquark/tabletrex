'use client';
import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

const SLIDES = [
  {
    id: 'store',
    badge: 'GENUINE TT GEAR · PUNE · GST INVOICE',
    line1: 'BEST PRICE',
    line2: 'IN INDIA',
    bg: '/images/hero-action.webp',
    bgAlt: 'TableTrex tournament table tennis player in action',
    tagline:
      '20 pro brands — Butterfly, Nittaku, Donic, Yasaka, XIOM & DHS. Hologram proof, free VOC-free gluing & 4–5 day Pan-India shipping.',
    pills: ['Tenergy 05 ₹5,450', 'Dignics 09C ₹6,800', 'Fastarc G1 ₹3,400', 'Rakza 7 ₹3,700'],
  },
  {
    id: 'game',
    badge: 'FREE BROWSER GAME · NO DOWNLOAD',
    line1: 'ROGUELIKE',
    line2: 'PING PONG',
    bg: '/rally/hall.webp',
    bgAlt: 'TableTrex Roguelike Combat 3D table tennis arena',
    tagline:
      '6 blades, Fire + Ice Steam Burst fusions, Power Shots & free 1v1 / 2v2 private rooms. Play instant on mobile or PC.',
    pills: ['6 Blades', 'Elemental Fusion', '1v1 & 2v2 Rooms', 'Free Forever'],
  },
];

export default function Hero() {
  const router = useRouter();
  const [heroQuery, setHeroQuery] = useState('');
  const [activeSlide, setActiveSlide] = useState(0);
  const [paused, setPaused] = useState(false);

  const nextSlide = useCallback(() => {
    setActiveSlide((prev) => (prev + 1) % SLIDES.length);
  }, []);

  const prevSlide = useCallback(() => {
    setActiveSlide((prev) => (prev - 1 + SLIDES.length) % SLIDES.length);
  }, []);

  useEffect(() => {
    if (paused) return undefined;
    const id = window.setInterval(nextSlide, 6500);
    return () => window.clearInterval(id);
  }, [paused, nextSlide]);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const q = heroQuery.trim();
    router.push(q ? `/products?q=${encodeURIComponent(q)}` : '/products');
  };

  const slide = SLIDES[activeSlide];

  return (
    <section
      className="hero"
      id="hero"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      style={{ minHeight: 'clamp(540px, 78vh, 760px)', position: 'relative' }}
    >
      {/* Background images (cross-fade) */}
      {SLIDES.map((s, idx) => (
        <div
          key={s.id}
          className="hero-bg"
          aria-hidden={idx !== activeSlide}
          style={{
            opacity: idx === activeSlide ? 1 : 0,
            transition: 'opacity 0.55s ease',
            pointerEvents: 'none',
          }}
        >
          <img
            src={s.bg}
            alt={s.bgAlt}
            fetchPriority={idx === 0 ? 'high' : 'auto'}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
          <div
            className="hero-bg-overlay"
            style={{
              background:
                s.id === 'game'
                  ? 'linear-gradient(105deg, rgba(17,17,16,0.92) 0%, rgba(17,17,16,0.68) 55%, rgba(201,86,30,0.38) 100%)'
                  : 'linear-gradient(105deg, rgba(17,17,16,0.88) 0%, rgba(17,17,16,0.6) 60%, rgba(17,17,16,0.35) 100%)',
            }}
          />
        </div>
      ))}

      <div className="hero-content" style={{ position: 'relative', zIndex: 4 }}>
        <div className="hero-text-badge">{slide.badge}</div>

        <h1 className="hero-headline-wrap" style={{ marginTop: 0, fontWeight: 'inherit' }}>
          <span className="hero-line-1 text-display">{slide.line1}</span>
          <span className="hero-line-2 text-display hero-accent">{slide.line2}</span>
          <span
            style={{
              position: 'absolute',
              width: '1px',
              height: '1px',
              overflow: 'hidden',
              clip: 'rect(0,0,0,0)',
              whiteSpace: 'nowrap',
            }}
          >
            {' '}— TableTrex India Table Tennis Store &amp; Free Browser Game
          </span>
        </h1>

        <p className="hero-tagline" style={{ maxWidth: '520px' }}>
          {slide.tagline}
        </p>

        {slide.id === 'store' && (
          <form
            onSubmit={handleHeroSearch}
            role="search"
            aria-label="Search TableTrex equipment"
            style={{
              display: 'flex',
              gap: '8px',
              width: '100%',
              maxWidth: '480px',
              margin: '16px 0 14px',
            }}
          >
            <input
              type="search"
              value={heroQuery}
              onChange={(e) => setHeroQuery(e.target.value)}
              placeholder="Search Viscaria FL, Fastarc G1, Rakza 7..."
              aria-label="Search model, brand or rubber"
              style={{
                flex: 1,
                minWidth: 0,
                padding: '11px 14px',
                borderRadius: '10px',
                border: '1px solid rgba(255,255,255,0.28)',
                background: 'rgba(17,17,16,0.75)',
                color: '#FAF7F0',
                fontSize: '0.88rem',
                outline: 'none',
              }}
            />
            <button
              type="submit"
              style={{
                padding: '11px 18px',
                borderRadius: '10px',
                border: 'none',
                background: '#C9561E',
                color: '#FAF7F0',
                fontSize: '0.8rem',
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
        )}

        <div className="hero-cta-group" style={{ flexWrap: 'wrap', marginTop: slide.id === 'game' ? '18px' : 0 }}>
          {slide.id === 'store' ? (
            <>
              <Link href="/products?category=Rubbers" className="btn-primary" id="hero-btn-rubbers">
                SHOP RUBBERS
              </Link>
              <Link href="/products?category=Blades" className="btn-outline" id="hero-btn-blades">
                SHOP BLADES
              </Link>
              <Link
                href="/play"
                className="btn-outline"
                style={{ borderColor: 'rgba(201,86,30,0.65)', color: '#FFD8C2' }}
              >
                PLAY FREE GAME →
              </Link>
            </>
          ) : (
            <>
              <Link href="/play" className="btn-primary" id="hero-btn-play-game">
                PLAY FREE NOW →
              </Link>
              <Link href="/products" className="btn-outline" id="hero-btn-shop-gear">
                SHOP REAL GEAR
              </Link>
            </>
          )}
        </div>

        <div className="hero-proof-strip" aria-label="Highlights">
          {slide.pills.map((pill) => (
            <span key={pill} className="hero-proof-pill">
              {pill}
            </span>
          ))}
        </div>
      </div>

      {/* Minimal carousel arrows + dots */}
      <button
        type="button"
        onClick={prevSlide}
        aria-label="Previous hero slide"
        style={{
          position: 'absolute',
          left: '14px',
          top: '50%',
          transform: 'translateY(-50%)',
          zIndex: 6,
          width: '38px',
          height: '38px',
          borderRadius: '999px',
          border: '1px solid rgba(255,255,255,0.28)',
          background: 'rgba(17,17,16,0.55)',
          color: '#FAF7F0',
          fontSize: '1.1rem',
          cursor: 'pointer',
          display: 'grid',
          placeItems: 'center',
        }}
      >
        ‹
      </button>
      <button
        type="button"
        onClick={nextSlide}
        aria-label="Next hero slide"
        style={{
          position: 'absolute',
          right: '14px',
          top: '50%',
          transform: 'translateY(-50%)',
          zIndex: 6,
          width: '38px',
          height: '38px',
          borderRadius: '999px',
          border: '1px solid rgba(255,255,255,0.28)',
          background: 'rgba(17,17,16,0.55)',
          color: '#FAF7F0',
          fontSize: '1.1rem',
          cursor: 'pointer',
          display: 'grid',
          placeItems: 'center',
        }}
      >
        ›
      </button>

      <div
        role="tablist"
        aria-label="Hero slides"
        style={{
          position: 'absolute',
          bottom: '22px',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 6,
          display: 'flex',
          gap: '8px',
          alignItems: 'center',
        }}
      >
        {SLIDES.map((s, idx) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={idx === activeSlide}
            aria-label={s.id === 'store' ? 'Products Banner' : 'Game Banner'}
            onClick={() => setActiveSlide(idx)}
            style={{
              height: '7px',
              width: idx === activeSlide ? '28px' : '10px',
              borderRadius: '999px',
              border: 'none',
              background: idx === activeSlide ? '#C9561E' : 'rgba(255,255,255,0.45)',
              cursor: 'pointer',
              transition: 'all 0.25s ease',
              padding: 0,
            }}
          />
        ))}
      </div>
    </section>
  );
}

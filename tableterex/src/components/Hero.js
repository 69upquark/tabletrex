'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';

const SLIDES = [
  {
    id: 'store',
    img: '/images/hero-action.webp',
    alt: 'TableTrex tournament table tennis player in action',
    scrimClass: 'db-hero-scrim',
    line1: 'TABLE TENNIS',
    line2: 'ONLINE SHOP',
    metaTopLeft: 'Direct INR Prices',
    metaTopRight: 'GST Inclusive',
    metaBottom: 'Assembly Available · ₹150 Flat Pan-India Dispatch',
    offerLabel: 'READY',
    offerNum: '20',
    offerUnitTop: 'PRO',
    offerUnitBottom: 'BRANDS',
    primaryHref: '/products',
    primaryLabel: 'Shop best sellers',
    secondaryHref: '/builder',
    secondaryLabel: 'Build a bat',
  },
  {
    id: 'game',
    img: '/rally/hall.webp',
    alt: 'TableTrex Rally Lab — Free browser table tennis arena',
    scrimClass: 'db-hero-scrim db-hero-scrim--game',
    line1: 'ROGUELIKE',
    line2: 'PING PONG',
    metaTopLeft: '6 Blades · Elemental Fusions',
    metaTopRight: 'No Download Needed',
    metaBottom: 'Play 1v1 & 2v2 private rooms free on mobile or PC',
    offerLabel: 'PLAY',
    offerNum: '0',
    offerUnitTop: '₹',
    offerUnitBottom: 'FREE',
    primaryHref: '/play',
    primaryLabel: 'Play Rally Lab',
    secondaryHref: '/products?category=Rubbers',
    secondaryLabel: 'Shop real rubbers',
  },
];

export default function Hero() {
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
    const id = window.setInterval(nextSlide, 7000);
    return () => window.clearInterval(id);
  }, [paused, nextSlide]);

  return (
    <section
      className="db-hero"
      id="hero"
      aria-label="Featured promotions"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {SLIDES.map((slide, idx) => {
        const isActive = idx === activeSlide;
        const HeadingTag = idx === 0 ? 'h1' : 'h2';
        return (
          <div
            key={slide.id}
            className={`db-hero-slide${isActive ? ' is-active' : ''}`}
            aria-hidden={!isActive}
            style={{ display: 'flex', alignItems: 'flex-end' }}
          >
            <img
              src={slide.img}
              alt={slide.alt}
              className="db-hero-img"
              fetchPriority={idx === 0 ? 'high' : 'auto'}
            />
            <div className={slide.scrimClass} aria-hidden="true" />

            <div className="db-hero-inner">
              <div className="db-hero-left">
                <HeadingTag className="db-hero-headline">
                  <span>{slide.line1}</span>
                  <span>{slide.line2}</span>
                </HeadingTag>

                <div className="db-hero-meta">
                  <div className="db-hero-meta-row">
                    <span>{slide.metaTopLeft}</span>
                    <span className="db-hero-meta-sep" aria-hidden="true" />
                    <strong>{slide.metaTopRight}</strong>
                  </div>
                  <span>{slide.metaBottom}</span>
                </div>

                <div className="db-hero-actions">
                  <Link
                    href={slide.primaryHref}
                    className="db-hero-pill"
                    tabIndex={isActive ? 0 : -1}
                  >
                    <span>{slide.primaryLabel}</span>
                    <span aria-hidden="true">↗</span>
                  </Link>
                  <Link
                    href={slide.secondaryHref}
                    className="db-hero-pill db-hero-pill--ghost"
                    tabIndex={isActive ? 0 : -1}
                  >
                    {slide.secondaryLabel}
                  </Link>
                </div>
              </div>

              <div className="db-hero-arrow-wrap" aria-hidden="true">
                <div className="db-hero-arrow-line" />
              </div>

              <div className="db-hero-offer" aria-hidden="true">
                <span className="db-hero-offer-vertical">{slide.offerLabel}</span>
                <span className="db-hero-offer-num">{slide.offerNum}</span>
                <div className="db-hero-offer-unit">
                  <span>{slide.offerUnitTop}</span>
                  <span>{slide.offerUnitBottom}</span>
                </div>
              </div>
            </div>
          </div>
        );
      })}

      <button
        type="button"
        onClick={prevSlide}
        className="db-hero-nav-btn db-hero-nav-btn--prev"
        aria-label="Previous hero banner"
      >
        ‹
      </button>
      <button
        type="button"
        onClick={nextSlide}
        className="db-hero-nav-btn db-hero-nav-btn--next"
        aria-label="Next hero banner"
      >
        ›
      </button>

      <div className="db-hero-dots" role="tablist" aria-label="Hero banners">
        {SLIDES.map((s, idx) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={idx === activeSlide}
            aria-label={s.id === 'store' ? 'Table Tennis Online Shop Banner' : 'Rally Lab Game Banner'}
            className={`db-hero-dot${idx === activeSlide ? ' is-active' : ''}`}
            onClick={() => setActiveSlide(idx)}
          />
        ))}
      </div>
    </section>
  );
}

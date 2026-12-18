'use client';
import { useEffect } from 'react';
import Link from 'next/link';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const HERO_TAGS = [
  { label: '+ Buying Guides', category: 'BUYING GUIDES' },
  { label: '+ Rubber Lab', category: 'RUBBER LAB' },
  { label: '+ Blade Craft', category: 'BLADE CRAFT' },
  { label: '+ Match Tactics', category: 'PRO TACTICS' },
];

export default function BlogHero({
  featuredPostId = 'best-table-tennis-racket-under-2000-india',
  onSelectCategory,
}) {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    // Parallax scroll effect on the background image (same as home hero)
    gsap.to('.blog-hero-img', {
      yPercent: 22,
      ease: 'none',
      scrollTrigger: {
        trigger: '.blog-hero',
        start: 'top top',
        end: 'bottom top',
        scrub: true,
      },
    });

    // Staggered entrance animations matching the cinematic presentation
    const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
    tl.fromTo(
        '.blog-hero-eyebrow',
        { opacity: 0, y: 30 },
        { opacity: 1, y: 0, duration: 0.8 },
        0.2
      )
      .fromTo(
        '.blog-hero-title-line.line-1',
        { opacity: 0, y: 90, skewY: 2 },
        { opacity: 1, y: 0, skewY: 0, duration: 1.0 },
        0.35
      )
      .fromTo(
        '.blog-hero-title-line.line-2',
        { opacity: 0, y: 90, skewY: 2 },
        { opacity: 1, y: 0, skewY: 0, duration: 1.0 },
        0.5
      )
      .fromTo(
        '.blog-hero-title-line.line-3',
        { opacity: 0, y: 90, skewY: 2 },
        { opacity: 1, y: 0, skewY: 0, duration: 1.0 },
        0.65
      )
      .fromTo(
        '.blog-hero-statement',
        { opacity: 0, y: 35 },
        { opacity: 1, y: 0, duration: 0.8 },
        0.8
      )
      .fromTo(
        '.blog-hero-actions',
        { opacity: 0, y: 30 },
        { opacity: 1, y: 0, duration: 0.8 },
        0.95
      )
      .fromTo(
        '.blog-hero-tags',
        { opacity: 0, y: 20 },
        { opacity: 1, y: 0, duration: 0.8 },
        1.1
      )
      .fromTo(
        '.blog-hero-scroll-hint',
        { opacity: 0 },
        { opacity: 1, duration: 0.8 },
        1.25
      );
  }, []);

  const handleTagClick = (category) => {
    onSelectCategory?.(category);
    if (typeof document !== 'undefined') {
      const target =
        document.getElementById('blog-filters') ||
        document.getElementById('articles-grid');
      target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section className="blog-hero" id="blog-hero">
      {/* ── Immersive Background Image with Parallax & Gradient Overlays ── */}
      <div className="blog-hero-bg">
        <img
          src="/images/hero-athlete.webp"
          alt="TableTrex table tennis equipment reviews and India buying guides"
          className="blog-hero-img"
        />
        <div className="blog-hero-overlay" />
      </div>

      {/* ── Hero Foreground Content Layout ── */}
      <div className="blog-hero-content">
        {/* Top Eyebrow: ■ TableTrex Journal Tag */}
        <div className="blog-hero-eyebrow">
          <span className="blog-hero-dot" aria-hidden="true">■</span>
          <span>TableTrex Equipment Lab · India</span>
        </div>

        {/* Main Grid: Multi-line Display Title on Left, Floating Context & CTAs on Right */}
        <div className="blog-hero-main">
          <h1
            className="blog-hero-title"
            style={{ fontSize: 'clamp(2.55rem, 4.7vw, 4.85rem)' }}
          >
            <span className="blog-hero-title-line line-1">Table Tennis</span>
            <span className="blog-hero-title-line line-2">Equipment, Reviews &amp;</span>
            <span className="blog-hero-title-line line-3">India Buying Guides.</span>
          </h1>

          <div className="blog-hero-right">
            <div className="blog-hero-statement">
              <span className="blog-hero-stmt-line">
                Table Tennis Equipment, Reviews &amp; India Buying Guides
              </span>
              <span className="blog-hero-stmt-line">
                Verified Butterfly, Donic, Nittaku &amp; Tibhar Pricing
              </span>
              <span className="blog-hero-stmt-line">
                Free VOC-Free Assembly &amp; Insured Pan-India Courier
              </span>
            </div>

            <div className="blog-hero-actions">
              <a
                href="#blog-filters"
                className="blog-hero-btn-primary"
                id="blog-hero-explore-btn"
              >
                Explore Guides ↗
              </a>
              <Link
                href={`/blog/${featuredPostId}`}
                className="blog-hero-btn-secondary"
                id="blog-hero-featured-btn"
              >
                Top 2026 Buying Guide ↗
              </Link>
            </div>
          </div>
        </div>

        {/* Footer Meta Row: Clickable Category Filters Left | Animated Scroll Indicator Right */}
        <div className="blog-hero-footer">
          <div className="blog-hero-tags" role="group" aria-label="Jump to blog category">
            {HERO_TAGS.map((tag) => (
              <button
                key={tag.category}
                type="button"
                className="blog-hero-tag"
                onClick={() => handleTagClick(tag.category)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  padding: 0,
                  cursor: 'pointer',
                }}
              >
                {tag.label}
              </button>
            ))}
          </div>

          <div className="blog-hero-scroll-hint" aria-hidden="true">
            <div className="blog-hero-scroll-line" />
            <span>SCROLL</span>
          </div>
        </div>
      </div>
    </section>
  );
}

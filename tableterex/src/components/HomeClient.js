'use client';
import Link from 'next/link';
import TornDivider from '@/components/TornDivider';
import Navbar from '@/components/Navbar';
import Hero from '@/components/Hero';
import Marquee from '@/components/Marquee';
import SimpleHomeProducts from '@/components/SimpleHomeProducts';
import ShopByCategory from '@/components/ShopByCategory';
import FreshThisWeek from '@/components/FreshThisWeek';
import ShopByBudget from '@/components/ShopByBudget';
import BuildYourSetup from '@/components/BuildYourSetup';
import ShopByBrand from '@/components/ShopByBrand';
import WhyTableTrex from '@/components/WhyTableTrex';
import Reviews from '@/components/Testimonials';
import WhatsAppBanner from '@/components/WhatsAppBanner';
import FinalCTA from '@/components/FinalCTA';
import Footer from '@/components/Footer';
import '@/components/SimpleHomeProducts.css';

/* ─── Seamless In-Flow Torn Transitions ─── */
const D2C = ({ seed = 0 }) => (
  <div style={{ background: 'var(--cream)', marginTop: '-3px', marginBottom: '-1px', lineHeight: 0, position: 'relative', zIndex: 5, overflow: 'hidden' }}>
    <TornDivider variant="top" fill="#111110" height={80} variantIndex={seed} />
  </div>
);

const C2D = ({ seed = 0 }) => (
  <div style={{ background: 'var(--black)', marginTop: '-3px', marginBottom: '-1px', lineHeight: 0, position: 'relative', zIndex: 5, overflow: 'hidden' }}>
    <TornDivider variant="top" fill="#E8E0D0" height={80} variantIndex={seed} />
  </div>
);

export default function HomeClient() {
  return (
    <>
      <Navbar />

      <main>
        {/* 1 ── 2-SLIDE HERO CAROUSEL (Products ⇄ Free Game) ── dark */}
        <div style={{ background: 'var(--black)' }}>
          <Hero />
        </div>

        {/* dark → cream */}
        <D2C seed={0} />

        {/* 2 ── MARQUEE + POLISHED POPULAR GEAR GRID ── cream */}
        <div style={{ background: 'var(--cream)' }}>
          <Marquee />
          <SimpleHomeProducts />
        </div>

        {/* 3 ── WIDE GAME BANNER (tabletrex.in/play) ── cream */}
        <section
          className="tt-game-banner-section"
          aria-label="TableTrex Roguelike Browser Game"
        >
          <Link href="/play" className="tt-game-banner-link">
            <img
              src="/rally/hall.webp"
              alt="TableTrex Roguelike Combat — Free 1v1 and 2v2 Browser Table Tennis Game"
              loading="lazy"
              className="tt-game-banner-bg"
            />
            <div className="tt-game-banner-overlay" aria-hidden="true" />
            <div className="tt-game-banner-content">
              <span className="tt-game-banner-kicker">
                FREE BROWSER GAME · NO DOWNLOAD · NO SIGN-UP
              </span>
              <h2 className="tt-game-banner-title text-display">
                TABLETREX ROGUELIKE
              </h2>
              <p className="tt-game-banner-desc">
                Play solo through the club ladder with 6 blades, Fire + Ice Steam Burst fusions &amp; Power Shots — or open a free 1v1 / 2v2 private room with friends on mobile or PC.
              </p>
              <div className="tt-game-banner-pills">
                <span className="tt-game-banner-pill">6 Blades</span>
                <span className="tt-game-banner-pill">Elemental Fusion</span>
                <span className="tt-game-banner-pill">1v1 &amp; 2v2 Rooms</span>
                <span className="tt-game-banner-pill">Free Servers</span>
              </div>
              <span className="tt-game-banner-btn">PLAY FREE NOW ↗</span>
            </div>
          </Link>
        </section>

        {/* 4 ── SHOP BY CATEGORY ── cream */}
        <div style={{ background: 'var(--cream)' }}>
          <ShopByCategory />
        </div>

        {/* cream → dark */}
        <C2D seed={1} />

        {/* 5 ── FRESH STOCK ── dark */}
        <div style={{ background: 'var(--black)' }}>
          <FreshThisWeek />
        </div>

        {/* 6 ── SHOP BY BUDGET ── dark */}
        <div style={{ background: 'var(--black)' }}>
          <ShopByBudget />
        </div>

        {/* 7 ── BUILD YOUR SETUP (RECOMMENDED COMBINATIONS) ── dark */}
        <div style={{ background: 'var(--black)' }}>
          <BuildYourSetup />
        </div>

        {/* dark → cream */}
        <D2C seed={2} />

        {/* 8 ── FEATURED BRANDS + ALL 20 BRANDS ── cream */}
        <div style={{ background: 'var(--cream)' }}>
          <ShopByBrand />
        </div>

        {/* 9 ── WHY TABLETREX ── cream */}
        <div style={{ background: 'var(--cream)' }}>
          <WhyTableTrex />
        </div>

        {/* cream → dark */}
        <C2D seed={1} />

        {/* 10 ── REVIEWS & TESTIMONIALS ── dark */}
        <div style={{ background: 'var(--black)' }}>
          <Reviews />
        </div>

        {/* 11 ── WHATSAPP ORDER & LEAD CAPTURE ── dark */}
        <div style={{ background: 'var(--black)' }}>
          <WhatsAppBanner />
        </div>

        {/* 12 ── FINAL CTA ── orange */}
        <FinalCTA />
      </main>

      {/* 13 ── FOOTER */}
      <div style={{ background: 'var(--black)' }}>
        <Footer />
      </div>
    </>
  );
}

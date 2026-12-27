'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Hero from '@/components/Hero';
import Marquee from '@/components/Marquee';
import Footer from '@/components/Footer';
import HomeProductCard from '@/components/home/HomeProductCard';
import SetupSpotlight from '@/components/home/SetupSpotlight';
import BuildABat from '@/components/home/BuildABat';
import ReviewsStrip from '@/components/home/ReviewsStrip';
import { ALL_PRODUCTS } from '@/data/allProducts';
import { formatINR } from '@/utils/pricing';
import '@/components/home/DeadbeatHome.css';

const MOST_WANTED_IDS = [
  'tt-but-063', // Butterfly VISCARIA FL
  'tt-but-039', // Butterfly TENERGY 05
  'tt-nit-123', // Nittaku Fastarc G1
  'tt-yas-354', // Yasaka Rakza 7
];

const BUTTERFLY_EDIT_IDS = [
  'tt-but-045', // Dignics 09C
  'tt-but-032', // Rozena
  'tt-but-034', // Glayzer 09C
  'tt-but-065', // Timo Boll ALC FL
  'tt-but-064', // Ovtcharov Innerforce ALC FL
  'tt-but-049', // Primorac FL
];

const CATEGORY_CARDS = [
  {
    id: 'blades',
    label: 'Blades',
    img: '/images/pro-blade.webp',
    alt: 'Pro table tennis blades',
    href: '/products?category=Blades',
    featured: true,
  },
  {
    id: 'rubbers',
    label: 'Rubbers',
    img: '/images/red-rubber.webp',
    alt: 'ITTF-approved table tennis rubbers',
    href: '/products?category=Rubbers',
    featured: false,
  },
  {
    id: 'long-pips',
    label: 'Long Pips',
    img: '/images/black-rubber.webp',
    alt: 'Long pips and tacky rubbers',
    href: '/collections/saviga-table-tennis-india',
    featured: false,
  },
  {
    id: 'custom-bats',
    label: 'Custom Bats',
    img: '/images/custom-racket.webp',
    alt: 'Custom VOC-free glued rackets',
    href: '/builder',
    featured: false,
  },
  {
    id: 'balls',
    label: '3-Star Balls',
    img: '/images/category-balls.webp',
    alt: '3-Star 40+ ABS competition balls',
    href: '/products?category=Plastic+Balls',
    featured: false,
  },
  {
    id: 'care-glue',
    label: 'Care & Glue',
    img: '/images/category-accessories.webp',
    alt: 'Rubber cleaner, VOC-free glue & edge tape',
    href: '/products?category=Care+%26+Glue',
    featured: false,
  },
];

const NEW_HEAT_TABS = [
  { id: 'All', label: 'All' },
  { id: 'Rubbers', label: 'Rubbers' },
  { id: 'Blades', label: 'Blades' },
  { id: 'Long Pips', label: 'Long Pips' },
  { id: 'Butterfly', label: 'Butterfly' },
  { id: 'Nittaku', label: 'Nittaku' },
  { id: 'Yasaka', label: 'Yasaka' },
  { id: 'DHS', label: 'DHS' },
  { id: 'Donic', label: 'Donic' },
];

const NEW_HEAT_DEFAULT_IDS = [
  'tt-but-045', // Dignics 09C
  'tt-dhs-513', // DHS Hurricane 3 NEO National Blue Sponge
  'tt-nit-124', // Nittaku Fastarc C1
  'tt-but-032', // Butterfly Rozena
  'tt-but-053', // Butterfly Korbel
  'tt-yas-360', // Yasaka Sweden Extra
  'tt-sti-504', // Stiga Clipper Wood
  'tt-don-151', // Donic Bluestorm Z1
];

const REEL_CARDS = [
  {
    id: 'reel-hall',
    tag: 'PLAY FREE',
    label: 'Rally Lab Arena',
    img: '/rally/lobby.webp',
    href: '/play',
    isPlay: true,
  },
  {
    id: 'reel-blade',
    tag: 'WORKSHOP',
    label: 'ALC Blade Finish',
    img: '/images/why-blade-macro.webp',
    href: '/products/tt-but-063',
    isPlay: false,
  },
  {
    id: 'reel-rubber',
    tag: 'MACRO',
    label: 'Spring Sponge Grip',
    img: '/images/why-rubber-macro.webp',
    href: '/products/tt-but-039',
    isPlay: false,
  },
  {
    id: 'reel-heroes',
    tag: '6 HEROES',
    label: 'Roguelike Combat',
    img: '/rally/rogue/heroes.webp',
    href: '/play',
    isPlay: true,
  },
  {
    id: 'reel-donic',
    tag: 'CARBON',
    label: 'Donic Carbospeed',
    img: '/images/donic-blade.webp',
    href: '/products/tt-don-188',
    isPlay: false,
  },
  {
    id: 'reel-stiga',
    tag: 'CLASSIC',
    label: 'Stiga Clipper Wood',
    img: '/images/stiga-blade.webp',
    href: '/products/tt-sti-504',
    isPlay: false,
  },
];

const ALL_BRANDS = [
  'Butterfly', 'Nittaku', 'Donic', 'Yasaka', 'XIOM', 'DHS',
  'Stiga', 'Victas', 'Andro', 'Yinhe', 'Joola', 'Dr. Neubauer',
  'Materialspezialist', 'TSP', 'Saviga', 'Dawei', '729', 'Double Fish',
];

const TRUST_ITEMS = [
  { title: 'Hologram Proof', sub: 'Live WhatsApp photo before dispatch' },
  { title: '₹150 Flat Shipping', sub: '4–5 days insured Pan-India courier' },
  { title: 'Free VOC-Free Gluing', sub: 'On custom blade + rubber setups' },
  { title: 'GST Tax Invoice', sub: '7-day mail returns & live tracking' },
];

export default function HomeClient() {
  const [activeTab, setActiveTab] = useState('All');
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 420);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const inStockProducts = useMemo(
    () => ALL_PRODUCTS.filter((p) => p.inStock !== false),
    []
  );

  const mostWanted = useMemo(
    () =>
      MOST_WANTED_IDS.map((id) => ALL_PRODUCTS.find((p) => p.id === id)).filter(
        Boolean
      ),
    []
  );

  const butterflyEdit = useMemo(
    () =>
      BUTTERFLY_EDIT_IDS.map((id) => ALL_PRODUCTS.find((p) => p.id === id)).filter(
        Boolean
      ),
    []
  );

  const newHeatItems = useMemo(() => {
    if (activeTab === 'All') {
      return NEW_HEAT_DEFAULT_IDS.map((id) =>
        ALL_PRODUCTS.find((p) => p.id === id)
      ).filter(Boolean);
    }
    if (activeTab === 'Long Pips') {
      return inStockProducts
        .filter((p) =>
          /pip|anti|feint|fient|grass|saviga|dawei|neubauer|killer|kamikaze|388d|spike|phantom|curl/i.test(
            `${p.name} ${p.specs || ''}`
          )
        )
        .slice(0, 8);
    }
    if (activeTab === 'Rubbers' || activeTab === 'Blades') {
      return inStockProducts
        .filter((p) => p.category === activeTab)
        .sort((a, b) => (Number(b.discountPercent) || 0) - (Number(a.discountPercent) || 0))
        .slice(0, 8);
    }
    return inStockProducts
      .filter((p) => p.brand === activeTab)
      .sort((a, b) => (Number(b.numericPrice) || 0) - (Number(a.numericPrice) || 0))
      .slice(0, 8);
  }, [activeTab, inStockProducts]);

  const newHeatViewAllHref = useMemo(() => {
    if (activeTab === 'All') return '/products';
    if (activeTab === 'Long Pips') return '/collections/saviga-table-tennis-india';
    if (activeTab === 'Rubbers' || activeTab === 'Blades') {
      return `/products?category=${encodeURIComponent(activeTab)}`;
    }
    return `/products?brand=${encodeURIComponent(activeTab)}`;
  }, [activeTab]);

  return (
    <div className="db-home">
      <Navbar />

      <main>
        {/* 1 ── FULL-BLEED PROMO HERO (Screenshot 1) */}
        <Hero />

        {/* 2 ── THIN MARQUEE TICKER (Screenshot 2 top) */}
        <div className="db-marquee-wrap">
          <Marquee />
        </div>

        {/* 3 ── MOST WANTED 4-COL GRID (Screenshot 2) */}
        <section className="db-section" id="most-wanted">
          <div className="db-container">
            <div className="db-section-head">
              <h2 className="db-section-title">Most wanted</h2>
              <Link href="/products" className="db-view-all">
                View all
              </Link>
            </div>
            <div className="db-prod-grid">
              {mostWanted.map((prod) => (
                <HomeProductCard key={prod.id} product={prod} />
              ))}
            </div>
          </div>
        </section>

        {/* 4 ── EDITORIAL FEATURE DROP BANNER + 6-COL STRIP (Screenshot 3) */}
        <section className="db-section db-section--tight-top" id="featured-edit">
          <div className="db-container">
            <p className="db-drop-eyebrow">
              Verified Japan-import stock from our Pune workshop. Once a batch sells out, restocks take weeks.
            </p>
            <Link
              href="/collections/butterfly-table-tennis-india"
              className="db-drop-banner"
            >
              <img
                src="/images/why-hero-panoramic-clean.webp"
                alt="The Butterfly Edit — Authentic Butterfly blades and rubbers in India"
                loading="lazy"
              />
              <div className="db-drop-scrim" aria-hidden="true" />
              <div className="db-drop-content">
                <h2 className="db-drop-title">The Butterfly Edit</h2>
                <span className="db-drop-cta">
                  <span>Shop the edit</span>
                  <span aria-hidden="true">↗</span>
                </span>
              </div>
            </Link>

            <div className="db-strip-6">
              {butterflyEdit.map((prod) => (
                <Link
                  key={prod.id}
                  href={`/products/${prod.id}`}
                  className="db-mini-card"
                >
                  <img
                    src={prod.image}
                    alt={prod.name}
                    loading="lazy"
                  />
                  <div className="db-mini-caption">
                    <span className="db-mini-name">{prod.name}</span>
                    <span className="db-mini-price">
                      {formatINR(prod.numericPrice)}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* 5 ── SETUP CHECK SPOTLIGHT (Screenshot 4) */}
        <SetupSpotlight />

        {/* 6 ── CATEGORY PORTRAIT CAROUSEL (Screenshot 5) */}
        <section className="db-section" id="categories" aria-label="Shop by category">
          <div className="db-container">
            <div className="db-cat-rail">
              {CATEGORY_CARDS.map((cat) => (
                <Link
                  key={cat.id}
                  href={cat.href}
                  className={`db-cat-card${cat.featured ? ' db-cat-card--featured' : ''}`}
                >
                  <img src={cat.img} alt={cat.alt} loading="lazy" />
                  <div className="db-cat-scrim" aria-hidden="true" />
                  <div className="db-cat-footer">
                    <span className="db-cat-label">{cat.label}</span>
                    <span className="db-cat-arrow" aria-hidden="true">
                      →
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* 7 ── NEW HEAT IN — TABBED PRODUCT GRID (Screenshot 6) */}
        <section className="db-section db-section--tight-top" id="home-products">
          <div className="db-container">
            <div className="db-section-head">
              <h2 className="db-section-title">New heat in</h2>
              <Link href={newHeatViewAllHref} className="db-view-all">
                View all
              </Link>
            </div>

            <div
              className="db-tabs"
              role="tablist"
              aria-label="Filter equipment by category or brand"
            >
              {NEW_HEAT_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  className={`db-tab${activeTab === tab.id ? ' is-active' : ''}`}
                  onClick={() => setActiveTab(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="db-prod-grid">
              {newHeatItems.map((prod) => (
                <HomeProductCard key={prod.id} product={prod} />
              ))}
            </div>
          </div>
        </section>

        {/* 8 ── BUILD A BAT — 3-SLOT INTERACTIVE CONFIGURATOR (Screenshot 7) */}
        <BuildABat />

        {/* 9 ── RALLY & GEAR CHECK VERTICAL SHOWCASE (Screenshot 8 top) */}
        <section className="db-section db-section--tight-top" id="rally-check">
          <div className="db-container">
            <div className="db-section-head">
              <h2 className="db-section-title">Squad &amp; rally check</h2>
              <Link href="/play" className="db-view-all">
                Play free game
              </Link>
            </div>

            <div className="db-reel-rail">
              {REEL_CARDS.map((card) => (
                <Link key={card.id} href={card.href} className="db-reel-card">
                  <img
                    src={card.img}
                    alt={card.label}
                    className="db-reel-img"
                    loading="lazy"
                  />
                  <div className="db-reel-scrim" aria-hidden="true" />
                  <span className="db-reel-top-tag">{card.tag}</span>

                  {card.isPlay && (
                    <span className="db-reel-play" aria-hidden="true">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                        <polygon points="6 4 20 12 6 20 6 4" />
                      </svg>
                    </span>
                  )}

                  <div className="db-reel-bottom">
                    <span className="db-reel-bag" aria-hidden="true">
                      {card.isPlay ? (
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                          <polygon points="5 3 19 12 5 21 5 3" />
                        </svg>
                      ) : (
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                          <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                          <line x1="3" y1="6" x2="21" y2="6" />
                          <path d="M16 10a4 4 0 0 1-8 0" />
                        </svg>
                      )}
                    </span>
                    <span className="db-reel-label">{card.label}</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* 10 ── REVIEWS STRIP (Screenshot 8 bottom) */}
        <ReviewsStrip />

        {/* 11 ── CRAWLABLE BRAND STRIP */}
        <section
          id="shop-by-brand"
          className="db-section db-section--band"
          style={{ padding: '32px 0' }}
          aria-label="Shop by brand"
        >
          <div className="db-container">
            <div className="db-brand-strip">
              <span
                style={{
                  fontSize: '0.7rem',
                  fontWeight: 800,
                  letterSpacing: '0.12em',
                  textTransform: 'uppercase',
                  color: 'var(--gray)',
                  marginRight: '6px',
                }}
              >
                {ALL_BRANDS.length} Pro Brands:
              </span>
              {ALL_BRANDS.map((brand) => (
                <Link
                  key={brand}
                  href={`/products?brand=${encodeURIComponent(brand)}`}
                  className="db-brand-pill"
                >
                  {brand}
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* 12 ── WORKSHOP GUARANTEES */}
        <section
          id="why-tabletrex"
          className="db-section"
          style={{ padding: '40px 0 56px' }}
          aria-label="TableTrex store guarantees"
        >
          <div className="db-container">
            <div className="db-trust-grid">
              {TRUST_ITEMS.map((item) => (
                <div key={item.title} className="db-trust-item">
                  <div className="db-trust-title">{item.title}</div>
                  <div className="db-trust-sub">{item.sub}</div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Scroll-to-top button (stacked neatly above WhatsApp pill) */}
      {showScrollTop && (
        <button
          type="button"
          className="db-scroll-top"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Scroll to top"
        >
          ↑
        </button>
      )}

      {/* 13 ── FOOTER */}
      <div style={{ background: 'var(--black)' }}>
        <Footer />
      </div>
    </div>
  );
}

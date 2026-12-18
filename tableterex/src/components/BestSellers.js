'use client';
import { useState } from 'react';
import Link from 'next/link';
import { ALL_PRODUCTS } from '@/data/allProducts';
import { usePersistentCart } from '@/utils/storeStorage';

const STYLE_TABS = ['SPIN', 'SPEED', 'CONTROL', 'OFFENSIVE', 'ALL-ROUND', 'DEFENSIVE'];

const BEST_SELLERS = [
  {
    id: 'bs1',
    catalogId: 'tt-but-039',
    num: '01',
    name: 'Butterfly Tenergy 05',
    brand: 'BUTTERFLY',
    type: 'PRO TENSOR RUBBER',
    season: 'PRO TOUR',
    year: '2026',
    badge: 'COMMUNITY #1',
    price: '₹5,610 · 47% OFF (MRP ₹10,600)',
    style: 'OFFENSIVE',
    rating: 5,
    reviews: 248,
    specs: { spin: 98, speed: 85, control: 72 },
    tags: ['SPRING SPONGE', 'HIGH TENSION', 'TOURNAMENT CHOICE'],
    accent: '#ff3b30',
    img: '/images/products/tt-but-039-butterfly-tenergy-05.webp',
    desc: 'The global benchmark for high-tension spin attack. Spring Sponge technology delivers explosive catapult effect and tremendous rotation on heavy loop drives.',
  },
  {
    id: 'bs2',
    catalogId: 'tt-nit-123',
    num: '02',
    name: 'Nittaku Fastarc G-1',
    brand: 'NITTAKU',
    type: 'MADE IN JAPAN RUBBER',
    season: 'PRO SERIES',
    year: '2026',
    badge: 'JAPAN #1',
    price: '₹3,095 · 47% OFF (MRP ₹5,849)',
    style: 'SPIN',
    rating: 5,
    reviews: 312,
    specs: { spin: 99, speed: 86, control: 78 },
    tags: ['POWER SPONGE', 'GRIP SHEET', 'TOKYO CRAFT'],
    accent: '#ff9500',
    img: '/images/products/tt-nit-123-nittaku-fastarc-g1.webp',
    desc: 'The #1 best-selling tensor rubber in Japan. Combines an ultra-grippy top sheet with elastic power sponge for high-arc looping consistency.',
  },
  {
    id: 'bs3',
    catalogId: 'tt-tib-251',
    num: '03',
    name: 'Tibhar Evolution MX-P',
    brand: 'TIBHAR',
    type: 'HIGH-PERFORMANCE TENSOR',
    season: 'EURO TOUR',
    year: '2026',
    badge: 'CATAPULT KING',
    price: '₹3,818 · 47% OFF (MRP ₹7,215)',
    style: 'SPEED',
    rating: 5,
    reviews: 194,
    specs: { spin: 96, speed: 94, control: 70 },
    tags: ['RED POWER SPONGE', 'MAX CATAPULT', 'GERMAN TENSOR'],
    accent: '#e06830',
    img: '/images/products/tt-tib-251-tibhar-evolution-mx-p.webp',
    desc: 'Dynamic offensive rubber engineered for maximum catapult and explosive velocity on heavy forward top-spin drives.',
  },
  {
    id: 'bs4',
    catalogId: 'tt-don-157',
    num: '04',
    name: 'Donic Bluegrip S2',
    brand: 'DONIC',
    type: 'STICKY-ELASTIC HYBRID',
    season: 'BLUEGRIP LINE',
    year: '2026',
    badge: 'TOUCH & GRIP',
    price: '₹3,032 · 47% OFF (MRP ₹5,729)',
    style: 'CONTROL',
    rating: 5,
    reviews: 142,
    specs: { spin: 97, speed: 82, control: 88 },
    tags: ['CHINESE TACKY SURFACE', 'DYNAMIC SPONGE', 'PINPOINT CONTROL'],
    accent: '#2ed573',
    img: '/images/products/tt-don-157-donic-bluegrip-s2.webp',
    desc: 'The best of both worlds: Chinese-style grippy top sheet paired with a medium-soft European tensor sponge for surgical ball control and heavy spin.',
  },
  {
    id: 'bs5',
    catalogId: 'tt-don-197',
    num: '05',
    name: 'Donic Waldner Allplay',
    brand: 'DONIC',
    type: '5-PLY ALL-ROUND WOOD',
    season: 'CLASSIC SERIES',
    year: '2026',
    badge: 'ALL-ROUND ICON',
    price: '₹2,693 · 47% OFF (MRP ₹5,089)',
    style: 'ALL-ROUND',
    rating: 5,
    reviews: 189,
    specs: { spin: 86, speed: 78, control: 94 },
    tags: ['5-PLY CLASSIC WOOD', 'SUPREME DWELL', 'WALDNER SIGNATURE'],
    accent: '#0090ff',
    img: '/images/products/tt-don-197-donic-waldner-allplay.webp',
    desc: 'One of the world’s most trusted all-round blades. Balanced flex and pure wood feedback give effortless placement, blocks, and controlled topspin.',
  },
  {
    id: 'bs6',
    catalogId: 'tt-don-204',
    num: '06',
    name: 'Donic Defplay Inner Carbon',
    brand: 'DONIC',
    type: 'DEFENSIVE / CONTROL BLADE',
    season: 'DEFENSE LINE',
    year: '2026',
    badge: 'CHOP & CONTROL',
    price: '₹4,328 · 47% OFF (MRP ₹8,179)',
    style: 'DEFENSIVE',
    rating: 5,
    reviews: 123,
    specs: { spin: 89, speed: 72, control: 98 },
    tags: ['INNER CARBON', 'SENSITIVE TOUCH', 'MODERN DEFENDER'],
    accent: '#a55eea',
    img: '/images/products/tt-don-204-donic-defplay-inner-carbon.webp',
    desc: 'Engineered for modern defenders and high-control all-rounders. Soft vibration-damped carbon layers absorb incoming pace while unlocking sharp counter-attacks.',
  },
];

function Stars({ rating }) {
  return (
    <span className="bs-stars" aria-label={`${rating} stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={i <= rating ? 'star filled' : 'star'}>
          ★
        </span>
      ))}
    </span>
  );
}

function SpecBar({ label, value }) {
  return (
    <div className="bs-spec-row">
      <div className="bs-spec-top">
        <span className="bs-spec-label">{label}</span>
        <span className="bs-spec-val">{value}</span>
      </div>
      <div className="bs-spec-track">
        <div className="bs-spec-fill" style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

export default function BestSellers({ onProductClick }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedStyle, setSelectedStyle] = useState(BEST_SELLERS[0].style);
  const [added, setAdded] = useState([]);
  const [, setCart] = usePersistentCart();

  const activeProduct = BEST_SELLERS[activeIndex];
  const matchedCatalog = ALL_PRODUCTS.find((p) => p.id === activeProduct.catalogId);
  const matchedId = matchedCatalog?.id || activeProduct.catalogId;
  const productHref = `/products/${matchedId}`;

  const handleAdd = (bsItem) => {
    const sku = ALL_PRODUCTS.find((p) => p.id === bsItem.catalogId) || {
      id: bsItem.catalogId,
      name: bsItem.name,
      brand: bsItem.brand,
      category: 'Rubbers',
      price: bsItem.price.split(' · ')[0],
      numericPrice: Number(bsItem.price.split(' · ')[0].replace(/[^0-9]/g, '')) || 0,
      image: bsItem.img,
      desc: bsItem.desc,
    };

    setCart((prev) => {
      const existing = prev.find((item) => item.id === sku.id);
      if (existing) {
        return prev.map((item) =>
          item.id === sku.id ? { ...item, qty: (item.qty || 1) + 1 } : item
        );
      }
      return [...prev, { ...sku, qty: 1 }];
    });

    if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
      window.gtag('event', 'add_to_cart', {
        currency: 'INR',
        value: Number(sku.numericPrice) || 0,
        items: [
          {
            item_id: sku.id,
            item_name: sku.name,
            item_brand: sku.brand,
            item_category: sku.category,
            price: Number(sku.numericPrice) || 0,
            quantity: 1,
          },
        ],
      });
    }

    setAdded((p) => (p.includes(bsItem.id) ? p : [...p, bsItem.id]));
    setTimeout(() => setAdded((p) => p.filter((x) => x !== bsItem.id)), 1800);

    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('tabletrex:open-drawer', { detail: { tab: 'cart' } })
      );
    }
  };

  const handlePrev = () => {
    const nextIdx = activeIndex === 0 ? BEST_SELLERS.length - 1 : activeIndex - 1;
    setActiveIndex(nextIdx);
    setSelectedStyle(BEST_SELLERS[nextIdx].style);
  };

  const handleNext = () => {
    const nextIdx = activeIndex === BEST_SELLERS.length - 1 ? 0 : activeIndex + 1;
    setActiveIndex(nextIdx);
    setSelectedStyle(BEST_SELLERS[nextIdx].style);
  };

  const handleSelectStyle = (style) => {
    setSelectedStyle(style);
    const matchIdx = BEST_SELLERS.findIndex((p) => p.style === style);
    if (matchIdx !== -1) {
      setActiveIndex(matchIdx);
    }
  };

  const handleThumbSelect = (idx) => {
    setActiveIndex(idx);
    setSelectedStyle(BEST_SELLERS[idx].style);
  };

  return (
    <section className="bestsellers-section" id="best-sellers">
      <div className="bs-header">
        <div>
          <h2 className="bs-title text-display">
            PLAYERS&apos;
            <br />
            CHOICE
          </h2>
        </div>
        <div className="bs-header-right">
          <div className="bs-style-selector">
            {STYLE_TABS.map((tab) => {
              const isActive = selectedStyle === tab || activeProduct.style === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  className={`bs-style-tab blob-btn ${isActive ? 'active' : ''}`}
                  onClick={() => handleSelectStyle(tab)}
                  id={`bs-tab-${tab.toLowerCase()}`}
                >
                  <span className="blob-btn__text">{tab}</span>
                  <span className="blob-btn__inner" aria-hidden="true">
                    <span className="blob-btn__blobs">
                      <span className="blob-btn__blob" />
                      <span className="blob-btn__blob" />
                      <span className="blob-btn__blob" />
                      <span className="blob-btn__blob" />
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
          <Link href="/products" className="bs-view-all" id="bs-view-all-btn">
            VIEW ALL PRODUCTS →
          </Link>
        </div>
      </div>

      {/* SVG Gooey Filter for Blob Animation */}
      <svg
        xmlns="http://www.w3.org/2000/svg"
        version="1.1"
        className="blob-goo-filter"
        aria-hidden="true"
      >
        <defs>
          <filter id="goo">
            <feGaussianBlur in="SourceGraphic" result="blur" stdDeviation="8" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 21 -7"
              result="goo"
            />
            <feBlend in2="goo" in="SourceGraphic" result="mix" />
          </filter>
        </defs>
      </svg>

      {/* Cinematic Showcase Frame */}
      <div className="bs-showcase-container">
        <button
          type="button"
          className="bs-nav-arrow bs-nav-prev"
          onClick={handlePrev}
          aria-label="Previous product"
          id="bs-nav-prev-btn"
        >
          ‹
        </button>
        <button
          type="button"
          className="bs-nav-arrow bs-nav-next"
          onClick={handleNext}
          aria-label="Next product"
          id="bs-nav-next-btn"
        >
          ›
        </button>

        <div className="bs-showcase-frame">
          <div
            key={`orb-${activeProduct.id}`}
            className="bs-ambient-orb"
            style={{
              background: `radial-gradient(circle, ${activeProduct.accent}44 0%, ${activeProduct.accent}15 45%, transparent 70%)`,
            }}
          />

          <div key={`bg-${activeProduct.id}`} className="bs-bg-media-wrap">
            <img
              src={matchedCatalog?.image || activeProduct.img}
              alt={activeProduct.name}
              className="bs-bg-media-img"
              loading="lazy"
              decoding="async"
            />
          </div>

          <div className="bs-vignette-overlay" />

          <div key={`content-${activeProduct.id}`} className="bs-content-wrap">
            <h3 className="bs-showcase-title">
              <Link href={productHref} style={{ color: 'inherit', textDecoration: 'none' }}>
                {activeProduct.name}
              </Link>
            </h3>

            {/* Metadata Line (Rating | Price | Authentic Micro-Badge) */}
            <div className="bs-meta-line" style={{ flexWrap: 'wrap', gap: '10px' }}>
              <div className="bs-meta-rating">
                <Stars rating={activeProduct.rating} />
                <span className="bs-reviews-count">({activeProduct.reviews})</span>
              </div>
              <span className="bs-meta-sep">•</span>
              <span className="bs-meta-price">{activeProduct.price}</span>
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.6rem',
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  padding: '4px 10px',
                  borderRadius: '999px',
                  background: 'rgba(46, 213, 115, 0.16)',
                  border: '1px solid rgba(46, 213, 115, 0.45)',
                  color: '#7bed9f',
                  fontWeight: 700,
                }}
              >
                100% Authentic · Sealed Original
              </span>
            </div>

            <p className="bs-desc">{activeProduct.desc}</p>

            {/* Tags Pills */}
            <div className="bs-tags-row">
              {activeProduct.tags.map((t) => (
                <span key={t} className="bs-tag-chip">
                  {t}
                </span>
              ))}
            </div>

            {/* Actions: Add To Cart & View Specs */}
            <div className="bs-actions-row">
              <button
                type="button"
                className={`bs-cta-btn${added.includes(activeProduct.id) ? ' added' : ''}`}
                id={`bs-add-${activeProduct.id}`}
                onClick={() => handleAdd(activeProduct)}
              >
                {added.includes(activeProduct.id) ? '✓ ADDED TO BAG' : 'ADD TO BAG'}
              </button>
              <Link
                href={productHref}
                className="bs-quick-btn"
                id={`bs-quick-${activeProduct.id}`}
                style={{
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                View Specs →
              </Link>
              {onProductClick && (
                <button
                  type="button"
                  className="bs-quick-btn"
                  onClick={() =>
                    onProductClick(
                      matchedCatalog
                        ? { ...matchedCatalog, desc: activeProduct.desc }
                        : {
                            id: activeProduct.catalogId,
                            name: activeProduct.name,
                            brand: activeProduct.brand,
                            category: 'Rubbers',
                            price: activeProduct.price.split(' · ')[0],
                            image: activeProduct.img,
                            desc: activeProduct.desc,
                          }
                    )
                  }
                >
                  QUICK VIEW
                </button>
              )}
            </div>
          </div>

          <div key={`specs-${activeProduct.id}`} className="bs-specs-bottom-right">
            <SpecBar label="SPIN" value={activeProduct.specs.spin} />
            <SpecBar label="SPEED" value={activeProduct.specs.speed} />
            <SpecBar label="CONTROL" value={activeProduct.specs.control} />
          </div>
        </div>

        {/* Bottom Thumbnail Gallery */}
        <div className="bs-thumbs-bar">
          {BEST_SELLERS.map((p, idx) => {
            const isSelected = idx === activeIndex;
            return (
              <button
                key={p.id}
                type="button"
                className={`bs-thumb-card ${isSelected ? 'active' : ''}`}
                onClick={() => handleThumbSelect(idx)}
                id={`bs-thumb-${p.id}`}
                aria-label={`Select ${p.name}`}
              >
                <div className="bs-thumb-img-box">
                  <img
                    src={p.img}
                    alt={p.name}
                    className="bs-thumb-img"
                    loading="lazy"
                    decoding="async"
                  />
                  <div className="bs-thumb-overlay" />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

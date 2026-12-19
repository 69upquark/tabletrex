'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ALL_PRODUCTS } from '@/data/allProducts';
import { usePersistentCart } from '@/utils/storeStorage';

const WEEK_DROPS = [
  {
    id: 'w1',
    catalogId: 'tt-xio-512',
    name: 'XIOM Solo',
    brand: 'XIOM',
    badge: 'NEW ARRIVAL',
    img: '/images/products/tt-xio-512-xiom-solo.webp',
  },
  {
    id: 'w2',
    catalogId: 'tt-dhs-513',
    name: 'DHS Hurricane 3 NEO',
    brand: 'DHS',
    badge: 'NEW ARRIVAL',
    img: '/images/products/tt-dhs-513-dhs-hurricane-3-neo.webp',
  },
  {
    id: 'w3',
    catalogId: 'tt-but-047',
    name: 'Butterfly TB5 ALFA FL',
    brand: 'BUTTERFLY',
    badge: 'FRESH STOCK',
    img: '/images/products/tt-but-047-butterfly-tb5-alfa-fl.webp',
  },
  {
    id: 'w4',
    catalogId: 'tt-sti-500',
    name: 'Stiga DNA Pro S',
    brand: 'STIGA',
    badge: 'NEW BATCH',
    img: '/images/products/tt-sti-500-stiga-dna-pro-s.webp',
  },
  {
    id: 'w5',
    catalogId: 'tt-nit-124',
    name: 'Nittaku Fastarc C-1',
    brand: 'NITTAKU',
    badge: 'RESTOCK',
    img: '/images/products/tt-nit-124-nittaku-fastarc-c1.webp',
  },
  {
    id: 'w6',
    catalogId: 'tt-but-486',
    name: 'Butterfly Zhang Jike ALC',
    brand: 'BUTTERFLY',
    badge: 'PRO SERIES',
    img: '/images/products/tt-but-486-butterfly-zhang-jike-alc.webp',
  },
  {
    id: 'w7',
    catalogId: 'tt-but-484',
    name: 'Butterfly TIMO BOLL ZLF FL',
    brand: 'BUTTERFLY',
    badge: 'PRO SERIES',
    img: '/images/products/tt-but-484-butterfly-timo-boll-zlf-fl.webp',
  },
  {
    id: 'w8',
    catalogId: 'tt-but-045',
    name: 'Butterfly DIGNICS 09C',
    brand: 'BUTTERFLY',
    badge: 'POPULAR',
    img: '/images/products/tt-but-045-butterfly-dignics-09-c.webp',
  },
];

export default function FreshThisWeek() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [touchStart, setTouchStart] = useState(0);
  const [addedId, setAddedId] = useState(null);
  const [, setCart] = usePersistentCart();

  const drops = useMemo(() => {
    return WEEK_DROPS.map((item) => {
      const sku = ALL_PRODUCTS.find((p) => p.id === item.catalogId);
      const displayPrice = sku
        ? `${sku.price.replace(/\.00$/, '')}${sku.discountPercent ? ` (${sku.discountPercent}% OFF)` : ''}`
        : 'View Price';
      return {
        ...item,
        sku,
        href: sku ? `/products/${sku.id}` : `/products`,
        img: sku?.image || item.img,
        displayPrice,
        mrp: sku?.mrp ? sku.mrp.replace(/\.00$/, '') : null,
      };
    });
  }, []);

  const len = drops.length;

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + len) % len);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % len);
  };

  const handleTouchStart = (e) => {
    setTouchStart(e.touches[0].clientX);
  };

  const handleTouchEnd = (e) => {
    const diff = touchStart - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 40) {
      if (diff > 0) handleNext();
      else handlePrev();
    }
  };

  const handleAddToBag = (drop, e) => {
    e.stopPropagation();
    const sku = drop.sku;
    if (!sku) return;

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

    setAddedId(drop.id);
    setTimeout(() => setAddedId(null), 1600);

    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('tabletrex:open-drawer', { detail: { tab: 'cart' } })
      );
    }
  };

  return (
    <section className="fresh-section" id="fresh-this-week">
      {/* ── Top Header Bar ── */}
      <div className="fresh-top">
        <div className="fresh-header-bar">
          <div className="fresh-title-group">
            <div className="fresh-icon-title">
              <div>
                <h2 className="fresh-section-title text-display">
                  FRESH STOCK
                </h2>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── 3D Arc Curved Carousel Container ── */}
      <div
        className="fresh-arc-viewport"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <button
          type="button"
          className="fresh-arc-arrow fresh-arc-prev"
          onClick={handlePrev}
          aria-label="Previous product"
          id="fresh-arc-prev-btn"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>

        <button
          type="button"
          className="fresh-arc-arrow fresh-arc-next"
          onClick={handleNext}
          aria-label="Next product"
          id="fresh-arc-next-btn"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>

        {/* The 3D Arc Cards Track */}
        <div className="fresh-arc-stage">
          {drops.map((p, i) => {
            let diff = i - activeIndex;
            while (diff > len / 2) diff -= len;
            while (diff < -len / 2) diff += len;

            const isCenter = diff === 0;
            const isVisible = Math.abs(diff) <= 3;

            return (
              <div
                key={p.id}
                className={`fresh-arc-card${isCenter ? ' is-active' : ''}`}
                data-diff={diff}
                onClick={() => !isCenter && setActiveIndex(i)}
                onKeyDown={(e) => {
                  if (!isCenter && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    setActiveIndex(i);
                  }
                }}
                style={{
                  '--diff': diff,
                  visibility: isVisible ? 'visible' : 'hidden',
                  pointerEvents: isVisible ? 'auto' : 'none',
                }}
                id={`fresh-arc-card-${p.id}`}
                role={isCenter ? undefined : 'button'}
                tabIndex={isCenter ? undefined : 0}
                aria-label={isCenter ? undefined : `Select ${p.name}`}
              >
                {isCenter ? (
                  <div className="fresh-arc-card-inner">
                    <Link
                      href={p.href}
                      style={{
                        display: 'block',
                        width: '100%',
                        height: '100%',
                        textDecoration: 'none',
                        color: 'inherit',
                      }}
                      aria-label={`View ${p.name}`}
                    >
                      <img
                        src={p.img}
                        alt={p.name}
                        className="fresh-arc-card-img"
                        loading="lazy"
                        decoding="async"
                      />
                      <div className="fresh-arc-card-overlay" />
                    </Link>

                    <div className="fresh-arc-card-caption">
                      <Link
                        href={p.href}
                        style={{
                          textDecoration: 'none',
                          color: 'inherit',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '3px',
                        }}
                      >
                        <span className="fresh-arc-card-brand">{p.brand}</span>
                        <span className="fresh-arc-card-title">{p.name}</span>
                        <span className="fresh-arc-card-price">
                          {p.displayPrice}
                          {p.mrp ? (
                            <span
                              style={{
                                marginLeft: '6px',
                                textDecoration: 'line-through',
                                opacity: 0.65,
                                fontSize: '0.7em',
                              }}
                            >
                              {p.mrp}
                            </span>
                          ) : null}
                        </span>
                      </Link>
                      <button
                        type="button"
                        id={`fresh-add-bag-${p.id}`}
                        onClick={(e) => handleAddToBag(p, e)}
                        style={{
                          marginTop: '8px',
                          alignSelf: 'flex-start',
                          background: addedId === p.id ? '#25D366' : 'var(--orange)',
                          color: '#ffffff',
                          border: 'none',
                          padding: '7px 14px',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.62rem',
                          fontWeight: 700,
                          letterSpacing: '0.12em',
                          textTransform: 'uppercase',
                          borderRadius: '4px',
                          cursor: 'pointer',
                        }}
                      >
                        {addedId === p.id ? '✓ Added' : 'Add to Bag'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="fresh-arc-card-inner">
                    <img
                      src={p.img}
                      alt={p.name}
                      className="fresh-arc-card-img"
                      loading="lazy"
                      decoding="async"
                    />
                    <div className="fresh-arc-card-overlay" />
                    <div className="fresh-arc-card-caption">
                      <span className="fresh-arc-card-brand">{p.brand}</span>
                      <span className="fresh-arc-card-title">{p.name}</span>
                      <span className="fresh-arc-card-price">{p.displayPrice}</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Slide Dots / Counter Indicator */}
        <div className="fresh-arc-dots">
          {drops.map((_, idx) => (
            <button
              key={idx}
              type="button"
              className={`fresh-arc-dot${idx === activeIndex ? ' is-active' : ''}`}
              onClick={() => setActiveIndex(idx)}
              aria-label={`Go to item ${idx + 1}`}
            />
          ))}
        </div>
      </div>

      {/* ── Bottom Section CTA ── */}
      <div className="fresh-cta-row">
        <Link href="/products?sort=newest" className="btn-primary" id="fresh-shop-drop-btn">
          VIEW NEW ARRIVALS →
        </Link>
      </div>
    </section>
  );
}

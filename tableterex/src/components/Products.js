'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ALL_PRODUCTS } from '@/data/allProducts';
import { usePersistentCart } from '@/utils/storeStorage';

const PRODUCTS = [
  {
    id: 1,
    catalogId: 'tt-but-065',
    name: 'Timo Boll ALC',
    brand: 'BUTTERFLY',
    category: 'BLADE',
    price: '₹12,594',
    mrp: '₹24,200',
    discountPercent: 47,
    priceNum: 12807,
    image: '/images/products/tt-but-065-butterfly-timoboll-alc-fl.webp',
    desc: 'ARYLATE-CARBON REINFORCED BLADE.\nOFFENSIVE TOURNAMENT POWERHOUSE.\nAPPROVED FOR MATCH PLAY.',
    featured: true,
  },
  {
    id: 2,
    catalogId: 'tt-but-039',
    name: 'Tenergy 05',
    brand: 'BUTTERFLY',
    category: 'RUBBER',
    price: '₹5,517',
    mrp: '₹10,600',
    discountPercent: 47,
    priceNum: 5610,
    image: '/images/products/tt-but-039-butterfly-tenergy-05.webp',
    desc: 'SPRING SPONGE TECHNOLOGY.\nMAXIMUM SPEED & ROTATION.\nTHE GLOBAL BENCHMARK.',
    featured: false,
  },
  {
    id: 3,
    catalogId: 'tt-nit-123',
    name: 'Fastarc G-1',
    brand: 'NITTAKU',
    category: 'RUBBER',
    price: '₹3,095',
    mrp: '₹5,849',
    discountPercent: 47,
    priceNum: 3095,
    image: '/images/products/tt-nit-123-nittaku-fastarc-g1.webp',
    desc: 'MADE IN JAPAN TENSOR.\nEXCELLENT ARC TRAJECTORY.\n#1 BEST SELLER IN TOKYO.',
    featured: false,
  },
  {
    id: 4,
    catalogId: 'tt-don-197',
    name: 'Waldner Allplay',
    brand: 'DONIC',
    category: 'BLADE',
    price: '₹2,693',
    mrp: '₹5,089',
    discountPercent: 47,
    priceNum: 2693,
    image: '/images/products/tt-don-197-donic-waldner-allplay.webp',
    desc: 'ALL-ROUND CLASSIC WOOD.\nSUPREME TOUCH & DWELL.\nJAN-OVE WALDNER EDITION.',
    featured: true,
  },
  {
    id: 5,
    catalogId: 'tt-tib-251',
    name: 'Evolution MX-P',
    brand: 'TIBHAR',
    category: 'RUBBER',
    price: '₹3,818',
    mrp: '₹7,215',
    discountPercent: 47,
    priceNum: 3818,
    image: '/images/products/tt-tib-251-tibhar-evolution-mx-p.webp',
    desc: 'RED POWER SPONGE (47.5°).\nMAXIMUM CATAPULT ACCELERATION.\nEUROPEAN PRO STANDARD.',
    featured: false,
  },
  {
    id: 6,
    catalogId: 'tt-nit-131',
    name: 'Nittaku Acoustic FL',
    brand: 'NITTAKU',
    category: 'BLADE',
    price: '₹8,985',
    mrp: '₹16,979',
    discountPercent: 47,
    priceNum: 8985,
    image: '/images/products/tt-nit-131-nittaku-acoustic-fl.webp',
    desc: 'STRING-INSTRUMENT LUTHERIE.\nPURE TACTILE RESONANCE.\nJAPANESE MASTERWORK.',
    featured: false,
  },
];

export default function Products({ onProductClick }) {
  const [, setCart] = usePersistentCart();
  const [addedId, setAddedId] = useState(null);
  const timerRef = useRef(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.product-card',
        { opacity: 0, y: 60 },
        {
          opacity: 1,
          y: 0,
          duration: 0.9,
          stagger: 0.15,
          ease: 'power3.out',
          scrollTrigger: { trigger: '#products', start: 'top 80%' },
        }
      );
    });
    return () => {
      ctx.revert();
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const resolveCatalogSku = (product) =>
    ALL_PRODUCTS.find((p) => p.id === product.catalogId) || {
      ...product,
      id: product.catalogId || String(product.id),
      numericPrice: product.priceNum,
    };

  const handleQuickAdd = (e, product) => {
    e.stopPropagation();
    const sku = resolveCatalogSku(product);

    setCart((prev) => {
      const existing = prev.find((item) => item.id === sku.id);
      if (existing) {
        return prev.map((item) =>
          item.id === sku.id ? { ...item, qty: (item.qty || 1) + 1 } : item
        );
      }
      return [...prev, { ...sku, qty: 1 }];
    });

    setAddedId(product.id);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setAddedId(null), 1600);

    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('tabletrex:open-drawer', { detail: { tab: 'cart' } })
      );
    }
  };

  return (
    <section className="section" id="products" aria-label="TableTrex Featured Gear">
      <div className="section-header">
        <h2 className="section-title text-display">FEATURED<br />GEAR</h2>
        <div className="section-meta">
          <span className="section-count">[ 01 — 06 ]</span><br />
          <Link
            href="/products"
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '0.65rem',
              letterSpacing: '0.2em',
              color: 'var(--orange)',
              textDecoration: 'none',
              textTransform: 'uppercase',
              marginTop: '8px',
              display: 'block',
            }}
          >
            VIEW ALL →
          </Link>
        </div>
      </div>

      <div className="products-grid">
        {PRODUCTS.map((product, idx) => {
          const isAdded = addedId === product.id;
          return (
            <div
              key={product.id}
              className={`product-card${product.featured ? ' featured' : ''}`}
              data-index={`0${idx + 1}`}
              onClick={() => onProductClick?.(resolveCatalogSku(product))}
              id={`product-card-${product.id}`}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onProductClick?.(resolveCatalogSku(product));
                }
              }}
            >
              <img
                className="product-card-img"
                src={product.image}
                alt={`${product.name} — TableTrex`}
                loading="lazy"
                decoding="async"
              />
              <div className="product-card-overlay" />

              <div className="product-card-info">
                <span className="product-card-brand">{product.brand} — {product.category}</span>
                <span className="product-card-name">{product.name}</span>
                <div style={{ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', gap: '8px', marginTop: '6px' }}>
                  <span className="product-card-price" style={{ marginTop: 0 }}>{product.price}</span>
                  {product.mrp && (
                    <span
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.72rem',
                        color: 'rgba(232, 224, 208, 0.55)',
                        textDecoration: 'line-through',
                      }}
                    >
                      {product.mrp}
                    </span>
                  )}
                  {product.discountPercent ? (
                    <span
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.6rem',
                        fontWeight: 700,
                        letterSpacing: '0.08em',
                        padding: '2px 6px',
                        background: 'var(--orange)',
                        color: '#ffffff',
                      }}
                    >
                      {product.discountPercent}% OFF
                    </span>
                  ) : null}
                </div>
              </div>

              <div
                className="product-card-cta"
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '8px',
                  background: 'transparent',
                  padding: 0,
                }}
              >
                <button
                  type="button"
                  id={`quick-view-${product.id}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onProductClick?.(resolveCatalogSku(product));
                  }}
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.64rem',
                    letterSpacing: '0.16em',
                    textTransform: 'uppercase',
                    background: 'var(--orange)',
                    color: 'var(--white)',
                    border: 'none',
                    padding: '12px 18px',
                    cursor: 'pointer',
                  }}
                >
                  QUICK VIEW →
                </button>
                <button
                  type="button"
                  id={`quick-add-${product.id}`}
                  onClick={(e) => handleQuickAdd(e, product)}
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.64rem',
                    letterSpacing: '0.16em',
                    textTransform: 'uppercase',
                    background: isAdded ? '#1e7e45' : '#111110',
                    color: '#F5F0E8',
                    border: '1px solid rgba(245, 240, 232, 0.35)',
                    padding: '12px 16px',
                    cursor: 'pointer',
                  }}
                >
                  {isAdded ? '✓ ADDED' : '+ ADD TO BAG'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

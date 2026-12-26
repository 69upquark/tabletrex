'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ALL_PRODUCTS } from '@/data/allProducts';

const TABS = [
  { id: 'All', label: 'All' },
  { id: 'Rubbers', label: 'Rubbers' },
  { id: 'Blades', label: 'Blades' },
  { id: 'Ready Bats', label: 'Ready Bats' },
  { id: 'Plastic Balls', label: 'Balls' },
];

const FEATURED_IDS = [
  'tt-but-063', // Viscaria FL
  'tt-but-039', // Tenergy 05
  'tt-but-045', // Dignics 09C
  'tt-nit-123', // Fastarc G1
  'tt-yas-354', // Rakza 7
  'tt-but-032', // Rozena
  'tt-but-065', // Timo Boll ALC FL
  'tt-nit-124', // Fastarc C1
];

function formatInr(priceNum) {
  return `₹${Math.round(Number(priceNum) || 0).toLocaleString('en-IN')}`;
}

export default function SimpleHomeProducts() {
  const [activeTab, setActiveTab] = useState('All');

  const items = useMemo(() => {
    const inStock = ALL_PRODUCTS.filter((p) => p.inStock !== false);
    if (activeTab === 'All') {
      const picked = FEATURED_IDS.map((id) => ALL_PRODUCTS.find((p) => p.id === id)).filter(Boolean);
      if (picked.length >= 8) return picked.slice(0, 8);
      const seen = new Set(picked.map((p) => p.id));
      for (const p of inStock) {
        if (!seen.has(p.id)) {
          picked.push(p);
          seen.add(p.id);
        }
        if (picked.length >= 8) break;
      }
      return picked;
    }
    return inStock
      .filter((p) => p.category === activeTab)
      .sort((a, b) => (Number(b.stockQty) || 0) - (Number(a.stockQty) || 0))
      .slice(0, 8);
  }, [activeTab]);

  const viewAllHref =
    activeTab === 'All'
      ? '/products'
      : `/products?category=${encodeURIComponent(activeTab)}`;

  return (
    <section className="tt-simple-products" id="home-products">
      <div className="tt-simple-inner">
        <div className="tt-simple-head">
          <div>
            <span className="tt-simple-kicker">READY STOCK · PUNE</span>
            <h2 className="tt-simple-title text-display">POPULAR GEAR</h2>
          </div>
          <Link href={viewAllHref} className="tt-simple-viewall">
            View all {activeTab === 'All' ? ALL_PRODUCTS.length : activeTab} →
          </Link>
        </div>

        <div className="tt-simple-tabs" role="tablist" aria-label="Filter products by category">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              className={`tt-simple-tab${activeTab === tab.id ? ' active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="tt-simple-grid">
          {items.map((prod) => (
            <Link key={prod.id} href={`/products/${prod.id}`} className="tt-simple-card">
              <div className="tt-simple-img-wrap">
                <img
                  src={prod.image}
                  alt={`${prod.name} — ${prod.brand} ${prod.category}`}
                  loading="lazy"
                />
                <span className="tt-simple-pill">
                  <span className="tt-simple-dot" />
                  In Stock
                </span>
              </div>
              <div className="tt-simple-meta">
                <div className="tt-simple-row">
                  <h3 className="tt-simple-name">{prod.name}</h3>
                  <span className="tt-simple-arrow" aria-hidden="true">→</span>
                </div>
                <div className="tt-simple-price-row">
                  <span className="tt-simple-price">{formatInr(prod.numericPrice)}</span>
                  <span className="tt-simple-brand">{prod.brand}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>

        <div className="tt-simple-footer-cta">
          <Link href="/products" className="btn-primary">
            BROWSE ALL {ALL_PRODUCTS.length} PRODUCTS →
          </Link>
          <Link href="/builder" className="tt-simple-secondary-btn">
            BUILD CUSTOM BAT
          </Link>
        </div>
      </div>

      <style jsx>{`
        .tt-simple-products {
          background: var(--cream);
          color: #111110;
          padding: 48px 20px 56px;
        }
        .tt-simple-inner {
          max-width: 1240px;
          margin: 0 auto;
        }
        .tt-simple-head {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 16px;
          flex-wrap: wrap;
        }
        .tt-simple-kicker {
          font-family: var(--font-mono);
          font-size: 0.7rem;
          letter-spacing: 0.14em;
          color: #C9561E;
          font-weight: 700;
          display: block;
          margin-bottom: 4px;
        }
        .tt-simple-title {
          margin: 0;
          font-size: clamp(2rem, 4vw, 3rem);
          line-height: 0.96;
          color: #111110;
        }
        .tt-simple-viewall {
          font-family: var(--font-mono);
          font-size: 0.78rem;
          font-weight: 700;
          color: #111110;
          text-decoration: none;
          border-bottom: 1.5px solid #111110;
          padding-bottom: 2px;
        }
        .tt-simple-tabs {
          display: flex;
          gap: 8px;
          overflow-x: auto;
          padding: 20px 0 22px;
          scrollbar-width: none;
        }
        .tt-simple-tabs::-webkit-scrollbar {
          display: none;
        }
        .tt-simple-tab {
          background: transparent;
          border: 1px solid rgba(17, 17, 16, 0.18);
          color: #111110;
          border-radius: 999px;
          padding: 7px 16px;
          font-size: 0.8rem;
          font-weight: 700;
          cursor: pointer;
          white-space: nowrap;
          transition: all 0.18s ease;
        }
        .tt-simple-tab.active {
          background: #111110;
          color: #FAF7F0;
          border-color: #111110;
        }
        .tt-simple-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 16px;
        }
        .tt-simple-card {
          text-decoration: none;
          color: inherit;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .tt-simple-img-wrap {
          position: relative;
          aspect-ratio: 1 / 1;
          background: #F6F3EC;
          border-radius: 14px;
          overflow: hidden;
          border: 1px solid rgba(17, 17, 16, 0.08);
        }
        .tt-simple-img-wrap img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.28s ease;
          display: block;
        }
        .tt-simple-card:hover .tt-simple-img-wrap img {
          transform: scale(1.04);
        }
        .tt-simple-pill {
          position: absolute;
          top: 10px;
          left: 10px;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          background: rgba(255, 255, 255, 0.92);
          color: #111110;
          border-radius: 999px;
          padding: 3px 9px;
          font-size: 0.68rem;
          font-weight: 700;
        }
        .tt-simple-dot {
          width: 6px;
          height: 6px;
          border-radius: 999px;
          background: #16A34A;
        }
        .tt-simple-meta {
          display: flex;
          flex-direction: column;
          gap: 3px;
        }
        .tt-simple-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }
        .tt-simple-name {
          margin: 0;
          font-size: 0.88rem;
          font-weight: 700;
          line-height: 1.25;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .tt-simple-arrow {
          font-size: 0.9rem;
          color: #C9561E;
          font-weight: 800;
          flex-shrink: 0;
        }
        .tt-simple-price-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }
        .tt-simple-price {
          font-size: 0.94rem;
          font-weight: 800;
          color: #111110;
        }
        .tt-simple-brand {
          font-family: var(--font-mono);
          font-size: 0.68rem;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          color: rgba(17, 17, 16, 0.56);
        }
        .tt-simple-footer-cta {
          margin-top: 32px;
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          align-items: center;
          justify-content: center;
        }
        .tt-simple-secondary-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 13px 24px;
          border-radius: 999px;
          border: 1.5px solid #111110;
          color: #111110;
          font-size: 0.82rem;
          font-weight: 800;
          letter-spacing: 0.06em;
          text-decoration: none;
        }
        @media (max-width: 900px) {
          .tt-simple-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 12px;
          }
          .tt-simple-products {
            padding: 36px 14px 44px;
          }
        }
      `}</style>
    </section>
  );
}

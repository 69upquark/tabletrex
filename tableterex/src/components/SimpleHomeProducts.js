'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ALL_PRODUCTS } from '@/data/allProducts';
import {
  usePersistentCart,
  addProductToCart,
  openStoreDrawer,
} from '@/utils/storeStorage';
import './SimpleHomeProducts.css';

const TABS = [
  { id: 'All', label: 'All Popular' },
  { id: 'Rubbers', label: 'Rubbers' },
  { id: 'Blades', label: 'Blades' },
  { id: 'Ready Bats', label: 'Ready Bats' },
  { id: 'Plastic Balls', label: '3-Star Balls' },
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
  const [addedId, setAddedId] = useState('');
  const [, setCart] = usePersistentCart();

  const items = useMemo(() => {
    const inStock = ALL_PRODUCTS.filter((p) => p.inStock !== false);
    if (activeTab === 'All') {
      const picked = FEATURED_IDS.map((id) =>
        ALL_PRODUCTS.find((p) => p.id === id)
      ).filter(Boolean);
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

  const handleQuickAdd = (prod) => {
    setCart((prev) => addProductToCart(prev, prod, 1));
    setAddedId(prod.id);
    window.setTimeout(() => {
      setAddedId((cur) => (cur === prod.id ? '' : cur));
    }, 1500);
    openStoreDrawer('bag');
  };

  const viewAllHref =
    activeTab === 'All'
      ? '/products'
      : `/products?category=${encodeURIComponent(activeTab)}`;

  return (
    <section className="tt-sp-section" id="home-products">
      <div className="tt-sp-inner">
        <div className="tt-sp-head">
          <div>
            <span className="tt-sp-kicker">READY STOCK · PUNE WORKSHOP</span>
            <h2 className="tt-sp-title text-display">POPULAR GEAR</h2>
          </div>
          <Link href={viewAllHref} className="tt-sp-viewall">
            View all {activeTab === 'All' ? ALL_PRODUCTS.length : activeTab} →
          </Link>
        </div>

        <div className="tt-sp-tabs" role="tablist" aria-label="Filter products by category">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              className={`tt-sp-tab${activeTab === tab.id ? ' active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="tt-sp-grid">
          {items.map((prod) => {
            const isAdded = addedId === prod.id;
            return (
              <article key={prod.id} className="tt-sp-card">
                <Link href={`/products/${prod.id}`} className="tt-sp-img-link">
                  <img
                    src={prod.image}
                    alt={`${prod.name} — ${prod.brand} ${prod.category}`}
                    loading="lazy"
                    className="tt-sp-img"
                  />
                  <span className="tt-sp-badge">
                    <span className="tt-sp-dot" />
                    In Stock
                  </span>
                  <span className="tt-sp-cat-tag">{prod.category}</span>
                </Link>

                <div className="tt-sp-body">
                  <span className="tt-sp-brand">{prod.brand}</span>
                  <Link href={`/products/${prod.id}`} className="tt-sp-name-link">
                    <h3 className="tt-sp-name">{prod.name}</h3>
                  </Link>
                  {prod.specs && <p className="tt-sp-specs">{prod.specs}</p>}

                  <div className="tt-sp-bottom">
                    <div className="tt-sp-price-col">
                      <span className="tt-sp-price">{formatInr(prod.numericPrice)}</span>
                      <span className="tt-sp-gst">GST incl.</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleQuickAdd(prod)}
                      className={`tt-sp-add-btn${isAdded ? ' added' : ''}`}
                      aria-label={`Add ${prod.name} to enquiry bag`}
                    >
                      {isAdded ? '✓ Added' : '+ Enquire'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        <div className="tt-sp-cta-row">
          <Link href="/products" className="tt-sp-cta-primary">
            Browse All {ALL_PRODUCTS.length} Products →
          </Link>
          <Link href="/builder" className="tt-sp-cta-secondary">
            Build Custom Bat (Free Gluing)
          </Link>
        </div>
      </div>
    </section>
  );
}

'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { getProductHref } from '@/utils/productLinks';

const BRANDS = [
  {
    id: 'butterfly',
    name: 'BUTTERFLY',
    country: 'JAPAN',
    tagline: 'Premium / Professional',
    theme: 'theme-cream',
    desc: 'Explore Butterfly blades, rubbers and table tennis equipment across premium and performance-focused ranges.',
    flagship: [
      { name: 'Timo Boll ALC', price: '₹12,500 (48% OFF)', type: 'Arylate-Carbon Blade' },
      { name: 'Tenergy 05', price: '₹5,450 (48% OFF)', type: 'Spring Sponge Rubber' },
      { name: 'Tenergy 64', price: '₹5,450 (48% OFF)', type: 'High Catapult Attack' },
    ],
    accent: '#ff3b30',
    link: '/products?brand=Butterfly',
  },
  {
    id: 'donic',
    name: 'DONIC',
    country: 'GERMANY',
    tagline: 'Wide Price Range / All-Round',
    theme: 'theme-black',
    desc: 'Explore Donic blades, rubbers, ready-made bats and table tennis gear across wide price points for all styles of play.',
    flagship: [
      { name: 'Waldner Black Devil', price: '₹5,630 (47% OFF)', type: 'Carbon + Balsa Blade' },
      { name: 'Waldner Allplay', price: '₹2,693 (47% OFF)', type: 'All-Round Classic Wood' },
      { name: 'Bluestorm Z1', price: '₹3,265 (47% OFF)', type: 'Thin Topsheet Tensor' },
    ],
    accent: '#0090ff',
    link: '/products?brand=Donic',
  },
  {
    id: 'nittaku',
    name: 'NITTAKU',
    country: 'JAPAN',
    tagline: 'Japanese Premium',
    theme: 'theme-white',
    desc: 'Explore Nittaku blades, rubbers and match balls crafted with Japanese precision and premium quality.',
    flagship: [
      { name: 'Nittaku Acoustic FL', price: '₹8,985 (47% OFF)', type: 'Acoustic Wood Blade' },
      { name: 'Fastarc G-1', price: '₹3,095 (47% OFF)', type: 'Japan #1 Tension Sheet' },
      { name: 'Hurricane 8-80 Power', price: '₹3,243 (47% OFF)', type: 'Tacky Elastic Hybrid' },
    ],
    accent: '#ff9500',
    link: '/products?brand=Nittaku',
  },
  {
    id: 'tibhar',
    name: 'TIBHAR',
    country: 'GERMANY',
    tagline: 'Performance / Offensive',
    theme: 'theme-orange',
    desc: 'Explore Tibhar blades, rubbers and performance equipment designed for aggressive, offensive table tennis.',
    flagship: [
      { name: 'Gravity Dyneema Carbon', price: '₹5,160 (47% OFF)', type: 'Dyneema Composite Blade' },
      { name: 'Gravity Offensive', price: '₹2,717 (47% OFF)', type: 'Direct Attack Frame' },
      { name: 'Evolution MX-P', price: '₹3,600', type: 'Red Power Sponge Tensor' },
    ],
    accent: '#e06830',
    link: '/products?brand=Tibhar',
  },
];

export default function ShopByBrand() {
  const [activeBrand, setActiveBrand] = useState('butterfly');
  const [outgoingBrand, setOutgoingBrand] = useState(null);
  const [hoveredBrand, setHoveredBrand] = useState(null);

  const brandIds = BRANDS.map((b) => b.id);
  const activeIdx = brandIds.indexOf(activeBrand);
  const isHoveringOther = Boolean(hoveredBrand && hoveredBrand !== activeBrand);

  const selectBrand = (id) => {
    if (id === activeBrand) return;
    setOutgoingBrand(activeBrand);
    setActiveBrand(id);
  };

  useEffect(() => {
    if (outgoingBrand) {
      const timer = setTimeout(() => {
        setOutgoingBrand(null);
      }, 450);
      return () => clearTimeout(timer);
    }
  }, [outgoingBrand]);

  const getCardStackClass = (bId) => {
    if (bId === outgoingBrand) return 'is-outgoing';
    if (bId === activeBrand) return 'is-active';
    const idx = brandIds.indexOf(bId);
    const depth = (idx - activeIdx + 4) % 4;
    return `is-depth-${depth}`;
  };

  return (
    <section className="brands-section" id="shop-by-brand">
      <div className="brands-container">
        {/* Header */}
        <div className="brands-header">
          <span className="text-label" style={{ color: 'var(--orange)', letterSpacing: '0.2em' }}>
            SHOP BY BRAND
          </span>
          <h2 className="brands-title text-display">
            FEATURED BRANDS
          </h2>
          <p className="brands-subtitle">
            Browse 4 featured brands below — or jump straight to any of our 21 active pro table tennis brands in ready stock.
          </p>
        </div>

        {/* 4-Card Stacked Deck Showcase (Non-interactable visual deck driven by cards below) */}
        <div className="brand-stack-deck-wrap">
          <div className="brand-stack-deck">
            {/* Sizer Card: Keeps container height responsive across all screen sizes */}
            <div className="brand-stack-sizer" aria-hidden="true">
              <div className="brand-stack-card is-sizer-card">
                <div className="brand-spotlight-card">
                  <div className="brand-spotlight-left">
                    <div className="brand-tag-row">
                      <span className="brand-country-tag">GERMANY</span>
                      <span className="brand-role-tag">Performance / Offensive</span>
                    </div>
                    <h3 className="brand-name-display text-display">BUTTERFLY</h3>
                    <p className="brand-spotlight-desc">Explore Butterfly blades, rubbers and table tennis equipment across premium and performance-focused ranges.</p>
                    <span className="brand-explore-btn">EXPLORE INVENTORY →</span>
                  </div>
                  <div className="brand-spotlight-right">
                    <span className="brand-flagship-label text-label">FEATURED PRODUCTS</span>
                    <div className="brand-flagship-list">
                      <div className="brand-flagship-row"><div className="brand-flagship-info"><span>1</span><span>Type</span></div><span>Price</span></div>
                      <div className="brand-flagship-row"><div className="brand-flagship-info"><span>2</span><span>Type</span></div><span>Price</span></div>
                      <div className="brand-flagship-row"><div className="brand-flagship-info"><span>3</span><span>Type</span></div><span>Price</span></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* The 4 Animated Stack Cards */}
            {BRANDS.map((b) => {
              const stackClass = getCardStackClass(b.id);
              return (
                <div
                  key={b.id}
                  className={`brand-stack-card ${b.theme} ${stackClass}`}
                  id={`brand-stack-card-${b.id}`}
                >
                  {/* Main Spotlight Card Content */}
                  <div className="brand-spotlight-card">
                    <div className="brand-spotlight-left">
                      <div className="brand-tag-row">
                        <span className="brand-country-tag">{b.country}</span>
                        <span className="brand-role-tag">{b.tagline}</span>
                      </div>
                      <h3 className="brand-name-display text-display">{b.name}</h3>
                      <p className="brand-spotlight-desc">{b.desc}</p>
                      <Link href={b.link} className="brand-explore-btn" id={`brand-explore-${b.id}`}>
                        EXPLORE {b.name} INVENTORY →
                      </Link>
                    </div>

                    <div className="brand-spotlight-right">
                      <span className="brand-flagship-label text-label">FEATURED PRODUCTS</span>
                      <div className="brand-flagship-list">
                        {b.flagship.map((item, idx) => (
                          <Link
                            key={idx}
                            href={getProductHref(item.name, b.name)}
                            className="brand-flagship-row"
                            style={{ textDecoration: 'none', color: 'inherit' }}
                          >
                            <div className="brand-flagship-info">
                              <span className="brand-flagship-name">{item.name}</span>
                              <span className="brand-flagship-type">{item.type}</span>
                            </div>
                            <span className="brand-flagship-price">{item.price}</span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Grid of All 4 Brands */}
        <div
          className={`brands-grid ${isHoveringOther ? 'is-hovering-unselected' : ''}`}
          onMouseLeave={() => setHoveredBrand(null)}
        >
          {BRANDS.map((b) => (
            <div
              key={b.id}
              className={`brand-card-wrap ${activeBrand === b.id ? 'is-selected' : ''}`}
              onClick={() => selectBrand(b.id)}
              onMouseEnter={() => setHoveredBrand(b.id)}
              onMouseLeave={() => setHoveredBrand(null)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  selectBrand(b.id);
                }
              }}
              role="button"
              tabIndex={0}
              aria-pressed={activeBrand === b.id}
              id={`brand-card-${b.id}`}
            >
              <div className="brand-card">
                <div className="brand-card-inner">
                  <div className="brand-card-top">
                    <span className="brand-card-origin">{b.country}</span>
                    <span className="brand-card-badge">{b.tagline.split('/')[0].trim()}</span>
                  </div>
                  <h4 className="brand-card-name">{b.name}</h4>
                  <p className="brand-card-sub">{b.tagline}</p>
                  <div className="brand-card-action">
                    <span>VIEW LINEUP</span>
                    <span className="brand-card-arrow">→</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Direct crawlable text links to all active brands (no carousel required) */}
        <div
          style={{
            marginTop: '28px',
            paddingTop: '20px',
            borderTop: '1px solid rgba(17,17,16,0.12)',
            display: 'flex',
            flexWrap: 'wrap',
            gap: '8px 10px',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', letterSpacing: '0.12em', opacity: 0.7, textTransform: 'uppercase' }}>
            All 21 Brands:
          </span>
          {[
            'Butterfly', 'Nittaku', 'Donic', 'Tibhar', 'Yasaka', 'XIOM', 'DHS',
            'Stiga', 'Victas', 'Andro', 'Yinhe', 'Joola', 'Dr. Neubauer',
            'Materialspezialist', 'TSP', 'Saviga', 'Dawei', 'Pips Kingdom',
            '729', 'Double Fish', 'Looop',
          ].map((brandName) => (
            <Link
              key={brandName}
              href={`/products?brand=${encodeURIComponent(brandName)}`}
              style={{
                fontSize: '0.78rem',
                fontWeight: 700,
                color: '#111110',
                background: 'rgba(255,255,255,0.6)',
                border: '1px solid rgba(17,17,16,0.14)',
                borderRadius: '999px',
                padding: '5px 12px',
                textDecoration: 'none',
              }}
            >
              {brandName}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

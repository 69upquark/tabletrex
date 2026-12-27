'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ALL_PRODUCTS } from '@/data/allProducts';
import { buildCartItemsFromSetup } from '@/data/combos';
import { formatINR } from '@/utils/pricing';
import {
  addProductToCart,
  openStoreDrawer,
  usePersistentCart,
} from '@/utils/storeStorage';
import { trackEvent } from '@/utils/analytics';

const SETUP_DEFS = [
  {
    id: 'attack-edit',
    title: 'The Attack Edit',
    heroImg: '/images/products/tt-but-065-butterfly-timoboll-alc-fl.webp',
    heroAlt: 'Butterfly Timo Boll ALC FL pro table tennis blade',
    pieces: [
      { id: 'tt-but-065', role: 'Blade', pin: { x: 74, y: 74 } },
      { id: 'tt-but-039', role: 'Forehand', pin: { x: 40, y: 38 } },
      { id: 'tt-but-032', role: 'Backhand', pin: { x: 58, y: 54 } },
    ],
  },
  {
    id: 'carbon-edit',
    title: 'The Carbon Edit',
    heroImg: '/images/products/tt-don-188-donic-original-carbospeed.webp',
    heroAlt: 'Donic Original Carbospeed offensive carbon blade',
    pieces: [
      { id: 'tt-don-188', role: 'Blade', pin: { x: 76, y: 74 } },
      { id: 'tt-yas-354', role: 'Forehand', pin: { x: 38, y: 38 } },
      { id: 'tt-don-151', role: 'Backhand', pin: { x: 54, y: 52 } },
    ],
  },
  {
    id: 'control-edit',
    title: 'The Control Edit',
    heroImg: '/images/products/tt-but-052-butterfly-diode-v.webp',
    heroAlt: 'Butterfly Diode V control blade setup',
    pieces: [
      { id: 'tt-but-052', role: 'Blade', pin: { x: 76, y: 74 } },
      { id: 'tt-but-024', role: 'Forehand', pin: { x: 38, y: 38 } },
      { id: 'tt-but-034', role: 'Backhand', pin: { x: 56, y: 52 } },
    ],
  },
];

export default function SetupSpotlight() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [activePin, setActivePin] = useState(0);
  const [addedKey, setAddedKey] = useState('');
  const [, setCart] = usePersistentCart();

  const setups = useMemo(() => {
    return SETUP_DEFS.map((def) => {
      const resolved = def.pieces
        .map((piece) => ({
          ...piece,
          product: ALL_PRODUCTS.find((p) => p.id === piece.id),
        }))
        .filter((item) => Boolean(item.product));
      const total = resolved.reduce((sum, i) => sum + (Number(i.product.numericPrice) || 0), 0);
      const mrp = resolved.reduce(
        (sum, i) => sum + (Number(i.product.mrpPrice) || Number(i.product.numericPrice) || 0),
        0
      );
      return {
        ...def,
        pieces: resolved,
        total,
        mrp,
        savings: Math.max(0, mrp - total),
      };
    });
  }, []);

  const current = setups[activeIdx];
  const nextOne = setups[(activeIdx + 1) % setups.length];
  const nextTwo = setups[(activeIdx + 2) % setups.length];

  const handleSelectSetup = (idx) => {
    setActiveIdx(idx);
    setActivePin(0);
  };

  const handleAddSingle = (product, role) => {
    if (!product) return;
    setCart((prev) => addProductToCart(prev, product, 1));
    trackEvent('add_to_cart', {
      currency: 'INR',
      value: Number(product.numericPrice) || 0,
      items: [
        {
          item_id: product.id,
          item_name: product.name,
          item_brand: product.brand,
          item_category: role,
          price: Number(product.numericPrice) || 0,
          quantity: 1,
        },
      ],
    });
    setAddedKey(product.id);
    setTimeout(() => setAddedKey((k) => (k === product.id ? '' : k)), 1400);
    openStoreDrawer('bag');
  };

  const handleAddFullSetup = () => {
    const blade = current.pieces[0]?.product;
    const fhRubber = current.pieces[1]?.product;
    const bhRubber = current.pieces[2]?.product;
    const items = buildCartItemsFromSetup({
      blade,
      fhRubber,
      bhRubber,
      fhColor: 'Red',
      bhColor: 'Black',
      assemblyLabel: `${current.title} · Assembly Available`,
    });
    setCart((prev) => items.reduce((acc, item) => addProductToCart(acc, item, 1), prev));
    trackEvent('add_to_cart', {
      currency: 'INR',
      value: current.total,
      items: items.map((item) => ({
        item_id: item.id,
        item_name: item.name,
        item_brand: item.brand,
        item_category: item.category,
        price: Number(item.numericPrice) || 0,
        quantity: 1,
      })),
    });
    setAddedKey(`full-${current.id}`);
    setTimeout(() => setAddedKey((k) => (k === `full-${current.id}` ? '' : k)), 1600);
    openStoreDrawer('bag');
  };

  return (
    <section className="db-section db-section--band" id="setup-spotlight">
      <div className="db-container">
        <div className="db-spotlight-grid">
          {/* Left Interactive Stage */}
          <div className="db-spotlight-stage">
            <div className="db-spotlight-visuals">
              <div className="db-spotlight-main">
                <img src={current.heroImg} alt={current.heroAlt} loading="lazy" />
                {current.pieces.map((piece, idx) => (
                  <button
                    key={piece.id}
                    type="button"
                    className={`db-spotlight-pin${activePin === idx ? ' is-active' : ''}`}
                    style={{ left: `${piece.pin.x}%`, top: `${piece.pin.y}%` }}
                    onClick={() => setActivePin(idx)}
                    aria-label={`Highlight ${piece.role}: ${piece.product.name}`}
                  >
                    {idx + 1}
                  </button>
                ))}
              </div>

              <button
                type="button"
                className="db-spotlight-peek db-spotlight-peek--md"
                onClick={() => handleSelectSetup((activeIdx + 1) % setups.length)}
                aria-label={`Switch to ${nextOne.title}`}
              >
                <img src={nextOne.heroImg} alt={nextOne.title} loading="lazy" />
              </button>

              <button
                type="button"
                className="db-spotlight-peek db-spotlight-peek--sm"
                onClick={() => handleSelectSetup((activeIdx + 2) % setups.length)}
                aria-label={`Switch to ${nextTwo.title}`}
              >
                <img src={nextTwo.heroImg} alt={nextTwo.title} loading="lazy" />
              </button>
            </div>

            <div className="db-spotlight-bars" role="tablist" aria-label="Curated setups">
              {setups.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === activeIdx}
                  aria-label={s.title}
                  className={`db-spotlight-bar${idx === activeIdx ? ' is-active' : ''}`}
                  onClick={() => handleSelectSetup(idx)}
                />
              ))}
            </div>
          </div>

          {/* Right Setup Breakdown */}
          <div className="db-spotlight-panel">
            <div>
              <h2 className="db-spotlight-heading">Setup check, done for you.</h2>
              <p className="db-section-sub">Tap a pin, copy the whole bat — assembly available.</p>
            </div>

            <div className="db-spotlight-edit-row">
              <span className="db-spotlight-edit-name">{current.title}</span>
              <span className="db-spotlight-edit-count">{current.pieces.length} pieces</span>
            </div>

            <div className="db-spotlight-items">
              {current.pieces.map((piece, idx) => {
                const isAdded = addedKey === piece.product.id;
                return (
                  <div
                    key={piece.id}
                    className={`db-spotlight-item${activePin === idx ? ' is-active' : ''}`}
                    onMouseEnter={() => setActivePin(idx)}
                  >
                    <div className="db-spotlight-thumb-wrap">
                      <img src={piece.product.image} alt={piece.product.name} loading="lazy" />
                      <span className="db-spotlight-num" aria-hidden="true">
                        {idx + 1}
                      </span>
                    </div>
                    <div className="db-spotlight-item-meta">
                      <div className="db-spotlight-item-role">{piece.role}</div>
                      <Link
                        href={`/products/${piece.product.id}`}
                        className="db-spotlight-item-name"
                        title={piece.product.name}
                      >
                        {piece.product.name}
                      </Link>
                      <div className="db-spotlight-item-price">
                        {formatINR(piece.product.numericPrice)}
                      </div>
                    </div>
                    <button
                      type="button"
                      className={`db-card-plus${isAdded ? ' is-added' : ''}`}
                      onClick={() => handleAddSingle(piece.product, piece.role)}
                      aria-label={`Add ${piece.product.name} to bag`}
                    >
                      {isAdded ? '✓' : '+'}
                    </button>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              className="db-full-pill-btn"
              onClick={handleAddFullSetup}
            >
              <span>
                {addedKey === `full-${current.id}` ? '✓ Added full setup' : 'Add full setup'}
              </span>
              <span className="db-full-pill-prices">
                {current.mrp > current.total && (
                  <span className="db-full-pill-mrp">{formatINR(current.mrp)}</span>
                )}
                <span>{formatINR(current.total)}</span>
              </span>
            </button>

            <div className="db-spotlight-savings">
              You save {formatINR(current.savings)} on the full setup · Assembly available
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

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

const SLOT_CONFIG = [
  {
    key: 'blade',
    label: 'Blade',
    ids: ['tt-but-063', 'tt-but-065', 'tt-but-053', 'tt-yas-360'],
  },
  {
    key: 'fh',
    label: 'FH Rubber',
    ids: ['tt-but-039', 'tt-but-045', 'tt-dhs-513', 'tt-nit-123'],
  },
  {
    key: 'bh',
    label: 'BH Rubber',
    ids: ['tt-but-032', 'tt-yas-354', 'tt-nit-124', 'tt-but-025'],
  },
];

const DEFAULT_IDS = {
  blade: 'tt-but-065',
  fh: 'tt-but-039',
  bh: 'tt-but-032',
};

export default function BuildABat() {
  const [activeSlot, setActiveSlot] = useState('blade');
  const [selected, setSelected] = useState(() => ({
    blade: ALL_PRODUCTS.find((p) => p.id === DEFAULT_IDS.blade) || null,
    fh: ALL_PRODUCTS.find((p) => p.id === DEFAULT_IDS.fh) || null,
    bh: ALL_PRODUCTS.find((p) => p.id === DEFAULT_IDS.bh) || null,
  }));
  const [added, setAdded] = useState(false);
  const [, setCart] = usePersistentCart();

  const slotOptions = useMemo(() => {
    const map = {};
    for (const slot of SLOT_CONFIG) {
      map[slot.key] = slot.ids
        .map((id) => ALL_PRODUCTS.find((p) => p.id === id))
        .filter(Boolean);
    }
    return map;
  }, []);

  const currentOptions = slotOptions[activeSlot] || [];
  const chosenList = [selected.blade, selected.fh, selected.bh].filter(Boolean);
  const isComplete = Boolean(selected.blade && selected.fh && selected.bh);
  const total = chosenList.reduce((sum, p) => sum + (Number(p.numericPrice) || 0), 0);
  const totalMrp = chosenList.reduce(
    (sum, p) => sum + (Number(p.mrpPrice) || Number(p.numericPrice) || 0),
    0
  );

  const handlePickOption = (product) => {
    const next = { ...selected, [activeSlot]: product };
    setSelected(next);
    // Auto-advance to the next empty slot like a guided configurator
    if (!next.blade) setActiveSlot('blade');
    else if (!next.fh) setActiveSlot('fh');
    else if (!next.bh) setActiveSlot('bh');
  };

  const handleClearSlot = (slotKey, e) => {
    e.stopPropagation();
    setSelected((prev) => ({ ...prev, [slotKey]: null }));
    setActiveSlot(slotKey);
  };

  const handleAddCustomBat = () => {
    if (!chosenList.length) return;
    const items = buildCartItemsFromSetup({
      blade: selected.blade,
      fhRubber: selected.fh,
      bhRubber: selected.bh,
      fhColor: 'Red',
      bhColor: 'Black',
      assemblyLabel: 'Custom Bat · Assembly Available',
    });
    setCart((prev) => items.reduce((acc, item) => addProductToCart(acc, item, 1), prev));
    trackEvent('add_to_cart', {
      currency: 'INR',
      value: total,
      items: items.map((item) => ({
        item_id: item.id,
        item_name: item.name,
        item_brand: item.brand,
        item_category: item.category,
        price: Number(item.numericPrice) || 0,
        quantity: 1,
      })),
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1600);
    openStoreDrawer('bag');
  };

  return (
    <section className="db-section db-section--bordered" id="build-a-bat">
      <div className="db-container">
        <div className="db-section-head">
          <div>
            <h2 className="db-section-title">Build a bat.</h2>
            <p className="db-section-sub">
              Wholesale-direct INR prices. Custom blade &amp; rubber assembly available on full builds.
            </p>
          </div>
          <Link href="/builder" className="db-view-all">
            Open 3D Builder ↗
          </Link>
        </div>

        <div className="db-builder-grid">
          {/* Left: 3 Interactive Slots */}
          <div className="db-builder-slots">
            {SLOT_CONFIG.map((slot) => {
              const item = selected[slot.key];
              const isActive = activeSlot === slot.key;
              return (
                <div
                  key={slot.key}
                  role="button"
                  tabIndex={0}
                  onClick={() => setActiveSlot(slot.key)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setActiveSlot(slot.key);
                    }
                  }}
                  aria-label={`${slot.label}${item ? `: ${item.name}` : ' (empty)'}`}
                  aria-pressed={isActive}
                  className={`db-slot${isActive ? ' is-active' : ''}`}
                >
                  <span className="db-slot-pill">{slot.label}</span>

                  {item ? (
                    <>
                      <img
                        src={item.image}
                        alt={item.name}
                        className="db-slot-filled-img"
                        loading="lazy"
                      />
                      <button
                        type="button"
                        className="db-slot-clear"
                        onClick={(e) => handleClearSlot(slot.key, e)}
                        aria-label={`Remove ${item.name}`}
                      >
                        ×
                      </button>
                      <div className="db-slot-filled-caption">
                        <div className="db-slot-filled-name">{item.name}</div>
                        <div className="db-slot-filled-price">
                          {formatINR(item.numericPrice)}
                        </div>
                      </div>
                    </>
                  ) : (
                    <span className="db-slot-plus" aria-hidden="true">
                      +
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Right: Selectable Options + Pill CTA */}
          <div className="db-builder-side">
            {currentOptions.map((opt) => {
              const isPicked = selected[activeSlot]?.id === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handlePickOption(opt)}
                  className={`db-builder-opt${isPicked ? ' is-selected' : ''}`}
                >
                  <img
                    src={opt.image}
                    alt={opt.name}
                    className="db-builder-opt-img"
                    loading="lazy"
                  />
                  <span className="db-builder-opt-name">{opt.name}</span>
                  <span className="db-builder-opt-price">{formatINR(opt.numericPrice)}</span>
                </button>
              );
            })}

            <button
              type="button"
              className="db-full-pill-btn"
              onClick={handleAddCustomBat}
              disabled={chosenList.length === 0}
              style={{ marginTop: '4px' }}
            >
              <div className="db-builder-cta-col">
                <span>
                  {added
                    ? '✓ Added to bag'
                    : isComplete
                      ? 'Add glued custom bat'
                      : chosenList.length > 0
                        ? `Add ${chosenList.length} selected piece${chosenList.length > 1 ? 's' : ''}`
                        : 'Build your bat'}
                </span>
                <span className="db-builder-cta-sub">
                  {isComplete
                    ? `Assembly available · Save ${formatINR(Math.max(0, totalMrp - total))}`
                    : chosenList.length > 0
                      ? 'Pick remaining slots for assembly'
                      : 'Pick a piece to start'}
                </span>
              </div>
              {chosenList.length > 0 && (
                <span className="db-full-pill-prices">
                  {totalMrp > total && (
                    <span className="db-full-pill-mrp">{formatINR(totalMrp)}</span>
                  )}
                  <span>{formatINR(total)}</span>
                </span>
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

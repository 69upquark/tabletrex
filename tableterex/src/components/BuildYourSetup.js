'use client';

import { useState } from 'react';
import Link from 'next/link';
import ExplodedBat3D from './ExplodedBat3D';
import { PRO_COMBOS, buildCartItemsFromSetup } from '@/data/combos';
import { formatINR } from '@/utils/pricing';
import {
  addProductToCart,
  openStoreDrawer,
  usePersistentCart,
} from '@/utils/storeStorage';
import { trackEvent } from '@/utils/analytics';
import {
  BeginnerSetupIsometricIcon,
  SpinSetupIsometricIcon,
  SpeedSetupIsometricIcon,
  ControlSetupIsometricIcon,
  OffensiveSetupIsometricIcon,
  DefensiveSetupIsometricIcon,
} from '@/components/icons';

const SETUP_ICONS = {
  s1: BeginnerSetupIsometricIcon,
  s2: ControlSetupIsometricIcon,
  s3: SpinSetupIsometricIcon,
  s4: SpeedSetupIsometricIcon,
  s5: OffensiveSetupIsometricIcon,
  s6: DefensiveSetupIsometricIcon,
};

const SETUPS = PRO_COMBOS.map((combo) => ({
  ...combo,
  icon: SETUP_ICONS[combo.id] || BeginnerSetupIsometricIcon,
}));

export default function BuildYourSetup() {
  const [selectedId, setSelectedId] = useState(SETUPS[0]?.id || 's1');
  const [addedId, setAddedId] = useState(null);
  const [, setCart] = usePersistentCart();

  const selectedSetup = SETUPS.find((s) => s.id === selectedId) || SETUPS[0];

  const handleAddCompleteSetup = (e, setup) => {
    e.stopPropagation();
    setSelectedId(setup.id);

    const items = buildCartItemsFromSetup({
      blade: setup.bladeObj,
      fhRubber: setup.fhObj,
      bhRubber: setup.bhObj,
      grip: setup.grip,
      fhColor: setup.fhColor,
      fhThickness: setup.fhThickness,
      bhColor: setup.bhColor,
      bhThickness: setup.bhThickness,
      assemblyLabel: setup.assemblyPerks || 'Free VOC-Free Assembly + Edge Tape',
    });

    setCart((prev) =>
      items.reduce((acc, item) => addProductToCart(acc, item, item.qty || 1), prev)
    );

    trackEvent('add_to_cart', {
      currency: 'INR',
      value: setup.totalNumeric || 0,
      items: items.map((item) => ({
        item_id: item.id,
        item_name: item.name,
        item_brand: item.brand,
        item_category: item.category,
        price: Number(item.numericPrice) || 0,
        quantity: item.qty || 1,
      })),
    });

    setAddedId(setup.id);
    setTimeout(() => setAddedId((curr) => (curr === setup.id ? null : curr)), 2200);
    openStoreDrawer('cart');
  };

  const handleCardKeyDown = (e, setupId) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setSelectedId(setupId);
    }
  };

  return (
    <section className="build-section" id="build-setup">
      <div className="build-header">
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: '12px' }}>
          <h2 className="build-title text-display" style={{ margin: 0 }}>BUILD YOUR<br />GAME</h2>
          <span className="neo-rule-count">06 BUILDS</span>
        </div>
      </div>

      {/* Standalone Real 3D Exploded Bat (Unboxed, Transparent Stage) */}
      <ExplodedBat3D selectedSetup={selectedSetup} />

      <div className="setup-grid">
        {SETUPS.map((s) => {
          const IconComponent = s.icon;
          const isSelected = s.id === selectedId;
          const cardColor = isSelected ? 'orange' : 'cream';
          const isAdded = addedId === s.id;

          return (
            <article
              key={s.id}
              onClick={() => setSelectedId(s.id)}
              className={`neo-card neo-card--${cardColor} setup-card setup-card--${cardColor}`}
              id={`setup-${s.id}`}
              style={{ cursor: 'pointer' }}
            >
              {/* TOP / UPPER CARD (Header + Itemized Blade / FH / BH Breakdown) */}
              <div className="neo-card-upper">
                <div className="neo-card-upper-inner">
                  <div className="neo-card-header">
                    <div className="neo-card-header-top">
                      <span className="neo-range-tag">{s.level}</span>
                      <span className="neo-num-tag">{s.num}</span>
                    </div>
                    <div className="neo-card-title-row">
                      <div className="neo-icon-wrap" title={s.name}>
                        <IconComponent
                          size={46}
                          className="neo-racket-icon"
                          variant={cardColor === 'orange' ? 'cream' : 'orange'}
                        />
                      </div>
                      <div className="neo-card-title-col">
                        <h3 className="neo-card-title">
                          <button
                            type="button"
                            aria-pressed={isSelected}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedId(s.id);
                            }}
                            onKeyDown={(e) => handleCardKeyDown(e, s.id)}
                            style={{
                              all: 'unset',
                              cursor: 'pointer',
                              display: 'block',
                              width: '100%',
                            }}
                          >
                            {s.name}
                          </button>
                        </h3>
                      </div>
                    </div>
                  </div>

                  {/* Itemized Blade + FH Rubber + BH Rubber Specs */}
                  <div className="neo-framed-box">
                    <span className="neo-corner neo-corner--tl" aria-hidden="true" />
                    <span className="neo-corner neo-corner--tr" aria-hidden="true" />
                    <span className="neo-corner neo-corner--bl" aria-hidden="true" />
                    <span className="neo-corner neo-corner--br" aria-hidden="true" />

                    <div className="neo-framed-content">
                      <div className="neo-specs-table">
                        <div className="neo-spec-row">
                          <span className="neo-spec-key">BLADE</span>
                          <span className="neo-spec-val" title={s.blade}>
                            {s.blade}
                          </span>
                          <span className="neo-spec-price">
                            {formatINR(s.bladeObj?.numericPrice)}
                          </span>
                        </div>
                        <div className="neo-spec-row">
                          <span className="neo-spec-key">FH RUBBER</span>
                          <span className="neo-spec-val" title={s.fhRubber}>
                            {s.fhRubber} · {s.fhThickness}
                          </span>
                          <span className="neo-spec-price">
                            {formatINR(s.fhObj?.numericPrice)}
                          </span>
                        </div>
                        <div className="neo-spec-row">
                          <span className="neo-spec-key">BH RUBBER</span>
                          <span className="neo-spec-val" title={s.bhRubber}>
                            {s.bhRubber} · {s.bhThickness}
                          </span>
                          <span className="neo-spec-price">
                            {formatINR(s.bhObj?.numericPrice)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* LOWER TICKET STUB (Total Price + Add to Bag & Customize CTAs) */}
              <div className="neo-card-lower">
                <div className="neo-card-lower-inner">
                  <div
                    className="neo-lower-footer"
                    style={{
                      flexWrap: 'wrap',
                      gap: '12px',
                      marginTop: 0,
                    }}
                  >
                    <div className="neo-price-block">
                      <span className="neo-price-label">
                        TOTAL · SAVE {formatINR(s.savings)} · + Free Glue
                      </span>
                      <span className="neo-price-val">{s.totalPrice}</span>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '8px',
                        alignItems: 'center',
                      }}
                    >
                      <button
                        type="button"
                        onClick={(e) => handleAddCompleteSetup(e, s)}
                        className="neo-cta-btn"
                        id={`setup-bag-btn-${s.id}`}
                        style={{ border: 'none', cursor: 'pointer' }}
                      >
                        {isAdded ? 'ADDED ✓' : 'ADD SETUP'}
                      </button>

                      <Link
                        href={`/builder?preset=${encodeURIComponent(s.id)}`}
                        onClick={(e) => e.stopPropagation()}
                        className="neo-cta-btn"
                        id={`setup-btn-${s.id}`}
                        style={{
                          background: 'rgba(17, 17, 16, 0.1)',
                          color: '#111110',
                          border: 'none',
                        }}
                      >
                        CUSTOMIZE →
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <div className="build-footer-cta">
        <Link href="/builder" className="btn-primary" id="build-customize-btn">
          OPEN CUSTOM BAT BUILDER →
        </Link>
      </div>
    </section>
  );
}

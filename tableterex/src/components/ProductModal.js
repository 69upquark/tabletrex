'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ALL_PRODUCTS } from '@/data/allProducts';
import { usePersistentCart } from '@/utils/storeStorage';
import { getProductHref, getProductIdByName } from '@/utils/productLinks';
import { getRubberThicknessOptions, getRubberColorOptions } from '@/utils/productOptions';
import { getWhatsAppProductUrl } from '@/utils/whatsapp';

function resolveMatchedProduct(product) {
  if (!product) return null;
  let found = null;
  if (product.id) {
    found = ALL_PRODUCTS.find((p) => p.id === product.id);
  }
  if (!found && product.name) {
    const resolvedId = getProductIdByName(product.name);
    if (resolvedId) {
      found = ALL_PRODUCTS.find((p) => p.id === resolvedId);
    }
  }
  if (!found && product.name) {
    const normName = product.name.toLowerCase().replace(/[^a-z0-9]/g, '');
    found = ALL_PRODUCTS.find(
      (p) => p.name.toLowerCase().replace(/[^a-z0-9]/g, '') === normName
    );
  }
  if (found) {
    return {
      ...product,
      ...found,
      desc: product.desc || found.desc,
    };
  }
  const parsedNumeric =
    Number(product.numericPrice) ||
    Number(product.priceNum) ||
    Number(String(product.price || '').replace(/[^0-9]/g, '')) ||
    0;
  return {
    ...product,
    numericPrice: parsedNumeric,
  };
}

function ProductModalContent({ product, onClose }) {
  const [, setCart] = usePersistentCart();
  const addedTimerRef = useRef(null);

  // Enrich modal product against ALL_PRODUCTS so cart & spec links use canonical SKU metadata
  const matchedProduct = useMemo(() => resolveMatchedProduct(product), [product]);

  const isRubber =
    matchedProduct?.category === 'Rubbers' ||
    String(matchedProduct?.category || '').toLowerCase().includes('rubber');

  const thicknessOptions = useMemo(
    () => (isRubber ? getRubberThicknessOptions(matchedProduct) : []),
    [isRubber, matchedProduct]
  );

  const colorOptions = useMemo(
    () => (isRubber ? getRubberColorOptions(matchedProduct) : []),
    [isRubber, matchedProduct]
  );

  const [qty, setQty] = useState(1);
  const [selectedThickness, setSelectedThickness] = useState(
    () => thicknessOptions[0] || ''
  );
  const [selectedColor, setSelectedColor] = useState(() => colorOptions[0] || '');
  const [added, setAdded] = useState(false);

  // Close on Escape
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Prevent body scroll while modal is mounted
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
      if (addedTimerRef.current) {
        clearTimeout(addedTimerRef.current);
      }
    };
  }, []);

  const selectedOptions = useMemo(() => {
    const opts = {};
    if (isRubber && selectedThickness) opts['Sponge Thickness'] = selectedThickness;
    if (isRubber && selectedColor) opts['Rubber Color'] = selectedColor;
    return opts;
  }, [isRubber, selectedThickness, selectedColor]);

  if (!matchedProduct) return null;

  const productHref = matchedProduct.id
    ? `/products/${matchedProduct.id}`
    : getProductHref(matchedProduct.name, matchedProduct.brand);

  const waLink = getWhatsAppProductUrl(matchedProduct, {
    ...selectedOptions,
    Quantity: `${qty} unit(s)`,
  });

  const handleAddToCart = () => {
    const itemToSave = {
      ...matchedProduct,
      selectedOptions,
    };

    setCart((prev) => {
      const existing = prev.find((item) => item.id === itemToSave.id);
      if (existing) {
        return prev.map((item) =>
          item.id === itemToSave.id
            ? { ...item, qty: (item.qty || 1) + qty, selectedOptions }
            : item
        );
      }
      return [...prev, { ...itemToSave, qty }];
    });

    if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
      window.gtag('event', 'add_to_cart', {
        currency: 'INR',
        value: (Number(matchedProduct.numericPrice) || 0) * qty,
        items: [
          {
            item_id: matchedProduct.id || matchedProduct.name,
            item_name: matchedProduct.name,
            item_brand: matchedProduct.brand,
            item_category: matchedProduct.category,
            price: Number(matchedProduct.numericPrice) || 0,
            quantity: qty,
          },
        ],
      });
    }

    setAdded(true);
    if (addedTimerRef.current) clearTimeout(addedTimerRef.current);
    addedTimerRef.current = setTimeout(() => setAdded(false), 1800);

    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('tabletrex:open-drawer', { detail: { tab: 'cart' } })
      );
    }
  };

  const mrpDisplay =
    matchedProduct.mrp ||
    (matchedProduct.mrpPrice
      ? `₹${Number(matchedProduct.mrpPrice).toLocaleString('en-IN')}.00`
      : null);

  return (
    <>
      <div
        className="modal-backdrop open"
        onClick={onClose}
        id="modal-backdrop"
      />

      <div
        className="modal open"
        role="dialog"
        aria-modal="true"
        aria-label={matchedProduct.name}
        id="product-modal"
      >
        {/* Header */}
        <div className="modal-header">
          <span className="modal-brand">TABLETREX</span>
          <button type="button" className="modal-close" onClick={onClose} id="modal-close-btn">
            [CLOSE]
          </button>
        </div>

        {/* Body */}
        <div className="modal-body">
          {/* Image */}
          <div className="modal-img-wrap" data-watermark={matchedProduct.brand}>
            <img
              className="modal-img"
              src={matchedProduct.image}
              alt={matchedProduct.name}
              loading="lazy"
              decoding="async"
            />
          </div>

          {/* Details */}
          <div className="modal-details" data-bg-text={matchedProduct.category}>
            <span className="modal-product-label">
              {matchedProduct.brand} — {matchedProduct.category}
            </span>
            <h3 className="modal-product-name">{matchedProduct.name}</h3>

            <div style={{ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', gap: '10px' }}>
              <span className="modal-price">{matchedProduct.price}</span>
              {mrpDisplay && (
                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.82rem',
                    color: 'var(--gray)',
                    textDecoration: 'line-through',
                  }}
                >
                  {mrpDisplay}
                </span>
              )}
              {matchedProduct.discountPercent ? (
                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.68rem',
                    fontWeight: 700,
                    letterSpacing: '0.08em',
                    padding: '3px 8px',
                    background: 'rgba(201, 86, 30, 0.14)',
                    color: 'var(--orange)',
                  }}
                >
                  {matchedProduct.discountPercent}% OFF
                </span>
              ) : null}
            </div>

            <p className="modal-desc">{matchedProduct.desc}</p>

            {/* Rubber Options (Color & Sponge Thickness) */}
            {isRubber && (colorOptions.length > 0 || thicknessOptions.length > 0) && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '2px' }}>
                {colorOptions.length > 0 && (
                  <div>
                    <div
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.62rem',
                        letterSpacing: '0.14em',
                        textTransform: 'uppercase',
                        color: 'var(--gray)',
                        marginBottom: '6px',
                      }}
                    >
                      Rubber Color: <strong style={{ color: 'var(--black)' }}>{selectedColor}</strong>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {colorOptions.map((color) => {
                        const active = selectedColor === color;
                        return (
                          <button
                            key={color}
                            type="button"
                            onClick={() => setSelectedColor(color)}
                            style={{
                              fontFamily: 'var(--font-mono)',
                              fontSize: '0.66rem',
                              letterSpacing: '0.08em',
                              textTransform: 'uppercase',
                              padding: '6px 12px',
                              border: active
                                ? '1.5px solid var(--orange)'
                                : '1px solid rgba(0, 0, 0, 0.18)',
                              background: active ? 'var(--black)' : 'transparent',
                              color: active ? 'var(--cream)' : 'var(--black)',
                              cursor: 'pointer',
                            }}
                          >
                            {color}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {thicknessOptions.length > 0 && (
                  <div>
                    <div
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.62rem',
                        letterSpacing: '0.14em',
                        textTransform: 'uppercase',
                        color: 'var(--gray)',
                        marginBottom: '6px',
                      }}
                    >
                      Sponge Thickness:{' '}
                      <strong style={{ color: 'var(--black)' }}>{selectedThickness}</strong>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {thicknessOptions.map((thickness) => {
                        const active = selectedThickness === thickness;
                        return (
                          <button
                            key={thickness}
                            type="button"
                            onClick={() => setSelectedThickness(thickness)}
                            style={{
                              fontFamily: 'var(--font-mono)',
                              fontSize: '0.66rem',
                              letterSpacing: '0.08em',
                              textTransform: 'uppercase',
                              padding: '6px 12px',
                              border: active
                                ? '1.5px solid var(--orange)'
                                : '1px solid rgba(0, 0, 0, 0.18)',
                              background: active ? 'var(--black)' : 'transparent',
                              color: active ? 'var(--cream)' : 'var(--black)',
                              cursor: 'pointer',
                            }}
                          >
                            {thickness}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="modal-actions">
              <div className="modal-qty">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  id="modal-qty-minus"
                  aria-label="Decrease quantity"
                >
                  −
                </button>
                <span>{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => q + 1)}
                  id="modal-qty-plus"
                  aria-label="Increase quantity"
                >
                  +
                </button>
              </div>
              <button
                type="button"
                className="modal-add-cart"
                id="modal-add-cart-btn"
                onClick={handleAddToCart}
                style={added ? { background: '#1e7e45', color: '#ffffff' } : undefined}
              >
                {added ? '✓ ADDED TO BAG' : 'ADD TO CART'}
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <a
                href={waLink}
                target="_blank"
                rel="noopener noreferrer"
                className="modal-wa-btn"
                id="modal-whatsapp-btn"
              >
                <span className="wa-icon">💬</span>
                ORDER ON WHATSAPP
              </a>

              <Link
                href={productHref}
                onClick={onClose}
                id="modal-view-specs-link"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '100%',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.68rem',
                  letterSpacing: '0.14em',
                  textTransform: 'uppercase',
                  padding: '11px 18px',
                  border: '1px solid rgba(17, 17, 16, 0.25)',
                  color: 'var(--black)',
                  textDecoration: 'none',
                  fontWeight: 700,
                }}
              >
                View Full Specs →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default function ProductModal({ product, onClose }) {
  if (!product) return null;
  const modalKey = product.id || product.name || 'product-modal';
  return <ProductModalContent key={modalKey} product={product} onClose={onClose} />;
}

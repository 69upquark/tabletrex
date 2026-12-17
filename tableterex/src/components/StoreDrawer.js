'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { ALL_PRODUCTS } from '@/data/allProducts';
import { getWhatsAppCartUrl } from '@/utils/whatsapp';

const FREE_SHIPPING_THRESHOLD = 999;

export default function StoreDrawer({
  open,
  activeTab = 'bag',
  onTabChange,
  onClose,
  cart = [],
  wishlistIds = [],
  onUpdateQty,
  onRemoveFromCart,
  onClearCart,
  onAddToCart,
  onToggleWishlist,
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const cartCount = cart.reduce((sum, item) => sum + (item.qty || 1), 0);
  const cartTotal = cart.reduce(
    (sum, item) => sum + (Number(item.numericPrice) || 0) * (item.qty || 1),
    0
  );
  const totalMrp = cart.reduce((sum, item) => {
    const unitMrp = Number(item.mrpPrice) || Math.round((Number(item.numericPrice) || 0) / 0.5292);
    return sum + unitMrp * (item.qty || 1);
  }, 0);
  const totalSavings = Math.max(0, totalMrp - cartTotal);

  const wishlistProducts = wishlistIds
    .map((id) => ALL_PRODUCTS.find((p) => p.id === id))
    .filter(Boolean);

  const freeShippingRemaining = Math.max(0, FREE_SHIPPING_THRESHOLD - cartTotal);
  const freeShippingPct = Math.min(100, Math.round((cartTotal / FREE_SHIPPING_THRESHOLD) * 100));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={activeTab === 'wishlist' ? 'Saved Wishlist' : 'Shopping Bag'}
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10050,
        background: 'rgba(17, 17, 16, 0.62)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        justifyContent: 'flex-end',
      }}
    >
      <aside
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '440px',
          maxWidth: '94vw',
          height: '100%',
          background: '#f6f1e7',
          color: '#111110',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '-16px 0 48px rgba(0, 0, 0, 0.35)',
          overflow: 'hidden',
        }}
      >
        {/* ── Dark Luxury Header + Segmented Tabs ── */}
        <div
          style={{
            background: '#111110',
            color: '#f5f0e8',
            padding: '18px 20px 14px',
            borderBottom: '1px solid rgba(255,255,255,0.08)',
            flexShrink: 0,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '14px',
            }}
          >
            <div>
              <div
                style={{
                  fontSize: '0.66rem',
                  letterSpacing: '0.14em',
                  textTransform: 'uppercase',
                  color: '#e86c3a',
                  fontWeight: 700,
                }}
              >
                TABLETREX INDIA · PRO STORE
              </div>
              <h3
                style={{
                  margin: '2px 0 0',
                  fontFamily: 'Playfair Display, serif',
                  fontSize: '1.35rem',
                  fontWeight: 600,
                  color: '#ffffff',
                }}
              >
                {activeTab === 'wishlist'
                  ? `Saved Wishlist (${wishlistProducts.length})`
                  : `Your Bag (${cartCount})`}
              </h3>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close drawer"
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '999px',
                border: '1px solid rgba(255,255,255,0.2)',
                background: 'rgba(255,255,255,0.08)',
                color: '#ffffff',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1rem',
                cursor: 'pointer',
              }}
            >
              ✕
            </button>
          </div>

          {/* Bag / Wishlist Tabs */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '8px',
              background: 'rgba(255,255,255,0.07)',
              padding: '4px',
              borderRadius: '10px',
            }}
          >
            <button
              type="button"
              onClick={() => onTabChange?.('bag')}
              style={{
                padding: '9px 12px',
                borderRadius: '7px',
                border: 'none',
                background: activeTab === 'bag' ? '#e86c3a' : 'transparent',
                color: activeTab === 'bag' ? '#ffffff' : 'rgba(245,240,232,0.72)',
                fontSize: '0.76rem',
                fontWeight: 700,
                letterSpacing: '0.07em',
                textTransform: 'uppercase',
                cursor: 'pointer',
              }}
            >
              Bag ({cartCount})
            </button>
            <button
              type="button"
              onClick={() => onTabChange?.('wishlist')}
              style={{
                padding: '9px 12px',
                borderRadius: '7px',
                border: 'none',
                background: activeTab === 'wishlist' ? '#e86c3a' : 'transparent',
                color: activeTab === 'wishlist' ? '#ffffff' : 'rgba(245,240,232,0.72)',
                fontSize: '0.76rem',
                fontWeight: 700,
                letterSpacing: '0.07em',
                textTransform: 'uppercase',
                cursor: 'pointer',
              }}
            >
              Wishlist ({wishlistProducts.length})
            </button>
          </div>
        </div>

        {/* ── Free Shipping Bar (Bag Tab Only) ── */}
        {activeTab === 'bag' && cart.length > 0 && (
          <div
            style={{
              padding: '12px 20px',
              background: '#ebe3d3',
              borderBottom: '1px solid rgba(17,17,16,0.08)',
              flexShrink: 0,
            }}
          >
            <div style={{ fontSize: '0.78rem', fontWeight: 600, marginBottom: '6px', color: '#111110' }}>
              {freeShippingRemaining === 0
                ? '✓ Unlocked Free Insured Pan-India Express Shipping + Assembly'
                : `Add ₹${freeShippingRemaining.toLocaleString('en-IN')} more for Free Express Shipping`}
            </div>
            <div
              style={{
                height: '5px',
                borderRadius: '999px',
                background: 'rgba(17,17,16,0.12)',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${freeShippingPct}%`,
                  height: '100%',
                  background: freeShippingRemaining === 0 ? '#1b8a4b' : '#c85a32',
                  transition: 'width 0.3s ease',
                }}
              />
            </div>
          </div>
        )}

        {/* ── Scrollable Body ── */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            overflowX: 'hidden',
            padding: '18px 20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          {activeTab === 'bag' ? (
            cart.length === 0 ? (
              <div
                style={{
                  margin: 'auto 0',
                  textAlign: 'center',
                  padding: '36px 18px',
                  background: '#ffffff',
                  borderRadius: '16px',
                  border: '1px solid rgba(17,17,16,0.08)',
                }}
              >
                <div style={{ fontSize: '2rem', marginBottom: '10px', opacity: 0.75 }}>🏓</div>
                <h4 style={{ margin: '0 0 6px', fontSize: '1.1rem', fontWeight: 700 }}>
                  Your Bag Is Empty
                </h4>
                <p style={{ margin: '0 0 18px', fontSize: '0.85rem', opacity: 0.7, lineHeight: 1.5 }}>
                  Add blades, rubbers, or ready bats to get wholesale-direct pricing and free VOC-free assembly.
                </p>
                <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={onClose}
                    style={{
                      padding: '11px 18px',
                      borderRadius: '999px',
                      border: 'none',
                      background: '#111110',
                      color: '#ffffff',
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      letterSpacing: '0.07em',
                      textTransform: 'uppercase',
                      cursor: 'pointer',
                    }}
                  >
                    Continue Shopping
                  </button>
                  {wishlistProducts.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onTabChange?.('wishlist')}
                      style={{
                        padding: '11px 18px',
                        borderRadius: '999px',
                        border: '1px solid rgba(17,17,16,0.2)',
                        background: 'transparent',
                        color: '#111110',
                        fontSize: '0.76rem',
                        fontWeight: 700,
                        letterSpacing: '0.07em',
                        textTransform: 'uppercase',
                        cursor: 'pointer',
                      }}
                    >
                      View Wishlist ({wishlistProducts.length})
                    </button>
                  )}
                </div>
              </div>
            ) : (
              cart.map((item) => {
                const itemQty = item.qty || 1;
                const unitPrice = Number(item.numericPrice) || 0;
                const unitMrp = Number(item.mrpPrice) || Math.round(unitPrice / 0.5292);
                const discPct = item.discountPercent || Math.round(((unitMrp - unitPrice) / unitMrp) * 100);
                const isSaved = wishlistIds.includes(item.id);

                return (
                  <div
                    key={item.id}
                    style={{
                      display: 'flex',
                      gap: '14px',
                      padding: '12px',
                      borderRadius: '14px',
                      background: '#ffffff',
                      border: '1px solid rgba(17,17,16,0.08)',
                      boxShadow: '0 4px 14px rgba(0,0,0,0.04)',
                      alignItems: 'center',
                    }}
                  >
                    <Link
                      href={`/products/${item.id}`}
                      onClick={onClose}
                      style={{
                        width: '78px',
                        height: '78px',
                        borderRadius: '10px',
                        background: '#f6f1e7',
                        border: '1px solid rgba(17,17,16,0.06)',
                        overflow: 'hidden',
                        flexShrink: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '6px',
                      }}
                    >
                      <img
                        src={item.image}
                        alt={item.name}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'contain',
                          display: 'block',
                        }}
                      />
                    </Link>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: '0.66rem',
                          fontWeight: 700,
                          letterSpacing: '0.07em',
                          textTransform: 'uppercase',
                          color: '#c85a32',
                          marginBottom: '2px',
                        }}
                      >
                        {item.brand} · {item.category}
                      </div>

                      <Link
                        href={`/products/${item.id}`}
                        onClick={onClose}
                        style={{
                          display: 'block',
                          fontSize: '0.92rem',
                          fontWeight: 700,
                          color: '#111110',
                          textDecoration: 'none',
                          lineHeight: 1.25,
                          marginBottom: '4px',
                        }}
                      >
                        {item.name}
                      </Link>

                      <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
                        <span style={{ fontSize: '0.96rem', fontWeight: 800, color: '#111110' }}>
                          ₹{(unitPrice * itemQty).toLocaleString('en-IN')}.00
                        </span>
                        {unitMrp > unitPrice && (
                          <span style={{ fontSize: '0.75rem', textDecoration: 'line-through', opacity: 0.48 }}>
                            ₹{(unitMrp * itemQty).toLocaleString('en-IN')}
                          </span>
                        )}
                        {discPct > 0 && (
                          <span
                            style={{
                              fontSize: '0.65rem',
                              fontWeight: 700,
                              padding: '2px 6px',
                              borderRadius: '999px',
                              background: 'rgba(200, 90, 50, 0.14)',
                              color: '#b8471f',
                            }}
                          >
                            {discPct}% OFF
                          </span>
                        )}
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                        {/* Quantity Stepper */}
                        <div
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            border: '1px solid rgba(17,17,16,0.16)',
                            borderRadius: '999px',
                            overflow: 'hidden',
                            background: '#faf7f2',
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => onUpdateQty?.(item.id, -1)}
                            aria-label="Decrease quantity"
                            style={{
                              width: '28px',
                              height: '28px',
                              border: 'none',
                              background: 'transparent',
                              color: '#111110',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            −
                          </button>
                          <span style={{ minWidth: '24px', textAlign: 'center', fontSize: '0.82rem', fontWeight: 700 }}>
                            {itemQty}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty?.(item.id, 1)}
                            aria-label="Increase quantity"
                            style={{
                              width: '28px',
                              height: '28px',
                              border: 'none',
                              background: 'transparent',
                              color: '#111110',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            +
                          </button>
                        </div>

                        {/* Actions */}
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
                          {!isSaved && onToggleWishlist && (
                            <button
                              type="button"
                              onClick={(e) => onToggleWishlist(item.id, e)}
                              style={{
                                border: 'none',
                                background: 'transparent',
                                fontSize: '0.72rem',
                                fontWeight: 600,
                                color: '#55524d',
                                cursor: 'pointer',
                                textDecoration: 'underline',
                              }}
                            >
                              Save
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              onRemoveFromCart
                                ? onRemoveFromCart(item.id)
                                : onUpdateQty?.(item.id, -itemQty)
                            }
                            aria-label={`Remove ${item.name}`}
                            style={{
                              border: 'none',
                              background: 'transparent',
                              fontSize: '0.72rem',
                              fontWeight: 600,
                              color: '#b42318',
                              cursor: 'pointer',
                            }}
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )
          ) : wishlistProducts.length === 0 ? (
            <div
              style={{
                margin: 'auto 0',
                textAlign: 'center',
                padding: '36px 18px',
                background: '#ffffff',
                borderRadius: '16px',
                border: '1px solid rgba(17,17,16,0.08)',
              }}
            >
              <div style={{ fontSize: '2rem', marginBottom: '10px', opacity: 0.75 }}>♡</div>
              <h4 style={{ margin: '0 0 6px', fontSize: '1.1rem', fontWeight: 700 }}>
                Your Wishlist Is Empty
              </h4>
              <p style={{ margin: '0 0 18px', fontSize: '0.85rem', opacity: 0.7, lineHeight: 1.5 }}>
                Tap the heart icon on any blade, rubber, or match racket to compare your favorite setups here.
              </p>
              <button
                type="button"
                onClick={onClose}
                style={{
                  padding: '11px 18px',
                  borderRadius: '999px',
                  border: 'none',
                  background: '#111110',
                  color: '#ffffff',
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  letterSpacing: '0.07em',
                  textTransform: 'uppercase',
                  cursor: 'pointer',
                }}
              >
                Explore Products
              </button>
            </div>
          ) : (
            wishlistProducts.map((prod) => (
              <div
                key={prod.id}
                style={{
                  display: 'flex',
                  gap: '14px',
                  padding: '12px',
                  borderRadius: '14px',
                  background: '#ffffff',
                  border: '1px solid rgba(17,17,16,0.08)',
                  boxShadow: '0 4px 14px rgba(0,0,0,0.04)',
                  alignItems: 'center',
                }}
              >
                <Link
                  href={`/products/${prod.id}`}
                  onClick={onClose}
                  style={{
                    width: '78px',
                    height: '78px',
                    borderRadius: '10px',
                    background: '#f6f1e7',
                    border: '1px solid rgba(17,17,16,0.06)',
                    overflow: 'hidden',
                    flexShrink: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '6px',
                  }}
                >
                  <img
                    src={prod.image}
                    alt={prod.name}
                    style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
                  />
                </Link>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: '0.66rem',
                      fontWeight: 700,
                      letterSpacing: '0.07em',
                      textTransform: 'uppercase',
                      color: '#c85a32',
                      marginBottom: '2px',
                    }}
                  >
                    {prod.brand} · {prod.category}
                  </div>

                  <Link
                    href={`/products/${prod.id}`}
                    onClick={onClose}
                    style={{
                      display: 'block',
                      fontSize: '0.92rem',
                      fontWeight: 700,
                      color: '#111110',
                      textDecoration: 'none',
                      lineHeight: 1.25,
                      marginBottom: '4px',
                    }}
                  >
                    {prod.name}
                  </Link>

                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginBottom: '10px' }}>
                    <span style={{ fontSize: '0.95rem', fontWeight: 800, color: '#111110' }}>
                      {prod.price}
                    </span>
                    {prod.mrp && (
                      <span style={{ fontSize: '0.75rem', textDecoration: 'line-through', opacity: 0.48 }}>
                        {prod.mrp}
                      </span>
                    )}
                    {prod.discountPercent && (
                      <span
                        style={{
                          fontSize: '0.65rem',
                          fontWeight: 700,
                          padding: '2px 6px',
                          borderRadius: '999px',
                          background: 'rgba(200, 90, 50, 0.14)',
                          color: '#b8471f',
                        }}
                      >
                        {prod.discountPercent}% OFF
                      </span>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <button
                      type="button"
                      onClick={(e) => {
                        onAddToCart?.(prod, e, true);
                        onTabChange?.('bag');
                      }}
                      style={{
                        flex: 1,
                        padding: '8px 12px',
                        borderRadius: '999px',
                        border: 'none',
                        background: '#111110',
                        color: '#ffffff',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        letterSpacing: '0.06em',
                        textTransform: 'uppercase',
                        cursor: 'pointer',
                      }}
                    >
                      Move to Bag
                    </button>
                    <button
                      type="button"
                      onClick={(e) => onToggleWishlist?.(prod.id, e)}
                      aria-label={`Remove ${prod.name} from wishlist`}
                      style={{
                        padding: '8px 11px',
                        borderRadius: '999px',
                        border: '1px solid rgba(17,17,16,0.14)',
                        background: '#ffffff',
                        color: '#b42318',
                        fontSize: '0.72rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* ── Footer Summary (Bag Tab with Items) ── */}
        {activeTab === 'bag' && cart.length > 0 && (
          <div
            style={{
              padding: '16px 20px 20px',
              background: '#ffffff',
              borderTop: '1px solid rgba(17,17,16,0.1)',
              flexShrink: 0,
            }}
          >
            {totalSavings > 0 && (
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '0.78rem',
                  color: '#1b8a4b',
                  fontWeight: 700,
                  marginBottom: '6px',
                }}
              >
                <span>Wholesale Savings vs MRP</span>
                <span>− ₹{totalSavings.toLocaleString('en-IN')}.00</span>
              </div>
            )}

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                marginBottom: '14px',
              }}
            >
              <span style={{ fontSize: '0.92rem', fontWeight: 600, color: '#55524d' }}>
                Subtotal ({cartCount} {cartCount === 1 ? 'item' : 'items'})
              </span>
              <span
                style={{
                  fontFamily: 'Playfair Display, serif',
                  fontSize: '1.38rem',
                  fontWeight: 700,
                  color: '#111110',
                }}
              >
                ₹{cartTotal.toLocaleString('en-IN')}.00
              </span>
            </div>

            <a
              href={getWhatsAppCartUrl(cart, cartTotal)}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                width: '100%',
                padding: '14px 18px',
                borderRadius: '12px',
                background: '#25D366',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '10px',
                textDecoration: 'none',
                fontSize: '0.84rem',
                fontWeight: 800,
                letterSpacing: '0.07em',
                textTransform: 'uppercase',
                boxShadow: '0 8px 20px rgba(37, 211, 102, 0.25)',
              }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2zm5.78 14.12c-.24.68-1.39 1.31-1.92 1.39-.5.08-1.14.12-3.69-.93-3.26-1.35-5.36-4.66-5.52-4.88-.16-.22-1.32-1.76-1.32-3.36s.84-2.39 1.14-2.72c.3-.33.66-.41.88-.41.22 0 .44 0 .63.01.2.01.47-.08.74.56.27.66.93 2.27 1.01 2.44.08.16.14.36.03.58-.11.22-.16.36-.33.56-.16.2-.35.45-.5.6-.16.16-.33.34-.14.67.19.33.84 1.39 1.8 2.25 1.24 1.1 2.28 1.44 2.61 1.6.33.16.52.14.71-.08.19-.22.82-.96 1.04-1.29.22-.33.44-.27.74-.16.3.11 1.92.9 2.25 1.06.33.16.55.25.63.39.08.14.08.82-.16 1.5z" />
              </svg>
              <span>ORDER VIA WHATSAPP →</span>
            </a>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginTop: '10px',
                fontSize: '0.7rem',
                color: '#6b655c',
              }}
            >
              <span>100% Genuine Gear · Free VOC-Free Assembly</span>
              {onClearCart && (
                <button
                  type="button"
                  onClick={onClearCart}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: '#6b655c',
                    textDecoration: 'underline',
                    fontSize: '0.7rem',
                    cursor: 'pointer',
                  }}
                >
                  Clear Bag
                </button>
              )}
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}

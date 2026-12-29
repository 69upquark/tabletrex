'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ALL_PRODUCTS } from '@/data/allProducts';
import {
  getWhatsAppCartUrl,
  getCartOrderText,
  getCartMailtoUrl,
  isDesktopBrowser,
  toWhatsAppWebUrl,
} from '@/utils/whatsapp';
import { inferMrpFromSale, calcDiscountPercent } from '@/utils/pricing';
import { sendTelemetry, trackEvent } from '@/utils/analytics';
import {
  getCartItemKey,
  addProductToCart,
  usePersistentCart,
  usePersistentWishlist,
  usePersistentCustomerDetails,
} from '@/utils/storeStorage';

const PERK_TIER_1 = 3500;
const PERK_TIER_2 = 8000;

const PAYMENT_OPTIONS = [
  { value: 'UPI', label: 'UPI (GPay / PhonePe)' },
  { value: 'Card / Netbanking', label: 'Card / Netbanking' },
  { value: 'COD', label: 'COD' },
];

function buildOrderRef() {
  return `TTX-${Date.now().toString(36).toUpperCase()}`;
}

export default function StoreDrawer({
  open,
  activeTab = 'bag',
  onTabChange,
  onClose,
  cart: cartProp,
  wishlistIds: wishlistProp,
  onUpdateQty,
  onRemoveFromCart,
  onClearCart,
  onAddToCart,
  onToggleWishlist,
}) {
  const [fallbackCart, setFallbackCart] = usePersistentCart();
  const [fallbackWishlist, setFallbackWishlist] = usePersistentWishlist();
  const [customer, setCustomer] = usePersistentCustomerDetails();

  const [assemblyDismissed, setAssemblyDismissed] = useState(false);
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [checkingPromo, setCheckingPromo] = useState(false);
  const [promoFeedback, setPromoFeedback] = useState('');
  const [directOrderRef, setDirectOrderRef] = useState('');
  const [directOrderError, setDirectOrderError] = useState('');
  const [directOrderSnapshot, setDirectOrderSnapshot] = useState(null);
  const [copiedOrder, setCopiedOrder] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    setIsDesktop(isDesktopBrowser());
  }, []);

  const cart = Array.isArray(cartProp) ? cartProp : fallbackCart;
  const wishlistIds = Array.isArray(wishlistProp) ? wishlistProp : fallbackWishlist;

  const hasBladeAndRubber = useMemo(
    () =>
      cart.some((item) => item.category === 'Blades') &&
      cart.some((item) => item.category === 'Rubbers'),
    [cart]
  );

  // Live stock + per-color rubber availability map for cart badges & enquiry notes
  const [stockData, setStockData] = useState({ stock: {}, colors: {} });
  useEffect(() => {
    if (!open || typeof window === 'undefined') return undefined;
    if (window.__ttStockMap && window.__ttStockColorsMap) {
      setStockData({ stock: window.__ttStockMap, colors: window.__ttStockColorsMap });
      return undefined;
    }
    let cancelled = false;
    fetch('/api/stock')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (cancelled || !d?.ok || !d?.stock) return;
        window.__ttStockMap = d.stock;
        window.__ttStockColorsMap = d.colors || {};
        setStockData({ stock: d.stock, colors: d.colors || {} });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [open]);

  const getItemOosInfo = (item) => {
    if (!item) return null;
    const color = String(item.selectedOptions?.color || '').trim();
    const colorKey = color.toLowerCase();
    const colorMap = stockData.colors?.[item.id];
    if (
      item.category === 'Rubbers' &&
      colorMap &&
      colorKey &&
      Object.prototype.hasOwnProperty.call(colorMap, colorKey)
    ) {
      const qty = Number(colorMap[colorKey]) || 0;
      if (qty === 0) {
        return { isOos: true, color, label: `${color} · Out of Stock (Reserve)` };
      }
      return { isOos: false, color, qty };
    }
    if (Object.prototype.hasOwnProperty.call(stockData.stock || {}, item.id)) {
      const qty = Number(stockData.stock[item.id]) || 0;
      if (qty === 0) {
        return { isOos: true, color, label: color ? `${color} · Out of Stock (Reserve)` : 'Out of Stock (Reserve)' };
      }
      return { isOos: false, color, qty };
    }
    if (item.inStock === false) {
      return { isOos: true, color, label: color ? `${color} · Out of Stock (Reserve)` : 'Out of Stock (Reserve)' };
    }
    return null;
  };

  // Auto-enable Free VOC-Free Assembly when cart has both a Blade and a Rubber
  useEffect(() => {
    if (hasBladeAndRubber && !customer.freeAssembly && !assemblyDismissed) {
      setCustomer({ freeAssembly: true });
    }
  }, [hasBladeAndRubber, customer.freeAssembly, assemblyDismissed, setCustomer]);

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

  const crossSellItems = useMemo(() => {
    const inCartIds = new Set(cart.map((item) => item.id));
    const eligible = ALL_PRODUCTS.filter(
      (p) =>
        !inCartIds.has(p.id) &&
        (p.category === 'Care & Glue' || p.category === 'Plastic Balls') &&
        (Number(p.numericPrice) || 0) <= 900
    );

    const picks = [];
    const pickFirst = (predicate) => {
      const found = eligible.find((p) => !picks.some((x) => x.id === p.id) && predicate(p));
      if (found) picks.push(found);
    };

    pickFirst((p) => /edge tape/i.test(p.name));
    pickFirst((p) => /protect|clean/i.test(p.name));
    pickFirst((p) => p.category === 'Plastic Balls' && /3\*|3-star|3 star/i.test(p.name));

    for (const item of eligible) {
      if (picks.length >= 3) break;
      if (!picks.some((x) => x.id === item.id)) {
        picks.push(item);
      }
    }

    return picks.slice(0, 3);
  }, [cart]);

  if (!open) return null;

  const cartCount = cart.reduce((sum, item) => sum + (Number(item.qty) || 1), 0);
  const cartTotal = cart.reduce(
    (sum, item) => sum + (Number(item.numericPrice) || 0) * (Number(item.qty) || 1),
    0
  );
  const totalMrp = cart.reduce((sum, item) => {
    const unitPrice = Number(item.numericPrice) || 0;
    const unitMrp = inferMrpFromSale(unitPrice, item.mrpPrice);
    return sum + unitMrp * (Number(item.qty) || 1);
  }, 0);
  const totalSavings = Math.max(0, totalMrp - cartTotal);

  const discountAmount = (() => {
    if (!appliedCoupon || !appliedPromo) return 0;
    const minReq = Number(appliedCoupon.minOrderInr) || 0;
    if (minReq > 0 && cartTotal < minReq) return 0;
    let amt =
      appliedCoupon.discountType === 'fixed'
        ? Math.round(Number(appliedCoupon.discountValue) || 0)
        : Math.round((cartTotal * (Number(appliedCoupon.discountValue) || 0)) / 100);
    const maxCap = Number(appliedCoupon.maxDiscountInr) || 0;
    if (appliedCoupon.discountType !== 'fixed' && maxCap > 0) {
      amt = Math.min(amt, Math.round(maxCap));
    }
    return Math.max(0, Math.min(amt, Math.round(cartTotal)));
  })();
  const finalPayable = Math.max(0, cartTotal - discountAmount);

  const wishlistProducts = wishlistIds
    .map((id) => ALL_PRODUCTS.find((p) => p.id === id))
    .filter(Boolean);

  // Tiered Pro Perks Progress
  let perkText = '';
  let perkPct = 100;
  let allPerksUnlocked = false;
  if (cartTotal < PERK_TIER_1) {
    const rem = PERK_TIER_1 - cartTotal;
    perkPct = Math.min(100, Math.round((cartTotal / PERK_TIER_1) * 100));
    perkText = `Insured Pan-India courier · Add ₹${rem.toLocaleString('en-IN')} for free edge tape`;
  } else if (cartTotal < PERK_TIER_2) {
    const rem = PERK_TIER_2 - cartTotal;
    perkPct = Math.min(100, Math.round((cartTotal / PERK_TIER_2) * 100));
    perkText = `✓ Free Edge Tape unlocked · Add ₹${rem.toLocaleString('en-IN')} for free 3-star balls`;
  } else {
    perkPct = 100;
    allPerksUnlocked = true;
    perkText = '✓ Free Edge Tape & 3-Star Balls Unlocked';
  }

  const handleQtyDelta = (itemKey, delta) => {
    if (onUpdateQty) {
      onUpdateQty(itemKey, delta);
      return;
    }
    setFallbackCart((prev) =>
      prev
        .map((item) => {
          if (getCartItemKey(item) === itemKey) {
            const nextQty = (Number(item.qty) || 1) + delta;
            return nextQty > 0 ? { ...item, qty: nextQty } : null;
          }
          return item;
        })
        .filter(Boolean)
    );
  };

  const handleRemoveItem = (itemKey, itemQty) => {
    if (onRemoveFromCart) {
      onRemoveFromCart(itemKey);
      return;
    }
    if (onUpdateQty) {
      onUpdateQty(itemKey, -itemQty);
      return;
    }
    setFallbackCart((prev) => prev.filter((item) => getCartItemKey(item) !== itemKey));
  };

  const handleClear = () => {
    if (onClearCart) {
      onClearCart();
    } else {
      setFallbackCart([]);
    }
  };

  const handleAddCrossSell = (prod, e) => {
    if (e) e.stopPropagation();
    if (onAddToCart) {
      onAddToCart(prod, e, true);
    } else {
      setFallbackCart((prev) => addProductToCart(prev, prod, 1));
    }
  };

  const handleToggleSave = (id, e) => {
    if (onToggleWishlist) {
      onToggleWishlist(id, e);
      return;
    }
    if (e) e.stopPropagation();
    setFallbackWishlist((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleApplyPromo = async (e) => {
    e.preventDefault();
    const code = promoInput.trim().toUpperCase().replace(/\s+/g, '');
    if (!code) {
      setAppliedPromo('');
      setAppliedCoupon(null);
      setPromoFeedback('');
      return;
    }

    setCheckingPromo(true);
    try {
      const res = await fetch(
        `/api/coupons/validate?code=${encodeURIComponent(code)}&subtotal=${encodeURIComponent(cartTotal)}`,
        { cache: 'no-store' }
      );
      if (res.ok) {
        const data = await res.json().catch(() => null);
        if (data?.ok && data?.valid && data?.coupon) {
          setAppliedPromo(data.coupon.code);
          setAppliedCoupon(data.coupon);
          setPromoFeedback(data.coupon.message || `✓ ${data.coupon.code} applied!`);
          return;
        }
        setAppliedPromo('');
        setAppliedCoupon(null);
        setPromoFeedback(data?.error || 'Invalid or expired coupon code.');
        return;
      }
    } catch {
      // Fallback below for offline / local Next.js dev server without Worker API
    } finally {
      setCheckingPromo(false);
    }

    if (code === 'TTXCLUB5') {
      const fallback = {
        code: 'TTXCLUB5',
        discountType: 'percent',
        discountValue: 5,
        minOrderInr: 10000,
        maxDiscountInr: 0,
      };
      setAppliedPromo('TTXCLUB5');
      setAppliedCoupon(fallback);
      setPromoFeedback(
        cartTotal >= 10000
          ? '✓ TTXCLUB5 applied — 5% Club & Combo discount active!'
          : '✓ TTXCLUB5 noted for Academy / Combo Perk (5% off unlocks at ₹10,000+).'
      );
    } else {
      setAppliedPromo('');
      setAppliedCoupon(null);
      setPromoFeedback('Invalid code. Try TTXCLUB5 or check with TableTrex for active offers.');
    }
  };

  const phoneDigits = (customer.phone || '').replace(/\D/g, '');
  const showPhoneHint = Boolean(customer.phone?.trim()) && phoneDigits.length < 10;
  const emailTrimmed = (customer.email || '').trim();
  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrimmed);
  const showEmailHint = Boolean(emailTrimmed) && !isEmailValid;

  const cartWithOosNotes = cart.map((item) => {
    const oos = getItemOosInfo(item);
    if (!oos?.isOos) return item;
    const tag = oos.color ? `[OUT OF STOCK - RESERVE: ${oos.color}]` : '[OUT OF STOCK - RESERVE]';
    return {
      ...item,
      name: `${item.name} ${tag}`,
    };
  });

  const whatsAppUrl = getWhatsAppCartUrl(cartWithOosNotes, cartTotal, {
    customer,
    freeAssembly: Boolean(customer.freeAssembly),
    assemblyNote: customer.assemblyNote,
    promoCode: appliedPromo,
    discountAmount,
  });

  const resolvedWhatsAppUrl = isDesktop ? toWhatsAppWebUrl(whatsAppUrl) : whatsAppUrl;

  const orderMailtoUrl = getCartMailtoUrl(cartWithOosNotes, cartTotal, {
    customer,
    freeAssembly: Boolean(customer.freeAssembly),
    assemblyNote: customer.assemblyNote,
    promoCode: appliedPromo,
    discountAmount,
    orderRef: directOrderRef || undefined,
  });

  const buildOrderPayload = (orderRef, modeSuffix = '') => {
    const orderItems = cart.map((item) => {
      const oos = getItemOosInfo(item);
      const tag = oos?.isOos
        ? oos.color
          ? ` [OUT OF STOCK - RESERVE: ${oos.color}]`
          : ' [OUT OF STOCK - RESERVE]'
        : '';
      return {
        id: item.id,
        name: `${item.name}${tag}`,
        brand: item.brand,
        category: item.category,
        qty: Number(item.qty) || 1,
        price: Number(item.numericPrice) || 0,
        selectedOptions: {
          ...(item.selectedOptions || {}),
          ...(oos?.isOos ? { stockStatus: `Out of Stock (Reserve${oos.color ? ` - ${oos.color}` : ''})` } : {}),
        },
      };
    });
    const basePayment = customer.paymentMethod || 'UPI';
    const paymentLabel = modeSuffix ? `${basePayment} · ${modeSuffix}` : basePayment;
    return {
      orderItems,
      payload: {
        event_type: 'whatsapp_order',
        order_ref: orderRef,
        customer_name: (customer.name || '').trim(),
        customer_phone: (customer.phone || '').trim(),
        customer_email: (customer.email || '').trim(),
        city_pincode: (customer.cityPincode || '').trim(),
        address: (customer.address || '').trim(),
        payment_method: paymentLabel,
        free_assembly: Boolean(customer.freeAssembly),
        assembly_note: (customer.assemblyNote || '').trim(),
        gstin: (customer.gstin || '').trim(),
        promo_code: appliedPromo || '',
        discount_inr: discountAmount,
        total_inr: finalPayable,
        items: orderItems,
      },
    };
  };

  const handleWhatsAppCheckout = (event) => {
    const cleanName = (customer.name || '').trim();
    const digits = (customer.phone || '').replace(/\D/g, '');
    if (!cleanName || digits.length < 10) {
      if (event && typeof event.preventDefault === 'function') {
        event.preventDefault();
      }
      setDirectOrderError(
        'Please enter your Full Name and 10-digit Mobile Number above — we will call you, share the payment QR, and confirm your order enquiry.'
      );
      return;
    }
    setDirectOrderError('');
    const orderRef = buildOrderRef();
    const { orderItems, payload } = buildOrderPayload(orderRef, isDesktop ? 'WA Web' : '');

    trackEvent('begin_checkout', {
      currency: 'INR',
      value: finalPayable,
      items: orderItems.map((item) => ({
        item_id: item.id,
        item_name: item.name,
        item_brand: item.brand,
        item_category: item.category,
        price: item.price,
        quantity: item.qty,
      })),
    });

    sendTelemetry(payload);
  };

  const handleDirectOrderSubmit = () => {
    const cleanName = (customer.name || '').trim();
    const digits = (customer.phone || '').replace(/\D/g, '');
    const cleanEmail = (customer.email || '').trim();
    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail);
    if (!cleanName || digits.length < 10 || !validEmail) {
      setDirectOrderError(
        'Please enter your Full Name, 10-digit Mobile Number, and valid Email Address above so we can confirm your enquiry.'
      );
      return;
    }
    setDirectOrderError('');
    const orderRef = buildOrderRef();
    const submittedAtIst = new Date().toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
    const { orderItems, payload } = buildOrderPayload(orderRef, 'Enquiry (Web)');
    const summaryText = getCartOrderText(cart, cartTotal, {
      customer,
      freeAssembly: Boolean(customer.freeAssembly),
      assemblyNote: customer.assemblyNote,
      promoCode: appliedPromo,
      discountAmount,
      orderRef,
    });

    trackEvent('begin_checkout', {
      currency: 'INR',
      value: finalPayable,
      items: orderItems.map((item) => ({
        item_id: item.id,
        item_name: item.name,
        item_brand: item.brand,
        item_category: item.category,
        price: item.price,
        quantity: item.qty,
      })),
    });

    sendTelemetry(payload);
    setDirectOrderRef(orderRef);
    setDirectOrderSnapshot({
      orderRef,
      submittedAtIst,
      total: finalPayable,
      phone: customer.phone.trim(),
      summaryText,
      waUrl: resolvedWhatsAppUrl,
      mailtoUrl: getCartMailtoUrl(cart, cartTotal, {
        customer,
        freeAssembly: Boolean(customer.freeAssembly),
        assemblyNote: customer.assemblyNote,
        promoCode: appliedPromo,
        discountAmount,
        orderRef,
      }),
    });
  };

  const handleCopyOrder = async (customText) => {
    const text =
      customText ||
      getCartOrderText(cart, cartTotal, {
        customer,
        freeAssembly: Boolean(customer.freeAssembly),
        assemblyNote: customer.assemblyNote,
        promoCode: appliedPromo,
        discountAmount,
        orderRef: directOrderRef || undefined,
      });
    try {
      await navigator.clipboard.writeText(text);
      setCopiedOrder(true);
      setTimeout(() => setCopiedOrder(false), 2200);
    } catch {
      setCopiedOrder(false);
    }
  };

  const inputStyle = {
    width: '100%',
    minWidth: 0,
    padding: '8px 10px',
    borderRadius: '8px',
    border: '1px solid rgba(17,17,16,0.16)',
    background: '#faf7f2',
    color: '#111110',
    fontSize: '0.78rem',
    fontWeight: 600,
    boxSizing: 'border-box',
  };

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
          width: '450px',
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
              <h3
                style={{
                  margin: 0,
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

        {/* ── Pro Perks Progress Bar (Bag Tab Only) ── */}
        {activeTab === 'bag' && cart.length > 0 && (
          <div
            style={{
              padding: '10px 20px',
              background: '#ebe3d3',
              borderBottom: '1px solid rgba(17,17,16,0.08)',
              flexShrink: 0,
            }}
          >
            <div style={{ fontSize: '0.73rem', fontWeight: 700, marginBottom: '6px', color: '#1b8a4b', lineHeight: 1.35 }}>
              {perkText}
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
                  width: `${perkPct}%`,
                  height: '100%',
                  background: allPerksUnlocked || cartTotal >= PERK_TIER_1 ? '#1b8a4b' : '#c85a32',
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
            padding: '16px 20px',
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
                  Your bag is empty
                </h4>
                <p style={{ margin: '0 0 18px', fontSize: '0.85rem', opacity: 0.7, lineHeight: 1.5 }}>
                  Add blades, rubbers or bats to start.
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
              <>
                {cart.map((item) => {
                  const itemKey = getCartItemKey(item);
                  const itemQty = Number(item.qty) || 1;
                  const unitPrice = Number(item.numericPrice) || 0;
                  const unitMrp = inferMrpFromSale(unitPrice, item.mrpPrice);
                  const discPct =
                    Number(item.discountPercent) || calcDiscountPercent(unitMrp, unitPrice);
                  const isSaved = wishlistIds.includes(item.id);
                  const optionBadges = Object.entries(item.selectedOptions || {})
                    .filter(([k, v]) => Boolean(v) && k.toLowerCase() !== 'quantity')
                    .map(([k, v]) => ({ key: k, value: String(v) }));

                  return (
                    <div
                      key={itemKey}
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
                          width: '74px',
                          height: '74px',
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
                            fontSize: '0.65rem',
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
                            fontSize: '0.9rem',
                            fontWeight: 700,
                            color: '#111110',
                            textDecoration: 'none',
                            lineHeight: 1.25,
                            marginBottom: optionBadges.length > 0 ? '5px' : '4px',
                          }}
                        >
                          {item.name}
                        </Link>

                        {optionBadges.length > 0 && (
                          <div
                            style={{
                              display: 'flex',
                              flexWrap: 'wrap',
                              gap: '4px',
                              marginBottom: '6px',
                            }}
                          >
                            {optionBadges.map((opt) => (
                              <span
                                key={`${itemKey}-${opt.key}`}
                                style={{
                                  fontSize: '0.66rem',
                                  fontWeight: 700,
                                  padding: '2px 7px',
                                  borderRadius: '999px',
                                  background: '#f2ece0',
                                  border: '1px solid rgba(17,17,16,0.12)',
                                  color: '#2c2925',
                                }}
                              >
                                {opt.value}
                              </span>
                            ))}
                          </div>
                        )}
                        {(() => {
                          const oos = getItemOosInfo(item);
                          if (!oos?.isOos) return null;
                          return (
                            <div
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                fontSize: '0.66rem',
                                fontWeight: 700,
                                padding: '2px 8px',
                                borderRadius: '999px',
                                background: '#fef3c7',
                                border: '1px solid rgba(180,83,9,0.35)',
                                color: '#92400e',
                                marginBottom: '6px',
                              }}
                            >
                              {oos.label}
                            </div>
                          );
                        })()}

                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'baseline',
                            gap: '8px',
                            flexWrap: 'wrap',
                            marginBottom: '9px',
                          }}
                        >
                          <span style={{ fontSize: '0.95rem', fontWeight: 800, color: '#111110' }}>
                            ₹{(unitPrice * itemQty).toLocaleString('en-IN')}
                          </span>
                          {unitMrp > unitPrice && (
                            <span style={{ fontSize: '0.74rem', textDecoration: 'line-through', opacity: 0.48 }}>
                              ₹{(unitMrp * itemQty).toLocaleString('en-IN')}
                            </span>
                          )}
                          {discPct > 0 && (
                            <span
                              style={{
                                fontSize: '0.64rem',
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
                              onClick={() => handleQtyDelta(itemKey, -1)}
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
                              onClick={() => handleQtyDelta(itemKey, 1)}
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
                            {!isSaved && (
                              <button
                                type="button"
                                onClick={(e) => handleToggleSave(item.id, e)}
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
                              onClick={() => handleRemoveItem(itemKey, itemQty)}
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
                })}

                {/* ── Complete Your Kit (1-Click Cross-Sell Strip) ── */}
                {crossSellItems.length > 0 && (
                  <div
                    style={{
                      padding: '12px',
                      borderRadius: '14px',
                      background: '#efe7d8',
                      border: '1px solid rgba(17,17,16,0.09)',
                    }}
                  >
                    <div
                      style={{
                        fontSize: '0.7rem',
                        fontWeight: 800,
                        letterSpacing: '0.09em',
                        textTransform: 'uppercase',
                        color: '#55524d',
                        marginBottom: '8px',
                      }}
                    >
                      Complete Your Kit
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {crossSellItems.map((addon) => (
                        <div
                          key={addon.id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '10px',
                            background: '#ffffff',
                            padding: '8px 10px',
                            borderRadius: '10px',
                            border: '1px solid rgba(17,17,16,0.07)',
                          }}
                        >
                          <img
                            src={addon.image}
                            alt={addon.name}
                            style={{
                              width: '36px',
                              height: '36px',
                              objectFit: 'contain',
                              borderRadius: '6px',
                              background: '#f6f1e7',
                              flexShrink: 0,
                            }}
                          />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div
                              style={{
                                fontSize: '0.76rem',
                                fontWeight: 700,
                                color: '#111110',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                            >
                              {addon.name}
                            </div>
                            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#c85a32' }}>
                              {String(addon.price || '').replace(/\.00$/, '')}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => handleAddCrossSell(addon, e)}
                            style={{
                              padding: '6px 11px',
                              borderRadius: '999px',
                              border: 'none',
                              background: '#111110',
                              color: '#ffffff',
                              fontSize: '0.7rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              flexShrink: 0,
                            }}
                          >
                            + Add
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* ── Quick Delivery & Payment Details + Promo Code ── */}
                <div
                  style={{
                    padding: '14px',
                    borderRadius: '14px',
                    background: '#ffffff',
                    border: '1px solid rgba(17,17,16,0.08)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                    minWidth: 0,
                  }}
                >
                  <div
                    style={{
                      fontSize: '0.7rem',
                      fontWeight: 800,
                      letterSpacing: '0.09em',
                      textTransform: 'uppercase',
                      color: '#c85a32',
                    }}
                  >
                    Delivery &amp; Payment
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '8px', minWidth: 0 }}>
                    <input
                      type="text"
                      value={customer.name || ''}
                      onChange={(e) => setCustomer({ name: e.target.value })}
                      placeholder="Full Name"
                      aria-label="Full Name"
                      style={inputStyle}
                    />
                    <input
                      type="tel"
                      value={customer.phone || ''}
                      onChange={(e) => setCustomer({ phone: e.target.value })}
                      placeholder="10-digit Mobile / WhatsApp *"
                      aria-label="10-digit Mobile or WhatsApp Number"
                      style={inputStyle}
                    />
                  </div>
                  <input
                    type="email"
                    value={customer.email || ''}
                    onChange={(e) => setCustomer({ email: e.target.value })}
                    placeholder="Email Address *"
                    aria-label="Email Address"
                    style={inputStyle}
                  />
                  {showPhoneHint && (
                    <div style={{ fontSize: '0.68rem', color: '#b42318', fontWeight: 600 }}>
                      Enter 10-digit mobile number
                    </div>
                  )}
                  {showEmailHint && (
                    <div style={{ fontSize: '0.68rem', color: '#b42318', fontWeight: 600 }}>
                      Enter a valid email address
                    </div>
                  )}

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '8px', minWidth: 0 }}>
                    <input
                      type="text"
                      value={customer.cityPincode || ''}
                      onChange={(e) => setCustomer({ cityPincode: e.target.value })}
                      placeholder="City & Pincode"
                      aria-label="City and Pincode"
                      style={inputStyle}
                    />
                    <input
                      type="text"
                      value={customer.address || ''}
                      onChange={(e) => setCustomer({ address: e.target.value })}
                      placeholder="Address / Landmark"
                      aria-label="Delivery Address"
                      style={inputStyle}
                    />
                  </div>

                  {/* Payment Mode Pills */}
                  <div>
                    <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#55524d', marginBottom: '5px' }}>
                      Payment Preference
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {PAYMENT_OPTIONS.map((opt) => {
                        const active = (customer.paymentMethod || 'UPI') === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setCustomer({ paymentMethod: opt.value })}
                            style={{
                              padding: '6px 10px',
                              borderRadius: '999px',
                              border: active
                                ? '1px solid #c85a32'
                                : '1px solid rgba(17,17,16,0.16)',
                              background: active ? 'rgba(200, 90, 50, 0.14)' : '#faf7f2',
                              color: active ? '#b8471f' : '#111110',
                              fontSize: '0.7rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Free VOC-Free Assembly Toggle */}
                  <div
                    style={{
                      padding: '9px 10px',
                      borderRadius: '10px',
                      background: '#f6f1e7',
                      border: '1px solid rgba(17,17,16,0.08)',
                    }}
                  >
                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '8px',
                        cursor: 'pointer',
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        color: '#111110',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(customer.freeAssembly)}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setAssemblyDismissed(!checked);
                          setCustomer({ freeAssembly: checked });
                        }}
                        style={{ marginTop: '2px', accentColor: '#c85a32' }}
                      />
                      <span>
                        Free Assembly + Edge Tape
                        {hasBladeAndRubber && (
                          <span style={{ display: 'block', fontSize: '0.67rem', color: '#1b8a4b', fontWeight: 700 }}>
                            Auto-selected for your Blade + Rubber setup
                          </span>
                        )}
                      </span>
                    </label>
                    {customer.freeAssembly && (
                      <input
                        type="text"
                        value={customer.assemblyNote || ''}
                        onChange={(e) => setCustomer({ assemblyNote: e.target.value })}
                        placeholder="FH / BH note (e.g., FH: Black 2.1mm, BH: Red 1.9mm)"
                        aria-label="Forehand and Backhand assembly note"
                        style={{ ...inputStyle, marginTop: '8px', background: '#ffffff' }}
                      />
                    )}
                  </div>

                  {/* Optional GSTIN + Promo Code */}
                  <input
                    type="text"
                    value={customer.gstin || ''}
                    onChange={(e) => setCustomer({ gstin: e.target.value.toUpperCase() })}
                    placeholder="GSTIN (optional)"
                    aria-label="GSTIN (optional)"
                    style={inputStyle}
                  />

                  <form onSubmit={handleApplyPromo} style={{ display: 'flex', gap: '6px', minWidth: 0 }}>
                    <input
                      type="text"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value)}
                      placeholder="Promo code (try TTXCLUB5)"
                      aria-label="Promo code"
                      style={{ ...inputStyle, flex: 1, minWidth: 0, textTransform: 'uppercase' }}
                    />
                    <button
                      type="submit"
                      disabled={checkingPromo}
                      style={{
                        padding: '8px 12px',
                        borderRadius: '8px',
                        border: 'none',
                        background: '#111110',
                        color: '#ffffff',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        cursor: checkingPromo ? 'wait' : 'pointer',
                        flexShrink: 0,
                      }}
                    >
                      {checkingPromo ? '…' : 'Apply'}
                    </button>
                  </form>
                  {promoFeedback && (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '8px',
                        fontSize: '0.69rem',
                        fontWeight: 600,
                        color: appliedPromo ? '#1b8a4b' : '#b42318',
                      }}
                    >
                      <span>{promoFeedback}</span>
                      {appliedPromo && (
                        <button
                          type="button"
                          onClick={() => {
                            setAppliedPromo('');
                            setAppliedCoupon(null);
                            setPromoInput('');
                            setPromoFeedback('');
                          }}
                          style={{
                            border: 'none',
                            background: 'transparent',
                            color: '#6B6558',
                            fontSize: '0.72rem',
                            fontWeight: 800,
                            cursor: 'pointer',
                            padding: 0,
                          }}
                          aria-label="Remove promo code"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </>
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
                Your wishlist is empty
              </h4>
              <p style={{ margin: '0 0 18px', fontSize: '0.85rem', opacity: 0.7, lineHeight: 1.5 }}>
                Save items to compare them here.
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

                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
                    <span style={{ fontSize: '0.95rem', fontWeight: 800, color: '#111110' }}>
                      {String(prod.price || '').replace(/\.00$/, '')}
                    </span>
                    {prod.mrp && (
                      <span style={{ fontSize: '0.75rem', textDecoration: 'line-through', opacity: 0.48 }}>
                        {String(prod.mrp).replace(/\.00$/, '')}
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
                        handleAddCrossSell(prod, e);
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
                      onClick={(e) => handleToggleSave(prod.id, e)}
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
              padding: '14px 20px 18px',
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
                  fontSize: '0.75rem',
                  color: '#1b8a4b',
                  fontWeight: 700,
                  marginBottom: '4px',
                }}
              >
                <span>Savings vs MRP</span>
                <span>− ₹{totalSavings.toLocaleString('en-IN')}</span>
              </div>
            )}

            {discountAmount > 0 && (
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '0.75rem',
                  color: '#1b8a4b',
                  fontWeight: 700,
                  marginBottom: '4px',
                }}
              >
                <span>Promo ({appliedPromo})</span>
                <span>− ₹{discountAmount.toLocaleString('en-IN')}</span>
              </div>
            )}

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                flexWrap: 'wrap',
                gap: '8px',
                marginBottom: '12px',
              }}
            >
              <span style={{ fontSize: '0.9rem', fontWeight: 600, color: '#55524d' }}>
                Total ({cartCount} {cartCount === 1 ? 'item' : 'items'})
              </span>
              <span
                style={{
                  fontFamily: 'Playfair Display, serif',
                  fontSize: '1.35rem',
                  fontWeight: 700,
                  color: '#111110',
                }}
              >
                ₹{finalPayable.toLocaleString('en-IN')}
              </span>
            </div>

            {directOrderSnapshot ? (
              <div
                style={{
                  padding: '12px',
                  borderRadius: '12px',
                  background: '#f0fbf4',
                  border: '1px solid rgba(27, 138, 75, 0.25)',
                  marginBottom: '10px',
                }}
              >
                <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#1b8a4b', marginBottom: '4px' }}>
                  ✓ Enquiry Saved — {directOrderSnapshot.orderRef}
                </div>
                {directOrderSnapshot.submittedAtIst && (
                  <div style={{ fontSize: '0.68rem', color: '#55524d', fontWeight: 600, marginBottom: '5px' }}>
                    Initiated: {directOrderSnapshot.submittedAtIst} IST
                  </div>
                )}
                <p style={{ margin: '0 0 10px', fontSize: '0.72rem', color: '#111110', lineHeight: 1.45 }}>
                  Thanks for placing an order query. Our team will contact you and get other details to fulfill your order or queries.
                  <br />
                  <span style={{ opacity: 0.75 }}>
                    Estimated total: <strong>₹{directOrderSnapshot.total.toLocaleString('en-IN')}</strong> · Contact: <strong>{directOrderSnapshot.phone}</strong>{customer.email?.trim() ? <> / <strong>{customer.email.trim()}</strong></> : null}
                  </span>
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  <button
                    type="button"
                    onClick={() => handleCopyOrder(directOrderSnapshot.summaryText)}
                    style={{
                      padding: '7px 11px',
                      borderRadius: '8px',
                      border: '1px solid rgba(17,17,16,0.16)',
                      background: '#ffffff',
                      fontSize: '0.7rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {copiedOrder ? '✓ Copied!' : 'Copy Summary'}
                  </button>
                  <a
                    href={directOrderSnapshot.mailtoUrl}
                    style={{
                      padding: '7px 11px',
                      borderRadius: '8px',
                      border: '1px solid rgba(17,17,16,0.16)',
                      background: '#ffffff',
                      color: '#111110',
                      fontSize: '0.7rem',
                      fontWeight: 700,
                      textDecoration: 'none',
                    }}
                  >
                    Email Copy
                  </a>
                  <a
                    href={directOrderSnapshot.waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      padding: '7px 11px',
                      borderRadius: '8px',
                      background: '#25D366',
                      color: '#ffffff',
                      fontSize: '0.7rem',
                      fontWeight: 700,
                      textDecoration: 'none',
                    }}
                  >
                    {isDesktop ? 'WhatsApp Web' : 'WhatsApp'}
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setDirectOrderSnapshot(null);
                      setDirectOrderRef('');
                      handleClear();
                    }}
                    style={{
                      padding: '7px 11px',
                      borderRadius: '8px',
                      border: 'none',
                      background: '#111110',
                      color: '#ffffff',
                      fontSize: '0.7rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Done &amp; Clear Bag
                  </button>
                </div>
              </div>
            ) : (
              <>
                <a
                  id="drawer-whatsapp-checkout-btn"
                  href={resolvedWhatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleWhatsAppCheckout}
                  style={{
                    width: '100%',
                    padding: '13px 18px',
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
                  <span>{isDesktop ? 'ORDER ON WHATSAPP WEB →' : 'ORDER VIA WHATSAPP →'}</span>
                </a>

                <button
                  id="drawer-direct-order-btn"
                  type="button"
                  onClick={handleDirectOrderSubmit}
                  style={{
                    width: '100%',
                    marginTop: '8px',
                    padding: '11px 16px',
                    borderRadius: '12px',
                    border: '1px solid rgba(17,17,16,0.18)',
                    background: '#111110',
                    color: '#ffffff',
                    fontSize: '0.78rem',
                    fontWeight: 800,
                    letterSpacing: '0.07em',
                    textTransform: 'uppercase',
                    cursor: 'pointer',
                  }}
                >
                  Send Order Enquiry (No WhatsApp) →
                </button>

                {directOrderError && (
                  <div style={{ marginTop: '6px', fontSize: '0.7rem', color: '#b42318', fontWeight: 600 }}>
                    {directOrderError}
                  </div>
                )}
              </>
            )}

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '10px',
                flexWrap: 'wrap',
                marginTop: '9px',
                fontSize: '0.7rem',
                color: '#6b655c',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => handleCopyOrder()}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: '#55524d',
                    textDecoration: 'underline',
                    fontSize: '0.7rem',
                    cursor: 'pointer',
                    padding: 0,
                  }}
                >
                  {copiedOrder ? '✓ Copied Order' : 'Copy Order'}
                </button>
                <a
                  href={orderMailtoUrl}
                  style={{
                    color: '#55524d',
                    textDecoration: 'underline',
                    fontSize: '0.7rem',
                  }}
                >
                  Email Order
                </a>
              </div>
              <button
                type="button"
                onClick={handleClear}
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
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}

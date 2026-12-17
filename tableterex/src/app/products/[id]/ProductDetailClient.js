'use client';

import { useState, useMemo, useEffect, useCallback } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { ALL_PRODUCTS } from '@/data/allProducts';
import Footer from '@/components/Footer';
import StoreDrawer from '@/components/StoreDrawer';
import {
  addProductToCart,
  getCartItemKey,
  usePersistentCart,
  usePersistentWishlist,
} from '@/utils/storeStorage';
import { getWhatsAppProductUrl } from '@/utils/whatsapp';
import {
  getRubberThicknessOptions,
  getRubberColorOptions,
  getBladeGripOptions,
} from '@/utils/productOptions';
import './product-detail.css';

/* ─── Helpers ─── */

function getOriginFlag(origin = '', brand = '') {
  const o = origin.toLowerCase();
  const b = brand.toLowerCase();
  if (o.includes('germany') || o.includes('deutschland')) return '🇩🇪';
  if (o.includes('china')) return '🇨🇳';
  if (o.includes('sweden')) return '🇸🇪';
  if (o.includes('japan')) return '🇯🇵';
  if (b.includes('donic') || b.includes('tibhar')) return '🇩🇪';
  if (b.includes('stiga')) return '🇸🇪';
  if (b.includes('dhs') || b.includes('double fish')) return '🇨🇳';
  if (b.includes('butterfly') || b.includes('nittaku')) return '🇯🇵';
  return '🌐';
}

function isIttfApprovedProduct(product) {
  return product?.ittfApproved === true || (product?.category !== 'Ready Bats' && /\bITTF[- ]approved\b/i.test(product?.specs || ''));
}

function isBladeOrRubberProduct(product) {
  return product?.category === 'Blades' || product?.category === 'Rubbers';
}

function computePerformanceMetrics(product) {
  return product?.performanceMetrics || null;
}

function formatRating(rating) {
  const num = Number(rating) || 0;
  return Number.isInteger(num) ? `${num}.0` : num.toFixed(1);
}

function findMatchingRubbersForBlade(blade) {
  const allRubbers = ALL_PRODUCTS.filter((p) => p.category === 'Rubbers');
  const preferredIds = [
    'tt-but-039', // Butterfly TENERGY 05
    'tt-nit-123', // Nittaku Fastarc G1
    'tt-tib-251', // Tibhar EVOLUTION MX-P
    'tt-don-170', // Donic Barracudda
  ];

  const brandMatches = allRubbers.filter(
    (r) =>
      r.brand === blade.brand &&
      /tenergy|dignics|fastarc|evolution|barracudda|bluestorm|sriver/i.test(r.name)
  );
  const globalPicks = preferredIds
    .map((id) => allRubbers.find((r) => r.id === id))
    .filter(Boolean);

  const pool = [];
  for (const r of [...brandMatches, ...globalPicks, ...allRubbers]) {
    if (r && !pool.some((x) => x.id === r.id)) {
      pool.push(r);
    }
    if (pool.length >= 2) break;
  }
  return pool;
}

function findComplementaryProducts(product) {
  if (!product) return [];
  const picked = [];
  const pushUnique = (item) => {
    if (item && item.id !== product.id && !picked.some((p) => p.id === item.id)) {
      picked.push(item);
    }
  };

  const threeStarBalls = ALL_PRODUCTS.filter(
    (p) =>
      p.category === 'Plastic Balls' &&
      /3[\s-]*star|3\*|\*\*\*/i.test(p.name) &&
      !/celluloid/i.test(p.name)
  );
  const cleaners = ALL_PRODUCTS.filter(
    (p) => p.category === 'Care & Glue' && /clean|protect/i.test(p.name)
  );
  const edgeTapes = ALL_PRODUCTS.filter(
    (p) => p.category === 'Care & Glue' && /tape/i.test(p.name)
  );
  const glues = ALL_PRODUCTS.filter(
    (p) => p.category === 'Care & Glue' && /formula|fix|glue|chack/i.test(p.name)
  );

  if (product.category === 'Blades') {
    findMatchingRubbersForBlade(product).forEach(pushUnique);
    pushUnique(edgeTapes[0]);
    pushUnique(threeStarBalls[0]);
  } else if (product.category === 'Rubbers') {
    const matchingBlades = ALL_PRODUCTS.filter(
      (p) => p.category === 'Blades' && p.brand === product.brand
    );
    pushUnique(matchingBlades[0] || ALL_PRODUCTS.find((p) => p.category === 'Blades'));
    pushUnique(cleaners[0]);
    pushUnique(edgeTapes[0]);
    pushUnique(glues[0] || threeStarBalls[0]);
  } else if (product.category === 'Ready Bats') {
    pushUnique(threeStarBalls[0]);
    pushUnique(threeStarBalls[1]);
    pushUnique(edgeTapes[0]);
    pushUnique(cleaners[0]);
  } else if (product.category === 'Plastic Balls') {
    pushUnique(ALL_PRODUCTS.find((p) => p.category === 'Ready Bats' && p.brand === product.brand) || ALL_PRODUCTS.find((p) => p.category === 'Ready Bats'));
    pushUnique(edgeTapes[0]);
    pushUnique(cleaners[0]);
    pushUnique(threeStarBalls.find((b) => b.id !== product.id));
  } else {
    // Care & Glue
    pushUnique(ALL_PRODUCTS.find((p) => p.id === 'tt-but-039') || ALL_PRODUCTS.find((p) => p.category === 'Rubbers'));
    pushUnique(ALL_PRODUCTS.find((p) => p.category === 'Blades'));
    pushUnique(threeStarBalls[0]);
    pushUnique(edgeTapes.find((t) => t.id !== product.id) || cleaners.find((c) => c.id !== product.id));
  }

  return picked.slice(0, 4);
}

export default function ProductDetailClient({ productId }) {
  const product = useMemo(
    () => ALL_PRODUCTS.find((p) => p.id === productId),
    [productId]
  );

  const galleryImages = useMemo(() => {
    if (!product) return [];
    return [{ id: 'front', label: 'Primary View', src: product.image }];
  }, [product]);

  const [activeImgIndex, setActiveImgIndex] = useState(0);

  // Configuration options
  const thicknessOptions = useMemo(() => getRubberThicknessOptions(product), [product]);
  const colorOptions = useMemo(() => getRubberColorOptions(product), [product]);
  const gripOptions = useMemo(() => getBladeGripOptions(product), [product]);

  const [selectedThickness, setSelectedThickness] = useState(thicknessOptions[0] || '');
  const [selectedColor, setSelectedColor] = useState(colorOptions[0] || '');
  const [selectedGrip, setSelectedGrip] = useState(gripOptions[0] || '');

  // Quantity, Cart & Wishlist State
  const [qty, setQty] = useState(1);
  const [cartOpen, setCartOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState('bag');
  const [cart, setCart] = usePersistentCart();
  const [wishlist, setWishlist] = usePersistentWishlist();
  const [addedNotice, setAddedNotice] = useState(false);
  const [bundleAddedNotice, setBundleAddedNotice] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');

  // Listen to global drawer open events
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const handleOpenDrawer = (event) => {
      const requestedTab = event?.detail?.tab;
      if (requestedTab === 'wishlist') {
        setDrawerTab('wishlist');
      } else if (requestedTab === 'checkout') {
        setDrawerTab('checkout');
      } else {
        setDrawerTab('bag');
      }
      setCartOpen(true);
    };
    window.addEventListener('tabletrex:open-drawer', handleOpenDrawer);
    return () => window.removeEventListener('tabletrex:open-drawer', handleOpenDrawer);
  }, []);

  const isWishlisted = product ? wishlist.includes(product.id) : false;

  const toggleWishlist = useCallback(
    (id, e) => {
      if (e) e.stopPropagation();
      setWishlist((prev) =>
        prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
      );
    },
    [setWishlist]
  );

  // Complementary products & cross-sell bundle data
  const bladeBundleRubbers = useMemo(() => {
    if (product?.category !== 'Blades') return [];
    return findMatchingRubbersForBlade(product);
  }, [product]);

  const rubberOppositeSetup = useMemo(() => {
    if (product?.category !== 'Rubbers') return null;
    const altColor =
      colorOptions.find((c) => c !== selectedColor) ||
      (selectedColor === 'Black' ? 'Red' : 'Black');
    const matchingBlade =
      ALL_PRODUCTS.find((p) => p.category === 'Blades' && p.brand === product.brand) ||
      ALL_PRODUCTS.find((p) => p.category === 'Blades');
    const edgeTape = ALL_PRODUCTS.find(
      (p) => p.category === 'Care & Glue' && /tape/i.test(p.name)
    );
    return { altColor, matchingBlade, edgeTape };
  }, [product, colorOptions, selectedColor]);

  const relatedProducts = useMemo(() => findComplementaryProducts(product), [product]);

  // Pricing
  const numericPrice = product?.numericPrice ?? 0;
  const mrpPrice = product?.mrpPrice || numericPrice;
  const savings = Math.max(0, mrpPrice - numericPrice);
  const discountPct = product?.discountPercent || Math.round((savings / mrpPrice) * 100);
  const liveLineTotal = numericPrice * qty;

  const cartCount = cart.reduce((total, item) => total + (item.qty || 1), 0);

  // Build configured options object for the active PDP item
  const currentSelectedOptions = useMemo(() => {
    const opts = {};
    if (selectedThickness) opts.thickness = selectedThickness;
    if (selectedColor) opts.color = selectedColor;
    if (selectedGrip) opts.grip = selectedGrip;
    return opts;
  }, [selectedThickness, selectedColor, selectedGrip]);

  const openBagDrawer = useCallback((tab = 'bag') => {
    setDrawerTab(tab);
    setCartOpen(true);
    if (typeof window !== 'undefined') {
      const eventTab = tab === 'bag' ? 'cart' : tab;
      window.dispatchEvent(
        new CustomEvent('tabletrex:open-drawer', { detail: { tab: eventTab } })
      );
    }
  }, []);

  // Variant-aware addItemToCart
  const addItemToCart = useCallback(
    (itemToAdd, e, openImmediately = true, overrideOptions = null) => {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
      }
      if (!itemToAdd) return;

      const isPrimary = itemToAdd.id === product?.id && overrideOptions === null;
      const addQty = isPrimary ? qty : 1;
      const resolvedOptions =
        overrideOptions !== null
          ? overrideOptions
          : isPrimary
            ? currentSelectedOptions
            : itemToAdd.selectedOptions || {};

      setCart(prev => addProductToCart(prev, { ...itemToAdd, selectedOptions: resolvedOptions }, addQty));

      if (openImmediately) {
        openBagDrawer('bag');
      }
    },
    [product?.id, qty, currentSelectedOptions, setCart, openBagDrawer]
  );

  const handleAddToCart = () => {
    if (!product) return;
    addItemToCart(product, null, true);
    setAddedNotice(true);
    setTimeout(() => setAddedNotice(false), 2000);
  };

  const handleBuyNow = () => {
    if (!product) return;
    addItemToCart(product, null, false);
    openBagDrawer('checkout');
  };

  const handleAddFullBladeSetup = () => {
    if (!product || bladeBundleRubbers.length < 2) return;
    const [fhRubber, bhRubber] = bladeBundleRubbers;
    const fhThickness = getRubberThicknessOptions(fhRubber)[0] || '2.0mm';
    const bhThickness = getRubberThicknessOptions(bhRubber)[0] || '2.0mm';

    const itemsToInsert = [
      {
        product,
        options: currentSelectedOptions,
        qty: 1,
      },
      {
        product: fhRubber,
        options: { color: 'Red', thickness: fhThickness },
        qty: 1,
      },
      {
        product: bhRubber,
        options: { color: 'Black', thickness: bhThickness },
        qty: 1,
      },
    ];

    addBundle(itemsToInsert);
  };

  const addBundle = (entries) => {
    setCart(prev => entries.reduce((items, entry) => addProductToCart(items, {
      ...entry.product, selectedOptions: entry.options,
    }, entry.qty), prev));
    setBundleAddedNotice(true);
    setTimeout(() => setBundleAddedNotice(false), 2200);
    openBagDrawer('bag');
  };

  const updateCartQty = (key, delta) => setCart(prev => prev.map(item =>
    getCartItemKey(item) === key ? { ...item, qty: (item.qty || 1) + delta } : item
  ).filter(item => item.qty > 0));

  const removeCartItem = key => setCart(prev => prev.filter(item => getCartItemKey(item) !== key));

  // WhatsApp URL passing selectedOptions + qty cleanly
  const currentWhatsAppUrl = useMemo(() => {
    if (!product) return '#';
    const displayOptions = {};
    if (selectedThickness) displayOptions['Sponge Thickness'] = selectedThickness;
    if (selectedColor) displayOptions['Rubber Color'] = selectedColor;
    if (selectedGrip) displayOptions['Handle Grip'] = selectedGrip;
    return getWhatsAppProductUrl(product, displayOptions, qty);
  }, [product, selectedThickness, selectedColor, selectedGrip, qty]);

  const handleOpenReviews = () => {
    setActiveTab('reviews');
    if (typeof document !== 'undefined') {
      document.getElementById('details')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // 404 / Product Not Found fallback
  if (!product) {
    return (
      <div className="pd-page" style={{ padding: '80px 20px', textAlign: 'center' }}>
        <h1 style={{ fontFamily: 'Playfair Display, serif', fontSize: '2.5rem', marginBottom: '16px' }}>
          Equipment Not Found
        </h1>
        <p style={{ color: 'var(--gray)', marginBottom: '32px' }}>
          The requested product ID &quot;{productId}&quot; is not in our active catalog.
        </p>
        <Link href="/products" className="nl-btn-primary" style={{ display: 'inline-block' }}>
          ← Back to Official Catalog
        </Link>
      </div>
    );
  }

  const originFlag = getOriginFlag(product.origin, product.brand);
  const showIttfBadge = isIttfApprovedProduct(product);
  const showWorkshopGluing = isBladeOrRubberProduct(product);
  const performanceMetrics = computePerformanceMetrics(product);
  const ratingFormatted = formatRating(product.rating);
  const reviewCount = product.reviews || 0;

  const bundleTotalPrice =
    product.category === 'Blades' && bladeBundleRubbers.length >= 2
      ? numericPrice +
        (bladeBundleRubbers[0].numericPrice || 0) +
        (bladeBundleRubbers[1].numericPrice || 0)
      : 0;

  return (
    <div className="pd-page">
      {/* ── 1. TOP ANNOUNCEMENT BAR ── */}
      <div className="pd-topbar">
        <div className="pd-topbar-inner">
          <div>
            ⚡ <strong>OFFICIAL INDIAN DISTRIBUTOR</strong> · 100% Genuine{' '}
            {showIttfBadge ? 'ITTF Approved ' : ''}Table Tennis Gear
          </div>
          <div className="pd-topbar-right">
            <span style={{ color: 'var(--orange)', fontWeight: 700 }}>
              {showWorkshopGluing
                ? 'FREE Workshop Gluing & VOC-Free Assembly Available'
                : 'FREE ₹0 Insured Pan-India Air Courier · Same-Day Dispatch'}
            </span>
            <Link href="/products" className="pd-topbar-link">
              View All Equipment →
            </Link>
          </div>
        </div>
      </div>

      {/* ── 2. UNIFIED STORE NAVBAR ── */}
      <Navbar
        solid
        rightActions={
          <>
            <button
              className="nav-action-btn"
              onClick={() => openBagDrawer('wishlist')}
              aria-label="View saved wishlist"
              title="Saved Wishlist"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
              <span>WISHLIST</span>
              {wishlist.length > 0 && <span className="nav-action-badge">{wishlist.length}</span>}
            </button>

            <button
              className="nav-action-btn"
              onClick={() => openBagDrawer('bag')}
              aria-label="View shopping bag"
              title="Shopping Bag"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <path d="M16 10a4 4 0 0 1-8 0" />
              </svg>
              <span>BAG</span>
              {cartCount > 0 && <span className="nav-action-badge">{cartCount}</span>}
            </button>
          </>
        }
      />

      {/* ── 3. BREADCRUMBS ── */}
      <nav className="pd-breadcrumbs-wrap" aria-label="Breadcrumbs">
        <Link href="/" className="pd-crumb-link">Home</Link>
        <span>/</span>
        <Link href="/products" className="pd-crumb-link">Products</Link>
        <span>/</span>
        <Link
          href={`/products?category=${encodeURIComponent(product.category)}`}
          className="pd-crumb-link"
        >
          {product.category}
        </Link>
        <span>/</span>
        <span className="pd-crumb-active">{product.name}</span>
      </nav>

      {/* ── 4. MAIN PRODUCT SHOWCASE ── */}
      <main className="pd-main-section">
        <div className="pd-showcase-grid">
          {/* ── Left Column: Media Gallery ── */}
          <div className="pd-gallery-column">
            <div className="pd-featured-image-box">
              {/* Badges */}
              <div className="pd-badge-floating">
                <span className="pd-badge-pill orange">
                  ✓ {product.brand} Official
                </span>
                {showIttfBadge && (
                  <span className="pd-badge-pill">
                    ITTF Approved
                  </span>
                )}
              </div>

              {/* Wishlist toggle */}
              <button
                type="button"
                className="pd-wishlist-toggle"
                onClick={(e) => toggleWishlist(product.id, e)}
                aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill={isWishlisted ? '#ff3b30' : 'none'}
                  stroke={isWishlisted ? '#ff3b30' : '#111110'}
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                </svg>
              </button>

              <img
                src={galleryImages[activeImgIndex]?.src || product.image}
                alt={`${product.name} - ${galleryImages[activeImgIndex]?.label}`}
                className="pd-featured-img"
              />
            </div>

            {/* Thumbnail Selector Strip */}
            {galleryImages.length > 1 && (
              <div className="pd-thumbnails-strip">
                {galleryImages.map((img, idx) => (
                  <button
                    key={img.id}
                    type="button"
                    className={`pd-thumbnail-item${idx === activeImgIndex ? ' active' : ''}`}
                    onClick={() => setActiveImgIndex(idx)}
                  >
                    <img src={img.src} alt={img.label} className="pd-thumb-img" />
                    <span className="pd-thumb-label">{img.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* ── Right Column: Product Purchase Panel ── */}
          <div className="pd-info-column">
            <div className="pd-brand-row">
              <span className="pd-brand-tag">
                {product.brand} · {product.category}
              </span>
              <span className="pd-origin-tag">
                {originFlag} {product.origin || 'Imported Genuine Stock'}
              </span>
            </div>

            <h1 className="pd-title">{product.name}</h1>

            <div className="pd-rating-strip">
              <div className="pd-stars" aria-label={`Rated ${ratingFormatted} out of 5`}>
                ★★★★★
              </div>
              <span className="pd-rating-text">
                {ratingFormatted} / 5.0 ({reviewCount} ratings)
              </span>
              <button
                type="button"
                className="pd-reviews-link"
                onClick={handleOpenReviews}
              >
                View ratings
              </button>
            </div>

            {/* Price Box */}
            <div className="pd-price-box">
              <div className="pd-price-row">
                <span className="pd-current-price">{product.price}</span>
                <span className="pd-mrp-price">₹{mrpPrice.toLocaleString('en-IN')}.00 MRP</span>
                <span className="pd-save-pill">
                  Save ₹{savings.toLocaleString('en-IN')} ({discountPct}% OFF)
                </span>
              </div>
              <span className="pd-tax-note">
                Inclusive of GST · Free ₹0 Insured Pan-India Air Courier
              </span>

              <div className="pd-stock-status">
                <span className="pd-pulse-dot" />
                <span>IN STOCK — Same-Day Dispatch before 2 PM IST</span>
              </div>
            </div>

            {/* Short Description */}
            <p className="pd-short-desc">
              {product.desc ||
                `Original ${product.brand} equipment distributed by TableTrex India. Sourced directly through authorized importers to guarantee fresh weekly batch quality and authentic manufacturer packaging.`}
            </p>

            {/* ── Option Selectors ── */}

            {/* Handle Grip for Blades */}
            {gripOptions.length > 0 && (
              <div className="pd-option-block">
                <div className="pd-option-label">
                  <span>Handle Grip</span>
                  <span className="pd-option-chosen">{selectedGrip}</span>
                </div>
                <div className="pd-pills-row">
                  {gripOptions.map((g) => (
                    <button
                      key={g}
                      type="button"
                      className={`pd-pill-btn${selectedGrip === g ? ' active' : ''}`}
                      onClick={() => setSelectedGrip(g)}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Sponge Thickness for Rubbers */}
            {thicknessOptions.length > 0 && (
              <div className="pd-option-block">
                <div className="pd-option-label">
                  <span>Sponge Thickness</span>
                  <span className="pd-option-chosen">{selectedThickness}</span>
                </div>
                {thicknessOptions.length > 1 && (
                  <div className="pd-pills-row">
                    {thicknessOptions.map((th) => (
                      <button
                        key={th}
                        type="button"
                        className={`pd-pill-btn${selectedThickness === th ? ' active' : ''}`}
                        onClick={() => setSelectedThickness(th)}
                      >
                        {th}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Color for Rubbers */}
            {colorOptions.length > 0 && (
              <div className="pd-option-block">
                <div className="pd-option-label">
                  <span>Rubber Sheet Color</span>
                  <span className="pd-option-chosen">{selectedColor}</span>
                </div>
                {colorOptions.length > 1 && (
                  <div className="pd-pills-row">
                    {colorOptions.map((c) => {
                      const dotClass = c.toLowerCase().replace(/\s+/g, '-');
                      return (
                        <button
                          key={c}
                          type="button"
                          className={`pd-color-pill${selectedColor === c ? ' active' : ''}`}
                          onClick={() => setSelectedColor(c)}
                        >
                          <span className={`pd-color-dot ${dotClass}`} />
                          <span>{c}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Quantity & CTA Buttons */}
            <div className="pd-cta-wrapper">
              <div className="pd-qty-actions-row">
                {/* Quantity counter */}
                <div className="pd-qty-picker">
                  <button
                    type="button"
                    className="pd-qty-btn"
                    onClick={() => setQty((prev) => Math.max(1, prev - 1))}
                    aria-label="Decrease quantity"
                  >
                    −
                  </button>
                  <span className="pd-qty-display">{qty}</span>
                  <button
                    type="button"
                    className="pd-qty-btn"
                    onClick={() => setQty((prev) => prev + 1)}
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </div>

                {/* Add to Bag button with live total */}
                <button
                  type="button"
                  className={`pd-add-bag-btn${addedNotice ? ' added' : ''}`}
                  onClick={handleAddToCart}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                    <line x1="3" y1="6" x2="21" y2="6" />
                    <path d="M16 10a4 4 0 0 1-8 0" />
                  </svg>
                  {addedNotice
                    ? '✓ ADDED TO BAG'
                    : `ADD TO BAG — ₹${liveLineTotal.toLocaleString('en-IN')}`}
                </button>
              </div>

              {/* High-Contrast Buy Now CTA */}
              <button
                type="button"
                className="pd-buy-now-btn"
                onClick={handleBuyNow}
              >
                <span>BUY NOW (UPI / COD / CARDS)</span>
                <span aria-hidden="true">→</span>
              </button>

              {/* 1-Click WhatsApp Order Button */}
              <a
                href={currentWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="pd-whatsapp-buy-btn"
                id="btn-whatsapp-product-order"
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2zm5.78 14.12c-.24.68-1.39 1.31-1.92 1.39-.5.08-1.14.12-3.69-.93-3.26-1.35-5.36-4.66-5.52-4.88-.16-.22-1.32-1.76-1.32-3.36s.84-2.39 1.14-2.72c.3-.33.66-.41.88-.41.22 0 .44 0 .63.01.2.01.47-.08.74.56.27.66.93 2.27 1.01 2.44.08.16.14.36.03.58-.11.22-.16.36-.33.56-.16.2-.35.45-.5.6-.16.16-.33.34-.14.67.19.33.84 1.39 1.8 2.25 1.24 1.1 2.28 1.44 2.61 1.6.33.16.52.14.71-.08.19-.22.82-.96 1.04-1.29.22-.33.44-.27.74-.16.3.11 1.92.9 2.25 1.06.33.16.55.25.63.39.08.14.08.82-.16 1.5z" />
                </svg>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', lineHeight: 1.2 }}>
                  <span>1-CLICK WHATSAPP ORDER</span>
                  <span className="pd-whatsapp-btn-sub">
                    Instant confirmation · Pune workshop dispatch &amp; setup advice
                  </span>
                </div>
              </a>
            </div>

            {/* Delivery, Payment & Trust Bar */}
            <div className="pd-trust-bar" aria-label="Delivery, payment and buyer guarantees">
              <div className="pd-trust-row">
                <span className="pd-trust-icon">🚚</span>
                <div>
                  <span className="pd-trust-label">Free Insured Delivery:</span>
                  Free ₹0 Insured Pan-India Air Courier · Same-Day Dispatch before 2 PM IST (Est. 2–5 Days)
                </div>
              </div>
              <div className="pd-trust-row">
                <span className="pd-trust-icon">💳</span>
                <div>
                  <span className="pd-trust-label">Payments:</span>
                  UPI (GPay/PhonePe) · Cards · Netbanking · COD Available
                </div>
              </div>
              <div className="pd-trust-badges">
                <Link href="/return-policy" className="pd-trust-chip">
                  ↺ 7-Day Easy Return &amp; Exchange
                </Link>
                <span className="pd-trust-chip">🧾 GST Tax Invoice Available</span>
                <span className="pd-trust-chip">📸 Pre-Dispatch Hologram Photo Proof</span>
              </div>
            </div>

            {/* Perks Strip */}
            <div className="pd-perks-grid">
              <div className="pd-perk-item">
                <div className="pd-perk-icon">🛡️</div>
                <div>
                  <div className="pd-perk-title">100% Genuine Importers</div>
                  <div className="pd-perk-desc">Authentic serials &amp; fresh batches</div>
                </div>
              </div>

              <div className="pd-perk-item">
                <div className="pd-perk-icon">⚡</div>
                <div>
                  <div className="pd-perk-title">Same-Day Dispatch</div>
                  <div className="pd-perk-desc">Free insured delivery in 2–5 days</div>
                </div>
              </div>

              {showWorkshopGluing ? (
                <div className="pd-perk-item">
                  <div className="pd-perk-icon">🔧</div>
                  <div>
                    <div className="pd-perk-title">Free Workshop Gluing</div>
                    <div className="pd-perk-desc">VOC-free gluing &amp; precision edge tape</div>
                  </div>
                </div>
              ) : product.category === 'Ready Bats' ? (
                <div className="pd-perk-item">
                  <div className="pd-perk-icon">🏓</div>
                  <div>
                    <div className="pd-perk-title">Factory Match-Ready</div>
                    <div className="pd-perk-desc">Pre-assembled ITTF topsheets &amp; grip</div>
                  </div>
                </div>
              ) : (
                <div className="pd-perk-item">
                  <div className="pd-perk-icon">📦</div>
                  <div>
                    <div className="pd-perk-title">Shock-Safe Packaging</div>
                    <div className="pd-perk-desc">Sealed manufacturer batch protection</div>
                  </div>
                </div>
              )}

              <div className="pd-perk-item">
                <div className="pd-perk-icon">💬</div>
                <div>
                  <div className="pd-perk-title">Pro Equipment Advice</div>
                  <div className="pd-perk-desc">Pune coaches ready on WhatsApp</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* ── 5. DETAILED SPECIFICATIONS & TECH TABS ── */}
      <section className="pd-details-section" id="details">
        <div className="pd-tabs-card">
          <div className="pd-tabs-nav" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'overview'}
              className={`pd-tab-btn${activeTab === 'overview' ? ' active' : ''}`}
              onClick={() => setActiveTab('overview')}
            >
              Overview &amp; Player Style
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'specs'}
              className={`pd-tab-btn${activeTab === 'specs' ? ' active' : ''}`}
              onClick={() => setActiveTab('specs')}
            >
              Technical Specifications
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'assembly'}
              className={`pd-tab-btn${activeTab === 'assembly' ? ' active' : ''}`}
              onClick={() => setActiveTab('assembly')}
            >
              {showWorkshopGluing ? 'Assembly & Care' : 'Care & Storage'}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'reviews'}
              className={`pd-tab-btn${activeTab === 'reviews' ? ' active' : ''}`}
              onClick={() => setActiveTab('reviews')}
            >
              Ratings ({reviewCount})
            </button>
          </div>

          <div className="pd-tab-content">
            {/* 1. Overview */}
            <div
              className="pd-overview-layout"
              role="tabpanel"
              hidden={activeTab !== 'overview'}
              style={activeTab === 'overview' ? undefined : { display: 'none' }}
            >
              <div className="pd-overview-text">
                <h3>Engineered for Precision &amp; Consistency</h3>
                <p>
                  The <strong>{product.name}</strong> from <strong>{product.brand}</strong> is built for players seeking dependable quality, clean feel, and reliable match performance across practice and tournament play.
                </p>
                <p>
                  Every unit distributed by TableTrex is sourced directly through official manufacturer channels in fresh weekly batches and stored in temperature-controlled conditions at our Pune workshop.
                </p>

                <h4 style={{ fontSize: '1rem', marginTop: '24px', marginBottom: '12px' }}>
                  Key Highlights:
                </h4>
                <ul className="pd-features-list">
                  <li className="pd-feature-item">
                    <span className="pd-feature-check">✓</span>
                    <span>
                      {showIttfBadge
                        ? 'Approved by the International Table Tennis Federation (ITTF) for sanctioned competition.'
                        : `100% genuine ${product.brand} specification verified with fresh batch seal.`}
                    </span>
                  </li>
                  <li className="pd-feature-item">
                    <span className="pd-feature-check">✓</span>
                    <span>
                      {product.specs || `${product.brand} ${product.category} standard build`}
                    </span>
                  </li>
                  <li className="pd-feature-item">
                    <span className="pd-feature-check">✓</span>
                    <span>
                      {showWorkshopGluing
                        ? 'Eligible for complimentary VOC-free workshop gluing & precision edge taping on bat builds.'
                        : 'Shipped in reinforced shock-cushioned packaging with GST tax invoice.'}
                    </span>
                  </li>
                </ul>
              </div>

              {performanceMetrics ? (
                <div className="pd-performance-box">
                  <div className="pd-performance-title">Performance Metrics</div>
                  {performanceMetrics.map((metric) => (
                    <div className="pd-meter-row" key={metric.label}>
                      <div className="pd-meter-header">
                        <span>{metric.label}</span>
                        <span>{metric.score.toFixed(1)} / 10</span>
                      </div>
                      <div className="pd-meter-bar">
                        <div
                          className="pd-meter-fill"
                          style={{ width: `${Math.round(metric.score * 10)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="pd-performance-box">
                  <div className="pd-performance-title">Quick Spec Highlights</div>
                  <div className="pd-meter-row">
                    <div className="pd-meter-header">
                      <span>Brand</span>
                      <span>{product.brand}</span>
                    </div>
                  </div>
                  <div className="pd-meter-row">
                    <div className="pd-meter-header">
                      <span>Category</span>
                      <span>{product.category}</span>
                    </div>
                  </div>
                  <div className="pd-meter-row">
                    <div className="pd-meter-header">
                      <span>Origin</span>
                      <span>{originFlag} {product.origin || 'Imported'}</span>
                    </div>
                  </div>
                  <div className="pd-meter-row" style={{ marginBottom: 0 }}>
                    <div className="pd-meter-header">
                      <span>Certification</span>
                      <span>{showIttfBadge ? 'ITTF Competition Grade' : 'See catalog specifications'}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 2. Specs */}
            <div
              role="tabpanel"
              hidden={activeTab !== 'specs'}
              style={activeTab === 'specs' ? undefined : { display: 'none' }}
            >
              <table className="pd-specs-table">
                <tbody>
                  <tr>
                    <td className="pd-specs-k">Product Name</td>
                    <td className="pd-specs-v">{product.name}</td>
                  </tr>
                  <tr>
                    <td className="pd-specs-k">Manufacturer / Brand</td>
                    <td className="pd-specs-v">{product.brand}</td>
                  </tr>
                  <tr>
                    <td className="pd-specs-k">Category</td>
                    <td className="pd-specs-v">{product.category}</td>
                  </tr>
                  <tr>
                    <td className="pd-specs-k">Catalog Specifications</td>
                    <td className="pd-specs-v">{product.specs}</td>
                  </tr>
                  <tr>
                    <td className="pd-specs-k">Materials / Build</td>
                    <td className="pd-specs-v">{product.material || 'Tournament Grade Materials'}</td>
                  </tr>
                  <tr>
                    <td className="pd-specs-k">Country of Origin</td>
                    <td className="pd-specs-v">
                      {originFlag} {product.origin || 'Imported'}
                    </td>
                  </tr>
                  <tr>
                    <td className="pd-specs-k">ITTF Approval Status</td>
                    <td className="pd-specs-v">
                      {showIttfBadge
                        ? 'Official ITTF Tournament Certified Stamp'
                        : 'Approval not specified'}
                    </td>
                  </tr>
                  <tr>
                    <td className="pd-specs-k">Distributor Authorization</td>
                    <td className="pd-specs-v">Official Indian Authorized Stockist (TableTrex, Pune)</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* 3. Assembly / Care */}
            <div
              role="tabpanel"
              hidden={activeTab !== 'assembly'}
              style={activeTab === 'assembly' ? undefined : { display: 'none' }}
            >
              {showWorkshopGluing ? (
                <div style={{ maxWidth: '820px', lineHeight: 1.7 }}>
                  <h3 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.5rem', marginBottom: '14px' }}>
                    Professional Racket Assembly Standards
                  </h3>
                  <p style={{ color: 'rgba(17, 17, 16, 0.85)', marginBottom: '18px' }}>
                    When you order a blade and rubbers together at TableTrex, our Pune workshop technicians can assemble your racket free of charge upon request.
                  </p>
                  <div className="pd-assembly-grid">
                    <div style={{ background: 'var(--cream)', padding: '20px', borderRadius: '14px' }}>
                      <h4 style={{ fontSize: '0.9rem', marginBottom: '8px', color: 'var(--black)' }}>
                        1. VOC-Free Water-Based Gluing
                      </h4>
                      <p style={{ fontSize: '0.8rem', color: 'var(--gray)', margin: 0 }}>
                        We use genuine Butterfly Free Chack II / Donic Formula First water-based glue for uniform adhesion without bubbles or sponge damage.
                      </p>
                    </div>
                    <div style={{ background: 'var(--cream)', padding: '20px', borderRadius: '14px' }}>
                      <h4 style={{ fontSize: '0.9rem', marginBottom: '8px', color: 'var(--black)' }}>
                        2. Precision Edge Trim &amp; Tape
                      </h4>
                      <p style={{ fontSize: '0.8rem', color: 'var(--gray)', margin: 0 }}>
                        Rubbers are cleanly trimmed to match your blade perimeter and finished with protective side edge tape before dispatch.
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div style={{ maxWidth: '820px', lineHeight: 1.7 }}>
                  <h3 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.5rem', marginBottom: '14px' }}>
                    Equipment Care &amp; Storage Guidelines
                  </h3>
                  <p style={{ color: 'rgba(17, 17, 16, 0.85)', marginBottom: '18px' }}>
                    Proper storage keeps your {product.category.toLowerCase()} performing consistently across seasons.
                  </p>
                  <div className="pd-assembly-grid">
                    <div style={{ background: 'var(--cream)', padding: '20px', borderRadius: '14px' }}>
                      <h4 style={{ fontSize: '0.9rem', marginBottom: '8px', color: 'var(--black)' }}>
                        1. Cool, Dry Storage
                      </h4>
                      <p style={{ fontSize: '0.8rem', color: 'var(--gray)', margin: 0 }}>
                        Keep away from direct sunlight and high humidity (car trunks or damp bags) to protect material integrity.
                      </p>
                    </div>
                    <div style={{ background: 'var(--cream)', padding: '20px', borderRadius: '14px' }}>
                      <h4 style={{ fontSize: '0.9rem', marginBottom: '8px', color: 'var(--black)' }}>
                        2. Regular Maintenance
                      </h4>
                      <p style={{ fontSize: '0.8rem', color: 'var(--gray)', margin: 0 }}>
                        {product.category === 'Ready Bats'
                          ? 'Wipe topsheets gently with a VOC-free cleaner and apply protective sheets inside a racket case after play.'
                          : 'Store in original sealed sleeves or containers between sessions to prevent dust buildup or accidental impact.'}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 4. Reviews */}
            <div
              role="tabpanel"
              hidden={activeTab !== 'reviews'}
              style={activeTab === 'reviews' ? undefined : { display: 'none' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '20px', marginBottom: '32px' }}>
                <div style={{ fontSize: '3rem', fontWeight: 800, fontFamily: 'var(--font-mono)' }}>
                  {ratingFormatted}
                </div>
                <div>
                  <div className="pd-stars" style={{ fontSize: '1.3rem' }}>★★★★★</div>
                  <span style={{ fontSize: '0.8rem', color: 'var(--gray)' }}>
                    Based on {reviewCount} catalog ratings
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 6. CATEGORY-AWARE CROSS-SELL BUNDLE WIDGET ── */}
      {product.category === 'Blades' && bladeBundleRubbers.length >= 2 && (
        <section className="pd-bundle-section" aria-label="Complete custom bat bundle">
          <div className="pd-bundle-card">
            <div className="pd-bundle-header">
              <div>
                <span className="pd-bundle-tag">PRO CUSTOM RACKET BUILDER</span>
                <h2 className="pd-bundle-title">
                  Complete Your Custom Bat — Pair With 2 Pro Rubbers (Free VOC-Free Assembly + Edge Tape)
                </h2>
              </div>
              <span className="pd-bundle-perk-pill">
                ✓ Free Assembly + Edge Tape Included
              </span>
            </div>

            <div className="pd-bundle-items">
              <div className="pd-bundle-item">
                <div className="pd-bundle-thumb">
                  <img src={product.image} alt={product.name} />
                </div>
                <div className="pd-bundle-item-info">
                  <div className="pd-bundle-slot">1. Your Blade</div>
                  <span className="pd-bundle-item-name">{product.name}</span>
                  <div className="pd-bundle-item-meta">
                    <span>{selectedGrip ? `${selectedGrip} Grip` : product.brand}</span>
                    <strong>{product.price}</strong>
                  </div>
                </div>
              </div>

              {bladeBundleRubbers.slice(0, 2).map((rub, index) => {
                const sideLabel = index === 0 ? '2. Forehand (Red)' : '3. Backhand (Black)';
                const rubColor = index === 0 ? 'Red' : 'Black';
                const rubThickness = getRubberThicknessOptions(rub)[0] || '2.0mm';
                return (
                  <div className="pd-bundle-item" key={rub.id}>
                    <div className="pd-bundle-thumb">
                      <img src={rub.image} alt={rub.name} />
                    </div>
                    <div className="pd-bundle-item-info">
                      <div className="pd-bundle-slot">{sideLabel}</div>
                      <Link href={`/products/${rub.id}`} className="pd-bundle-item-name">
                        {rub.name}
                      </Link>
                      <div className="pd-bundle-item-meta">
                        <span>{rubColor} · {rubThickness}</span>
                        <strong>{rub.price}</strong>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pd-bundle-footer">
              <div>
                <span className="pd-bundle-total-label">
                  3-Piece Custom Setup Total (includes Free Gluing &amp; Edge Tape)
                </span>
                <div className="pd-bundle-total-price">
                  ₹{bundleTotalPrice.toLocaleString('en-IN')}.00
                </div>
              </div>
              <button
                type="button"
                className="pd-bundle-cta-btn"
                onClick={handleAddFullBladeSetup}
              >
                {bundleAddedNotice
                  ? '✓ 3-PIECE SETUP ADDED TO BAG'
                  : 'ADD FULL 3-PIECE SETUP TO BAG'}
              </button>
            </div>
          </div>
        </section>
      )}

      {product.category === 'Rubbers' && rubberOppositeSetup && (
        <section className="pd-bundle-section" aria-label="Opposite side rubber and compatible blade">
          <div className="pd-bundle-card">
            <div className="pd-bundle-header">
              <div>
                <span className="pd-bundle-tag">PAIR BOTH SIDES + BLADE</span>
                <h2 className="pd-bundle-title">
                  Add Opposite Side Rubber + Compatible Blade
                </h2>
              </div>
              <span className="pd-bundle-perk-pill">
                ✓ Free VOC-Free Assembly When Paired With a Blade
              </span>
            </div>

            {rubberOppositeSetup.matchingBlade && (
              <div className="pd-bundle-footer">
                <span>1 blade + {selectedColor} and {rubberOppositeSetup.altColor} sheets ? ?{(numericPrice * 2 + rubberOppositeSetup.matchingBlade.numericPrice).toLocaleString("en-IN")}</span>
                <button type="button" className="pd-bundle-cta-btn" onClick={() => {
                  const blade = rubberOppositeSetup.matchingBlade;
                  const grip = getBladeGripOptions(blade)[0];
                  addBundle([
                    { product: blade, options: grip ? { grip } : {} },
                    { product, options: currentSelectedOptions },
                    { product, options: { ...currentSelectedOptions, color: rubberOppositeSetup.altColor } },
                  ]);
                }}>ADD FULL 3-PIECE SETUP TO BAG</button>
              </div>
            )}
            <div className="pd-bundle-items">
              <div className="pd-bundle-item">
                <div className="pd-bundle-thumb">
                  <img src={product.image} alt={`${product.name} ${rubberOppositeSetup.altColor}`} />
                </div>
                <div className="pd-bundle-item-info">
                  <div className="pd-bundle-slot">Opposite Side ({rubberOppositeSetup.altColor})</div>
                  <span className="pd-bundle-item-name">{product.name}</span>
                  <div className="pd-bundle-item-meta">
                    <span>{rubberOppositeSetup.altColor} · {selectedThickness || '2.0mm'}</span>
                    <strong>{product.price}</strong>
                  </div>
                  <button
                    type="button"
                    className="pd-bundle-add-btn"
                    onClick={(e) =>
                      addItemToCart(product, e, true, {
                        color: rubberOppositeSetup.altColor,
                        ...(selectedThickness ? { thickness: selectedThickness } : {}),
                      })
                    }
                  >
                    + Add {rubberOppositeSetup.altColor} Sheet
                  </button>
                </div>
              </div>

              {rubberOppositeSetup.matchingBlade && (
                <div className="pd-bundle-item">
                  <div className="pd-bundle-thumb">
                    <img
                      src={rubberOppositeSetup.matchingBlade.image}
                      alt={rubberOppositeSetup.matchingBlade.name}
                    />
                  </div>
                  <div className="pd-bundle-item-info">
                    <div className="pd-bundle-slot">Compatible Blade</div>
                    <Link
                      href={`/products/${rubberOppositeSetup.matchingBlade.id}`}
                      className="pd-bundle-item-name"
                    >
                      {rubberOppositeSetup.matchingBlade.name}
                    </Link>
                    <div className="pd-bundle-item-meta">
                      <span>{rubberOppositeSetup.matchingBlade.brand}</span>
                      <strong>{rubberOppositeSetup.matchingBlade.price}</strong>
                    </div>
                    <button
                      type="button"
                      className="pd-bundle-add-btn"
                      onClick={(e) => addItemToCart(rubberOppositeSetup.matchingBlade, e, true)}
                    >
                      + Add Blade
                    </button>
                  </div>
                </div>
              )}

              {rubberOppositeSetup.edgeTape && (
                <div className="pd-bundle-item">
                  <div className="pd-bundle-thumb">
                    <img
                      src={rubberOppositeSetup.edgeTape.image}
                      alt={rubberOppositeSetup.edgeTape.name}
                    />
                  </div>
                  <div className="pd-bundle-item-info">
                    <div className="pd-bundle-slot">Protection Care</div>
                    <Link
                      href={`/products/${rubberOppositeSetup.edgeTape.id}`}
                      className="pd-bundle-item-name"
                    >
                      {rubberOppositeSetup.edgeTape.name}
                    </Link>
                    <div className="pd-bundle-item-meta">
                      <span>{rubberOppositeSetup.edgeTape.brand}</span>
                      <strong>{rubberOppositeSetup.edgeTape.price}</strong>
                    </div>
                    <button
                      type="button"
                      className="pd-bundle-add-btn"
                      onClick={(e) => addItemToCart(rubberOppositeSetup.edgeTape, e, true)}
                    >
                      + Add Edge Tape
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* ── 7. COMPLEMENTARY RELATED PRODUCTS GRID ── */}
      {relatedProducts.length > 0 && (
        <section className="pd-related-section">
          <div className="pd-related-header">
            <span className="nl-mono-label" style={{ color: 'var(--orange)' }}>
              COMPLEMENTARY GEAR
            </span>
            <h2 className="nl-section-title nl-serif">
              Frequently Paired Equipment
            </h2>
          </div>

          <div className="pd-related-grid">
            {relatedProducts.map((rel) => (
              <div className="pd-related-card" key={rel.id}>
                <Link href={`/products/${rel.id}`} className="pd-related-link">
                  <div className="pd-related-img-wrap">
                    <img src={rel.image} alt={rel.name} />
                  </div>
                  <span style={{ fontSize: '0.65rem', fontWeight: 700, color: 'var(--orange)', textTransform: 'uppercase' }}>
                    {rel.brand} · {rel.category}
                  </span>
                  <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: '4px 0 6px', color: 'var(--black)' }}>
                    {rel.name}
                  </h3>
                </Link>

                <div className="pd-related-footer">
                  <div style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--black)' }}>
                    {rel.price}
                  </div>
                  <button
                    type="button"
                    className="pd-related-add-btn"
                    onClick={(e) => addItemToCart(rel, e, true)}
                  >
                    + Add
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ── 8. PREMIUM BAG & WISHLIST DRAWER ── */}
      <StoreDrawer
        open={cartOpen}
        activeTab={drawerTab}
        onTabChange={setDrawerTab}
        onClose={() => setCartOpen(false)}
        cart={cart}
        wishlistIds={wishlist}
        onUpdateQty={updateCartQty}
        onRemoveFromCart={removeCartItem}
        onClearCart={() => setCart([])}
        onAddToCart={addItemToCart}
        onToggleWishlist={toggleWishlist}
      />

      {/* ── 9. FLOATING WHATSAPP BUTTON ── */}
      <a
        href={currentWhatsAppUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="pd-floating-wa"
        title="Chat on WhatsApp"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2zm5.78 14.12c-.24.68-1.39 1.31-1.92 1.39-.5.08-1.14.12-3.69-.93-3.26-1.35-5.36-4.66-5.52-4.88-.16-.22-1.32-1.76-1.32-3.36s.84-2.39 1.14-2.72c.3-.33.66-.41.88-.41.22 0 .44 0 .63.01.2.01.47-.08.74.56.27.66.93 2.27 1.01 2.44.08.16.14.36.03.58-.11.22-.16.36-.33.56-.16.2-.35.45-.5.6-.16.16-.33.34-.14.67.19.33.84 1.39 1.8 2.25 1.24 1.1 2.28 1.44 2.61 1.6.33.16.52.14.71-.08.19-.22.82-.96 1.04-1.29.22-.33.44-.27.74-.16.3.11 1.92.9 2.25 1.06.33.16.55.25.63.39.08.14.08.82-.16 1.5z" />
        </svg>
        <span>Ask Specialist</span>
      </a>

      {/* ── 10. GLOBAL DARK FOOTER ── */}
      <Footer />
    </div>
  );
}

'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import GlobalSearch from '@/components/GlobalSearch';
import {
  usePersistentCart,
  usePersistentWishlist,
  getCartItemKey,
  addProductToCart,
} from '@/utils/storeStorage';

const DynamicStoreDrawer = dynamic(() => import('@/components/StoreDrawer'), {
  ssr: false,
});

const NAV_ITEMS = [
  { label: 'PLAY', href: '/play' },
  { label: 'PRODUCTS', href: '/products' },
  { label: 'BUILDER', href: '/builder' },
  { label: 'BLOG', href: '/blog' },
  { label: 'ABOUT US', href: '/about' },
  { label: 'BRANDS', href: '/#shop-by-brand' },
  { label: 'WHY TABLETREX', href: '/#why-tabletrex' },
];

export default function Navbar({ rightActions = null, solid = false }) {
  const [scrolled, setScrolled] = useState(false);
  const [menuHidden, setMenuHidden] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState('bag');
  const lastScrollY = useRef(0);

  const [cart, setCart] = usePersistentCart();
  const [wishlistIds, setWishlistIds] = usePersistentWishlist();

  const hasCustomActions = Boolean(rightActions);
  const cartCount = cart.reduce((sum, item) => sum + (Number(item.qty) || 1), 0);

  useEffect(() => {
    const onScroll = () => {
      const currentY = window.scrollY;
      setScrolled(currentY > 40);

      if (currentY <= 40) {
        setMenuHidden(false);
      } else {
        const diff = currentY - lastScrollY.current;
        if (diff > 6) {
          setMenuHidden(true);
        } else if (diff < -6) {
          setMenuHidden(false);
        }
      }

      lastScrollY.current = currentY;
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Global drawer trigger listener when Navbar manages the shared StoreDrawer
  useEffect(() => {
    if (hasCustomActions) return undefined;

    const onOpenDrawer = (event) => {
      const requestedTab = event?.detail?.tab;
      setDrawerTab(requestedTab === 'wishlist' ? 'wishlist' : 'bag');
      setDrawerOpen(true);
    };

    window.addEventListener('tabletrex:open-drawer', onOpenDrawer);
    return () => window.removeEventListener('tabletrex:open-drawer', onOpenDrawer);
  }, [hasCustomActions]);

  // Lock body scroll when mobile menu drawer is open
  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  const handleUpdateQty = (keyOrId, delta) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (getCartItemKey(item) === keyOrId || item.id === keyOrId) {
            const nextQty = (Number(item.qty) || 1) + delta;
            return nextQty > 0 ? { ...item, qty: nextQty } : null;
          }
          return item;
        })
        .filter(Boolean)
    );
  };

  const handleRemoveFromCart = (keyOrId) => {
    setCart((prev) =>
      prev.filter((item) => getCartItemKey(item) !== keyOrId && item.id !== keyOrId)
    );
  };

  const handleAddToCart = (product, event, openImmediately = true) => {
    if (event) event.stopPropagation();
    if (!product) return;
    setCart((prev) => addProductToCart(prev, product, 1));
    if (openImmediately) {
      setDrawerTab('bag');
      setDrawerOpen(true);
    }
  };

  const handleToggleWishlist = (id, event) => {
    if (event) event.stopPropagation();
    setWishlistIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <>
      <header className="navbar" aria-label="TableTrex Header">
        {/* Background bar stays visible when scrolled/solid so actions remain legible */}
        <div
          className={`navbar-bg${scrolled || solid ? ' scrolled' : ''}`}
          aria-hidden="true"
        />

        {/* Left: Mascot Logo & TableTrex Brand */}
        <Link href="/" className="nav-logo" aria-label="TableTrex Home">
          <img
            src="/images/tableterex-logo.webp"
            alt="TableTrex Logo"
            draggable={false}
            className="nav-logo-img"
          />
          <span className="nav-logo-text">TABLETREX</span>
        </Link>

        {/* Center Main Menu - slides up on scroll down, drops down on scroll up */}
        <nav
          className={`nav-center-menu cl-effect-5 ${menuHidden ? 'nav-menu-hidden' : ''}`}
          id="main-nav-center"
          aria-label="Main Navigation"
        >
          {NAV_ITEMS.map((link) => (
            <Link key={link.label} href={link.href} prefetch={link.href === '/play' ? false : null}>
              <span data-hover={link.label}>{link.label}</span>
            </Link>
          ))}
        </nav>

        {/* Right side actions (always visible on scroll) + mobile burger */}
        <div className="nav-right-actions">
          <GlobalSearch />

          {hasCustomActions ? (
            rightActions
          ) : (
            <>
              <button
                type="button"
                className="nav-action-btn"
                onClick={() => {
                  setDrawerTab('wishlist');
                  setDrawerOpen(true);
                }}
                aria-label={`Saved Wishlist (${wishlistIds.length})`}
                title="Saved Wishlist"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                </svg>
                <span>WISHLIST</span>
                {wishlistIds.length > 0 && (
                  <span className="nav-action-badge">{wishlistIds.length}</span>
                )}
              </button>

              <button
                type="button"
                className="nav-action-btn"
                onClick={() => {
                  setDrawerTab('bag');
                  setDrawerOpen(true);
                }}
                aria-label={`Shopping Bag (${cartCount})`}
                title="View Shopping Bag"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <path d="M16 10a4 4 0 0 1-8 0" />
                </svg>
                <span>BAG</span>
                {cartCount > 0 && <span className="nav-action-badge">{cartCount}</span>}
              </button>
            </>
          )}

          {/* Mobile menu button (< 860px) */}
          <button
            type="button"
            className="nav-mobile-toggle"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close Navigation Menu' : 'Open Navigation Menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? (
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            ) : (
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="4" y1="7" x2="20" y2="7" />
                <line x1="4" y1="12" x2="20" y2="12" />
                <line x1="4" y1="17" x2="20" y2="17" />
              </svg>
            )}
          </button>
        </div>
      </header>

      {/* Mobile Drawer Overlay */}
      <div
        className={`nav-mobile-drawer ${mobileOpen ? 'open' : ''}`}
        aria-hidden={!mobileOpen}
        inert={!mobileOpen}
      >
        <div className="nav-mobile-drawer-inner">
          <div className="nav-mobile-header">
            <Link href="/" className="nav-logo" onClick={() => setMobileOpen(false)}>
              <img
                src="/images/tableterex-logo.webp"
                alt="TableTrex Logo"
                className="nav-logo-img"
              />
              <span className="nav-logo-text">TABLETREX</span>
            </Link>
            <button
              type="button"
              className="nav-mobile-close"
              onClick={() => setMobileOpen(false)}
              aria-label="Close Menu"
            >
              ✕
            </button>
          </div>

          <div className="nav-mobile-links">
            {NAV_ITEMS.map((link) => (
              <Link
                key={link.label}
                href={link.href} prefetch={link.href === '/play' ? false : null}
                className="nav-mobile-link"
                onClick={() => setMobileOpen(false)}
              >
                <span>{link.label}</span>
                <span className="nav-mobile-arrow">→</span>
              </Link>
            ))}
          </div>

          <div className="nav-mobile-footer">
            <span className="nav-mobile-tagline">100% AUTHENTIC GEAR · PAN-INDIA DISPATCH</span>
          </div>
        </div>
      </div>

      {/* Shared Bag & Wishlist Drawer for pages without custom StoreDrawer */}
      {!hasCustomActions && (
        <DynamicStoreDrawer
          open={drawerOpen}
          activeTab={drawerTab}
          onTabChange={setDrawerTab}
          onClose={() => setDrawerOpen(false)}
          cart={cart}
          wishlistIds={wishlistIds}
          onUpdateQty={handleUpdateQty}
          onRemoveFromCart={handleRemoveFromCart}
          onClearCart={() => setCart([])}
          onAddToCart={handleAddToCart}
          onToggleWishlist={handleToggleWishlist}
        />
      )}
    </>
  );
}

'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { formatINR } from '@/utils/pricing';
import {
  addProductToCart,
  openStoreDrawer,
  usePersistentCart,
  usePersistentWishlist,
} from '@/utils/storeStorage';
import { trackEvent } from '@/utils/analytics';

export default function HomeProductCard({ product }) {
  const [, setCart] = usePersistentCart();
  const [wishlistIds, setWishlistIds] = usePersistentWishlist();
  const [added, setAdded] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  if (!product) return null;

  const isSaved = wishlistIds.includes(product.id);
  const isOos = product.inStock === false;
  const discount = Number(product.discountPercent) || 0;
  const hasMrp = Number(product.mrpPrice) > Number(product.numericPrice);
  const badgeText = isOos
    ? 'Out of stock'
    : discount > 0
      ? `${discount}% off`
      : 'In stock';
  const dotIsOrange = !isOos && discount >= 48;

  const handleToggleWishlist = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setWishlistIds((prev) =>
      prev.includes(product.id)
        ? prev.filter((id) => id !== product.id)
        : [...prev, product.id]
    );
  };

  const handleQuickAdd = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setCart((prev) => addProductToCart(prev, product, 1));
    trackEvent('add_to_cart', {
      currency: 'INR',
      value: Number(product.numericPrice) || 0,
      items: [
        {
          item_id: product.id,
          item_name: product.name,
          item_brand: product.brand,
          item_category: product.category,
          price: Number(product.numericPrice) || 0,
          quantity: 1,
        },
      ],
    });
    openStoreDrawer('bag');
    setAdded(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setAdded(false), 1500);
  };

  return (
    <article className="db-card">
      <div className="db-card-media">
        <Link
          href={`/products/${product.id}`}
          aria-label={`View ${product.name}`}
          style={{ display: 'block', width: '100%', height: '100%' }}
        >
          <img
            src={product.image}
            alt={`${product.name} — ${product.brand} ${product.category}`}
            className="db-card-img"
            loading="lazy"
          />
        </Link>

        <span className={`db-card-badge${isOos ? ' is-oos' : ''}`}>
          <span
            className={`db-card-dot${dotIsOrange ? ' db-card-dot--orange' : ''}`}
            aria-hidden="true"
          />
          {badgeText}
        </span>

        <button
          type="button"
          className={`db-card-wish${isSaved ? ' is-saved' : ''}`}
          onClick={handleToggleWishlist}
          aria-label={isSaved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          aria-pressed={isSaved}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill={isSaved ? 'currentColor' : 'none'}
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
          </svg>
        </button>
      </div>

      <div className="db-card-info">
        <div className="db-card-title-row">
          <Link href={`/products/${product.id}`} className="db-card-name" title={product.name}>
            {product.name}
          </Link>
          <button
            type="button"
            className={`db-card-plus${added ? ' is-added' : ''}${isOos ? ' is-oos' : ''}`}
            onClick={handleQuickAdd}
            aria-label={isOos ? `Reserve ${product.name}` : `Add ${product.name} to bag`}
            title={isOos ? `Reserve ${product.name} for later` : `Add ${product.name} to bag`}
          >
            {added ? '✓' : '+'}
          </button>
        </div>

        <div className="db-card-prices">
          <span className="db-card-price">{formatINR(product.numericPrice)}</span>
          {hasMrp && <span className="db-card-mrp">{formatINR(product.mrpPrice)}</span>}
        </div>
      </div>
    </article>
  );
}

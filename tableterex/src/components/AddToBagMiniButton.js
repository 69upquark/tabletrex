'use client';

import { useEffect, useRef, useState } from 'react';
import {
  addProductToCart,
  openStoreDrawer,
  usePersistentCart,
} from '@/utils/storeStorage';
import { trackEvent } from '@/utils/analytics';

export default function AddToBagMiniButton({
  product,
  selectedOptions = {},
  label = 'Add to Bag',
  className = '',
  style = {},
}) {
  const [, setCart] = usePersistentCart();
  const [added, setAdded] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  if (!product) return null;

  const handleClick = (event) => {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }

    const itemToAdd = {
      ...product,
      selectedOptions,
    };

    setCart((prev) => addProductToCart(prev, itemToAdd, 1));

    const unitPrice = Number(product.numericPrice) || 0;
    trackEvent('add_to_cart', {
      currency: 'INR',
      value: unitPrice,
      items: [
        {
          item_id: product.id,
          item_name: product.name,
          item_brand: product.brand,
          item_category: product.category,
          price: unitPrice,
          quantity: 1,
        },
      ],
    });

    openStoreDrawer('cart');

    setAdded(true);
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    timerRef.current = setTimeout(() => {
      setAdded(false);
    }, 1600);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className={className}
      aria-label={`${label} - ${product.name}`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '6px',
        padding: '9px 14px',
        borderRadius: '999px',
        border: 'none',
        background: added ? '#1B8A4B' : '#111110',
        color: '#FFFFFF',
        fontSize: '0.72rem',
        fontWeight: 700,
        letterSpacing: '0.07em',
        textTransform: 'uppercase',
        cursor: 'pointer',
        transition: 'background 0.2s ease, transform 0.15s ease',
        ...style,
      }}
    >
      {added ? '✓ Added' : label}
    </button>
  );
}

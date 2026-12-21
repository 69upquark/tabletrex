import { useCallback, useSyncExternalStore } from 'react';

/* ─── Persistent Cart, Wishlist & Customer Store (SSR-safe & Synced Across Pages) ─── */

const CART_KEY = 'tabletrex_cart_v1';
const WISHLIST_KEY = 'tabletrex_wishlist_v1';
const CUSTOMER_KEY = 'tabletrex_customer_v1';
const STORE_EVENT = 'tabletrex-store-sync';
const EMPTY_LIST = [];

export const DEFAULT_CUSTOMER_DETAILS = Object.freeze({
  name: '',
  phone: '',
  email: '',
  cityPincode: '',
  address: '',
  paymentMethod: 'UPI',
  freeAssembly: false,
  assemblyNote: '',
  gstin: '',
});

const cache = {
  [CART_KEY]: { raw: null, value: EMPTY_LIST },
  [WISHLIST_KEY]: { raw: null, value: EMPTY_LIST },
  [CUSTOMER_KEY]: { raw: null, value: DEFAULT_CUSTOMER_DETAILS },
};

function readListSnapshot(key) {
  if (typeof window === 'undefined') return EMPTY_LIST;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      cache[key] = { raw: null, value: EMPTY_LIST };
      return EMPTY_LIST;
    }
    if (cache[key]?.raw === raw) {
      return cache[key].value;
    }
    const parsed = JSON.parse(raw);
    const value = Array.isArray(parsed) ? parsed : EMPTY_LIST;
    cache[key] = { raw, value };
    return value;
  } catch {
    return EMPTY_LIST;
  }
}

function readCustomerSnapshot() {
  if (typeof window === 'undefined') return DEFAULT_CUSTOMER_DETAILS;
  try {
    const raw = window.localStorage.getItem(CUSTOMER_KEY);
    if (!raw) {
      cache[CUSTOMER_KEY] = { raw: null, value: DEFAULT_CUSTOMER_DETAILS };
      return DEFAULT_CUSTOMER_DETAILS;
    }
    if (cache[CUSTOMER_KEY]?.raw === raw) {
      return cache[CUSTOMER_KEY].value;
    }
    const parsed = JSON.parse(raw);
    const value =
      parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? { ...DEFAULT_CUSTOMER_DETAILS, ...parsed }
        : DEFAULT_CUSTOMER_DETAILS;
    cache[CUSTOMER_KEY] = { raw, value };
    return value;
  } catch {
    return DEFAULT_CUSTOMER_DETAILS;
  }
}

function writeSnapshot(key, nextValue) {
  if (typeof window === 'undefined') return;
  try {
    const raw = JSON.stringify(nextValue);
    window.localStorage.setItem(key, raw);
    cache[key] = { raw, value: nextValue };
    window.dispatchEvent(new CustomEvent(STORE_EVENT, { detail: { key } }));
  } catch {
    // Ignore storage quota or private-browsing errors so cache never desyncs from storage
  }
}

function subscribeStore(callback) {
  if (typeof window === 'undefined') return () => {};
  const onStorage = () => callback();
  window.addEventListener('storage', onStorage);
  window.addEventListener(STORE_EVENT, onStorage);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(STORE_EVENT, onStorage);
  };
}

function getServerListSnapshot() {
  return EMPTY_LIST;
}

function getServerCustomerSnapshot() {
  return DEFAULT_CUSTOMER_DETAILS;
}

/**
 * Generates a unique composite key for a cart line item based on variant options
 * (e.g. sponge thickness, rubber color, handle grip) so distinct variants never collide.
 */
export function getCartItemKey(item) {
  if (!item) return '';
  const opts = item?.selectedOptions;
  const composed = [
    item?.id,
    opts?.thickness || opts?.['Sponge Thickness'],
    opts?.color || opts?.['Rubber Color'],
    opts?.grip || opts?.['Handle Grip'],
  ]
    .filter(Boolean)
    .join('::');
  return item?.variantKey || composed || item?.id || '';
}

/**
 * Adds a product (or increments its quantity) deduplicating by getCartItemKey.
 */
export function addProductToCart(prev, itemToAdd, qty = 1) {
  const list = Array.isArray(prev) ? prev : EMPTY_LIST;
  if (!itemToAdd) return list;
  const addQty = Math.max(1, Number(qty) || 1);
  const targetKey = getCartItemKey(itemToAdd);
  const existingIndex = list.findIndex((item) => getCartItemKey(item) === targetKey);

  if (existingIndex >= 0) {
    return list.map((item, idx) =>
      idx === existingIndex
        ? {
            ...item,
            variantKey: item.variantKey || targetKey,
            qty: (Number(item.qty) || 1) + addQty,
          }
        : item
    );
  }

  return [
    ...list,
    {
      ...itemToAdd,
      variantKey: itemToAdd.variantKey || targetKey,
      qty: addQty,
    },
  ];
}

/**
 * Dispatches a global event to open the StoreDrawer on the requested tab ('cart' | 'bag' | 'wishlist').
 */
export function openStoreDrawer(tab = 'cart') {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('tabletrex:open-drawer', { detail: { tab } }));
  }
}

export function usePersistentCart() {
  const cart = useSyncExternalStore(
    subscribeStore,
    () => readListSnapshot(CART_KEY),
    getServerListSnapshot
  );

  const setCart = useCallback((updater) => {
    const current = readListSnapshot(CART_KEY);
    const next = typeof updater === 'function' ? updater(current) : updater;
    writeSnapshot(CART_KEY, Array.isArray(next) ? next : EMPTY_LIST);
  }, []);

  return [cart, setCart];
}

export function usePersistentWishlist() {
  const wishlist = useSyncExternalStore(
    subscribeStore,
    () => readListSnapshot(WISHLIST_KEY),
    getServerListSnapshot
  );

  const setWishlist = useCallback((updater) => {
    const current = readListSnapshot(WISHLIST_KEY);
    const next = typeof updater === 'function' ? updater(current) : updater;
    writeSnapshot(WISHLIST_KEY, Array.isArray(next) ? next : EMPTY_LIST);
  }, []);

  return [wishlist, setWishlist];
}

export function usePersistentCustomerDetails() {
  const customer = useSyncExternalStore(
    subscribeStore,
    readCustomerSnapshot,
    getServerCustomerSnapshot
  );

  const setCustomer = useCallback((updater) => {
    const current = readCustomerSnapshot();
    const rawNext = typeof updater === 'function' ? updater(current) : updater;
    const next =
      rawNext && typeof rawNext === 'object' && !Array.isArray(rawNext)
        ? { ...DEFAULT_CUSTOMER_DETAILS, ...current, ...rawNext }
        : DEFAULT_CUSTOMER_DETAILS;
    writeSnapshot(CUSTOMER_KEY, next);
  }, []);

  return [customer, setCustomer];
}

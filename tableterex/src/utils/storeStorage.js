import { useCallback, useSyncExternalStore } from 'react';

/* ─── Persistent Cart & Wishlist Store (SSR-safe & Synced Across Pages) ─── */

const CART_KEY = 'tabletrex_cart_v1';
const WISHLIST_KEY = 'tabletrex_wishlist_v1';
const STORE_EVENT = 'tabletrex-store-sync';
const EMPTY_LIST = [];

const cache = {
  [CART_KEY]: { raw: null, value: EMPTY_LIST },
  [WISHLIST_KEY]: { raw: null, value: EMPTY_LIST },
};

function readSnapshot(key) {
  if (typeof window === 'undefined') return EMPTY_LIST;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      cache[key] = { raw: null, value: EMPTY_LIST };
      return EMPTY_LIST;
    }
    if (cache[key].raw === raw) {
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

function writeSnapshot(key, nextValue) {
  if (typeof window === 'undefined') return;
  try {
    const raw = JSON.stringify(nextValue);
    cache[key] = { raw, value: nextValue };
    window.localStorage.setItem(key, raw);
    window.dispatchEvent(new CustomEvent(STORE_EVENT, { detail: { key } }));
  } catch {}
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

function getServerSnapshot() {
  return EMPTY_LIST;
}

export function usePersistentCart() {
  const cart = useSyncExternalStore(
    subscribeStore,
    () => readSnapshot(CART_KEY),
    getServerSnapshot
  );

  const setCart = useCallback((updater) => {
    const current = readSnapshot(CART_KEY);
    const next = typeof updater === 'function' ? updater(current) : updater;
    writeSnapshot(CART_KEY, Array.isArray(next) ? next : EMPTY_LIST);
  }, []);

  return [cart, setCart];
}

export function usePersistentWishlist() {
  const wishlist = useSyncExternalStore(
    subscribeStore,
    () => readSnapshot(WISHLIST_KEY),
    getServerSnapshot
  );

  const setWishlist = useCallback((updater) => {
    const current = readSnapshot(WISHLIST_KEY);
    const next = typeof updater === 'function' ? updater(current) : updater;
    writeSnapshot(WISHLIST_KEY, Array.isArray(next) ? next : EMPTY_LIST);
  }, []);

  return [wishlist, setWishlist];
}

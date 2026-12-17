/* ─── Client-Side Attribution & Analytics Event Helpers ─── */

export const ATTRIBUTION_STORAGE_KEY = 'tabletrex_attrib_v1';

const ATTRIBUTION_PARAMS = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'gclid',
  'fbclid',
  'ref',
];

const GA_TO_META_EVENT = {
  generate_lead: 'Lead',
  view_item: 'ViewContent',
  add_to_cart: 'AddToCart',
  begin_checkout: 'InitiateCheckout',
  purchase: 'Purchase',
  search: 'Search',
  contact: 'Contact',
};

const META_STANDARD_EVENTS = new Set([
  'PageView',
  'ViewContent',
  'AddToCart',
  'InitiateCheckout',
  'Purchase',
  'Lead',
  'Contact',
  'Search',
  'CompleteRegistration',
]);

/**
 * Safely read the stored first-touch / last-touch attribution payload.
 */
export function getAttribution() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(ATTRIBUTION_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/**
 * Capture UTM parameters, ad click IDs, ref, and landing pathname into localStorage.
 * Preserves firstTouch indefinitely while refreshing lastTouch whenever new campaign
 * params or click IDs are present.
 */
export function captureAttribution() {
  if (typeof window === 'undefined') return null;

  try {
    const searchParams = new URLSearchParams(window.location.search || '');
    const touch = {};
    let hasCampaignParams = false;

    for (const key of ATTRIBUTION_PARAMS) {
      const value = searchParams.get(key);
      if (value && value.trim()) {
        touch[key] = value.trim();
        hasCampaignParams = true;
      }
    }

    const existing = getAttribution();
    const snapshot = {
      ...touch,
      landingPath: window.location.pathname || '/',
      referrer: typeof document !== 'undefined' ? document.referrer || '' : '',
      timestamp: new Date().toISOString(),
    };

    const next = {
      firstTouch: existing?.firstTouch || snapshot,
      lastTouch: hasCampaignParams || !existing?.lastTouch ? snapshot : existing.lastTouch,
      updatedAt: snapshot.timestamp,
    };

    window.localStorage.setItem(ATTRIBUTION_STORAGE_KEY, JSON.stringify(next));
    return next;
  } catch {
    return null;
  }
}

/**
 * Dispatch an analytics event safely to GA4/Google Ads (gtag) and Meta Pixel (fbq)
 * if loaded, without throwing when ad-blockers or unconfigured env vars omit them.
 */
export function trackEvent(eventName, params = {}) {
  if (typeof window === 'undefined' || !eventName) return;

  try {
    const { fbEvent, ...cleanParams } = params || {};

    if (typeof window.gtag === 'function') {
      window.gtag('event', eventName, cleanParams);
    }

    if (typeof window.fbq === 'function') {
      const mappedEvent = fbEvent || GA_TO_META_EVENT[eventName] || eventName;
      if (META_STANDARD_EVENTS.has(mappedEvent)) {
        window.fbq('track', mappedEvent, cleanParams);
      } else {
        window.fbq('trackCustom', mappedEvent, cleanParams);
      }
    }
  } catch {
    // Ignore third-party tracker errors so storefront UX is never blocked.
  }
}

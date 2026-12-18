/* ─── Client-Side Attribution, Analytics & Telemetry Event Helpers ─── */

export const ATTRIBUTION_STORAGE_KEY = 'tabletrex_attrib_v1';
export const SESSION_STORAGE_KEY = 'tabletrex_sid_v1';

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

const TELEMETRY_MIRROR_EVENTS = new Set([
  'add_to_cart',
  'begin_checkout',
  'generate_lead',
  'view_item',
  'quiz_complete',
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
 * Generate or return a per-tab/session identifier stored in sessionStorage.
 */
export function getOrCreateSessionId() {
  if (typeof window === 'undefined') return '';
  try {
    const existing = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (existing && existing.trim()) {
      return existing.trim();
    }
    const generated =
      typeof window.crypto?.randomUUID === 'function'
        ? window.crypto.randomUUID()
        : `ttx_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, generated);
    return generated;
  } catch {
    return `ttx_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  }
}

/**
 * Map attribution signals (utm_source, gclid, fbclid, ref, referrer) into clean labels.
 */
export function inferSourceLabel(attrib) {
  if (!attrib) return 'Direct';
  const touch =
    typeof attrib === 'object' ? attrib.lastTouch || attrib.firstTouch || attrib : {};

  const ref = String(touch.ref || '').trim();
  if (ref) {
    return `Coach Referral (${ref})`;
  }

  const utmSource = String(touch.utm_source || touch.source || '').trim().toLowerCase();
  const referrer = String(touch.referrer || '').trim().toLowerCase();

  if (
    touch.gclid ||
    utmSource.includes('google') ||
    /(^|\/\/|\.)google\.[a-z.]+/.test(referrer)
  ) {
    return 'Google Search / Ads';
  }

  if (
    utmSource.includes('chatgpt') ||
    utmSource.includes('openai') ||
    referrer.includes('chatgpt.com') ||
    referrer.includes('chat.openai.com')
  ) {
    return 'ChatGPT';
  }

  if (utmSource.includes('perplexity') || referrer.includes('perplexity.ai')) {
    return 'Perplexity AI';
  }

  if (
    utmSource.includes('bing') ||
    utmSource.includes('yahoo') ||
    referrer.includes('bing.com') ||
    referrer.includes('search.yahoo.com')
  ) {
    return 'Bing / Yahoo';
  }

  if (
    touch.fbclid ||
    /\b(instagram|ig|meta|facebook|fb)\b/.test(utmSource) ||
    /instagram\.com|facebook\.com|fb\.com/.test(referrer)
  ) {
    return 'Instagram / Meta';
  }

  if (
    utmSource.includes('youtube') ||
    utmSource === 'yt' ||
    /youtube\.com|youtu\.be/.test(referrer)
  ) {
    return 'YouTube';
  }

  if (
    utmSource.includes('whatsapp') ||
    utmSource === 'wa' ||
    /wa\.me|whatsapp\.com/.test(referrer)
  ) {
    return 'WhatsApp';
  }

  return 'Direct';
}

/**
 * Send lightweight first-party telemetry to /api/track in browser environments.
 * Fails silently when offline or when running static preview without Functions.
 */
export function sendTelemetry(payload = {}) {
  if (typeof window === 'undefined') return;
  try {
    const hostname = window.location?.hostname || '';
    if (!hostname) return;

    const attrib = getAttribution();
    const touch = attrib?.lastTouch || attrib?.firstTouch || {};
    const bodyObject = {
      session_id: getOrCreateSessionId(),
      source_label: inferSourceLabel(attrib),
      utm_source: touch.utm_source || '',
      utm_medium: touch.utm_medium || '',
      utm_campaign: touch.utm_campaign || '',
      ref: touch.ref || '',
      referrer: touch.referrer || (typeof document !== 'undefined' ? document.referrer || '' : ''),
      path: window.location.pathname || '/',
      title: typeof document !== 'undefined' ? document.title || '' : '',
      timestamp: new Date().toISOString(),
      ...payload,
    };

    const body = JSON.stringify(bodyObject);

    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([body], { type: 'application/json' });
      const queued = navigator.sendBeacon('/api/track', blob);
      if (queued) return;
    }

    if (typeof fetch === 'function') {
      fetch('/api/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        keepalive: true,
      }).catch(() => {});
    }
  } catch {
    // Never interrupt customer browsing if telemetry fails.
  }
}

/**
 * Dispatch an analytics event safely to GA4/Google Ads (gtag), Meta Pixel (fbq),
 * and mirror key storefront funnel events to /api/track.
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

    if (TELEMETRY_MIRROR_EVENTS.has(eventName)) {
      const firstItem = Array.isArray(cleanParams.items) ? cleanParams.items[0] : null;
      sendTelemetry({
        event_type: eventName,
        product_id: cleanParams.product_id || firstItem?.item_id || firstItem?.id || '',
        product_name: cleanParams.product_name || firstItem?.item_name || firstItem?.name || '',
        value_inr: Number(cleanParams.value) || Number(cleanParams.value_inr) || 0,
        meta: cleanParams,
      });
    }
  } catch {
    // Ignore third-party tracker errors so storefront UX is never blocked.
  }
}

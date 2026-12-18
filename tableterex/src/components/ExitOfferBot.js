'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { WHATSAPP_PHONE } from '@/utils/whatsapp';
import { formatINR } from '@/utils/pricing';
import {
  getAttribution,
  inferSourceLabel,
  sendTelemetry,
  trackEvent,
} from '@/utils/analytics';
import { usePersistentCart } from '@/utils/storeStorage';

const EXIT_BOT_TS_KEY = 'tabletrex_exit_bot_ts';
const LEADS_STORAGE_KEY = 'tabletrex_leads_v1';
const COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;

function hasActiveCooldown() {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(EXIT_BOT_TS_KEY);
    if (!raw) return false;
    const ts = Number(raw);
    return Number.isFinite(ts) && Date.now() - ts < COOLDOWN_MS;
  } catch {
    return false;
  }
}

function recordCooldownTrigger() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(EXIT_BOT_TS_KEY, String(Date.now()));
  } catch {
    // Ignore storage quota or private mode errors
  }
}

function saveLeadToStorage(payload) {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(LEADS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    const list = Array.isArray(parsed) ? parsed : [];
    const updated = [payload, ...list].slice(0, 50);
    window.localStorage.setItem(LEADS_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota or private mode errors
  }
}

function normalizeIndianMobile(rawValue) {
  const digits = String(rawValue || '').replace(/\D/g, '');
  if (digits.length === 10) return digits;
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return '';
}

export default function ExitOfferBot() {
  const pathname = usePathname();
  const uid = useId();
  const [cart] = usePersistentCart();

  const [visible, setVisible] = useState(false);
  const [phone, setPhone] = useState('');
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [whatsAppUrl, setWhatsAppUrl] = useState('');

  const mountedAtRef = useRef(0);
  const triggeredRef = useRef(false);
  const openedCheckoutRef = useRef(false);

  const isStatsRoute = Boolean(pathname?.startsWith('/stats'));

  const triggerOffer = useCallback(() => {
    if (triggeredRef.current || isStatsRoute || hasActiveCooldown()) return;
    triggeredRef.current = true;
    recordCooldownTrigger();
    setVisible(true);
  }, [isStatsRoute]);

  useEffect(() => {
    if (typeof window === 'undefined' || isStatsRoute) return undefined;
    mountedAtRef.current = Date.now();

    const handleOpenDrawer = () => {
      openedCheckoutRef.current = true;
    };

    const handleMouseLeave = (event) => {
      if (!event || event.clientY > 10) return;
      if (Date.now() - mountedAtRef.current <= 15000) return;
      triggerOffer();
    };

    window.addEventListener('tabletrex:open-drawer', handleOpenDrawer);
    document.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      window.removeEventListener('tabletrex:open-drawer', handleOpenDrawer);
      document.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [isStatsRoute, triggerOffer]);

  useEffect(() => {
    if (typeof window === 'undefined' || isStatsRoute) return undefined;
    if (!Array.isArray(cart) || cart.length === 0) return undefined;
    if (triggeredRef.current || openedCheckoutRef.current || hasActiveCooldown()) {
      return undefined;
    }

    const timer = window.setTimeout(() => {
      if (!openedCheckoutRef.current) {
        triggerOffer();
      }
    }, 45000);

    return () => window.clearTimeout(timer);
  }, [cart, isStatsRoute, triggerOffer]);

  useEffect(() => {
    if (!visible) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setVisible(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [visible]);

  if (isStatsRoute || !visible) {
    return null;
  }

  const handleSubmit = (event) => {
    event.preventDefault();
    const tenDigitPhone = normalizeIndianMobile(phone);
    if (!tenDigitPhone) {
      setError('Please enter a valid 10-digit WhatsApp / mobile number.');
      return;
    }

    setError('');

    const trimmedQuery = query.trim();
    const lookingFor = trimmedQuery || 'Wholesale Rate + Free Edge Tape & Workshop Gluing';
    const attrib = getAttribution();
    const sourceLabel = inferSourceLabel(attrib);
    const pageUrl =
      typeof window !== 'undefined' ? window.location.href : 'https://tabletrex.in';

    const payload = {
      id: `lead_${Date.now()}`,
      type: 'exit_rescue',
      phone: tenDigitPhone,
      lookingFor,
      sourceLabel,
      pageUrl,
      attribution: attrib,
      createdAt: new Date().toISOString(),
    };

    saveLeadToStorage(payload);

    sendTelemetry({
      event_type: 'exit_rescue',
      lead_type: 'exit_rescue',
      phone: tenDigitPhone,
      looking_for: lookingFor,
      source_label: sourceLabel,
    });

    trackEvent('generate_lead', { method: 'exit_rescue_bot' });

    const cartLines =
      Array.isArray(cart) && cart.length > 0
        ? [
            '',
            '🛒 *Items in Bag:*',
            ...cart.slice(0, 4).map(
              (item) =>
                `• ${item.name} (${formatINR(item.numericPrice)} × ${Math.max(1, Number(item.qty) || 1)})`
            ),
          ]
        : [];

    const messageLines = [
      'Hi TableTrex! 👋 I locked my wholesale rate + free edge tape & workshop gluing:',
      '',
      `📱 *WhatsApp / Mobile:* +91 ${tenDigitPhone}`,
      `🎯 *Requirement:* ${lookingFor}`,
      ...cartLines,
      '',
      '🚚 Free Insured Pan-India Express Shipping (₹0)',
      sourceLabel && sourceLabel !== 'Direct' ? `📣 Source: ${sourceLabel}` : null,
    ].filter((line) => line !== null);

    setWhatsAppUrl(
      `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(messageLines.join('\n'))}`
    );
  };

  return (
    <aside
      role="dialog"
      aria-label="Lock Your Wholesale Rate Offer"
      style={{
        position: 'fixed',
        left: '12px',
        bottom: '12px',
        zIndex: 1060,
        width: 'min(360px, calc(100vw - 24px))',
        maxWidth: '360px',
        maxHeight: 'calc(100svh - 28px)',
        overflowY: 'auto',
        overflowX: 'hidden',
        overscrollBehavior: 'contain',
        background: '#111110',
        color: '#F5F0E8',
        border: '1.5px solid rgba(201, 86, 30, 0.72)',
        borderRadius: '14px',
        padding: '16px',
        boxShadow: '0 22px 52px rgba(0, 0, 0, 0.45)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: '10px',
          marginBottom: '10px',
        }}
      >
        <div style={{ minWidth: 0 }}>
          <span
            style={{
              display: 'inline-block',
              background: 'rgba(201, 86, 30, 0.22)',
              color: '#FF945E',
              padding: '3px 8px',
              borderRadius: '999px',
              fontSize: '0.62rem',
              fontWeight: 800,
              letterSpacing: '0.09em',
              textTransform: 'uppercase',
              marginBottom: '6px',
            }}
          >
            TableTrex Workshop Perk · ₹0 Shipping
          </span>
          <h3
            style={{
              margin: 0,
              fontSize: '0.96rem',
              fontWeight: 800,
              lineHeight: 1.3,
              color: '#F5F0E8',
            }}
          >
            Lock Your Wholesale Rate + Free Edge Tape &amp; Workshop Gluing
          </h3>
        </div>

        <button
          type="button"
          onClick={() => setVisible(false)}
          aria-label="Close wholesale rate offer"
          style={{
            width: '26px',
            height: '26px',
            borderRadius: '999px',
            border: '1px solid rgba(245, 240, 232, 0.2)',
            background: 'rgba(255, 255, 255, 0.08)',
            color: '#F5F0E8',
            fontSize: '0.72rem',
            cursor: 'pointer',
            flexShrink: 0,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          ✕
        </button>
      </div>

      {whatsAppUrl ? (
        <div
          role="status"
          style={{
            background: 'rgba(37, 211, 102, 0.12)',
            border: '1px solid rgba(37, 211, 102, 0.4)',
            borderRadius: '10px',
            padding: '12px',
          }}
        >
          <p
            style={{
              margin: '0 0 10px 0',
              fontSize: '0.8rem',
              fontWeight: 700,
              lineHeight: 1.45,
              color: '#F5F0E8',
            }}
          >
            ✓ Locked! Your wholesale rate + free edge tape &amp; VOC-free gluing perk is saved for +91{' '}
            {normalizeIndianMobile(phone)}.
          </p>
          <a
            href={whatsAppUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'inline-flex',
              width: '100%',
              alignItems: 'center',
              justifyContent: 'center',
              background: '#25D366',
              color: '#111110',
              borderRadius: '8px',
              padding: '10px 14px',
              fontSize: '0.78rem',
              fontWeight: 800,
              textDecoration: 'none',
            }}
          >
            Open WhatsApp Now →
          </a>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate>
          <p
            style={{
              margin: '0 0 10px 0',
              fontSize: '0.74rem',
              lineHeight: 1.45,
              color: 'rgba(245, 240, 232, 0.78)',
            }}
          >
            Drop your WhatsApp number for direct-wholesale pricing, free VOC-free assembly &amp;
            insured Pan-India delivery.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div>
              <label
                htmlFor={`${uid}-phone`}
                style={{
                  display: 'block',
                  fontSize: '0.64rem',
                  fontWeight: 800,
                  letterSpacing: '0.07em',
                  textTransform: 'uppercase',
                  color: 'rgba(245, 240, 232, 0.75)',
                  marginBottom: '4px',
                }}
              >
                10-Digit WhatsApp / Mobile Number *
              </label>
              <input
                id={`${uid}-phone`}
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. 9876543210"
                style={{
                  width: '100%',
                  padding: '9px 11px',
                  borderRadius: '8px',
                  border: '1px solid rgba(245, 240, 232, 0.24)',
                  background: '#1C1C1A',
                  color: '#F5F0E8',
                  fontSize: '0.84rem',
                  outline: 'none',
                }}
              />
            </div>

            <div>
              <label
                htmlFor={`${uid}-query`}
                style={{
                  display: 'block',
                  fontSize: '0.64rem',
                  fontWeight: 800,
                  letterSpacing: '0.07em',
                  textTransform: 'uppercase',
                  color: 'rgba(245, 240, 232, 0.75)',
                  marginBottom: '4px',
                }}
              >
                Quick Note (Optional)
              </label>
              <input
                id={`${uid}-query`}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Need bat under ₹5,000"
                style={{
                  width: '100%',
                  padding: '8px 11px',
                  borderRadius: '8px',
                  border: '1px solid rgba(245, 240, 232, 0.2)',
                  background: '#1C1C1A',
                  color: '#F5F0E8',
                  fontSize: '0.8rem',
                  outline: 'none',
                }}
              />
            </div>
          </div>

          {error && (
            <p
              role="alert"
              style={{
                margin: '7px 0 0 0',
                fontSize: '0.73rem',
                fontWeight: 700,
                color: '#FF7B6B',
              }}
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            style={{
              marginTop: '10px',
              width: '100%',
              padding: '10px 14px',
              borderRadius: '8px',
              border: 'none',
              background: '#C9561E',
              color: '#FFFFFF',
              fontSize: '0.76rem',
              fontWeight: 800,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              cursor: 'pointer',
            }}
          >
            Lock Wholesale Rate + Free Perks →
          </button>
        </form>
      )}
    </aside>
  );
}

'use client';

import { useId, useState } from 'react';
import { WHATSAPP_PHONE } from '@/utils/whatsapp';
import { getAttribution, sendTelemetry, trackEvent } from '@/utils/analytics';

const LEADS_STORAGE_KEY = 'tabletrex_leads_v1';
const ATTRIB_STORAGE_KEY = 'tabletrex_attrib_v1';

const PLAYING_LEVELS = [
  'Beginner / Recreational',
  'Club / Intermediate',
  'Tournament / Pro',
  'Academy / Bulk Order',
];

const BUDGET_RANGES = [
  'Under ₹1,500',
  '₹1,500 – ₹4,000',
  '₹4,000 – ₹10,000',
  '₹10,000+',
];

function readAttribution() {
  if (typeof window === 'undefined') return null;
  const parsed = getAttribution();
  if (parsed) return parsed;
  try {
    const raw = window.localStorage.getItem(ATTRIB_STORAGE_KEY);
    if (!raw) return null;
    const trimmed = raw.trim();
    if (!trimmed) return null;
    return trimmed.startsWith('{') ? JSON.parse(trimmed) : { raw: trimmed };
  } catch {
    return null;
  }
}

function formatCompactAttribution(attrib) {
  if (!attrib) return '';
  if (typeof attrib === 'string') return `[Ref: ${attrib}]`;
  const touch = attrib.lastTouch || attrib.firstTouch || attrib;
  const src = touch.utm_source || touch.src || touch.source || '';
  const camp = touch.utm_campaign || touch.camp || touch.campaign || '';
  const ref = touch.utm_medium || touch.medium || touch.ref || touch.referrer || '';
  const clickId = touch.gclid ? 'gclid' : touch.fbclid ? 'fbclid' : '';
  if (!src && !camp && !ref && !clickId) {
    return touch.raw ? `[Ref: ${touch.raw}]` : '';
  }
  return `[Ref: ${src || clickId || 'direct'}/${camp || '-'}/${ref || '-'}]`;
}

function saveLeadToStorage(payload) {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(LEADS_STORAGE_KEY);
    const existing = raw ? JSON.parse(raw) : [];
    const list = Array.isArray(existing) ? existing : [];
    const updated = [payload, ...list].slice(0, 50);
    window.localStorage.setItem(LEADS_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export default function LeadCaptureBox({
  variant = 'light',
  contextTitle = '',
}) {
  const uid = useId();
  const isDark = variant === 'dark';

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [cityPincode, setCityPincode] = useState('');
  const [playingLevel, setPlayingLevel] = useState(PLAYING_LEVELS[1]);
  const [budget, setBudget] = useState(BUDGET_RANGES[1]);
  const [lookingFor, setLookingFor] = useState('');
  const [error, setError] = useState('');
  const [submittedUrl, setSubmittedUrl] = useState('');

  const palette = isDark
    ? {
        bg: '#111110',
        border: '1.5px solid rgba(255, 255, 255, 0.2)',
        title: '#ffffff',
        muted: 'rgba(255, 255, 255, 0.74)',
        label: 'rgba(255, 255, 255, 0.85)',
        inputBg: '#1c1c1a',
        inputBorder: '1px solid rgba(255, 255, 255, 0.24)',
        inputText: '#ffffff',
        badgeBg: 'rgba(201, 86, 30, 0.2)',
        badgeText: '#ff8a50',
        successBg: 'rgba(37, 211, 102, 0.12)',
        successBorder: '1px solid rgba(37, 211, 102, 0.4)',
        resetBorder: '1px solid rgba(255, 255, 255, 0.25)',
        resetText: '#ffffff',
      }
    : {
        bg: '#ffffff',
        border: '1.5px solid rgba(17, 17, 16, 0.16)',
        title: '#111110',
        muted: '#4A453B',
        label: '#111110',
        inputBg: '#fbf9f4',
        inputBorder: '1px solid rgba(17, 17, 16, 0.22)',
        inputText: '#111110',
        badgeBg: 'rgba(201, 86, 30, 0.12)',
        badgeText: '#c9561e',
        successBg: 'rgba(37, 211, 102, 0.1)',
        successBorder: '1px solid rgba(37, 211, 102, 0.45)',
        resetBorder: '1px solid rgba(17, 17, 16, 0.22)',
        resetText: '#111110',
      };

  const labelStyle = {
    display: 'block',
    fontFamily: 'var(--font-mono, monospace)',
    fontSize: '0.72rem',
    fontWeight: 700,
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
    color: palette.label,
    marginBottom: '6px',
  };

  const fieldStyle = {
    width: '100%',
    padding: '11px 13px',
    background: palette.inputBg,
    border: palette.inputBorder,
    borderRadius: 0,
    color: palette.inputText,
    fontSize: '0.92rem',
    lineHeight: 1.4,
    outline: 'none',
    boxSizing: 'border-box',
  };

  const buildWhatsAppLeadUrl = (attribRef = '') => {
    const pageTitle =
      contextTitle ||
      (typeof document !== 'undefined' && document.title) ||
      'TableTrex Equipment Inquiry';
    const pageUrl =
      typeof window !== 'undefined' ? window.location.href : 'https://tabletrex.in';

    const message = [
      'Hi TableTrex! 👋 I would like a custom gear recommendation / quote:',
      '',
      `👤 *Name:* ${name.trim()}`,
      `📱 *Mobile / WhatsApp:* ${phone.trim()}`,
      `📍 *City / Pincode:* ${cityPincode.trim() || 'Not specified'}`,
      `🏓 *Playing Level:* ${playingLevel}`,
      `💰 *Budget (INR):* ${budget}`,
      `🎯 *Looking For:* ${lookingFor.trim() || 'Expert setup recommendation'}`,
      '',
      `📄 *Page:* ${pageTitle}`,
      `🔗 *URL:* ${pageUrl}`,
      attribRef || null,
    ]
      .filter((line) => line !== null)
      .join('\n');

    return `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(message)}`;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();
    const phoneDigits = trimmedPhone.replace(/\D/g, '');

    if (!trimmedName) {
      setError('Please enter your name so our gear specialist can reply.');
      return;
    }

    if (phoneDigits.length < 10) {
      setError('Please enter a valid 10-digit Mobile / WhatsApp number so we can reach you.');
      return;
    }

    setError('');

    const pageTitle =
      contextTitle ||
      (typeof document !== 'undefined' && document.title) ||
      'TableTrex Equipment Inquiry';
    const pageUrl =
      typeof window !== 'undefined' ? window.location.href : 'https://tabletrex.in';
    const attribution = readAttribution();
    const attribRef = formatCompactAttribution(attribution);

    const payload = {
      id: `lead_${Date.now()}`,
      type: 'gear_consultation',
      name: trimmedName,
      phone: trimmedPhone,
      cityPincode: cityPincode.trim(),
      playingLevel,
      budget,
      lookingFor: lookingFor.trim() || 'Expert setup recommendation',
      contextTitle: pageTitle,
      pageUrl,
      attribution,
      createdAt: new Date().toISOString(),
    };

    saveLeadToStorage(payload);

    const endpoint = process.env.NEXT_PUBLIC_LEAD_ENDPOINT;
    if (endpoint) {
      fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        keepalive: true,
      }).catch(() => {});
    }

    trackEvent('generate_lead', {
      method: 'whatsapp_consultation',
      playing_level: playingLevel,
      budget_range: budget,
      lead_source: 'lead_capture_box',
    });

    sendTelemetry({
      event_type: 'lead_submit',
      lead_type: 'consultation',
      name: trimmedName,
      phone: trimmedPhone,
      city_pincode: cityPincode.trim(),
      level: playingLevel,
      budget,
      looking_for: lookingFor.trim() || 'Expert setup recommendation',
      context_title: pageTitle,
    });

    const waUrl = buildWhatsAppLeadUrl(attribRef);
    setSubmittedUrl(waUrl);

    if (typeof window !== 'undefined') {
      window.open(waUrl, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <section
      aria-label="Custom Gear Consultation Form"
      style={{
        background: palette.bg,
        border: palette.border,
        padding: '28px',
        textAlign: 'left',
        boxSizing: 'border-box',
      }}
    >
      <div style={{ marginBottom: '20px' }}>
        <span
          style={{
            display: 'inline-block',
            fontFamily: 'var(--font-mono, monospace)',
            fontSize: '0.68rem',
            fontWeight: 700,
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            padding: '5px 10px',
            background: palette.badgeBg,
            color: palette.badgeText,
            marginBottom: '10px',
            textAlign: 'center',
            maxWidth: '100%',
            boxSizing: 'border-box',
            lineHeight: 1.4,
          }}
        >
          FREE GEAR CONSULTATION · WHATSAPP EXPERT
        </span>
        <h3
          style={{
            margin: '0 0 6px 0',
            fontSize: '1.35rem',
            fontWeight: 800,
            lineHeight: 1.25,
            color: palette.title,
          }}
        >
          Get a Custom Racket Setup &amp; Best Price Quote
        </h3>
        <p
          style={{
            margin: 0,
            fontSize: '0.92rem',
            lineHeight: 1.55,
            color: palette.muted,
          }}
        >
          Tell us your playing style and budget — our TableTrex equipment specialist will send
          tailored blade &amp; rubber options with free VOC-free assembly.
        </p>
      </div>

      {submittedUrl ? (
        <div
          role="status"
          style={{
            background: palette.successBg,
            border: palette.successBorder,
            padding: '20px',
          }}
        >
          <p
            style={{
              margin: '0 0 12px 0',
              fontSize: '0.98rem',
              fontWeight: 700,
              color: palette.title,
            }}
          >
            ✓ Your inquiry is saved! WhatsApp has been opened with your equipment brief.
          </p>
          <p
            style={{
              margin: '0 0 16px 0',
              fontSize: '0.88rem',
              color: palette.muted,
              lineHeight: 1.5,
            }}
          >
            If your browser blocked the popup tab, click below to send on WhatsApp — our specialist
            also has your callback number ({phone.trim()}).
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
            <a
              href={submittedUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                background: '#25D366',
                color: '#111110',
                fontFamily: 'var(--font-mono, monospace)',
                fontSize: '0.78rem',
                fontWeight: 800,
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                padding: '13px 22px',
                textDecoration: 'none',
              }}
            >
              OPEN WHATSAPP CHAT →
            </a>
            <button
              type="button"
              onClick={() => setSubmittedUrl('')}
              style={{
                background: 'transparent',
                border: palette.resetBorder,
                color: palette.resetText,
                fontFamily: 'var(--font-mono, monospace)',
                fontSize: '0.75rem',
                fontWeight: 700,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                padding: '12px 18px',
                cursor: 'pointer',
              }}
            >
              Edit Details
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(210px, 100%), 1fr))',
              gap: '14px',
            }}
          >
            <div>
              <label htmlFor={`${uid}-name`} style={labelStyle}>
                Full Name *
              </label>
              <input
                id={`${uid}-name`}
                type="text"
                required
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                style={fieldStyle}
              />
            </div>

            <div>
              <label htmlFor={`${uid}-phone`} style={labelStyle}>
                Mobile / WhatsApp Number *
              </label>
              <input
                id={`${uid}-phone`}
                type="tel"
                required
                autoComplete="tel"
                inputMode="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g., +91 98765 43210"
                style={fieldStyle}
              />
            </div>

            <div>
              <label htmlFor={`${uid}-city`} style={labelStyle}>
                City / Pincode
              </label>
              <input
                id={`${uid}-city`}
                type="text"
                value={cityPincode}
                onChange={(e) => setCityPincode(e.target.value)}
                placeholder="e.g., Pune 411001"
                style={fieldStyle}
              />
            </div>

            <div>
              <label htmlFor={`${uid}-level`} style={labelStyle}>
                Playing Level
              </label>
              <select
                id={`${uid}-level`}
                value={playingLevel}
                onChange={(e) => setPlayingLevel(e.target.value)}
                style={fieldStyle}
              >
                {PLAYING_LEVELS.map((level) => (
                  <option key={level} value={level}>
                    {level}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor={`${uid}-budget`} style={labelStyle}>
                Budget (INR)
              </label>
              <select
                id={`${uid}-budget`}
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                style={fieldStyle}
              >
                {BUDGET_RANGES.map((range) => (
                  <option key={range} value={range}>
                    {range}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ gridColumn: '1 / -1' }}>
              <label htmlFor={`${uid}-looking`} style={labelStyle}>
                What are you looking for?
              </label>
              <input
                id={`${uid}-looking`}
                type="text"
                value={lookingFor}
                onChange={(e) => setLookingFor(e.target.value)}
                placeholder="e.g., Blade, Rubber, Ready Bat, Bulk Balls"
                style={fieldStyle}
              />
            </div>
          </div>

          {error && (
            <p
              role="alert"
              style={{
                margin: '12px 0 0 0',
                fontSize: '0.86rem',
                fontWeight: 600,
                color: '#ff6b4a',
              }}
            >
              {error}
            </p>
          )}

          <div
            style={{
              marginTop: '18px',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
            }}
          >
            <button
              type="submit"
              style={{
                width: '100%',
                maxWidth: '100%',
                boxSizing: 'border-box',
                background: '#c9561e',
                color: '#ffffff',
                border: 'none',
                padding: '13px 16px',
                fontFamily: 'var(--font-mono, monospace)',
                fontSize: '0.78rem',
                fontWeight: 800,
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                cursor: 'pointer',
                lineHeight: 1.35,
                textAlign: 'center',
              }}
            >
              GET RECOMMENDATION ON WHATSAPP →
            </button>
            <span
              style={{
                fontSize: '0.78rem',
                color: palette.muted,
              }}
            >
              Instant reply · 100% genuine gear · Pan-India delivery
            </span>
          </div>
        </form>
      )}
    </section>
  );
}

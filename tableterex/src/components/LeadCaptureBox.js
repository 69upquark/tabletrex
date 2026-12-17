'use client';

import { useId, useState } from 'react';
import { WHATSAPP_PHONE } from '@/utils/whatsapp';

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

export default function LeadCaptureBox({
  variant = 'light',
  contextTitle = '',
}) {
  const uid = useId();
  const isDark = variant === 'dark';

  const [name, setName] = useState('');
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

  const buildWhatsAppLeadUrl = () => {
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
      `📍 *City / Pincode:* ${cityPincode.trim() || 'Not specified'}`,
      `🏓 *Playing Level:* ${playingLevel}`,
      `💰 *Budget (INR):* ${budget}`,
      `🎯 *Looking For:* ${lookingFor.trim() || 'Expert setup recommendation'}`,
      '',
      `📄 *Page:* ${pageTitle}`,
      `🔗 *URL:* ${pageUrl}`,
    ].join('\n');

    return `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(message)}`;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter your name so our gear specialist can reply.');
      return;
    }

    setError('');
    const waUrl = buildWhatsAppLeadUrl();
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
            fontSize: '0.7rem',
            fontWeight: 700,
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            padding: '4px 10px',
            background: palette.badgeBg,
            color: palette.badgeText,
            marginBottom: '10px',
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
            ✓ Your inquiry is ready! WhatsApp has been opened with your equipment brief.
          </p>
          <p
            style={{
              margin: '0 0 16px 0',
              fontSize: '0.88rem',
              color: palette.muted,
              lineHeight: 1.5,
            }}
          >
            If your browser blocked the popup tab, click the direct button below to send your
            details on WhatsApp:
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
              gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
              gap: '14px',
            }}
          >
            <div>
              <label htmlFor={`${uid}-name`} style={labelStyle}>
                Name *
              </label>
              <input
                id={`${uid}-name`}
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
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
                background: '#c9561e',
                color: '#ffffff',
                border: 'none',
                padding: '14px 26px',
                fontFamily: 'var(--font-mono, monospace)',
                fontSize: '0.8rem',
                fontWeight: 800,
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
                cursor: 'pointer',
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

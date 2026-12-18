'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { trackEvent } from '@/utils/analytics';

const LANDING_PAGES = [
  { path: '/builder', label: 'Custom Bat Builder & Quiz (/builder)' },
  { path: '/deals', label: 'Pro Deals & Savings (/deals)' },
  { path: '/price-list', label: 'Complete Price List (/price-list)' },
  { path: '/academy', label: 'Academy Bulk Desk (/academy)' },
];

const SITE_ORIGIN = 'https://tabletrex.in';

function sanitizeRefSlug(rawValue) {
  return String(rawValue || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9_-]/g, '')
    .replace(/-{2,}/g, '-')
    .replace(/^[-_]+|[-_]+$/g, '')
    .slice(0, 40);
}

export default function ReferralGenerator({ compact = false }) {
  const [rawTag, setRawTag] = useState('');
  const [targetPath, setTargetPath] = useState('/builder');
  const [copied, setCopied] = useState(false);
  const [validationError, setValidationError] = useState('');
  const inputRef = useRef(null);
  const copyTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const sanitizedRef = useMemo(() => sanitizeRefSlug(rawTag), [rawTag]);
  const effectiveRef = sanitizedRef || 'rahul-pune';

  const generatedUrl = useMemo(() => {
    const safePath = LANDING_PAGES.some((p) => p.path === targetPath)
      ? targetPath
      : '/builder';
    return `${SITE_ORIGIN}${safePath}?ref=${encodeURIComponent(effectiveRef)}`;
  }, [effectiveRef, targetPath]);

  const ensureValidTag = () => {
    if (!sanitizedRef || sanitizedRef.length < 2) {
      setValidationError('Enter at least 2 letters or numbers (e.g., rahul-pune or pune-club).');
      if (inputRef.current) {
        inputRef.current.focus();
      }
      return false;
    }
    setValidationError('');
    return true;
  };

  const handleCopyLink = async () => {
    if (!ensureValidTag()) return;

    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(generatedUrl);
      } else if (typeof document !== 'undefined') {
        const tempInput = document.createElement('input');
        tempInput.value = generatedUrl;
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand('copy');
        document.body.removeChild(tempInput);
      }

      setCopied(true);
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = setTimeout(() => {
        setCopied(false);
      }, 2400);

      trackEvent('generate_lead', {
        method: 'referral_link_created',
        ref: sanitizedRef,
        landing_path: targetPath,
      });
    } catch {
      setCopied(false);
    }
  };

  const handleShareWhatsApp = () => {
    if (!ensureValidTag()) return;

    trackEvent('generate_lead', {
      method: 'referral_link_created',
      ref: sanitizedRef,
      landing_path: targetPath,
    });

    const selectedLanding =
      LANDING_PAGES.find((p) => p.path === targetPath)?.label.split(' (')[0] ||
      'TableTrex Store';

    const message = `Hey! Check out TableTrex India (${selectedLanding}) using my club/coach referral link:\n\n${generatedUrl}\n\nEvery custom 3-piece bat gets Free VOC-Free Workshop Assembly + Free Branded Edge Tape + ₹0 Insured Pan-India Express Shipping!`;
    const waHref = `https://wa.me/?text=${encodeURIComponent(message)}`;

    if (typeof window !== 'undefined') {
      window.open(waHref, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <section
      className={`ttx-ref-card ${compact ? 'is-compact' : ''}`}
      aria-label="Coach and Player Referral Link Generator"
    >
      <style>{`
        .ttx-ref-card {
          background: #111110;
          color: #f5f0e6;
          border: 1px solid rgba(255, 255, 255, 0.12);
          border-radius: 12px;
          padding: 28px 28px;
          box-shadow: 0 12px 30px rgba(17, 17, 16, 0.12);
        }
        .ttx-ref-card.is-compact {
          padding: 18px 18px;
          border-radius: 10px;
        }
        .ttx-ref-head {
          display: flex;
          flex-wrap: wrap;
          align-items: flex-start;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 18px;
        }
        .ttx-ref-eyebrow {
          display: inline-block;
          font-size: 0.7rem;
          font-weight: 800;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: #e06830;
          margin-bottom: 6px;
        }
        .ttx-ref-title {
          font-family: var(--font-display, 'Bebas Neue', sans-serif);
          font-size: clamp(1.45rem, 2.6vw, 2.15rem);
          line-height: 1.02;
          letter-spacing: 0.03em;
          color: #ffffff;
          margin: 0 0 8px;
        }
        .ttx-ref-card.is-compact .ttx-ref-title {
          font-size: 1.35rem;
        }
        .ttx-ref-desc {
          margin: 0;
          font-size: 0.88rem;
          line-height: 1.55;
          color: rgba(245, 240, 230, 0.84);
          max-width: 760px;
        }
        .ttx-ref-badge {
          background: rgba(224, 104, 48, 0.16);
          border: 1px solid rgba(224, 104, 48, 0.45);
          color: #ffb18b;
          padding: 6px 11px;
          border-radius: 999px;
          font-size: 0.68rem;
          font-weight: 800;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          white-space: nowrap;
        }
        .ttx-ref-grid {
          display: grid;
          grid-template-columns: 1.15fr 1fr;
          gap: 14px;
          margin-bottom: 14px;
        }
        .ttx-ref-card.is-compact .ttx-ref-grid {
          grid-template-columns: 1fr;
          gap: 10px;
        }
        .ttx-ref-field label {
          display: block;
          font-size: 0.72rem;
          font-weight: 800;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: rgba(245, 240, 230, 0.76);
          margin-bottom: 6px;
        }
        .ttx-ref-input,
        .ttx-ref-select {
          width: 100%;
          box-sizing: border-box;
          background: #1c1b19;
          color: #ffffff;
          border: 1px solid rgba(255, 255, 255, 0.2);
          border-radius: 7px;
          padding: 11px 13px;
          font-size: 0.9rem;
          font-weight: 600;
          outline: none;
          transition: border-color 0.2s ease;
        }
        .ttx-ref-input:focus,
        .ttx-ref-select:focus {
          border-color: #e06830;
        }
        .ttx-ref-input::placeholder {
          color: rgba(245, 240, 230, 0.42);
          font-weight: 500;
        }
        .ttx-ref-slug-note {
          margin-top: 5px;
          font-size: 0.74rem;
          color: rgba(245, 240, 230, 0.65);
        }
        .ttx-ref-slug-note code {
          color: #ffb18b;
          font-weight: 700;
        }
        .ttx-ref-output-row {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          background: rgba(255, 255, 255, 0.06);
          border: 1px dashed rgba(255, 255, 255, 0.24);
          border-radius: 8px;
          padding: 12px 14px;
          margin-bottom: 12px;
        }
        .ttx-ref-url {
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          font-size: 0.84rem;
          color: #f5f0e6;
          word-break: break-all;
          flex: 1 1 260px;
        }
        .ttx-ref-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }
        .ttx-ref-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          padding: 10px 15px;
          border-radius: 6px;
          border: none;
          font-size: 0.74rem;
          font-weight: 800;
          letter-spacing: 0.07em;
          text-transform: uppercase;
          cursor: pointer;
          transition: transform 0.15s ease, background 0.2s ease;
        }
        .ttx-ref-btn:active {
          transform: translateY(1px);
        }
        .ttx-ref-btn-copy {
          background: #c85a32;
          color: #ffffff;
        }
        .ttx-ref-btn-copy.is-copied {
          background: #1b8a4b;
        }
        .ttx-ref-btn-wa {
          background: #25d366;
          color: #0b2413;
        }
        .ttx-ref-error {
          margin: 0 0 10px;
          font-size: 0.8rem;
          font-weight: 700;
          color: #ff9c7a;
        }
        .ttx-ref-footnote {
          margin: 0;
          font-size: 0.78rem;
          line-height: 1.5;
          color: rgba(245, 240, 230, 0.72);
        }
        @media (max-width: 720px) {
          .ttx-ref-card {
            padding: 20px 16px;
          }
          .ttx-ref-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <div className="ttx-ref-head">
        <div>
          <span className="ttx-ref-eyebrow">
            [ COACH, CAPTAIN &amp; CLUB PARTNER LINK GENERATOR ]
          </span>
          <h2 className="ttx-ref-title">
            Share Your Club Referral Link &amp; Track Teammate Orders
          </h2>
          <p className="ttx-ref-desc">
            Create a custom TableTrex referral URL for your academy squad, college team, or
            league group. Teammates &amp; buyers receive{' '}
            <strong>Free Branded Edge Tape + Free VOC-Free Workshop Assembly</strong> plus{' '}
            <strong>₹0 Insured Pan-India Shipping</strong>, while every referred visit and
            order appears in TableTrex&apos;s live attribution telemetry.
          </p>
        </div>
        {!compact && (
          <span className="ttx-ref-badge">Live Telemetry · ?ref= Attribution</span>
        )}
      </div>

      <div className="ttx-ref-grid">
        <div className="ttx-ref-field">
          <label htmlFor="ttx-ref-tag-input">Your Name or Club Tag</label>
          <input
            ref={inputRef}
            id="ttx-ref-tag-input"
            type="text"
            className="ttx-ref-input"
            value={rawTag}
            onChange={(e) => {
              setRawTag(e.target.value);
              if (validationError) setValidationError('');
            }}
            placeholder="e.g. rahul-pune or deccan-tt"
            maxLength={48}
            autoComplete="off"
          />
          <div className="ttx-ref-slug-note">
            Sanitized slug:{' '}
            <code>{sanitizedRef || 'rahul-pune (preview)'}</code>
          </div>
        </div>

        <div className="ttx-ref-field">
          <label htmlFor="ttx-ref-landing-select">Target Landing Page</label>
          <select
            id="ttx-ref-landing-select"
            className="ttx-ref-select"
            value={targetPath}
            onChange={(e) => setTargetPath(e.target.value)}
          >
            {LANDING_PAGES.map((page) => (
              <option key={page.path} value={page.path}>
                {page.label}
              </option>
            ))}
          </select>
          <div className="ttx-ref-slug-note">
            Tip: Use <strong>/builder</strong> for custom bats or <strong>/academy</strong> for
            bulk club orders.
          </div>
        </div>
      </div>

      {validationError && (
        <p className="ttx-ref-error" role="alert">
          {validationError}
        </p>
      )}

      <div className="ttx-ref-output-row">
        <span className="ttx-ref-url" aria-live="polite">
          {generatedUrl}
        </span>

        <div className="ttx-ref-actions">
          <button
            type="button"
            onClick={handleCopyLink}
            className={`ttx-ref-btn ttx-ref-btn-copy ${copied ? 'is-copied' : ''}`}
          >
            {copied ? '✓ Link Copied' : 'Copy Link'}
          </button>
          <button
            type="button"
            onClick={handleShareWhatsApp}
            className="ttx-ref-btn ttx-ref-btn-wa"
          >
            Share on WhatsApp
          </button>
        </div>
      </div>

      <p className="ttx-ref-footnote">
        No signup required: links preserve first-touch &amp; last-touch attribution
        automatically across checkout, WhatsApp orders, and Pune workshop assembly notes.
      </p>
    </section>
  );
}

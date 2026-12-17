'use client';
import Link from 'next/link';
import { useState } from 'react';
import { WHATSAPP_PHONE } from '@/utils/whatsapp';

const NAV_LINKS = [
  { label: 'Home', href: '/' },
  { label: 'About', href: '/about' },
  { label: 'Blog', href: '/blog' },
  { label: 'Store', href: '/products' },
  { label: 'Brands', href: '/#shop-by-brand' },
];
const SOCIAL_LINKS = [
  { label: 'INSTAGRAM', href: 'https://instagram.com' },
  { label: 'WHATSAPP', href: `https://wa.me/${WHATSAPP_PHONE}` },
  { label: 'YOUTUBE', href: 'https://youtube.com' },
];
const COLLECTION_LINKS = [
  { label: 'TT Rackets Best Price', href: '/collections/table-tennis-rackets-best-price-india' },
  { label: 'Rackets Under ₹2,000', href: '/collections/table-tennis-rackets-under-2000-india' },
  { label: 'Pro Rubbers India', href: '/collections/table-tennis-rubbers-india' },
  { label: 'Carbon & Wood Blades', href: '/collections/table-tennis-blades-india' },
  { label: '3-Star ITTF Balls', href: '/collections/table-tennis-balls-3-star-india' },
  { label: 'Butterfly India', href: '/collections/butterfly-table-tennis-india' },
  { label: 'Donic India', href: '/collections/donic-table-tennis-india' },
  { label: 'Nittaku India', href: '/collections/nittaku-table-tennis-india' },
  { label: 'Tibhar India', href: '/collections/tibhar-table-tennis-india' },
];
const POLICY_LINKS = [
  { label: 'Return Policy', href: '/return-policy' },
  { label: 'Shipping Policy', href: '/shipping-policy' },
  { label: 'Privacy Policy', href: '/privacy-policy' },
  { label: 'Terms of Service', href: '/terms' },
];

export default function Footer() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (email) { setSent(true); setEmail(''); }
  };

  return (
    <footer className="footer" id="footer">
      <div className="footer-inner">
        {/* Brand */}
        <div className="footer-brand">
          <span className="footer-logo">TABLE<span>TEREX</span></span>
          <p className="footer-tagline">
            INDIA&apos;S PREMIUM TABLE TENNIS EQUIPMENT STORE.<br />
            PRECISION. SPEED. CONTROL.
          </p>
          <div className="footer-socials">
            {SOCIAL_LINKS.map((s) => (
              <a
                key={s.label}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                className="footer-social-link"
                id={`footer-social-${s.label.toLowerCase()}`}
              >
                {s.label}
              </a>
            ))}
          </div>
        </div>

        {/* Nav */}
        <div>
          <span className="footer-col-title">[ NAVIGATE ]</span>
          <ul className="footer-links">
            {NAV_LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href}>{l.label}</Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Info */}
        <div>
          <span className="footer-col-title">[ CONTACT ]</span>
          <ul className="footer-links">
            <li><a href="mailto:hello@tabletrex.in">hello@tabletrex.in</a></li>
            <li><a href={`https://wa.me/${WHATSAPP_PHONE}`}>+91 72498 21567</a></li>
            <li><span>Pune, Maharashtra · Pan-India Dispatch</span></li>
          </ul>
        </div>

        {/* Newsletter */}
        <div className="footer-newsletter">
          <span className="footer-col-title">[ NEWSLETTER ]</span>
          <p className="footer-newsletter-desc">
            SIGN UP FOR NEW ARRIVALS,<br />
            EXCLUSIVE DEALS &amp; PRO TIPS.
          </p>
          {sent ? (
            <p style={{
              fontFamily: 'var(--font-mono)', fontSize: '0.65rem',
              letterSpacing: '0.1em', color: 'var(--orange)', textTransform: 'uppercase'
            }}>
              ✓ YOU&apos;RE SUBSCRIBED!
            </p>
          ) : (
            <form
              className="footer-newsletter-form"
              onSubmit={handleSubscribe}
              id="newsletter-form"
              suppressHydrationWarning
            >
              <input
                type="email"
                className="footer-newsletter-input"
                placeholder="YOUR EMAIL"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                id="newsletter-email-input"
                autoComplete="off"
                data-lpignore="true"
                suppressHydrationWarning
              />
              <button
                type="submit"
                className="footer-newsletter-btn"
                id="newsletter-submit-btn"
                aria-label="Subscribe"
                suppressHydrationWarning
              >
                →
              </button>
            </form>
          )}
        </div>
      </div>

      {/* SEO Category & Brand Collections Strip */}
      <div
        style={{
          maxWidth: '1320px',
          margin: '28px auto 0',
          padding: '18px 24px 0',
          borderTop: '1px solid rgba(255,255,255,0.08)',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '10px 18px',
        }}
      >
        <span className="footer-col-title" style={{ marginBottom: 0 }}>[ COLLECTIONS ]</span>
        {COLLECTION_LINKS.map((col) => (
          <Link
            key={col.href}
            href={col.href}
            style={{
              fontSize: '0.72rem',
              letterSpacing: '0.06em',
              color: 'rgba(245,240,232,0.72)',
              textDecoration: 'none',
              textTransform: 'uppercase',
            }}
          >
            {col.label}
          </Link>
        ))}
      </div>

      {/* Store Policies Strip */}
      <div
        style={{
          maxWidth: '1320px',
          margin: '18px auto 0',
          padding: '16px 24px 0',
          borderTop: '1px solid rgba(255,255,255,0.08)',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '10px 18px',
        }}
      >
        <span className="footer-col-title" style={{ marginBottom: 0 }}>[ POLICIES ]</span>
        {POLICY_LINKS.map((policy) => (
          <Link
            key={policy.href}
            href={policy.href}
            style={{
              fontSize: '0.72rem',
              letterSpacing: '0.06em',
              color: 'rgba(245,240,232,0.72)',
              textDecoration: 'none',
              textTransform: 'uppercase',
            }}
          >
            {policy.label}
          </Link>
        ))}
      </div>

      {/* Bottom */}
      <div className="footer-bottom">
        <span className="footer-copy">© TABLETREX 2026 — ALL RIGHTS RESERVED</span>
        <span className="footer-copy">BUILT FOR CHAMPIONS</span>
      </div>

      {/* Watermark */}
      <div className="footer-watermark" aria-hidden="true">TABLETEREX</div>
    </footer>
  );
}

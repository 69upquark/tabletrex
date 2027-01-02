'use client';
import Link from 'next/link';
import { useState } from 'react';
import { WHATSAPP_PHONE } from '@/utils/whatsapp';
import { getAttribution, trackEvent } from '@/utils/analytics';

const NEWSLETTER_STORAGE_KEY = 'tabletrex_newsletter_v1';

const NAV_LINKS = [
  { label: 'Home', href: '/' },
  { label: 'Store', href: '/products' },
  { label: 'Price List', href: '/price-list' },
  { label: 'Weight Tool', href: '/tools' },
  { label: 'Compare Gear', href: '/compare' },
  { label: 'Pro Deals', href: '/deals' },
  { label: 'Blog', href: '/blog' },
  { label: 'About', href: '/about' },
  { label: 'Contact', href: '/contact' },
  { label: 'Brands', href: '/#shop-by-brand' },
];
const CITY_HUB_LINKS = [
  { label: 'Authenticity Check', href: '/authenticity' },
  { label: 'Pune', href: '/india/pune' },
  { label: 'Mumbai', href: '/india/mumbai' },
  { label: 'Bengaluru', href: '/india/bangalore' },
  { label: 'Delhi NCR', href: '/india/delhi' },
  { label: 'Chennai', href: '/india/chennai' },
  { label: 'Hyderabad', href: '/india/hyderabad' },
  { label: 'Kolkata', href: '/india/kolkata' },
  { label: 'Ahmedabad', href: '/india/ahmedabad' },
  { label: 'Chandigarh', href: '/india/chandigarh' },
  { label: 'Nagpur', href: '/india/nagpur' },
  { label: 'Jaipur', href: '/india/jaipur' },
  { label: 'Surat', href: '/india/surat' },
  { label: 'Guwahati', href: '/india/guwahati' },
  { label: 'Shillong', href: '/india/shillong' },
  { label: 'Aizawl', href: '/india/aizawl' },
  { label: 'Imphal', href: '/india/imphal' },
  { label: 'Agartala', href: '/india/agartala' },
  { label: 'Kochi', href: '/india/kochi' },
  { label: 'Lucknow', href: '/india/lucknow' },
  { label: 'Indore', href: '/india/indore' },
  { label: 'Academy Bulk', href: '/academy' },
];
const QUICK_ACTION_LINKS = [
  {
    id: 'whatsapp-concierge',
    label: 'WhatsApp Concierge',
    href: `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(
      'Hi TableTrex! 👋 I need help choosing table tennis equipment.'
    )}`,
    external: true,
  },
  { id: 'custom-bat-builder', label: 'Bat Builder', href: '/builder', external: false },
];
const COLLECTION_LINKS = [
  { label: 'TT Rackets India', href: '/collections/table-tennis-rackets-best-price-india' },
  { label: 'Bats Under ₹1,000', href: '/collections/table-tennis-rackets-under-1000-india' },
  { label: 'Bats Under ₹2,000', href: '/collections/table-tennis-rackets-under-2000-india' },
  { label: 'Bats Under ₹5,000', href: '/collections/table-tennis-rackets-under-5000-india' },
  { label: 'Blades Under ₹5,000', href: '/collections/table-tennis-blades-under-5000-india' },
  { label: 'Pro Rubbers India', href: '/collections/table-tennis-rubbers-india' },
  { label: 'Carbon & Wood Blades', href: '/collections/table-tennis-blades-india' },
  { label: 'Pips & Anti-Spin', href: '/collections/long-pips-short-pips-anti-spin-rubbers-india' },
  { label: '3-Star ITTF Balls', href: '/collections/table-tennis-balls-3-star-india' },
  { label: 'Butterfly India', href: '/collections/butterfly-table-tennis-india' },
  { label: 'Nittaku India', href: '/collections/nittaku-table-tennis-india' },
  { label: 'Yasaka India', href: '/collections/yasaka-table-tennis-india' },
  { label: 'XIOM India', href: '/collections/xiom-table-tennis-india' },
  { label: 'DHS India', href: '/collections/dhs-table-tennis-india' },
];
const POLICY_LINKS = [
  { label: 'Return Policy', href: '/return-policy' },
  { label: 'Shipping Policy', href: '/shipping-policy' },
  { label: 'Privacy Policy', href: '/privacy-policy' },
  { label: 'Terms of Service', href: '/terms' },
];

const contactMetaStyle = {
  fontFamily: 'var(--font-mono)',
  fontSize: '0.7rem',
  letterSpacing: '0.08em',
  color: 'rgba(232, 224, 208, 0.6)',
  textTransform: 'uppercase',
  lineHeight: 1.5,
  display: 'inline-block',
};

const VIP_WHATSAPP_URL = `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(
  'Hi TableTrex! 👋 Please add me to TableTrex VIP Deals & New Arrivals on WhatsApp.'
)}`;

export default function Footer() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubscribe = (e) => {
    e.preventDefault();
    const trimmedEmail = email.trim().toLowerCase();
    const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail);

    if (!isValidEmail) {
      setError('Please enter a valid email address.');
      return;
    }

    setError('');
    const attribution = typeof window !== 'undefined' ? getAttribution() : null;
    const payload = {
      type: 'newsletter',
      email: trimmedEmail,
      attribution,
      pageUrl: typeof window !== 'undefined' ? window.location.href : 'https://tabletrex.in',
      subscribedAt: new Date().toISOString(),
    };

    if (typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem(NEWSLETTER_STORAGE_KEY);
        const existing = raw ? JSON.parse(raw) : [];
        const list = Array.isArray(existing) ? existing : [];
        const filtered = list.filter((entry) => entry?.email !== trimmedEmail);
        const updated = [payload, ...filtered].slice(0, 50);
        window.localStorage.setItem(NEWSLETTER_STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // Ignore storage quota or privacy mode errors
      }
    }

    const endpoint = process.env.NEXT_PUBLIC_LEAD_ENDPOINT;
    if (endpoint) {
      fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        keepalive: true,
      }).catch(() => {});
    }

    trackEvent('generate_lead', { method: 'newsletter' });
    setSent(true);
    setEmail('');
  };

  return (
    <footer className="footer" id="footer">
      <div className="footer-inner">
        {/* Brand */}
        <div className="footer-brand">
          <span className="footer-logo">TABLE<span>TREX</span></span>
          <div className="footer-socials" style={{ flexWrap: 'wrap', gap: '10px', marginTop: '14px' }}>
            {QUICK_ACTION_LINKS.map((item) =>
              item.external ? (
                <a
                  key={item.id}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="footer-social-link"
                  id={`footer-link-${item.id}`}
                >
                  {item.label}
                </a>
              ) : (
                <Link
                  key={item.id}
                  href={item.href}
                  className="footer-social-link"
                  id={`footer-link-${item.id}`}
                >
                  {item.label}
                </Link>
              )
            )}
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
            <li>
              <a href={`tel:+${WHATSAPP_PHONE}`}>
                Call: +91 72498 21567
              </a>
            </li>
            <li>
              <a href={`https://wa.me/${WHATSAPP_PHONE}`} target="_blank" rel="noopener noreferrer">
                WhatsApp Enquiry
              </a>
            </li>
            <li>
              <a href="https://www.youtube.com/@MrTabletrex" target="_blank" rel="noopener noreferrer">
                YouTube (@MrTabletrex)
              </a>
            </li>
            <li>
              <a href="https://www.instagram.com/mrtabletrex/" target="_blank" rel="noopener noreferrer">
                Instagram (@mrtabletrex)
              </a>
            </li>
            <li>
              <a href="https://x.com/MrTableTrex" target="_blank" rel="noopener noreferrer">
                X / Twitter (@MrTableTrex)
              </a>
            </li>
            <li>
              <a href="https://www.reddit.com/user/MrTableTrex/" target="_blank" rel="noopener noreferrer">
                Reddit (u/MrTableTrex)
              </a>
            </li>
            <li><Link href="/track">Track Your Order</Link></li>
            <li><Link href="/review">Buyer Reviews</Link></li>
            <li><Link href="/contact">Pune Workshop &amp; Support</Link></li>
            <li><span style={contactMetaStyle}>Pune, MH · Mon–Sat 10 AM–8 PM · GST Invoice</span></li>
          </ul>
        </div>

        {/* Newsletter */}
        <div className="footer-newsletter">
          <span className="footer-col-title">[ NEWSLETTER ]</span>
          <p className="footer-newsletter-desc">
            New drops &amp; setup guides.
          </p>
          {sent ? (
            <div role="status" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <p
                style={{
                  margin: 0,
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.68rem',
                  letterSpacing: '0.08em',
                  color: 'var(--orange)',
                  textTransform: 'uppercase',
                  lineHeight: 1.5,
                }}
              >
                ✓ YOU&apos;RE SUBSCRIBED! CHECK YOUR INBOX FOR DROPS &amp; PRO TIPS.
              </p>
              <a
                href={VIP_WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  background: '#25D366',
                  color: '#111110',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.68rem',
                  fontWeight: 800,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  padding: '10px 14px',
                  textDecoration: 'none',
                  width: 'fit-content',
                }}
              >
                Join VIP Deals on WhatsApp →
              </a>
            </div>
          ) : (
            <form
              className="footer-newsletter-form"
              onSubmit={handleSubscribe}
              id="newsletter-form"
              noValidate
              suppressHydrationWarning
            >
              <input
                type="email"
                className="footer-newsletter-input"
                placeholder="YOUR EMAIL"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError('');
                }}
                required
                id="newsletter-email-input"
                aria-label="Email address for newsletter"
                autoComplete="email"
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
          {error && !sent && (
            <p
              role="alert"
              style={{
                margin: '8px 0 0',
                fontFamily: 'var(--font-mono)',
                fontSize: '0.65rem',
                letterSpacing: '0.06em',
                color: '#ff6b4a',
              }}
            >
              {error}
            </p>
          )}
        </div>
      </div>

      {/* SEO Category & Brand Collections Strip */}
      <div className="footer-seo-strip">
        <span className="footer-col-title" style={{ marginBottom: 0, flexShrink: 0 }}>[ COLLECTIONS ]</span>
        <div className="footer-seo-links">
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
      </div>

      {/* Pro Discovery Hubs & Top Cities Strip */}
      <div className="footer-seo-strip">
        <span className="footer-col-title" style={{ marginBottom: 0, flexShrink: 0 }}>[ CITIES &amp; GUIDES ]</span>
        <div className="footer-seo-links">
          {CITY_HUB_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              style={{
                fontSize: '0.72rem',
                letterSpacing: '0.06em',
                color: 'rgba(245,240,232,0.72)',
                textDecoration: 'none',
                textTransform: 'uppercase',
              }}
            >
              {item.label}
            </Link>
          ))}
        </div>
      </div>

      {/* Store Policies Strip */}
      <div className="footer-seo-strip">
        <span className="footer-col-title" style={{ marginBottom: 0, flexShrink: 0 }}>[ POLICIES ]</span>
        <div className="footer-seo-links">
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
      </div>

      {/* Bottom */}
      <div className="footer-bottom" style={{ flexWrap: 'wrap', gap: '12px' }}>
        <span className="footer-copy">© TABLETREX INDIA 2026 · PUNE, MAHARASHTRA</span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.66rem', letterSpacing: '0.08em', color: 'rgba(232, 224, 208, 0.58)' }}>
          GST TAX INVOICES · UPI / CARDS / NETBANKING · INSURED PAN-INDIA DISPATCH
        </span>
      </div>

      {/* Watermark */}
      <div className="footer-watermark" aria-hidden="true">TABLETREX</div>
    </footer>
  );
}

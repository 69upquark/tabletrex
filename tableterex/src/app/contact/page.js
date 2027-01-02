import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import {
  SITE_NAME,
  SITE_URL,
  STORE_EMAIL,
  STORE_PHONE,
  DEFAULT_OG_IMAGE,
  absoluteUrl,
  buildBreadcrumbListNode,
  serializeJsonLd,
} from '@/utils/seo';
import { WHATSAPP_PHONE } from '@/utils/whatsapp';

export const metadata = {
  title: 'Contact & Pune Workshop Support',
  description:
    'Contact TableTrex India (tabletrex.in) in Pune, Maharashtra for order tracking, pre-dispatch hologram photos, custom racket assembly, GST tax invoices, and academy bulk quotes.',
  alternates: { canonical: '/contact' },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    siteName: SITE_NAME,
    url: absoluteUrl('/contact'),
    title: 'Contact TableTrex India | Pune Workshop & Support',
    description:
      'Direct phone (+91 72498 21567), email (hello@tabletrex.in), WhatsApp support (<20 min SLA), and GST invoice desk in Pune, Maharashtra.',
    images: [{ url: DEFAULT_OG_IMAGE, width: 1200, height: 630, alt: 'Contact TableTrex India' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Contact TableTrex India | Pune Workshop & Support',
    description: 'Pune workshop support, WhatsApp hologram proof & GST tax invoices at TableTrex India.',
    images: [DEFAULT_OG_IMAGE],
  },
};

const pageUrl = absoluteUrl('/contact');

const contactJsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'ContactPage',
      '@id': `${pageUrl}#webpage`,
      url: pageUrl,
      name: 'Contact TableTrex India — Pune Workshop & Support',
      description:
        'Official contact and workshop verification page for TableTrex India (tabletrex.in) in Pune, Maharashtra.',
      inLanguage: 'en-IN',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      about: { '@id': `${SITE_URL}/#organization` },
      mainEntity: { '@id': `${SITE_URL}/#organization` },
    },
    buildBreadcrumbListNode([
      { name: 'Home', url: '/' },
      { name: 'Contact', url: '/contact' },
    ]),
  ],
};

export default function ContactPage() {
  const whatsappUrl = `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(
    'Hi TableTrex! I have a question regarding an order or equipment recommendation.'
  )}`;

  return (
    <div style={{ background: '#e7dfcf', color: '#111110', minHeight: '100vh' }}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(contactJsonLd) }}
      />
      <Navbar solid />

      <main style={{ maxWidth: '960px', margin: '0 auto', padding: '120px 24px 80px' }}>
        <nav aria-label="Breadcrumb" style={{ fontSize: '0.8rem', marginBottom: '16px', opacity: 0.78 }}>
          <Link href="/" style={{ color: '#111110', textDecoration: 'none' }}>Home</Link>
          <span> / Contact</span>
        </nav>

        <h1 style={{ fontFamily: "'Plus Jakarta Sans', var(--font-sans, sans-serif)", fontWeight: 800, letterSpacing: '-0.03em', fontSize: 'clamp(1.85rem, 4vw, 2.85rem)', margin: '0 0 12px', lineHeight: 1.12 }}>
          Contact TableTrex India
        </h1>
        <p style={{ fontSize: '0.96rem', opacity: 0.82, maxWidth: '720px', lineHeight: 1.65, marginBottom: '32px' }}>
          Reach our Pune, Maharashtra table tennis assembly workshop directly for pre-dispatch hologram photos, custom bat advice, order AWB tracking, GSTIN billing, and return requests.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '18px', marginBottom: '28px' }}>
          <section style={{ background: '#ffffff', padding: '24px', borderRadius: '14px', border: '1px solid rgba(17,17,16,0.1)' }}>
            <h2 style={{ fontSize: '1.08rem', margin: '0 0 10px' }}>Workshop &amp; Dispatch Desk</h2>
            <p style={{ margin: '0 0 8px', fontSize: '0.92rem', lineHeight: 1.6 }}>
              <strong>Business Name:</strong> TableTrex India<br />
              <strong>Dispatch Hub:</strong> Ghorpadi Peth, Pune, Maharashtra 411042, India<br />
              <strong>Store Model:</strong> Online specialist store &amp; dispatch hub (no walk-in retail counter)<br />
              <strong>Hours:</strong> Monday – Saturday, 10:00 AM – 8:00 PM IST
            </p>
            <p style={{ margin: 0, fontSize: '0.88rem', opacity: 0.8 }}>
              <strong>How Ordering Works:</strong> Submit an enquiry on the website or message WhatsApp (+91 72498 21567). We confirm live stock, send hologram proof photos, and share your UPI / Bank Transfer details and GST tax invoice before dispatch (flat ₹150 insured courier across India).
            </p>
          </section>

          <section style={{ background: '#ffffff', padding: '24px', borderRadius: '14px', border: '1px solid rgba(17,17,16,0.1)' }}>
            <h2 style={{ fontSize: '1.08rem', margin: '0 0 10px' }}>Direct Channels</h2>
            <p style={{ margin: '0 0 8px', fontSize: '0.92rem', lineHeight: 1.7 }}>
              <strong>Phone / WhatsApp:</strong>{' '}
              <a href={`tel:${STORE_PHONE}`} style={{ color: '#111110', fontWeight: 700 }}>
                +91 72498 21567
              </a>
              <br />
              <strong>Email:</strong>{' '}
              <a href={`mailto:${STORE_EMAIL}`} style={{ color: '#111110', fontWeight: 700 }}>
                {STORE_EMAIL}
              </a>
              <br />
              <strong>WhatsApp SLA:</strong> Under 20 minutes during workshop hours
            </p>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'inline-block',
                marginTop: '6px',
                background: '#25D366',
                color: '#111110',
                padding: '9px 16px',
                borderRadius: '999px',
                fontWeight: 700,
                fontSize: '0.84rem',
                textDecoration: 'none',
              }}
            >
              Message on WhatsApp →
            </a>
          </section>

          <section style={{ background: '#ffffff', padding: '24px', borderRadius: '14px', border: '1px solid rgba(17,17,16,0.1)' }}>
            <h2 style={{ fontSize: '1.08rem', margin: '0 0 10px' }}>Buyer Protections &amp; GST</h2>
            <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '0.9rem', lineHeight: 1.7 }}>
              <li>GST Tax Invoices (Retail &amp; B2B GSTIN)</li>
              <li>Unedited pre-dispatch hologram &amp; sealed packaging photos</li>
              <li>7-Day Return &amp; Exchange Policy</li>
              <li>Verified UPI, Cards &amp; NetBanking</li>
            </ul>
          </section>
        </div>

        <section style={{ background: '#EFE9DC', color: '#111110', padding: '22px 20px', borderRadius: '16px', border: '1px solid rgba(17,17,16,0.08)' }}>
          <h2 style={{ fontFamily: "'Plus Jakarta Sans', var(--font-sans, sans-serif)", fontWeight: 800, fontSize: '1.2rem', margin: '0 0 12px', color: '#111110' }}>
            Store Verification &amp; Policy Directory
          </h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            <Link href="/authenticity" style={{ background: '#FFFFFF', color: '#C9561E', fontWeight: 700, textDecoration: 'none', fontSize: '0.84rem', padding: '8px 14px', borderRadius: '999px', border: '1px solid rgba(17,17,16,0.12)' }}>Authenticity Guarantee →</Link>
            <Link href="/about" style={{ background: '#FFFFFF', color: '#111110', textDecoration: 'none', fontSize: '0.84rem', padding: '8px 14px', borderRadius: '999px', border: '1px solid rgba(17,17,16,0.12)' }}>About &amp; Workshop →</Link>
            <Link href="/shipping-policy" style={{ background: '#FFFFFF', color: '#111110', textDecoration: 'none', fontSize: '0.84rem', padding: '8px 14px', borderRadius: '999px', border: '1px solid rgba(17,17,16,0.12)' }}>Shipping Policy →</Link>
            <Link href="/return-policy" style={{ background: '#FFFFFF', color: '#111110', textDecoration: 'none', fontSize: '0.84rem', padding: '8px 14px', borderRadius: '999px', border: '1px solid rgba(17,17,16,0.12)' }}>7-Day Return Policy →</Link>
            <Link href="/privacy-policy" style={{ background: '#FFFFFF', color: '#111110', textDecoration: 'none', fontSize: '0.84rem', padding: '8px 14px', borderRadius: '999px', border: '1px solid rgba(17,17,16,0.12)' }}>Privacy Policy →</Link>
            <Link href="/terms" style={{ background: '#FFFFFF', color: '#111110', textDecoration: 'none', fontSize: '0.84rem', padding: '8px 14px', borderRadius: '999px', border: '1px solid rgba(17,17,16,0.12)' }}>Terms of Service →</Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

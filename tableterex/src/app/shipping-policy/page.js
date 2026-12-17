import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { SITE_NAME, SITE_URL, DEFAULT_OG_IMAGE, absoluteUrl } from '@/utils/seo';

export const metadata = {
  title: 'Shipping & Delivery Policy',
  description:
    'Free insured Pan-India express shipping details, dispatch timelines, custom racket assembly handling times, and order tracking at TableTrex India.',
  alternates: { canonical: '/shipping-policy' },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    siteName: SITE_NAME,
    url: absoluteUrl('/shipping-policy'),
    title: 'Shipping & Delivery Policy | TableTrex India',
    description:
      'Free Pan-India express shipping, 24-hour dispatch, and tracking across India at TableTrex.',
    images: [{ url: DEFAULT_OG_IMAGE, width: 1200, height: 630, alt: 'TableTrex Shipping Policy' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Shipping & Delivery Policy | TableTrex India',
    description: 'Free Pan-India express shipping & 24h dispatch at TableTrex India.',
    images: [DEFAULT_OG_IMAGE],
  },
};

export default function ShippingPolicyPage() {
  return (
    <div style={{ background: '#e7dfcf', color: '#111110', minHeight: '100vh' }}>
      <Navbar solid />
      <main style={{ maxWidth: '880px', margin: '0 auto', padding: '120px 24px 72px' }}>
        <nav aria-label="Breadcrumb" style={{ fontSize: '0.8rem', marginBottom: '16px', opacity: 0.75 }}>
          <Link href="/" style={{ color: '#111110', textDecoration: 'none' }}>Home</Link>
          <span> / Shipping Policy</span>
        </nav>

        <h1 style={{ fontFamily: 'Playfair Display, serif', fontSize: 'clamp(2rem, 4vw, 3rem)', margin: '0 0 12px', lineHeight: 1.15 }}>
          Shipping &amp; Delivery Policy
        </h1>
        <p style={{ fontSize: '0.86rem', opacity: 0.7, marginBottom: '32px' }}>
          Last updated: December 17, 2026 · Pan-India Dispatch from {SITE_URL}
        </p>

        <div style={{ display: 'grid', gap: '20px', lineHeight: 1.7, fontSize: '0.96rem' }}>
          <section style={{ background: '#ffffff', padding: '24px', borderRadius: '14px', border: '1px solid rgba(17,17,16,0.1)' }}>
            <h2 style={{ fontSize: '1.2rem', margin: '0 0 10px' }}>1. Shipping Rates</h2>
            <p style={{ margin: 0 }}>
              <strong>Free Insured Express Shipping (₹0)</strong> is included across India on catalog orders. Every parcel is packed in rigid crush-proof boxes with bubble cushioning to protect delicate blade plies and sponge corners.
            </p>
          </section>

          <section style={{ background: '#ffffff', padding: '24px', borderRadius: '14px', border: '1px solid rgba(17,17,16,0.1)' }}>
            <h2 style={{ fontSize: '1.2rem', margin: '0 0 10px' }}>2. Dispatch &amp; Assembly Time</h2>
            <p style={{ margin: 0 }}>
              In-stock gear dispatches within <strong>0–1 business day</strong> (same-day dispatch for orders confirmed before 2:00 PM IST, Mon–Sat). Custom blade + rubber orders requesting free VOC-free workshop assembly ship within 24 hours so latex adhesive cures evenly.
            </p>
          </section>

          <section style={{ background: '#ffffff', padding: '24px', borderRadius: '14px', border: '1px solid rgba(17,17,16,0.1)' }}>
            <h2 style={{ fontSize: '1.2rem', margin: '0 0 10px' }}>3. Delivery Timelines Across India</h2>
            <ul style={{ margin: 0, paddingLeft: '20px', display: 'grid', gap: '8px' }}>
              <li><strong>Metro Cities (Mumbai, Pune, Delhi NCR, Bengaluru, Hyderabad, Chennai, Kolkata):</strong> 2–3 business days.</li>
              <li><strong>Rest of India (Tier 2/3 &amp; Academy Locations):</strong> 3–5 business days via insured air/surface courier partners.</li>
            </ul>
          </section>

          <section style={{ background: '#ffffff', padding: '24px', borderRadius: '14px', border: '1px solid rgba(17,17,16,0.1)' }}>
            <h2 style={{ fontSize: '1.2rem', margin: '0 0 10px' }}>4. Tracking &amp; Support</h2>
            <p style={{ margin: 0 }}>
              Live courier AWB tracking links are shared directly on WhatsApp (<strong>+91 72498 21567</strong>) and email (<strong>hello@tabletrex.in</strong>) as soon as your package leaves our Pune dispatch desk.
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}

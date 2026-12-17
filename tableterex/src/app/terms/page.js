import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { SITE_NAME, SITE_URL, DEFAULT_OG_IMAGE, absoluteUrl } from '@/utils/seo';

export const metadata = {
  title: 'Terms of Service',
  description:
    'Terms of Service for TableTrex India (tabletrex.in) covering pricing in INR, product authenticity, custom assembly, and store orders.',
  alternates: { canonical: '/terms' },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    siteName: SITE_NAME,
    url: absoluteUrl('/terms'),
    title: 'Terms of Service | TableTrex India',
    description: 'Terms of Service and authenticity guarantee for TableTrex India.',
    images: [{ url: DEFAULT_OG_IMAGE, width: 1200, height: 630, alt: 'TableTrex Terms of Service' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Terms of Service | TableTrex India',
    description: 'Terms of Service for TableTrex India.',
    images: [DEFAULT_OG_IMAGE],
  },
};

export default function TermsPage() {
  return (
    <div style={{ background: '#e7dfcf', color: '#111110', minHeight: '100vh' }}>
      <Navbar solid />
      <main style={{ maxWidth: '880px', margin: '0 auto', padding: '120px 24px 72px' }}>
        <nav aria-label="Breadcrumb" style={{ fontSize: '0.8rem', marginBottom: '16px', opacity: 0.75 }}>
          <Link href="/" style={{ color: '#111110', textDecoration: 'none' }}>Home</Link>
          <span> / Terms of Service</span>
        </nav>

        <h1 style={{ fontFamily: 'Playfair Display, serif', fontSize: 'clamp(2rem, 4vw, 3rem)', margin: '0 0 12px', lineHeight: 1.15 }}>
          Terms of Service
        </h1>
        <p style={{ fontSize: '0.86rem', opacity: 0.7, marginBottom: '32px' }}>
          Last updated: December 17, 2026 · {SITE_URL}
        </p>

        <div style={{ display: 'grid', gap: '20px', lineHeight: 1.7, fontSize: '0.96rem' }}>
          <section style={{ background: '#ffffff', padding: '24px', borderRadius: '14px', border: '1px solid rgba(17,17,16,0.1)' }}>
            <h2 style={{ fontSize: '1.2rem', margin: '0 0 10px' }}>1. Genuine Equipment &amp; Pricing (INR)</h2>
            <p style={{ margin: 0 }}>
              All blades, rubbers, rackets, 3-star balls, and accessories listed on TableTrex are 100% authentic products sourced through official channels. Listed prices are in Indian Rupees (INR ₹) and inclusive of applicable GST unless stated otherwise.
            </p>
          </section>

          <section style={{ background: '#ffffff', padding: '24px', borderRadius: '14px', border: '1px solid rgba(17,17,16,0.1)' }}>
            <h2 style={{ fontSize: '1.2rem', margin: '0 0 10px' }}>2. Order Confirmation &amp; Availability</h2>
            <p style={{ margin: 0 }}>
              Orders initiated via the shopping bag or direct inquiry are confirmed once stock availability and delivery pincode are verified with you via WhatsApp (+91 72498 21567) or email (hello@tabletrex.in).
            </p>
          </section>

          <section style={{ background: '#ffffff', padding: '24px', borderRadius: '14px', border: '1px solid rgba(17,17,16,0.1)' }}>
            <h2 style={{ fontSize: '1.2rem', margin: '0 0 10px' }}>3. Governing Law &amp; Contact</h2>
            <p style={{ margin: 0 }}>
              All purchases and disputes are governed by the laws of India with jurisdiction in Pune, Maharashtra. Questions may be directed to <strong>hello@tabletrex.in</strong> or <strong>+91 72498 21567</strong>.
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}

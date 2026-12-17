import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { SITE_NAME, SITE_URL, DEFAULT_OG_IMAGE, absoluteUrl } from '@/utils/seo';

export const metadata = {
  title: 'Privacy Policy',
  description:
    'Privacy Policy for TableTrex India (tabletrex.in): how cart preferences, WhatsApp order inquiries, and customer delivery details are handled.',
  alternates: { canonical: '/privacy-policy' },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    siteName: SITE_NAME,
    url: absoluteUrl('/privacy-policy'),
    title: 'Privacy Policy | TableTrex India',
    description: 'Privacy commitments and data handling practices at TableTrex India.',
    images: [{ url: DEFAULT_OG_IMAGE, width: 1200, height: 630, alt: 'TableTrex Privacy Policy' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Privacy Policy | TableTrex India',
    description: 'Privacy policy at TableTrex India.',
    images: [DEFAULT_OG_IMAGE],
  },
};

export default function PrivacyPolicyPage() {
  return (
    <div style={{ background: '#e7dfcf', color: '#111110', minHeight: '100vh' }}>
      <Navbar solid />
      <main style={{ maxWidth: '880px', margin: '0 auto', padding: '120px 24px 72px' }}>
        <nav aria-label="Breadcrumb" style={{ fontSize: '0.8rem', marginBottom: '16px', opacity: 0.75 }}>
          <Link href="/" style={{ color: '#111110', textDecoration: 'none' }}>Home</Link>
          <span> / Privacy Policy</span>
        </nav>

        <h1 style={{ fontFamily: 'Playfair Display, serif', fontSize: 'clamp(2rem, 4vw, 3rem)', margin: '0 0 12px', lineHeight: 1.15 }}>
          Privacy Policy
        </h1>
        <p style={{ fontSize: '0.86rem', opacity: 0.7, marginBottom: '32px' }}>
          Last updated: December 17, 2026 · {SITE_URL}
        </p>

        <div style={{ display: 'grid', gap: '20px', lineHeight: 1.7, fontSize: '0.96rem' }}>
          <section style={{ background: '#ffffff', padding: '24px', borderRadius: '14px', border: '1px solid rgba(17,17,16,0.1)' }}>
            <h2 style={{ fontSize: '1.2rem', margin: '0 0 10px' }}>1. Information We Collect</h2>
            <p style={{ margin: 0 }}>
              When you browse {SITE_URL}, your shopping bag and wishlist are saved strictly in your browser&apos;s local storage (`localStorage`). When you choose to place an order or request a quote via WhatsApp or email, we collect only the name, phone number, city/pincode, and delivery address you provide to fulfill your shipment.
            </p>
          </section>

          <section style={{ background: '#ffffff', padding: '24px', borderRadius: '14px', border: '1px solid rgba(17,17,16,0.1)' }}>
            <h2 style={{ fontSize: '1.2rem', margin: '0 0 10px' }}>2. How We Use Information</h2>
            <p style={{ margin: 0 }}>
              Your contact and shipping details are used solely to verify stock, assemble custom equipment, ship orders via Indian courier partners, share tracking numbers, and handle returns or support. We never sell or rent customer details to third parties.
            </p>
          </section>

          <section style={{ background: '#ffffff', padding: '24px', borderRadius: '14px', border: '1px solid rgba(17,17,16,0.1)' }}>
            <h2 style={{ fontSize: '1.2rem', margin: '0 0 10px' }}>3. Contact &amp; Data Requests</h2>
            <p style={{ margin: 0 }}>
              To update or delete order contact records, write to <strong>hello@tabletrex.in</strong> or message <strong>+91 72498 21567</strong>.
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}

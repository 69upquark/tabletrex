import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { SITE_NAME, SITE_URL, DEFAULT_OG_IMAGE, absoluteUrl } from '@/utils/seo';

export const metadata = {
  title: '7-Day Easy Return & Exchange Policy (Sealed & Defective Gear)',
  description:
    'TableTrex India 7-day return, exchange & refund policy for genuine table tennis blades, rubbers & rackets. Free reverse pickup for defective or transit-damaged gear.',
  alternates: { canonical: '/return-policy' },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    siteName: SITE_NAME,
    url: absoluteUrl('/return-policy'),
    title: 'Return, Refund & Exchange Policy | TableTrex India',
    description:
      '7-day return & exchange policy for table tennis blades, rubbers, rackets, and accessories in India.',
    images: [{ url: DEFAULT_OG_IMAGE, width: 1200, height: 630, alt: 'TableTrex Return Policy' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Return, Refund & Exchange Policy | TableTrex India',
    description: '7-day return & exchange policy at TableTrex India.',
    images: [DEFAULT_OG_IMAGE],
  },
};

export default function ReturnPolicyPage() {
  return (
    <div style={{ background: '#e7dfcf', color: '#111110', minHeight: '100vh' }}>
      <Navbar solid />
      <main style={{ maxWidth: '880px', margin: '0 auto', padding: '120px 24px 72px' }}>
        <nav aria-label="Breadcrumb" style={{ fontSize: '0.8rem', marginBottom: '16px', opacity: 0.75 }}>
          <Link href="/" style={{ color: '#111110', textDecoration: 'none' }}>Home</Link>
          <span> / Return &amp; Exchange Policy</span>
        </nav>

        <h1 style={{ fontFamily: 'Playfair Display, serif', fontSize: 'clamp(2rem, 4vw, 3rem)', margin: '0 0 12px', lineHeight: 1.15 }}>
          Return, Refund &amp; Exchange Policy
        </h1>
        <p style={{ fontSize: '0.86rem', opacity: 0.7, marginBottom: '32px' }}>
          Last updated: December 17, 2026 · Applicable to all orders placed via {SITE_URL}
        </p>

        <div style={{ display: 'grid', gap: '20px', lineHeight: 1.7, fontSize: '0.96rem' }}>
          <section style={{ background: '#ffffff', padding: '24px', borderRadius: '14px', border: '1px solid rgba(17,17,16,0.1)' }}>
            <h2 style={{ fontSize: '1.2rem', margin: '0 0 10px' }}>1. 7-Day Return &amp; Exchange Window</h2>
            <p style={{ margin: 0 }}>
              TableTrex accepts returns and size/model exchanges within <strong>7 calendar days of delivery</strong> across India for both defective/damaged items and unused non-defective products in original, unopened manufacturer packaging with intact seals and labels.
            </p>
          </section>

          <section style={{ background: '#ffffff', padding: '24px', borderRadius: '14px', border: '1px solid rgba(17,17,16,0.1)' }}>
            <h2 style={{ fontSize: '1.2rem', margin: '0 0 10px' }}>2. Defective or Transit-Damaged Equipment</h2>
            <p style={{ margin: 0 }}>
              If you receive a wrong item, manufacturing defect, or shipping damage, message us on WhatsApp at <strong>+91 72498 21567</strong> or email <strong>hello@tabletrex.in</strong> within 48 hours of delivery with an unboxing photo/video. We arrange free reverse pickup or immediate replacement at zero cost to you.
            </p>
          </section>

          <section style={{ background: '#ffffff', padding: '24px', borderRadius: '14px', border: '1px solid rgba(17,17,16,0.1)' }}>
            <h2 style={{ fontSize: '1.2rem', margin: '0 0 10px' }}>3. Condition for Non-Defective Returns &amp; Exchanges</h2>
            <ul style={{ margin: 0, paddingLeft: '20px', display: 'grid', gap: '8px' }}>
              <li>Product must be unused, unmounted, and returned in original sealed manufacturer packaging (unopened rubber sheets, untouched blade handles without lacquer/glue residue, sealed ball boxes).</li>
              <li>Custom workshop orders where rubbers have already been glued and cut to a blade shape upon customer request are eligible for return only if defective or incorrectly assembled.</li>
              <li>Exchanges are processed immediately once the returned item passes inspection at our Pune workshop.</li>
            </ul>
          </section>

          <section style={{ background: '#ffffff', padding: '24px', borderRadius: '14px', border: '1px solid rgba(17,17,16,0.1)' }}>
            <h2 style={{ fontSize: '1.2rem', margin: '0 0 10px' }}>4. Refund Method &amp; Timeline</h2>
            <p style={{ margin: 0 }}>
              Once the returned product is received and verified (typically within 2 business days of pickup), refunds are issued within <strong>5–7 business days</strong> back to your original payment method (UPI, bank transfer, or card). There are <strong>zero restocking fees</strong> on valid returns.
            </p>
          </section>

          <section style={{ background: '#ffffff', padding: '24px', borderRadius: '14px', border: '1px solid rgba(17,17,16,0.1)' }}>
            <h2 style={{ fontSize: '1.2rem', margin: '0 0 10px' }}>5. How to Start a Return or Exchange</h2>
            <p style={{ margin: 0 }}>
              Return Address: <strong>TableTrex Workshop, Pune, Maharashtra, India</strong>.<br />
              WhatsApp Support: <strong>+91 72498 21567</strong> · Email: <strong>hello@tabletrex.in</strong>
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}

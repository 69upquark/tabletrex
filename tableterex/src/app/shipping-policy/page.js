import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { SITE_NAME, SITE_URL, DEFAULT_OG_IMAGE, absoluteUrl } from '@/utils/seo';

export const metadata = {
  title: '₹150 Flat Insured 4–5 Day Pan-India Shipping Policy',
  description:
    'Flat ₹150 insured air shipping across India from Pune via Bluedart, Delhivery & DTDC. Same-day dispatch before 2 PM IST + live WhatsApp hologram photo proof.',
  alternates: { canonical: '/shipping-policy' },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    siteName: SITE_NAME,
    url: absoluteUrl('/shipping-policy'),
    title: 'Shipping & Delivery Policy | TableTrex India',
    description:
      'Pan-India insured air shipping, same-day dispatch before 2 PM IST, pre-dispatch hologram proof, and GST tax invoices at TableTrex.',
    images: [{ url: DEFAULT_OG_IMAGE, width: 1200, height: 630, alt: 'TableTrex Shipping Policy' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Shipping & Delivery Policy | TableTrex India',
    description: 'Pan-India insured air shipping & same-day dispatch before 2 PM IST at TableTrex India.',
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
          Last updated: December 17, 2026 · Pan-India Dispatch from Pune, Maharashtra ({SITE_URL})
        </p>

        <div style={{ display: 'grid', gap: '20px', lineHeight: 1.7, fontSize: '0.96rem' }}>
          <section style={{ background: '#ffffff', padding: '24px', borderRadius: '14px', border: '1px solid rgba(17,17,16,0.1)' }}>
            <h2 style={{ fontSize: '1.2rem', margin: '0 0 10px' }}>1. Shipping Rates &amp; Insured Courier Partners</h2>
            <p style={{ margin: 0 }}>
              <strong>Standard flat insured courier rate: ₹150 across India</strong> (typical range ₹100–₹200 depending on parcel weight &amp; pin code; exact final charge confirmed transparently on WhatsApp before dispatch). Parcels are shipped via <strong>Bluedart / Delhivery / DTDC Insured Air</strong> (and insured surface freight for bulky institutional table/carton orders) inside rigid crush-proof boxes with multi-layer cushioning to protect blade plies and sponge corners.
            </p>
          </section>

          <section style={{ background: '#ffffff', padding: '24px', borderRadius: '14px', border: '1px solid rgba(17,17,16,0.1)' }}>
            <h2 style={{ fontSize: '1.2rem', margin: '0 0 10px' }}>2. Dispatch SLA &amp; Free Pre-Dispatch Photo Proof</h2>
            <p style={{ margin: '0 0 10px' }}>
              In-stock gear dispatches <strong>same-day</strong> for orders confirmed before <strong>2:00 PM IST (Mon–Sat)</strong>. Custom blade + rubber orders requesting free VOC-free workshop assembly (flush cut + branded edge tape) ship within <strong>24 hours</strong> so water-based latex adhesive cures evenly.
            </p>
            <p style={{ margin: 0 }}>
              <strong>Free Pre-Dispatch Hologram &amp; Gluing Photo Proof:</strong> Before sealing your parcel in Pune, we send WhatsApp photos of your product’s security hologram, sealed packaging &amp; MRP sticker, gram-scale check, and finished glued edges.
            </p>
          </section>

          <section style={{ background: '#ffffff', padding: '24px', borderRadius: '14px', border: '1px solid rgba(17,17,16,0.1)' }}>
            <h2 style={{ fontSize: '1.2rem', margin: '0 0 10px' }}>3. Delivery Timelines &amp; GST Tax Invoices</h2>
            <ul style={{ margin: 0, paddingLeft: '20px', display: 'grid', gap: '8px' }}>
              <li><strong>Metro Cities (Mumbai, Pune, Delhi NCR, Bengaluru, Hyderabad, Chennai, Kolkata):</strong> 2–3 business days via Bluedart / Delhivery / DTDC Insured Air.</li>
              <li><strong>Rest of India (Tier 2/3 &amp; Academy Locations):</strong> 3–5 business days via insured air/surface courier partners.</li>
              <li><strong>GST Tax Invoices:</strong> Valid GST Tax Invoices are provided on all retail orders and B2B GSTIN orders for clubs, schools, and academies.</li>
            </ul>
          </section>

          <section style={{ background: '#ffffff', padding: '24px', borderRadius: '14px', border: '1px solid rgba(17,17,16,0.1)' }}>
            <h2 style={{ fontSize: '1.2rem', margin: '0 0 10px' }}>4. Tracking &amp; Pune Workshop Support SLA</h2>
            <p style={{ margin: 0 }}>
              Live courier AWB tracking links are shared directly on WhatsApp (<strong>+91 72498 21567</strong>) and email (<strong>hello@tabletrex.in</strong>) as soon as your package leaves our Pune dispatch desk. Support hours: <strong>Mon–Sat 10 AM – 8 PM IST · &lt;20 min WhatsApp response</strong>.
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}

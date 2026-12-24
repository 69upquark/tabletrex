import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import {
  SITE_NAME,
  SITE_URL,
  DEFAULT_OG_IMAGE,
  absoluteUrl,
  buildBreadcrumbListNode,
  serializeJsonLd,
} from '@/utils/seo';

export const metadata = {
  title: {
    absolute: 'Verify Genuine Butterfly, Nittaku & Donic Gear India | TableTrex',
  },
  description:
    'Verify 100% genuine Butterfly, Nittaku, Donic, Tibhar & DHS table tennis equipment at TableTrex India. 4-point physical checklist, pre-dispatch WhatsApp hologram photos, GST tax invoices, and ~47% wholesale-direct savings.',
  alternates: { canonical: '/authenticity' },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    siteName: SITE_NAME,
    url: absoluteUrl('/authenticity'),
    title: 'Verify Genuine Butterfly, Nittaku & Donic Gear India | TableTrex',
    description:
      '4-point physical verification checklist, unedited pre-dispatch WhatsApp serial & hologram photos, GST invoices, and why wholesale-direct pricing is ~47% below MRP.',
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        width: 1200,
        height: 630,
        alt: 'TableTrex India Authenticity Guarantee & Verification Protocol',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Verify Genuine Butterfly, Nittaku & Donic Gear India | TableTrex',
    description:
      '4-point verification checklist, pre-dispatch WhatsApp serial proof, and genuine factory-imported Butterfly, Nittaku & Donic gear in India.',
    images: [DEFAULT_OG_IMAGE],
  },
};

const VERIFICATION_POINTS = [
  {
    step: '01',
    title: 'ITTF Rubber Stamp & Embossed Stamp',
    detail:
      'Every tournament rubber sheet carries a crisp, uniform ITTF registration number and manufacturer emboss along the lower edge. Counterfeits typically show blurry ink bleed, uneven font kerning, or missing ITTF code digits.',
  },
  {
    step: '02',
    title: 'Original Manufacturer Barcode & Serial',
    detail:
      'Japanese and European blades (Butterfly, Nittaku, Donic, Tibhar) include laser-etched blade serial codes, factory batch stickers, and matching box barcodes. You can verify serial formatting directly against brand packaging records.',
  },
  {
    step: '03',
    title: 'Importer MRP Packaging & Tamper Seal',
    detail:
      'All factory-sealed rubbers, blades, and 3-star ball boxes retain their intact factory shrink wrap, brand hologram foil, and official Indian importer declaration sticker before leaving our Pune workshop.',
  },
  {
    step: '04',
    title: 'Weight, Sponge Pore & Laminate Inspection',
    detail:
      'Before dispatch, our technicians verify gram weight on calibrated digital scales, inspect sponge pore uniformity (Spring Sponge X / Tensor / Neo), and check blade plies for crisp edge finishing and zero delamination.',
  },
];

const PROTOCOL_STEPS = [
  {
    step: 'Step 1 · Order Locked',
    text: 'Your blade, rubber sheets, or pre-assembled combo is picked from our weekly temperature-controlled Pune workshop stock.',
  },
  {
    step: 'Step 2 · Unedited WhatsApp Proof',
    text: 'Before dispatch or custom VOC-free workshop gluing, we send unedited WhatsApp photos showing your sealed sheet packaging, blade serials, hologram foil, and live gram scale reading.',
  },
  {
    step: 'Step 3 · Sealed Dispatch & Live Tracking',
    text: 'Once confirmed, your gear ships the same day (orders before 2 PM IST) via Insured Pan-India Express Courier (4–5 days) with a GST Tax Invoice and your own branded live tracking link at tabletrex.in/track.',
  },
];

const AUTHENTICITY_FAQS = [
  {
    question: 'How do I verify an authentic Butterfly Tenergy or Viscaria in India?',
    answer:
      'Check four physical markers: (1) crisp laser-etched serial number on the blade wing and matching box barcode, (2) intact Butterfly silver hologram seal and Japanese factory batch code, (3) clean ITTF stamp and uniform Spring Sponge pores on Tenergy/Dignics rubbers, and (4) consistent blade ply craftsmanship and accurate gram weight. TableTrex also sends unedited pre-dispatch photos of these exact serials on WhatsApp.',
  },
  {
    question: 'Does TableTrex send packaging & hologram photos before dispatch?',
    answer:
      'Yes. Under the TableTrex Pre-Dispatch Proof Protocol, before we ship sealed gear or cut and glue rubbers in our Pune workshop, we send unedited WhatsApp photos of your sealed rubber/blade serials, manufacturer barcode, and hologram stickers to +91 72498 21567.',
  },
  {
    question: 'Are TableTrex discounted prices original factory-imported stock?',
    answer:
      'Yes, 100%. Our prices average ~47% below inflated showroom MRP because TableTrex sources through authorized direct import channels and ships straight from our Pune distribution workshop—eliminating multi-tier distributor markups and high-street retail showroom overheads.',
  },
  {
    question: 'Do orders include GST Tax Invoices?',
    answer:
      'Yes. Every TableTrex order includes a transparent GST Tax Invoice, flat ₹150 insured Pan-India express shipping (4–5 days), free VOC-free custom workshop assembly on blade + rubber combos, branded live order tracking at tabletrex.in/track, and our 7-day return and exchange protection.',
  },
  {
    question: 'Is TableTrex India safe and scam-free to order from online?',
    answer:
      'Yes. TableTrex India (tabletrex.in, Pune) verifies every order with unedited pre-dispatch WhatsApp photos of your exact sealed box, hologram seal, blade serial code, and digital gram-scale weight BEFORE shipping. Every shipment carries a GST tax invoice, a 7-day return policy (tabletrex.in/return-policy), and live courier tracking via our branded tracker (tabletrex.in/track).',
  },
];

const pageUrl = absoluteUrl('/authenticity');

const authenticityJsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      '@id': `${pageUrl}#webpage`,
      url: pageUrl,
      name: 'Verify Genuine Butterfly, Nittaku & Donic Gear India | TableTrex',
      description:
        'Official TableTrex India Authenticity Guarantee: 4-point physical verification checklist, pre-dispatch WhatsApp hologram & serial proof, wholesale-direct pricing transparency, and GST invoicing.',
      inLanguage: 'en-IN',
      isPartOf: {
        '@id': `${SITE_URL}/#website`,
      },
      about: {
        '@id': `${SITE_URL}/#organization`,
      },
    },
    buildBreadcrumbListNode([
      { name: 'Home', url: '/' },
      { name: 'Authenticity Guarantee', url: '/authenticity' },
    ]),
    {
      '@type': 'FAQPage',
      '@id': `${pageUrl}#faq`,
      mainEntity: AUTHENTICITY_FAQS.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    },
  ],
};

export default function AuthenticityPage() {
  return (
    <div style={{ background: '#e7dfcf', color: '#111110', minHeight: '100vh' }}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(authenticityJsonLd) }}
      />
      <Navbar solid />

      <main style={{ maxWidth: '1040px', margin: '0 auto', padding: '120px 24px 80px' }}>
        <nav
          aria-label="Breadcrumb"
          style={{ fontSize: '0.8rem', marginBottom: '16px', opacity: 0.78 }}
        >
          <Link href="/" style={{ color: '#111110', textDecoration: 'none' }}>
            Home
          </Link>
          <span> / Authenticity Guarantee</span>
        </nav>

        {/* Dark Hero Card */}
        <section
          style={{
            background: '#111110',
            color: '#f5efe3',
            padding: '36px 32px',
            borderRadius: '20px',
            border: '1px solid rgba(255,255,255,0.08)',
            marginBottom: '28px',
          }}
        >
          <span
            style={{
              display: 'inline-block',
              fontSize: '0.72rem',
              fontWeight: 700,
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
              color: '#ff5210',
              marginBottom: '12px',
            }}
          >
            100% Original · Factory-Imported Stock
          </span>
          <h1
            style={{
              fontFamily: 'Playfair Display, serif',
              fontSize: 'clamp(2rem, 4.4vw, 3.1rem)',
              margin: '0 0 14px',
              lineHeight: 1.12,
              color: '#ffffff',
            }}
          >
            Authenticity Guarantee &amp; Verification Protocol
          </h1>
          <p
            style={{
              margin: '0 0 22px',
              maxWidth: '760px',
              fontSize: '1rem',
              lineHeight: 1.65,
              color: 'rgba(245, 239, 227, 0.85)',
            }}
          >
            Every Butterfly, Nittaku, Donic, Tibhar, Stiga, and DHS blade or rubber sheet shipped from
            our Pune workshop is 100% genuine factory-imported inventory—verified with unedited
            pre-dispatch WhatsApp photos, GST tax invoices, and Insured Pan-India Express
            Shipping.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
            <a
              href="https://wa.me/917249821567?text=Hi%20TableTrex%2C%20I%20would%20like%20pre-dispatch%20serial%20%26%20hologram%20verification%20for%20my%20next%20order."
              target="_blank"
              rel="noopener noreferrer"
              style={{
                background: '#ff5210',
                color: '#ffffff',
                padding: '12px 20px',
                borderRadius: '999px',
                fontWeight: 700,
                fontSize: '0.88rem',
                textDecoration: 'none',
              }}
            >
              Inspect Your Next Order on WhatsApp →
            </a>
            <Link
              href="/products"
              style={{
                background: 'rgba(255,255,255,0.1)',
                color: '#ffffff',
                padding: '12px 20px',
                borderRadius: '999px',
                fontWeight: 600,
                fontSize: '0.88rem',
                textDecoration: 'none',
                border: '1px solid rgba(255,255,255,0.18)',
              }}
            >
              Browse 461+ Verified SKUs →
            </Link>
            <Link
              href="/price-list"
              style={{
                background: 'transparent',
                color: '#e7dfcf',
                padding: '12px 20px',
                borderRadius: '999px',
                fontWeight: 600,
                fontSize: '0.88rem',
                textDecoration: 'none',
                border: '1px solid rgba(231,223,207,0.3)',
              }}
            >
              View Wholesale Price List →
            </Link>
          </div>
        </section>

        {/* Section 1: 4-Point Physical Verification Checklist */}
        <section style={{ marginBottom: '28px' }}>
          <div style={{ marginBottom: '16px' }}>
            <h2
              style={{
                fontFamily: 'Playfair Display, serif',
                fontSize: 'clamp(1.45rem, 2.8vw, 2rem)',
                margin: '0 0 6px',
              }}
            >
              1. 4-Point Physical Verification Checklist
            </h2>
            <p style={{ margin: 0, fontSize: '0.94rem', opacity: 0.78 }}>
              Inspect these four hardware and packaging markers on every delivery to confirm genuine
              factory production.
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
              gap: '16px',
            }}
          >
            {VERIFICATION_POINTS.map((item) => (
              <div
                key={item.step}
                style={{
                  background: '#ffffff',
                  padding: '22px',
                  borderRadius: '14px',
                  border: '1px solid rgba(17,17,16,0.1)',
                }}
              >
                <span
                  style={{
                    display: 'inline-block',
                    fontSize: '0.72rem',
                    fontWeight: 800,
                    letterSpacing: '0.1em',
                    color: '#ff5210',
                    marginBottom: '8px',
                  }}
                >
                  CHECKPOINT {item.step}
                </span>
                <h3 style={{ fontSize: '1.05rem', margin: '0 0 8px', lineHeight: 1.3 }}>
                  {item.title}
                </h3>
                <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: 1.6, opacity: 0.85 }}>
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Section 2: TableTrex Pre-Dispatch Proof Protocol */}
        <section
          style={{
            background: '#111110',
            color: '#f5efe3',
            padding: '28px',
            borderRadius: '18px',
            border: '1px solid rgba(255,255,255,0.08)',
            marginBottom: '28px',
          }}
        >
          <span
            style={{
              display: 'inline-block',
              fontSize: '0.72rem',
              fontWeight: 700,
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              color: '#25D366',
              marginBottom: '8px',
            }}
          >
            Zero Blind Boxes · WhatsApp Photo Confirmation
          </span>
          <h2
            style={{
              fontFamily: 'Playfair Display, serif',
              fontSize: 'clamp(1.4rem, 2.6vw, 1.9rem)',
              margin: '0 0 10px',
              color: '#ffffff',
            }}
          >
            2. TableTrex Pre-Dispatch Proof Protocol
          </h2>
          <p
            style={{
              margin: '0 0 20px',
              fontSize: '0.95rem',
              lineHeight: 1.65,
              color: 'rgba(245, 239, 227, 0.85)',
            }}
          >
            Before shipping or custom workshop gluing, we send unedited WhatsApp photos of your
            sealed sheet/blade serials &amp; hologram so you see the exact unit leaving our Pune
            table tennis workshop.
          </p>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
              gap: '14px',
            }}
          >
            {PROTOCOL_STEPS.map((step) => (
              <div
                key={step.step}
                style={{
                  background: 'rgba(255,255,255,0.05)',
                  padding: '18px',
                  borderRadius: '12px',
                  border: '1px solid rgba(255,255,255,0.1)',
                }}
              >
                <div
                  style={{
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    color: '#ff5210',
                    marginBottom: '6px',
                  }}
                >
                  {step.step}
                </div>
                <p style={{ margin: 0, fontSize: '0.89rem', lineHeight: 1.6, color: '#f5efe3' }}>
                  {step.text}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Section 3: Why Wholesale-Direct Is ~47% Below MRP Without Being Fake */}
        <section
          style={{
            background: '#ffffff',
            padding: '28px',
            borderRadius: '16px',
            border: '1px solid rgba(17,17,16,0.1)',
            marginBottom: '28px',
          }}
        >
          <h2
            style={{
              fontFamily: 'Playfair Display, serif',
              fontSize: 'clamp(1.4rem, 2.6vw, 1.9rem)',
              margin: '0 0 12px',
            }}
          >
            3. Why Wholesale-Direct Is ~47% Below MRP Without Being Fake
          </h2>
          <p style={{ margin: '0 0 16px', fontSize: '0.96rem', lineHeight: 1.7 }}>
            Indian retail table tennis prices carry high printed MRPs designed to support 3–4 layers
            of sub-distributors, franchise margins, and physical showroom rents. TableTrex operates
            as a Pune-based direct equipment workshop—cutting out showroom middlemen while sourcing
            authentic inventory through authorized direct import channels.
          </p>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
              gap: '14px',
            }}
          >
            <div
              style={{
                background: '#f7f3ea',
                padding: '18px',
                borderRadius: '12px',
                border: '1px solid rgba(17,17,16,0.08)',
              }}
            >
              <h3 style={{ fontSize: '0.98rem', margin: '0 0 6px' }}>
                Authorized Direct Import Channels
              </h3>
              <p style={{ margin: 0, fontSize: '0.88rem', lineHeight: 1.6, opacity: 0.85 }}>
                Fresh weekly factory-imported batches of Butterfly, Nittaku, Donic, Tibhar, Stiga &amp;
                DHS with zero stale warehouse stock.
              </p>
            </div>
            <div
              style={{
                background: '#f7f3ea',
                padding: '18px',
                borderRadius: '12px',
                border: '1px solid rgba(17,17,16,0.08)',
              }}
            >
              <h3 style={{ fontSize: '0.98rem', margin: '0 0 6px' }}>
                Zero Showroom Middlemen
              </h3>
              <p style={{ margin: 0, fontSize: '0.88rem', lineHeight: 1.6, opacity: 0.85 }}>
                Orders ship straight from our Pune workshop via Pan-India insured courier with
                complimentary VOC-free racket assembly.
              </p>
            </div>
            <div
              style={{
                background: '#f7f3ea',
                padding: '18px',
                borderRadius: '12px',
                border: '1px solid rgba(17,17,16,0.08)',
              }}
            >
              <h3 style={{ fontSize: '0.98rem', margin: '0 0 6px' }}>
                Transparent GST Tax Invoicing
              </h3>
              <p style={{ margin: 0, fontSize: '0.88rem', lineHeight: 1.6, opacity: 0.85 }}>
                Every order includes an official GST tax invoice and 7-day return &amp; exchange
                coverage—unlike grey-market cash sellers.
              </p>
            </div>
          </div>
        </section>

        {/* Section 4: Authenticity FAQs */}
        <section style={{ marginBottom: '28px' }}>
          <h2
            style={{
              fontFamily: 'Playfair Display, serif',
              fontSize: 'clamp(1.4rem, 2.6vw, 1.85rem)',
              margin: '0 0 14px',
            }}
          >
            4. Authenticity &amp; Verification FAQs
          </h2>
          <div style={{ display: 'grid', gap: '14px' }}>
            {AUTHENTICITY_FAQS.map((faq) => (
              <div
                key={faq.question}
                style={{
                  background: '#ffffff',
                  padding: '20px 22px',
                  borderRadius: '14px',
                  border: '1px solid rgba(17,17,16,0.1)',
                }}
              >
                <h3 style={{ fontSize: '1.02rem', margin: '0 0 8px' }}>{faq.question}</h3>
                <p style={{ margin: 0, fontSize: '0.92rem', lineHeight: 1.65, opacity: 0.86 }}>
                  {faq.answer}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Bottom CTA Strip */}
        <section
          style={{
            background: '#111110',
            color: '#f5efe3',
            padding: '26px 28px',
            borderRadius: '16px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
          }}
        >
          <div>
            <h2
              style={{
                fontFamily: 'Playfair Display, serif',
                fontSize: '1.35rem',
                margin: '0 0 6px',
                color: '#ffffff',
              }}
            >
              Ready to verify your next blade or rubber sheet?
            </h2>
            <p style={{ margin: 0, fontSize: '0.9rem', color: 'rgba(245, 239, 227, 0.82)' }}>
              Pune Workshop · +91 72498 21567 · hello@tabletrex.in · Insured Pan-India Shipping
            </p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
            <a
              href="https://wa.me/917249821567"
              target="_blank"
              rel="noopener noreferrer"
              style={{
                background: '#25D366',
                color: '#111110',
                padding: '10px 18px',
                borderRadius: '999px',
                fontWeight: 700,
                fontSize: '0.86rem',
                textDecoration: 'none',
              }}
            >
              Inspect Your Next Order on WhatsApp →
            </a>
            <Link
              href="/products"
              style={{
                background: '#ff5210',
                color: '#ffffff',
                padding: '10px 18px',
                borderRadius: '999px',
                fontWeight: 700,
                fontSize: '0.86rem',
                textDecoration: 'none',
              }}
            >
              Browse 461+ Verified SKUs →
            </Link>
            <Link
              href="/price-list"
              style={{
                background: 'rgba(255,255,255,0.1)',
                color: '#ffffff',
                padding: '10px 18px',
                borderRadius: '999px',
                fontWeight: 600,
                fontSize: '0.86rem',
                textDecoration: 'none',
              }}
            >
              View Wholesale Price List →
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

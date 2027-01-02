import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import AcademyBulkClient from '@/app/academy/AcademyBulkClient';
import {
  SITE_URL,
  SITE_NAME,
  DEFAULT_OG_IMAGE,
  absoluteUrl,
  buildBreadcrumbListNode,
  serializeJsonLd,
} from '@/utils/seo';

const ACADEMY_FAQS = [
  {
    question: 'Does TableTrex provide a GST tax invoice for schools, clubs, and academies?',
    answer:
      'Yes. All institutional, school, college, corporate, and registered academy bulk orders receive an official 18% GST tax invoice with your organization GSTIN for input tax credit.',
  },
  {
    question: 'What is the MOQ and how do volume discounts work?',
    answer:
      'Our Academy Bulk Calculator unlocks tiered rebates starting at just 5 items: 5–14 items receive an Extra 5% Academy Rebate, 15–49 items receive an Extra 8% Rebate + Priority Free Assembly, and 50+ items unlock our Extra 12% Institutional Tier + GST Tax Invoice.',
  },
  {
    question: 'Can we order training ball cartons (72 / 144 balls) mixed with bats and glue?',
    answer:
      'Yes. You can combine 72-ball seamless packs, 144-ball 40+ ABS training ball cartons, starter ready bats, custom blade + rubber setups, and 500ml water-based glue bottles in a single bulk quote to reach higher discount tiers faster.',
  },
  {
    question: 'What is the delivery timeline and shipping process for bulk academy orders?',
    answer:
      'Every academy and club bulk order dispatches via Insured Pan-India Express Shipping from our Pune hub—delivering in 1–2 business days across Pune/Mumbai, 2–3 business days to major metros, and 3–4 business days to institutional campuses across India, with shipping calculated per box weight in your proforma quote.',
  },
];

export const metadata = {
  title: {
    absolute: 'Table Tennis Academy & Club Bulk Equipment India | GST Billing | TableTrex',
  },
  description:
    'Estimate instant bulk discounts for Indian table tennis academies, schools, and clubs. Order starter bats, custom setups, 40+ training ball cartons, and 500ml glue with 5%–12% extra rebates, GST tax invoice, and insured Pan-India shipping.',
  keywords: [
    'table tennis academy bulk equipment india',
    'table tennis balls bulk carton india',
    'school table tennis bats gst invoice',
    'club table tennis bulk india',
    'TableTrex academy',
  ],
  alternates: {
    canonical: '/academy',
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    siteName: SITE_NAME,
    url: absoluteUrl('/academy'),
    title: 'Table Tennis Academy & Club Bulk Equipment India | GST Billing | TableTrex',
    description:
      'Interactive bulk quote estimator for Indian academies, schools & clubs. Up to 12% extra institutional rebate, GST tax invoice, and insured Pan-India express shipping.',
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        alt: 'TableTrex Academy & Club Bulk Equipment India',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Table Tennis Academy & Club Bulk Equipment India | GST Billing | TableTrex',
    description:
      'Calculate academy & club bulk pricing on bats, custom setups, 40+ ball cartons & 500ml glue with GST billing.',
    images: [DEFAULT_OG_IMAGE],
  },
};

function getAcademyJsonLd() {
  const pageUrl = absoluteUrl('/academy');

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: 'Table Tennis Academy & Club Bulk Equipment India | GST Billing | TableTrex',
        description: metadata.description,
        inLanguage: 'en-IN',
        isPartOf: { '@id': `${SITE_URL}/#website` },
        about: { '@id': `${SITE_URL}/#organization` },
      },
      buildBreadcrumbListNode([
        { name: 'Home', url: '/' },
        { name: 'Academy & Club Bulk', url: '/academy' },
      ]),
      {
        '@type': 'FAQPage',
        mainEntity: ACADEMY_FAQS.map((faq) => ({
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
}

export default function AcademyPage() {
  const jsonLd = getAcademyJsonLd();

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />

      <Navbar solid />

      <main className="acad-page">
        <style>{`
          .acad-page {
            background: #e7dfcf;
            color: #111110;
            min-height: 100vh;
            padding: calc(var(--nav-h, 72px) + 28px) 0 84px;
          }
          .acad-wrap {
            max-width: 1320px;
            margin: 0 auto;
            padding: 0 24px;
          }
          .acad-breadcrumb {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 8px;
            font-size: 0.72rem;
            letter-spacing: 0.08em;
            text-transform: uppercase;
            color: #5c564a;
            margin-bottom: 18px;
          }
          .acad-breadcrumb a {
            color: #111110;
            text-decoration: none;
            border-bottom: 1px solid rgba(17, 17, 16, 0.25);
          }
          .acad-breadcrumb a:hover {
            color: #c85a32;
            border-color: #c85a32;
          }
          .acad-hero {
            background: #111110;
            color: #f5f0e6;
            border-radius: 12px;
            padding: 34px 32px;
            margin-bottom: 28px;
          }
          .acad-eyebrow {
            display: inline-block;
            font-size: 0.72rem;
            font-weight: 800;
            letter-spacing: 0.12em;
            text-transform: uppercase;
            color: #e06830;
            margin-bottom: 10px;
          }
          .acad-h1 {
            font-family: var(--font-display, 'Bebas Neue', sans-serif);
            font-size: clamp(2.1rem, 4.6vw, 3.7rem);
            line-height: 0.96;
            letter-spacing: 0.02em;
            margin: 0 0 14px;
            color: #ffffff;
          }
          .acad-hero-copy {
            font-size: 0.96rem;
            font-weight: 500;
            line-height: 1.65;
            color: rgba(245, 240, 230, 0.86);
            max-width: 860px;
            margin: 0 0 20px;
          }
          .acad-tiers-strip {
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 12px;
            margin-bottom: 18px;
          }
          .acad-tier-card {
            background: rgba(255, 255, 255, 0.07);
            border: 1px solid rgba(255, 255, 255, 0.15);
            border-radius: 8px;
            padding: 12px 14px;
          }
          .acad-tier-num {
            font-size: 0.72rem;
            font-weight: 800;
            letter-spacing: 0.08em;
            color: #ffb18b;
            text-transform: uppercase;
          }
          .acad-tier-label {
            font-size: 0.92rem;
            font-weight: 700;
            color: #ffffff;
            margin-top: 3px;
          }
          .acad-faqs {
            margin-top: 52px;
            padding-top: 30px;
            border-top: 1.5px solid rgba(17, 17, 16, 0.16);
          }
          .acad-h2 {
            font-family: var(--font-display, 'Bebas Neue', sans-serif);
            font-size: clamp(1.7rem, 3vw, 2.3rem);
            letter-spacing: 0.03em;
            color: #111110;
            margin: 0 0 18px;
          }
          .acad-faq-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
            gap: 16px;
          }
          .acad-faq-item {
            background: #f5f0e6;
            border: 1px solid rgba(17, 17, 16, 0.12);
            border-radius: 10px;
            padding: 18px 20px;
          }
          .acad-faq-q {
            font-size: 0.96rem;
            font-weight: 700;
            margin: 0 0 8px;
            color: #111110;
          }
          .acad-faq-a {
            font-size: 0.88rem;
            font-weight: 500;
            line-height: 1.6;
            margin: 0;
            color: #36332c;
          }
          @media (max-width: 820px) {
            .acad-tiers-strip {
              grid-template-columns: 1fr;
            }
          }
          @media (max-width: 600px) {
            .acad-wrap {
              padding: 0 14px;
            }
            .acad-hero {
              padding: 20px 16px;
            }
          }
          /* Minimal cream editorial alignment */
          .acad-page {
            background: #FAF7F0;
            overflow-x: clip;
          }
          .acad-hero {
            background: #F0EBE1;
            color: #111110;
            border: 1px solid rgba(17, 17, 16, 0.09);
            border-radius: 18px;
          }
          .acad-h1,
          .acad-h2 {
            font-family: 'Plus Jakarta Sans', var(--font-sans, sans-serif);
            font-weight: 800;
            letter-spacing: -0.025em;
            color: #111110;
            line-height: 1.12;
          }
          .acad-eyebrow,
          .acad-tier-num {
            color: #C9561E;
          }
          .acad-hero-copy {
            color: #3f3b33;
          }
          .acad-tier-card {
            background: #FFFFFF;
            border: 1px solid rgba(17, 17, 16, 0.1);
            color: #111110;
            border-radius: 12px;
          }
          .acad-tier-label {
            color: #3f3b33;
          }
        `}</style>

        <div className="acad-wrap">
          <nav className="acad-breadcrumb" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Academy &amp; Club Bulk Desk</span>
          </nav>

          <header className="acad-hero">
            <span className="acad-eyebrow">
              [ INSTITUTIONAL &amp; COACHING DESK · PUNE HQ · GST BILLING ]
            </span>
            <h1 className="acad-h1">
              Table Tennis Academy, School &amp; Club Bulk Equipment
            </h1>
            <p className="acad-hero-copy">
              Equip your coaching hall, school sports department, or corporate club with
              100% genuine Butterfly, Nittaku, Donic, and Yasaka gear. Calculate instant
              volume rebates below and dispatch with Insured Pan-India Express
              Shipping.
            </p>

            <div className="acad-tiers-strip">
              <div className="acad-tier-card">
                <div className="acad-tier-num">5 – 14 ITEMS</div>
                <div className="acad-tier-label">Extra 5% Academy Rebate</div>
              </div>
              <div className="acad-tier-card">
                <div className="acad-tier-num">15 – 49 ITEMS</div>
                <div className="acad-tier-label">
                  Extra 8% Rebate + Priority Free Assembly
                </div>
              </div>
              <div className="acad-tier-card">
                <div className="acad-tier-num">50+ ITEMS</div>
                <div className="acad-tier-label">
                  Extra 12% Institutional Tier + GST Tax Invoice
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <Link
                href="/deals"
                style={{
                  background: '#c85a32',
                  color: '#ffffff',
                  padding: '10px 16px',
                  borderRadius: 6,
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  textDecoration: 'none',
                  letterSpacing: '0.07em',
                }}
              >
                View Pro Deals →
              </Link>
              <Link
                href="/builder"
                style={{
                  background: 'rgba(255,255,255,0.08)',
                  border: '1px solid rgba(255,255,255,0.24)',
                  color: '#f5f0e6',
                  padding: '10px 16px',
                  borderRadius: 6,
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  textDecoration: 'none',
                  letterSpacing: '0.07em',
                }}
              >
                Single Custom Bat Builder →
              </Link>
            </div>
          </header>

          <AcademyBulkClient />

          <section className="acad-faqs" aria-labelledby="academy-faq-heading">
            <h2 id="academy-faq-heading" className="acad-h2">
              Academy Bulk Ordering, GST &amp; Dispatch FAQs
            </h2>
            <div className="acad-faq-grid">
              {ACADEMY_FAQS.map((faq, idx) => (
                <article key={idx} className="acad-faq-item">
                  <h3 className="acad-faq-q">{faq.question}</h3>
                  <p className="acad-faq-a">{faq.answer}</p>
                </article>
              ))}
            </div>
          </section>
        </div>
      </main>

      <Footer />
    </>
  );
}

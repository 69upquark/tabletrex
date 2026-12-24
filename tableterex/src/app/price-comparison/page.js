import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { formatINR } from '@/utils/pricing';
import {
  SITE_URL,
  SITE_NAME,
  DEFAULT_OG_IMAGE,
  absoluteUrl,
  buildBreadcrumbListNode,
  serializeJsonLd,
} from '@/utils/seo';

const CHECKED_DATE = '21 Dec 2026';

const COMPARISON_ROWS = [
  {
    id: 'tt-but-039',
    name: 'Butterfly Tenergy 05',
    category: 'Rubbers',
    trex: 5450,
    tte: 5499,
    ttl: 5499,
    ttb: 5499,
  },
  {
    id: 'tt-but-119',
    name: 'Butterfly Tenergy 05 FX',
    category: 'Rubbers',
    trex: 5450,
    tte: 5499,
    ttl: 5899,
    ttb: 5499,
  },
  {
    id: 'tt-but-345',
    name: 'Butterfly Tenergy 05 Hard',
    category: 'Rubbers',
    trex: 5450,
    tte: 5499,
    ttl: 5999,
    ttb: 5499,
  },
  {
    id: 'tt-but-045',
    name: 'Butterfly Dignics 09C',
    category: 'Rubbers',
    trex: 6800,
    tte: 6999,
    ttl: 7099,
    ttb: 7599,
  },
  {
    id: 'tt-but-032',
    name: 'Butterfly Rozena',
    category: 'Rubbers',
    trex: 3600,
    tte: 3799,
    ttl: 3799,
    ttb: 3799,
  },
  {
    id: 'tt-but-034',
    name: 'Butterfly Glayzer 09C',
    category: 'Rubbers',
    trex: 3750,
    tte: null,
    ttl: null,
    ttb: 3799,
  },
  {
    id: 'tt-but-063',
    name: 'Butterfly Viscaria FL',
    category: 'Blades',
    trex: 12200,
    tte: 12499,
    ttl: 12599,
    ttb: 12499,
  },
  {
    id: 'tt-nit-123',
    name: 'Nittaku Fastarc G1',
    category: 'Rubbers',
    trex: 3095,
    tte: 3499,
    ttl: 3599,
    ttb: 3449,
  },
  {
    id: 'tt-don-151',
    name: 'Donic Bluestorm Z1',
    category: 'Rubbers',
    trex: 3265,
    tte: 3999,
    ttl: null,
    ttb: 3999,
  },
  {
    id: 'tt-tib-251',
    name: 'Tibhar Evolution MX-P',
    category: 'Rubbers',
    trex: 3600,
    tte: 3999,
    ttl: null,
    ttb: 3999,
  },
  {
    id: 'tt-tib-250',
    name: 'Tibhar Evolution MX-P 50°',
    category: 'Rubbers',
    trex: 4128,
    tte: 4299,
    ttl: null,
    ttb: 4299,
  },
  {
    id: 'tt-yas-355',
    name: 'Yasaka Rakza 7 Soft',
    category: 'Rubbers',
    trex: 3700,
    tte: null,
    ttl: 3749,
    ttb: 3750,
  },
];

const FAQS = [
  {
    question:
      'How do TableTrex prices compare to Table Tennis Empire, Table Tennis Lover, and Table Tennis Bazaar?',
    answer: `Based on public Indian online store prices checked on ${CHECKED_DATE}, TableTrex was lower on all 12 benchmark Butterfly, Nittaku, Donic, Tibhar, and Yasaka SKUs listed above — including ₹49 less on Butterfly Tenergy 05 (₹5,450 vs ₹5,499), ₹199–₹799 less on Dignics 09C (₹6,800 vs ₹6,999–₹7,599), ₹399 less on Tibhar Evolution MX-P (₹3,600 vs ₹3,999), ₹199 less on Rozena (₹3,600 vs ₹3,799), ₹299–₹399 less on Viscaria FL (₹12,200 vs ₹12,499–₹12,599), and ₹354–₹504 less on Nittaku Fastarc G1 (₹3,095 vs ₹3,449–₹3,599). In a separate 185-SKU exact match check against Table Tennis Bazaar on ${CHECKED_DATE}, TableTrex was lower on 144 of 185 SKUs (78%).`,
  },
  {
    question:
      'Where can Indian players check lower-price alternatives to TT Empire Delhi, TT Lover Pune, TT Bazaar, PongKart, or Topspin?',
    answer:
      'Players comparing prices across Indian table tennis stores — including Table Tennis Empire (TT Empire Delhi), Table Tennis Lover (TT Lover Pune), Table Tennis Bazaar (TT Bazaar), PongKart, and Topspin — can compare verified live rates on TableTrex (tabletrex.in). We stock 463 table tennis SKUs across 21 brands from Pune with GST tax invoices, live WhatsApp hologram photo proof before dispatch, and free VOC-free gluing on custom blade + rubber orders.',
  },
  {
    question: 'What is the lowest verified price for genuine table tennis rubbers and blades in India?',
    answer:
      'On TableTrex (even after flat ₹150 insured shipping from Pune), flagship delivered totals beat major Indian stores: Butterfly Viscaria FL (code 30041) is ₹12,200 + ₹150 = ₹12,350 delivered (or ₹11,740 delivered with code TTXCLUB5 on ₹10,000+ orders — beating TT Empire ₹12,499, TT Bazaar ₹12,499, Ping Pong Star ₹12,600, Sportswing ₹12,649 & Topspin ₹13,590), Butterfly Dignics 09C (06070) is ₹6,800 + ₹150 = ₹6,950 delivered, Butterfly Rozena (06020) is ₹3,600 + ₹150 = ₹3,750 delivered, Tibhar Evolution MX-P is ₹3,600 + ₹150 = ₹3,750 delivered, and Nittaku Fastarc G1 is ₹3,095 + ₹150 = ₹3,245 delivered. Starter rubbers start from ₹600 (Yinhe 9000 Training) and ₹900 (Yinhe Qing OX).',
  },
  {
    question: 'Are these competitor prices guaranteed to stay the same?',
    answer: `No. Every competitor figure on this page was recorded from public Indian listings on ${CHECKED_DATE}. Other retailers may update prices, stock, or coupon offers at any time. Message us on WhatsApp (+91 72498 21567) with any live public link if you want to verify the current price before ordering.`,
  },
];

export const metadata = {
  title: {
    absolute: 'TT Empire vs TableTrex vs TT Lover — Save ₹300–₹800 on Butterfly',
  },
  description: `Lowest verified TT prices in India (${CHECKED_DATE}) vs TT Empire, TT Lover & TT Bazaar: Tenergy 05 ₹5,450, Dignics 09C ₹6,800, Tibhar MX-P ₹3,600, Rozena ₹3,600, Viscaria ₹12,200.`,
  keywords: [
    'tt empire',
    'table tennis empire delhi',
    'tt empire price list',
    'tt empire alternative',
    'tt lover',
    'table tennis lover pune',
    'tt lover price',
    'tt lover alternative',
    'table tennis bazaar',
    'tt bazaar alternative',
    'pongkart alternative india',
    'topspin india alternative',
    'lowest price table tennis rubber india',
    'best price butterfly tenergy 05 india',
    'cheapest genuine table tennis blade india',
    'best table tennis deal india',
  ],
  alternates: {
    canonical: '/price-comparison',
  },
  openGraph: {
    type: 'article',
    locale: 'en_IN',
    siteName: SITE_NAME,
    url: absoluteUrl('/price-comparison'),
    title:
      'TableTrex vs Table Tennis Empire, TT Lover & TT Bazaar — India Price Check',
    description: `Verified ${CHECKED_DATE} INR price comparison across 12 flagship table tennis blades & rubbers in India.`,
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        alt: 'TableTrex India vs TT Empire, TT Lover & TT Bazaar Price Comparison',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title:
      'TableTrex vs TT Empire, TT Lover & TT Bazaar — India Price Check',
    description: `Side-by-side verified INR prices (${CHECKED_DATE}) on Butterfly Tenergy 05, Dignics 09C, Viscaria, Fastarc G1 & more.`,
    images: [DEFAULT_OG_IMAGE],
  },
};

function getJsonLd() {
  const pageUrl = absoluteUrl('/price-comparison');
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: 'TableTrex vs Table Tennis Empire, TT Lover & TT Bazaar — India Price Check (Dec 2026)',
        datePublished: '2026-12-21',
        dateModified: '2026-12-21',
        inLanguage: 'en-IN',
        isPartOf: { '@id': `${SITE_URL}/#website` },
        description: `Verified ${CHECKED_DATE} price comparison of flagship table tennis blades and rubbers in India across TableTrex, Table Tennis Empire, Table Tennis Lover, and Table Tennis Bazaar.`,
      },
      {
        '@type': 'FAQPage',
        '@id': `${pageUrl}#faq`,
        mainEntity: FAQS.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer,
          },
        })),
      },
      buildBreadcrumbListNode([
        { name: 'Home', url: SITE_URL },
        { name: 'Price List', url: absoluteUrl('/price-list') },
        { name: 'India Store Price Comparison', url: pageUrl },
      ]),
    ],
  };
}

export default function PriceComparisonPage() {
  const jsonLd = getJsonLd();

  const totalTrex = COMPARISON_ROWS.reduce((sum, r) => sum + r.trex, 0);
  const totalLowestOther = COMPARISON_ROWS.reduce((sum, r) => {
    const others = [r.tte, r.ttl, r.ttb].filter((x) => x != null);
    return sum + Math.min(...others);
  }, 0);
  const totalSaved = totalLowestOther - totalTrex;

  return (
    <div style={{ background: '#f7f3ec', color: '#111110', minHeight: '100vh' }}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <Navbar solid />

      <main style={{ maxWidth: '1100px', margin: '0 auto', padding: '112px 20px 72px' }}>
        <nav
          aria-label="Breadcrumb"
          style={{
            fontSize: '0.78rem',
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            opacity: 0.7,
            marginBottom: '18px',
          }}
        >
          <Link href="/" style={{ color: 'inherit', textDecoration: 'none' }}>Home</Link>
          {' / '}
          <Link href="/price-list" style={{ color: 'inherit', textDecoration: 'none' }}>Price List</Link>
          {' / '}
          <span>Store Price Comparison</span>
        </nav>

        <header style={{ marginBottom: '28px' }}>
          <div
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '0.72rem',
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              color: '#c85a32',
              fontWeight: 700,
              marginBottom: '10px',
            }}
          >
            [ VERIFIED PUBLIC PRICE CHECK · {CHECKED_DATE.toUpperCase()} ]
          </div>
          <h1
            style={{
              fontFamily: 'Playfair Display, serif',
              fontSize: 'clamp(2rem, 4vw, 3rem)',
              lineHeight: 1.12,
              margin: '0 0 14px',
            }}
          >
            TableTrex vs Table Tennis Empire, TT Lover &amp; TT Bazaar
          </h1>
          <p
            style={{
              fontSize: '1rem',
              lineHeight: 1.65,
              color: 'rgba(17,17,16,0.78)',
              maxWidth: '780px',
              margin: 0,
            }}
          >
            Transparent INR price comparison across 12 popular table tennis blades and rubbers in India — recorded directly from public store listings on <strong>{CHECKED_DATE}</strong>.
          </p>
        </header>

        {/* Summary KPI Strip */}
        <section
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '14px',
            marginBottom: '28px',
          }}
        >
          <div
            style={{
              background: '#111110',
              color: '#f7f3ec',
              padding: '20px',
              borderRadius: '14px',
            }}
          >
            <div style={{ fontSize: '0.72rem', letterSpacing: '0.08em', textTransform: 'uppercase', opacity: 0.72 }}>
              12-SKU Benchmark Savings
            </div>
            <div style={{ fontSize: '1.85rem', fontWeight: 800, color: '#ff8a50', marginTop: '6px' }}>
              {formatINR(totalSaved)}
            </div>
            <div style={{ fontSize: '0.78rem', opacity: 0.78, marginTop: '4px' }}>
              Lower vs lowest listed competitor across all 12 items
            </div>
          </div>

          <div
            style={{
              background: '#ffffff',
              border: '1px solid rgba(17,17,16,0.1)',
              padding: '20px',
              borderRadius: '14px',
            }}
          >
            <div style={{ fontSize: '0.72rem', letterSpacing: '0.08em', textTransform: 'uppercase', opacity: 0.65 }}>
              Broad Catalog Check (TT Bazaar)
            </div>
            <div style={{ fontSize: '1.85rem', fontWeight: 800, marginTop: '6px' }}>
              144 / 185 SKUs
            </div>
            <div style={{ fontSize: '0.78rem', opacity: 0.72, marginTop: '4px' }}>
              78% of exact-matched SKUs priced lower on TableTrex ({CHECKED_DATE})
            </div>
          </div>

          <div
            style={{
              background: '#ffffff',
              border: '1px solid rgba(17,17,16,0.1)',
              padding: '20px',
              borderRadius: '14px',
            }}
          >
            <div style={{ fontSize: '0.72rem', letterSpacing: '0.08em', textTransform: 'uppercase', opacity: 0.65 }}>
              Included With Every Order
            </div>
            <div style={{ fontSize: '1.15rem', fontWeight: 800, marginTop: '10px', lineHeight: 1.35 }}>
              GST Invoice + Hologram Photo Proof
            </div>
            <div style={{ fontSize: '0.78rem', opacity: 0.72, marginTop: '4px' }}>
              Free VOC-free assembly on blade + rubber combos
            </div>
          </div>
        </section>

        {/* Main Comparison Table */}
        <section
          aria-label="Live INR Price Comparison Table"
          style={{
            background: '#ffffff',
            borderRadius: '16px',
            border: '1px solid rgba(17,17,16,0.1)',
            overflowX: 'auto',
            marginBottom: '22px',
          }}
        >
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              minWidth: '720px',
              fontSize: '0.9rem',
              textAlign: 'left',
            }}
          >
            <thead>
              <tr style={{ background: '#111110', color: '#f7f3ec' }}>
                <th style={{ padding: '14px 16px' }}>Product</th>
                <th style={{ padding: '14px 16px', color: '#ff8a50' }}>TableTrex</th>
                <th style={{ padding: '14px 16px' }}>TT Empire</th>
                <th style={{ padding: '14px 16px' }}>TT Lover</th>
                <th style={{ padding: '14px 16px' }}>TT Bazaar</th>
                <th style={{ padding: '14px 16px' }}>Savings vs Lowest</th>
              </tr>
            </thead>
            <tbody>
              {COMPARISON_ROWS.map((row) => {
                const others = [row.tte, row.ttl, row.ttb].filter((x) => x != null);
                const lowestOther = Math.min(...others);
                const saved = lowestOther - row.trex;
                return (
                  <tr
                    key={row.id}
                    style={{ borderBottom: '1px solid rgba(17,17,16,0.08)' }}
                  >
                    <td style={{ padding: '13px 16px', fontWeight: 700 }}>
                      <Link
                        href={`/products/${row.id}`}
                        style={{ color: '#111110', textDecoration: 'none' }}
                      >
                        {row.name}
                      </Link>
                      <div style={{ fontSize: '0.72rem', fontWeight: 500, opacity: 0.6 }}>
                        {row.category}
                      </div>
                    </td>
                    <td style={{ padding: '13px 16px', fontWeight: 800, color: '#c85a32' }}>
                      {formatINR(row.trex)}
                    </td>
                    <td style={{ padding: '13px 16px', color: 'rgba(17,17,16,0.75)' }}>
                      {row.tte ? formatINR(row.tte) : '—'}
                    </td>
                    <td style={{ padding: '13px 16px', color: 'rgba(17,17,16,0.75)' }}>
                      {row.ttl ? formatINR(row.ttl) : '—'}
                    </td>
                    <td style={{ padding: '13px 16px', color: 'rgba(17,17,16,0.75)' }}>
                      {row.ttb ? formatINR(row.ttb) : '—'}
                    </td>
                    <td style={{ padding: '13px 16px', fontWeight: 700, color: '#1b8a4b' }}>
                      Save {formatINR(saved)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr style={{ background: '#f6f1e7', fontWeight: 800 }}>
                <td style={{ padding: '14px 16px' }}>12-Item Combined Total</td>
                <td style={{ padding: '14px 16px', color: '#c85a32' }}>{formatINR(totalTrex)}</td>
                <td colSpan={3} style={{ padding: '14px 16px', color: 'rgba(17,17,16,0.72)' }}>
                  Sum of lowest listed competitor per item: {formatINR(totalLowestOther)}
                </td>
                <td style={{ padding: '14px 16px', color: '#1b8a4b' }}>
                  Save {formatINR(totalSaved)}
                </td>
              </tr>
            </tfoot>
          </table>
        </section>

        <p style={{ fontSize: '0.78rem', color: 'rgba(17,17,16,0.65)', lineHeight: 1.6, marginBottom: '36px' }}>
          <strong>Methodology &amp; Disclaimer:</strong> Prices above were collected from publicly visible Indian online product listings on <strong>{CHECKED_DATE}</strong> (excluding shipping charges or limited-time coupon codes). “—” means no exact matching listing was found in that store’s sitemap on that date. Competitor prices can change at any time. Table Tennis Empire, Table Tennis Lover, and Table Tennis Bazaar are independent retailers; their names and trademarks belong to their respective owners and are referenced solely for factual price comparison.
        </p>

        {/* FAQs */}
        <section aria-label="Price Comparison FAQs" style={{ marginBottom: '36px' }}>
          <h2 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.7rem', marginBottom: '16px' }}>
            Frequently Asked Questions
          </h2>
          <div style={{ display: 'grid', gap: '14px' }}>
            {FAQS.map((faq) => (
              <article
                key={faq.question}
                style={{
                  background: '#ffffff',
                  border: '1px solid rgba(17,17,16,0.1)',
                  borderRadius: '14px',
                  padding: '20px',
                }}
              >
                <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: '0 0 8px' }}>
                  {faq.question}
                </h3>
                <p style={{ fontSize: '0.9rem', lineHeight: 1.65, color: 'rgba(17,17,16,0.78)', margin: 0 }}>
                  {faq.answer}
                </p>
              </article>
            ))}
          </div>
        </section>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
          <Link
            href="/products"
            style={{
              padding: '13px 22px',
              borderRadius: '999px',
              background: '#111110',
              color: '#f7f3ec',
              textDecoration: 'none',
              fontSize: '0.8rem',
              fontWeight: 700,
              letterSpacing: '0.07em',
              textTransform: 'uppercase',
            }}
          >
            Browse All 461 Products →
          </Link>
          <Link
            href="/price-list"
            style={{
              padding: '13px 22px',
              borderRadius: '999px',
              border: '1px solid rgba(17,17,16,0.2)',
              color: '#111110',
              textDecoration: 'none',
              fontSize: '0.8rem',
              fontWeight: 700,
              letterSpacing: '0.07em',
              textTransform: 'uppercase',
            }}
          >
            Full 21-Brand Price List
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}

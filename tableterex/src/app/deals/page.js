import Link from 'next/link';
import Image from 'next/image';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import AddToBagMiniButton from '@/components/AddToBagMiniButton';
import ReferralGenerator from '@/components/ReferralGenerator';
import { ALL_PRODUCTS } from '@/data/allProducts';
import { PRO_COMBOS } from '@/data/combos';
import { formatINR } from '@/utils/pricing';
import {
  SITE_URL,
  SITE_NAME,
  DEFAULT_OG_IMAGE,
  absoluteUrl,
  buildBreadcrumbListNode,
  serializeJsonLd,
} from '@/utils/seo';

function normalizeText(value) {
  return String(value || '').replace(/\s+/g, ' ').trim();
}

function getRupeeSavings(product) {
  const mrp = Number(product?.mrpPrice) || 0;
  const price = Number(product?.numericPrice) || 0;
  return Math.max(0, mrp - price);
}

const topSavingsProGear = [...ALL_PRODUCTS]
  .filter(
    (p) =>
      (p.category === 'Blades' || p.category === 'Rubbers') &&
      p.inStock !== false &&
      getRupeeSavings(p) > 0
  )
  .sort((a, b) => (Number(b.stockQty) || 0) - (Number(a.stockQty) || 0) || getRupeeSavings(b) - getRupeeSavings(a))
  .slice(0, 8);

const readyBatsUnder2k = [...ALL_PRODUCTS]
  .filter(
    (p) => p.category === 'Ready Bats' && Number(p.numericPrice) <= 2000
  )
  .sort((a, b) => Number(Boolean(b.inStock)) - Number(Boolean(a.inStock)) || getRupeeSavings(b) - getRupeeSavings(a))
  .slice(0, 6);

const dealsItemList = [...topSavingsProGear, ...readyBatsUnder2k];

export const metadata = {
  title: 'Ready-Stock Table Tennis Highlights & Custom Kits India | TableTrex',
  description:
    'Ready-to-ship table tennis blades, rubbers, rackets under ₹2,000, and custom bat kits in India from Pune: Butterfly Tenergy 05 ₹5,450, Dignics 09C ₹6,800, TSP Curl P-3 ₹1,800, Dawei 388D OX ₹1,200, Yinhe Qing OX ₹900.',
  keywords: [
    'table tennis ready stock india',
    'butterfly racket price india',
    'table tennis bat under 2000 india',
    'pro table tennis custom kits',
    'TableTrex India',
  ],
  alternates: {
    canonical: '/deals',
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    siteName: SITE_NAME,
    url: absoluteUrl('/deals'),
    title: 'TableTrex Ready-Stock Blades, Rubbers & Custom Kits India',
    description:
      'Direct INR prices on blades, rubbers, sub-₹2,000 rackets, and custom bat kits across 20 global brands with Free VOC-Free Assembly.',
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        alt: 'TableTrex Ready-Stock Gear & Custom Kits',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'TableTrex Ready-Stock Blades, Rubbers & Custom Kits India',
    description:
      'Direct TableTrex INR prices on pro blades, rubbers, Ready Bats under ₹2,000, and 6 custom bat kits.',
    images: [DEFAULT_OG_IMAGE],
  },
};

function getDealsJsonLd() {
  const pageUrl = absoluteUrl('/deals');

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: 'TableTrex Ready-Stock Gear & Custom Kits',
        description: metadata.description,
        inLanguage: 'en-IN',
        isPartOf: { '@id': `${SITE_URL}/#website` },
        about: { '@id': `${SITE_URL}/#organization` },
        mainEntity: { '@id': `${pageUrl}#itemlist` },
      },
      buildBreadcrumbListNode([
        { name: 'Home', url: '/' },
        { name: 'Pro Deals & Savings', url: '/deals' },
      ]),
      {
        '@type': 'ItemList',
        '@id': `${pageUrl}#itemlist`,
        name: 'TableTrex Ready-Stock Blades, Rubbers & Ready Bats Under ₹2,000',
        url: pageUrl,
        numberOfItems: dealsItemList.length,
        itemListElement: dealsItemList.map((product, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          url: absoluteUrl(`/products/${product.id}`),
          name: `${normalizeText(product.name)} (${product.price})`,
        })),
      },
    ],
  };
}

export default function DealsPage() {
  const jsonLd = getDealsJsonLd();

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />

      <Navbar solid />

      <main className="deals-page">
        <style>{`
          .deals-page {
            background: #e7dfcf;
            color: #111110;
            min-height: 100vh;
            padding: calc(var(--nav-h, 72px) + 28px) 0 84px;
          }
          .deals-wrap {
            max-width: 1320px;
            margin: 0 auto;
            padding: 0 24px;
          }
          .deals-breadcrumb {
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
          .deals-breadcrumb a {
            color: #111110;
            text-decoration: none;
            border-bottom: 1px solid rgba(17, 17, 16, 0.25);
          }
          .deals-breadcrumb a:hover {
            color: #c85a32;
            border-color: #c85a32;
          }
          .deals-hero {
            background: #111110;
            color: #f5f0e6;
            border-radius: 12px;
            padding: 34px 32px;
            margin-bottom: 34px;
          }
          .deals-eyebrow {
            display: inline-block;
            font-size: 0.72rem;
            font-weight: 800;
            letter-spacing: 0.12em;
            text-transform: uppercase;
            color: #e06830;
            margin-bottom: 10px;
          }
          .deals-h1 {
            font-family: var(--font-display, 'Bebas Neue', sans-serif);
            font-size: clamp(2.2rem, 5vw, 4rem);
            line-height: 0.96;
            letter-spacing: 0.02em;
            margin: 0 0 14px;
            color: #ffffff;
          }
          .deals-hero-copy {
            font-size: 0.96rem;
            font-weight: 500;
            line-height: 1.65;
            color: rgba(245, 240, 230, 0.86);
            max-width: 840px;
            margin: 0 0 22px;
          }
          .deals-hero-actions {
            display: flex;
            flex-wrap: wrap;
            gap: 10px;
          }
          .deals-btn {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            padding: 11px 18px;
            border-radius: 6px;
            font-size: 0.76rem;
            font-weight: 800;
            letter-spacing: 0.08em;
            text-transform: uppercase;
            text-decoration: none;
          }
          .deals-btn-orange {
            background: #c85a32;
            color: #ffffff;
          }
          .deals-btn-dark {
            background: #111110;
            color: #f5f0e6;
          }
          .deals-btn-ghost {
            background: rgba(255, 255, 255, 0.08);
            color: #f5f0e6;
            border: 1px solid rgba(255, 255, 255, 0.25);
          }
          .deals-section {
            margin-top: 40px;
          }
          .deals-section-head {
            display: flex;
            flex-wrap: wrap;
            align-items: baseline;
            justify-content: space-between;
            gap: 12px;
            padding-bottom: 12px;
            border-bottom: 1.5px solid rgba(17, 17, 16, 0.16);
            margin-bottom: 20px;
          }
          .deals-h2 {
            font-family: var(--font-display, 'Bebas Neue', sans-serif);
            font-size: clamp(1.7rem, 3.2vw, 2.45rem);
            letter-spacing: 0.03em;
            color: #111110;
            margin: 0;
          }
          .deals-subnote {
            font-size: 0.78rem;
            font-weight: 700;
            color: #c85a32;
            text-transform: uppercase;
            letter-spacing: 0.06em;
          }
          .deals-grid-4 {
            display: grid;
            grid-template-columns: repeat(4, minmax(0, 1fr));
            gap: 18px;
          }
          .deals-grid-3 {
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 18px;
          }
          .deals-card {
            display: flex;
            flex-direction: column;
            background: #f5f0e6;
            border: 1px solid rgba(17, 17, 16, 0.13);
            border-radius: 10px;
            overflow: hidden;
            transition: transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
          }
          .deals-card:hover {
            transform: translateY(-2px);
            border-color: #c85a32;
            box-shadow: 0 10px 24px rgba(17, 17, 16, 0.08);
          }
          .deals-img-link {
            position: relative;
            background: #ffffff;
            aspect-ratio: 1 / 1;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 18px;
            border-bottom: 1px solid rgba(17, 17, 16, 0.08);
          }
          .deals-save-pill {
            position: absolute;
            top: 10px;
            left: 10px;
            background: #111110;
            color: #f5f0e6;
            font-size: 0.68rem;
            font-weight: 800;
            letter-spacing: 0.05em;
            padding: 4px 8px;
            border-radius: 4px;
            text-transform: uppercase;
          }
          .deals-pct-pill {
            position: absolute;
            top: 10px;
            right: 10px;
            background: #c85a32;
            color: #ffffff;
            font-size: 0.68rem;
            font-weight: 800;
            padding: 4px 8px;
            border-radius: 4px;
          }
          .deals-card-body {
            display: flex;
            flex-direction: column;
            flex: 1;
            padding: 15px;
            gap: 8px;
          }
          .deals-badge {
            font-size: 0.68rem;
            font-weight: 700;
            letter-spacing: 0.08em;
            text-transform: uppercase;
            color: #6b6558;
          }
          .deals-name-link {
            font-size: 0.96rem;
            font-weight: 700;
            line-height: 1.35;
            color: #111110;
            text-decoration: none;
          }
          .deals-name-link:hover {
            color: #c85a32;
          }
          .deals-price-row {
            display: flex;
            flex-wrap: wrap;
            align-items: baseline;
            gap: 8px;
            margin-top: auto;
            padding-top: 4px;
          }
          .deals-price {
            font-size: 1.08rem;
            font-weight: 800;
            color: #111110;
          }
          .deals-mrp {
            font-size: 0.8rem;
            color: #7b7466;
            text-decoration: line-through;
          }
          .deals-card-actions {
            display: grid;
            grid-template-columns: 1fr auto;
            gap: 8px;
            padding-top: 10px;
            border-top: 1px dashed rgba(17, 17, 16, 0.14);
          }
          .deals-mini-bag {
            background: #111110;
            color: #f5f0e6;
            border: none;
            border-radius: 6px;
            padding: 9px 12px;
            font-size: 0.72rem;
            font-weight: 800;
            letter-spacing: 0.06em;
            text-transform: uppercase;
            cursor: pointer;
          }
          .deals-mini-bag:hover {
            background: #c85a32;
          }
          .deals-view-btn {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            padding: 9px 12px;
            border-radius: 6px;
            border: 1px solid rgba(17, 17, 16, 0.24);
            color: #111110;
            font-size: 0.72rem;
            font-weight: 700;
            text-decoration: none;
            text-transform: uppercase;
          }
          .deals-combo-card {
            background: #171715;
            color: #f5f0e6;
            border-radius: 10px;
            padding: 20px;
            display: flex;
            flex-direction: column;
            gap: 10px;
            border: 1px solid rgba(255, 255, 255, 0.12);
          }
          .deals-combo-kicker {
            font-size: 0.68rem;
            font-weight: 800;
            letter-spacing: 0.1em;
            text-transform: uppercase;
            color: #e06830;
          }
          .deals-combo-title {
            font-size: 1.15rem;
            font-weight: 800;
            color: #ffffff;
            margin: 0;
          }
          .deals-combo-desc {
            font-size: 0.84rem;
            line-height: 1.55;
            color: rgba(245, 240, 230, 0.78);
            margin: 0;
          }
          .deals-combo-parts {
            margin: 0;
            padding-left: 16px;
            font-size: 0.82rem;
            line-height: 1.6;
            color: rgba(245, 240, 230, 0.9);
          }
          .deals-combo-foot {
            margin-top: auto;
            padding-top: 12px;
            border-top: 1px dashed rgba(255, 255, 255, 0.18);
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
            flex-wrap: wrap;
          }
          .deals-cta-band {
            margin-top: 48px;
            background: #f5f0e6;
            border: 1.5px solid rgba(17, 17, 16, 0.18);
            border-radius: 12px;
            padding: 28px;
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: space-between;
            gap: 18px;
          }
          @media (max-width: 1120px) {
            .deals-grid-4 {
              grid-template-columns: repeat(3, minmax(0, 1fr));
            }
          }
          @media (max-width: 820px) {
            .deals-grid-4,
            .deals-grid-3 {
              grid-template-columns: repeat(2, minmax(0, 1fr));
            }
          }
          @media (max-width: 540px) {
            .deals-wrap {
              padding: 0 14px;
            }
            .deals-hero {
              padding: 22px 16px;
            }
            .deals-grid-4 {
              grid-template-columns: repeat(2, minmax(0, 1fr));
              gap: 10px;
            }
            .deals-grid-3 {
              grid-template-columns: minmax(0, 1fr);
            }
            .deals-card-body {
              padding: 10px;
            }
            .deals-card-actions {
              display: flex;
              flex-direction: column;
              gap: 6px;
              width: 100%;
            }
            .deals-card-actions > * {
              width: 100%;
              box-sizing: border-box;
              justify-content: center;
              white-space: nowrap;
              font-size: 0.72rem;
              padding: 9px 10px;
              text-align: center;
            }
            .deals-hero-actions {
              flex-wrap: wrap;
              gap: 8px;
            }
            .deals-hero-actions > * {
              white-space: nowrap;
              padding: 9px 14px;
              font-size: 0.72rem;
            }
          }
          /* Minimal cream editorial alignment */
          .deals-page {
            background: #FAF7F0;
            overflow-x: clip;
          }
          .deals-hero {
            background: #F0EBE1;
            color: #111110;
            border: 1px solid rgba(17, 17, 16, 0.09);
            border-radius: 18px;
          }
          .deals-eyebrow {
            color: #C9561E;
          }
          .deals-h1,
          .deals-h2 {
            font-family: 'Plus Jakarta Sans', var(--font-sans, sans-serif);
            font-weight: 800;
            letter-spacing: -0.025em;
            line-height: 1.12;
            color: #111110;
          }
          .deals-hero-copy {
            color: #3f3b33;
          }
          .deals-btn {
            border-radius: 999px;
          }
          .deals-btn-ghost {
            background: #FFFFFF;
            color: #111110;
            border: 1px solid rgba(17, 17, 16, 0.15);
          }
          .deals-btn-orange {
            background: #111110;
            color: #FAF7F0;
          }
          .deals-card {
            background: #FFFFFF;
            border: 1px solid rgba(17, 17, 16, 0.08);
            border-radius: 14px;
          }
          .deals-img-link {
            aspect-ratio: 4 / 5;
            background: #F0EBE1;
          }
          .deals-combo-card {
            background: #F0EBE1;
            color: #111110;
            border: 1px solid rgba(17, 17, 16, 0.1);
            border-radius: 16px;
          }
          .deals-combo-parts,
          .deals-combo-card p {
            color: #2b2924;
          }
          .deals-combo-foot {
            border-top-color: rgba(17, 17, 16, 0.12);
          }
        `}</style>

        <div className="deals-wrap">
          <nav className="deals-breadcrumb" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Pro Deals &amp; Savings Hub</span>
          </nav>

          <header className="deals-hero">
            <span className="deals-eyebrow">
              [ READY-STOCK CATALOG · DIRECT INR PRICES · PUNE, INDIA ]
            </span>
            <h1 className="deals-h1">
              Ready-Stock Blades, Rubbers &amp; Custom Bat Kits
            </h1>
            <p className="deals-hero-copy">
              Direct TableTrex India INR prices on genuine Butterfly, Nittaku, Donic &amp; Yasaka
              equipment — with live hologram proof, GST tax invoice, Free VOC-Free Assembly &amp; 4–5 day Pan-India shipping.
            </p>
            <div className="deals-hero-actions">
              <a href="#pro-savings" className="deals-btn deals-btn-orange">
                Featured Pro Gear
              </a>
              <a href="#under-2000" className="deals-btn deals-btn-ghost">
                Ready Bats Under ₹2,000
              </a>
              <a href="#pro-combos" className="deals-btn deals-btn-ghost">
                6 Custom Bat Kits
              </a>
              <Link href="/builder" className="deals-btn deals-btn-ghost">
                Custom Bat Builder →
              </Link>
              <Link href="/academy" className="deals-btn deals-btn-ghost">
                Academy &amp; Club Orders →
              </Link>
            </div>
          </header>

          {/* 1. Top 8 Biggest Rupee Savings Pro Blades & Rubbers */}
          <section id="pro-savings" className="deals-section" aria-labelledby="pro-savings-heading">
            <div className="deals-section-head">
              <h2 id="pro-savings-heading" className="deals-h2">
                Featured Pro Blades &amp; Rubbers
              </h2>
              <span className="deals-subnote">
                In ready stock · GST inclusive
              </span>
            </div>

            <div className="deals-grid-4">
              {topSavingsProGear.map((product) => {
                const cleanName = normalizeText(product.name);
                return (
                  <article key={product.id} className="deals-card">
                    <Link href={`/products/${product.id}`} className="deals-img-link">
                      <Image
                        src={product.image}
                        alt={`${cleanName} — ${product.brand} ${product.category}`}
                        width={260}
                        height={260}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'contain',
                        }}
                      />
                    </Link>

                    <div className="deals-card-body">
                      <span className="deals-badge">
                        {product.brand} · {product.category}
                      </span>
                      <Link
                        href={`/products/${product.id}`}
                        className="deals-name-link"
                      >
                        {cleanName}
                      </Link>
                      <div className="deals-price-row">
                        <span className="deals-price">{product.price}</span>
                      </div>
                      <div className="deals-card-actions">
                        <AddToBagMiniButton
                          product={product}
                          label="Add to Bag"
                          className="deals-mini-bag"
                        />
                        <Link
                          href={`/products/${product.id}`}
                          className="deals-view-btn"
                        >
                          Specs →
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* 2. Top 6 Ready Bats Under ₹2,000 */}
          <section id="under-2000" className="deals-section" aria-labelledby="under-2k-heading">
            <div className="deals-section-head">
              <h2 id="under-2k-heading" className="deals-h2">
                Top 6 Ready Bats Under ₹2,000
              </h2>
              <Link
                href="/collections/table-tennis-rackets-under-2000-india"
                className="deals-subnote"
                style={{ textDecoration: 'none' }}
              >
                See All Under ₹2,000 →
              </Link>
            </div>

            <div className="deals-grid-3">
              {readyBatsUnder2k.map((product) => {
                const cleanName = normalizeText(product.name);
                return (
                  <article key={product.id} className="deals-card">
                    <Link href={`/products/${product.id}`} className="deals-img-link">
                      <Image
                        src={product.image}
                        alt={`${cleanName} — ${product.brand} Ready Bat`}
                        width={260}
                        height={260}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'contain',
                        }}
                      />
                    </Link>

                    <div className="deals-card-body">
                      <span className="deals-badge">
                        {product.brand} · Ready Bat
                      </span>
                      <Link
                        href={`/products/${product.id}`}
                        className="deals-name-link"
                      >
                        {cleanName}
                      </Link>
                      <div className="deals-price-row">
                        <span className="deals-price">{product.price}</span>
                      </div>
                      <div className="deals-card-actions">
                        <AddToBagMiniButton
                          product={product}
                          label="Add to Bag"
                          className="deals-mini-bag"
                        />
                        <Link
                          href={`/products/${product.id}`}
                          className="deals-view-btn"
                        >
                          Specs →
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* 3. All 6 PRO_COMBOS Custom Bat Kits */}
          <section id="pro-combos" className="deals-section" aria-labelledby="pro-combos-heading">
            <div className="deals-section-head">
              <h2 id="pro-combos-heading" className="deals-h2">
                All 6 Custom Bat Kits (Free VOC-Free Assembly &amp; Edge Tape)
              </h2>
              <Link
                href="/builder"
                className="deals-subnote"
                style={{ textDecoration: 'none' }}
              >
                Open Interactive Bat Builder →
              </Link>
            </div>

            <div className="deals-grid-3">
              {PRO_COMBOS.map((combo) => (
                <article key={combo.id} className="deals-combo-card">
                  <span className="deals-combo-kicker">
                    {combo.num} · {combo.intent}
                  </span>
                  <h3 className="deals-combo-title">{combo.name}</h3>
                  <p className="deals-combo-desc">{combo.desc}</p>
                  <ul className="deals-combo-parts">
                    <li>Blade: {combo.blade}</li>
                    <li>
                      FH: {combo.fhRubber} ({combo.fhColor} · {combo.fhThickness})
                    </li>
                    <li>
                      BH: {combo.bhRubber} ({combo.bhColor} · {combo.bhThickness})
                    </li>
                  </ul>
                  <div className="deals-combo-foot">
                    <div>
                      <div style={{ fontSize: '1.12rem', fontWeight: 800 }}>
                        {formatINR(combo.totalNumeric)}
                      </div>
                      <div
                        style={{
                          fontSize: '0.72rem',
                          color: '#ffb18b',
                          fontWeight: 700,
                        }}
                      >
                        {combo.assemblyPerks}
                      </div>
                    </div>
                    <Link
                      href={`/builder?preset=${combo.id}`}
                      className="deals-btn deals-btn-orange"
                      style={{ padding: '9px 14px', fontSize: '0.72rem' }}
                    >
                      Customize Kit →
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="deals-cta-band" aria-label="Custom Builder and Academy Bulk Links">
            <div>
              <h2 className="deals-h2" style={{ marginBottom: 6 }}>
                Building a Custom Racket or Ordering for an Academy?
              </h2>
              <p style={{ margin: 0, fontSize: '0.92rem', color: '#3b372f' }}>
                Use our interactive 3-piece builder for free VOC-free workshop gluing, or
                unlock an extra 5%–12% institutional discount with GST billing.
              </p>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <Link href="/builder" className="deals-btn deals-btn-orange">
                Launch Bat Builder →
              </Link>
              <Link href="/academy" className="deals-btn deals-btn-dark">
                Academy Bulk Estimator →
              </Link>
            </div>
          </section>

          <div style={{ marginTop: 32 }}>
            <ReferralGenerator />
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}

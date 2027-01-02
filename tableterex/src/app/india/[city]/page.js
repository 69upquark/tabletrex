import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import AddToBagMiniButton from '@/components/AddToBagMiniButton';
import {
  INDIA_CITIES,
  getCityBySlug,
  getCityFeaturedProducts,
} from '@/data/cities';
import { PRO_COMBOS } from '@/data/combos';
import { formatINR } from '@/utils/pricing';
import { WHATSAPP_PHONE } from '@/utils/whatsapp';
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

function getCityWhatsAppUrl(city) {
  const message = [
    `Hi TableTrex! 👋 I'm ordering from ${city.name}, ${city.state}.`,
    '',
    `Please help me with gear recommendations / stock availability for ${city.deliveryEta} dispatch (Insured Express Shipping from Pune).`,
    '',
    'Looking for: Ready Bat / Custom Blade + Rubber Setup / Academy Bulk Order',
  ].join('\n');

  return `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(message)}`;
}

function getCityJsonLd(city, products) {
  const pageUrl = absoluteUrl(`/india/${city.slug}`);

  const graph = [
    {
      '@type': 'WebPage',
      '@id': `${pageUrl}#webpage`,
      url: pageUrl,
      name: `Table Tennis Equipment in ${city.name}, ${city.state} | ${SITE_NAME}`,
      description: `Buy genuine table tennis blades, rubbers & rackets across 20 global brands (Butterfly, Nittaku, Donic, Yasaka, Victas, Andro, Stiga, XIOM, DHS, Yinhe & more) in ${city.name} with ${city.deliveryEta} delivery and insured express shipping from Pune.`,
      inLanguage: 'en-IN',
      dateModified: '2026-12-20T12:00:00.000Z',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      about: { '@id': `${SITE_URL}/#organization` },
      speakable: {
        '@type': 'SpeakableSpecification',
        cssSelector: ['h1', '.city-lead'],
      },
    },
    {
      '@type': 'Service',
      '@id': `${pageUrl}#service`,
      name: `Table Tennis Equipment Delivery & Custom Assembly in ${city.name}`,
      serviceType: 'Sporting Goods Retail & Custom Racket Assembly',
      provider: { '@id': `${SITE_URL}/#organization` },
      areaServed: {
        '@type': 'City',
        name: city.name,
        containedInPlace: {
          '@type': 'State',
          name: city.state,
          containedInPlace: {
            '@type': 'Country',
            name: 'India',
          },
        },
      },
    },
    buildBreadcrumbListNode([
      { name: 'Home', url: '/' },
      { name: 'India Delivery Hubs', url: '/shipping-policy' },
      { name: `${city.name}, ${city.state}`, url: `/india/${city.slug}` },
    ]),
    {
      '@type': 'ItemList',
      '@id': `${pageUrl}#featured`,
      name: `Top Table Tennis Gear Delivered to ${city.name}`,
      url: pageUrl,
      numberOfItems: products.length,
      itemListElement: products.map((product, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        url: absoluteUrl(`/products/${product.id}`),
        name: `${normalizeText(product.name)} (${product.price})`,
      })),
    },
  ];

  if (Array.isArray(city.faqs) && city.faqs.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: city.faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}

export function generateStaticParams() {
  return INDIA_CITIES.map((city) => ({
    city: city.slug,
  }));
}

export async function generateMetadata({ params }) {
  const resolvedParams = await params;
  const city = getCityBySlug(resolvedParams?.city);

  if (!city) {
    return {
      title: 'City Hub Not Found',
      robots: { index: false, follow: false },
    };
  }

  const canonicalPath = `/india/${city.slug}`;
  const title = `Table Tennis Rackets, Blades & Rubbers in ${city.name} — ${city.deliveryEta}`;
  const description = `Shop 100% genuine Butterfly, Nittaku, Donic & Yasaka table tennis gear in ${city.name}, ${city.state}. ${city.deliveryEta} dispatch from Pune with Insured Pan-India Express Shipping & free VOC-free bat assembly.`;

  return {
    title,
    description,
    keywords: [
      `table tennis equipment ${city.name.toLowerCase()}`,
      `table tennis bat ${city.name.toLowerCase()}`,
      `butterfly table tennis ${city.name.toLowerCase()}`,
      `table tennis shop ${city.name.toLowerCase()}`,
      `table tennis academy bulk ${city.name.toLowerCase()}`,
      'TableTrex India',
    ],
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      type: 'website',
      locale: 'en_IN',
      siteName: SITE_NAME,
      url: absoluteUrl(canonicalPath),
      title: `${title} | ${SITE_NAME}`,
      description,
      images: [
        {
          url: DEFAULT_OG_IMAGE,
          alt: `TableTrex Table Tennis Equipment Delivery in ${city.name}`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} | ${SITE_NAME}`,
      description,
      images: [DEFAULT_OG_IMAGE],
    },
  };
}

export default async function IndiaCityHubPage({ params }) {
  const resolvedParams = await params;
  const city = getCityBySlug(resolvedParams?.city);

  if (!city) {
    notFound();
  }

  const featuredProducts = getCityFeaturedProducts(city);
  const featuredCombos = [PRO_COMBOS[0], PRO_COMBOS[2], PRO_COMBOS[4]].filter(Boolean);
  const jsonLd = getCityJsonLd(city, featuredProducts);
  const cityWhatsAppUrl = getCityWhatsAppUrl(city);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />

      <Navbar solid />

      <main className="city-page">
        <style>{`
          .city-page {
            background: #e7dfcf;
            color: #111110;
            min-height: 100vh;
            padding: calc(var(--nav-h, 72px) + 28px) 0 84px;
          }
          .city-wrap {
            max-width: 1320px;
            margin: 0 auto;
            padding: 0 24px;
          }
          .city-breadcrumb {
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
          .city-breadcrumb a {
            color: #111110;
            text-decoration: none;
            border-bottom: 1px solid rgba(17, 17, 16, 0.25);
          }
          .city-breadcrumb a:hover {
            color: #c85a32;
            border-color: #c85a32;
          }
          .city-hero {
            background: #111110;
            color: #f5f0e6;
            border-radius: 12px;
            padding: 34px 32px;
            margin-bottom: 24px;
          }
          .city-eyebrow {
            display: inline-block;
            font-size: 0.72rem;
            font-weight: 800;
            letter-spacing: 0.12em;
            text-transform: uppercase;
            color: #e06830;
            margin-bottom: 10px;
          }
          .city-h1 {
            font-family: var(--font-display, 'Bebas Neue', sans-serif);
            font-size: clamp(2.2rem, 4.8vw, 3.8rem);
            line-height: 0.96;
            letter-spacing: 0.02em;
            margin: 0 0 14px;
            color: #ffffff;
          }
          .city-eta-strip {
            display: flex;
            flex-wrap: wrap;
            gap: 10px;
            margin-bottom: 18px;
          }
          .city-eta-pill {
            display: inline-flex;
            align-items: center;
            padding: 6px 12px;
            border-radius: 6px;
            font-size: 0.76rem;
            font-weight: 700;
            letter-spacing: 0.04em;
            background: rgba(255, 255, 255, 0.1);
            color: #f5f0e6;
            border: 1px solid rgba(255, 255, 255, 0.16);
          }
          .city-eta-pill-accent {
            background: rgba(200, 90, 50, 0.22);
            border-color: rgba(224, 104, 48, 0.55);
            color: #ffb18b;
          }
          .city-hero-copy {
            font-size: 0.96rem;
            font-weight: 500;
            line-height: 1.65;
            color: rgba(245, 240, 230, 0.86);
            max-width: 880px;
            margin: 0 0 22px;
          }
          .city-hero-actions {
            display: flex;
            flex-wrap: wrap;
            gap: 12px;
          }
          .city-btn {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            padding: 12px 20px;
            border-radius: 6px;
            font-size: 0.78rem;
            font-weight: 800;
            letter-spacing: 0.08em;
            text-transform: uppercase;
            text-decoration: none;
            transition: transform 0.18s ease, background 0.18s ease;
          }
          .city-btn:hover {
            transform: translateY(-1px);
          }
          .city-btn-wa {
            background: #25d366;
            color: #111110;
          }
          .city-btn-orange {
            background: #c85a32;
            color: #ffffff;
          }
          .city-btn-ghost {
            background: rgba(255, 255, 255, 0.08);
            color: #f5f0e6;
            border: 1px solid rgba(255, 255, 255, 0.25);
          }
          .city-climate-box {
            background: #f5f0e6;
            border: 1.5px solid rgba(17, 17, 16, 0.16);
            border-left: 5px solid #c85a32;
            border-radius: 10px;
            padding: 20px 24px;
            margin-bottom: 36px;
          }
          .city-climate-kicker {
            display: block;
            font-size: 0.72rem;
            font-weight: 800;
            letter-spacing: 0.1em;
            text-transform: uppercase;
            color: #c85a32;
            margin-bottom: 6px;
          }
          .city-climate-text {
            margin: 0;
            font-size: 0.92rem;
            font-weight: 500;
            line-height: 1.65;
            color: #24211b;
          }
          .city-section-head {
            display: flex;
            flex-wrap: wrap;
            align-items: baseline;
            justify-content: space-between;
            gap: 12px;
            margin: 36px 0 18px;
          }
          .city-h2 {
            font-family: var(--font-display, 'Bebas Neue', sans-serif);
            font-size: clamp(1.7rem, 3.2vw, 2.4rem);
            letter-spacing: 0.03em;
            color: #111110;
            margin: 0;
          }
          .city-sublink {
            font-size: 0.78rem;
            font-weight: 800;
            letter-spacing: 0.08em;
            text-transform: uppercase;
            color: #c85a32;
            text-decoration: none;
          }
          .city-grid {
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 18px;
          }
          .city-card {
            display: flex;
            flex-direction: column;
            background: #f5f0e6;
            border: 1px solid rgba(17, 17, 16, 0.13);
            border-radius: 10px;
            overflow: hidden;
            transition: transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
          }
          .city-card:hover {
            transform: translateY(-2px);
            border-color: #c85a32;
            box-shadow: 0 10px 24px rgba(17, 17, 16, 0.08);
          }
          .city-img-link {
            position: relative;
            background: #ffffff;
            aspect-ratio: 1 / 1;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 18px;
            border-bottom: 1px solid rgba(17, 17, 16, 0.08);
          }
          .city-discount {
            position: absolute;
            top: 10px;
            right: 10px;
            background: #c85a32;
            color: #ffffff;
            font-size: 0.68rem;
            font-weight: 800;
            letter-spacing: 0.06em;
            padding: 3px 8px;
            border-radius: 4px;
            text-transform: uppercase;
          }
          .city-card-body {
            display: flex;
            flex-direction: column;
            flex: 1;
            padding: 16px;
            gap: 8px;
          }
          .city-badge {
            font-size: 0.68rem;
            font-weight: 700;
            letter-spacing: 0.08em;
            text-transform: uppercase;
            color: #6b6558;
          }
          .city-name-link {
            font-size: 0.98rem;
            font-weight: 700;
            line-height: 1.35;
            color: #111110;
            text-decoration: none;
          }
          .city-name-link:hover {
            color: #c85a32;
          }
          .city-price-row {
            display: flex;
            align-items: baseline;
            gap: 8px;
            margin-top: auto;
            padding-top: 4px;
          }
          .city-price {
            font-size: 1.08rem;
            font-weight: 800;
            color: #111110;
          }
          .city-mrp {
            font-size: 0.82rem;
            color: #7b7466;
            text-decoration: line-through;
          }
          .city-card-actions {
            display: grid;
            grid-template-columns: 1fr auto;
            gap: 8px;
            padding-top: 10px;
            border-top: 1px dashed rgba(17, 17, 16, 0.14);
          }
          .city-mini-bag {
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
          .city-mini-bag:hover {
            background: #c85a32;
          }
          .city-view-btn {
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
          .city-combo-card {
            background: #171715;
            color: #f5f0e6;
            border-radius: 10px;
            padding: 20px;
            display: flex;
            flex-direction: column;
            gap: 10px;
            border: 1px solid rgba(255, 255, 255, 0.12);
          }
          .city-combo-tag {
            font-size: 0.68rem;
            font-weight: 800;
            letter-spacing: 0.1em;
            text-transform: uppercase;
            color: #e06830;
          }
          .city-combo-title {
            font-size: 1.15rem;
            font-weight: 800;
            margin: 0;
            color: #ffffff;
          }
          .city-combo-list {
            margin: 0;
            padding-left: 16px;
            font-size: 0.84rem;
            line-height: 1.6;
            color: rgba(245, 240, 230, 0.84);
          }
          .city-combo-foot {
            margin-top: auto;
            padding-top: 12px;
            border-top: 1px dashed rgba(255, 255, 255, 0.18);
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
            flex-wrap: wrap;
          }
          .city-faq-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
            gap: 16px;
          }
          .city-faq-item {
            background: #f5f0e6;
            border: 1px solid rgba(17, 17, 16, 0.12);
            border-radius: 10px;
            padding: 18px 20px;
          }
          .city-faq-q {
            font-size: 0.96rem;
            font-weight: 700;
            margin: 0 0 8px;
            color: #111110;
          }
          .city-faq-a {
            font-size: 0.88rem;
            font-weight: 500;
            line-height: 1.6;
            margin: 0;
            color: #36332c;
          }
          .city-hubs-wrap {
            margin-top: 42px;
            padding-top: 26px;
            border-top: 1.5px solid rgba(17, 17, 16, 0.16);
          }
          .city-hub-pills {
            display: flex;
            flex-wrap: wrap;
            gap: 8px;
            margin-top: 14px;
          }
          .city-hub-pill {
            display: inline-flex;
            align-items: center;
            padding: 7px 13px;
            border-radius: 999px;
            border: 1px solid rgba(17, 17, 16, 0.22);
            background: rgba(255, 255, 255, 0.55);
            color: #111110;
            font-size: 0.76rem;
            font-weight: 700;
            text-decoration: none;
          }
          .city-hub-pill:hover {
            border-color: #c85a32;
            color: #c85a32;
          }
          .city-hub-pill-active {
            background: #111110;
            color: #f5f0e6;
            border-color: #111110;
          }
          @media (max-width: 980px) {
            .city-grid {
              grid-template-columns: repeat(2, minmax(0, 1fr));
            }
          }
          @media (max-width: 600px) {
            .city-wrap {
              padding: 0 14px;
            }
            .city-hero {
              padding: 22px 16px;
            }
            .city-grid {
              grid-template-columns: repeat(2, minmax(0, 1fr));
              gap: 10px;
            }
            .city-card-body {
              padding: 10px;
            }
            .city-card-actions {
              flex-direction: column;
            }
            .city-card-actions > * {
              width: 100%;
              justify-content: center;
            }
            .city-hub-pills {
              flex-wrap: nowrap;
              overflow-x: auto;
              scrollbar-width: none;
              padding-bottom: 6px;
            }
            .city-hub-pills::-webkit-scrollbar {
              display: none;
            }
            .city-hub-pill {
              flex: 0 0 auto;
              white-space: nowrap;
              min-height: 38px;
            }
          }
          /* Minimal cream editorial alignment */
          .city-page {
            background: #FAF7F0;
            overflow-x: clip;
          }
          .city-hero {
            background: #F0EBE1;
            color: #111110;
            border: 1px solid rgba(17, 17, 16, 0.09);
            border-radius: 18px;
          }
          .city-eyebrow {
            color: #C9561E;
          }
          .city-hero-copy,
          .city-hero p {
            color: #3f3b33;
          }
          .city-btn {
            border-radius: 999px;
          }
          .city-btn-ghost {
            background: #FFFFFF;
            color: #111110;
            border: 1px solid rgba(17, 17, 16, 0.15);
          }
          .city-h1,
          .city-h2 {
            font-family: 'Plus Jakarta Sans', var(--font-sans, sans-serif);
            font-weight: 800;
            letter-spacing: -0.025em;
            line-height: 1.12;
            color: #111110;
          }
          .city-card,
          .city-faq-item {
            background: #FFFFFF;
            border: 1px solid rgba(17, 17, 16, 0.08);
            border-radius: 14px;
          }
          .city-img-link {
            aspect-ratio: 4 / 5;
            background: #F0EBE1;
          }
          .city-combo-card {
            background: #F0EBE1;
            color: #111110;
            border: 1px solid rgba(17, 17, 16, 0.1);
            border-radius: 16px;
          }
          .city-combo-list,
          .city-combo-title {
            color: #111110;
          }
        `}</style>

        <div className="city-wrap">
          <nav className="city-breadcrumb" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <Link href="/shipping-policy">India Delivery Hubs</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">
              {city.name}, {city.state}
            </span>
          </nav>

          <header className="city-hero">
            <span className="city-eyebrow">
              [ TABLETREX {city.name.toUpperCase()} HUB · PUNE EXPRESS DISPATCH ]
            </span>
            <h1 className="city-h1">
              Table Tennis Blades, Rubbers &amp; Rackets in {city.name}
            </h1>
            <div className="city-eta-strip">
              <span className="city-eta-pill city-eta-pill-accent">
                🚚 {city.deliveryEta}
              </span>
              <span className="city-eta-pill">
                Insured Express Shipping from Pune
              </span>
              <span className="city-eta-pill">📦 {city.courierPartner}</span>
            </div>
            <p className="city-hero-copy">{city.localFocus}</p>
            <div className="city-hero-actions">
              <a
                href={cityWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="city-btn city-btn-wa"
              >
                WhatsApp {city.name} Desk →
              </a>
              <Link href="/builder" className="city-btn city-btn-orange">
                Custom Bat Builder →
              </Link>
              <Link href="/academy" className="city-btn city-btn-ghost">
                Academy &amp; School Bulk Quote
              </Link>
            </div>
          </header>

          <section
            className="city-climate-box"
            aria-label={`${city.name} Climate Rubber Care Advice`}
          >
            <span className="city-climate-kicker">
              🌡️ {city.name} Climate &amp; Humidity Rubber Care Tip
            </span>
            <p className="city-climate-text">{city.climateTip}</p>
          </section>

          <section aria-labelledby="city-featured-heading">
            <div className="city-section-head">
              <h2 id="city-featured-heading" className="city-h2">
                Top Curated Gear for {city.name} Players (Starter to Pro)
              </h2>
              <Link href="/products" className="city-sublink">
                Browse All 389 Products →
              </Link>
            </div>

            <div className="city-grid">
              {featuredProducts.map((product) => {
                const cleanName = normalizeText(product.name);

                return (
                  <article key={product.id} className="city-card">
                    <Link
                      href={`/products/${product.id}`}
                      className="city-img-link"
                    >
                      <Image
                        src={product.image}
                        alt={`${cleanName} — ${product.brand} ${product.category}`}
                        width={280}
                        height={280}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'contain',
                        }}
                      />
                    </Link>

                    <div className="city-card-body">
                      <span className="city-badge">
                        {product.brand} · {product.category}
                      </span>
                      <Link
                        href={`/products/${product.id}`}
                        className="city-name-link"
                      >
                        {cleanName}
                      </Link>
                      <div className="city-price-row">
                        <span className="city-price">{product.price}</span>
                      </div>
                      <div className="city-card-actions">
                        <AddToBagMiniButton
                          product={product}
                          label="Add to Bag"
                          className="city-mini-bag"
                        />
                        <Link
                          href={`/products/${product.id}`}
                          className="city-view-btn"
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

          <section aria-labelledby="city-combos-heading">
            <div className="city-section-head">
              <h2 id="city-combos-heading" className="city-h2">
                Custom Assembled Pro Combos (Free VOC-Free Gluing)
              </h2>
              <Link href="/builder" className="city-sublink">
                Open Interactive Bat Builder →
              </Link>
            </div>

            <div className="city-grid">
              {featuredCombos.map((combo) => (
                <article key={combo.id} className="city-combo-card">
                  <span className="city-combo-tag">
                    {combo.num} · {combo.style} · {combo.level}
                  </span>
                  <h3 className="city-combo-title">{combo.name}</h3>
                  <ul className="city-combo-list">
                    <li>Blade: {combo.blade}</li>
                    <li>
                      FH: {combo.fhRubber} ({combo.fhColor} · {combo.fhThickness})
                    </li>
                    <li>
                      BH: {combo.bhRubber} ({combo.bhColor} · {combo.bhThickness})
                    </li>
                  </ul>
                  <div className="city-combo-foot">
                    <div>
                      <div style={{ fontSize: '1.1rem', fontWeight: 800 }}>
                        {formatINR(combo.totalNumeric)}
                      </div>
                      <div
                        style={{
                          fontSize: '0.72rem',
                          color: '#ffb18b',
                          fontWeight: 700,
                        }}
                      >
                        Free Assembly &amp; Edge Tape
                      </div>
                    </div>
                    <Link
                      href={`/builder?preset=${combo.id}`}
                      className="city-btn city-btn-orange"
                      style={{ padding: '9px 14px', fontSize: '0.72rem' }}
                    >
                      Customize →
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section aria-labelledby="city-faq-heading" style={{ marginTop: 42 }}>
            <div className="city-section-head">
              <h2 id="city-faq-heading" className="city-h2">
                {city.name} Delivery &amp; Equipment FAQs
              </h2>
            </div>
            <div className="city-faq-grid">
              {city.faqs.map((faq, idx) => (
                <article key={idx} className="city-faq-item">
                  <h3 className="city-faq-q">{faq.question}</h3>
                  <p className="city-faq-a">{faq.answer}</p>
                </article>
              ))}
            </div>
          </section>

          <section className="city-hubs-wrap" aria-label="All 20 Indian City Delivery Hubs">
            <h2 className="city-h2">All 20 Pan-India City Delivery Hubs</h2>
            <div className="city-hub-pills">
              {INDIA_CITIES.map((hub) => {
                const isActive = hub.slug === city.slug;
                return (
                  <Link
                    key={hub.slug}
                    href={`/india/${hub.slug}`}
                    className={`city-hub-pill${isActive ? ' city-hub-pill-active' : ''}`}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    {hub.name} ({hub.deliveryEta.split(' ')[0]})
                  </Link>
                );
              })}
            </div>
          </section>
        </div>
      </main>

      <Footer />
    </>
  );
}

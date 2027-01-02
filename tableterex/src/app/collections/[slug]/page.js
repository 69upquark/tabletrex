import Link from 'next/link';
import { notFound } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { ALL_PRODUCTS } from '@/data/allProducts';
import {
  SEO_COLLECTIONS,
  getCollectionBySlug,
  getCollectionProducts,
} from '@/data/collections';
import {
  SITE_URL,
  SITE_NAME,
  DEFAULT_OG_IMAGE,
  absoluteUrl,
  serializeJsonLd,
} from '@/utils/seo';

function normalizeText(value) {
  return String(value || '').replace(/\s+/g, ' ').trim();
}

function getCollectionJsonLd(collection, products) {
  const pageUrl = absoluteUrl(`/collections/${collection.slug}`);
  const itemListId = `${pageUrl}#itemlist`;

  const graph = [
    {
      '@type': 'CollectionPage',
      '@id': `${pageUrl}#webpage`,
      url: pageUrl,
      name: collection.title,
      headline: collection.h1,
      description: collection.description,
      inLanguage: 'en-IN',
      isPartOf: {
        '@id': `${SITE_URL}/#website`,
      },
      about: {
        '@id': `${SITE_URL}/#organization`,
      },
      mainEntity: {
        '@id': itemListId,
      },
    },
    {
      '@type': 'ItemList',
      '@id': itemListId,
      name: collection.h1,
      url: pageUrl,
      numberOfItems: products.length,
      itemListElement: products.slice(0, 48).map((product, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        url: absoluteUrl(`/products/${product.id}`),
        name: `${normalizeText(product.name)} (${product.price})`,
      })),
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home',
          item: SITE_URL,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Products',
          item: absoluteUrl('/products'),
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: collection.h1,
          item: pageUrl,
        },
      ],
    },
  ];

  if (Array.isArray(collection.faqs) && collection.faqs.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: collection.faqs.map((faq) => ({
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
  return SEO_COLLECTIONS.map((collection) => ({
    slug: collection.slug,
  }));
}

export async function generateMetadata({ params }) {
  const resolvedParams = await params;
  const collection = getCollectionBySlug(resolvedParams?.slug);

  if (!collection) {
    return {
      title: 'Collection Not Found',
      robots: { index: false, follow: false },
    };
  }

  const products = getCollectionProducts(collection, ALL_PRODUCTS);
  const ogImage = products[0]?.image || DEFAULT_OG_IMAGE;
  const canonicalPath = `/collections/${collection.slug}`;

  return {
    title: collection.title,
    description: collection.description,
    keywords: collection.keywords,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      type: 'website',
      locale: 'en_IN',
      siteName: SITE_NAME,
      url: absoluteUrl(canonicalPath),
      title: `${collection.title} | ${SITE_NAME} India`,
      description: collection.description,
      images: [
        {
          url: ogImage,
          alt: collection.h1,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${collection.title} | ${SITE_NAME} India`,
      description: collection.description,
      images: [ogImage],
    },
  };
}

const COLLECTION_PILL_LABELS = {
  'table-tennis-rackets-best-price-india': 'Pre-Assembled Rackets',
  'table-tennis-rubbers-india': 'Pro Rubbers',
  'table-tennis-blades-india': 'Blades',
  'table-tennis-balls-3-star-india': 'ITTF 3-Star Balls',
  'butterfly-table-tennis-india': 'Butterfly',
  'donic-table-tennis-india': 'Donic',
  'nittaku-table-tennis-india': 'Nittaku',
  'yasaka-table-tennis-india': 'Yasaka',
  'victas-table-tennis-india': 'Victas',
  'xiom-table-tennis-india': 'XIOM',
  'dhs-table-tennis-india': 'DHS',
  'yinhe-table-tennis-india': 'Yinhe',
  'stiga-table-tennis-india': 'Stiga',
  'andro-table-tennis-india': 'Andro',
  'table-tennis-rackets-under-2000-india': 'Under ₹2,000',
  'table-tennis-rackets-under-1000-india': 'Bats Under ₹1,000',
  'table-tennis-rubbers-under-2500-india': 'Rubbers Under ₹2,500',
  'carbon-table-tennis-blades-india': 'Carbon Blades',
  'table-tennis-glue-cleaner-accessories-india': 'Care & Glue',
  'long-pips-short-pips-anti-spin-rubbers-india': 'Pips & Anti-Spin',
  'butterfly-tenergy-rubbers-india': 'Tenergy Series',
  'butterfly-dignics-glayzer-rubbers-india': 'Dignics & Glayzer',
  'butterfly-viscaria-timo-boll-blades-india': 'Viscaria & ALC',
  'donic-waldner-series-rackets-blades-india': 'Donic Waldner',
  'all-wood-control-table-tennis-blades-india': 'All-Wood Blades',
  'table-tennis-blades-under-5000-india': 'Blades Under ₹5,000',
  'table-tennis-rackets-under-1500-india': 'Under ₹1,500',
  'table-tennis-rackets-under-3000-india': 'Under ₹3,000',
  'table-tennis-rackets-under-5000-india': 'Under ₹5,000',
  'custom-table-tennis-bat-india': 'Custom Bat Gear',
};

export default async function CollectionPage({ params }) {
  const resolvedParams = await params;
  const collection = getCollectionBySlug(resolvedParams?.slug);

  if (!collection) {
    notFound();
  }

  const products = getCollectionProducts(collection, ALL_PRODUCTS);
  const jsonLd = getCollectionJsonLd(collection, products);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(jsonLd),
        }}
      />

      <Navbar solid />

      <main className="col-page">
        <style>{`
          .col-page {
            background: #e7dfcf;
            color: #111110;
            min-height: 100vh;
            padding: calc(var(--nav-h, 72px) + 28px) 0 80px;
          }
          .col-wrap {
            max-width: 1320px;
            margin: 0 auto;
            padding: 0 24px;
          }
          .col-breadcrumb {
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
          .col-breadcrumb a {
            color: #111110;
            text-decoration: none;
            border-bottom: 1px solid rgba(17, 17, 16, 0.25);
          }
          .col-breadcrumb a:hover {
            color: #c85a32;
            border-color: #c85a32;
          }
          .col-hero {
            padding-bottom: 24px;
            border-bottom: 1.5px solid rgba(17, 17, 16, 0.16);
          }
          .col-eyebrow {
            display: inline-block;
            font-size: 0.72rem;
            font-weight: 700;
            letter-spacing: 0.12em;
            text-transform: uppercase;
            color: #c85a32;
            margin-bottom: 10px;
          }
          .col-h1 {
            font-family: var(--font-display, 'Bebas Neue', sans-serif);
            font-size: clamp(2.1rem, 4.6vw, 3.6rem);
            line-height: 0.98;
            letter-spacing: 0.02em;
            color: #111110;
            margin: 0 0 16px;
          }
          .col-intro {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
            gap: 18px;
            margin-top: 12px;
          }
          .col-intro p {
            font-size: 0.95rem;
            font-weight: 500;
            line-height: 1.65;
            color: #2b2924;
            margin: 0;
          }
          .col-strip {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 8px;
            padding: 18px 0 24px;
          }
          .col-pill {
            display: inline-flex;
            align-items: center;
            padding: 7px 13px;
            border-radius: 999px;
            border: 1px solid rgba(17, 17, 16, 0.22);
            background: rgba(255, 255, 255, 0.45);
            color: #111110;
            font-size: 0.76rem;
            font-weight: 700;
            letter-spacing: 0.04em;
            text-decoration: none;
            transition: background 0.18s ease, color 0.18s ease, border-color 0.18s ease;
          }
          .col-pill:hover {
            border-color: #c85a32;
            color: #c85a32;
          }
          .col-pill-active {
            background: #111110;
            color: #e7dfcf;
            border-color: #111110;
          }
          .col-pill-active:hover {
            color: #e7dfcf;
            border-color: #111110;
          }
          .col-pill-all {
            background: #c85a32;
            color: #ffffff;
            border-color: #c85a32;
          }
          .col-pill-all:hover {
            background: #111110;
            border-color: #111110;
            color: #ffffff;
          }
          .col-pill-builder {
            background: #111110;
            color: #e7dfcf;
            border-color: #111110;
          }
          .col-pill-builder:hover {
            background: #c85a32;
            border-color: #c85a32;
            color: #ffffff;
          }
          .col-grid {
            display: grid;
            grid-template-columns: repeat(4, minmax(0, 1fr));
            gap: 18px;
          }
          .col-card {
            display: flex;
            flex-direction: column;
            background: #f5f0e6;
            border: 1px solid rgba(17, 17, 16, 0.12);
            border-radius: 10px;
            overflow: hidden;
            text-decoration: none;
            color: #111110;
            transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
          }
          .col-card:hover {
            transform: translateY(-3px);
            border-color: #c85a32;
            box-shadow: 0 12px 28px rgba(17, 17, 16, 0.09);
          }
          .col-img-box {
            position: relative;
            background: #ffffff;
            aspect-ratio: 1 / 1;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 18px;
            border-bottom: 1px solid rgba(17, 17, 16, 0.08);
          }
          .col-img-box img {
            width: 100%;
            height: 100%;
            object-fit: contain;
            display: block;
          }
          .col-discount {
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
          .col-card-body {
            display: flex;
            flex-direction: column;
            flex: 1;
            padding: 14px 16px 16px;
            gap: 8px;
          }
          .col-badge {
            font-size: 0.68rem;
            font-weight: 700;
            letter-spacing: 0.08em;
            text-transform: uppercase;
            color: #6b6558;
          }
          .col-name {
            font-size: 0.96rem;
            font-weight: 700;
            line-height: 1.35;
            color: #111110;
            margin: 0;
          }
          .col-price-row {
            display: flex;
            flex-wrap: wrap;
            align-items: baseline;
            gap: 8px;
            margin-top: auto;
            padding-top: 6px;
          }
          .col-price {
            font-size: 1.05rem;
            font-weight: 800;
            color: #111110;
          }
          .col-mrp {
            font-size: 0.8rem;
            font-weight: 500;
            color: #7b7466;
            text-decoration: line-through;
          }
          .col-cta {
            font-size: 0.78rem;
            font-weight: 700;
            letter-spacing: 0.05em;
            text-transform: uppercase;
            color: #c85a32;
            padding-top: 8px;
            border-top: 1px dashed rgba(17, 17, 16, 0.14);
          }
          .col-faqs {
            margin-top: 56px;
            padding-top: 32px;
            border-top: 1.5px solid rgba(17, 17, 16, 0.16);
          }
          .col-faqs-title {
            font-family: var(--font-display, 'Bebas Neue', sans-serif);
            font-size: clamp(1.6rem, 3vw, 2.2rem);
            letter-spacing: 0.03em;
            margin: 0 0 18px;
            color: #111110;
          }
          .col-faq-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
            gap: 16px;
          }
          .col-faq-item {
            background: #f5f0e6;
            border: 1px solid rgba(17, 17, 16, 0.12);
            border-radius: 10px;
            padding: 18px 20px;
          }
          .col-faq-q {
            font-size: 0.96rem;
            font-weight: 700;
            line-height: 1.4;
            color: #111110;
            margin: 0 0 8px;
          }
          .col-faq-a {
            font-size: 0.88rem;
            font-weight: 500;
            line-height: 1.6;
            color: #36332c;
            margin: 0;
          }
          @media (max-width: 1120px) {
            .col-grid {
              grid-template-columns: repeat(3, minmax(0, 1fr));
            }
          }
          @media (max-width: 780px) {
            .col-wrap {
              padding: 0 16px;
            }
            .col-grid {
              grid-template-columns: repeat(2, minmax(0, 1fr));
              gap: 12px;
            }
          }
          @media (max-width: 640px) {
            .col-strip {
              flex-wrap: nowrap;
              overflow-x: auto;
              -webkit-overflow-scrolling: touch;
              scrollbar-width: none;
              padding-bottom: 6px;
            }
            .col-strip::-webkit-scrollbar {
              display: none;
            }
            .col-pill {
              flex-shrink: 0;
              white-space: nowrap;
            }
          }
          @media (max-width: 460px) {
            .col-grid {
              grid-template-columns: repeat(2, minmax(0, 1fr));
              gap: 10px;
            }
            .col-card {
              min-width: 0;
            }
            .col-card-body {
              padding: 10px 10px 12px;
            }
            .col-name {
              font-size: 0.88rem;
            }
            .col-price {
              font-size: 0.96rem;
            }
          }
          /* Minimal cream editorial alignment */
          .col-page {
            background: #FAF7F0;
            overflow-x: clip;
          }
          .col-h1,
          .col-faqs-title {
            font-family: 'Plus Jakarta Sans', var(--font-sans, sans-serif);
            font-weight: 800;
            letter-spacing: -0.025em;
            line-height: 1.12;
          }
          .col-eyebrow {
            color: #C9561E;
          }
          .col-card,
          .col-faq-item {
            background: #FFFFFF;
            border: 1px solid rgba(17, 17, 16, 0.08);
            border-radius: 14px;
          }
          .col-img-box {
            aspect-ratio: 4 / 5;
            background: #F0EBE1;
            border-bottom: 0;
          }
          .col-cta {
            border-top-style: solid;
            border-top-color: rgba(17, 17, 16, 0.08);
          }
          .col-pill {
            min-height: 38px;
            border-radius: 999px;
            padding: 8px 14px;
          }
        `}</style>

        <div className="col-wrap">
          <nav className="col-breadcrumb" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <Link href="/products">Products</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{collection.h1}</span>
          </nav>

          <header className="col-hero">
            <span className="col-eyebrow">
              {products.length} Genuine Products · Direct INR · Ships from Pune
            </span>
            <h1 className="col-h1">{collection.h1}</h1>
          </header>

          <nav className="col-strip" aria-label="Browse Table Tennis Collections">
            {SEO_COLLECTIONS.map((item) => {
              const isActive = item.slug === collection.slug;
              return (
                <Link
                  key={item.slug}
                  href={`/collections/${item.slug}`}
                  className={`col-pill${isActive ? ' col-pill-active' : ''}`}
                  aria-current={isActive ? 'page' : undefined}
                >
                  {COLLECTION_PILL_LABELS[item.slug] || item.title}
                </Link>
              );
            })}
            <Link href="/builder" className="col-pill col-pill-builder">
              Custom Bat Builder →
            </Link>
            <Link href="/products" className="col-pill col-pill-all">
              Full Catalog ({ALL_PRODUCTS.length}) →
            </Link>
          </nav>

          <section aria-label={`${collection.h1} Product Grid`}>
            <div className="col-grid">
              {[...products]
                .sort((a, b) => (a.inStock === false ? 1 : 0) - (b.inStock === false ? 1 : 0))
                .map((product) => {
                const cleanName = normalizeText(product.name);

                return (
                  <Link
                    key={product.id}
                    href={`/products/${product.id}`}
                    className="col-card"
                  >
                    <div className="col-img-box">
                      <img
                        src={product.image}
                        alt={`${cleanName} — ${product.brand} ${product.category}`}
                        loading="lazy"
                      />
                      {product.inStock === false && (
                        <span
                          style={{
                            position: 'absolute',
                            top: '10px',
                            left: '10px',
                            background: '#92400e',
                            color: '#fef3c7',
                            fontSize: '0.68rem',
                            fontWeight: 700,
                            letterSpacing: '0.04em',
                            padding: '4px 8px',
                            borderRadius: '999px',
                            textTransform: 'uppercase',
                          }}
                        >
                          Out of Stock
                        </span>
                      )}
                    </div>

                    <div className="col-card-body">
                      <span className="col-badge">
                        {product.brand} · {product.category}
                      </span>
                      <h2 className="col-name">{cleanName}</h2>

                      <div className="col-price-row">
                        <span className="col-price">{product.price}</span>
                      </div>

                      <span className="col-cta" style={{ whiteSpace: 'nowrap' }}>
                        {product.inStock === false
                          ? 'Out of Stock'
                          : 'View Specs →'}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>

          {Array.isArray(collection.intro) && collection.intro.length > 0 && (
            <section className="col-faqs" style={{ marginTop: 32, paddingTop: 24, borderTop: '1px solid rgba(17,17,16,0.1)' }}>
              <div className="col-intro" style={{ maxWidth: 880 }}>
                {collection.intro.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>
            </section>
          )}

          {Array.isArray(collection.faqs) && collection.faqs.length > 0 && (
            <section className="col-faqs" aria-labelledby="collection-faqs-heading">
              <h2 id="collection-faqs-heading" className="col-faqs-title">
                Buyer Guide &amp; Frequently Asked Questions
              </h2>
              <div className="col-faq-grid">
                {collection.faqs.map((faq, idx) => (
                  <article key={idx} className="col-faq-item">
                    <h3 className="col-faq-q">{faq.question}</h3>
                    <p className="col-faq-a">{faq.answer}</p>
                  </article>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>

      <Footer />
    </>
  );
}

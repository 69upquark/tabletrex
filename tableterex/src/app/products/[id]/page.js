import Link from 'next/link';
import { ALL_PRODUCTS } from '@/data/allProducts';
import { COMPARISON_MATCHUPS } from '@/data/comparisons';
import {
  SITE_NAME,
  DEFAULT_OG_IMAGE,
  absoluteUrl,
  getProductFaqs,
  getProductJsonLd,
  serializeJsonLd,
} from '@/utils/seo';
import ProductDetailClient from './ProductDetailClient';

/**
 * Required by Next.js static HTML export (`output: 'export'`)
 */
export function generateStaticParams() {
  return ALL_PRODUCTS.map((prod) => ({
    id: prod.id,
  }));
}

export async function generateMetadata({ params }) {
  const resolvedParams = await params;
  const product = ALL_PRODUCTS.find((p) => p.id === resolvedParams?.id);

  if (!product) {
    return {
      title: 'Product Not Found',
      robots: { index: false, follow: false },
    };
  }

  const cleanName = String(product.name || '').replace(/\s+/g, ' ').trim();
  const numericSale = Number(product.numericPrice) || 0;
  const inrShort = `₹${Math.round(numericSale).toLocaleString('en-IN')}`;
  const pct = Number(product.discountPercent) || 0;
  const mrpNum = Number(product.mrpPrice) || 0;
  const savingsAmount = mrpNum > numericSale ? Math.round(mrpNum - numericSale) : 0;
  const mrpShort = mrpNum > 0 ? `₹${Math.round(mrpNum).toLocaleString('en-IN')}` : '';

  const mpnCode = product.mpn ? String(product.mpn).trim() : '';
  const nameWithCode = mpnCode ? `${cleanName} (${mpnCode})` : cleanName;
  const withPriceIndiaTitle = `${nameWithCode} Price India — ${inrShort} | ${SITE_NAME}`;
  const fallbackTitle = `${cleanName} — ${inrShort} | ${SITE_NAME}`;
  const absoluteTitle =
    withPriceIndiaTitle.length <= 68 ? withPriceIndiaTitle : fallbackTitle;

  const stockLabel = product.inStock === false ? 'Reserve / Pre-Order' : 'In Stock';
  const savingsNote =
    pct > 0 && mrpShort ? ` (MRP ${mrpShort})` : '';
  const description = `${nameWithCode} — ${inrShort}${savingsNote} · ${stockLabel}. Buy online at Pune table tennis shop ${SITE_NAME} with GST invoice, hologram proof & ₹150 India shipping.`;
  const imagePath = product.image || DEFAULT_OG_IMAGE;

  return {
    title: {
      absolute: absoluteTitle,
    },
    description,
    keywords: [
      cleanName,
      ...(mpnCode ? [`${cleanName} ${mpnCode}`, mpnCode] : []),
      `${cleanName} price in india`,
      `${cleanName} lowest price india`,
      `${cleanName} pune`,
      `buy ${cleanName} online`,
      `${product.brand} ${product.category}`,
      'table tennis shop india',
      'pune table tennis store',
      SITE_NAME,
    ],
    alternates: {
      canonical: `/products/${product.id}`,
    },
    openGraph: {
      type: 'website',
      locale: 'en_IN',
      siteName: SITE_NAME,
      url: absoluteUrl(`/products/${product.id}`),
      title: absoluteTitle,
      description,
      images: [
        {
          url: imagePath,
          alt: `${cleanName} — ${product.brand} ${product.category}`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: absoluteTitle,
      description,
      images: [imagePath],
    },
  };
}

export default async function Page({ params }) {
  const resolvedParams = await params;
  const product = ALL_PRODUCTS.find((p) => p.id === resolvedParams?.id);
  const productFaqs = product ? getProductFaqs(product) : [];
  const relatedComparisons = product
    ? COMPARISON_MATCHUPS.filter(
        (m) => m.leftId === product.id || m.rightId === product.id
      )
    : [];
  const saleNum = product ? Number(product.numericPrice) || 0 : 0;
  const deliveredNum = saleNum > 0 ? saleNum + 150 : 0;
  const club5Delivered = saleNum >= 10000 ? Math.round(saleNum * 0.95) + 150 : 0;
  const inStockLabel =
    product && product.inStock === false
      ? 'Out of Stock — Available to Reserve / Pre-Order'
      : 'In Ready Stock — 24h Dispatch from Pune';

  return (
    <>
      {product && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeJsonLd(getProductJsonLd(product)),
          }}
        />
      )}
      <ProductDetailClient key={resolvedParams.id} productId={resolvedParams?.id} />

      {/* Server-rendered plain-text Spec Sheet & AEO Q&A (visible to buyers, Googlebot & non-JS AI crawlers) */}
      {product && (
        <section
          aria-label={`${product.name} Specifications and Buying Guide`}
          style={{
            background: '#EFE9DD',
            color: '#111110',
            borderTop: '1px solid rgba(17,17,16,0.12)',
            padding: '40px 20px 56px',
          }}
        >
          <div style={{ maxWidth: '980px', margin: '0 auto', display: 'grid', gap: '24px' }}>
            <div>
              <p style={{ margin: '0 0 6px', fontSize: '0.72rem', fontWeight: 800, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#C9561E' }}>
                Verified Specifications &amp; Quick Answers
              </p>
              <h2 style={{ margin: '0 0 10px', fontSize: '1.35rem', fontWeight: 800 }}>
                {product.name} — Price, Stock &amp; Buying Summary (India)
              </h2>
              <p className="pd-aeo-answer" style={{ margin: 0, fontSize: '0.94rem', lineHeight: 1.6, color: '#2B2823' }}>
                <strong>{product.name}</strong>{product.mpn ? ` (Model Code: ${product.mpn})` : ''} by{' '}
                <strong>{product.brand}</strong> is priced at{' '}
                <strong>₹{Math.round(saleNum).toLocaleString('en-IN')}</strong> (GST incl.) at TableTrex India (Pune)
                {deliveredNum > 0
                  ? ` — ₹${deliveredNum.toLocaleString('en-IN')} delivered across India including flat ₹150 insured air shipping`
                  : ''}
                {club5Delivered > 0
                  ? ` (or ₹${club5Delivered.toLocaleString('en-IN')} delivered with code TTXCLUB5 for 5% off ₹10,000+ orders)`
                  : ''}
                . Status: <strong>{inStockLabel}</strong>. Includes GST tax invoice, live WhatsApp hologram photo proof before dispatch, and free VOC-free gluing on custom blade + rubber setups.
              </p>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  background: '#FFFFFF',
                  borderRadius: '10px',
                  overflow: 'hidden',
                  border: '1px solid rgba(17,17,16,0.1)',
                  fontSize: '0.86rem',
                }}
              >
                <tbody>
                  <tr style={{ borderBottom: '1px solid rgba(17,17,16,0.08)' }}>
                    <th style={{ textAlign: 'left', padding: '10px 14px', width: '36%', background: '#FAF7F2', fontWeight: 700 }}>Model</th>
                    <td style={{ padding: '10px 14px' }}>{product.name}{product.mpn ? ` (Code: ${product.mpn})` : ''}</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid rgba(17,17,16,0.08)' }}>
                    <th style={{ textAlign: 'left', padding: '10px 14px', background: '#FAF7F2', fontWeight: 700 }}>Brand / Category</th>
                    <td style={{ padding: '10px 14px' }}>{product.brand} · {product.category}</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid rgba(17,17,16,0.08)' }}>
                    <th style={{ textAlign: 'left', padding: '10px 14px', background: '#FAF7F2', fontWeight: 700 }}>Price (GST Incl.)</th>
                    <td style={{ padding: '10px 14px', fontWeight: 700 }}>
                      ₹{Math.round(saleNum).toLocaleString('en-IN')}
                      {Number(product.mrpPrice) > saleNum
                        ? ` (MRP ₹${Math.round(Number(product.mrpPrice)).toLocaleString('en-IN')})`
                        : ''}
                    </td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid rgba(17,17,16,0.08)' }}>
                    <th style={{ textAlign: 'left', padding: '10px 14px', background: '#FAF7F2', fontWeight: 700 }}>Delivered Total (India)</th>
                    <td style={{ padding: '10px 14px' }}>
                      ₹{deliveredNum.toLocaleString('en-IN')} (flat ₹150 insured courier · 4–5 days Pan-India)
                    </td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid rgba(17,17,16,0.08)' }}>
                    <th style={{ textAlign: 'left', padding: '10px 14px', background: '#FAF7F2', fontWeight: 700 }}>Availability</th>
                    <td style={{ padding: '10px 14px' }}>{inStockLabel}</td>
                  </tr>
                  {(product.specs || product.desc) && (
                    <tr>
                      <th style={{ textAlign: 'left', padding: '10px 14px', background: '#FAF7F2', fontWeight: 700 }}>Specs &amp; Details</th>
                      <td style={{ padding: '10px 14px', lineHeight: 1.5 }}>{product.specs || product.desc}</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {productFaqs.length > 0 && (
              <div style={{ display: 'grid', gap: '12px' }}>
                <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>
                  Frequently Asked Questions — {product.name}
                </h3>
                <div style={{ display: 'grid', gap: '10px' }}>
                  {productFaqs.map((faq, idx) => (
                    <div
                      key={`${product.id}-faq-${idx}`}
                      style={{
                        background: '#FFFFFF',
                        border: '1px solid rgba(17,17,16,0.1)',
                        borderRadius: '10px',
                        padding: '12px 14px',
                      }}
                    >
                      <h4 style={{ margin: '0 0 4px', fontSize: '0.9rem', fontWeight: 800 }}>
                        {faq.question}
                      </h4>
                      <p style={{ margin: 0, fontSize: '0.84rem', lineHeight: 1.55, color: '#3B3731' }}>
                        {faq.answer}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {relatedComparisons.length > 0 && (
              <div style={{ display: 'grid', gap: '8px' }}>
                <h3 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 800 }}>
                  Head-to-Head Comparisons — {product.name}
                </h3>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', fontSize: '0.8rem' }}>
                  {relatedComparisons.map((cmp) => (
                    <Link
                      key={cmp.slug}
                      href={`/compare/${cmp.slug}`}
                      style={{
                        color: '#111110',
                        background: '#FFF4ED',
                        border: '1px solid rgba(201,86,30,0.3)',
                        borderRadius: '999px',
                        padding: '6px 12px',
                        textDecoration: 'none',
                        fontWeight: 700,
                      }}
                    >
                      {cmp.shortTitle} →
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <nav aria-label="Related links" style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', fontSize: '0.8rem' }}>
              <Link href={`/products?brand=${encodeURIComponent(product.brand)}`} style={{ color: '#111110', background: '#fff', border: '1px solid rgba(17,17,16,0.16)', borderRadius: '999px', padding: '6px 12px', textDecoration: 'none', fontWeight: 700 }}>
                All {product.brand} Gear →
              </Link>
              <Link href={`/products?category=${encodeURIComponent(product.category)}`} style={{ color: '#111110', background: '#fff', border: '1px solid rgba(17,17,16,0.16)', borderRadius: '999px', padding: '6px 12px', textDecoration: 'none', fontWeight: 700 }}>
                More {product.category}
              </Link>
              <Link href="/price-comparison" style={{ color: '#C9561E', background: '#fff', border: '1px solid rgba(201,86,30,0.28)', borderRadius: '999px', padding: '6px 12px', textDecoration: 'none', fontWeight: 700 }}>
                Compare India Prices
              </Link>
              <Link href="/builder" style={{ color: '#111110', background: '#fff', border: '1px solid rgba(17,17,16,0.16)', borderRadius: '999px', padding: '6px 12px', textDecoration: 'none', fontWeight: 700 }}>
                Build Custom Racket (Free Gluing)
              </Link>
              <Link href="/authenticity" style={{ color: '#111110', background: '#fff', border: '1px solid rgba(17,17,16,0.16)', borderRadius: '999px', padding: '6px 12px', textDecoration: 'none', fontWeight: 700 }}>
                Hologram Proof
              </Link>
              <Link href="/review" style={{ color: '#111110', background: '#fff', border: '1px solid rgba(17,17,16,0.16)', borderRadius: '999px', padding: '6px 12px', textDecoration: 'none', fontWeight: 700 }}>
                Verified Buyer Reviews
              </Link>
            </nav>
          </div>
        </section>
      )}
    </>
  );
}

import { ALL_PRODUCTS } from '@/data/allProducts';
import {
  SITE_NAME,
  DEFAULT_OG_IMAGE,
  absoluteUrl,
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

  const withPriceIndiaTitle = `${cleanName} Price India — ${inrShort} | ${SITE_NAME}`;
  const fallbackTitle = `${cleanName} — ${inrShort} | ${SITE_NAME}`;
  const absoluteTitle =
    withPriceIndiaTitle.length <= 66 ? withPriceIndiaTitle : fallbackTitle;

  const stockLabel = product.inStock === false ? 'Reserve / Pre-Order' : 'In Stock';
  const savingsNote =
    pct > 0 && mrpShort ? ` (MRP ${mrpShort})` : '';
  const description = `${cleanName} — ${inrShort}${savingsNote} · ${stockLabel}. Genuine ${product.brand} table tennis gear with GST invoice, hologram proof & ₹150 India shipping at ${SITE_NAME}.`;
  const imagePath = product.image || DEFAULT_OG_IMAGE;

  return {
    title: {
      absolute: absoluteTitle,
    },
    description,
    keywords: [
      cleanName,
      `${cleanName} price in india`,
      `buy ${cleanName} online`,
      `${product.brand} ${product.category}`,
      'table tennis equipment india',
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
    </>
  );
}

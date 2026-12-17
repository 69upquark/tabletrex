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

  const title = `Buy ${product.name} Online India — ${product.price}`;
  const discountNote =
    product.mrp && product.discountPercent
      ? ` (MRP ${product.mrp}, Save ${product.discountPercent}%)`
      : '';
  const description = `${product.name} by ${product.brand} at ${product.price}${discountNote}. ${product.specs || product.desc} 100% genuine gear with free Pan-India express shipping & VOC-free assembly at TableTrex.`;
  const imagePath = product.image || DEFAULT_OG_IMAGE;

  return {
    title,
    description,
    keywords: [
      product.name,
      `${product.name} price in india`,
      `buy ${product.name} online`,
      `${product.brand} ${product.category}`,
      'table tennis equipment india',
      'TableTrex',
    ],
    alternates: {
      canonical: `/products/${product.id}`,
    },
    openGraph: {
      type: 'website',
      locale: 'en_IN',
      siteName: SITE_NAME,
      url: absoluteUrl(`/products/${product.id}`),
      title: `${product.name} — ${product.price} | TableTrex India`,
      description,
      images: [
        {
          url: imagePath,
          alt: `${product.name} — ${product.brand} ${product.category}`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${product.name} — ${product.price} | TableTrex India`,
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

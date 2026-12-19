import { ALL_PRODUCTS } from '@/data/allProducts';
import {
  SITE_URL,
  SITE_NAME,
  DEFAULT_OG_IMAGE,
  absoluteUrl,
  buildBreadcrumbListNode,
  getCatalogItemListJsonLd,
  serializeJsonLd,
} from '@/utils/seo';

const title = 'All Table Tennis Blades, Rubbers, Rackets & Balls';
const description =
  `Browse ${ALL_PRODUCTS.length}+ authentic table tennis blades, high-tension rubbers, pre-assembled rackets, and 3-star balls in India across 21 brands: Butterfly, Nittaku, Donic, Tibhar, Yasaka, Victas, Andro, Stiga, XIOM, DHS, Yinhe, Joola, Dr. Neubauer, Materialspezialist, TSP, Saviga, Dawei, Pips Kingdom, 729, Double Fish & Looop.`;
const ogTitle = 'Shop Authentic Table Tennis Gear Online India | TableTrex';
const ogDescription =
  `Compare ${ALL_PRODUCTS.length}+ blades, rubbers, match bats & 3-star balls across 21 pro brands in India at ~47% OFF MRP with GST invoice.`;

export const metadata = {
  title,
  description,
  alternates: {
    canonical: '/products',
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    siteName: SITE_NAME,
    title: ogTitle,
    description: ogDescription,
    url: absoluteUrl('/products'),
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        width: 1200,
        height: 630,
        alt: ogTitle,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: ogTitle,
    description: ogDescription,
    images: [DEFAULT_OG_IMAGE],
  },
};

const { '@context': _itemListContext, ...catalogItemListNode } =
  getCatalogItemListJsonLd(ALL_PRODUCTS);

const productsSchema = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'CollectionPage',
      '@id': `${SITE_URL}/products#webpage`,
      url: absoluteUrl('/products'),
      name: title,
      description,
      inLanguage: 'en-IN',
      isPartOf: {
        '@id': `${SITE_URL}/#website`,
      },
      about: {
        '@id': `${SITE_URL}/#organization`,
      },
      mainEntity: {
        '@id': `${SITE_URL}/products#itemlist`,
      },
    },
    catalogItemListNode,
    buildBreadcrumbListNode([
      { name: 'Home', url: '/' },
      { name: 'Products', url: '/products' },
    ]),
  ],
};

export default function ProductsLayout({ children }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(productsSchema),
        }}
      />
      {children}
    </>
  );
}

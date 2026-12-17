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
  'Browse 291+ authentic Butterfly, Nittaku, Donic, and Tibhar table tennis blades, high-tension rubbers, pre-assembled rackets, and 3-star balls in India at competitive wholesale-direct prices with free insured Pan-India express shipping (₹0).';
const ogTitle = 'Shop Authentic Table Tennis Gear Online India | TableTrex';
const ogDescription =
  'Compare Butterfly, Nittaku, Donic & Tibhar blades, rubbers, match bats & 3-star balls with free insured Pan-India express delivery.';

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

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

const title = 'Buy Table Tennis Rubbers, Blades & Bats India — From ₹600';
const description =
  `Shop ${ALL_PRODUCTS.length} genuine table tennis rubbers, blades & rackets across 20 brands: Yinhe from ₹600, Fastarc G1 ₹3,400, Rozena ₹3,600, Rakza 7 ₹3,700, Tenergy 05 ₹5,450 & Viscaria ₹12,200. GST invoice, hologram proof & free assembly.`;
const ogTitle = 'Buy Table Tennis Rubbers, Blades & Bats India — From ₹600 | TableTrex';
const ogDescription =
  `Compare ${ALL_PRODUCTS.length} genuine blades, rubbers & 3-star balls across 20 brands in India — lowest verified prices, GST invoice & 4–5 day pan-India shipping.`;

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

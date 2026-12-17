import { ALL_PRODUCTS } from '@/data/allProducts';
import {
  absoluteUrl,
  getCatalogItemListJsonLd,
  serializeJsonLd,
} from '@/utils/seo';

export const metadata = {
  title: 'All Table Tennis Blades, Rubbers, Rackets & Balls',
  description:
    'Browse 290+ authentic Butterfly, Nittaku, Donic, and Tibhar table tennis blades, high-tension rubbers, pre-assembled rackets, and 3-star balls in India at competitive wholesale-direct prices.',
  alternates: {
    canonical: '/products',
  },
  openGraph: {
    title: 'Shop Authentic Table Tennis Gear Online India | TableTrex',
    description:
      'Compare Butterfly, Nittaku, Donic & Tibhar blades, rubbers, match bats & 3-star balls with Pan-India express delivery.',
    url: absoluteUrl('/products'),
  },
};

export default function ProductsLayout({ children }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(getCatalogItemListJsonLd(ALL_PRODUCTS)),
        }}
      />
      {children}
    </>
  );
}

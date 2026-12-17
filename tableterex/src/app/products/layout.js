import { SITE_NAME, DEFAULT_OG_IMAGE, absoluteUrl } from '@/utils/seo';

const title = 'All Table Tennis Blades, Rubbers, Rackets & Balls';
const description =
  'Browse 290+ authentic Butterfly, Nittaku, Donic, and Tibhar table tennis blades, high-tension rubbers, pre-assembled rackets, and 3-star balls in India at competitive wholesale-direct prices.';
const ogTitle = 'Shop Authentic Table Tennis Gear Online India | TableTrex';
const ogDescription =
  'Compare Butterfly, Nittaku, Donic & Tibhar blades, rubbers, match bats & 3-star balls with Pan-India express delivery.';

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

export default function ProductsLayout({ children }) {
  return children;
}

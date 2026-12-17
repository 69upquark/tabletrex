import { SITE_NAME, DEFAULT_OG_IMAGE, absoluteUrl } from '@/utils/seo';

const title = 'All Table Tennis Blades, Rubbers, Rackets & Balls';
const description =
  'Browse 290+ authentic Butterfly, Nittaku, Donic, and Tibhar table tennis blades, high-tension rubbers, pre-assembled rackets, and 3-star balls in India at competitive wholesale-direct prices.';

export const metadata = {
  title,
  description,
  robots: {
    index: false,
    follow: true,
  },
  alternates: {
    canonical: '/products',
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    siteName: SITE_NAME,
    title,
    description,
    url: absoluteUrl('/products'),
    images: [DEFAULT_OG_IMAGE],
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
    images: [DEFAULT_OG_IMAGE],
  },
};

export default function StoreLayout({ children }) {
  return children;
}

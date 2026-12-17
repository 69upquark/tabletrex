import { SITE_NAME, DEFAULT_OG_IMAGE, absoluteUrl } from '@/utils/seo';

const ogTitle = 'About TableTrex — Workshop Assembly & Authentic Table Tennis Gear';
const ogDescription =
  'Wholesale-direct pricing, genuine ITTF tournament equipment, and precision VOC-free rubber assembly in India.';

export const metadata = {
  title: 'About TableTrex — Authentic Gear & Pro Racket Assembly Workshop',
  description:
    'Learn how TableTrex sources 100% genuine ITTF-approved table tennis equipment directly for Indian players, clubs, and academies with VOC-free latex racket assembly.',
  alternates: {
    canonical: '/about',
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    siteName: SITE_NAME,
    title: ogTitle,
    description: ogDescription,
    url: absoluteUrl('/about'),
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

export default function AboutLayout({ children }) {
  return children;
}

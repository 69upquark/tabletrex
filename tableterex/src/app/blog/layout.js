import { SITE_NAME, DEFAULT_OG_IMAGE, absoluteUrl } from '@/utils/seo';

const title = 'Table Tennis Equipment Guides, Rubber Lab & Blade Reviews';
const description =
  'In-depth table tennis buying guides on tension rubbers, carbon vs all-wood blades, sponge hardness, Indian equipment price comparisons, and VOC-free maintenance from TableTrex coaches.';
const ogTitle = 'TableTrex Journal — Table Tennis Blades & Rubber Lab Guides';
const ogDescription =
  'Technical guides on tension rubbers, carbon blades, price comparisons, and pro table tennis gear setup in India.';

export const metadata = {
  title,
  description,
  alternates: {
    canonical: '/blog',
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    siteName: SITE_NAME,
    title: ogTitle,
    description: ogDescription,
    url: absoluteUrl('/blog'),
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

export default function BlogLayout({ children }) {
  return children;
}

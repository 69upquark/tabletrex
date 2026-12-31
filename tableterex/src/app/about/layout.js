import { SITE_NAME, DEFAULT_OG_IMAGE, absoluteUrl } from '@/utils/seo';

const ogTitle = 'About TableTrex India — Online Table Tennis Shop (Pune)';
const ogDescription =
  'Independent Indian online table tennis shop based in Pune. Genuine Butterfly, Nittaku, Donic, Yasaka & DHS blades, rubbers & bats with hologram photo proof, GST tax invoices & pan-India delivery.';

export const metadata = {
  title: {
    absolute: 'About TableTrex India — Online Table Tennis Shop (Pune)',
  },
  description: ogDescription,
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

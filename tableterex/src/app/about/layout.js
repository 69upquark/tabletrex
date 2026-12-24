import { SITE_NAME, DEFAULT_OG_IMAGE, absoluteUrl } from '@/utils/seo';

const ogTitle = 'TableTrex India (Pune) — Lowest Price TT Store | Hologram Proof & GST';
const ogDescription =
  'Genuine Butterfly, Nittaku, Tibhar, Donic & DHS gear in India: Viscaria ₹12,200, Tenergy 05 ₹5,450, Rozena ₹3,600. Live hologram photo proof, free VOC-free assembly & GST invoice.';

export const metadata = {
  title: {
    absolute: 'TableTrex India (Pune) — Lowest Price TT Store | Hologram Proof & GST',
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

import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import TrackOrderClient from './TrackOrderClient';
import { SITE_NAME, DEFAULT_OG_IMAGE, absoluteUrl } from '@/utils/seo';

export const metadata = {
  title: {
    absolute: `Track Your Order — Live Shipment Status | ${SITE_NAME}`,
  },
  description:
    'Check live TableTrex order confirmation, workshop dispatch, courier partner & tracking link for your table tennis shipment across India.',
  alternates: {
    canonical: '/track',
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    siteName: SITE_NAME,
    url: absoluteUrl('/track'),
    title: `Track Your Order | ${SITE_NAME}`,
    description:
      'Live shipment status and courier tracking link for your TableTrex India order.',
    images: [{ url: DEFAULT_OG_IMAGE, alt: 'TableTrex India Order Tracking' }],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function TrackOrderPage() {
  return (
    <>
      <Navbar solid />
      <main
        style={{
          minHeight: '78vh',
          background: '#FAF7F0',
          color: '#111110',
          padding: 'calc(var(--nav-h, 72px) + 28px) 16px 72px',
        }}
      >
        <TrackOrderClient />
      </main>
      <Footer />
    </>
  );
}

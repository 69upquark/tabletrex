import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ReviewClient from './ReviewClient';
import { SITE_NAME, DEFAULT_OG_IMAGE, absoluteUrl } from '@/utils/seo';

export const metadata = {
  title: {
    absolute: `Verified Buyer Reviews & Photo Feedback | ${SITE_NAME}`,
  },
  description:
    'Read genuine order-verified buyer reviews and real gear photos from TableTrex India customers — or submit your verified review using your Order ID.',
  alternates: {
    canonical: '/review',
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    siteName: SITE_NAME,
    url: absoluteUrl('/review'),
    title: `Verified Buyer Reviews | ${SITE_NAME}`,
    description:
      'Authentic order-verified reviews and real photos from Indian table tennis players.',
    images: [{ url: DEFAULT_OG_IMAGE, alt: 'TableTrex India Verified Buyer Reviews' }],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function ReviewPage() {
  return (
    <>
      <Navbar solid />
      <main
        style={{
          minHeight: '80vh',
          background: '#FAF7F0',
          color: '#111110',
          padding: 'calc(var(--nav-h, 72px) + 28px) 16px 72px',
        }}
      >
        <ReviewClient />
      </main>
      <Footer />
    </>
  );
}

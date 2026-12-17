import { absoluteUrl } from '@/utils/seo';

export const metadata = {
  title: 'About TableTrex — Authentic Gear & Pro Racket Assembly Workshop',
  description:
    'Learn how TableTrex sources 100% genuine ITTF-approved table tennis equipment directly for Indian players, clubs, and academies with VOC-free latex racket assembly.',
  alternates: {
    canonical: '/about',
  },
  openGraph: {
    title: 'About TableTrex — Workshop Assembly & Authentic Table Tennis Gear',
    description:
      'Wholesale-direct pricing, genuine ITTF tournament equipment, and precision VOC-free rubber assembly in India.',
    url: absoluteUrl('/about'),
  },
};

export default function AboutLayout({ children }) {
  return children;
}

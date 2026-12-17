import { absoluteUrl } from '@/utils/seo';

export const metadata = {
  title: 'Table Tennis Equipment Guides, Rubber Lab & Blade Reviews',
  description:
    'In-depth table tennis buying guides on tension rubbers, carbon vs all-wood blades, sponge hardness, and VOC-free maintenance from TableTrex technicians and coaches.',
  alternates: {
    canonical: '/blog',
  },
  openGraph: {
    title: 'TableTrex Journal — Table Tennis Blades & Rubber Lab Guides',
    description:
      'Technical guides on tension rubbers, carbon blades, and pro table tennis gear setup.',
    url: absoluteUrl('/blog'),
  },
};

export default function BlogLayout({ children }) {
  return children;
}

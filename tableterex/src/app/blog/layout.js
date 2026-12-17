import { BLOG_POSTS } from '@/data/blogPosts';
import {
  absoluteUrl,
  getBlogItemListJsonLd,
  serializeJsonLd,
} from '@/utils/seo';

export const metadata = {
  title: 'Table Tennis Equipment Guides, Rubber Lab & Blade Reviews',
  description:
    'In-depth table tennis buying guides on tension rubbers, carbon vs all-wood blades, sponge hardness, Indian equipment price comparisons, and VOC-free maintenance from TableTrex coaches.',
  alternates: {
    canonical: '/blog',
  },
  openGraph: {
    title: 'TableTrex Journal — Table Tennis Blades & Rubber Lab Guides',
    description:
      'Technical guides on tension rubbers, carbon blades, price comparisons, and pro table tennis gear setup in India.',
    url: absoluteUrl('/blog'),
  },
};

export default function BlogLayout({ children }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(getBlogItemListJsonLd(BLOG_POSTS)),
        }}
      />
      {children}
    </>
  );
}

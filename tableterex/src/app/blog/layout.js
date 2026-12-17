import { BLOG_POSTS } from '@/data/blogPosts';
import {
  SITE_URL,
  SITE_NAME,
  DEFAULT_OG_IMAGE,
  absoluteUrl,
  buildBreadcrumbListNode,
  getBlogItemListJsonLd,
  serializeJsonLd,
} from '@/utils/seo';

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

const { '@context': _blogListContext, ...blogItemListNode } =
  getBlogItemListJsonLd(BLOG_POSTS);

const blogSchema = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Blog',
      '@id': `${SITE_URL}/blog#blog`,
      url: absoluteUrl('/blog'),
      name: ogTitle,
      description,
      inLanguage: 'en-IN',
      isPartOf: {
        '@id': `${SITE_URL}/#website`,
      },
      publisher: {
        '@id': `${SITE_URL}/#organization`,
      },
      mainEntity: {
        '@id': `${SITE_URL}/blog#itemlist`,
      },
    },
    blogItemListNode,
    buildBreadcrumbListNode([
      { name: 'Home', url: '/' },
      { name: 'Journal', url: '/blog' },
    ]),
  ],
};

export default function BlogLayout({ children }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(blogSchema),
        }}
      />
      {children}
    </>
  );
}

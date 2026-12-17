import { ALL_PRODUCTS } from '@/data/allProducts';
import { BLOG_POSTS } from '@/data/blogPosts';
import { SEO_COLLECTIONS } from '@/data/collections';
import { SITE_URL, parseDateAtUtcNoon } from '@/utils/seo';

export const dynamic = 'force-static';

export default function sitemap() {
  const lastModified = new Date('2026-12-17T12:00:00.000Z');

  const staticRoutes = [
    {
      url: SITE_URL,
      lastModified,
      changeFrequency: 'weekly',
      priority: 1.0,
    },
    {
      url: `${SITE_URL}/products`,
      lastModified,
      changeFrequency: 'daily',
      priority: 0.95,
    },
    {
      url: `${SITE_URL}/builder`,
      lastModified,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/blog`,
      lastModified,
      changeFrequency: 'weekly',
      priority: 0.85,
    },
    {
      url: `${SITE_URL}/about`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${SITE_URL}/return-policy`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${SITE_URL}/shipping-policy`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${SITE_URL}/privacy-policy`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${SITE_URL}/terms`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
  ];

  const collectionRoutes = SEO_COLLECTIONS.map((col) => ({
    url: `${SITE_URL}/collections/${col.slug}`,
    lastModified,
    changeFrequency: 'weekly',
    priority: 0.9,
  }));

  const productRoutes = ALL_PRODUCTS.map((product) => ({
    url: `${SITE_URL}/products/${product.id}`,
    lastModified,
    changeFrequency: 'weekly',
    priority: 0.85,
  }));

  const blogRoutes = BLOG_POSTS.map((post) => ({
    url: `${SITE_URL}/blog/${post.id}`,
    lastModified: parseDateAtUtcNoon(post.publishDate),
    changeFrequency: 'monthly',
    priority: 0.8,
  }));

  return [
    ...staticRoutes,
    ...collectionRoutes,
    ...productRoutes,
    ...blogRoutes,
  ];
}

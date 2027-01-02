import { ALL_PRODUCTS } from '@/data/allProducts';
import { BLOG_POSTS } from '@/data/blogPosts';
import { SEO_COLLECTIONS } from '@/data/collections';
import { COMPARISON_MATCHUPS } from '@/data/comparisons';
import { SITE_URL, absoluteUrl, parseDateAtUtcNoon } from '@/utils/seo';

export const dynamic = 'force-static';

const CITY_SLUGS = [
  'pune',
  'mumbai',
  'bangalore',
  'delhi',
  'chennai',
  'hyderabad',
  'kolkata',
  'ahmedabad',
  'chandigarh',
  'nagpur',
  'jaipur',
  'surat',
  'guwahati',
  'shillong',
  'aizawl',
  'imphal',
  'agartala',
  'kochi',
  'lucknow',
  'indore',
];

export default function sitemap() {
  const lastModified = new Date('2027-01-02T10:00:00.000Z');

  const staticRoutes = [
    { url: SITE_URL + "/play", lastModified, changeFrequency: "weekly", priority: 0.8 },
    {
      url: `${SITE_URL}/`,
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
      url: `${SITE_URL}/deals`,
      lastModified,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/compare`,
      lastModified,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/price-list`,
      lastModified,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/tools`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.85,
    },
    {
      url: `${SITE_URL}/academy`,
      lastModified,
      changeFrequency: 'weekly',
      priority: 0.85,
    },
    {
      url: `${SITE_URL}/authenticity`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.85,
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
      priority: 0.75,
    },
    {
      url: `${SITE_URL}/review`,
      lastModified,
      changeFrequency: 'weekly',
      priority: 0.75,
    },
    {
      url: `${SITE_URL}/track`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.65,
    },
    {
      url: `${SITE_URL}/contact`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.8,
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

  const comparisonRoutes = COMPARISON_MATCHUPS.map((matchup) => ({
    url: `${SITE_URL}/compare/${matchup.slug}`,
    lastModified,
    changeFrequency: 'weekly',
    priority: 0.85,
  }));

  const cityRoutes = CITY_SLUGS.map((city) => ({
    url: `${SITE_URL}/india/${city}`,
    lastModified,
    changeFrequency: 'weekly',
    priority: 0.85,
  }));

  const productRoutes = ALL_PRODUCTS.map((product) => {
    const imgs = Array.from(
      new Set([product.image, ...(Array.isArray(product.images) ? product.images : [])].filter(Boolean))
    ).map((src) => absoluteUrl(src));
    return {
      url: `${SITE_URL}/products/${product.id}`,
      lastModified,
      changeFrequency: 'weekly',
      priority: 0.85,
      ...(imgs.length > 0 ? { images: imgs } : {}),
    };
  });

  const blogRoutes = BLOG_POSTS.map((post) => ({
    url: `${SITE_URL}/blog/${post.id}`,
    lastModified: parseDateAtUtcNoon(post.publishDate),
    changeFrequency: 'monthly',
    priority: 0.8,
    ...(post.image ? { images: [absoluteUrl(post.image)] } : {}),
  }));

  return [
    ...staticRoutes,
    ...collectionRoutes,
    ...comparisonRoutes,
    ...cityRoutes,
    ...productRoutes,
    ...blogRoutes,
  ];
}

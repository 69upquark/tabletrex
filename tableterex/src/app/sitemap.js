import { ALL_PRODUCTS } from '@/data/allProducts';
import { BLOG_POSTS } from '@/data/blogPosts';
import { SEO_COLLECTIONS } from '@/data/collections';
import { SITE_URL, absoluteUrl, parseDateAtUtcNoon } from '@/utils/seo';

export const dynamic = 'force-static';

const COMPARISON_SLUGS = [
  'tenergy-05-vs-dignics-09c',
  'timo-boll-alc-vs-viscaria',
  'fastarc-g1-vs-tenergy-05',
  'viscaria-vs-harimoto-innerforce-alc',
  'donic-acuda-s1-vs-nittaku-fastarc-g1',
  'petr-korbel-vs-donic-waldner-allplay',
  'donic-waldner-3000-vs-waldner-5000',
  'butterfly-rdj-s1-vs-donic-waldner-1000',
  'nittaku-acoustic-vs-butterfly-viscaria',
  'tenergy-05-vs-tenergy-05-fx',
  'dignics-05-vs-dignics-09c',
  'butterfly-glayzer-vs-rozena',
  'butterfly-glayzer-09c-vs-dignics-09c',
  'donic-barracudda-vs-nittaku-fastarc-g1',
  'donic-waldner-600-vs-top-team-400',
  'yasaka-rakza-7-vs-butterfly-rozena',
  'andro-rasanter-r48-vs-donic-bluestorm-z1',
  'stiga-dna-pro-m-vs-nittaku-fastarc-g1',
  'dhs-hurricane-3-neo-vs-provincial-orange',
  'xiom-vega-europe-vs-butterfly-rozena',
  'yinhe-big-dipper-v-vs-dhs-hurricane-3-neo',
  'saviga-388d-ox-vs-dawei-388d-1-ox',
  'fastarc-g1-vs-rakza-7',
  'fastarc-c1-vs-fastarc-g1',
  'rakza-7-vs-rakza-7-soft',
  'butterfly-rozena-vs-mark-v',
  'xiom-vega-pro-vs-yasaka-rakza-7',
  'butterfly-korbel-vs-yasaka-sweden-extra',
  'butterfly-primorac-vs-yasaka-sweden-extra',
  'victas-v15-extra-vs-nittaku-fastarc-g1',
  'butterfly-tenergy-05-vs-yasaka-rakza-7',
  'butterfly-dignics-05-vs-tenergy-05',
  'butterfly-viscaria-vs-viscaria-super-alc',
  'butterfly-glayzer-vs-glayzer-09c',
  'butterfly-glayzer-09c-vs-rozena',
  'donic-baracuda-vs-yasaka-rakza-7',
  'butterfly-feint-long-ii-vs-feint-long-iii',
  'butterfly-super-anti-vs-dr-neubauer-gorilla',
];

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
  const lastModified = new Date('2026-12-20T12:00:00.000Z');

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

  const comparisonRoutes = COMPARISON_SLUGS.map((slug) => ({
    url: `${SITE_URL}/compare/${slug}`,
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

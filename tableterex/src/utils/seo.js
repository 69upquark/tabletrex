/* ─── Shared SEO Metadata & Schema.org JSON-LD Helpers ─── */

export const SITE_URL = 'https://tabletrex.in';
export const SITE_NAME = 'TableTrex';
export const SITE_ALT_NAME = 'TableTerex';
export const DEFAULT_OG_IMAGE = '/images/hero-action.jpg';
export const STORE_PHONE = '+91-7249821567';

/**
 * Convert a relative public path into an absolute canonical URL.
 */
export function absoluteUrl(path = '/') {
  if (!path) return SITE_URL;
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${SITE_URL}${normalized}`;
}

/**
 * Escape `<` characters so serialized JSON-LD is safe inside <script>.
 */
export function serializeJsonLd(data) {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

/**
 * Site-wide SportingGoodsStore + WebSite schema graph for root layout.
 */
export function getSiteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'SportingGoodsStore',
        '@id': `${SITE_URL}/#organization`,
        name: SITE_NAME,
        alternateName: SITE_ALT_NAME,
        url: SITE_URL,
        logo: absoluteUrl('/logo.png'),
        image: absoluteUrl(DEFAULT_OG_IMAGE),
        description:
          'Official TableTrex India store for Butterfly, Nittaku, Donic, and Tibhar table tennis blades, rubbers, pre-assembled rackets, 3-star balls, and VOC-free assembly.',
        telephone: STORE_PHONE,
        priceRange: '₹₹',
        currenciesAccepted: 'INR',
        areaServed: {
          '@type': 'Country',
          name: 'India',
        },
        contactPoint: {
          '@type': 'ContactPoint',
          telephone: STORE_PHONE,
          contactType: 'sales',
          areaServed: 'IN',
          availableLanguage: ['English', 'Hindi'],
        },
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        url: SITE_URL,
        name: SITE_NAME,
        publisher: {
          '@id': `${SITE_URL}/#organization`,
        },
        inLanguage: 'en-IN',
      },
    ],
  };
}

/**
 * Product + Offer + AggregateRating + BreadcrumbList schema for product detail pages.
 */
export function getProductJsonLd(product) {
  const url = absoluteUrl(`/products/${product.id}`);
  const imageUrl = absoluteUrl(product.image || DEFAULT_OG_IMAGE);
  const price = Number(product.numericPrice) || 0;
  const ratingValue = Number(product.rating) || 4.8;
  const reviewCount = Number(product.reviews) || 12;

  const productNode = {
    '@type': 'Product',
    '@id': `${url}#product`,
    name: product.name,
    image: [imageUrl],
    description:
      product.desc ||
      `${product.name} by ${product.brand} — ${product.specs || product.category}`,
    sku: product.id,
    mpn: product.id.toUpperCase(),
    category: product.category,
    brand: {
      '@type': 'Brand',
      name: product.brand,
    },
    offers: {
      '@type': 'Offer',
      url,
      priceCurrency: 'INR',
      price: price.toFixed(2),
      priceValidUntil: '2027-12-31',
      availability: 'https://schema.org/InStock',
      itemCondition: 'https://schema.org/NewCondition',
      seller: {
        '@id': `${SITE_URL}/#organization`,
      },
      shippingDetails: {
        '@type': 'OfferShippingDetails',
        shippingRate: {
          '@type': 'MonetaryAmount',
          value: '0',
          currency: 'INR',
        },
        shippingDestination: {
          '@type': 'DefinedRegion',
          addressCountry: 'IN',
        },
        deliveryTime: {
          '@type': 'ShippingDeliveryTime',
          handlingTime: {
            '@type': 'QuantitativeValue',
            minValue: 0,
            maxValue: 1,
            unitCode: 'DAY',
          },
          transitTime: {
            '@type': 'QuantitativeValue',
            minValue: 2,
            maxValue: 5,
            unitCode: 'DAY',
          },
        },
      },
      hasMerchantReturnPolicy: {
        '@type': 'MerchantReturnPolicy',
        applicableCountry: 'IN',
        returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
        merchantReturnDays: 7,
        returnMethod: 'https://schema.org/ReturnByMail',
      },
    },
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: String(ratingValue),
      bestRating: '5',
      worstRating: '1',
      reviewCount: String(reviewCount),
    },
  };

  const breadcrumbNode = {
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: SITE_URL,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Products',
        item: absoluteUrl('/products'),
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: product.name,
        item: url,
      },
    ],
  };

  return {
    '@context': 'https://schema.org',
    '@graph': [productNode, breadcrumbNode],
  };
}

/**
 * BlogPosting + optional FAQPage + BreadcrumbList schema for blog articles.
 */
export function getBlogPostJsonLd(post) {
  const url = absoluteUrl(`/blog/${post.id}`);
  const imageUrl = absoluteUrl(post.image || DEFAULT_OG_IMAGE);
  const parsedDate = post.publishDate ? new Date(post.publishDate) : null;
  const isoDate =
    parsedDate && !Number.isNaN(parsedDate.getTime())
      ? parsedDate.toISOString()
      : '2026-03-17T00:00:00.000Z';

  const graph = [
    {
      '@type': 'BlogPosting',
      '@id': `${url}#article`,
      headline: post.title,
      description: post.excerpt,
      image: [imageUrl],
      datePublished: isoDate,
      dateModified: isoDate,
      mainEntityOfPage: url,
      articleSection: post.category,
      keywords: Array.isArray(post.tags) ? post.tags.join(', ') : post.category,
      author: {
        '@type': 'Person',
        name: post.author || 'TableTrex Equipment Lab',
      },
      publisher: {
        '@id': `${SITE_URL}/#organization`,
      },
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home',
          item: SITE_URL,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Journal',
          item: absoluteUrl('/blog'),
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: post.title,
          item: url,
        },
      ],
    },
  ];

  if (Array.isArray(post.faqs) && post.faqs.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: post.faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}

/**
 * ItemList schema for the main catalog /products page so crawlers index top SKUs cleanly.
 */
export function getCatalogItemListJsonLd(products = []) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'TableTrex India Table Tennis Equipment Catalog',
    url: absoluteUrl('/products'),
    numberOfItems: products.length,
    itemListElement: products.slice(0, 24).map((product, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      url: absoluteUrl(`/products/${product.id}`),
      name: `${product.name} (${product.price})`,
    })),
  };
}

/**
 * ItemList schema for the /blog newsroom page.
 */
export function getBlogItemListJsonLd(posts = []) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'TableTrex Table Tennis Equipment Guides & Blog',
    url: absoluteUrl('/blog'),
    numberOfItems: posts.length,
    itemListElement: posts.map((post, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      url: absoluteUrl(`/blog/${post.id}`),
      name: post.title,
    })),
  };
}

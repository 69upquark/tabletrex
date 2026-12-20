/* ─── Shared SEO Metadata & Schema.org JSON-LD Helpers ─── */

export const SITE_URL = 'https://tabletrex.in';
export const SITE_NAME = 'TableTrex';
export const SITE_ALT_NAME = 'TableTrex India';
export const DEFAULT_OG_IMAGE = '/images/hero-action.webp';
export const STORE_PHONE = '+91-7249821567';
export const STORE_EMAIL = 'hello@tabletrex.in';

const STORE_ADDRESS = {
  '@type': 'PostalAddress',
  addressLocality: 'Pune',
  addressRegion: 'Maharashtra',
  addressCountry: 'IN',
};

const MERCHANT_RETURN_POLICY = {
  '@type': 'MerchantReturnPolicy',
  applicableCountry: 'IN',
  returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
  merchantReturnDays: 7,
  returnMethod: 'https://schema.org/ReturnByMail',
  returnFees: 'https://schema.org/FreeReturn',
  merchantReturnLink: `${SITE_URL}/return-policy`,
};

const CATEGORY_COLLECTION_MAP = {
  'Ready Bats': {
    name: 'Ready Bats',
    path: '/collections/table-tennis-rackets-best-price-india',
  },
  Rubbers: {
    name: 'Rubbers',
    path: '/collections/table-tennis-rubbers-india',
  },
  Blades: {
    name: 'Blades',
    path: '/collections/table-tennis-blades-india',
  },
  'Plastic Balls': {
    name: 'Plastic Balls',
    path: '/collections/table-tennis-balls-3-star-india',
  },
};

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
 * Parse a human or ISO date string safely at noon UTC (12:00:00Z) so IST/other
 * local timezones never shift the calendar date backward.
 */
export function parseDateAtUtcNoon(dateValue, fallbackIso = '2026-03-17T12:00:00.000Z') {
  if (!dateValue) return new Date(fallbackIso);

  const raw = String(dateValue).trim();
  const isoDateOnlyMatch = raw.match(/^(\d{4}-\d{2}-\d{2})$/);
  if (isoDateOnlyMatch) {
    const parsed = new Date(`${isoDateOnlyMatch[1]}T12:00:00.000Z`);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }

  const parsedWithNoon = new Date(`${raw} 12:00:00 UTC`);
  if (!Number.isNaN(parsedWithNoon.getTime())) return parsedWithNoon;

  const fallbackParsed = new Date(raw);
  if (!Number.isNaN(fallbackParsed.getTime())) {
    return new Date(
      Date.UTC(
        fallbackParsed.getUTCFullYear(),
        fallbackParsed.getUTCMonth(),
        fallbackParsed.getUTCDate(),
        12,
        0,
        0
      )
    );
  }

  return new Date(fallbackIso);
}

/**
 * Build a Schema.org BreadcrumbList node (without @context) for @graph embedding.
 */
export function buildBreadcrumbListNode(items = []) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: absoluteUrl(item.url),
    })),
  };
}

/**
 * Standalone BreadcrumbList JSON-LD document.
 */
export function getBreadcrumbJsonLd(items = []) {
  return {
    '@context': 'https://schema.org',
    ...buildBreadcrumbListNode(items),
  };
}

/**
 * Site-wide SportingGoodsStore + WebSite schema graph for root layout.
 */
export function getSiteJsonLd() {
  const verifiedProfiles = [
    'https://github.com/69upquark/tabletrex',
    process.env.NEXT_PUBLIC_GBP_URL,
    process.env.NEXT_PUBLIC_INSTAGRAM_URL,
    process.env.NEXT_PUBLIC_YOUTUBE_URL,
    process.env.NEXT_PUBLIC_TRUSTPILOT_URL,
  ].filter(Boolean);

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'SportingGoodsStore',
        '@id': `${SITE_URL}/#organization`,
        additionalType: 'https://schema.org/OnlineStore',
        name: SITE_NAME,
        legalName: SITE_ALT_NAME,
        alternateName: [SITE_ALT_NAME, 'TableTrex Store', 'TableTrex Table Tennis India', 'tabletrex.in'],
        url: SITE_URL,
        logo: absoluteUrl('/icon-512.png'),
        image: absoluteUrl(DEFAULT_OG_IMAGE),
        description:
          'Official TableTrex India store for 21 authentic table tennis brands including Butterfly, Nittaku, Donic, Tibhar, Yasaka, Victas, Andro, Stiga, XIOM, DHS, Yinhe, Joola, Dr. Neubauer, Materialspezialist, TSP, Saviga, Dawei, Pips Kingdom, 729, Double Fish & Looop — blades, rubbers, rackets, 3-star balls, and free VOC-free assembly.',
        disambiguatingDescription:
          'Indian specialist table tennis equipment store selling Butterfly, Nittaku, Donic, Tibhar, Yasaka, Victas, Andro, Stiga, XIOM, DHS, Yinhe, Joola, Dr. Neubauer, Materialspezialist, TSP, Saviga, Dawei, Pips Kingdom, 729, Double Fish, and Looop rackets, blades, rubbers, and ITTF 3-star balls in Pune, Maharashtra — sporting goods ecommerce, unrelated to pharmaceuticals.',
        knowsAbout: [
          'Table Tennis',
          'Table Tennis Rackets',
          'Table Tennis Rubbers',
          'Table Tennis Blades',
          'ITTF 40+ Plastic Balls',
          'VOC-Free Racket Assembly',
          'Butterfly Tenergy',
          'Butterfly Dignics',
          'Butterfly Viscaria',
          'Nittaku Fastarc G-1',
          'Donic Waldner',
          'Tibhar Evolution MX-P',
          'Yasaka Rakza 7',
          'Yasaka Mark V',
          'Victas V>15 Extra',
          'Victas Curl P1V',
          'Andro Rasanter',
          'Stiga Allround Classic',
          'Stiga DNA Dragon Grip',
          'DHS Hurricane Long 5',
          'Joola Dynaryz',
          'Dr. Neubauer Killer',
          'Materialspezialist Kamikaze',
          '729 Mystery III',
          'Double Fish 1615',
          'XIOM Vega & Omega',
          'Yinhe Big Dipper',
          'TSP Curl P-3 & Spectol',
          'Saviga 388D',
          'Dawei 388C-1',
          'Pips Kingdom',
        ],
        telephone: STORE_PHONE,
        email: STORE_EMAIL,
        address: STORE_ADDRESS,
        priceRange: '₹₹',
        currenciesAccepted: 'INR',
        paymentAccepted: 'UPI, Credit Card, Debit Card, NetBanking, Bank Transfer',
        openingHoursSpecification: [
          {
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
            opens: '10:00',
            closes: '20:00',
          },
        ],
        publishingPrinciples: `${SITE_URL}/authenticity`,
        termsOfService: `${SITE_URL}/terms`,
        areaServed: {
          '@type': 'Country',
          name: 'India',
        },
        sameAs: verifiedProfiles,
        hasOfferCatalog: {
          '@type': 'OfferCatalog',
          name: 'TableTrex India Table Tennis Equipment Catalog',
          itemListElement: [
            { '@type': 'OfferCatalog', name: 'Table Tennis Blades', url: absoluteUrl('/collections/table-tennis-blades-india') },
            { '@type': 'OfferCatalog', name: 'Table Tennis Rubbers', url: absoluteUrl('/collections/table-tennis-rubbers-india') },
            { '@type': 'OfferCatalog', name: 'Long Pips, Short Pips & Anti-Spin Rubbers', url: absoluteUrl('/collections/long-pips-short-pips-anti-spin-rubbers-india') },
            { '@type': 'OfferCatalog', name: 'Ready-Made Table Tennis Rackets', url: absoluteUrl('/collections/table-tennis-rackets-best-price-india') },
            { '@type': 'OfferCatalog', name: 'ITTF 3-Star Plastic Balls', url: absoluteUrl('/collections/table-tennis-balls-3-star-india') },
            { '@type': 'OfferCatalog', name: 'Custom VOC-Free Bat Assembly', url: absoluteUrl('/builder') },
          ],
        },
        hasMerchantReturnPolicy: MERCHANT_RETURN_POLICY,
        contactPoint: [
          {
            '@type': 'ContactPoint',
            telephone: STORE_PHONE,
            email: STORE_EMAIL,
            contactType: 'sales',
            areaServed: 'IN',
            availableLanguage: ['English', 'Hindi'],
            url: absoluteUrl('/contact'),
          },
          {
            '@type': 'ContactPoint',
            telephone: STORE_PHONE,
            email: STORE_EMAIL,
            contactType: 'customer support',
            areaServed: 'IN',
            availableLanguage: ['English', 'Hindi'],
            url: absoluteUrl('/contact'),
          },
        ],
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        url: SITE_URL,
        name: SITE_NAME,
        alternateName: [SITE_ALT_NAME, 'TableTrex Store'],
        description:
          'Official TableTrex India (tabletrex.in) sporting goods store for 461+ genuine Butterfly, Nittaku, Donic, Tibhar, Yasaka, Victas, Andro, Stiga, XIOM, DHS, Yinhe, Joola, Dr. Neubauer, Materialspezialist, TSP, Saviga, Dawei, Pips Kingdom, 729, Double Fish & Looop table tennis products.',
        publisher: {
          '@id': `${SITE_URL}/#organization`,
        },
        inLanguage: 'en-IN',
        potentialAction: {
          '@type': 'SearchAction',
          target: {
            '@type': 'EntryPoint',
            urlTemplate: `${SITE_URL}/products?q={search_term_string}`,
          },
          'query-input': 'required name=search_term_string',
        },
      },
    ],
  };
}

/**
 * Homepage WebPage + FAQPage schema so Google & AI Search read verified store facts on /.
 */
export function getHomePageJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${SITE_URL}/#webpage`,
        url: SITE_URL,
        name: 'TableTrex India — Buy Table Tennis Blades, Rubbers & Rackets Online',
        description:
          'Official TableTrex India store in Pune, Maharashtra for 461+ genuine table tennis blades, rubbers, match rackets, and 3-star balls across 21 global brands.',
        inLanguage: 'en-IN',
        dateModified: '2026-12-20T12:00:00.000Z',
        isPartOf: { '@id': `${SITE_URL}/#website` },
        about: { '@id': `${SITE_URL}/#organization` },
        primaryImageOfPage: { '@type': 'ImageObject', url: absoluteUrl(DEFAULT_OG_IMAGE) },
        speakable: {
          '@type': 'SpeakableSpecification',
          cssSelector: ['h1', '.hero-tagline', '.about-hero-sub'],
        },
      },
      {
        '@type': 'FAQPage',
        '@id': `${SITE_URL}/#faq`,
        mainEntity: [
          {
            '@type': 'Question',
            name: 'Is TableTrex India (tabletrex.in) a genuine table tennis store?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Yes. TableTrex India operates a Pune, Maharashtra table tennis assembly workshop supplying 461+ authentic blades, rubbers, rackets, and 3-star balls across 21 brands (Butterfly, Nittaku, Donic, Tibhar, Yasaka, Victas, Andro, Stiga, XIOM, DHS, Yinhe, Joola, Dr. Neubauer, Materialspezialist, TSP, Saviga, Dawei, Pips Kingdom, 729, Double Fish, and Looop) with pre-dispatch WhatsApp hologram photo proof (+91 72498 21567), GST tax invoices, and a 7-day return policy.',
            },
          },
          {
            '@type': 'Question',
            name: 'How does TableTrex verify product authenticity before shipping?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Before dispatch from Pune, TableTrex sends unedited WhatsApp photos of your sealed product security hologram, official Indian importer MRP sticker, and digital gram-scale weight reading, plus provides a GST tax invoice.',
            },
          },
          {
            '@type': 'Question',
            name: 'Does TableTrex offer free custom racket gluing and Pan-India shipping?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Yes. Blade and rubber combos include free VOC-free latex assembly, pressure rolling, flush cutting, and branded edge tape in Pune, with insured Pan-India express shipping via Bluedart, Delhivery, and DTDC.',
            },
          },
        ],
      },
    ],
  };
}

const BRAND_COLLECTION_MAP = {
  Butterfly: { name: 'Butterfly India Store', path: '/collections/butterfly-table-tennis-india' },
  Donic: { name: 'Donic India Store', path: '/collections/donic-table-tennis-india' },
  Nittaku: { name: 'Nittaku India Store', path: '/collections/nittaku-table-tennis-india' },
  Tibhar: { name: 'Tibhar India Store', path: '/collections/tibhar-table-tennis-india' },
  Yasaka: { name: 'Yasaka India Store', path: '/collections/yasaka-table-tennis-india' },
  Victas: { name: 'Victas India Store', path: '/collections/victas-table-tennis-india' },
  Andro: { name: 'Andro India Store', path: '/collections/andro-table-tennis-india' },
  Stiga: { name: 'Stiga India Store', path: '/collections/stiga-table-tennis-india' },
  DHS: { name: 'DHS India Store', path: '/collections/dhs-table-tennis-india' },
  Joola: { name: 'Joola India Store', path: '/collections/joola-table-tennis-india' },
  'Dr. Neubauer': { name: 'Dr. Neubauer India Store', path: '/collections/dr-neubauer-table-tennis-india' },
  Materialspezialist: { name: 'Materialspezialist India Store', path: '/collections/materialspezialist-table-tennis-india' },
  '729': { name: '729 & Double Fish India', path: '/collections/729-double-fish-table-tennis-india' },
  'Double Fish': { name: '729 & Double Fish India', path: '/collections/729-double-fish-table-tennis-india' },
  XIOM: { name: 'XIOM India Store', path: '/collections/xiom-table-tennis-india' },
  Yinhe: { name: 'Yinhe India Store', path: '/collections/yinhe-table-tennis-india' },
  TSP: { name: 'TSP India Store', path: '/collections/tsp-table-tennis-india' },
  Saviga: { name: 'Saviga India Store', path: '/collections/saviga-table-tennis-india' },
  Dawei: { name: 'Dawei India Store', path: '/collections/dawei-table-tennis-india' },
  'Pips Kingdom': { name: 'Pips Kingdom India Store', path: '/collections/pips-kingdom-table-tennis-india' },
};

/**
 * Generate factual, product-specific FAQs for rich results & AI answers on all SKUs.
 */
export function getProductFaqs(product) {
  const cleanName = String(product?.name || '').replace(/\s+/g, ' ').trim();
  const brand = product?.brand || 'TableTrex';
  const category = product?.category || 'Table Tennis Equipment';
  const priceStr = product?.price || `₹${Math.round(Number(product?.numericPrice) || 0).toLocaleString('en-IN')}`;
  const isCustomGear = category === 'Blades' || category === 'Rubbers';

  return [
    {
      question: `What is the price of ${cleanName} in India at TableTrex?`,
      answer: `${cleanName} by ${brand} is available at ${priceStr} (inclusive of GST, with official GST tax invoice) at TableTrex India (${SITE_URL}).`,
    },
    {
      question: `Is ${cleanName} at TableTrex 100% genuine?`,
      answer: `Yes. Every ${brand} ${category.toLowerCase()} unit is sourced through official manufacturer/authorized Indian importer channels (${product?.origin || 'Factory Imported'}). Before shipping from our Pune workshop, we send unedited WhatsApp photos (+91 72498 21567) of the security hologram, barcode, and importer MRP sticker.`,
    },
    {
      question: isCustomGear
        ? `Does TableTrex offer free VOC-free gluing for ${cleanName}?`
        : `How fast does TableTrex ship ${cleanName} across India?`,
      answer: isCustomGear
        ? `Yes. When you order ${cleanName} together with a blade and rubber sheets in one order, our Pune workshop performs complimentary VOC-free latex assembly, pressure rolling, 0.2 mm flush cutting, and branded edge taping at ₹0 extra charge.`
        : `Orders confirmed before 2:00 PM IST (Mon–Sat) dispatch same-day from our Pune, Maharashtra workshop via Bluedart, Delhivery, or DTDC Insured Air — reaching metro cities in 2–3 business days and rest of India in 3–5 business days.`,
    },
  ];
}

/**
 * Product + Offer + optional AggregateRating + FAQPage + BreadcrumbList schema for product detail pages.
 */
export function getProductJsonLd(product) {
  const url = absoluteUrl(`/products/${product.id}`);
  const imageUrls = Array.from(
    new Set([product.image || DEFAULT_OG_IMAGE, ...(Array.isArray(product.images) ? product.images : [])].filter(Boolean))
  ).map((src) => absoluteUrl(src));
  const price = Number(product.numericPrice) || 0;
  const mrpPrice = Number(product.mrpPrice) || 0;
  const ratingValue = Number(product.rating);
  const reviewCount = Number(product.reviews);
  const hasVerifiedRating =
    Number.isFinite(ratingValue) &&
    ratingValue > 0 &&
    Number.isFinite(reviewCount) &&
    reviewCount > 0;

  const imageObjects = imageUrls.map((src) => ({
    '@type': 'ImageObject',
    url: src,
    contentUrl: src,
    name: `${product.name} — ${product.brand} ${product.category}`,
    caption: `${product.name} by ${product.brand} available in India at TableTrex (${product.price || ''})`,
  }));

  const additionalProperty = [
    product.origin ? { '@type': 'PropertyValue', name: 'Origin', value: product.origin } : null,
    product.material ? { '@type': 'PropertyValue', name: 'Material', value: product.material } : null,
    product.specs ? { '@type': 'PropertyValue', name: 'Specifications', value: product.specs } : null,
    { '@type': 'PropertyValue', name: 'Authenticity Verification', value: 'Pre-dispatch WhatsApp hologram & importer MRP photo proof' },
  ].filter(Boolean);

  const productNode = {
    '@type': 'Product',
    '@id': `${url}#product`,
    name: product.name,
    image: imageObjects.length === 1 ? imageObjects[0] : imageObjects,
    keywords: `${product.name}, ${product.brand} ${product.category} India, buy ${product.name} online India, ${product.name} price India, TableTrex`,
    description:
      product.desc ||
      `${product.name} by ${product.brand} — ${product.specs || product.category}`,
    sku: product.id,
    ...(product.mpn ? { mpn: product.mpn } : {}),
    category: product.category,
    ...(product.material ? { material: product.material } : {}),
    additionalProperty,
    brand: {
      '@type': 'Brand',
      name: product.brand,
    },
    offers: {
      '@type': 'Offer',
      url,
      priceCurrency: 'INR',
      price: price.toFixed(2),
      ...(mrpPrice > price
        ? {
            priceSpecification: {
              '@type': 'UnitPriceSpecification',
              priceType: 'https://schema.org/StrikethroughPrice',
              price: mrpPrice.toFixed(2),
              priceCurrency: 'INR',
            },
          }
        : {}),
      priceValidUntil: '2027-12-31',
      availability: 'https://schema.org/InStock',
      itemCondition: 'https://schema.org/NewCondition',
      seller: {
        '@id': `${SITE_URL}/#organization`,
      },
      shippingDetails: {
        '@type': 'OfferShippingDetails',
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
      hasMerchantReturnPolicy: MERCHANT_RETURN_POLICY,
    },
    ...(hasVerifiedRating
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: String(ratingValue),
            bestRating: '5',
            worstRating: '1',
            reviewCount: String(reviewCount),
          },
        }
      : {}),
  };

  const categoryCollection = CATEGORY_COLLECTION_MAP[product.category];
  const brandCollection = BRAND_COLLECTION_MAP[product.brand];
  const breadcrumbItems = [
    { name: 'Home', url: '/' },
    { name: 'Products', url: '/products' },
    ...(brandCollection
      ? [{ name: brandCollection.name, url: brandCollection.path }]
      : categoryCollection
      ? [{ name: categoryCollection.name, url: categoryCollection.path }]
      : []),
    { name: product.name, url: `/products/${product.id}` },
  ];

  const productFaqs = getProductFaqs(product);

  return {
    '@context': 'https://schema.org',
    '@graph': [
      productNode,
      buildBreadcrumbListNode(breadcrumbItems),
      {
        '@type': 'FAQPage',
        '@id': `${url}#faq`,
        mainEntity: productFaqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer,
          },
        })),
      },
      {
        '@type': 'WebPage',
        '@id': `${url}#webpage`,
        url,
        name: `${product.name} — ${product.price} | ${SITE_NAME}`,
        inLanguage: 'en-IN',
        dateModified: '2026-12-20T12:00:00.000Z',
        isPartOf: { '@id': `${SITE_URL}/#website` },
        about: { '@id': `${url}#product` },
        speakable: {
          '@type': 'SpeakableSpecification',
          cssSelector: ['h1', '.pd-aeo-answer'],
        },
      },
    ],
  };
}

/**
 * BlogPosting + optional FAQPage + BreadcrumbList schema for blog articles.
 */
export function getBlogPostJsonLd(post) {
  const url = absoluteUrl(`/blog/${post.id}`);
  const imageUrl = absoluteUrl(post.image || DEFAULT_OG_IMAGE);
  const isoDate = parseDateAtUtcNoon(post.publishDate).toISOString();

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
      inLanguage: 'en-IN',
      speakable: {
        '@type': 'SpeakableSpecification',
        cssSelector: ['h1', '.blog-takeaways'],
      },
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
    buildBreadcrumbListNode([
      { name: 'Home', url: '/' },
      { name: 'Journal', url: '/blog' },
      { name: post.title, url: `/blog/${post.id}` },
    ]),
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
 * ItemList schema for the main catalog /products page so crawlers index all SKUs cleanly.
 */
export function getCatalogItemListJsonLd(products = []) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    '@id': `${SITE_URL}/products#itemlist`,
    name: 'TableTrex India Table Tennis Equipment Catalog',
    url: absoluteUrl('/products'),
    numberOfItems: products.length,
    itemListElement: products.map((product, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      url: absoluteUrl(`/products/${product.id}`),
      name: `${String(product.name || '').replace(/\s+/g, ' ').trim()} (${product.price})`,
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
    '@id': `${SITE_URL}/blog#itemlist`,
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

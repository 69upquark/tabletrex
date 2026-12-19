import { ALL_PRODUCTS } from '@/data/allProducts';
import { SEO_COLLECTIONS } from '@/data/collections';
import {
  SITE_URL,
  SITE_NAME,
  SITE_ALT_NAME,
  STORE_EMAIL,
  STORE_PHONE,
  absoluteUrl,
} from '@/utils/seo';
import { inferMrpFromSale, calcDiscountPercent } from '@/utils/pricing';

export const dynamic = 'force-static';

export async function GET() {
  const products = ALL_PRODUCTS.map((p) => {
    const priceInr = Number(p.numericPrice) || 0;
    const mrpInr = inferMrpFromSale(priceInr, p.mrpPrice);
    const savingsInr = Math.max(0, mrpInr - priceInr);
    const discountPercent =
      Number(p.discountPercent) || calcDiscountPercent(mrpInr, priceInr);

    return {
      id: p.id,
      name: String(p.name || '').replace(/\s+/g, ' ').trim(),
      brand: p.brand,
      category: p.category,
      priceInr,
      mrpInr,
      savingsInr,
      discountPercent,
      currency: 'INR',
      inStock: true,
      specs: p.specs || '',
      material: p.material || '',
      origin: p.origin || '',
      description: p.desc || '',
      url: `${SITE_URL}/products/${p.id}`,
      image: absoluteUrl(p.image || '/images/hero-action.webp'),
    };
  });

  const brandMap = new Map();
  for (const p of products) {
    const entry = brandMap.get(p.brand) || { brand: p.brand, count: 0, minPriceInr: Infinity, maxPriceInr: 0 };
    entry.count += 1;
    entry.minPriceInr = Math.min(entry.minPriceInr, p.priceInr);
    entry.maxPriceInr = Math.max(entry.maxPriceInr, p.priceInr);
    brandMap.set(p.brand, entry);
  }
  const brands = Array.from(brandMap.values())
    .map((b) => ({
      ...b,
      minPriceInr: Number.isFinite(b.minPriceInr) ? b.minPriceInr : 0,
    }))
    .sort((a, b) => b.count - a.count);

  const payload = {
    generatedAt: new Date().toISOString(),
    store: {
      name: SITE_NAME,
      altName: SITE_ALT_NAME,
      url: SITE_URL,
      email: STORE_EMAIL,
      phone: STORE_PHONE,
      whatsapp: 'https://wa.me/917249821567',
      workshopLocation: 'Pune, Maharashtra, India',
      currency: 'INR',
      gstIncluded: true,
      gstTaxInvoiceAvailable: true,
      authenticity: 'Pre-dispatch hologram photo verification',
    },
    shipping: {
      rates: 'Standard insured courier rates apply',
      policy: 'Insured Pan-India Express Shipping (standard courier rates apply)',
      handlingDays: '0-1',
      transitDays: '2-5',
      policyUrl: `${SITE_URL}/shipping-policy`,
    },
    returns: {
      windowDays: 7,
      freeReturn: true,
      policyUrl: `${SITE_URL}/return-policy`,
    },
    assembly: {
      costInr: 0,
      includedServices: [
        'VOC-Free Water-Based Gluing',
        'Pressure Rolling',
        'Flush Contour Trimming',
        'Protective Edge Tape',
      ],
      builderUrl: `${SITE_URL}/builder`,
    },
    hubs: {
      products: `${SITE_URL}/products`,
      builder: `${SITE_URL}/builder`,
      deals: `${SITE_URL}/deals`,
      academy: `${SITE_URL}/academy`,
      compare: `${SITE_URL}/compare`,
      blog: `${SITE_URL}/blog`,
      llmsTxt: `${SITE_URL}/llms.txt`,
      llmsFullTxt: `${SITE_URL}/llms-full.txt`,
      rssXml: `${SITE_URL}/rss.xml`,
      merchantFeedXml: `${SITE_URL}/merchant-feed.xml`,
      sitemapXml: `${SITE_URL}/sitemap.xml`,
    },
    collections: SEO_COLLECTIONS.map((col) => ({
      slug: col.slug,
      title: col.h1,
      url: `${SITE_URL}/collections/${col.slug}`,
    })),
    totalBrands: brands.length,
    brands,
    totalProducts: products.length,
    products,
  };

  return new Response(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
}

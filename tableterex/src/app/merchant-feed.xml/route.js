import { ALL_PRODUCTS } from '@/data/allProducts';
import { SITE_URL } from '@/utils/seo';

export const dynamic = 'force-static';

// Google taxonomy: Sporting Goods > Indoor Games > Ping Pong
const GOOGLE_PRODUCT_CATEGORY_MAP = {
  'Ready Bats': '3375',
  Blades: '3900',
  Rubbers: '3900',
  'Plastic Balls': '3964',
  'Care & Glue': '3900',
};

function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildAbsoluteAssetUrl(path) {
  if (!path) return `${SITE_URL}/images/hero-action.webp`;
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${SITE_URL}${normalized}`;
}

export async function GET() {
  const itemsXml = ALL_PRODUCTS.map((p) => {
    const id = escapeXml(p.id);
    const title = escapeXml(String(p.name || '').replace(/\s+/g, ' ').trim());
    const description = escapeXml(
      p.desc || `${p.name} by ${p.brand} — ${p.specs || p.category}`
    );
    const link = escapeXml(`${SITE_URL}/products/${p.id}`);
    const imageLink = escapeXml(buildAbsoluteAssetUrl(p.image));
    const numericPrice = Number(p.numericPrice) || 0;
    const mrpPrice = Number(p.mrpPrice) || 0;
    const hasSale = mrpPrice > numericPrice;
    const basePrice = `${(hasSale ? mrpPrice : numericPrice).toFixed(2)} INR`;
    const salePriceTag = hasSale
      ? `\n      <g:sale_price>${numericPrice.toFixed(2)} INR</g:sale_price>`
      : '';
    const brand = escapeXml(p.brand);
    const mpn = escapeXml(p.mpn);
    const material = escapeXml(p.material);
    const productType = escapeXml(p.category);
    const googleCategory = GOOGLE_PRODUCT_CATEGORY_MAP[p.category] || '1008';

    return `    <item>
      <g:id>${id}</g:id>
      <g:title>${title}</g:title>
      <g:description>${description}</g:description>
      <g:link>${link}</g:link>
      <g:image_link>${imageLink}</g:image_link>
      <g:condition>new</g:condition>
      <g:availability>in_stock</g:availability>
      <g:price>${basePrice}</g:price>${salePriceTag}
      <g:brand>${brand}</g:brand>
      <g:identifier_exists>no</g:identifier_exists>
      ${mpn ? `<g:mpn>${mpn}</g:mpn>` : ''}
      ${material ? `<g:material>${material}</g:material>` : ''}
      <g:product_highlight>100% authentic with pre-dispatch WhatsApp hologram photo proof</g:product_highlight>
      <g:product_highlight>GST-inclusive INR price with official GST tax invoice</g:product_highlight>
      <g:product_highlight>Insured Pan-India express shipping from Pune workshop</g:product_highlight>
      <g:custom_label_0>${brand}</g:custom_label_0>
      <g:custom_label_1>${productType}</g:custom_label_1>
      <g:google_product_category>${googleCategory}</g:google_product_category>
      <g:product_type>${productType}</g:product_type>
    </item>`;
  }).join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>TableTrex India Official Table Tennis Equipment Catalog</title>
    <link>${SITE_URL}</link>
    <description>Official TableTrex India store for 461+ authentic Butterfly, Nittaku, Donic, Tibhar, Yasaka, Victas, Andro, Stiga, XIOM, DHS, Yinhe, Joola, Dr. Neubauer, Materialspezialist, TSP, Saviga, Dawei, Pips Kingdom, 729, Double Fish &amp; Looop table tennis blades, rubbers, ready bats, and 3-star balls.</description>
${itemsXml}
  </channel>
</rss>
`;

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
}

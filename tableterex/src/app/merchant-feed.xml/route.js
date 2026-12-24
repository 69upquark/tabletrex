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

const CATEGORY_SUFFIX_MAP = {
  'Ready Bats': 'Table Tennis Racket',
  Blades: 'Table Tennis Blade',
  Rubbers: 'Table Tennis Rubber',
  'Plastic Balls': 'Table Tennis 40+ Balls',
  'Care & Glue': 'Table Tennis Accessory',
};

const KEEP_UPPERCASE = new Set([
  'FL', 'ST', 'AN', 'CS', 'CP', 'JP', 'ALC', 'ZLC', 'FX', 'ABS', 'ITTF',
  'DHS', 'TSP', 'XIOM', 'PVC', 'VOC', 'RDJ', 'TB5', 'MX-P', 'MX-S', 'MX-D',
  'EL-P', 'EL-S', 'FX-P', 'FX-S', 'PRO', 'MAX', 'OFF', 'OFF+', 'OFF-', 'ALL',
  'ALL+', 'DEF', 'OX', '3D', 'UV', 'XL', 'II', 'III', 'IV', 'XX', 'XXX',
  'NUZN', 'ZLF', 'CNF', 'SALC', 'SZLC', 'HL5', 'H3', 'Y40+', 'H40+', 'S40+',
  '09C', 'Z1', 'Z2', 'Z3', 'C1', 'G1', 'S1', 'S2', 'S3', 'R48', 'R53', 'R42',
  'K1', 'K2', 'K3', 'V15', 'V20', 'V22', '5Q', '729', 'LOOOP',
]);

function normalizeFeedTitleCase(str) {
  return String(str || '')
    .split(/(\s+)/)
    .map((tok) => {
      if (/^\s+$/.test(tok)) return tok;
      const bare = tok.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9+]+$/g, '');
      const upperBare = bare.toUpperCase();
      if (!bare || KEEP_UPPERCASE.has(upperBare)) return tok;
      // Keep short codes like 2–3 letter model codes with digits (e.g. D05, 05, 64, 80, R7)
      if (/\d/.test(bare) && bare.length <= 4) return tok;
      // Convert ALL-CAPS words of length >= 4 (including Unicode like SCHILDKRÖT -> Schildkröt)
      if (/^[\p{Lu}]{4,}$/u.test(bare)) {
        const tc = bare.charAt(0).toUpperCase() + bare.slice(1).toLowerCase();
        return tok.replace(bare, tc);
      }
      return tok;
    })
    .join('');
}

function enrichFeedTitle(name, category) {
  const clean = normalizeFeedTitleCase(String(name || '').replace(/\s+/g, ' ').trim());
  const suffix = CATEGORY_SUFFIX_MAP[category] || 'Table Tennis Equipment';
  const lower = clean.toLowerCase();
  if (
    lower.includes('table tennis') ||
    (category === 'Rubbers' && lower.includes('rubber')) ||
    (category === 'Blades' && lower.includes('blade')) ||
    (category === 'Ready Bats' && (lower.includes('racket') || lower.includes('bat'))) ||
    (category === 'Plastic Balls' && lower.includes('ball'))
  ) {
    return `${clean} — Table Tennis`;
  }
  return `${clean} ${suffix}`;
}

export async function GET() {
  const itemsXml = ALL_PRODUCTS.map((p) => {
    const id = escapeXml(p.id);
    const rawTitle = String(p.name || '').replace(/\s+/g, ' ').trim();
    const baseTitle = enrichFeedTitle(rawTitle, p.category);
    const title = escapeXml(p.mpn ? `${baseTitle} (${p.mpn})` : baseTitle);
    const catLabel = CATEGORY_SUFFIX_MAP[p.category] || 'Table Tennis Equipment';
    const rawDesc = String(
      p.desc || `${rawTitle} by ${p.brand} — ${p.specs || p.category}`
    ).trim();
    const enrichedDesc = /table tennis/i.test(rawDesc)
      ? rawDesc
      : `${rawTitle} (${catLabel} by ${p.brand}). ${rawDesc}`;
    const description = escapeXml(enrichedDesc);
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
      <g:availability>${p.inStock === false ? 'out_of_stock' : 'in_stock'}</g:availability>
      <g:price>${basePrice}</g:price>${salePriceTag}
      <g:brand>${brand}</g:brand>
      <g:identifier_exists>no</g:identifier_exists>
      ${mpn ? `<g:mpn>${mpn}</g:mpn>` : ''}
      ${material ? `<g:material>${material}</g:material>` : ''}
      <g:shipping>
        <g:country>IN</g:country>
        <g:service>Insured Pan-India Express Courier</g:service>
        <g:price>150.00 INR</g:price>
        <g:min_handling_time>0</g:min_handling_time>
        <g:max_handling_time>1</g:max_handling_time>
        <g:min_transit_time>2</g:min_transit_time>
        <g:max_transit_time>5</g:max_transit_time>
      </g:shipping>
      <g:return_policy_label>default</g:return_policy_label>
      <g:product_highlight>Verified lower INR pricing on flagship Butterfly, Nittaku, Donic &amp; Tibhar gear in India</g:product_highlight>
      <g:product_highlight>Genuine sporting goods with pre-dispatch WhatsApp hologram photo proof</g:product_highlight>
      <g:product_highlight>GST-inclusive INR price with official GST tax invoice</g:product_highlight>
      <g:product_highlight>Flat ₹150 insured Pan-India express shipping from Pune workshop</g:product_highlight>
      <g:product_highlight>Use code TTXCLUB5 for extra 5% off orders ₹10,000+</g:product_highlight>
      <g:custom_label_0>${brand}</g:custom_label_0>
      <g:custom_label_1>${productType}</g:custom_label_1>
      <g:google_product_category>${googleCategory}</g:google_product_category>
      <g:product_type>Sporting Goods &gt; Indoor Games &gt; Table Tennis &gt; ${productType}</g:product_type>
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

import { ALL_PRODUCTS } from '@/data/allProducts';
import { SITE_URL } from '@/utils/seo';

export const dynamic = 'force-static';

function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildAbsoluteAssetUrl(path) {
  if (!path) return `${SITE_URL}/images/hero-action.jpg`;
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${SITE_URL}${normalized}`;
}

export async function GET() {
  const itemsXml = ALL_PRODUCTS.map((p) => {
    const id = escapeXml(p.id);
    const title = escapeXml(p.name);
    const description = escapeXml(
      p.desc || `${p.name} by ${p.brand} — ${p.specs || p.category}`
    );
    const link = escapeXml(`${SITE_URL}/products/${p.id}`);
    const imageLink = escapeXml(buildAbsoluteAssetUrl(p.image));
    const price = `${Number(p.numericPrice || 0).toFixed(2)} INR`;
    const brand = escapeXml(p.brand);
    const mpn = escapeXml(String(p.id || '').toUpperCase());
    const productType = escapeXml(p.category);

    return `    <item>
      <g:id>${id}</g:id>
      <g:title>${title}</g:title>
      <g:description>${description}</g:description>
      <g:link>${link}</g:link>
      <g:image_link>${imageLink}</g:image_link>
      <g:condition>new</g:condition>
      <g:availability>in_stock</g:availability>
      <g:price>${price}</g:price>
      <g:brand>${brand}</g:brand>
      <g:mpn>${mpn}</g:mpn>
      <g:product_type>${productType}</g:product_type>
      <g:identifier_exists>false</g:identifier_exists>
      <g:shipping>
        <g:country>IN</g:country>
        <g:price>0.00 INR</g:price>
      </g:shipping>
    </item>`;
  }).join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>TableTrex India Official Table Tennis Equipment Catalog</title>
    <link>${SITE_URL}</link>
    <description>Official TableTrex India store for Butterfly, Nittaku, Donic, and Tibhar table tennis blades, rubbers, ready bats, and 3-star balls.</description>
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

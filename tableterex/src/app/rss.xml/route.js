import { BLOG_POSTS } from '@/data/blogPosts';
import { SITE_URL, STORE_EMAIL, parseDateAtUtcNoon } from '@/utils/seo';

export const dynamic = 'force-static';

function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export async function GET() {
  const buildDate = new Date('2026-12-20T12:00:00.000Z').toUTCString();

  const flagshipItems = [
    {
      title: 'TableTrex India — Online Table Tennis Shop & Ready-Stock Gear',
      link: `${SITE_URL}/deals`,
      guid: `${SITE_URL}/deals`,
      pubDate: buildDate,
      category: 'PRO DEALS',
      author: `${STORE_EMAIL} (TableTrex India)`,
      description:
        'Shop authentic Butterfly, Nittaku, Donic, Yasaka, Victas, Andro, Stiga, XIOM, DHS, Yinhe, Joola, Dr. Neubauer, Materialspezialist, TSP, Saviga, Dawei, Pips Kingdom, 729, Double Fish & Looop blades, rubbers, ready bats, and 3-star balls online in India with insured Pan-India express shipping.',
    },
    {
      title: 'TableTrex Gear Comparison Lab — Side-by-Side Rubber & Blade Benchmarks',
      link: `${SITE_URL}/compare`,
      guid: `${SITE_URL}/compare`,
      pubDate: buildDate,
      category: 'COMPARISON LAB',
      author: `${STORE_EMAIL} (TableTrex Lab)`,
      description:
        'Compare Butterfly Tenergy 05 vs Dignics 09C, Glayzer vs Glayzer 09C, Glayzer 09C vs Rozena, Donic Baracuda vs Rakza 7, Feint Long II vs III, Super Anti vs Dr. Neubauer Gorilla, and 38 equipment matchups with TableTrex INR prices.',
    },
  ];

  const blogItems = BLOG_POSTS.map((post) => ({
    title: post.title,
    link: `${SITE_URL}/blog/${post.id}`,
    guid: `${SITE_URL}/blog/${post.id}`,
    pubDate: parseDateAtUtcNoon(post.publishDate).toUTCString(),
    category: post.category || 'GUIDES',
    author: `${STORE_EMAIL} (${post.author || 'TableTrex Lab'})`,
    description: post.excerpt || post.title,
  }));

  const itemsXml = [...flagshipItems, ...blogItems]
    .map(
      (item) => `    <item>
      <title>${escapeXml(item.title)}</title>
      <link>${escapeXml(item.link)}</link>
      <guid isPermaLink="true">${escapeXml(item.guid)}</guid>
      <pubDate>${escapeXml(item.pubDate)}</pubDate>
      <category>${escapeXml(item.category)}</category>
      <author>${escapeXml(item.author)}</author>
      <description>${escapeXml(item.description)}</description>
    </item>`
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>TableTrex India — Table Tennis Guides, Gear Comparisons &amp; Pro Deals</title>
    <link>${SITE_URL}</link>
    <description>Technical table tennis equipment guides, side-by-side blade &amp; rubber comparisons, and direct INR gear from TableTrex — Indian online table tennis shop (Pune, India).</description>
    <language>en-in</language>
    <lastBuildDate>${escapeXml(buildDate)}</lastBuildDate>
    <atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml" />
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

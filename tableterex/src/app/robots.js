import { SITE_URL } from '@/utils/seo';

export const dynamic = 'force-static';

export default function robots() {
  const allowedCrawlers = [
    '*',
    'Googlebot',
    'Bingbot',
    'OAI-SearchBot',
    'ChatGPT-User',
    'GPTBot',
    'PerplexityBot',
    'ClaudeBot',
    'Applebot',
  ];

  return {
    rules: allowedCrawlers.map((userAgent) => ({
      userAgent,
      allow: '/',
      disallow: ['/api/', '/stats'],
    })),
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: 'tabletrex.in',
  };
}

import { SITE_URL } from '@/utils/seo';

export const dynamic = 'force-static';

export default function robots() {
  const allowedCrawlers = [
    '*',
    'Googlebot',
    'Google-Extended',
    'Bingbot',
    'OAI-SearchBot',
    'ChatGPT-User',
    'GPTBot',
    'PerplexityBot',
    'Perplexity-User',
    'ClaudeBot',
    'Claude-SearchBot',
    'Claude-Web',
    'Applebot',
    'DuckAssistBot',
    'Meta-ExternalAgent',
    'Amazonbot',
    'BraveBot',
  ];

  return {
    rules: allowedCrawlers.map((userAgent) => ({
      userAgent,
      allow: '/',
      disallow: ['/api/', '/stats', '/admin', '/*?sort=', '/*?filter='],
    })),
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: 'tabletrex.in',
  };
}

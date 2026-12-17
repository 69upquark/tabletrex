import { notFound } from 'next/navigation';
import { BLOG_POSTS } from '@/data/blogPosts';
import {
  SITE_NAME,
  DEFAULT_OG_IMAGE,
  absoluteUrl,
  getBlogPostJsonLd,
  serializeJsonLd,
} from '@/utils/seo';
import BlogPostClient from './BlogPostClient';

/**
 * Required by Next.js static HTML export (`output: 'export'`)
 */
export function generateStaticParams() {
  return BLOG_POSTS.map((post) => ({
    id: post.id,
  }));
}

export async function generateMetadata({ params }) {
  const resolvedParams = await params;
  const post = BLOG_POSTS.find((p) => p.id === resolvedParams?.id);

  if (!post) {
    return {
      title: 'Article Not Found',
      robots: { index: false, follow: false },
    };
  }

  const imagePath = post.image || DEFAULT_OG_IMAGE;

  return {
    title: post.title,
    description: post.excerpt,
    keywords: Array.isArray(post.tags)
      ? [...post.tags, 'table tennis guide india', 'TableTrex']
      : ['table tennis equipment guide', 'TableTrex'],
    alternates: {
      canonical: `/blog/${post.id}`,
    },
    openGraph: {
      type: 'article',
      locale: 'en_IN',
      siteName: SITE_NAME,
      url: absoluteUrl(`/blog/${post.id}`),
      title: post.title,
      description: post.excerpt,
      images: [
        {
          url: imagePath,
          alt: post.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: post.title,
      description: post.excerpt,
      images: [imagePath],
    },
  };
}

export default async function Page({ params }) {
  const resolvedParams = await params;
  const post = BLOG_POSTS.find((p) => p.id === resolvedParams?.id);

  if (!post) {
    notFound();
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(getBlogPostJsonLd(post)),
        }}
      />
      <BlogPostClient postId={post.id} />
    </>
  );
}

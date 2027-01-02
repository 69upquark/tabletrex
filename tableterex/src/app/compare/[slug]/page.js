import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import AddToBagMiniButton from '@/components/AddToBagMiniButton';
import { ALL_PRODUCTS } from '@/data/allProducts';
import {
  COMPARISON_MATCHUPS,
  getAllResolvedComparisons,
  getComparisonBySlug,
} from '@/data/comparisons';
import {
  calcDiscountPercent,
  formatINR,
  inferMrpFromSale,
} from '@/utils/pricing';
import {
  SITE_URL,
  SITE_NAME,
  DEFAULT_OG_IMAGE,
  absoluteUrl,
  buildBreadcrumbListNode,
  serializeJsonLd,
} from '@/utils/seo';

function normalizeName(value) {
  return String(value || '').replace(/\s+/g, ' ').trim();
}

function getComparisonJsonLd(comparison) {
  const pageUrl = absoluteUrl(`/compare/${comparison.slug}`);
  const leftName = normalizeName(comparison.leftProduct.name);
  const rightName = normalizeName(comparison.rightProduct.name);

  const hasVideos = Array.isArray(comparison.youtubeVideos) && comparison.youtubeVideos.length > 0;
  const graph = [
    {
      '@type': 'WebPage',
      '@id': `${pageUrl}#webpage`,
      url: pageUrl,
      name: comparison.title,
      description: comparison.seoDescription,
      inLanguage: 'en-IN',
      isPartOf: {
        '@id': `${SITE_URL}/#website`,
      },
      about: [
        {
          '@type': 'Thing',
          name: leftName,
          url: absoluteUrl(`/products/${comparison.leftProduct.id}`),
        },
        {
          '@type': 'Thing',
          name: rightName,
          url: absoluteUrl(`/products/${comparison.rightProduct.id}`),
        },
      ],
      ...(hasVideos
        ? {
            mentions: comparison.youtubeVideos.map((video) => ({
              '@type': 'VideoObject',
              name: video.title,
              url: video.url,
              description: video.summary,
              thumbnailUrl: `https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`,
              author: {
                '@type': 'Organization',
                name: video.channel,
              },
            })),
          }
        : {}),
    },
    buildBreadcrumbListNode([
      { name: 'Home', url: '/' },
      { name: 'Compare Gear', url: '/compare' },
      { name: comparison.shortTitle, url: `/compare/${comparison.slug}` },
    ]),
  ];

  if (Array.isArray(comparison.faqs) && comparison.faqs.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      '@id': `${pageUrl}#faq`,
      mainEntity: comparison.faqs.map((faq) => ({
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

export function generateStaticParams() {
  return COMPARISON_MATCHUPS.map((matchup) => ({
    slug: matchup.slug,
  }));
}

export async function generateMetadata({ params }) {
  const resolvedParams = await params;
  const comparison = getComparisonBySlug(resolvedParams?.slug);

  if (!comparison) {
    return {
      title: 'Comparison Not Found',
      robots: { index: false, follow: false },
    };
  }

  const canonicalPath = `/compare/${comparison.slug}`;
  const ogImage = comparison.leftProduct?.image || DEFAULT_OG_IMAGE;
  const baseTitle = normalizeName(comparison.shortTitle || comparison.title);
  const leftName = normalizeName(comparison.leftProduct?.name);
  const rightName = normalizeName(comparison.rightProduct?.name);
  const leftPrice = `₹${Math.round(Number(comparison.leftProduct?.numericPrice) || 0).toLocaleString('en-IN')}`;
  const rightPrice = `₹${Math.round(Number(comparison.rightProduct?.numericPrice) || 0).toLocaleString('en-IN')}`;

  const withPrices = `${baseTitle} (${leftPrice} vs ${rightPrice}) | ${SITE_NAME}`;
  const withComparison = `${baseTitle} — India Price & Spin Comparison | ${SITE_NAME}`;
  const withIndiaPrice = `${baseTitle} — India Price & Spin | ${SITE_NAME}`;
  const withShortSuffix = `${baseTitle} — India Price | ${SITE_NAME}`;
  const plainFallback = `${baseTitle} | ${SITE_NAME}`;

  const absoluteTitle =
    withComparison.length <= 64
      ? withComparison
      : withPrices.length <= 64
        ? withPrices
        : withIndiaPrice.length <= 64
          ? withIndiaPrice
          : withShortSuffix.length <= 64
            ? withShortSuffix
            : plainFallback;

  return {
    title: {
      absolute: absoluteTitle,
    },
    description: comparison.seoDescription,
    keywords: [
      baseTitle,
      leftName && rightName ? `${leftName} vs ${rightName}` : baseTitle,
      `${comparison.category} comparison india`,
      'table tennis gear comparison india',
      SITE_NAME,
    ],
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      type: 'article',
      locale: 'en_IN',
      siteName: SITE_NAME,
      url: absoluteUrl(canonicalPath),
      title: absoluteTitle,
      description: comparison.seoDescription,
      images: [
        {
          url: ogImage,
          alt: baseTitle,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: absoluteTitle,
      description: comparison.seoDescription,
      images: [ogImage],
    },
  };
}

export default async function ComparisonDetailPage({ params }) {
  const resolvedParams = await params;
  const comparison = getComparisonBySlug(resolvedParams?.slug);

  if (!comparison) {
    notFound();
  }

  const { leftProduct, rightProduct, specsLeft, specsRight } = comparison;
  const leftName = normalizeName(leftProduct.name);
  const rightName = normalizeName(rightProduct.name);

  const leftSale = Number(leftProduct.numericPrice) || 0;
  const rightSale = Number(rightProduct.numericPrice) || 0;
  const leftMrp = inferMrpFromSale(leftSale, leftProduct.mrpPrice);
  const rightMrp = inferMrpFromSale(rightSale, rightProduct.mrpPrice);
  const leftDiscount =
    Number(leftProduct.discountPercent) || calcDiscountPercent(leftMrp, leftSale);
  const rightDiscount =
    Number(rightProduct.discountPercent) || calcDiscountPercent(rightMrp, rightSale);

  const allComparisons = getAllResolvedComparisons();
  const siblingComparisons = [
    ...allComparisons.filter(
      (item) => item.slug !== comparison.slug && item.category === comparison.category
    ),
    ...allComparisons.filter(
      (item) => item.slug !== comparison.slug && item.category !== comparison.category
    ),
  ].slice(0, 6);

  const jsonLd = getComparisonJsonLd(comparison);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(jsonLd),
        }}
      />

      <Navbar solid />

      <main className="cmpd-page">
        <style>{`
          .cmpd-page {
            background: #e7dfcf;
            color: #111110;
            min-height: 100vh;
            padding: calc(var(--nav-h, 72px) + 28px) 0 88px;
          }
          .cmpd-wrap {
            max-width: 1260px;
            margin: 0 auto;
            padding: 0 24px;
          }
          .cmpd-breadcrumb {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 8px;
            font-size: 0.72rem;
            letter-spacing: 0.08em;
            text-transform: uppercase;
            color: #5c564a;
            margin-bottom: 18px;
          }
          .cmpd-breadcrumb a {
            color: #111110;
            text-decoration: none;
            border-bottom: 1px solid rgba(17, 17, 16, 0.25);
          }
          .cmpd-breadcrumb a:hover {
            color: #c85a32;
            border-color: #c85a32;
          }
          .cmpd-hero {
            padding-bottom: 24px;
            border-bottom: 1.5px solid rgba(17, 17, 16, 0.16);
            margin-bottom: 28px;
          }
          .cmpd-eyebrow {
            display: inline-block;
            font-size: 0.72rem;
            font-weight: 700;
            letter-spacing: 0.12em;
            text-transform: uppercase;
            color: #c85a32;
            margin-bottom: 10px;
          }
          .cmpd-h1 {
            font-family: var(--font-display, 'Bebas Neue', sans-serif);
            font-size: clamp(2.1rem, 4.6vw, 3.6rem);
            line-height: 0.98;
            letter-spacing: 0.02em;
            color: #111110;
            margin: 0 0 14px;
          }
          .cmpd-lead {
            max-width: 840px;
            font-size: 0.96rem;
            font-weight: 500;
            line-height: 1.65;
            color: #2b2924;
            margin: 0 0 18px;
          }
          .cmpd-price-summary {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
            background: #111110;
            color: #f5f0e6;
            border-radius: 12px;
            padding: 14px 20px;
          }
          .cmpd-price-summary strong {
            color: #e06830;
            margin-right: 8px;
            text-transform: uppercase;
            letter-spacing: 0.06em;
            font-size: 0.76rem;
          }
          .cmpd-summary-link {
            color: #f5f0e6;
            font-size: 0.78rem;
            font-weight: 700;
            text-decoration: none;
            border-bottom: 1px solid #e06830;
          }
          .cmpd-summary-link:hover {
            color: #e06830;
          }
          .cmpd-quick-answer {
            margin-top: 14px;
            background: #f5f0e6;
            border: 1.5px solid rgba(17, 17, 16, 0.16);
            border-left: 4px solid #c85a32;
            border-radius: 10px;
            padding: 16px 20px;
          }
          .cmpd-quick-kicker {
            display: block;
            font-size: 0.7rem;
            font-weight: 800;
            letter-spacing: 0.1em;
            text-transform: uppercase;
            color: #c85a32;
            margin-bottom: 6px;
          }
          .cmpd-quick-text {
            margin: 0;
            font-size: 0.94rem;
            font-weight: 500;
            line-height: 1.62;
            color: #1c1b18;
          }
          .cmpd-consensus-box {
            margin-top: 20px;
            background: #ede6d8;
            border: 1px solid rgba(17, 17, 16, 0.12);
            border-radius: 12px;
            padding: 18px 20px;
          }
          .cmpd-consensus-title {
            font-size: 0.78rem;
            font-weight: 800;
            letter-spacing: 0.09em;
            text-transform: uppercase;
            color: #111110;
            margin: 0 0 10px;
          }
          .cmpd-consensus-list {
            margin: 0;
            padding-left: 18px;
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 8px 22px;
            font-size: 0.85rem;
            font-weight: 500;
            line-height: 1.52;
            color: #2b2924;
          }
          .cmpd-pairing-tip {
            margin: 12px 0 0;
            padding-top: 10px;
            border-top: 1px solid rgba(17, 17, 16, 0.12);
            font-size: 0.84rem;
            font-weight: 600;
            color: #111110;
          }
          .cmpd-dual {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 22px;
            margin-bottom: 30px;
          }
          .cmpd-card {
            background: #f5f0e6;
            border: 1.5px solid rgba(17, 17, 16, 0.14);
            border-radius: 14px;
            padding: 22px;
            display: flex;
            flex-direction: column;
            gap: 14px;
          }
          .cmpd-card-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
          }
          .cmpd-side-tag {
            font-size: 0.7rem;
            font-weight: 700;
            letter-spacing: 0.09em;
            text-transform: uppercase;
            color: #6b6558;
          }
          .cmpd-off-pill {
            padding: 4px 9px;
            border-radius: 999px;
            background: #111110;
            color: #f5f0e6;
            font-size: 0.68rem;
            font-weight: 700;
            letter-spacing: 0.06em;
            white-space: nowrap;
            flex-shrink: 0;
          }
          .cmpd-img-box {
            display: flex;
            align-items: center;
            justify-content: center;
            height: 230px;
            background: #ffffff;
            border-radius: 12px;
            border: 1px solid rgba(17, 17, 16, 0.08);
            padding: 18px;
          }
          .cmpd-product-name {
            font-family: var(--font-display, 'Bebas Neue', sans-serif);
            font-size: 1.85rem;
            line-height: 1.02;
            color: #111110;
            text-decoration: none;
          }
          .cmpd-product-name:hover {
            color: #c85a32;
          }
          .cmpd-price-row {
            display: flex;
            flex-wrap: wrap;
            align-items: baseline;
            gap: 10px;
          }
          .cmpd-price {
            font-size: 1.48rem;
            font-weight: 800;
            color: #111110;
          }
          .cmpd-mrp {
            font-size: 0.94rem;
            color: #7c7568;
            text-decoration: line-through;
          }
          .cmpd-save-tag {
            font-size: 0.74rem;
            font-weight: 700;
            color: #156d3b;
            background: rgba(21, 109, 59, 0.11);
            padding: 3px 9px;
            border-radius: 6px;
          }
          .cmpd-meta-grid {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 10px 14px;
            background: #ede6d8;
            border-radius: 10px;
            padding: 12px 14px;
          }
          .cmpd-meta-k {
            display: block;
            font-size: 0.64rem;
            letter-spacing: 0.08em;
            text-transform: uppercase;
            color: #6b6558;
          }
          .cmpd-meta-v {
            font-size: 0.8rem;
            font-weight: 700;
            color: #111110;
          }
          .cmpd-card-actions {
            display: flex;
            flex-wrap: wrap;
            gap: 10px;
            margin-top: auto;
            padding-top: 6px;
          }
          .cmpd-spec-link {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            padding: 10px 14px;
            border-radius: 8px;
            border: 1px solid rgba(17, 17, 16, 0.25);
            color: #111110;
            font-size: 0.78rem;
            font-weight: 700;
            text-decoration: none;
          }
          .cmpd-spec-link:hover {
            border-color: #c85a32;
            color: #c85a32;
          }
          .cmpd-panel {
            background: #f5f0e6;
            border: 1.5px solid rgba(17, 17, 16, 0.14);
            border-radius: 14px;
            padding: 24px;
            margin-bottom: 30px;
          }
          .cmpd-h2 {
            font-family: var(--font-display, 'Bebas Neue', sans-serif);
            font-size: clamp(1.7rem, 3.2vw, 2.35rem);
            line-height: 1.02;
            color: #111110;
            margin: 0 0 18px;
          }
          .cmpd-bars-grid {
            display: flex;
            flex-direction: column;
            gap: 18px;
          }
          .cmpd-metric-row {
            background: #ffffff;
            border: 1px solid rgba(17, 17, 16, 0.1);
            border-radius: 10px;
            padding: 14px 16px;
          }
          .cmpd-metric-title {
            font-size: 0.78rem;
            font-weight: 800;
            letter-spacing: 0.09em;
            text-transform: uppercase;
            color: #c85a32;
            margin-bottom: 10px;
          }
          .cmpd-metric-pair {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 16px;
          }
          .cmpd-bar-label {
            display: flex;
            justify-content: space-between;
            font-size: 0.8rem;
            font-weight: 700;
            margin-bottom: 5px;
          }
          .cmpd-bar-track {
            height: 10px;
            background: #e7dfcf;
            border-radius: 999px;
            overflow: hidden;
          }
          .cmpd-bar-fill-a {
            height: 100%;
            border-radius: 999px;
            background: #111110;
          }
          .cmpd-bar-fill-b {
            height: 100%;
            border-radius: 999px;
            background: #c85a32;
          }
          .cmpd-table-wrap {
            margin-top: 20px;
            overflow-x: auto;
            max-width: 100%;
            border-radius: 10px;
          }
          .cmpd-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 0.84rem;
            background: #ffffff;
          }
          .cmpd-table th,
          .cmpd-table td {
            padding: 12px 14px;
            border-bottom: 1px solid rgba(17, 17, 16, 0.1);
            text-align: left;
          }
          .cmpd-table th {
            font-size: 0.72rem;
            text-transform: uppercase;
            letter-spacing: 0.08em;
            color: #6b6558;
            background: #ede6d8;
          }
          .cmpd-verdicts {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 20px;
            margin-bottom: 30px;
          }
          .cmpd-verdict-card {
            background: #f5f0e6;
            border: 1.5px solid rgba(17, 17, 16, 0.14);
            border-radius: 14px;
            padding: 22px;
          }
          .cmpd-verdict-card--accent {
            border-color: rgba(200, 90, 50, 0.45);
          }
          .cmpd-verdict-kicker {
            display: inline-block;
            font-size: 0.7rem;
            font-weight: 800;
            letter-spacing: 0.1em;
            text-transform: uppercase;
            color: #c85a32;
            margin-bottom: 8px;
          }
          .cmpd-verdict-h3 {
            font-family: var(--font-display, 'Bebas Neue', sans-serif);
            font-size: 1.6rem;
            line-height: 1.05;
            margin: 0 0 10px;
          }
          .cmpd-verdict-p {
            font-size: 0.9rem;
            font-weight: 600;
            line-height: 1.55;
            color: #2b2924;
            margin: 0 0 12px;
          }
          .cmpd-verdict-list {
            margin: 0;
            padding-left: 18px;
            display: flex;
            flex-direction: column;
            gap: 7px;
            font-size: 0.84rem;
            font-weight: 500;
            line-height: 1.5;
            color: #2b2924;
          }
          .cmpd-builder-cta {
            background: #111110;
            color: #f5f0e6;
            border-radius: 14px;
            padding: 26px;
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: space-between;
            gap: 18px;
            margin-bottom: 36px;
          }
          .cmpd-builder-title {
            font-family: var(--font-display, 'Bebas Neue', sans-serif);
            font-size: clamp(1.6rem, 3vw, 2.2rem);
            line-height: 1;
            margin: 0 0 6px;
            color: #f5f0e6;
          }
          .cmpd-builder-sub {
            margin: 0;
            font-size: 0.88rem;
            font-weight: 500;
            color: rgba(245, 240, 232, 0.82);
            max-width: 680px;
          }
          .cmpd-builder-actions {
            display: flex;
            flex-wrap: wrap;
            gap: 10px;
          }
          .cmpd-btn-orange {
            display: inline-flex;
            align-items: center;
            padding: 12px 18px;
            border-radius: 8px;
            background: #c85a32;
            color: #ffffff;
            font-size: 0.82rem;
            font-weight: 700;
            text-decoration: none;
          }
          .cmpd-btn-orange:hover {
            background: #e06830;
          }
          .cmpd-btn-outline {
            display: inline-flex;
            align-items: center;
            padding: 12px 18px;
            border-radius: 8px;
            border: 1px solid rgba(245, 240, 232, 0.32);
            color: #f5f0e6;
            font-size: 0.82rem;
            font-weight: 700;
            text-decoration: none;
          }
          .cmpd-btn-outline:hover {
            border-color: #e06830;
            color: #e06830;
          }
          .cmpd-faq-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
            gap: 16px;
            margin-bottom: 40px;
          }
          .cmpd-faq-card {
            background: #f5f0e6;
            border: 1px solid rgba(17, 17, 16, 0.14);
            border-radius: 12px;
            padding: 18px 20px;
          }
          .cmpd-faq-q {
            font-size: 0.94rem;
            font-weight: 700;
            line-height: 1.4;
            margin: 0 0 8px;
            color: #111110;
          }
          .cmpd-faq-a {
            font-size: 0.86rem;
            font-weight: 500;
            line-height: 1.6;
            margin: 0;
            color: #2b2924;
          }
          .cmpd-videos-section {
            margin-bottom: 38px;
          }
          .cmpd-videos-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
            gap: 18px;
          }
          .cmpd-video-card {
            background: #f5f0e6;
            border: 1.5px solid rgba(17, 17, 16, 0.14);
            border-radius: 14px;
            overflow: hidden;
            display: flex;
            flex-direction: column;
          }
          .cmpd-video-thumb {
            position: relative;
            display: block;
            aspect-ratio: 16 / 9;
            background: #111110;
            overflow: hidden;
          }
          .cmpd-video-thumb img {
            width: 100%;
            height: 100%;
            object-fit: cover;
            display: block;
            transition: transform 0.25s ease;
          }
          .cmpd-video-thumb:hover img {
            transform: scale(1.03);
          }
          .cmpd-video-play {
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            width: 54px;
            height: 38px;
            border-radius: 10px;
            background: rgba(17, 17, 16, 0.84);
            color: #f5f0e6;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 1rem;
            border: 1.5px solid rgba(255, 255, 255, 0.22);
          }
          .cmpd-video-thumb:hover .cmpd-video-play {
            background: #c85a32;
          }
          .cmpd-video-body {
            padding: 18px 20px;
            display: flex;
            flex-direction: column;
            gap: 10px;
            flex: 1;
          }
          .cmpd-video-channel {
            font-size: 0.68rem;
            font-weight: 800;
            letter-spacing: 0.09em;
            text-transform: uppercase;
            color: #c85a32;
          }
          .cmpd-video-title {
            font-size: 0.98rem;
            font-weight: 700;
            line-height: 1.38;
            color: #111110;
            text-decoration: none;
          }
          .cmpd-video-title:hover {
            color: #c85a32;
          }
          .cmpd-video-summary {
            margin: 0;
            font-size: 0.85rem;
            font-weight: 500;
            line-height: 1.56;
            color: #2b2924;
          }
          .cmpd-video-list {
            margin: 0;
            padding-left: 18px;
            display: flex;
            flex-direction: column;
            gap: 6px;
            font-size: 0.82rem;
            line-height: 1.48;
            color: #2b2924;
          }
          .cmpd-video-cta {
            margin-top: auto;
            padding-top: 6px;
            display: inline-flex;
            align-items: center;
            gap: 6px;
            font-size: 0.78rem;
            font-weight: 700;
            color: #111110;
            text-decoration: none;
            border-bottom: 1.5px solid #c85a32;
            width: fit-content;
          }
          .cmpd-video-cta:hover {
            color: #c85a32;
          }
          .cmpd-siblings-grid {
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 14px;
          }
          .cmpd-sibling-card {
            background: #f5f0e6;
            border: 1px solid rgba(17, 17, 16, 0.14);
            border-radius: 10px;
            padding: 16px;
            text-decoration: none;
            color: inherit;
            display: flex;
            flex-direction: column;
            gap: 6px;
            transition: border-color 0.18s ease, transform 0.18s ease;
          }
          .cmpd-sibling-card:hover {
            border-color: #c85a32;
            transform: translateY(-2px);
          }
          .cmpd-sibling-cat {
            font-size: 0.66rem;
            font-weight: 700;
            letter-spacing: 0.08em;
            text-transform: uppercase;
            color: #c85a32;
          }
          .cmpd-sibling-title {
            font-family: var(--font-display, 'Bebas Neue', sans-serif);
            font-size: 1.28rem;
            line-height: 1.05;
            color: #111110;
          }
          .cmpd-sibling-note {
            font-size: 0.76rem;
            font-weight: 600;
            color: #4b463d;
          }
          @media (max-width: 860px) {
            .cmpd-dual,
            .cmpd-metric-pair,
            .cmpd-verdicts,
            .cmpd-consensus-list {
              grid-template-columns: minmax(0, 1fr);
            }
            .cmpd-siblings-grid {
              grid-template-columns: repeat(2, minmax(0, 1fr));
            }
          }
          @media (max-width: 600px) {
            .cmpd-wrap {
              padding: 0 14px;
            }
            .cmpd-panel,
            .cmpd-card,
            .cmpd-verdict-card,
            .cmpd-builder-cta {
              padding: 16px 14px;
            }
            .cmpd-img-box {
              height: 170px;
              overflow: hidden;
            }
            .cmpd-img-box img {
              max-height: 100% !important;
              max-width: 100% !important;
              width: auto !important;
              height: auto !important;
              object-fit: contain !important;
            }
            .cmpd-table {
              min-width: 460px;
            }
            .cmpd-table th,
            .cmpd-table td {
              padding: 10px 10px;
              font-size: 0.78rem;
            }
            .cmpd-card-actions,
            .cmpd-builder-actions {
              flex-direction: column;
            }
            .cmpd-card-actions > *,
            .cmpd-builder-actions > * {
              width: 100%;
              justify-content: center;
            }
            .cmpd-siblings-grid {
              grid-template-columns: minmax(0, 1fr);
            }
          }
          /* Minimal cream editorial alignment */
          .cmpd-page {
            background: #FAF7F0;
            overflow-x: clip;
          }
          .cmpd-hero {
            border-bottom: 1px solid rgba(17, 17, 16, 0.1);
          }
          .cmpd-eyebrow,
          .cmpd-verdict-kicker,
          .cmpd-quick-kicker,
          .cmpd-video-channel,
          .cmpd-sibling-cat,
          .cmpd-metric-title {
            color: #C9561E;
          }
          .cmpd-h1,
          .cmpd-h2,
          .cmpd-product-name,
          .cmpd-verdict-h3,
          .cmpd-builder-title,
          .cmpd-sibling-title {
            font-family: 'Plus Jakarta Sans', var(--font-sans, sans-serif);
            font-weight: 800;
            letter-spacing: -0.025em;
            line-height: 1.12;
          }
          .cmpd-card,
          .cmpd-panel,
          .cmpd-verdict-card,
          .cmpd-faq-card,
          .cmpd-video-card,
          .cmpd-sibling-card {
            background: #FFFFFF;
            border: 1px solid rgba(17, 17, 16, 0.09);
            border-radius: 16px;
          }
          .cmpd-price-summary,
          .cmpd-quick-answer,
          .cmpd-consensus-box {
            background: #F0EBE1;
            color: #111110;
            border: 1px solid rgba(17, 17, 16, 0.08);
          }
          .cmpd-quick-answer {
            border-left: 3px solid #C9561E;
          }
          .cmpd-price-summary strong {
            color: #C9561E;
          }
          .cmpd-summary-link {
            color: #111110;
            border-bottom-color: #C9561E;
          }
          .cmpd-videos-grid {
            grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr));
          }
          .cmpd-faq-grid {
            grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr));
          }
          .cmpd-related-strip {
            display: flex;
            flex-wrap: wrap;
            gap: 8px;
            margin: 12px 0 36px;
          }
          .cmpd-related-pill {
            display: inline-flex;
            align-items: center;
            min-height: 38px;
            padding: 8px 14px;
            border-radius: 999px;
            background: #FFFFFF;
            border: 1px solid rgba(17, 17, 16, 0.14);
            color: #111110;
            font-size: 0.78rem;
            font-weight: 700;
            text-decoration: none;
          }
          .cmpd-related-pill:hover {
            border-color: #C9561E;
            color: #C9561E;
          }
        `}</style>

        <div className="cmpd-wrap">
          <nav className="cmpd-breadcrumb" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <Link href="/compare">Compare Gear</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{comparison.shortTitle}</span>
          </nav>

          <header className="cmpd-hero">
            <span className="cmpd-eyebrow">
              [ TABLETREX HEAD-TO-HEAD · {comparison.category.toUpperCase()} MATCHUP ]
            </span>
            <h1 className="cmpd-h1">{comparison.title || `${leftName} vs ${rightName}`}</h1>
            <p className="cmpd-lead">{comparison.seoDescription}</p>

            <div className="cmpd-price-summary">
              <div>
                <strong>[ PRICE DIFFERENCE ]</strong>
                {comparison.savingsLabel}
              </div>
              <Link href="/compare" className="cmpd-summary-link">
                Compare Any {ALL_PRODUCTS.length} SKUs →
              </Link>
            </div>

            <div className="cmpd-quick-answer" data-aeo="quick-answer">
              <span className="cmpd-quick-kicker">
                Quick Answer · {leftName} vs {rightName}
              </span>
              <p className="cmpd-quick-text">
                {comparison.quickSummary ||
                  `${leftName} (${formatINR(leftSale)}) — ${comparison.verdictLeft} ${rightName} (${formatINR(rightSale)}) — ${comparison.verdictRight}`}
              </p>
            </div>
          </header>

          {/* Side-by-Side Product Cards */}
          <section className="cmpd-dual" aria-label="Side-by-Side Product Comparison">
            {[
              {
                label: 'Option A',
                product: leftProduct,
                cleanName: leftName,
                sale: leftSale,
                mrp: leftMrp,
                discount: leftDiscount,
                specs: specsLeft,
              },
              {
                label: 'Option B',
                product: rightProduct,
                cleanName: rightName,
                sale: rightSale,
                mrp: rightMrp,
                discount: rightDiscount,
                specs: specsRight,
              },
            ].map(({ label, product, cleanName, sale, specs }) => {
              return (
                <article key={product.id} className="cmpd-card">
                  <div className="cmpd-card-head">
                    <span className="cmpd-side-tag">
                      {label} · {product.brand} · {product.category}
                    </span>
                  </div>

                  <Link href={`/products/${product.id}`} className="cmpd-img-box">
                    <Image
                      src={product.image || '/images/hero-action.webp'}
                      alt={`${cleanName} — ${product.brand} ${product.category}`}
                      width={240}
                      height={200}
                      style={{ objectFit: 'contain', maxHeight: '195px', width: 'auto' }}
                    />
                  </Link>

                  <Link href={`/products/${product.id}`} className="cmpd-product-name">
                    {cleanName}
                  </Link>

                  <div className="cmpd-price-row">
                    <span className="cmpd-price">{formatINR(sale)}</span>
                  </div>

                  <div className="cmpd-meta-grid">
                    <div>
                      <span className="cmpd-meta-k">Architecture / Sponge</span>
                      <span className="cmpd-meta-v">{specs.hardness}</span>
                    </div>
                    <div>
                      <span className="cmpd-meta-k">Origin</span>
                      <span className="cmpd-meta-v">{product.origin || 'Imported Stock'}</span>
                    </div>
                    <div>
                      <span className="cmpd-meta-k">Availability</span>
                      <span className="cmpd-meta-v">
                        {product.inStock === false ? 'Out of Stock · Reserve via WA' : 'In Stock · Ships from Pune'}
                      </span>
                    </div>
                    <div>
                      <span className="cmpd-meta-k">India Dispatch</span>
                      <span className="cmpd-meta-v">Insured Express</span>
                    </div>
                  </div>

                  <div className="cmpd-card-actions">
                    <AddToBagMiniButton product={product} label="Add to Bag" />
                    <Link href={`/products/${product.id}`} className="cmpd-spec-link">
                      View Full Product →
                    </Link>
                  </div>
                </article>
              );
            })}
          </section>

          {/* Speed / Spin / Control Bars & Spec Table */}
          <section className="cmpd-panel" aria-labelledby="specs-bars-heading">
            <h2 id="specs-bars-heading" className="cmpd-h2">
              Speed, Spin &amp; Control Breakdown
            </h2>

            <div className="cmpd-bars-grid">
              {[
                { key: 'speed', label: 'Speed & Penetration' },
                { key: 'spin', label: 'Spin Potential & Arc' },
                { key: 'control', label: 'Touch Control & Forgiveness' },
              ].map((metric) => (
                <div key={metric.key} className="cmpd-metric-row">
                  <div className="cmpd-metric-title">{metric.label}</div>
                  <div className="cmpd-metric-pair">
                    <div>
                      <div className="cmpd-bar-label">
                        <span>{leftName}</span>
                        <span>{specsLeft[metric.key]}/100</span>
                      </div>
                      <div className="cmpd-bar-track">
                        <div
                          className="cmpd-bar-fill-a"
                          style={{ width: `${specsLeft[metric.key]}%` }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="cmpd-bar-label">
                        <span>{rightName}</span>
                        <span>{specsRight[metric.key]}/100</span>
                      </div>
                      <div className="cmpd-bar-track">
                        <div
                          className="cmpd-bar-fill-b"
                          style={{ width: `${specsRight[metric.key]}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="cmpd-table-wrap">
              <table className="cmpd-table">
                <thead>
                  <tr>
                    <th>Specification</th>
                    <th>{leftName}</th>
                    <th>{rightName}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>TableTrex Price</td>
                    <td>
                      <strong>{formatINR(leftSale)}</strong>
                    </td>
                    <td>
                      <strong>{formatINR(rightSale)}</strong>
                    </td>
                  </tr>
                  <tr>
                    <td>Sponge / Ply Construction</td>
                    <td>{specsLeft.hardness}</td>
                    <td>{specsRight.hardness}</td>
                  </tr>
                  <tr>
                    <td>Material</td>
                    <td>{leftProduct.material || leftProduct.category}</td>
                    <td>{rightProduct.material || rightProduct.category}</td>
                  </tr>
                  <tr>
                    <td>Origin</td>
                    <td>{leftProduct.origin || 'Imported Stock'}</td>
                    <td>{rightProduct.origin || 'Imported Stock'}</td>
                  </tr>
                  <tr>
                    <td>Shipping Policy</td>
                    <td>Insured Pan-India Express</td>
                    <td>Insured Pan-India Express</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {Array.isArray(comparison.communityNotes) && comparison.communityNotes.length > 0 && (
              <div className="cmpd-consensus-box" data-aeo="player-consensus">
                <h3 className="cmpd-consensus-title">Real Player Feedback Summary</h3>
                <ul className="cmpd-consensus-list">
                  {comparison.communityNotes.map((note, idx) => (
                    <li key={idx}>{note}</li>
                  ))}
                </ul>
                {comparison.pairingTip && (
                  <p className="cmpd-pairing-tip">
                    <strong>Setup tip:</strong> {comparison.pairingTip}
                  </p>
                )}
              </div>
            )}
          </section>

          {/* Choose X vs Choose Y Verdicts */}
          <section className="cmpd-verdicts" aria-label="Buyer Verdict Cards">
            <article className="cmpd-verdict-card">
              <span className="cmpd-verdict-kicker">[ VERDICT · OPTION A ]</span>
              <h2 className="cmpd-verdict-h3">Choose {leftName} if…</h2>
              <p className="cmpd-verdict-p">{comparison.verdictLeft}</p>
              <ul className="cmpd-verdict-list">
                {comparison.chooseLeftBullets.map((bullet, idx) => (
                  <li key={idx}>{bullet}</li>
                ))}
              </ul>
            </article>

            <article className="cmpd-verdict-card cmpd-verdict-card--accent">
              <span className="cmpd-verdict-kicker">[ VERDICT · OPTION B ]</span>
              <h2 className="cmpd-verdict-h3">Choose {rightName} if…</h2>
              <p className="cmpd-verdict-p">{comparison.verdictRight}</p>
              <ul className="cmpd-verdict-list">
                {comparison.chooseRightBullets.map((bullet, idx) => (
                  <li key={idx}>{bullet}</li>
                ))}
              </ul>
            </article>
          </section>

          {/* Category-aware Builder CTA */}
          <section className="cmpd-builder-cta" aria-label="Custom Bat Builder CTA">
            <div>
              <h2 className="cmpd-builder-title">
                {leftProduct.category === 'Rubbers' && rightProduct.category === 'Rubbers'
                  ? 'Pair Both Rubbers on One Custom Racket (₹0 Assembly)'
                  : leftProduct.category === 'Blades' && rightProduct.category === 'Blades'
                    ? 'Build a Custom Bat Around Your Chosen Blade (₹0 Assembly)'
                    : 'Explore Custom Bat Builds at ₹0 Assembly'}
              </h2>
              <p className="cmpd-builder-sub">
                Pick your blade and rubbers inside the TableTrex Custom Bat Builder. Our
                Pune workshop includes complimentary VOC-free gluing, flush trimming, edge tape,
                and ₹150 flat insured pan-India express shipping.
              </p>
            </div>
            <div className="cmpd-builder-actions">
              <Link href={comparison.builderHref} className="cmpd-btn-orange">
                Open Custom Bat Builder →
              </Link>
              <Link href="/compare" className="cmpd-btn-outline">
                Compare Other Gear
              </Link>
            </div>
          </section>

          {/* Related Collections & Guides for internal crawl equity */}
          <nav className="cmpd-related-strip" aria-label="Related collections and buying guides">
            <Link
              href={
                comparison.category === 'Blades'
                  ? '/collections/table-tennis-blades-india'
                  : comparison.category === 'Ready Bats'
                    ? '/collections/table-tennis-rackets-best-price-india'
                    : '/collections/table-tennis-rubbers-india'
              }
              className="cmpd-related-pill"
            >
              Browse All {comparison.category} →
            </Link>
            {leftProduct.brand && (
              <Link
                href={`/collections/${leftProduct.brand.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-table-tennis-india`}
                className="cmpd-related-pill"
              >
                {leftProduct.brand} India →
              </Link>
            )}
            <Link href="/blog" className="cmpd-related-pill">
              Buying Guides →
            </Link>
            <Link href="/price-list" className="cmpd-related-pill">
              Full INR Price List →
            </Link>
          </nav>

          {/* Verified YouTube Video Reviews & Summaries */}
          {Array.isArray(comparison.youtubeVideos) && comparison.youtubeVideos.length > 0 && (
            <section
              className="cmpd-videos-section"
              aria-labelledby="cmpd-videos-heading"
              data-aeo="video-reviews"
            >
              <h2 id="cmpd-videos-heading" className="cmpd-h2">
                Video Reviews &amp; Key Takeaways
              </h2>
              <div className="cmpd-videos-grid">
                {comparison.youtubeVideos.map((video) => (
                  <article key={video.id} className="cmpd-video-card">
                    <a
                      href={video.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="cmpd-video-thumb"
                      aria-label={`Watch ${video.title} on YouTube`}
                    >
                      <img
                        src={`https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`}
                        alt={`${video.title} — ${video.channel}`}
                        loading="lazy"
                        width={480}
                        height={270}
                      />
                      <span className="cmpd-video-play" aria-hidden="true">
                        ▶
                      </span>
                    </a>
                    <div className="cmpd-video-body">
                      <span className="cmpd-video-channel">YouTube · {video.channel}</span>
                      <a
                        href={video.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="cmpd-video-title"
                      >
                        {video.title}
                      </a>
                      <p className="cmpd-video-summary">{video.summary}</p>
                      {Array.isArray(video.takeaways) && video.takeaways.length > 0 && (
                        <ul className="cmpd-video-list">
                          {video.takeaways.map((point, idx) => (
                            <li key={idx}>{point}</li>
                          ))}
                        </ul>
                      )}
                      <a
                        href={video.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="cmpd-video-cta"
                      >
                        Watch on YouTube ↗
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          {/* FAQs matching FAQPage JSON-LD */}
          <section aria-labelledby="cmpd-faq-heading">
            <h2 id="cmpd-faq-heading" className="cmpd-h2">
              Frequently Asked Questions
            </h2>
            <div className="cmpd-faq-grid">
              {comparison.faqs.map((faq, idx) => (
                <article key={idx} className="cmpd-faq-card">
                  <h3 className="cmpd-faq-q">{faq.question}</h3>
                  <p className="cmpd-faq-a">{faq.answer}</p>
                </article>
              ))}
            </div>
          </section>

          {/* Sibling Matchups */}
          <section aria-labelledby="cmpd-siblings-heading">
            <h2 id="cmpd-siblings-heading" className="cmpd-h2">
              More Head-to-Head Comparisons
            </h2>
            <div className="cmpd-siblings-grid">
              {siblingComparisons.map((item) => (
                <Link
                  key={item.slug}
                  href={`/compare/${item.slug}`}
                  className="cmpd-sibling-card"
                >
                  <span className="cmpd-sibling-cat">{item.category}</span>
                  <span className="cmpd-sibling-title">{item.shortTitle}</span>
                  <span className="cmpd-sibling-note">{item.priceNote}</span>
                </Link>
              ))}
            </div>
          </section>
        </div>
      </main>

      <Footer />
    </>
  );
}

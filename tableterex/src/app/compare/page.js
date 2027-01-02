import { Suspense } from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { getAllResolvedComparisons } from '@/data/comparisons';
import {
  SITE_URL,
  SITE_NAME,
  DEFAULT_OG_IMAGE,
  absoluteUrl,
  buildBreadcrumbListNode,
  serializeJsonLd,
} from '@/utils/seo';
import CompareInteractiveClient from './CompareInteractiveClient';

export const metadata = {
  title: 'Compare Table Tennis Blades, Rubbers & Rackets Side-by-Side India',
  description:
    'Compare any two table tennis blades, rubbers, or ready bats across 19 brands (Butterfly, Nittaku, Donic, Yasaka, Victas, Andro, Stiga, XIOM, DHS & more) side-by-side at TableTrex India. Check live INR prices, speed, spin, control & player verdicts.',
  keywords: [
    'compare table tennis rubbers india',
    'tenergy 05 vs dignics 09c',
    'viscaria vs timo boll alc',
    'fastarc g1 vs tenergy 05',
    'table tennis blade comparison india',
    'TableTrex compare',
  ],
  alternates: {
    canonical: '/compare',
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: absoluteUrl('/compare'),
    siteName: SITE_NAME,
    title: 'Compare Table Tennis Gear Side-by-Side | TableTrex India',
    description:
      'Interactive 389-SKU comparison tool plus 38 head-to-head guides covering Butterfly Tenergy 05, Dignics 09C, Glayzer 09C, Rozena, Viscaria, Fastarc G1, Rakza 7, Donic Baracuda, Feint Long II/III, Super Anti, Dr. Neubauer Gorilla & more.',
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        width: 1200,
        height: 630,
        alt: 'TableTrex Table Tennis Equipment Comparison Lab',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Compare Table Tennis Gear Side-by-Side | TableTrex India',
    description:
      'Compare 389 blades, rubbers, and ready bats across 19 brands with live INR pricing & insured pan-India shipping.',
    images: [DEFAULT_OG_IMAGE],
  },
};

function getCompareIndexJsonLd(comparisons) {
  const pageUrl = absoluteUrl('/compare');
  const itemListId = `${pageUrl}#itemlist`;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: 'Compare Table Tennis Blades, Rubbers & Rackets Side-by-Side | TableTrex India',
        description: metadata.description,
        inLanguage: 'en-IN',
        isPartOf: {
          '@id': `${SITE_URL}/#website`,
        },
        about: {
          '@id': `${SITE_URL}/#organization`,
        },
        mainEntity: {
          '@id': itemListId,
        },
      },
      {
        '@type': 'ItemList',
        '@id': itemListId,
        name: 'TableTrex Head-to-Head Table Tennis Equipment Comparisons',
        url: pageUrl,
        numberOfItems: comparisons.length,
        itemListElement: comparisons.map((item, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          url: absoluteUrl(`/compare/${item.slug}`),
          name: item.title,
        })),
      },
      buildBreadcrumbListNode([
        { name: 'Home', url: '/' },
        { name: 'Compare Gear', url: '/compare' },
      ]),
    ],
  };
}

export default function ComparePage() {
  const comparisons = getAllResolvedComparisons();
  const jsonLd = getCompareIndexJsonLd(comparisons);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(jsonLd),
        }}
      />
      <Navbar solid />
      <Suspense
        fallback={
          <main style={{ minHeight: '100vh', background: '#FAF7F0', color: '#111110', padding: '110px 16px 64px', textAlign: 'center' }}>
            <h1 style={{ fontFamily: "'Plus Jakarta Sans', var(--font-sans, sans-serif)", fontWeight: 800, letterSpacing: '-0.03em', fontSize: 'clamp(1.8rem, 4.5vw, 2.8rem)', margin: '0 0 12px' }}>
              Compare Any Two Table Tennis Blades, Rubbers or Ready Bats
            </h1>
            <p style={{ maxWidth: '640px', margin: '0 auto', fontSize: '0.95rem', lineHeight: 1.6 }}>
              Loading TableTrex India’s 389-SKU side-by-side comparison lab across 19 global brands...
            </p>
          </main>
        }
      >
        <CompareInteractiveClient />
      </Suspense>
      <Footer />
    </>
  );
}

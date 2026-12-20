import { Suspense } from 'react';
import BuilderClient from './BuilderClient';
import {
  SITE_URL,
  SITE_NAME,
  DEFAULT_OG_IMAGE,
  absoluteUrl,
  serializeJsonLd,
} from '@/utils/seo';

export const metadata = {
  title: {
    absolute: 'Custom Table Tennis Racket Builder & Setup Quiz India | TableTrex',
  },
  description:
    'Build your custom ITTF-approved table tennis racket online in India. Take the 4-step setup quiz or pair any Butterfly, Nittaku, Donic, or Tibhar blade with forehand & backhand rubbers—free VOC-free workshop assembly, flush cut, edge tape, and insured pan-India shipping.',
  keywords: [
    'custom table tennis racket builder india',
    'table tennis setup quiz india',
    'butterfly custom bat builder',
    'pair table tennis blade and rubber',
    'free racket assembly india',
    'TableTrex builder',
  ],
  alternates: {
    canonical: '/builder',
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: absoluteUrl('/builder'),
    siteName: SITE_NAME,
    title: 'Custom Table Tennis Racket Builder & Setup Quiz India | TableTrex',
    description:
      'Take the 4-step quiz or manually configure your Blade, Forehand Rubber, Backhand Rubber, and Grip. Includes free VOC-free assembly, edge tape & insured pan-India express shipping.',
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        width: 1200,
        height: 630,
        alt: 'TableTrex Custom Table Tennis Racket Builder',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Custom Table Tennis Racket Builder & Setup Quiz | TableTrex',
    description:
      'Configure your custom Blade + FH + BH Rubber setup with free VOC-free gluing & insured pan-India express shipping.',
    images: [DEFAULT_OG_IMAGE],
  },
};

export const BUILDER_FAQS = [
  {
    question: 'Does TableTrex assemble and glue my custom racket for free?',
    answer:
      'Yes. Every 3-piece custom racket (Blade + Forehand Rubber + Backhand Rubber) ordered through TableTrex includes complimentary VOC-free water-based workshop gluing, precision flush-edge laser/blade trimming, and branded protective edge tape at ₹0 extra charge.',
  },
  {
    question: 'How should I pair my blade with forehand and backhand rubbers?',
    answer:
      'Match blade stiffness with sponge hardness. Classic 5-ply all-wood blades pair brilliantly with tacky hybrids or medium-hard tensors (1.9mm–2.1mm) for maximum dwell and spin. Fast Arylate-Carbon or Super-ALC blades work best with controlled high-spin tensors like Tenergy 05, Fastarc G-1, or Glayzer 09C so you retain arc and safety over the net.',
  },
  {
    question: 'What will my assembled custom table tennis bat weigh?',
    answer:
      'Most TableTrex custom 3-piece setups weigh between 168g and 188g once cut and edge-taped. All-wood frames with 1.8mm–1.9mm sponge stay lighter (~165g–175g), while carbon/ALC blades with 2.1mm or Max sponge land around ~180g–188g. You can also mention a preferred blade weight range in your order notes or WhatsApp confirmation.',
  },
  {
    question: 'What is the return rule for custom-assembled table tennis rackets?',
    answer:
      'Unopened, factory-sealed blades and uncut rubber sheets are eligible for our 7-day return window. Once rubbers are custom-cut and glued onto a blade to your specification, the assembled bat cannot be returned unless there is a verified manufacturing defect or transit damage—our Pune workshop inspects every sheet and blade before assembly.',
  },
  {
    question: 'How are custom setups dispatched across India?',
    answer:
      'Every TableTrex catalog and custom-builder order dispatches via Insured Pan-India Express Shipping directly from our Pune, Maharashtra workshop, with live shipping rates shown at checkout.',
  },
];

function getBuilderJsonLd() {
  const url = absoluteUrl('/builder');
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        '@id': `${url}#app`,
        name: 'TableTrex Custom Table Tennis Racket Builder & Setup Quiz',
        url,
        applicationCategory: 'ShoppingApplication',
        operatingSystem: 'All',
        offers: {
          '@type': 'Offer',
          priceCurrency: 'INR',
          price: '0',
          description: 'Free VOC-free assembly & edge tape on custom 3-piece setups',
        },
        publisher: {
          '@id': `${SITE_URL}/#organization`,
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: SITE_URL,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Custom Bat Builder',
            item: url,
          },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: BUILDER_FAQS.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer,
          },
        })),
      },
    ],
  };
}

export default function BuilderPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(getBuilderJsonLd()) }}
      />
      <Suspense
        fallback={
          <main
            style={{
              minHeight: '100vh',
              background: '#111110',
              color: '#E8E0D0',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '32px 20px',
              textAlign: 'center',
            }}
          >
            <h1 style={{ fontFamily: "var(--font-display, 'Bebas Neue', sans-serif)", fontSize: 'clamp(2rem, 5vw, 3.2rem)', margin: '0 0 10px', color: '#fff' }}>
              Custom Table Tennis Racket Builder &amp; Setup Quiz
            </h1>
            <p style={{ fontFamily: 'var(--font-mono), monospace', letterSpacing: '0.12em', fontSize: '0.8rem', opacity: 0.78 }}>
              LOADING CUSTOM BAT BUILDER...
            </p>
          </main>
        }
      >
        <BuilderClient faqs={BUILDER_FAQS} />
      </Suspense>
    </>
  );
}

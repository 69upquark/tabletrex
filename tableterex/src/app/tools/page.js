import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import RacketCalculatorClient from './RacketCalculatorClient';
import {
  SITE_URL,
  SITE_NAME,
  DEFAULT_OG_IMAGE,
  absoluteUrl,
  buildBreadcrumbListNode,
  serializeJsonLd,
} from '@/utils/seo';

const TOOLS_FAQS = [
  {
    question: 'How much weight does cutting a table tennis rubber remove compared to an uncut square?',
    answer:
      'Most uncut pro rubber squares measure roughly 170×170mm and weigh 62g–72g out of the sleeve. Trimming flush to a standard 157×150mm offensive blade head removes roughly 26%–30% of the sheet area, bringing real-world cut rubber weight down to an estimated 43g–52g depending on sponge density and thickness.',
  },
  {
    question: 'How much weight do VOC-free glue and protective edge tape add to an assembled bat?',
    answer:
      'Two thin coats of VOC-free water-based latex glue (one on the blade face, one on the sponge) add roughly 2g–3g after drying, and a strip of protective 10mm/12mm edge tape adds another 2g–3g—so expect roughly +5g total (+4g to +6g range) above bare blade and cut rubber weights.',
  },
  {
    question: 'How do Carbon / ALC blades differ in balance from 5-ply All-Wood blades?',
    answer:
      'All-wood 5-ply blades flex more deeply for higher dwell time and typically keep a natural even-to-handle balance. Arylate-Carbon (ALC), ZLC, and outer-carbon frames stiffen the sweet spot for faster rebound; when paired with dense tacky hybrids or thick Max tensor rubbers, the center of gravity shifts noticeably toward the head.',
  },
  {
    question: 'Are TableTrex weight numbers exact or an estimated range?',
    answer:
      'Because natural wood plies and sponge batches vary by ±2g–4g from factory to factory, our calculator explicitly displays an Estimated Range by blade class (82g–92g) and cut rubber class (43g–52g, or lighter for pips/anti) plus optional +5g glue and edge tape. You can request a lighter or heavier blade selection in your order notes or WhatsApp confirmation.',
  },
  {
    question: 'Is workshop assembly free on calculated custom setups?',
    answer:
      'Yes. Every 3-piece custom setup (Blade + FH Rubber + BH Rubber) includes complimentary VOC-free workshop gluing, flush blade trimming, and branded edge tape, dispatched via Insured Pan-India Express Shipping from Pune, Maharashtra.',
  },
];

export const metadata = {
  title: {
    absolute: 'Table Tennis Racket Weight, Speed & Balance Calculator | TableTrex',
  },
  description:
    'Calculate estimated assembled table tennis racket weight, head balance, Speed/Spin/Control/Dwell ratings, and live INR prices across Butterfly, Nittaku, Donic, Yasaka & more. Includes cut rubber sizing, +5g glue/edge tape, and flat ₹150 insured shipping.',
  keywords: [
    'table tennis racket weight calculator',
    'ping pong bat weight speed balance calculator',
    'cut table tennis rubber weight',
    'butterfly blade rubber weight estimator',
    'TableTrex tools',
  ],
  alternates: {
    canonical: '/tools',
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    siteName: SITE_NAME,
    url: absoluteUrl('/tools'),
    title: 'Table Tennis Racket Weight, Speed & Balance Calculator | TableTrex',
    description:
      'Estimate cut rubber weight, +5g VOC-free glue & edge tape, balance profile, Speed/Spin/Control/Dwell ratings, and live TableTrex combo pricing.',
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        width: 1200,
        height: 630,
        alt: 'TableTrex Table Tennis Racket Weight, Speed & Balance Calculator',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Table Tennis Racket Weight, Speed & Balance Calculator | TableTrex',
    description:
      'Estimate assembled bat weight (168g–190g+), balance, Speed/Spin/Control telemetry & add directly to your bag with insured Pan-India shipping.',
    images: [DEFAULT_OG_IMAGE],
  },
};

function getToolsJsonLd() {
  const pageUrl = absoluteUrl('/tools');

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        '@id': `${pageUrl}#app`,
        name: 'TableTrex Table Tennis Racket Weight, Speed & Balance Calculator',
        url: pageUrl,
        applicationCategory: 'SportsApplication',
        operatingSystem: 'All',
        description: metadata.description,
        inLanguage: 'en-IN',
        offers: {
          '@type': 'Offer',
          priceCurrency: 'INR',
          price: '0',
          description:
            'Free interactive racket weight & balance estimator with complimentary VOC-free workshop assembly on 3-piece setups',
        },
        publisher: {
          '@id': `${SITE_URL}/#organization`,
        },
      },
      buildBreadcrumbListNode([
        { name: 'Home', url: '/' },
        { name: 'Racket Weight & Balance Calculator', url: '/tools' },
      ]),
      {
        '@type': 'FAQPage',
        mainEntity: TOOLS_FAQS.map((faq) => ({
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

export default function ToolsPage() {
  const jsonLd = getToolsJsonLd();

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />

      <Navbar solid />

      <main className="tools-page">
        <style>{`
          .tools-page {
            background: #e7dfcf;
            color: #111110;
            min-height: 100vh;
            padding: calc(var(--nav-h, 72px) + 28px) 0 84px;
          }
          .tools-wrap {
            max-width: 1320px;
            margin: 0 auto;
            padding: 0 24px;
          }
          .tools-breadcrumb {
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
          .tools-breadcrumb a {
            color: #111110;
            text-decoration: none;
            border-bottom: 1px solid rgba(17, 17, 16, 0.25);
          }
          .tools-breadcrumb a:hover {
            color: #c85a32;
            border-color: #c85a32;
          }
          .tools-hero {
            background: #111110;
            color: #f5f0e6;
            border-radius: 12px;
            padding: 32px 32px;
            margin-bottom: 28px;
          }
          .tools-eyebrow {
            display: inline-block;
            font-size: 0.72rem;
            font-weight: 800;
            letter-spacing: 0.12em;
            text-transform: uppercase;
            color: #e06830;
            margin-bottom: 10px;
          }
          .tools-h1 {
            font-family: var(--font-display, 'Bebas Neue', sans-serif);
            font-size: clamp(2.1rem, 4.5vw, 3.7rem);
            line-height: 0.96;
            letter-spacing: 0.02em;
            margin: 0 0 12px;
            color: #ffffff;
          }
          .tools-hero-copy {
            font-size: 0.96rem;
            font-weight: 500;
            line-height: 1.65;
            color: rgba(245, 240, 230, 0.86);
            max-width: 860px;
            margin: 0 0 18px;
          }
          .tools-hero-pills {
            display: flex;
            flex-wrap: wrap;
            gap: 8px;
          }
          .tools-hero-pill {
            background: rgba(255, 255, 255, 0.08);
            border: 1px solid rgba(255, 255, 255, 0.18);
            color: #f5f0e6;
            padding: 6px 12px;
            border-radius: 999px;
            font-size: 0.74rem;
            font-weight: 700;
          }
          .tools-faqs {
            margin-top: 52px;
            padding-top: 30px;
            border-top: 1.5px solid rgba(17, 17, 16, 0.16);
          }
          .tools-h2 {
            font-family: var(--font-display, 'Bebas Neue', sans-serif);
            font-size: clamp(1.7rem, 3vw, 2.3rem);
            letter-spacing: 0.03em;
            color: #111110;
            margin: 0 0 18px;
          }
          .tools-faq-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
            gap: 16px;
          }
          .tools-faq-item {
            background: #f5f0e6;
            border: 1px solid rgba(17, 17, 16, 0.12);
            border-radius: 10px;
            padding: 18px 20px;
          }
          .tools-faq-q {
            font-size: 0.96rem;
            font-weight: 700;
            margin: 0 0 8px;
            color: #111110;
          }
          .tools-faq-a {
            font-size: 0.88rem;
            font-weight: 500;
            line-height: 1.6;
            margin: 0;
            color: #36332c;
          }
          @media (max-width: 600px) {
            .tools-wrap {
              padding: 0 14px;
            }
            .tools-hero {
              padding: 20px 16px;
            }
          }
          /* Minimal cream editorial alignment */
          .tools-page {
            background: #FAF7F0;
            overflow-x: clip;
          }
          .tools-hero {
            background: #F0EBE1;
            color: #111110;
            border: 1px solid rgba(17, 17, 16, 0.09);
            border-radius: 18px;
          }
          .tools-h1,
          .tools-h2 {
            font-family: 'Plus Jakarta Sans', var(--font-sans, sans-serif);
            font-weight: 800;
            letter-spacing: -0.025em;
            color: #111110;
            line-height: 1.12;
          }
          .tools-eyebrow {
            color: #C9561E;
          }
          .tools-hero-copy {
            color: #3f3b33;
          }
          .tools-hero-pill {
            background: #FFFFFF;
            color: #111110;
            border: 1px solid rgba(17, 17, 16, 0.12);
          }
          .tools-faq-item {
            background: #FFFFFF;
            border: 1px solid rgba(17, 17, 16, 0.09);
            border-radius: 14px;
          }
        `}</style>

        <div className="tools-wrap">
          <nav className="tools-breadcrumb" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Racket Weight &amp; Balance Calculator</span>
          </nav>

          <header className="tools-hero">
            <span className="tools-eyebrow">
              [ WORKSHOP TELEMETRY · CUT RUBBER WEIGHT &amp; BALANCE LAB ]
            </span>
            <h1 className="tools-h1">
              Table Tennis Racket Weight, Speed &amp; Balance Calculator
            </h1>
            <p className="tools-hero-copy">
              Pair any Butterfly, Nittaku, Donic, Yasaka, XIOM, or Stiga blade with forehand and
              backhand rubbers to check cut weight, +5g VOC-free glue &amp; edge tape, balance,
              and live INR total.
            </p>
            <div className="tools-hero-pills">
              <span className="tools-hero-pill">95+ Blades &amp; 90+ Rubbers</span>
              <span className="tools-hero-pill">Cut Size Weight Adjustment</span>
              <span className="tools-hero-pill">+5g VOC-Free Glue &amp; Tape</span>
              <span className="tools-hero-pill">Insured Pan-India Express Shipping</span>
            </div>
          </header>

          <RacketCalculatorClient />

          <section className="tools-faqs" aria-labelledby="tools-faq-heading">
            <h2 id="tools-faq-heading" className="tools-h2">
              Racket Weight, Cut Rubber &amp; Balance FAQs
            </h2>
            <div className="tools-faq-grid">
              {TOOLS_FAQS.map((faq, idx) => (
                <article key={idx} className="tools-faq-item">
                  <h3 className="tools-faq-q">{faq.question}</h3>
                  <p className="tools-faq-a">{faq.answer}</p>
                </article>
              ))}
            </div>
          </section>
        </div>
      </main>

      <Footer />
    </>
  );
}

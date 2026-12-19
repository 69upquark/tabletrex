import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import PriceListClient from './PriceListClient';
import { ALL_PRODUCTS } from '@/data/allProducts';
import { formatINR, inferMrpFromSale } from '@/utils/pricing';
import {
  SITE_URL,
  SITE_NAME,
  DEFAULT_OG_IMAGE,
  absoluteUrl,
  buildBreadcrumbListNode,
  serializeJsonLd,
} from '@/utils/seo';

function normalizeText(value) {
  return String(value || '').replace(/\s+/g, ' ').trim();
}

const PRICE_LIST_FAQS = [
  {
    question: 'Are all prices on the TableTrex price list inclusive of GST with tax invoice?',
    answer:
      'Yes. Every price listed on TableTrex (tabletrex.in) is inclusive of applicable Indian GST. Academies, schools, corporate clubs, and players can enter their GSTIN at checkout or via WhatsApp concierge to receive a formal GST tax invoice with every dispatch.',
  },
  {
    question: 'How does the 47% OFF MRP wholesale pricing structure work?',
    answer:
      'TableTrex sources directly from authorized Indian and international table tennis distributors across 21 brands including Butterfly, Nittaku, Donic, Tibhar, Yasaka, Victas, Andro, Stiga, XIOM, DHS, Yinhe, Joola, Dr. Neubauer, Materialspezialist, TSP, Saviga, Dawei, Pips Kingdom, 729, Double Fish, and Looop. By operating online-first from our Pune fulfillment center without multi-tier retail markups, we pass a flat ~47% OFF MRP wholesale structure directly to individual players, coaches, and clubs.',
  },
  {
    question: 'What is the shipping cost for orders placed from this wholesale price list?',
    answer:
      'Every catalog order dispatches from our Pune warehouse via Insured Pan-India Express Shipping in tamper-proof, shock-protected packaging with end-to-end transit insurance across 19,000+ Indian pin codes. Courier charges are calculated transparently at checkout.',
  },
  {
    question: 'Do you provide Free VOC-free rubber gluing and custom blade assembly?',
    answer:
      'Yes. When you pair any blade with two rubbers from the price list, TableTrex technicians perform complimentary ITTF-compliant VOC-free water-based gluing, precision edge trimming, blade sealing, and protective edge taping at ₹0 extra charge before dispatch.',
  },
];

export const metadata = {
  title: {
    absolute: 'Table Tennis Blades & Rubbers Price List India (47% OFF) | TableTrex',
  },
  description:
    `Live 2026 wholesale price list for all ${ALL_PRODUCTS.length} genuine table tennis blades, rubbers, ready bats, and 3-star balls in India across 21 brands (Butterfly, Nittaku, Donic, Tibhar, Yasaka, Victas, Andro, Stiga, XIOM, DHS, Yinhe, Joola, Dr. Neubauer, Materialspezialist, TSP, Saviga, Dawei, Pips Kingdom, 729, Double Fish & Looop) at 47% OFF MRP with GST invoice and free VOC-free gluing.`,
  keywords: [
    'table tennis price list india',
    'table tennis blades rubbers price list',
    'butterfly price list india',
    'donic rubber price list india',
    'nittaku blade price india',
    'tibhar table tennis price india',
    'yasaka rakza 7 price list india',
    'victas v15 extra price india',
    'andro rasanter price india',
    'dhs hurricane long 5 price india',
    'dr neubauer killer price india',
    'table tennis wholesale price list india',
    'TableTrex price list',
  ],
  alternates: {
    canonical: '/price-list',
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    siteName: SITE_NAME,
    url: absoluteUrl('/price-list'),
    title: 'Table Tennis Blades & Rubbers Price List India (47% OFF) | TableTrex',
    description:
      `Printable & searchable wholesale price sheet for ${ALL_PRODUCTS.length} genuine SKUs across 21 brands at 47% OFF MRP with GST invoice and Insured Pan-India shipping.`,
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        alt: 'TableTrex India Wholesale Table Tennis Price List',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Table Tennis Blades & Rubbers Price List India (47% OFF) | TableTrex',
    description:
      `${ALL_PRODUCTS.length} genuine SKUs across 21 table tennis brands at 47% OFF MRP with GST invoice, Free VOC-free gluing & Insured Pan-India shipping.`,
    images: [DEFAULT_OG_IMAGE],
  },
};

function getPriceListJsonLd() {
  const pageUrl = absoluteUrl('/price-list');

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: 'Table Tennis Blades & Rubbers Price List India (47% OFF) | TableTrex',
        description: metadata.description,
        inLanguage: 'en-IN',
        isPartOf: { '@id': `${SITE_URL}/#website` },
        about: { '@id': `${SITE_URL}/#organization` },
        mainEntity: { '@id': `${pageUrl}#itemlist` },
      },
      buildBreadcrumbListNode([
        { name: 'Home', url: '/' },
        { name: 'Wholesale Price List', url: '/price-list' },
      ]),
      {
        '@type': 'ItemList',
        '@id': `${pageUrl}#itemlist`,
        name: `TableTrex India Wholesale Table Tennis Price List (${ALL_PRODUCTS.length} Verified SKUs)`,
        url: pageUrl,
        numberOfItems: ALL_PRODUCTS.length,
        itemListElement: ALL_PRODUCTS.map((product, index) => {
          const sale = Number(product.numericPrice) || 0;
          const mrp = inferMrpFromSale(sale, product.mrpPrice);
          return {
            '@type': 'ListItem',
            position: index + 1,
            url: absoluteUrl(`/products/${product.id}`),
            name: `${normalizeText(product.name)} — ${formatINR(sale)} (MRP ${formatINR(mrp)})`,
          };
        }),
      },
      {
        '@type': 'FAQPage',
        '@id': `${pageUrl}#faq`,
        mainEntity: PRICE_LIST_FAQS.map((faq) => ({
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

export default function PriceListPage() {
  const jsonLd = getPriceListJsonLd();

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <Navbar solid />
      <PriceListClient />
      <Footer />
    </>
  );
}

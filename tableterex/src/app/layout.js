import './globals.css';
import ExtensionCleaner from '@/components/ExtensionCleaner';
import Analytics from '@/components/Analytics';
import {
  SITE_URL,
  SITE_NAME,
  DEFAULT_OG_IMAGE,
  getSiteJsonLd,
  serializeJsonLd,
} from '@/utils/seo';

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'TableTrex India — Lowest Price TT Blades, Rubbers & Bats (Pune)',
    template: '%s | TableTrex India',
  },
  description:
    'Buy 463 genuine table tennis blades, rubbers & bats in India: Viscaria ₹12,200, Tenergy 05 ₹5,450, Rozena ₹3,600, MX-P ₹3,600, Fastarc G1 ₹3,095. Free VOC-free assembly, hologram proof, GST invoice & 4–5 day pan-India shipping.',
  keywords: [
    'table tennis equipment india',
    'buy table tennis racket india',
    'table tennis blades india',
    'table tennis rubbers online',
    'butterfly tenergy india',
    'butterfly dignics 09c price india',
    'donic bluestorm india',
    'nittaku fastarc g1 india',
    'tibhar evolution mxp india',
    'yasaka rakza 7 price india',
    'victas v15 extra india',
    'andro rasanter r48 india',
    'stiga allround classic india',
    'dhs hurricane long 5 india',
    'joola dynaryz india',
    'dr neubauer killer india',
    'kamikaze long pips india',
    '729 802 mystery iii india',
    '729 bloom power india',
    'saviga v ox india',
    'best long pimple rubber table tennis',
    'anti spin rubber table tennis',
    'butterfly chack sheet india',
    'yinhe tt racket india',
    'xiom vega x india',
    'tibhar genius india',
    'double fish 1615 india',
    'TableTrex',
    'TableTrex India',
  ],
  alternates: {
    canonical: '/',
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '48x48', type: 'image/x-icon' },
      { url: '/icon-48.png', sizes: '48x48', type: 'image/png' },
      { url: '/icon-96.png', sizes: '96x96', type: 'image/png' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    shortcut: ['/favicon.ico'],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  manifest: '/site.webmanifest',
  verification: process.env.NEXT_PUBLIC_GSC_VERIFICATION
    ? { google: process.env.NEXT_PUBLIC_GSC_VERIFICATION }
    : undefined,
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: SITE_URL,
    siteName: SITE_NAME,
    title: 'TableTrex India — Pro Table Tennis Blades, Rubbers & Custom Rackets',
    description:
      '461+ authentic Butterfly, Nittaku, Donic, Tibhar, Yasaka, Victas, Andro, Stiga, XIOM, DHS, Yinhe, Joola & Dr. Neubauer table tennis products at ~47% OFF MRP in India. Free VOC-free assembly & GST invoice.',
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        width: 1200,
        height: 630,
        alt: 'TableTrex India — Pro Table Tennis Equipment Store',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'TableTrex India — Pro Table Tennis Equipment Store',
    description:
      '461+ authentic Butterfly, Nittaku, Donic, Tibhar, Yasaka, Victas, Andro, Stiga, XIOM, DHS, Yinhe, Joola & Dr. Neubauer blades, rubbers & rackets in India with free VOC-free assembly.',
    images: [DEFAULT_OG_IMAGE],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
};

const extensionCleanScript = `
(function() {
  if (typeof window === 'undefined') return;
  try {
    var origError = console.error;
    console.error = function() {
      var str = '';
      for (var i = 0; i < arguments.length; i++) {
        var a = arguments[i];
        if (typeof a === 'string') str += ' ' + a;
        else if (a && a.message) str += ' ' + a.message;
      }
      if (str.indexOf('fdprocessedid') !== -1 && (str.indexOf('hydrated') !== -1 || str.indexOf('hydration') !== -1 || str.indexOf('Hydration') !== -1)) {
        return;
      }
      return origError.apply(console, arguments);
    };

    var origSetAttr = Element.prototype.setAttribute;
    Element.prototype.setAttribute = function(name, val) {
      if (name === 'fdprocessedid') return;
      return origSetAttr.apply(this, arguments);
    };

    var strip = function() {
      var els = document.querySelectorAll('[fdprocessedid]');
      for (var j = 0; j < els.length; j++) {
        els[j].removeAttribute('fdprocessedid');
      }
    };
    strip();

    if (typeof MutationObserver !== 'undefined') {
      var observer = new MutationObserver(function(mutations) {
        for (var k = 0; k < mutations.length; k++) {
          var m = mutations[k];
          if (m.type === 'attributes' && m.attributeName === 'fdprocessedid') {
            m.target.removeAttribute('fdprocessedid');
          }
        }
      });
      observer.observe(document.documentElement, {
        attributes: true,
        subtree: true,
        attributeFilter: ['fdprocessedid']
      });
    }
  } catch (e) {}
})();
`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Caveat:wght@600;700&family=Playfair+Display:ital,wght@0,500;0,600;0,700;1,400;1,600&family=Bebas+Neue&family=Anton&family=Syne:wght@800&family=Inter:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
        <link rel="alternate" type="application/rss+xml" title="TableTrex India Guides & Pro Deals" href="/rss.xml" />
        <link rel="alternate" type="text/plain" title="TableTrex India LLMs.txt" href="/llms.txt" />
        <link rel="alternate" type="text/plain" title="TableTrex India Full AI Catalog" href="/llms-full.txt" />
        <link rel="search" type="application/opensearchdescription+xml" title="TableTrex India" href="/opensearch.xml" />
        <script
          id="extension-cleaner-head"
          dangerouslySetInnerHTML={{ __html: extensionCleanScript }}
        />
      </head>
      <body suppressHydrationWarning>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(getSiteJsonLd()) }}
        />
        <ExtensionCleaner />
        <Analytics />
        {children}
      </body>
    </html>
  );
}

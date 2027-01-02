import Lobby from './Lobby';
import { SITE_URL, SITE_NAME, serializeJsonLd } from '@/utils/seo';
import './rally.css';
import './arena.css';

const PLAY_URL = `${SITE_URL}/play`;
const PLAY_IMAGE = `${SITE_URL}/rally/lobby.webp`;
const PLAY_TITLE = 'TableTrex Rally Lab — Free Online 3D Table Tennis Game (1v1, 2v2 & Roguelike)';
const PLAY_DESC =
  'Play TableTrex Rally Lab free in your browser — no download or sign-up. 3D table tennis with Roguelike Combat, elemental fused serves, solo rallies & private 1v1 or 2v2 rooms on phone and PC.';

export const metadata = {
  title: { absolute: PLAY_TITLE },
  description: PLAY_DESC,
  keywords: [
    'tabletrex rally lab',
    'free online table tennis game',
    'browser table tennis game',
    'roguelike ping pong game',
    '3d table tennis game online',
    '1v1 table tennis online free',
    '2v2 table tennis multiplayer',
    'play ping pong in browser no download',
  ],
  alternates: { canonical: PLAY_URL },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    siteName: SITE_NAME,
    url: PLAY_URL,
    title: PLAY_TITLE,
    description: PLAY_DESC,
    images: [{ url: PLAY_IMAGE, width: 1200, height: 630, alt: 'TableTrex Rally Lab — Free 3D Browser Table Tennis Game' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: PLAY_TITLE,
    description: PLAY_DESC,
    images: [PLAY_IMAGE],
  },
};

const GAME_JSON_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'VideoGame',
      '@id': `${PLAY_URL}#game`,
      name: 'TableTrex Rally Lab',
      alternateName: 'Rally Lab',
      url: PLAY_URL,
      image: PLAY_IMAGE,
      description: PLAY_DESC,
      genre: ['Sports', 'Table Tennis', 'Roguelike'],
      gamePlatform: ['Web Browser', 'Desktop', 'Mobile Web'],
      applicationCategory: 'GameApplication',
      operatingSystem: 'Any (Browser)',
      playMode: ['SinglePlayer', 'MultiPlayer', 'CoOp'],
      numberOfPlayers: { '@type': 'QuantitativeValue', minValue: 1, maxValue: 4 },
      isAccessibleForFree: true,
      inLanguage: 'en',
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'INR',
        availability: 'https://schema.org/InStock',
      },
      author: { '@id': `${SITE_URL}/#organization` },
      publisher: { '@id': `${SITE_URL}/#organization` },
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
        { '@type': 'ListItem', position: 2, name: 'Rally Lab Game', item: PLAY_URL },
      ],
    },
  ],
};

export default function Play() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(GAME_JSON_LD) }}
      />
      <Lobby />
    </>
  );
}

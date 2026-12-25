import Lobby from './Lobby';
import './rally.css';
import './arena.css';

export const metadata = {
  title: { absolute: 'Rally Lab | Play Table Tennis Online · TableTrex' },
  description:
    'Play 3D table tennis in a Pune training hall. Create a private 1v1 or 2v2 room, practise serves or challenge a bot for free.',
  alternates: { canonical: 'https://tabletrex.in/play' },
  openGraph: {
    title: 'TableTrex / Rally Lab',
    url: 'https://tabletrex.in/play',
    images: ['https://tabletrex.in/rally/lobby.webp'],
  },
};

export default function Play() {
  return <Lobby />;
}

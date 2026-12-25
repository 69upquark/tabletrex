import Lobby from './Lobby';
import './rally.css';
import './arena.css';

export const metadata = {
  title: { absolute: 'Rally Lab | Play Table Tennis Online · TableTrex' },
  description:
    'Build your way through Roguelike Combat or fuse a serve ball in Classic. Play 3D table tennis solo or in a private 1v1 or 2v2 room.',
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

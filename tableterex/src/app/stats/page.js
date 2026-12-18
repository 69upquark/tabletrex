import StatsDashboardClient from './StatsDashboardClient';

export const metadata = {
  title: {
    absolute: 'Owner Live Visits & Orders | TableTrex',
  },
  description: 'Private TableTrex India store telemetry, WhatsApp order tracker, and leads console.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function StatsPage() {
  return <StatsDashboardClient />;
}

export const metadata = {
  title: {
    absolute: 'TableTrex Owner Admin — Stock & Sales Ledger',
  },
  description:
    'Private TableTrex owner stock inventory, cost vs selling prices, and sales profit ledger.',
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default function AdminLayout({ children }) {
  return children;
}

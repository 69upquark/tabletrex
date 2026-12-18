'use client';
import ExploreGearButton from './ExploreGearButton';

const BUDGET_TIERS = [
  {
    id: 'b1',
    tier: 'UNDER ₹2,000',
    title: 'STARTER GEAR',
    highlights: ['Ready-made bats', 'Training & match balls', 'Grip tapes & edge protection'],
    href: '/products?budget=under-2000',
  },
  {
    id: 'b2',
    tier: '₹2,000 – ₹5,000',
    title: 'BUILD YOUR GAME',
    highlights: ['Ready-made bats', 'Entry-level blades', 'Performance rubbers'],
    href: '/products?budget=2000-5000',
  },
  {
    id: 'b3',
    tier: '₹5,000 – ₹10,000',
    title: 'PERFORMANCE GEAR',
    highlights: ['Performance blades', 'Advanced rubbers', 'Premium ready-made bats'],
    href: '/products?budget=5000-10000',
  },
  {
    id: 'b4',
    tier: '₹10,000 – ₹20,000',
    title: 'ADVANCED EQUIPMENT',
    highlights: ['Carbon & premium blades', 'High-performance rubbers', 'Premium shoes & equipment'],
    href: '/products?budget=10000-20000',
  },
  {
    id: 'b5',
    tier: '₹20,000+',
    title: 'PREMIUM COLLECTION',
    highlights: ['Premium blades & rubbers', 'Professional equipment', 'Tables & advanced training gear'],
    href: '/products?budget=20000-plus',
  },
];

export default function ShopByBudget() {
  return (
    <section className="budget-section" id="shop-by-budget">
      <div className="budget-container">
        {/* Header */}
        <div className="budget-header">
          <div className="budget-header-left">
            <h2 className="budget-title text-display">
              SHOP BY BUDGET
            </h2>
          </div>
        </div>

        {/* 5 Budget Tier Cards */}
        <div className="budget-grid">
          {BUDGET_TIERS.map((tier) => (
            <div key={tier.id} className="budget-card" id={`budget-card-${tier.id}`}>
              <div className="budget-card-main">
                <span className="budget-tier-label">{tier.tier}</span>
                <h3 className="budget-card-title">{tier.title}</h3>

                <ul className="budget-card-list">
                  {tier.highlights.map((h, i) => (
                    <li key={i}>
                      <span className="budget-list-bullet" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="budget-card-footer">
                <ExploreGearButton
                  href={tier.href || '/products'}
                  id={`budget-cta-${tier.id}`}
                  defaultText="explore gear"
                  hoverText="Shop tier"
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

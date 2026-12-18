'use client';
import { useEffect } from 'react';
import Link from 'next/link';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ALL_PRODUCTS } from '@/data/allProducts';

const CATEGORY_COUNTS = ALL_PRODUCTS.reduce((acc, product) => {
  const cat = product?.category;
  if (cat) acc[cat] = (acc[cat] || 0) + 1;
  return acc;
}, {});

const CATS = [
  {
    id: 'blades',
    title: 'BLADES',
    count: `${CATEGORY_COUNTS['Blades'] || 0} MODELS`,
    href: '/products?category=Blades',
    img: '/images/pro-blade.webp',
    accent: false,
  },
  {
    id: 'rubber',
    title: 'RUBBERS',
    count: `${CATEGORY_COUNTS['Rubbers'] || 0} OPTIONS`,
    href: '/products?category=Rubbers',
    img: '/images/red-rubber.webp',
    accent: true,
  },
  {
    id: 'ready-made',
    title: 'READY-MADE\nBATS',
    count: `${CATEGORY_COUNTS['Ready Bats'] || 0} MODELS`,
    href: '/products?category=Ready+Bats',
    img: '/images/custom-racket.webp',
    accent: false,
  },
  {
    id: 'balls',
    title: 'BALLS',
    count: `${CATEGORY_COUNTS['Plastic Balls'] || 0} PACKS`,
    href: '/products?category=Plastic+Balls',
    img: '/images/category-balls.webp',
    accent: false,
  },
  {
    id: 'accessories',
    title: 'ACCESSORIES',
    count: `${CATEGORY_COUNTS['Care & Glue'] || 0} ITEMS`,
    href: '/products?category=Care+%26+Glue',
    img: '/images/category-accessories.webp',
    accent: false,
  },
];

export default function ShopByCategory() {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    gsap.fromTo(
      '.cat-card',
      { opacity: 0, y: 40 },
      {
        opacity: 1,
        y: 0,
        duration: 0.8,
        stagger: 0.1,
        ease: 'power3.out',
        scrollTrigger: { trigger: '.shop-category-section', start: 'top 85%' },
      }
    );
  }, []);

  return (
    <section className="shop-category-section" id="categories">
      <div className="shop-cat-header">
        <div>
          <span className="text-label" style={{ color: 'var(--orange)', letterSpacing: '0.2em' }}>
            SHOP BY CATEGORY
          </span>
          <h2 className="cat-section-heading text-display">
            SELECT YOUR GEAR
          </h2>
        </div>
      </div>

      {/* Top 2 Primary Cards: Blades & Rubbers */}
      <div className="cat-grid cat-grid-primary">
        {CATS.slice(0, 2).map((c) => (
          <Link
            key={c.id}
            href={c.href}
            className={`cat-card${c.accent ? ' cat-card--accent' : ''}`}
            id={`cat-${c.id}`}
          >
            <div className="cat-img-wrap">
              <img src={c.img} alt={c.title.replace('\n', ' ')} className="cat-img" loading="lazy" />
              <div className="cat-img-overlay" />
            </div>
            <div className="cat-content">
              <h3 className="cat-title text-display">{c.title}</h3>
              <div className="cat-footer">
                <span className="cat-count">{c.count}</span>
                <span className="cat-cta">EXPLORE →</span>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Bottom 3 Secondary Cards: Ready-Made Bats, Balls, Accessories */}
      <div className="cat-grid cat-grid-secondary">
        {CATS.slice(2).map((c) => (
          <Link
            key={c.id}
            href={c.href}
            className="cat-card cat-card--secondary"
            id={`cat-${c.id}`}
          >
            <div className="cat-img-wrap">
              <img src={c.img} alt={c.title.replace('\n', ' ')} className="cat-img" loading="lazy" />
              <div className="cat-img-overlay" />
            </div>
            <div className="cat-content cat-content--compact">
              <h3 className="cat-title-sm text-display">{c.title}</h3>
              <div className="cat-footer">
                <span className="cat-count">{c.count}</span>
                <span className="cat-cta">EXPLORE →</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

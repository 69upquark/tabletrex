'use client';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Hero from '@/components/Hero';
import Marquee from '@/components/Marquee';
import SimpleHomeProducts from '@/components/SimpleHomeProducts';
import Footer from '@/components/Footer';

const ALL_BRANDS = [
  'Butterfly', 'Nittaku', 'Donic', 'Yasaka', 'XIOM', 'DHS',
  'Stiga', 'Victas', 'Andro', 'Yinhe', 'Joola', 'Dr. Neubauer',
  'Materialspezialist', 'TSP', 'Saviga', 'Dawei', 'Pips Kingdom',
  '729', 'Double Fish', 'Looop',
];

const TRUST_ITEMS = [
  { title: 'Hologram Proof', sub: 'Live WhatsApp photo before dispatch' },
  { title: '₹150 Flat Shipping', sub: '4–5 days insured Pan-India courier' },
  { title: 'Free VOC-Free Gluing', sub: 'On custom blade + rubber setups' },
  { title: 'GST Tax Invoice', sub: '7-day mail returns & live tracking' },
];

export default function HomeClient() {
  return (
    <>
      <Navbar />

      <main>
        {/* 1 ── 2-SLIDE HERO CAROUSEL (Products ⇄ Free Game) */}
        <div style={{ background: 'var(--black)' }}>
          <Hero />
        </div>

        {/* 2 ── THIN MARQUEE STRIP */}
        <div style={{ background: 'var(--cream)' }}>
          <Marquee />
        </div>

        {/* 3 ── STRAIGHTFORWARD PRODUCT GRID (deadbeat.in-simple) */}
        <SimpleHomeProducts />

        {/* 4 ── WIDE GAME BANNER (tabletrex.in/play) */}
        <section
          aria-label="TableTrex Roguelike Browser Game"
          style={{ background: 'var(--cream)', padding: '0 20px 56px' }}
        >
          <div style={{ maxWidth: '1240px', margin: '0 auto' }}>
            <Link
              href="/play"
              style={{
                position: 'relative',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'flex-end',
                minHeight: 'clamp(220px, 32vw, 340px)',
                borderRadius: '18px',
                overflow: 'hidden',
                textDecoration: 'none',
                color: '#FAF7F0',
                padding: 'clamp(22px, 4vw, 42px)',
                background: '#111110',
                border: '1px solid rgba(17,17,16,0.12)',
              }}
            >
              <img
                src="/rally/hall.webp"
                alt="TableTrex Roguelike Combat — Free 1v1 and 2v2 Browser Table Tennis Game"
                loading="lazy"
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  opacity: 0.62,
                }}
              />
              <div
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  inset: 0,
                  background:
                    'linear-gradient(95deg, rgba(17,17,16,0.92) 0%, rgba(17,17,16,0.6) 58%, rgba(201,86,30,0.34) 100%)',
                }}
              />
              <div style={{ position: 'relative', zIndex: 2, maxWidth: '560px', display: 'grid', gap: '10px' }}>
                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    letterSpacing: '0.14em',
                    color: '#FF9A66',
                  }}
                >
                  FREE BROWSER GAME · NO DOWNLOAD
                </span>
                <h2
                  className="text-display"
                  style={{ margin: 0, fontSize: 'clamp(2rem, 4.4vw, 3.4rem)', lineHeight: 0.95 }}
                >
                  TABLETREX ROGUELIKE
                </h2>
                <p style={{ margin: 0, fontSize: '0.94rem', lineHeight: 1.5, color: 'rgba(250,247,240,0.88)' }}>
                  6 blades, Fire + Ice Steam Burst fusions, Power Shots &amp; free 1v1 / 2v2 private rooms on mobile or PC.
                </p>
                <div style={{ marginTop: '6px' }}>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      background: '#C9561E',
                      color: '#FAF7F0',
                      borderRadius: '999px',
                      padding: '10px 20px',
                      fontSize: '0.82rem',
                      fontWeight: 800,
                      letterSpacing: '0.06em',
                    }}
                  >
                    PLAY FREE ↗
                  </span>
                </div>
              </div>
            </Link>
          </div>
        </section>

        {/* 5 ── CLEAN CRAWLABLE 20-BRAND STRIP */}
        <section
          id="shop-by-brand"
          aria-label="Shop by brand"
          style={{
            background: '#F4EFE4',
            color: '#111110',
            padding: '32px 20px',
            borderTop: '1px solid rgba(17,17,16,0.08)',
            borderBottom: '1px solid rgba(17,17,16,0.08)',
          }}
        >
          <div
            style={{
              maxWidth: '1240px',
              margin: '0 auto',
              display: 'flex',
              flexWrap: 'wrap',
              gap: '8px 10px',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '0.7rem',
                fontWeight: 700,
                letterSpacing: '0.12em',
                opacity: 0.7,
                textTransform: 'uppercase',
                marginRight: '4px',
              }}
            >
              20 Pro Brands:
            </span>
            {ALL_BRANDS.map((brand) => (
              <Link
                key={brand}
                href={`/products?brand=${encodeURIComponent(brand)}`}
                style={{
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  color: '#111110',
                  background: '#FFFFFF',
                  border: '1px solid rgba(17,17,16,0.12)',
                  borderRadius: '999px',
                  padding: '5px 12px',
                  textDecoration: 'none',
                }}
              >
                {brand}
              </Link>
            ))}
          </div>
        </section>

        {/* 6 ── 4-COLUMN MINIMAL TRUST STRIP */}
        <section
          aria-label="TableTrex store guarantees"
          style={{
            background: 'var(--cream)',
            color: '#111110',
            padding: '34px 20px',
          }}
        >
          <div
            style={{
              maxWidth: '1240px',
              margin: '0 auto',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '16px',
            }}
          >
            {TRUST_ITEMS.map((item) => (
              <div
                key={item.title}
                style={{
                  padding: '12px 16px',
                  borderLeft: '2px solid rgba(201,86,30,0.5)',
                }}
              >
                <div style={{ fontWeight: 800, fontSize: '0.92rem' }}>{item.title}</div>
                <div style={{ fontSize: '0.8rem', color: 'rgba(17,17,16,0.68)', marginTop: '3px' }}>
                  {item.sub}
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* 7 ── FOOTER */}
      <div style={{ background: 'var(--black)' }}>
        <Footer />
      </div>
    </>
  );
}

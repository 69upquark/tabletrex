'use client';
import Link from 'next/link';
import { WHATSAPP_PHONE } from '@/utils/whatsapp';

const TRUST_PILLARS = [
  {
    code: 'VERIFIED PROOF',
    title: 'Pre-Dispatch Authenticity Photo Proof',
    desc: 'Receive live WhatsApp photos of your blade/rubber security hologram and official importer MRP sticker before your parcel leaves Pune.',
  },
  {
    code: 'WORKSHOP INCLUDED',
    title: 'Free VOC-Free Workshop Assembly',
    desc: 'Zero-charge tournament water-based latex gluing, flush 0.2 mm surgical contour cut, and branded protective edge tape on every custom bat.',
  },
  {
    code: 'B2B & INSTITUTIONAL',
    title: 'GST Tax Invoice for Clubs & Academies',
    desc: 'Proper GST-compliant retail and B2B GSTIN tax invoices for table tennis academies, schools, colleges, and tournament clubs across India.',
  },
];

const BULK_QUOTE_URL = `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(
  'Hi TableTrex! We would like to request an Academy / Club Bulk Quote with GST Tax Invoice for rackets, rubbers, or tournament balls.'
)}`;

export default function WhyTableTrex() {
  return (
    <section className="why-editorial-section" id="why-tabletrex">
      {/* ── Section Title Header ── */}
      <div className="why-header">
        <span className="text-label">WHY TABLETREX</span>
        <h2 className="why-title text-display">
          WHY CHOOSE<br /><span className="why-accent">TABLETREX</span>
        </h2>
        <p className="why-header-sub text-label">
          FIVE CORE PILLARS OF OUR ATHLETIC PERFORMANCE SYSTEM
        </p>
      </div>

      {/* ── 1. TOP HERO FEATURE BLOCK (Pillar 01) ── */}
      <div className="why-hero-block">
        <div className="why-hero-text">
          <div className="why-card-num-row" style={{ marginBottom: '16px' }}>
            <span className="why-card-num">01</span>
            <span className="why-card-line" />
            <span className="why-hero-tag text-label" style={{ margin: 0 }}>
              WHOLESALE AT RETAIL
            </span>
          </div>
          <h3 className="why-hero-heading">
            Wholesale prices.<br />
            Retail quantities.
          </h3>
          <p className="why-hero-desc">
            Get manufacturer-level pricing without needing to place traditional bulk orders. Shop individual pieces or build a complete setup at prices designed to give players more value.
          </p>
          <div className="why-hero-cta">
            <Link href="/products" className="why-pill-btn" id="why-hero-cta">
              Explore Wholesale <span>→</span>
            </Link>
          </div>

          <div className="why-hero-meta">
            <div className="why-meta-dash" />
            <span className="why-meta-label text-label">PRICING PILLAR</span>
            <span className="why-meta-sub text-label">MORE VALUE FOR PLAYERS</span>
          </div>
        </div>

        {/* Floating Studio Badge on Lower Right */}
        <div className="why-hero-badge">
          <span className="why-badge-line">AUTHENTIC</span>
          <span className="why-badge-line">VALUE</span>
          <span className="why-badge-line">GENUINE</span>
        </div>
      </div>

      {/* ── 2. MIDDLE SPLIT FEATURE CARDS (Pillars 02 & 03) ── */}
      <div className="why-split-grid">
        {/* Card 02: Fresh Batches Every Week */}
        <div className="why-split-card" id="why-card-fresh">
          <div className="why-split-content">
            <div className="why-card-num-row">
              <span className="why-card-num">02</span>
              <span className="why-card-line" />
              <span className="why-tag text-label" style={{ color: 'var(--orange)' }}>
                FRESH BATCHES EVERY WEEK
              </span>
            </div>
            <h3 className="why-card-heading">
              New gear.<br />Every week.
            </h3>
            <p className="why-card-desc">
              Fresh product batches keep the selection moving. New rackets, blades, rubbers, balls, footwear, apparel, and accessories arrive regularly, so there is always something new to explore.
            </p>
            <div className="why-card-meta">
              <span className="why-tag text-label">FRESHNESS</span>
              <span className="why-tag text-label">NEW ARRIVALS</span>
              <span className="why-tag text-label">MORE CHOICE</span>
            </div>
          </div>
          <div className="why-split-media">
            <img
              src="/images/why-rubber-macro-seamless.webp"
              alt="Close-up macro of competition table tennis rubber and sponge"
              className="why-split-img"
              loading="lazy"
            />
          </div>
        </div>

        {/* Card 03: Something New to Discover */}
        <div className="why-split-card" id="why-card-detail">
          <div className="why-split-content">
            <div className="why-card-num-row">
              <span className="why-card-num">03</span>
              <span className="why-card-line" />
              <span className="why-tag text-label" style={{ color: 'var(--orange)' }}>
                SOMETHING NEW TO DISCOVER
              </span>
            </div>
            <h3 className="why-card-heading">
              A selection that<br />keeps changing.
            </h3>
            <p className="why-card-desc">
              From entry-level equipment to competition-grade gear, TableTrex brings together products across different playing levels, technologies, brands, and price points.
            </p>
            <div className="why-card-meta">
              <span className="why-tag text-label">NEW BRANDS</span>
              <span className="why-tag text-label">NEW TECHNOLOGIES</span>
              <span className="why-tag text-label">NEW SETUPS</span>
            </div>
          </div>
          <div className="why-split-media">
            <img
              src="/images/why-blade-macro-seamless.webp"
              alt="Handcrafted wood grain handle with metallic emblem lens on limestone pedestal"
              className="why-split-img"
              loading="lazy"
            />
          </div>
        </div>
      </div>

      {/* ── 3. BOTTOM SHOWCASE LINEUP & FINAL CTA (Pillars 04 & 05) ── */}
      <div className="why-lineup-block">
        <div className="why-lineup-left">
          <div className="why-lineup-header">
            <div className="why-card-num-row">
              <span className="why-card-num">04</span>
              <span className="why-card-line" />
              <span className="why-tag text-label" style={{ color: 'var(--orange)' }}>
                COMPLETE TABLE TENNIS EQUIPMENT
              </span>
            </div>
            <h3 className="why-lineup-heading">
              Everything around your game.
            </h3>
            <p className="why-lineup-desc">
              Build your setup from the ground up or find the equipment that fits where you play. Explore ready-made bats, blades, rubbers, balls, footwear, apparel, accessories, and more from established table-tennis brands.
            </p>
          </div>

          <div className="why-lineup-items">
            {/* Item 1: Pro Blade */}
            <Link href="/products/tt-but-065" className="why-lineup-card" style={{ textDecoration: 'none', color: 'inherit' }}>
              <div className="why-lineup-img-box">
                <img
                  src="/images/products/tt-but-065-butterfly-timoboll-alc-fl.webp"
                  alt="Butterfly Timo Boll ALC"
                  className="why-lineup-img"
                  loading="lazy"
                />
              </div>
              <div className="why-lineup-info">
                <span className="why-lineup-brand text-label" style={{ color: 'var(--orange)', fontSize: '0.65rem' }}>BUTTERFLY</span>
                <span className="why-lineup-title">TIMO BOLL ALC</span>
                <span className="why-lineup-sub text-label">₹12,807 (47% OFF MRP ₹24,200) · Arylate-Carbon Attack</span>
                <span className="why-lineup-dash">—</span>
              </div>
            </Link>

            {/* Item 2: Pro Rubber */}
            <Link href="/products/tt-but-039" className="why-lineup-card" style={{ textDecoration: 'none', color: 'inherit' }}>
              <div className="why-lineup-img-box">
                <img
                  src="/images/products/tt-but-039-butterfly-tenergy-05.webp"
                  alt="Butterfly Tenergy 05"
                  className="why-lineup-img"
                  loading="lazy"
                />
              </div>
              <div className="why-lineup-info">
                <span className="why-lineup-brand text-label" style={{ color: 'var(--orange)', fontSize: '0.65rem' }}>BUTTERFLY</span>
                <span className="why-lineup-title">TENERGY 05</span>
                <span className="why-lineup-sub text-label">₹5,610 (47% OFF MRP ₹10,600) · Spring Sponge Spin</span>
                <span className="why-lineup-dash">—</span>
              </div>
            </Link>

            {/* Item 3: Japanese Power Tensor Rubber */}
            <Link href="/products/tt-nit-123" className="why-lineup-card" style={{ textDecoration: 'none', color: 'inherit' }}>
              <div className="why-lineup-img-box">
                <img
                  src="/images/products/tt-nit-123-nittaku-fastarc-g1.webp"
                  alt="Nittaku Fastarc G-1"
                  className="why-lineup-img"
                  loading="lazy"
                />
              </div>
              <div className="why-lineup-info">
                <span className="why-lineup-brand text-label" style={{ color: 'var(--orange)', fontSize: '0.65rem' }}>NITTAKU</span>
                <span className="why-lineup-title">FASTARC G-1</span>
                <span className="why-lineup-sub text-label">₹3,095 (47% OFF MRP ₹5,849) · Japan #1 High Arc Loop</span>
                <span className="why-lineup-dash">—</span>
              </div>
            </Link>
          </div>
        </div>

        {/* Closing CTA Box (Pillar 05: Built Around Your Game) */}
        <div className="why-lineup-cta-box">
          <div className="why-card-num-row">
            <span className="why-card-num">05</span>
            <span className="why-card-line" />
            <span className="why-cta-tag text-label" style={{ color: 'var(--orange)', margin: 0 }}>
              BUILT AROUND YOUR GAME
            </span>
          </div>
          <h3 className="why-lineup-cta-title">
            Your game.<br />Your setup.
          </h3>
          <p className="why-lineup-cta-desc">
            Choose equipment based on your playing style, level, budget, and performance needs. Combine blades and rubbers, upgrade individual components, or build a complete setup that works for you.
          </p>
          <div className="why-card-meta" style={{ marginBottom: '24px' }}>
            <span className="why-tag text-label">SPEED</span>
            <span className="why-tag text-label">SPIN</span>
            <span className="why-tag text-label">CONTROL</span>
            <span className="why-tag text-label">FEEL</span>
          </div>
          <a href="#find-your-play" className="why-pill-btn why-pill-btn--accent" id="why-lineup-cta-btn">
            Build Your Setup <span>→</span>
          </a>
        </div>
      </div>

      {/* ── 3B. INDIAN BUYER TRUST & ACADEMY BULK PILLARS ── */}
      <div
        style={{
          padding: '64px clamp(24px, 5vw, 96px)',
          borderBottom: '1px solid rgba(17, 17, 16, 0.2)',
          background: 'rgba(17, 17, 16, 0.03)',
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '24px',
            marginBottom: '36px',
          }}
        >
          {TRUST_PILLARS.map((item) => (
            <div
              key={item.code}
              style={{
                background: 'rgba(255, 255, 255, 0.72)',
                border: '1px solid rgba(17, 17, 16, 0.14)',
                borderRadius: '10px',
                padding: '28px 24px',
              }}
            >
              <span
                className="text-label"
                style={{
                  color: 'var(--orange)',
                  display: 'block',
                  marginBottom: '10px',
                  fontSize: '0.65rem',
                  letterSpacing: '0.18em',
                  fontWeight: 700,
                }}
              >
                {item.code}
              </span>
              <h3
                style={{
                  fontFamily: 'var(--font-sans)',
                  fontSize: '1.2rem',
                  fontWeight: 600,
                  lineHeight: 1.25,
                  color: 'var(--black)',
                  margin: '0 0 10px 0',
                }}
              >
                {item.title}
              </h3>
              <p
                style={{
                  fontFamily: 'var(--font-sans)',
                  fontSize: '0.9rem',
                  lineHeight: 1.6,
                  color: 'rgba(17, 17, 16, 0.74)',
                  margin: 0,
                }}
              >
                {item.desc}
              </p>
            </div>
          ))}
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '20px',
            background: '#111110',
            color: '#E8E0D0',
            padding: '28px 32px',
            borderRadius: '12px',
          }}
        >
          <div style={{ maxWidth: '620px' }}>
            <span
              className="text-label"
              style={{
                color: 'var(--orange)',
                display: 'block',
                marginBottom: '6px',
                fontSize: '0.66rem',
                letterSpacing: '0.18em',
              }}
            >
              ACADEMIES, SCHOOLS &amp; CLUBS
            </span>
            <h3
              style={{
                fontFamily: 'var(--font-sans)',
                fontSize: '1.35rem',
                fontWeight: 600,
                margin: '0 0 6px 0',
                color: '#E8E0D0',
              }}
            >
              Equipping a training center or tournament squad?
            </h3>
            <p
              style={{
                fontFamily: 'var(--font-sans)',
                fontSize: '0.9rem',
                lineHeight: 1.55,
                color: 'rgba(232, 224, 208, 0.75)',
                margin: 0,
              }}
            >
              Get institutional volume pricing, Free Insured Pan-India Express Shipping, VOC-free team gluing, and full GST Tax Invoices.
            </p>
          </div>
          <a
            href={BULK_QUOTE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="why-pill-btn why-pill-btn--accent"
            id="why-bulk-quote-cta"
          >
            Request Academy / Club Bulk Quote on WhatsApp <span>→</span>
          </a>
        </div>
      </div>

      {/* ── 4. EDITORIAL BOTTOM STRIP ── */}
      <div className="why-footer-strip">
        <div className="why-strip-left text-label">
          <span className="why-strip-dash">—</span>
          <span>EQUIPMENT FOR A HIGHER LEVEL OF PLAY</span>
        </div>
        <div className="why-strip-right text-label">
          <span>SPEED</span>
          <span>SPIN</span>
          <span>CONTROL</span>
          <span>FEEL</span>
        </div>
      </div>
    </section>
  );
}

'use client';
import Link from 'next/link';
import { WHATSAPP_PHONE } from '@/utils/whatsapp';

const TRUST_PILLARS = [
  {
    code: 'VERIFIED PROOF',
    title: 'Pre-Dispatch Photo Proof',
    desc: 'WhatsApp hologram & weight check before dispatch.',
  },
  {
    code: 'WORKSHOP INCLUDED',
    title: 'Free VOC-Free Assembly',
    desc: 'Water-based gluing & flush edge tape included.',
  },
  {
    code: 'B2B & INSTITUTIONAL',
    title: 'GST Tax Invoices',
    desc: 'Full B2C & B2B GSTIN invoices for academies.',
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
        <h2 className="why-title text-display">
          WHY CHOOSE<br /><span className="why-accent">TABLETREX</span>
        </h2>
      </div>

      {/* ── 1. TOP HERO FEATURE BLOCK (Pillar 01) ── */}
      <div className="why-hero-block">
        <div className="why-hero-text">
          <div className="why-card-num-row" style={{ marginBottom: '16px' }}>
            <span className="why-card-num">01</span>
            <span className="why-card-line" />
          </div>
          <h3 className="why-hero-heading">
            Direct INR prices.<br />
            Single-unit orders.
          </h3>
          <p className="why-hero-desc">
            Transparent GST-inclusive pricing on single blades, rubbers, and full custom setups.
          </p>
          <div className="why-hero-cta">
            <Link href="/products" className="why-pill-btn" id="why-hero-cta">
              Browse Catalog <span>→</span>
            </Link>
          </div>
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
            </div>
            <h3 className="why-card-heading">
              New gear.<br />Every week.
            </h3>
            <p className="why-card-desc">
              Weekly fresh batches of rackets, blades, rubbers, balls, and accessories.
            </p>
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

        {/* Card 03: Across styles, levels, and price tiers */}
        <div className="why-split-card" id="why-card-detail">
          <div className="why-split-content">
            <div className="why-card-num-row">
              <span className="why-card-num">03</span>
              <span className="why-card-line" />
            </div>
            <h3 className="why-card-heading">
              Across styles, levels,<br />and price tiers.
            </h3>
            <p className="why-card-desc">
              From beginner bats to pro carbon blades across global brands.
            </p>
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
            </div>
            <h3 className="why-lineup-heading">
              Complete equipment from one store.
            </h3>
            <p className="why-lineup-desc">
              Ready-made bats, blades, rubbers, 3-star balls, and tournament accessories.
            </p>
            <div style={{ marginTop: '14px' }}>
              <Link href="/products" className="why-pill-btn" id="why-equipment-cta">
                Shop All Equipment <span>→</span>
              </Link>
            </div>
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
                <span className="why-lineup-sub text-label">₹12,500 · 48% OFF</span>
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
                <span className="why-lineup-sub text-label">₹5,450 · 48% OFF</span>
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
                <span className="why-lineup-sub text-label">₹3,095 · 47% OFF</span>
                <span className="why-lineup-dash">—</span>
              </div>
            </Link>
          </div>
        </div>

        {/* Closing CTA Box (Pillar 05: Built Around the Way You Play) */}
        <div className="why-lineup-cta-box">
          <div className="why-card-num-row">
            <span className="why-card-num">05</span>
            <span className="why-card-line" />
          </div>
          <h3 className="why-lineup-cta-title">
            Built around<br />the way you play.
          </h3>
          <p className="why-lineup-cta-desc">
            Pair any blade and rubber with free VOC-free workshop assembly.
          </p>
          <a href="#find-your-play" className="why-pill-btn why-pill-btn--accent" id="why-lineup-cta-btn">
            Build Your Setup <span>→</span>
          </a>
        </div>
      </div>

      {/* ── 3B. INDIAN BUYER TRUST & ACADEMY BULK PILLARS ── */}
      <div className="why-trust-section">
        <div className="why-trust-grid">
          {TRUST_PILLARS.map((item) => (
            <div key={item.code} className="why-trust-card">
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

        <div className="why-academy-banner">
          <div style={{ maxWidth: '620px', minWidth: 0 }}>
            <h3
              style={{
                fontFamily: 'var(--font-sans)',
                fontSize: '1.35rem',
                fontWeight: 600,
                margin: '0 0 6px 0',
                color: '#E8E0D0',
              }}
            >
              Equipping an academy or club?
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
              Volume pricing, free assembly &amp; GST invoices.
            </p>
          </div>
          <a
            href={BULK_QUOTE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="why-pill-btn why-pill-btn--accent"
            id="why-bulk-quote-cta"
            style={{
              maxWidth: '100%',
              boxSizing: 'border-box',
              textAlign: 'center',
              justifyContent: 'center',
              whiteSpace: 'normal',
            }}
          >
            Request Bulk Quote <span>→</span>
          </a>
        </div>
      </div>
    </section>
  );
}

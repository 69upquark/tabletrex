'use client';

import { useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { SITE_URL, serializeJsonLd } from '@/utils/seo';
import { WHATSAPP_PHONE } from '@/utils/whatsapp';
import './about.css';

const PILLARS = [
  {
    num: '01',
    title: 'PRE-DISPATCH HOLOGRAM PHOTO PROOF',
    desc: 'Every blade, rubber sheet, and accessory is sourced through official manufacturer channels. Before your parcel leaves Pune, we send live WhatsApp photos of the security hologram and official importer MRP sticker.',
  },
  {
    num: '02',
    title: 'FREE VOC-FREE GLUING & EDGE TAPING',
    desc: 'Each custom setup is hand-assembled in our Pune workshop using tournament-grade VOC-free water glue, calibrated gram-scale matching, 0.2 mm flush contour trimming, and branded protective edge tape at ₹0.',
  },
  {
    num: '03',
    title: 'INSURED PAN-INDIA EXPRESS SHIPPING',
    desc: 'Every catalog order ships across India in crush-proof boxes via Bluedart, Delhivery, or DTDC Insured Air—with same-day dispatch on orders confirmed before 2 PM IST (Mon–Sat).',
  },
  {
    num: '04',
    title: 'GST TAX INVOICES & PLAYER ADVICE',
    desc: 'Unsure between 2.0 mm vs. Max sponge, or Koto vs. Limba plies? Message our Pune workshop (+91 72498 21567) for <20 min WhatsApp SLA guidance, and receive full GST tax invoices on retail & B2B orders.',
  },
];

const WORKSHOP_STEPS = [
  {
    num: 'STEP 01',
    title: 'Frame Inspection & Weight Check',
    desc: 'Digital gram scale calibration, grain inspection, and pre-dispatch hologram + importer MRP photo proof sent via WhatsApp.',
  },
  {
    num: 'STEP 02',
    title: 'Latex VOC-Free Bonding',
    desc: 'Two micro-layers of water-based adhesive dried uniformly under controlled humidity—zero speed-glue distortion.',
  },
  {
    num: 'STEP 03',
    title: 'Uniform Pressure Rolling',
    desc: 'Weighted precision roller removes micro air pockets without stretching rubber tension pores.',
  },
  {
    num: 'STEP 04',
    title: 'Flush Cut & Branded Edge Tape',
    desc: 'Surgical blade cut flush to 0.2 mm edge boundary, finished with heavy-duty branded protective side tape.',
  },
];

const BULK_PERKS = [
  {
    tag: 'MOQ 5+ BATS OR 20+ RUBBERS',
    title: 'Academy & School Slab Pricing',
    desc: 'Dedicated institutional discounts on beginner-to-tournament bat bundles, training rubbers, and 3-star ball cartons.',
  },
  {
    tag: 'B2B GSTIN BILLING',
    title: 'GST Tax Invoices & Proforma Quotes',
    desc: 'Official GST-compliant tax invoices with HSN codes, formal proforma estimates, and purchase order documentation.',
  },
  {
    tag: 'FREE TEAM ASSEMBLY',
    title: 'Pre-Glued & Weight-Sorted Squad Kits',
    desc: 'Every club racket assembled with VOC-free latex glue, flush cut, and branded edge tape—ready for training on arrival.',
  },
];

const CONSULT_WA_URL = `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(
  "Hi TableTrex! I'd like guidance on choosing the best table tennis setup."
)}`;

const BULK_WA_URL = `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(
  'Hi TableTrex! We are inquiring for an Academy / School / Club Bulk Order (with GST Tax Invoice). Please share MOQ pricing and stock availability.'
)}`;

const ABOUT_FAQS = [
  {
    id: 'what-is-tabletrex',
    question: 'What is TableTrex (tabletrex.in)?',
    answer:
      'TableTrex (tabletrex.in) is an Indian specialist table tennis equipment store and assembly workshop headquartered in Pune, Maharashtra. Dedicated exclusively to competitive table tennis sporting goods (unrelated to pharmaceuticals), TableTrex supplies Butterfly, Nittaku, Donic, Tibhar, and Looop rackets, blades, rubbers, and ITTF 40+ 3-star balls across India.',
  },
  {
    id: 'genuine-products',
    question: 'Are TableTrex Butterfly, Nittaku, Donic & Tibhar products 100% genuine?',
    answer:
      'Yes. Every blade, rubber sheet, and pre-assembled racket is sourced through official manufacturer and authorized Indian importer channels. Before your parcel leaves our Pune workshop, we send live WhatsApp photo verification of the brand security hologram and official importer MRP sticker, backed by a GST tax invoice.',
  },
  {
    id: 'wholesale-mrp-pricing',
    question: 'How does TableTrex offer ~47% OFF Indian MRP prices?',
    answer:
      'TableTrex operates wholesale-direct from its Pune workshop without multi-tier retail showroom markups. By sourcing directly at distributor volume and fulfilling online across India, we pass ~47% OFF Indian MRP savings directly to club players, coaches, schools, and academies.',
  },
  {
    id: 'custom-racket-assembly',
    question: 'Does TableTrex assemble custom blades and rubbers?',
    answer:
      'Yes. When you order a blade and rubber sheets together, our Pune workshop hand-assembles your custom table tennis racket at ₹0 using tournament-grade VOC-free latex water glue, digital gram-scale matching, weighted pressure rolling, 0.2 mm flush surgical cutting, and branded protective edge tape.',
  },
];

const aboutFaqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  '@id': `${SITE_URL}/about#faq`,
  mainEntity: ABOUT_FAQS.map((faq) => ({
    '@type': 'Question',
    name: faq.question,
    acceptedAnswer: {
      '@type': 'Answer',
      text: faq.answer,
    },
  })),
};

export default function AboutPage() {
  const [openFaqId, setOpenFaqId] = useState(ABOUT_FAQS[0].id);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(aboutFaqJsonLd) }}
      />
      <Navbar />

      <main className="about-page">
        <div className="about-container">
          {/* ── 1. Hero Section ── */}
          <header className="about-hero">
            <span className="about-eyebrow">
              [ WHO WE ARE // PUNE, MAHARASHTRA WORKSHOP ]
            </span>
            <h1 className="about-hero-title">
              PRECISION IN CRAFT. <br />
              POWER IN <span>PERFORMANCE.</span>
            </h1>
            <p className="about-hero-sub">
              TableTrex was founded on an uncompromising principle: every player—from aspiring junior
              talents to seasoned tournament veterans—deserves genuine, elite table tennis equipment with
              verified provenance, transparent pricing, and workshop-grade assembly.
            </p>

            <div className="about-hero-badges">
              <div className="about-hero-stat">
                <span className="about-hero-stat-num">461+</span>
                <span className="about-hero-stat-label">Pro SKUs Across 21 Global Brands</span>
              </div>
              <div className="about-hero-stat">
                <span className="about-hero-stat-num">₹0</span>
                <span className="about-hero-stat-label">VOC-Free Workshop Assembly</span>
              </div>
              <div className="about-hero-stat">
                <span className="about-hero-stat-num">2 PM IST</span>
                <span className="about-hero-stat-label">Same-Day Dispatch Cutoff (Mon–Sat)</span>
              </div>
              <div className="about-hero-stat">
                <span className="about-hero-stat-num">&lt;20 MIN</span>
                <span className="about-hero-stat-label">WhatsApp Workshop SLA</span>
              </div>
            </div>
          </header>

          {/* ── 2. The Story / Origin Section ── */}
          <section className="about-story-section">
            <div className="about-story-text">
              <span className="about-section-tag">[ THE TABLETREX HERITAGE ]</span>
              <h2 className="about-story-heading">
                BORN FROM THE LOVE OF THE GAME
              </h2>
              <p className="about-story-para">
                For years, Indian table tennis players faced a frustrating dilemma: either settle for
                dead-sponge recreational bats from local sports shops, or risk grey-market counterfeits and
                weeks of import delay when ordering tournament blades and rubbers.
              </p>
              <p className="about-story-para">
                From our workshop in Pune, Maharashtra, TableTrex brings together 461+ pro SKUs across 21
                global brands—Butterfly, Nittaku, Donic, Tibhar, Yasaka, Victas, Andro, Stiga, XIOM, DHS, Yinhe, Joola, Dr. Neubauer, Materialspezialist, TSP, Saviga, Dawei, Pips Kingdom, 729, Double Fish, and Looop. Every order includes
                pre-dispatch hologram photo verification, free VOC-free gluing &amp; edge taping, GST tax
                invoices, and insured pan-India express delivery.
              </p>
              <blockquote className="about-story-quote">
                &ldquo;A player’s racket is an extension of their nervous system. When the equipment is genuine and balanced to the millimeter, confidence transforms into champions.&rdquo;
              </blockquote>
            </div>

            <div className="about-story-media">
              <div className="about-story-frame">
                <img
                  src="/images/hero-athlete.webp"
                  alt="Competitive Table Tennis Athlete"
                  className="about-story-img"
                />
              </div>
              <div className="about-story-badge">
                <span className="about-story-badge-val">100%</span>
                <span className="about-story-badge-txt">HOLOGRAM VERIFIED GEAR</span>
              </div>
            </div>
          </section>

          {/* ── 3. Four Core Pillars ── */}
          <section className="about-pillars-section">
            <div className="about-pillars-header">
              <span className="about-section-tag">[ OUR FOUNDATION ]</span>
              <h2 className="about-pillars-title">FOUR PILLARS OF TABLETREX</h2>
              <p style={{ color: 'rgba(232, 224, 208, 0.65)', fontSize: '0.95rem' }}>
                Every racket we build and every rubber sheet we dispatch from Pune adheres to strict performance standards.
              </p>
            </div>

            <div className="about-pillars-grid">
              {PILLARS.map((p) => (
                <div key={p.num} className="about-pillar-card">
                  <span className="about-pillar-num">{`${p.num} // PILLAR`}</span>
                  <h3 className="about-pillar-title">{p.title}</h3>
                  <p className="about-pillar-desc">{p.desc}</p>
                </div>
              ))}
            </div>
          </section>

          {/* ── 4. Workshop Assembly Process ── */}
          <section className="about-workshop-section">
            <span className="about-section-tag">[ PUNE WORKSHOP PROTOCOL // MON–SAT 10 AM – 8 PM IST ]</span>
            <h2 className="about-workshop-title">HOW WE ASSEMBLE YOUR SETUP</h2>
            <p className="about-workshop-sub">
              Our Pune, Maharashtra workshop is staffed by competitive club players (+91 72498 21567 · &lt;20 min
              WhatsApp SLA) who share live hologram &amp; assembly photo proof before dispatch.
            </p>

            <div className="about-workshop-steps">
              {WORKSHOP_STEPS.map((s) => (
                <div key={s.num} className="about-step-item">
                  <span className="about-step-num">{s.num}</span>
                  <h3 className="about-step-title">{s.title}</h3>
                  <p className="about-step-desc">{s.desc}</p>
                </div>
              ))}
            </div>
          </section>

          {/* ── 4B. Academies, Schools & Club Bulk Inquiry ── */}
          <section className="about-workshop-section" id="academy-bulk-inquiry">
            <span className="about-section-tag">[ INSTITUTIONAL &amp; TEAM SUPPLY ]</span>
            <h2 className="about-workshop-title">ACADEMIES, SCHOOLS &amp; CLUB BULK INQUIRY</h2>
            <p className="about-workshop-sub">
              Running a coaching center, school sports program, or district club? Unlock institutional MOQ slabs,
              GSTIN tax invoicing, and complimentary workshop assembly across Butterfly, Nittaku, Donic, Tibhar, and Looop.
            </p>

            <div className="about-workshop-steps" style={{ marginBottom: '32px' }}>
              {BULK_PERKS.map((perk) => (
                <div key={perk.tag} className="about-step-item">
                  <span className="about-step-num">{perk.tag}</span>
                  <h3 className="about-step-title">{perk.title}</h3>
                  <p className="about-step-desc">{perk.desc}</p>
                </div>
              ))}
            </div>

            <div className="about-cta-btns" style={{ justifyContent: 'flex-start' }}>
              <a
                href={BULK_WA_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="about-btn-primary"
                id="about-bulk-quote-btn"
              >
                REQUEST BULK QUOTE ON WHATSAPP →
              </a>
              <a
                href="tel:+917249821567"
                className="about-btn-outline"
              >
                CALL WORKSHOP: +91 72498 21567
              </a>
            </div>
          </section>

          {/* ── 4C. Quick Facts FAQ Accordion ── */}
          <section className="about-workshop-section" id="quick-facts" aria-labelledby="quick-facts-heading">
            <span className="about-section-tag">[ QUICK FACTS // BRAND &amp; WORKSHOP FAQ ]</span>
            <h2 className="about-workshop-title" id="quick-facts-heading">
              QUICK FACTS
            </h2>
            <p className="about-workshop-sub">
              Essential answers on TableTrex (tabletrex.in) authenticity, wholesale-direct Indian MRP pricing, and Pune VOC-free racket assembly.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {ABOUT_FAQS.map((faq, idx) => {
                const isOpen = openFaqId === faq.id;
                const panelId = `faq-panel-${faq.id}`;
                return (
                  <div
                    key={faq.id}
                    style={{
                      border: `1px solid ${isOpen ? 'rgba(255, 90, 31, 0.55)' : 'rgba(232, 224, 208, 0.14)'}`,
                      borderRadius: '8px',
                      background: isOpen ? 'rgba(255, 90, 31, 0.04)' : 'rgba(255, 255, 255, 0.015)',
                      transition: 'border-color 0.2s ease, background 0.2s ease',
                    }}
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpenFaqId(isOpen ? '' : faq.id)}
                      style={{
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '16px',
                        padding: '18px 20px',
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--cream, #E8E0D0)',
                        textAlign: 'left',
                        cursor: 'pointer',
                        fontSize: '1rem',
                        fontWeight: 600,
                      }}
                    >
                      <span style={{ display: 'flex', alignItems: 'baseline', gap: '12px' }}>
                        <span
                          style={{
                            fontFamily: 'var(--font-mono, monospace)',
                            fontSize: '0.75rem',
                            color: 'var(--orange, #FF5A1F)',
                            flexShrink: 0,
                          }}
                        >
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span>{faq.question}</span>
                      </span>
                      <span
                        aria-hidden="true"
                        style={{
                          fontFamily: 'var(--font-mono, monospace)',
                          fontSize: '1.1rem',
                          color: 'var(--orange, #FF5A1F)',
                          flexShrink: 0,
                        }}
                      >
                        {isOpen ? '−' : '+'}
                      </span>
                    </button>
                    <div
                      id={panelId}
                      hidden={!isOpen}
                      style={{
                        padding: '0 20px 18px 50px',
                        fontSize: '0.92rem',
                        lineHeight: 1.65,
                        color: 'rgba(232, 224, 208, 0.75)',
                      }}
                    >
                      {faq.answer}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* ── 5. Final CTA ── */}
          <section className="about-cta-section">
            <span className="about-section-tag">[ ELEVATE YOUR PLAY ]</span>
            <h2 className="about-cta-title">
              READY TO UPGRADE YOUR <span>GAME?</span>
            </h2>
            <p className="about-cta-sub">
              Browse our 461+ pro SKUs across 21 global brands including Butterfly, Nittaku, Donic, Tibhar, Yasaka, Victas, Andro, Stiga, XIOM & DHS, or message our Pune
              workshop directly for setup advice.
            </p>
            <div className="about-cta-btns">
              <Link href="/products" className="about-btn-primary">
                EXPLORE STORE CATALOG →
              </Link>
              <Link href="/blog" className="about-btn-outline">
                READ PRO JOURNAL &amp; GUIDES
              </Link>
              <a
                href={CONSULT_WA_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="about-btn-outline"
                style={{ borderColor: 'rgba(37, 211, 102, 0.4)', color: '#25D366' }}
              >
                WHATSAPP CONSULTATION
              </a>
            </div>
          </section>
        </div>
      </main>

      <Footer />
    </>
  );
}

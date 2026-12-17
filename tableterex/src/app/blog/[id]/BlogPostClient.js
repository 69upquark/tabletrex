'use client';

import { useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import TornDivider from '@/components/TornDivider';
import LeadCaptureBox from '@/components/LeadCaptureBox';
import {
  BLOG_POSTS,
  getBlogPostById,
  getRelatedBlogPosts,
} from '@/data/blogPosts';
import { ALL_PRODUCTS } from '@/data/allProducts';
import { SEO_COLLECTIONS } from '@/data/collections';
import {
  addProductToCart,
  openStoreDrawer,
  usePersistentCart,
} from '@/utils/storeStorage';
import {
  calcDiscountPercent,
  formatINR,
  inferMrpFromSale,
} from '@/utils/pricing';
import { WHATSAPP_PHONE } from '@/utils/whatsapp';
import { trackEvent } from '@/utils/analytics';
import './blog-post.css';

const COLLECTION_PILL_LABELS = {
  'table-tennis-rackets-best-price-india': 'Pre-Assembled Rackets',
  'table-tennis-rubbers-india': 'Pro Rubbers India',
  'table-tennis-blades-india': 'All-Wood & Carbon Blades',
  'table-tennis-balls-3-star-india': 'ITTF 3-Star Balls',
  'butterfly-table-tennis-india': 'Butterfly Equipment India',
  'donic-table-tennis-india': 'Donic Equipment India',
  'nittaku-table-tennis-india': 'Nittaku Equipment India',
  'tibhar-table-tennis-india': 'Tibhar Equipment India',
  'table-tennis-rackets-under-2000-india': 'Rackets Under ₹2,000',
};

export default function BlogPostClient({ postId }) {
  const post = getBlogPostById(postId) || BLOG_POSTS[0];
  const [, setCart] = usePersistentCart();

  const featuredProducts = Array.isArray(post.relatedProductIds)
    ? post.relatedProductIds
        .map((id) => ALL_PRODUCTS.find((p) => p.id === id))
        .filter(Boolean)
    : [];

  const relatedCollections = Array.isArray(post.relatedCollections)
    ? post.relatedCollections
        .map((slug) => SEO_COLLECTIONS.find((c) => c.slug === slug))
        .filter(Boolean)
    : [];

  const relatedPosts = getRelatedBlogPosts(post.id, 3);

  const tableSectionIdx = Array.isArray(post.content)
    ? post.content.findIndex((sec) => Boolean(sec.table))
    : -1;
  const midBannerAfterIdx =
    tableSectionIdx >= 0
      ? tableSectionIdx
      : Math.min(1, Math.max(0, (post.content?.length || 1) - 1));

  const [openFaq, setOpenFaq] = useState(0);
  const [copied, setCopied] = useState(false);
  const [justAddedId, setJustAddedId] = useState('');

  const toggleFaq = (index) => {
    setOpenFaq(openFaq === index ? -1 : index);
  };

  const handleCopy = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard?.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  const handleAddToBag = (prod) => {
    setCart((prev) => addProductToCart(prev, prod, 1));
    trackEvent('add_to_cart', {
      currency: 'INR',
      value: Number(prod.numericPrice) || 0,
      items: [
        {
          item_id: prod.id,
          item_name: prod.name,
          item_brand: prod.brand,
          item_category: prod.category,
          price: Number(prod.numericPrice) || 0,
          quantity: 1,
        },
      ],
    });
    setJustAddedId(prod.id);
    setTimeout(() => {
      setJustAddedId((curr) => (curr === prod.id ? '' : curr));
    }, 1800);
    openStoreDrawer('cart');
  };

  const expertConsultUrl = `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(
    `Hi TableTrex! I am reading "${post.title}" and would like expert advice on choosing the right blade/rubber setup.`
  )}`;

  const shareWhatsappUrl = `https://wa.me/?text=${encodeURIComponent(
    `Read this table tennis guide on TableTrex: ${post.title} — https://tabletrex.in/blog/${post.id}`
  )}`;

  return (
    <>
      <Navbar solid />

      <main className="bp-page">
        <div className="bp-container">
          {/* ── 1. Breadcrumb Bar ── */}
          <nav className="bp-breadcrumb" aria-label="Breadcrumb">
            <Link href="/blog" className="bp-back-link">
              ← TableTrex Blog
            </Link>
            <span className="bp-sep">/</span>
            <span>{post.category}</span>
            <span className="bp-sep">/</span>
            <span style={{ color: '#111110', opacity: 0.72 }}>
              {post.title.slice(0, 36)}...
            </span>
          </nav>

          {/* ── 2. Blog Header ── */}
          <header className="bp-header">
            <div className="bp-meta-row">
              <span className="bp-category-badge">{post.category}</span>
              <span>•</span>
              <span>{post.publishDate}</span>
              <span>•</span>
              <span>{post.readTime}</span>
            </div>

            <h1 className="bp-title">{post.title}</h1>

            {/* Author and Share Strip */}
            <div className="bp-author-strip">
              <div className="bp-author-left">
                <div className="bp-author-avatar">TT</div>
                <div>
                  <div className="bp-author-name">{post.author}</div>
                  <div className="bp-author-role">{post.authorRole}</div>
                </div>
              </div>

              <div className="bp-share-group">
                <button type="button" className="bp-share-btn" onClick={handleCopy}>
                  {copied ? '✓ Link Copied' : '⎘ Copy Link'}
                </button>
                <a
                  href={shareWhatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bp-share-btn"
                  style={{ color: '#146c38' }}
                >
                  Share on WhatsApp
                </a>
              </div>
            </div>
          </header>

          {/* ── 3. Banner of the Blog Image ── */}
          <div className="bp-banner">
            <img src={post.image} alt={post.title} className="bp-banner-img" />
          </div>

          {/* ── 4. Blog Content Below the Banner ── */}
          <article className="bp-content">
            {/* Excerpt Lead */}
            <p className="bp-excerpt-lead">{post.excerpt}</p>

            {/* Key Technical Takeaways Box */}
            {post.takeaways && post.takeaways.length > 0 && (
              <aside className="bp-takeaways" aria-label="Key Technical Takeaways">
                <h2 className="bp-takeaways-heading">
                  <span>⚡</span> Key Technical Takeaways
                </h2>
                <ul className="bp-takeaways-list">
                  {post.takeaways.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </aside>
            )}

            {/* Formatted Sections + Mid-Article Expert Consultation Banner */}
            {post.content.map((sec, i) => (
              <div key={i}>
                <section className="bp-section">
                  <h2 className="bp-section-heading">{sec.heading}</h2>
                  {sec.text && <p className="bp-section-text">{sec.text}</p>}

                  {sec.table && (
                    <div className="bp-table-wrap">
                      <table className="bp-table">
                        <thead>
                          <tr>
                            {sec.table.headers.map((h, hi) => (
                              <th key={hi}>{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {sec.table.rows.map((row, ri) => (
                            <tr key={ri}>
                              {row.map((cell, ci) => (
                                <td key={ci}>{cell}</td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>

                {i === midBannerAfterIdx && (
                  <aside
                    aria-label="WhatsApp Expert Consultation and Custom Bat Builder"
                    style={{
                      background: '#111110',
                      color: '#ffffff',
                      border: '1.5px solid rgba(201, 86, 30, 0.45)',
                      borderLeft: '5px solid var(--orange, #c9561e)',
                      padding: '24px 26px',
                      margin: '36px 0 40px',
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '18px',
                    }}
                  >
                    <div style={{ flex: '1 1 320px' }}>
                      <div
                        style={{
                          fontFamily: 'var(--font-mono, monospace)',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          letterSpacing: '0.12em',
                          textTransform: 'uppercase',
                          color: '#ff8a50',
                          marginBottom: '6px',
                        }}
                      >
                        TABLETREX PRO DESK · FREE ASSEMBLY &amp; SHIPPING
                      </div>
                      <h3
                        style={{
                          margin: '0 0 6px 0',
                          fontSize: '1.22rem',
                          fontWeight: 800,
                          color: '#ffffff',
                          lineHeight: 1.3,
                        }}
                      >
                        Want a Setup Tailored to Your Stroke &amp; Budget?
                      </h3>
                      <p
                        style={{
                          margin: 0,
                          fontSize: '0.9rem',
                          lineHeight: 1.55,
                          color: 'rgba(255, 255, 255, 0.78)',
                        }}
                      >
                        Consult our Pune gear specialists on WhatsApp or assemble your blade &amp;
                        rubbers in our Custom Bat Builder with free VOC-free gluing and Free Insured
                        Pan-India Express Shipping.
                      </p>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '10px',
                        alignItems: 'center',
                      }}
                    >
                      <a
                        href={expertConsultUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          trackEvent('contact', { method: 'blog_mid_whatsapp' })
                        }
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '11px 18px',
                          background: '#25D366',
                          color: '#111110',
                          fontFamily: 'var(--font-mono, monospace)',
                          fontSize: '0.76rem',
                          fontWeight: 800,
                          letterSpacing: '0.08em',
                          textTransform: 'uppercase',
                          textDecoration: 'none',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        WhatsApp Expert →
                      </a>
                      <Link
                        href="/builder"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '11px 18px',
                          background: 'var(--orange, #c9561e)',
                          color: '#ffffff',
                          fontFamily: 'var(--font-mono, monospace)',
                          fontSize: '0.76rem',
                          fontWeight: 800,
                          letterSpacing: '0.08em',
                          textTransform: 'uppercase',
                          textDecoration: 'none',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        Custom Bat Builder →
                      </Link>
                    </div>
                  </aside>
                )}
              </div>
            ))}

            {/* Featured Products Mentioned in This Guide */}
            {featuredProducts.length > 0 && (
              <section className="bp-section" aria-label="Gear Mentioned in This Guide">
                <h2 className="bp-section-heading">Featured Gear in This Guide</h2>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(265px, 1fr))',
                    gap: '16px',
                    marginTop: '14px',
                  }}
                >
                  {featuredProducts.map((prod) => {
                    const salePrice = Number(prod.numericPrice) || 0;
                    const mrpPrice = inferMrpFromSale(salePrice, prod.mrpPrice);
                    const discountPct =
                      Number(prod.discountPercent) ||
                      calcDiscountPercent(mrpPrice, salePrice);
                    const saleLabel = prod.price || formatINR(salePrice, true);
                    const mrpLabel =
                      prod.mrp ||
                      (mrpPrice > salePrice ? formatINR(mrpPrice, true) : '');
                    const isAdded = justAddedId === prod.id;

                    return (
                      <div
                        key={prod.id}
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          gap: '12px',
                          padding: '14px',
                          background: '#ffffff',
                          border: '1.5px solid rgba(17, 17, 16, 0.14)',
                          color: '#111110',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <Link
                            href={`/products/${prod.id}`}
                            style={{ flexShrink: 0, display: 'block' }}
                          >
                            <img
                              src={prod.image}
                              alt={prod.name}
                              loading="lazy"
                              style={{
                                width: '68px',
                                height: '68px',
                                objectFit: 'contain',
                                background: '#f5f0e6',
                                border: '1px solid rgba(17, 17, 16, 0.08)',
                                padding: '4px',
                              }}
                            />
                          </Link>

                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: '6px',
                                marginBottom: '4px',
                              }}
                            >
                              <span
                                style={{
                                  fontSize: '0.7rem',
                                  opacity: 0.68,
                                  fontWeight: 700,
                                  fontFamily: 'var(--font-mono, monospace)',
                                  textTransform: 'uppercase',
                                }}
                              >
                                {prod.brand} · {prod.category}
                              </span>
                              {discountPct > 0 && (
                                <span
                                  style={{
                                    background: 'rgba(201, 86, 30, 0.12)',
                                    color: 'var(--orange, #c9561e)',
                                    border: '1px solid rgba(201, 86, 30, 0.3)',
                                    fontFamily: 'var(--font-mono, monospace)',
                                    fontSize: '0.68rem',
                                    fontWeight: 800,
                                    padding: '2px 6px',
                                    whiteSpace: 'nowrap',
                                  }}
                                >
                                  {discountPct}% OFF
                                </span>
                              )}
                            </div>

                            <Link
                              href={`/products/${prod.id}`}
                              style={{
                                display: 'block',
                                fontSize: '0.94rem',
                                fontWeight: 700,
                                lineHeight: 1.28,
                                color: '#111110',
                                textDecoration: 'none',
                              }}
                            >
                              {prod.name}
                            </Link>

                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'baseline',
                                flexWrap: 'wrap',
                                gap: '8px',
                                marginTop: '6px',
                              }}
                            >
                              <span
                                style={{
                                  fontSize: '0.96rem',
                                  fontWeight: 800,
                                  color: 'var(--orange, #c9561e)',
                                }}
                              >
                                {saleLabel}
                              </span>
                              {mrpLabel && mrpPrice > salePrice && (
                                <span
                                  style={{
                                    fontSize: '0.78rem',
                                    color: '#7A7466',
                                    textDecoration: 'line-through',
                                  }}
                                >
                                  {mrpLabel}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div
                          style={{
                            display: 'grid',
                            gridTemplateColumns: '1fr 1fr',
                            gap: '8px',
                            paddingTop: '10px',
                            borderTop: '1px dashed rgba(17, 17, 16, 0.12)',
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => handleAddToBag(prod)}
                            style={{
                              padding: '9px 10px',
                              background: isAdded ? '#146c38' : '#111110',
                              color: '#ffffff',
                              border: 'none',
                              fontFamily: 'var(--font-mono, monospace)',
                              fontSize: '0.74rem',
                              fontWeight: 700,
                              letterSpacing: '0.05em',
                              textTransform: 'uppercase',
                              cursor: 'pointer',
                            }}
                          >
                            {isAdded ? '✓ Added!' : 'Add to Bag'}
                          </button>
                          <Link
                            href={`/products/${prod.id}`}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              padding: '9px 10px',
                              background: '#fbf9f4',
                              color: '#111110',
                              border: '1px solid rgba(17, 17, 16, 0.22)',
                              fontFamily: 'var(--font-mono, monospace)',
                              fontSize: '0.74rem',
                              fontWeight: 700,
                              letterSpacing: '0.04em',
                              textTransform: 'uppercase',
                              textDecoration: 'none',
                            }}
                          >
                            View Product →
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Clickable Related Collections Pills */}
            {relatedCollections.length > 0 && (
              <section
                className="bp-section"
                aria-label="Shop Related Collections"
                style={{
                  padding: '20px 22px',
                  background: '#ffffff',
                  border: '1.5px solid rgba(17, 17, 16, 0.14)',
                }}
              >
                <h2
                  style={{
                    margin: '0 0 12px 0',
                    fontFamily: 'var(--font-mono, monospace)',
                    fontSize: '0.82rem',
                    fontWeight: 800,
                    letterSpacing: '0.1em',
                    textTransform: 'uppercase',
                    color: '#111110',
                  }}
                >
                  Shop Related Collections
                </h2>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                  {relatedCollections.map((col) => (
                    <Link
                      key={col.slug}
                      href={`/collections/${col.slug}`}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '9px 14px',
                        background: '#f5f0e6',
                        color: '#111110',
                        border: '1px solid rgba(17, 17, 16, 0.2)',
                        fontSize: '0.82rem',
                        fontWeight: 700,
                        textDecoration: 'none',
                      }}
                    >
                      <span>{COLLECTION_PILL_LABELS[col.slug] || col.h1}</span>
                      <span style={{ color: 'var(--orange, #c9561e)' }}>→</span>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* Related Gear Callout */}
            <div className="bp-gear-cta">
              <div>
                <h2 className="bp-gear-title">Upgrade Your Matchday Setup</h2>
                <p className="bp-gear-desc">
                  Explore tournament-grade blades, high-tension rubbers, and custom assembled rackets
                  with Free Insured Pan-India Express Shipping.
                </p>
              </div>
              <Link href="/products" className="bp-gear-btn">
                Browse Equipment Catalog →
              </Link>
            </div>

            <div style={{ marginTop: '32px' }}>
              <LeadCaptureBox variant="light" contextTitle={post.title} />
            </div>
          </article>

          {/* ── 5. FAQs in the End of Blog Content ── */}
          {post.faqs && post.faqs.length > 0 && (
            <section className="bp-faqs-section" aria-label="Frequently Asked Questions">
              <div className="bp-faqs-header">
                <span className="bp-faqs-tag">[ QUESTIONS &amp; ANSWERS ]</span>
                <h2 className="bp-faqs-title">Frequently Asked Questions</h2>
                <p className="bp-faqs-desc">
                  Everything you need to know about gear compatibility, maintenance, and technical rules.
                </p>
              </div>

              <div className="bp-faqs-list">
                {post.faqs.map((faq, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div
                      key={idx}
                      className={`bp-faq-item ${isOpen ? 'open' : ''}`}
                    >
                      <button
                        type="button"
                        className="bp-faq-question-btn"
                        onClick={() => toggleFaq(idx)}
                        aria-expanded={isOpen}
                      >
                        <span>{faq.question}</span>
                        <span className="bp-faq-icon" aria-hidden="true">
                          +
                        </span>
                      </button>
                      <div className="bp-faq-answer" hidden={!isOpen}>
                        <p style={{ margin: 0 }}>{faq.answer}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* ── 6. Related Guides for Internal SEO Circulation ── */}
          {relatedPosts.length > 0 && (
            <section
              className="bp-faqs-section"
              aria-label="Related Equipment Guides"
              style={{ paddingBottom: '24px' }}
            >
              <div className="bp-faqs-header" style={{ marginBottom: '24px' }}>
                <span className="bp-faqs-tag">[ KEEP READING ]</span>
                <h2 className="bp-faqs-title">Related Equipment Guides</h2>
                <p className="bp-faqs-desc">
                  Compare more TableTrex lab tests, blade reviews, and India price guides.
                </p>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                  gap: '20px',
                }}
              >
                {relatedPosts.map((rel) => (
                  <Link
                    key={rel.id}
                    href={`/blog/${rel.id}`}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      background: '#ffffff',
                      border: '1.5px solid rgba(17, 17, 16, 0.14)',
                      textDecoration: 'none',
                      color: '#111110',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: '100%',
                        aspectRatio: '16 / 10',
                        background: '#dcd4c3',
                        borderBottom: '1px solid rgba(17, 17, 16, 0.12)',
                        overflow: 'hidden',
                      }}
                    >
                      <img
                        src={rel.image}
                        alt={rel.title}
                        loading="lazy"
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          display: 'block',
                        }}
                      />
                    </div>
                    <div
                      style={{
                        padding: '16px',
                        display: 'flex',
                        flexDirection: 'column',
                        flex: 1,
                        justifyContent: 'space-between',
                        gap: '10px',
                      }}
                    >
                      <div>
                        <div
                          style={{
                            fontFamily: 'var(--font-mono, monospace)',
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            color: 'var(--orange, #c9561e)',
                            letterSpacing: '0.06em',
                            textTransform: 'uppercase',
                            marginBottom: '6px',
                          }}
                        >
                          {rel.category} · {rel.readTime}
                        </div>
                        <h3
                          style={{
                            margin: '0 0 8px 0',
                            fontSize: '1.04rem',
                            fontWeight: 700,
                            lineHeight: 1.35,
                            color: '#111110',
                          }}
                        >
                          {rel.title}
                        </h3>
                        <p
                          style={{
                            margin: 0,
                            fontSize: '0.86rem',
                            lineHeight: 1.55,
                            color: '#555044',
                          }}
                        >
                          {rel.excerpt}
                        </p>
                      </div>
                      <span
                        style={{
                          fontFamily: 'var(--font-mono, monospace)',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          color: 'var(--orange, #c9561e)',
                          textTransform: 'uppercase',
                        }}
                      >
                        Read Guide →
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>

      {/* ── Seamless Organic Hand-Torn Transition: Cream #e7dfcf → Dark Footer ── */}
      <div
        style={{
          background: 'var(--black, #111110)',
          marginTop: '-3px',
          marginBottom: '-1px',
          lineHeight: 0,
          position: 'relative',
          zIndex: 5,
          overflow: 'hidden',
        }}
        aria-hidden="true"
      >
        <TornDivider variant="top" fill="#e7dfcf" height={70} variantIndex={1} />
      </div>

      <Footer />
    </>
  );
}

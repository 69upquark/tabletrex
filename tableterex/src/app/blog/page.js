'use client';

import { useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import BlogHero from '@/components/BlogHero';
import TornDivider from '@/components/TornDivider';
import { BLOG_POSTS, BLOG_CATEGORIES } from '@/data/blogPosts';
import { WHATSAPP_PHONE } from '@/utils/whatsapp';
import { trackEvent } from '@/utils/analytics';
import './blog.css';

const NEWSLETTER_KEY = 'tabletrex_newsletter_v1';

export default function BlogPage() {
  const [activeCategory, setActiveCategory] = useState('ALL ARTICLES');
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [subscribed, setSubscribed] = useState(false);

  const featuredPost = BLOG_POSTS.find((p) => p.featured) || BLOG_POSTS[0];
  const gridPosts =
    activeCategory === 'ALL ARTICLES'
      ? BLOG_POSTS
      : BLOG_POSTS.filter((p) => p.category === activeCategory);

  const vipWhatsappUrl = `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(
    'Hi TableTrex! Please add me to your VIP WhatsApp list for weekly equipment drops, lab reviews, and India deals.'
  )}`;

  const conciergeWhatsappUrl = `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(
    'Hi TableTrex! I was reading your Equipment Lab guides and would like help choosing the right table tennis setup.'
  )}`;

  const getCategoryCount = (category) =>
    category === 'ALL ARTICLES'
      ? BLOG_POSTS.length
      : BLOG_POSTS.filter((p) => p.category === category).length;

  const handleSubscribe = async (e) => {
    e.preventDefault();
    const trimmed = email.trim();
    const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);

    if (!isValidEmail) {
      setEmailError('Please enter a valid email address.');
      return;
    }

    setEmailError('');
    setSubmitting(true);

    if (typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem(NEWSLETTER_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        const list = Array.isArray(parsed) ? parsed : [];
        const normalized = trimmed.toLowerCase();
        if (!list.some((item) => String(item?.email || '').toLowerCase() === normalized)) {
          list.push({
            email: trimmed,
            source: 'blog_newsletter',
            subscribedAt: new Date().toISOString(),
          });
          window.localStorage.setItem(NEWSLETTER_KEY, JSON.stringify(list));
        }
      } catch {
        // Ignore storage quota / private-mode errors
      }
    }

    const endpoint = process.env.NEXT_PUBLIC_LEAD_ENDPOINT;
    if (endpoint) {
      try {
        await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: trimmed,
            source: 'blog_newsletter',
            page:
              typeof window !== 'undefined'
                ? window.location.href
                : 'https://tabletrex.in/blog',
            timestamp: new Date().toISOString(),
          }),
        });
      } catch {
        // Non-blocking fallback so local save & WhatsApp CTA stay available
      }
    }

    trackEvent('generate_lead', { method: 'blog_newsletter' });
    setSubscribed(true);
    setEmail('');
    setSubmitting(false);
  };

  return (
    <>
      <Navbar />

      {/* ── 1. Full Cover Hero Banner ── */}
      <BlogHero
        featuredPostId={featuredPost?.id}
        onSelectCategory={(cat) => setActiveCategory(cat || 'ALL ARTICLES')}
      />

      {/* ── Seamless Organic Hand-Torn Paper Transition: Dark Banner → Cream #e7dfcf Page ── */}
      <div
        style={{
          background: '#e7dfcf',
          marginTop: '-4px',
          marginBottom: '-1px',
          lineHeight: 0,
          position: 'relative',
          zIndex: 5,
          overflow: 'hidden',
        }}
        aria-hidden="true"
      >
        <TornDivider
          variant="top"
          fill="#111110"
          height={75}
          variantIndex={0}
          fiberColor="transparent"
        />
      </div>

      {/* ── 2. Whole Blog Page in Cream #e7dfcf Theme ── */}
      <main className="nr-page">
        <div className="nr-ambient-glow" aria-hidden="true" />

        <div className="nr-container">
          {/* Middle Section: Newsletter + Actionable Store Channels on Cream */}
          <section className="nr-mid-section" aria-label="Newsletter and Store Concierge">
            <div className="nr-newsletter-box">
              <h2 className="nr-newsletter-title">
                Subscribe to our dispatch for weekly equipment insights
              </h2>
              {subscribed ? (
                <div
                  role="status"
                  style={{
                    color: '#111110',
                    background: 'rgba(201, 86, 30, 0.1)',
                    border: '1px solid rgba(201, 86, 30, 0.35)',
                    padding: '12px 16px',
                    fontSize: '0.9rem',
                    fontWeight: 700,
                    maxWidth: '480px',
                  }}
                >
                  <span style={{ color: 'var(--orange, #c9561e)' }}>
                    ✓ You are subscribed to TableTrex technical field reports!
                  </span>
                </div>
              ) : (
                <form className="nr-newsletter-form" onSubmit={handleSubscribe} noValidate>
                  <input
                    type="email"
                    className="nr-newsletter-input"
                    placeholder="Enter your email address"
                    aria-label="Email address for TableTrex equipment dispatch"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (emailError) setEmailError('');
                    }}
                    required
                  />
                  <button
                    type="submit"
                    className="nr-newsletter-btn"
                    disabled={submitting}
                  >
                    {submitting ? 'Saving...' : 'Subscribe Free'}
                  </button>
                </form>
              )}

              {emailError && (
                <p
                  role="alert"
                  style={{
                    margin: 0,
                    color: '#b42318',
                    fontSize: '0.84rem',
                    fontWeight: 700,
                  }}
                >
                  {emailError}
                </p>
              )}

              <div>
                <a
                  href={vipWhatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    trackEvent('contact', { method: 'blog_vip_whatsapp' })
                  }
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: '0.86rem',
                    fontWeight: 700,
                    color: '#146c38',
                    textDecoration: 'none',
                  }}
                >
                  Get VIP Deals on WhatsApp →
                </a>
              </div>
            </div>

            <div className="nr-social-box">
              <h2 className="nr-social-title">Shop &amp; Expert Concierge</h2>
              <p className="nr-social-sub">
                Get instant setup advice, build a custom bat with free VOC-free gluing, or browse our Indian online table tennis shop.
              </p>
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '10px',
                }}
              >
                <a
                  href={conciergeWhatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    trackEvent('contact', { method: 'blog_whatsapp_concierge' })
                  }
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '9px 14px',
                    background: '#111110',
                    color: '#ffffff',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    textDecoration: 'none',
                    border: '1.5px solid #111110',
                  }}
                >
                  WhatsApp Expert Concierge ↗
                </a>
                <Link
                  href="/builder"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    padding: '9px 14px',
                    background: 'var(--orange, #c9561e)',
                    color: '#ffffff',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    textDecoration: 'none',
                    border: '1.5px solid var(--orange, #c9561e)',
                  }}
                >
                  Custom Bat Builder →
                </Link>
                <Link
                  href="/products"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    padding: '9px 14px',
                    background: '#ffffff',
                    color: '#111110',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    textDecoration: 'none',
                    border: '1.5px solid rgba(17, 17, 16, 0.22)',
                  }}
                >
                  All 461+ Products
                </Link>
                <Link
                  href="/collections/table-tennis-rackets-under-2000-india"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    padding: '9px 14px',
                    background: '#ffffff',
                    color: '#111110',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    textDecoration: 'none',
                    border: '1.5px solid rgba(17, 17, 16, 0.22)',
                  }}
                >
                  Under ₹2,000 Collection
                </Link>
              </div>
            </div>
          </section>

          {/* Interactive Category Filter Tabs */}
          <div
            id="blog-filters"
            role="tablist"
            aria-label="Filter articles by category"
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '14px',
              marginBottom: '36px',
              scrollMarginTop: '96px',
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {BLOG_CATEGORIES.map((category) => {
                const isActive = activeCategory === category;
                const count = getCategoryCount(category);
                return (
                  <button
                    key={category}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveCategory(category)}
                    style={{
                      padding: '9px 16px',
                      fontFamily: 'var(--font-mono, monospace)',
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      letterSpacing: '0.08em',
                      textTransform: 'uppercase',
                      cursor: 'pointer',
                      border: isActive
                        ? '1.5px solid var(--orange, #c9561e)'
                        : '1.5px solid rgba(17, 17, 16, 0.2)',
                      background: isActive ? 'var(--orange, #c9561e)' : '#ffffff',
                      color: isActive ? '#ffffff' : '#111110',
                      transition: 'all 0.2s ease',
                    }}
                  >
                    {category === 'ALL ARTICLES' ? `ALL (${count})` : `${category} (${count})`}
                  </button>
                );
              })}
            </div>

            <span
              style={{
                fontFamily: 'var(--font-mono, monospace)',
                fontSize: '0.76rem',
                fontWeight: 700,
                color: '#555044',
                letterSpacing: '0.06em',
              }}
            >
              SHOWING {gridPosts.length} OF {BLOG_POSTS.length} GUIDES
            </span>
          </div>

          {/* 3-Column Cards Grid */}
          <section className="nr-cards-grid" id="articles-grid" aria-label="Equipment Articles">
            {gridPosts.map((post) => (
              <Link
                key={post.id}
                href={`/blog/${post.id}`}
                className="nr-card"
                id={`blog-card-${post.id}`}
              >
                <div className="nr-card-media">
                  <img
                    src={post.image}
                    alt={post.title}
                    className="nr-card-img"
                    loading="lazy"
                  />
                </div>
                <div className="nr-card-body">
                  <div className="nr-card-meta">
                    <span>{post.category}</span>
                    <span className="nr-card-meta-dot">•</span>
                    <span>{post.publishDate}</span>
                  </div>
                  <h2 className="nr-card-title">{post.title}</h2>
                  <p className="nr-card-excerpt">{post.excerpt}</p>
                </div>
              </Link>
            ))}
          </section>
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

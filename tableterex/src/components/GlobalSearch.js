'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { ALL_PRODUCTS } from '@/data/allProducts';
import { BLOG_POSTS } from '@/data/blogPosts';
import { SEO_COLLECTIONS } from '@/data/collections';
import { searchProducts } from '@/utils/productSearch';
import { WHATSAPP_PHONE } from '@/utils/whatsapp';

const QUICK_PICKS = [
  'Timo Boll ALC',
  'Dignics 09C',
  'Fastarc G-1',
  'Evolution MX-P',
  '3-Star Balls',
];

export default function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(true);
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
      setTimeout(() => inputRef.current?.focus(), 40);
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  const trimmed = query.trim().toLowerCase();

  const results = useMemo(() => {
    if (!trimmed) {
      return {
        products: ALL_PRODUCTS.slice(0, 8),
        totalProducts: ALL_PRODUCTS.length,
        collections: SEO_COLLECTIONS.slice(0, 4),
        blogs: BLOG_POSTS.slice(0, 3),
      };
    }

    const words = trimmed.split(/\s+/).filter(Boolean);

    const matchText = (text) => {
      const lower = (text || '').toLowerCase();
      return words.every((w) => lower.includes(w));
    };

    const matchedProducts = searchProducts(ALL_PRODUCTS, query);
    const products = matchedProducts.slice(0, 12);

    const collections = SEO_COLLECTIONS.filter((c) =>
      matchText(`${c.title} ${c.h1} ${(c.keywords || []).join(' ')}`)
    ).slice(0, 4);

    const blogs = BLOG_POSTS.filter((b) =>
      matchText(`${b.title} ${b.category} ${(b.tags || []).join(' ')}`)
    ).slice(0, 4);

    return {
      products,
      totalProducts: matchedProducts.length,
      collections,
      blogs,
    };
  }, [trimmed, query]);

  const cleanQuery = query.trim();
  const whatsappConciergeUrl = `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(
    `Hi TableTrex! I'm searching for "${cleanQuery}" on tabletrex.in. Can you help me find it or recommend an alternative?`
  )}`;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="nav-action-btn"
        aria-label="Search Products, Brands & Guides"
        title="Search Store (Ctrl+K)"
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
        <span className="nav-action-label">SEARCH</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Search TableTrex Store"
          onClick={() => setOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            background: 'rgba(10, 10, 9, 0.76)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'flex-start',
            padding: 'min(72px, 12vh) 12px 16px',
            overflowY: 'auto',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '760px',
              background: '#f5f0e6',
              color: '#111110',
              borderRadius: '16px',
              border: '1px solid rgba(17, 17, 16, 0.16)',
              boxShadow: '0 24px 60px rgba(0,0,0,0.45)',
              overflow: 'hidden',
            }}
          >
            {/* Search Input Header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '16px 18px',
                background: '#111110',
                color: '#f5f0e8',
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#e86c3a" strokeWidth="2.3" style={{ flexShrink: 0 }}>
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search rackets, rubbers, blades (e.g. Viscaria, Tenergy 05, Donic, balls)..."
                aria-label="Search products, brands, and guides"
                style={{
                  flex: 1,
                  minWidth: 0,
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  color: '#ffffff',
                  fontSize: '0.98rem',
                }}
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close search"
                style={{
                  flexShrink: 0,
                  background: 'rgba(255,255,255,0.12)',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '6px 11px',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                ESC
              </button>
            </div>

            {/* Search Results Body */}
            <div style={{ padding: '18px', maxHeight: 'min(68dvh, calc(100svh - 140px))', overflowY: 'auto' }}>
              {results.collections.length > 0 && (
                <div style={{ marginBottom: '18px' }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.08em', opacity: 0.65, marginBottom: '8px' }}>
                    {trimmed ? 'MATCHING COLLECTIONS' : 'POPULAR COLLECTIONS'}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {results.collections.map((c) => (
                      <Link
                        key={c.slug}
                        href={`/collections/${c.slug}`}
                        onClick={() => setOpen(false)}
                        style={{
                          padding: '7px 12px',
                          borderRadius: '999px',
                          background: '#ffffff',
                          border: '1px solid rgba(17,17,16,0.15)',
                          color: '#111110',
                          fontSize: '0.8rem',
                          fontWeight: 600,
                          textDecoration: 'none',
                        }}
                      >
                        {c.h1}
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              <div style={{ marginBottom: '18px' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    flexWrap: 'wrap',
                    marginBottom: '10px',
                  }}
                >
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.08em', opacity: 0.65 }}>
                    {trimmed ? `PRODUCTS (${results.totalProducts})` : 'FEATURED PRODUCTS'}
                  </div>
                  {trimmed && results.totalProducts > 0 && (
                    <Link
                      href={`/products?q=${encodeURIComponent(cleanQuery)}`}
                      onClick={() => setOpen(false)}
                      style={{
                        fontSize: '0.78rem',
                        fontWeight: 800,
                        color: '#c85a32',
                        textDecoration: 'none',
                      }}
                    >
                      View all {results.totalProducts} results in catalog →
                    </Link>
                  )}
                </div>

                {results.products.length === 0 ? (
                  <div
                    style={{
                      padding: '16px',
                      borderRadius: '12px',
                      background: '#ffffff',
                      border: '1px solid rgba(17,17,16,0.1)',
                    }}
                  >
                    <p style={{ fontSize: '0.9rem', opacity: 0.85, margin: '0 0 12px' }}>
                      No exact match for &ldquo;{query}&rdquo;. Try a popular search or browse{' '}
                      <Link href="/products" onClick={() => setOpen(false)} style={{ color: '#c85a32', fontWeight: 700 }}>
                        all {ALL_PRODUCTS.length} products →
                      </Link>
                    </p>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '14px' }}>
                      {QUICK_PICKS.map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => {
                            setQuery(chip);
                            inputRef.current?.focus();
                          }}
                          style={{
                            padding: '6px 12px',
                            borderRadius: '999px',
                            background: '#f5f0e6',
                            border: '1px solid rgba(17,17,16,0.16)',
                            color: '#111110',
                            fontSize: '0.78rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          {chip}
                        </button>
                      ))}
                    </div>

                    <a
                      href={whatsappConciergeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        maxWidth: '100%',
                        padding: '10px 16px',
                        borderRadius: '999px',
                        background: '#1b8a4b',
                        color: '#ffffff',
                        fontSize: '0.82rem',
                        fontWeight: 700,
                        textDecoration: 'none',
                        wordBreak: 'break-word',
                        whiteSpace: 'normal',
                        textAlign: 'center',
                      }}
                    >
                      <span>Ask on WhatsApp for &ldquo;{cleanQuery}&rdquo; →</span>
                    </a>
                  </div>
                ) : (
                  <>
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
                        gap: '10px',
                      }}
                    >
                      {results.products.map((p) => (
                        <Link
                          key={p.id}
                          href={`/products/${p.id}`}
                          onClick={() => setOpen(false)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '10px',
                            minWidth: 0,
                            padding: '10px',
                            borderRadius: '10px',
                            background: '#ffffff',
                            border: '1px solid rgba(17,17,16,0.1)',
                            textDecoration: 'none',
                            color: '#111110',
                          }}
                        >
                          <img
                            src={p.image}
                            alt={p.name}
                            style={{
                              width: '50px',
                              height: '50px',
                              objectFit: 'contain',
                              borderRadius: '6px',
                              background: '#f5f0e6',
                              flexShrink: 0,
                            }}
                          />
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: '0.68rem', opacity: 0.6, fontWeight: 700 }}>
                              {p.brand} · {p.category}
                            </div>
                            <div style={{ fontSize: '0.86rem', fontWeight: 700, lineHeight: 1.25 }}>
                              {p.name}
                            </div>
                            <div style={{ fontSize: '0.84rem', fontWeight: 800, color: '#c85a32', marginTop: '2px' }}>
                              {p.price}
                            </div>
                          </div>
                        </Link>
                      ))}
                    </div>

                    {trimmed && (
                      <div style={{ marginTop: '12px', textAlign: 'right' }}>
                        <Link
                          href={`/products?q=${encodeURIComponent(cleanQuery)}`}
                          onClick={() => setOpen(false)}
                          style={{
                            display: 'inline-block',
                            padding: '8px 14px',
                            borderRadius: '999px',
                            background: '#111110',
                            color: '#ffffff',
                            fontSize: '0.78rem',
                            fontWeight: 700,
                            textDecoration: 'none',
                          }}
                        >
                          View all {results.totalProducts} results in catalog →
                        </Link>
                      </div>
                    )}
                  </>
                )}
              </div>

              {results.blogs.length > 0 && (
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.08em', opacity: 0.65, marginBottom: '8px' }}>
                    {trimmed ? 'BUYING GUIDES & ARTICLES' : 'POPULAR GUIDES'}
                  </div>
                  <div style={{ display: 'grid', gap: '8px' }}>
                    {results.blogs.map((b) => (
                      <Link
                        key={b.id}
                        href={`/blog/${b.id}`}
                        onClick={() => setOpen(false)}
                        style={{
                          display: 'block',
                          padding: '10px 12px',
                          borderRadius: '8px',
                          background: 'rgba(255,255,255,0.7)',
                          border: '1px solid rgba(17,17,16,0.1)',
                          color: '#111110',
                          textDecoration: 'none',
                          fontSize: '0.85rem',
                          fontWeight: 600,
                        }}
                      >
                        <span style={{ color: '#c85a32', marginRight: '8px', fontSize: '0.72rem', fontWeight: 700 }}>
                          [{b.category}]
                        </span>
                        {b.title}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

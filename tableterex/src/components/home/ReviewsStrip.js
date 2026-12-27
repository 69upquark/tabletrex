'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

const WORKSHOP_FALLBACK_CARDS = [
  {
    id: 'ws-1',
    tag: 'WORKSHOP SETUP',
    photo: '/images/products/tt-but-065-butterfly-timoboll-alc-fl.webp',
    comment:
      'Timo Boll ALC paired with Dignics 09C and Tenergy 05 — sent with WhatsApp hologram proof and flush edge-tape gluing.',
    meta: 'Timo Boll ALC · Dignics 09C / Tenergy 05',
  },
  {
    id: 'ws-2',
    tag: 'PLAYER BUILD',
    photo: '/images/products/tt-nit-123-nittaku-fastarc-g1.webp',
    comment:
      'Fastarc G1 on Nittaku Acoustic, scale-matched and bubble-free with VOC-free latex glue before express dispatch.',
    meta: 'Nittaku Acoustic · Fastarc G1',
  },
  {
    id: 'ws-3',
    tag: 'ACADEMY ORDER',
    photo: '/images/products/tt-yin-477-yinhe-40-blade.webp',
    comment:
      'Yinhe Y40+ 3-Star ABS+ packs shipped from Pune with GST tax invoices, fresh stock, and 4–5 day courier tracking.',
    meta: 'Yinhe Y40+ 3-Star · Bulk Packs',
  },
];

export default function ReviewsStrip() {
  const [liveReviews, setLiveReviews] = useState([]);

  useEffect(() => {
    let active = true;
    fetch('/api/reviews')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.ok && Array.isArray(data.reviews) && data.reviews.length > 0) {
          setLiveReviews(data.reviews);
        }
      })
      .catch(() => {
        // Local dev / static export fallback uses verified workshop setup cards
      });
    return () => {
      active = false;
    };
  }, []);

  const hasLive = liveReviews.length > 0;

  const avgRating = hasLive
    ? (
        liveReviews.reduce((sum, r) => sum + (Number(r.rating) || 5), 0) /
        liveReviews.length
      ).toFixed(1)
    : null;

  const barRows = [5, 4, 3, 2, 1].map((star) => {
    const count = liveReviews.filter((r) => Math.round(Number(r.rating) || 5) === star).length;
    const pct = liveReviews.length ? Math.round((count / liveReviews.length) * 100) : 0;
    return { star, count: pct, display: String(count) };
  });

  const FALLBACK_CHECKS = [
    { label: 'Hologram proof', pct: 100 },
    { label: 'Assembly avail.', pct: 100 },
    { label: 'GST invoice', pct: 100 },
    { label: 'Insured shipping', pct: 100 },
  ];

  return (
    <section className="db-section db-section--bordered" id="reviews">
      <div className="db-container">
        <div className="db-section-head">
          <h2 className="db-section-title">No cap reviews</h2>
          <Link href="/review" className="db-view-all">
            Write a verified review ↗
          </Link>
        </div>

        <div className="db-reviews-grid">
          {/* Left Rating Summary */}
          <div className="db-reviews-summary">
            <div className="db-reviews-score-col">
              <div className="db-reviews-big">{hasLive ? avgRating : '100%'}</div>
              {hasLive ? (
                <div className="db-reviews-stars" aria-hidden="true">
                  ★★★★★
                </div>
              ) : (
                <div style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--orange)', letterSpacing: '0.04em' }}>
                  AUTHENTIC
                </div>
              )}
              <div className="db-reviews-count">
                {hasLive
                  ? `${liveReviews.length} verified review${liveReviews.length > 1 ? 's' : ''}`
                  : 'Order-verified only'}
              </div>
            </div>

            <div className="db-reviews-bars" aria-label={hasLive ? 'Rating breakdown' : 'Workshop guarantees'}>
              {hasLive
                ? barRows.map((row) => (
                    <div key={row.star} className="db-bar-row">
                      <span>{row.star}</span>
                      <div className="db-bar-track">
                        <div className="db-bar-fill" style={{ width: `${row.count}%` }} />
                      </div>
                      <span>{row.display}</span>
                    </div>
                  ))
                : FALLBACK_CHECKS.map((chk) => (
                    <div
                      key={chk.label}
                      className="db-bar-row"
                      style={{ gridTemplateColumns: '104px 1fr 16px' }}
                    >
                      <span style={{ whiteSpace: 'nowrap' }}>{chk.label}</span>
                      <div className="db-bar-track">
                        <div className="db-bar-fill" style={{ width: `${chk.pct}%` }} />
                      </div>
                      <span style={{ color: 'var(--orange)' }}>✓</span>
                    </div>
                  ))}
            </div>
          </div>

          {/* Right Cards */}
          <div className="db-reviews-cards">
            {hasLive
              ? liveReviews.slice(0, 3).map((rev, idx) => (
                  <article key={rev.id || idx} className="db-review-card">
                    <div className="db-review-photo">
                      <img
                        src={
                          rev.photoData ||
                          WORKSHOP_FALLBACK_CARDS[idx % WORKSHOP_FALLBACK_CARDS.length].photo
                        }
                        alt={`Verified review by ${rev.reviewerName}`}
                        loading="lazy"
                      />
                    </div>
                    <div className="db-review-body">
                      <div className="db-review-top">
                        <span className="db-review-tag">✓ Verified Buyer</span>
                        <span className="db-reviews-stars" style={{ fontSize: '0.72rem', letterSpacing: '1px' }}>
                          {'★'.repeat(Math.min(5, Math.max(1, Number(rev.rating) || 5)))}
                        </span>
                      </div>
                      <p className="db-review-text">&ldquo;{rev.comment}&rdquo;</p>
                      <div className="db-review-setup">
                        {rev.reviewerName}
                        {rev.city ? ` · ${rev.city}` : ''}
                      </div>
                    </div>
                  </article>
                ))
              : WORKSHOP_FALLBACK_CARDS.map((card) => (
                  <article key={card.id} className="db-review-card">
                    <div className="db-review-photo">
                      <img src={card.photo} alt={card.meta} loading="lazy" />
                    </div>
                    <div className="db-review-body">
                      <div className="db-review-top">
                        <span className="db-review-tag">{card.tag}</span>
                        <span style={{ fontSize: '0.68rem', color: 'var(--gray)', fontWeight: 600 }}>
                          Pune Lab
                        </span>
                      </div>
                      <p className="db-review-text">&ldquo;{card.comment}&rdquo;</p>
                      <div className="db-review-setup">{card.meta}</div>
                    </div>
                  </article>
                ))}
          </div>
        </div>
      </div>
    </section>
  );
}

'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';

function compressImageFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read photo file.'));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const maxSide = 720;
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          if (width >= height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
        if (dataUrl.length > 350000) {
          resolve(canvas.toDataURL('image/jpeg', 0.58));
        } else {
          resolve(dataUrl);
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function formatDate(ts) {
  if (!ts) return '';
  try {
    return new Date(ts).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

export default function ReviewClient() {
  const [orderRef, setOrderRef] = useState('');
  const [reviewerName, setReviewerName] = useState('');
  const [city, setCity] = useState('');
  const [productId, setProductId] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [photoData, setPhotoData] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submittedMsg, setSubmittedMsg] = useState('');
  const [orderItemsLabel, setOrderItemsLabel] = useState('');

  const [reviews, setReviews] = useState([]);
  const [loadingReviews, setLoadingReviews] = useState(true);

  const loadApprovedReviews = useCallback(async () => {
    setLoadingReviews(true);
    try {
      const res = await fetch('/api/reviews');
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.ok && Array.isArray(data.reviews)) {
        setReviews(data.reviews);
      }
    } catch {
      // keep empty
    } finally {
      setLoadingReviews(false);
    }
  }, []);

  useEffect(() => {
    loadApprovedReviews();
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const ref = (params.get('ref') || '').trim().toUpperCase();
    const pid = (params.get('product') || '').trim();
    if (pid) setProductId(pid);
    if (ref) {
      setOrderRef(ref);
      fetch(`/api/track-order?ref=${encodeURIComponent(ref)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (!d?.ok || !d?.order) return;
          if (d.order.firstName) setReviewerName(d.order.firstName);
          if (d.order.city) setCity(d.order.city);
          if (Array.isArray(d.order.items) && d.order.items.length > 0) {
            setOrderItemsLabel(d.order.items.map((i) => i.name).join(' · '));
          }
        })
        .catch(() => {});
    }
  }, [loadApprovedReviews]);

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError('');
    try {
      const compressed = await compressImageFile(file);
      setPhotoData(compressed);
    } catch (err) {
      setPhotoError(err?.message || 'Could not process image. Please try a JPG or PNG photo.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setSubmittedMsg('');
    if (!orderRef.trim() || orderRef.trim().length < 5) {
      setSubmitError('Please enter your TableTrex Order ID (e.g. TTX-MY1CGPGN).');
      return;
    }
    if (!reviewerName.trim()) {
      setSubmitError('Please enter your name.');
      return;
    }
    if (comment.trim().length < 8) {
      setSubmitError('Please write a short honest comment (at least 8 characters).');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderRef: orderRef.trim().toUpperCase(),
          productId: productId.trim(),
          reviewerName: reviewerName.trim(),
          city: city.trim(),
          rating,
          comment: comment.trim(),
          photoData,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        setSubmitError(data?.error || 'Could not submit your review. Please check your Order ID.');
        return;
      }
      setSubmittedMsg(
        data.message || 'Thank you for your verified review! It will appear live right after verification.'
      );
      setComment('');
      setPhotoData('');
    } catch {
      setSubmitError('Network error submitting review. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: '760px', margin: '0 auto', display: 'grid', gap: '34px' }}>
      {/* Header */}
      <div style={{ textAlign: 'center' }}>
        <div
          style={{
            display: 'inline-block',
            fontFamily: 'monospace',
            fontSize: '0.7rem',
            letterSpacing: '0.16em',
            textTransform: 'uppercase',
            color: '#C9561E',
            fontWeight: 700,
            marginBottom: '10px',
          }}
        >
          [ ORDER-VERIFIED FEEDBACK · REAL BUYERS ONLY ]
        </div>
        <h1
          style={{
            fontFamily: "'Anton', 'Bebas Neue', sans-serif",
            fontSize: 'clamp(2.2rem, 6vw, 3.4rem)',
            lineHeight: 0.96,
            letterSpacing: '0.02em',
            margin: '0 0 10px',
            color: '#111110',
          }}
        >
          VERIFIED <span style={{ color: '#C9561E' }}>BUYER REVIEWS</span>
        </h1>
        <p style={{ fontSize: '0.92rem', color: '#5A534A', margin: 0, lineHeight: 1.55 }}>
          Every review is verified against a real TableTrex Order ID. Share photos of your box, hologram seal, or glued racket to help fellow Indian players buy with confidence.
        </p>
      </div>

      {/* Review Submission Form */}
      <section
        style={{
          background: '#FFFFFF',
          border: '1px solid rgba(17, 17, 16, 0.12)',
          borderRadius: '18px',
          padding: '24px',
          boxShadow: '0 14px 36px rgba(17,17,16,0.05)',
        }}
      >
        <h2 style={{ fontSize: '1.15rem', fontWeight: 800, margin: '0 0 4px', color: '#111110' }}>
          Submit Your Verified Review
        </h2>
        {orderItemsLabel && (
          <div style={{ fontSize: '0.78rem', color: '#166534', fontWeight: 700, marginBottom: '12px' }}>
            ✓ Verified Order Items: {orderItemsLabel}
          </div>
        )}

        {submittedMsg ? (
          <div
            role="status"
            style={{
              background: '#ECFDF3',
              border: '1px solid #ABEFC6',
              color: '#067647',
              borderRadius: '12px',
              padding: '16px',
              fontSize: '0.9rem',
              fontWeight: 700,
              marginTop: '12px',
              lineHeight: 1.5,
            }}
          >
            <div>✓ {submittedMsg}</div>
            <Link
              href="/products"
              style={{ display: 'inline-block', marginTop: '10px', color: '#C9561E', fontSize: '0.84rem', textDecoration: 'none' }}
            >
              Browse TableTrex Catalog →
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '14px', marginTop: '14px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
              <label style={{ display: 'grid', gap: '5px', fontSize: '0.78rem', fontWeight: 700 }}>
                Order ID *
                <input
                  type="text"
                  required
                  value={orderRef}
                  onChange={(e) => setOrderRef(e.target.value.toUpperCase())}
                  placeholder="TTX-MY1CGPGN"
                  style={{ padding: '10px 12px', borderRadius: '9px', border: '1px solid rgba(17,17,16,0.2)', fontSize: '0.9rem', fontWeight: 700, background: '#FAF7F0' }}
                />
              </label>
              <label style={{ display: 'grid', gap: '5px', fontSize: '0.78rem', fontWeight: 700 }}>
                Your Name *
                <input
                  type="text"
                  required
                  value={reviewerName}
                  onChange={(e) => setReviewerName(e.target.value)}
                  placeholder="e.g. Vijay"
                  style={{ padding: '10px 12px', borderRadius: '9px', border: '1px solid rgba(17,17,16,0.2)', fontSize: '0.9rem', background: '#FAF7F0' }}
                />
              </label>
              <label style={{ display: 'grid', gap: '5px', fontSize: '0.78rem', fontWeight: 700 }}>
                City
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Indore"
                  style={{ padding: '10px 12px', borderRadius: '9px', border: '1px solid rgba(17,17,16,0.2)', fontSize: '0.9rem', background: '#FAF7F0' }}
                />
              </label>
            </div>

            {/* Star Rating */}
            <div>
              <div style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: '6px' }}>Your Rating *</div>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    aria-label={`${star} star${star > 1 ? 's' : ''}`}
                    style={{
                      fontSize: '1.85rem',
                      lineHeight: 1,
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      padding: '2px',
                      color: star <= rating ? '#EAB308' : '#D4CFC7',
                    }}
                  >
                    ★
                  </button>
                ))}
                <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#5A534A', marginLeft: '6px' }}>
                  {rating} / 5
                </span>
              </div>
            </div>

            {/* Comment */}
            <label style={{ display: 'grid', gap: '5px', fontSize: '0.78rem', fontWeight: 700 }}>
              Your Honest Experience *
              <textarea
                rows={4}
                required
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="How was the authenticity, packaging, gluing quality, delivery speed, and pricing?"
                style={{ padding: '11px 12px', borderRadius: '9px', border: '1px solid rgba(17,17,16,0.2)', fontSize: '0.9rem', background: '#FAF7F0', resize: 'vertical' }}
              />
            </label>

            {/* Photo Upload */}
            <div style={{ display: 'grid', gap: '6px' }}>
              <label style={{ fontSize: '0.78rem', fontWeight: 700 }}>
                Add a Photo of Your Gear (optional — auto-compressed)
              </label>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handlePhotoChange}
                style={{ fontSize: '0.82rem' }}
              />
              {photoError && <div style={{ fontSize: '0.76rem', color: '#B42318', fontWeight: 600 }}>{photoError}</div>}
              {photoData && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '4px' }}>
                  <img
                    src={photoData}
                    alt="Review preview"
                    style={{ width: '88px', height: '88px', objectFit: 'cover', borderRadius: '10px', border: '1px solid rgba(17,17,16,0.15)' }}
                  />
                  <button
                    type="button"
                    onClick={() => setPhotoData('')}
                    style={{ padding: '6px 12px', borderRadius: '8px', border: '1px solid rgba(17,17,16,0.2)', background: '#fff', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer' }}
                  >
                    Remove Photo
                  </button>
                </div>
              )}
            </div>

            {submitError && (
              <div role="alert" style={{ background: '#FEF2F2', border: '1px solid #FECACA', color: '#991B1B', borderRadius: '10px', padding: '10px 12px', fontSize: '0.82rem', fontWeight: 600 }}>
                {submitError}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              style={{
                padding: '13px 20px',
                borderRadius: '10px',
                border: 'none',
                background: '#C9561E',
                color: '#FFFFFF',
                fontSize: '0.88rem',
                fontWeight: 800,
                letterSpacing: '0.04em',
                cursor: submitting ? 'wait' : 'pointer',
              }}
            >
              {submitting ? 'Submitting Review…' : 'Submit Verified Review'}
            </button>
          </form>
        )}
      </section>

      {/* Approved Verified Buyer Reviews List */}
      <section style={{ display: 'grid', gap: '14px' }}>
        <h2 style={{ fontSize: '1.15rem', fontWeight: 800, margin: 0, color: '#111110' }}>
          Published Verified Reviews ({reviews.length})
        </h2>

        {loadingReviews ? (
          <div style={{ fontSize: '0.86rem', color: '#6E655B' }}>Loading verified reviews…</div>
        ) : reviews.length === 0 ? (
          <div style={{ background: '#FFFFFF', border: '1px solid rgba(17,17,16,0.1)', borderRadius: '14px', padding: '20px', fontSize: '0.88rem', color: '#5A534A' }}>
            We only publish genuine reviews verified against real TableTrex orders. Be one of the first buyers to share your photo and feedback above!
          </div>
        ) : (
          <div style={{ display: 'grid', gap: '14px' }}>
            {reviews.map((rev) => (
              <article
                key={rev.id}
                style={{
                  background: '#FFFFFF',
                  border: '1px solid rgba(17,17,16,0.1)',
                  borderRadius: '14px',
                  padding: '18px',
                  display: 'grid',
                  gap: '10px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                  <div>
                    <strong style={{ fontSize: '0.94rem' }}>{rev.reviewerName}</strong>
                    {rev.city && <span style={{ fontSize: '0.8rem', color: '#6E655B' }}> · {rev.city}</span>}
                    <span
                      style={{
                        marginLeft: '8px',
                        fontSize: '0.68rem',
                        fontWeight: 800,
                        background: '#ECFDF3',
                        color: '#067647',
                        border: '1px solid #ABEFC6',
                        padding: '2px 7px',
                        borderRadius: '999px',
                      }}
                    >
                      ✓ Verified Buyer
                    </span>
                  </div>
                  <div style={{ color: '#EAB308', fontSize: '1rem', letterSpacing: '1px' }}>
                    {'★'.repeat(Math.min(5, Math.max(1, rev.rating)))}
                    {'☆'.repeat(Math.max(0, 5 - rev.rating))}
                  </div>
                </div>
                <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: 1.55, color: '#2B2823' }}>{rev.comment}</p>
                {rev.photoData && (
                  <img
                    src={rev.photoData}
                    alt={`Photo from ${rev.reviewerName}`}
                    style={{ maxWidth: '240px', width: '100%', borderRadius: '10px', border: '1px solid rgba(17,17,16,0.1)' }}
                  />
                )}
                <div style={{ fontSize: '0.72rem', color: '#8A8177' }}>
                  Order {rev.orderRef} {rev.createdAt ? `· ${formatDate(rev.createdAt)}` : ''}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

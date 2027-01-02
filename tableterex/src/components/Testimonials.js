'use client';
import { WHATSAPP_PHONE } from '@/utils/whatsapp';

const REVIEWS = [
  {
    id: 'r1',
    text: 'Timo Boll ALC with Dignics 09C and Tenergy 05 arrived tournament-ready after WhatsApp hologram proof and flush edge-tape gluing.',
    setup: 'Timo Boll ALC + Dignics 09C / Tenergy 05',
  },
  {
    id: 'r2',
    text: 'Workshop helped pick 2.0mm Fastarc G-1 on Nittaku Acoustic. Scale-matched, bubble-free, and delivered to Bengaluru in two days.',
    setup: 'Nittaku Acoustic + Fastarc G-1',
  },
  {
    id: 'r3',
    text: 'Our academy orders Waldner Senso Carbon and Yasaka Rakza 7 batches with GST invoices, fresh stock, and free VOC-free assembly.',
    setup: 'Donic Waldner Senso Carbon + Yasaka Rakza 7',
  },
];

const VERIFICATION_WA_URL = `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(
  'Hi TableTrex! I would like to see pre-dispatch hologram & VOC-free gluing verification photos for my setup.'
)}`;

export default function Reviews() {
  return (
    <section className="reviews-section" id="reviews">
      <div className="rev-watermark" aria-hidden="true">SETUPS</div>

      <div className="rev-header">
        <span className="text-label">EXAMPLE SETUPS</span>
        <h2 className="rev-title text-display">SETUPS FOR<br />INDIAN PLAYERS</h2>
      </div>

      <div className="rev-grid">
        {REVIEWS.map((r) => (
          <div key={r.id} className="rev-card" id={`review-${r.id}`}>
            <div className="rev-card-header">
              <span className="text-label">Example Setup</span>
            </div>

            <blockquote
              className="rev-text"
              style={{
                textTransform: 'none',
                fontFamily: 'var(--font-sans)',
                fontSize: '0.92rem',
                letterSpacing: '0.01em',
                lineHeight: 1.7,
                color: 'rgba(232, 224, 208, 0.85)',
              }}
            >
              &ldquo;{r.text}&rdquo;
            </blockquote>

            <div className="rev-author" style={{ gap: '12px', flexWrap: 'wrap' }}>
              <span className="rev-setup-tag" style={{ textTransform: 'none', letterSpacing: '0.04em', fontSize: '0.68rem', whiteSpace: 'normal' }}>
                {r.setup}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div
        id="pre-dispatch-verification-card"
        className="pre-dispatch-card"
        style={{
          marginTop: '24px',
          background: 'rgba(255, 90, 31, 0.08)',
          border: '1px solid rgba(255, 90, 31, 0.35)',
          borderRadius: '10px',
          padding: 'clamp(18px, 3vw, 24px) clamp(16px, 3.5vw, 28px)',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '20px',
          position: 'relative',
          zIndex: 1,
          boxSizing: 'border-box',
        }}
      >
        <div style={{ maxWidth: '700px', minWidth: 0 }}>
          <h3
            style={{
              fontFamily: 'var(--font-sans)',
              fontSize: '1.25rem',
              fontWeight: 600,
              color: 'var(--cream)',
              margin: '0 0 6px 0',
            }}
          >
            Pre-Dispatch Photo Proof
          </h3>
          <p
            style={{
              fontFamily: 'var(--font-sans)',
              fontSize: '0.92rem',
              lineHeight: 1.55,
              color: 'rgba(232, 224, 208, 0.78)',
              margin: 0,
            }}
          >
            Sealed hologram, scale weight &amp; glue finish sent on WhatsApp before dispatch.
          </p>
        </div>

        <a
          href={VERIFICATION_WA_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="pre-dispatch-wa-btn"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            background: '#25D366',
            color: '#111110',
            fontFamily: 'var(--font-mono)',
            fontSize: '0.75rem',
            fontWeight: 700,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            padding: '13px 18px',
            borderRadius: '8px',
            textDecoration: 'none',
            textAlign: 'center',
            maxWidth: '100%',
            boxSizing: 'border-box',
            whiteSpace: 'normal',
            lineHeight: 1.4,
          }}
        >
          Verify on WhatsApp →
        </a>
      </div>
    </section>
  );
}

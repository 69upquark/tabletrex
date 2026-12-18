'use client';
import { VerifiedBadgeIcon } from '@/components/icons';
import { WHATSAPP_PHONE } from '@/utils/whatsapp';

const REVIEWS = [
  {
    id: 'r1',
    name: 'Illustrative player scenario',
    text: 'Ordered the Timo Boll ALC paired with Dignics 09C on forehand and Tenergy 05 on backhand. TableTrex shared the Butterfly hologram and importer MRP sticker photos on WhatsApp before gluing, and the flush edge-tape finish was tournament ready.',
    setup: 'Timo Boll ALC + Dignics 09C / Tenergy 05',
  },
  {
    id: 'r2',
    name: 'Illustrative player scenario',
    text: 'Their workshop team helped me decide between 2.0mm and Max sponge on Fastarc G-1 over WhatsApp in under fifteen minutes. Zero air bubbles under the sheet, weight matched on scale, and insured Bluedart air delivery reached Bengaluru in two days.',
    setup: 'Nittaku Acoustic + Fastarc G-1',
  },
  {
    id: 'r3',
    name: 'Illustrative player scenario',
    text: 'We procure training rubbers and custom beginner-to-intermediate setups for our academy batches with proper GST tax invoices. Consistent fresh stock, VOC-free assembly at zero extra cost, and zero worries about grey-market counterfeits.',
    setup: 'Donic Waldner Senso Carbon + Tibhar MX-P',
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
        <span className="text-label">ILLUSTRATIVE PLAYER STORIES</span>
        <div className="rev-aggregate">

          <div className="rev-verified-banner">
            <VerifiedBadgeIcon size={24} color="var(--orange)" />
            <span className="rev-total text-label">HOLOGRAM-VERIFIED CLUB &amp; TOURNAMENT SETUPS ACROSS INDIA</span>
          </div>
        </div>
        <h2 className="rev-title text-display">SETUPS FOR<br />INDIAN PLAYERS</h2>
      </div>

      <div className="rev-grid">
        {REVIEWS.map((r) => (
          <div key={r.id} className="rev-card" id={`review-${r.id}`}>
            <div className="rev-card-header">
              <span className="text-label">EXAMPLE SETUP</span>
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
              <div>
                <span className="rev-name" style={{ fontFamily: 'var(--font-sans)', fontWeight: 600, fontSize: '1.05rem', letterSpacing: '0.01em' }}>
                  {r.name}
                </span>

              </div>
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
          padding: 'clamp(18px, 3vw, 28px) clamp(16px, 3.5vw, 32px)',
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
          <span
            className="text-label"
            style={{ color: 'var(--orange)', display: 'block', marginBottom: '6px', fontSize: '0.68rem', letterSpacing: '0.16em' }}
          >
            LIVE WORKSHOP TRANSPARENCY
          </span>
          <h3
            style={{
              fontFamily: 'var(--font-sans)',
              fontSize: '1.35rem',
              fontWeight: 600,
              color: 'var(--cream)',
              margin: '0 0 8px 0',
            }}
          >
            Pre-Dispatch Unboxing &amp; Glue Verification via WhatsApp
          </h3>
          <p
            style={{
              fontFamily: 'var(--font-sans)',
              fontSize: '0.92rem',
              lineHeight: 1.6,
              color: 'rgba(232, 224, 208, 0.78)',
              margin: 0,
            }}
          >
            Before we dispatch any order from Pune, our technician sends WhatsApp photos of your sealed hologram, official importer MRP sticker, gram-scale weight reading, and flush VOC-free glued edge tape.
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
          Request Verification on WhatsApp →
        </a>
      </div>
    </section>
  );
}

'use client';
import { WHATSAPP_PHONE } from '@/utils/whatsapp';
import LeadCaptureBox from '@/components/LeadCaptureBox';

export default function WhatsAppBanner() {
  const waMsg = encodeURIComponent(
    'Hi! I want to place an order. Please help me with product details and availability.'
  );
  const waLink = `https://wa.me/${WHATSAPP_PHONE}?text=${waMsg}`;

  return (
    <section
      className="wa-banner"
      id="whatsapp-cta"
      style={{ flexWrap: 'wrap' }}
    >
      <div className="wa-banner-text">
        <span className="wa-banner-label">— INSTANT SUPPORT</span>
        <h2 className="wa-banner-title text-display">
          ORDER ON<br />WHATSAPP
        </h2>
      </div>
      <a
        href={waLink}
        target="_blank"
        rel="noopener noreferrer"
        className="wa-banner-cta"
        id="wa-banner-btn"
      >
        CHAT NOW →
      </a>

      <div
        style={{
          flexBasis: '100%',
          width: '100%',
          position: 'relative',
          zIndex: 1,
        }}
      >
        <LeadCaptureBox
          variant="dark"
          contextTitle="TableTrex Homepage Lead Inquiry"
        />
      </div>
    </section>
  );
}

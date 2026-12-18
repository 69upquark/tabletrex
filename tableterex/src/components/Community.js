'use client';
import { WHATSAPP_PHONE } from '@/utils/whatsapp';

const COMMUNITY_ITEMS = [
  { id: 'c1', label: 'PLAYERS',      alt: 'Competitive table tennis player in match action',            img: '/images/hero-action.webp',                 size: 'large' },
  { id: 'c2', label: 'TRAINING',     alt: 'Precision offensive table tennis blade in TableTrex studio', img: '/images/pro-blade.webp',                   size: 'small' },
  { id: 'c3', label: 'WORKSHOP',     alt: 'Custom VOC-free glued table tennis racket assembly',         img: '/images/custom-racket.webp',               size: 'small' },
  { id: 'c4', label: 'COMPETITIONS', alt: 'Handcrafted multi-ply wood blade grain macro',               img: '/images/why-blade-macro-seamless.webp',    size: 'large' },
  { id: 'c5', label: 'EQUIPMENT',    alt: 'High-spin competition table tennis rubber and sponge macro', img: '/images/why-rubber-macro-seamless.webp',   size: 'small' },
  { id: 'c6', label: 'TOURNAMENTS',  alt: 'ITTF-approved 3-star competition table tennis balls',        img: '/images/category-balls.webp',              size: 'small' },
];

const COMMUNITY_WA_URL = `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(
  'Hi TableTrex! I would like to connect with the TableTrex Player Concierge for setup advice and community updates.'
)}`;

export default function Community() {
  return (
    <section className="community-section" id="community">
      <div className="community-header">
        <div>
          <span className="text-label">PLAYERS &amp; COMMUNITY</span>
          <h2 className="community-title text-display">THE TABLE<br />TENNIS<br /><span className="comm-accent">LIFE</span></h2>
        </div>
        <div className="community-header-right">
          <p className="community-sub">
            PLAYERS, COACHES, CLUBS &amp; COMPETITIONS.<br />
            THE TABLETREX COMMUNITY IS GROWING.<br />
            CONNECT WITH OUR SETUP CONCIERGE ON WHATSAPP.
          </p>
          <a
            href={COMMUNITY_WA_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="comm-ig-btn"
            id="community-ig-btn"
          >
            WHATSAPP CONCIERGE ↗
          </a>
        </div>
      </div>

      <div className="comm-grid">
        {COMMUNITY_ITEMS.map((item) => (
          <div key={item.id} className={`comm-item comm-item--${item.size}`} id={`comm-${item.id}`}>
            <img
              src={item.img}
              alt={item.alt}
              className="comm-img"
              loading="lazy"
              decoding="async"
            />
            <div className="comm-item-overlay">
              <span className="comm-item-label">[{item.label}]</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

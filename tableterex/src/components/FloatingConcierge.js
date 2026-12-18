'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { WHATSAPP_PHONE } from '@/utils/whatsapp';
import { getAttribution, inferSourceLabel } from '@/utils/analytics';

function WhatsAppIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2zm5.78 14.12c-.24.68-1.39 1.31-1.92 1.39-.5.08-1.14.12-3.69-.93-3.26-1.35-5.36-4.66-5.52-4.88-.16-.22-1.32-1.76-1.32-3.36s.84-2.39 1.14-2.72c.3-.33.66-.41.88-.41.22 0 .44 0 .63.01.2.01.47-.08.74.56.27.66.93 2.27 1.01 2.44.08.16.14.36.03.58-.11.22-.16.36-.33.56-.16.2-.35.45-.5.6-.16.16-.33.34-.14.67.19.33.84 1.39 1.8 2.25 1.24 1.1 2.28 1.44 2.61 1.6.33.16.52.14.71-.08.19-.22.82-.96 1.04-1.29.22-.33.44-.27.74-.16.3.11 1.92.9 2.25 1.06.33.16.55.25.63.39.08.14.08.82-.16 1.5z" />
    </svg>
  );
}

export default function FloatingConcierge() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  if (pathname?.startsWith('/stats')) {
    return null;
  }

  const handleOpenWhatsApp = (event) => {
    event.preventDefault();
    if (typeof window === 'undefined') return;

    const currentPath = pathname || window.location.pathname || '/';
    const pageTitle = (typeof document !== 'undefined' && document.title) || 'TableTrex India';
    const attrib = getAttribution();
    const sourceLabel = inferSourceLabel(attrib);

    const lines = [
      'Hi TableTrex Coach! 👋 I need quick advice choosing the right blade/rubber setup.',
      '',
      `📄 Page: ${pageTitle}`,
      `🔗 Path: ${currentPath}`,
      sourceLabel && sourceLabel !== 'Direct' ? `📣 Source: ${sourceLabel}` : null,
    ].filter(Boolean);

    const url = `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(lines.join('\n'))}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  if (collapsed) {
    return (
      <div
        style={{
          position: 'fixed',
          right: '16px',
          bottom: '16px',
          zIndex: 900,
        }}
      >
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          aria-label="Open Bat Advice Concierge"
          title="Need Bat Advice? · <20m Reply"
          style={{
            width: '48px',
            height: '48px',
            borderRadius: '999px',
            border: '1.5px solid rgba(255,255,255,0.2)',
            background: '#111110',
            color: '#25D366',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 10px 28px rgba(17, 17, 16, 0.34)',
            cursor: 'pointer',
          }}
        >
          <WhatsAppIcon size={22} />
        </button>
      </div>
    );
  }

  return (
    <aside
      aria-label="TableTrex WhatsApp Coach"
      style={{
        position: 'fixed',
        right: '16px',
        bottom: '16px',
        zIndex: 900,
        maxWidth: 'calc(100vw - 32px)',
        background: 'rgba(17, 17, 16, 0.96)',
        color: '#F5F0E8',
        border: '1px solid rgba(245, 240, 232, 0.16)',
        borderRadius: '999px',
        padding: '6px 8px 6px 12px',
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        boxShadow: '0 14px 34px rgba(0, 0, 0, 0.32)',
        backdropFilter: 'blur(10px)',
      }}
    >
      <span
        aria-hidden="true"
        style={{
          width: '7px',
          height: '7px',
          borderRadius: '999px',
          background: '#25D366',
          boxShadow: '0 0 0 3px rgba(37, 211, 102, 0.22)',
          flexShrink: 0,
        }}
      />

      <a
        href={`https://wa.me/${WHATSAPP_PHONE}`}
        onClick={handleOpenWhatsApp}
        rel="noopener noreferrer"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '7px',
          color: '#F5F0E8',
          textDecoration: 'none',
          fontSize: '0.73rem',
          fontWeight: 700,
          letterSpacing: '0.02em',
          whiteSpace: 'nowrap',
        }}
      >
        <span style={{ color: '#25D366', display: 'inline-flex' }}>
          <WhatsAppIcon size={15} />
        </span>
        <span>Need Bat Advice? · &lt;20m Reply</span>
      </a>

      <Link
        href="/builder"
        style={{
          padding: '5px 10px',
          borderRadius: '999px',
          background: '#C9561E',
          color: '#FFFFFF',
          fontSize: '0.66rem',
          fontWeight: 800,
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
          textDecoration: 'none',
          whiteSpace: 'nowrap',
          flexShrink: 0,
        }}
      >
        Builder
      </Link>

      <button
        type="button"
        onClick={() => setCollapsed(true)}
        aria-label="Minimize bat advice pill"
        style={{
          width: '24px',
          height: '24px',
          borderRadius: '999px',
          border: 'none',
          background: 'rgba(255, 255, 255, 0.1)',
          color: 'rgba(245, 240, 232, 0.78)',
          fontSize: '0.72rem',
          lineHeight: 1,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          flexShrink: 0,
        }}
      >
        ✕
      </button>
    </aside>
  );
}

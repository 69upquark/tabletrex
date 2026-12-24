'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { WHATSAPP_PHONE } from '@/utils/whatsapp';

const STEPS = [
  { key: 'initiated', label: 'Enquiry Received' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'shipped', label: 'Shipped' },
];

function getStepIndex(status) {
  if (status === 'shipped') return 2;
  if (status === 'confirmed') return 1;
  if (status === 'initiated') return 0;
  return -1;
}

function formatIst(ts, fallbackDay) {
  if (ts > 0) {
    try {
      return new Date(ts).toLocaleString('en-IN', {
        timeZone: 'Asia/Kolkata',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      }) + ' IST';
    } catch {
      return fallbackDay || '';
    }
  }
  return fallbackDay || '';
}

export default function TrackOrderClient() {
  const [inputRef, setInputRef] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [order, setOrder] = useState(null);
  const [copied, setCopied] = useState(false);

  const fetchOrder = useCallback(async (rawRef) => {
    const clean = String(rawRef || '').trim().toUpperCase();
    if (!clean || clean.length < 5) {
      setError('Please enter your TableTrex Order ID (for example: TTX-MY1CGPGN).');
      setOrder(null);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/track-order?ref=${encodeURIComponent(clean)}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok || !data?.order) {
        setOrder(null);
        setError(data?.error || 'Order ID not found. Please check your Order ID and try again.');
        return;
      }
      setOrder(data.order);
      if (typeof window !== 'undefined') {
        const url = new URL(window.location.href);
        url.searchParams.set('ref', data.order.orderRef);
        window.history.replaceState({}, '', url.toString());
      }
    } catch {
      setOrder(null);
      setError('Could not check tracking status right now. Please try again in a moment.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const ref = (params.get('ref') || '').trim();
    if (ref) {
      setInputRef(ref.toUpperCase());
      fetchOrder(ref);
    }
  }, [fetchOrder]);

  const handleSubmit = (e) => {
    e.preventDefault();
    fetchOrder(inputRef);
  };

  const handleCopyAwb = async () => {
    if (!order?.trackingId) return;
    try {
      await navigator.clipboard.writeText(order.trackingId);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const stepIndex = order ? getStepIndex(order.status) : -1;
  const isCancelled = order?.status === 'cancelled';

  const statusBadgeStyle = (() => {
    if (!order) return {};
    if (order.status === 'shipped') return { background: '#E6F7EC', color: '#166534', borderColor: '#BBF7D0' };
    if (order.status === 'confirmed') return { background: '#EBF4FF', color: '#1D4ED8', borderColor: '#BFDBFE' };
    if (order.status === 'cancelled') return { background: '#FEE2E2', color: '#991B1B', borderColor: '#FECACA' };
    return { background: '#FFF4E5', color: '#9A3412', borderColor: '#FED7AA' };
  })();

  const statusLabel = (() => {
    if (!order) return '';
    if (order.status === 'shipped') return 'Shipped';
    if (order.status === 'confirmed') return 'Confirmed & Packing';
    if (order.status === 'cancelled') return 'Cancelled';
    return 'Enquiry Received';
  })();

  const waSupportUrl = `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(
    order
      ? `Hi TableTrex! Checking shipment update for my order ${order.orderRef}.`
      : 'Hi TableTrex! I need help tracking my order.'
  )}`;

  return (
    <div style={{ maxWidth: '720px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: '28px' }}>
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
          [ TABLETREX DISPATCH · LIVE TRACKING ]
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
          TRACK YOUR <span style={{ color: '#C9561E' }}>ORDER</span>
        </h1>
        <p style={{ fontSize: '0.92rem', color: '#5A534A', margin: 0, lineHeight: 1.55 }}>
          Enter your TableTrex Order ID (e.g. <strong>TTX-MY1CGPGN</strong>) to see live order status, courier partner, and direct tracking link.
        </p>
      </div>

      {/* Search Form */}
      <form
        onSubmit={handleSubmit}
        style={{
          display: 'flex',
          gap: '10px',
          flexWrap: 'wrap',
          background: '#FFFFFF',
          border: '1px solid rgba(17, 17, 16, 0.12)',
          borderRadius: '14px',
          padding: '12px',
          boxShadow: '0 8px 24px rgba(17,17,16,0.04)',
          marginBottom: '22px',
        }}
      >
        <input
          type="text"
          value={inputRef}
          onChange={(e) => setInputRef(e.target.value.toUpperCase())}
          placeholder="Enter Order ID (e.g. TTX-MY1CGPGN)"
          aria-label="TableTrex Order ID"
          style={{
            flex: '1 1 220px',
            minWidth: 0,
            padding: '12px 14px',
            borderRadius: '10px',
            border: '1px solid rgba(17, 17, 16, 0.18)',
            fontSize: '0.95rem',
            fontWeight: 700,
            letterSpacing: '0.04em',
            color: '#111110',
            background: '#FAF7F0',
          }}
        />
        <button
          type="submit"
          disabled={loading}
          style={{
            padding: '12px 24px',
            borderRadius: '10px',
            border: 'none',
            background: '#111110',
            color: '#FAF7F0',
            fontSize: '0.86rem',
            fontWeight: 800,
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            cursor: loading ? 'wait' : 'pointer',
            flex: '0 0 auto',
          }}
        >
          {loading ? 'Checking…' : 'Track Order'}
        </button>
      </form>

      {error && (
        <div
          role="alert"
          style={{
            background: '#FEF2F2',
            border: '1px solid #FECACA',
            color: '#991B1B',
            borderRadius: '12px',
            padding: '14px 16px',
            fontSize: '0.86rem',
            fontWeight: 600,
            marginBottom: '20px',
          }}
        >
          {error}
        </div>
      )}

      {order && (
        <div
          style={{
            background: '#FFFFFF',
            border: '1px solid rgba(17, 17, 16, 0.12)',
            borderRadius: '18px',
            padding: '22px',
            boxShadow: '0 14px 36px rgba(17,17,16,0.06)',
            display: 'grid',
            gap: '20px',
          }}
        >
          {/* Top Row */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.1em', color: '#7A7166', textTransform: 'uppercase' }}>
                Order Reference
              </div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#111110', letterSpacing: '0.02em' }}>
                {order.orderRef}
              </div>
              <div style={{ fontSize: '0.8rem', color: '#6E655B', marginTop: '2px' }}>
                {order.firstName} · {order.city} · {formatIst(order.ts, order.dayIst)}
              </div>
            </div>

            <span
              style={{
                ...statusBadgeStyle,
                border: '1px solid',
                borderRadius: '999px',
                padding: '6px 14px',
                fontSize: '0.76rem',
                fontWeight: 800,
                letterSpacing: '0.04em',
              }}
            >
              {statusLabel}
            </span>
          </div>

          {/* 3-Step Progress Tracker */}
          {!isCancelled && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
              {STEPS.map((s, idx) => {
                const done = idx <= stepIndex;
                return (
                  <div key={s.key} style={{ textAlign: 'center' }}>
                    <div
                      style={{
                        height: '6px',
                        borderRadius: '999px',
                        background: done ? (idx === 2 ? '#16A34A' : '#C9561E') : 'rgba(17,17,16,0.1)',
                        marginBottom: '6px',
                      }}
                    />
                    <div style={{ fontSize: '0.72rem', fontWeight: done ? 800 : 600, color: done ? '#111110' : '#8A8177' }}>
                      {s.label}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Courier & Live Tracking Link Box */}
          <div
            style={{
              background: '#FAF7F0',
              border: '1px solid rgba(17, 17, 16, 0.1)',
              borderRadius: '14px',
              padding: '16px',
              display: 'grid',
              gap: '10px',
            }}
          >
            <div style={{ fontSize: '0.72rem', fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#C9561E' }}>
              Courier &amp; Live Tracking
            </div>

            {order.courierName || order.trackingId || order.trackingUrl ? (
              <>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', fontSize: '0.88rem' }}>
                  {order.courierName && (
                    <div>
                      <span style={{ color: '#6E655B' }}>Courier: </span>
                      <strong>{order.courierName}</strong>
                    </div>
                  )}
                  {order.trackingId && (
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span>
                        <span style={{ color: '#6E655B' }}>Tracking / AWB: </span>
                        <strong style={{ fontFamily: 'monospace', fontSize: '0.92rem' }}>{order.trackingId}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyAwb}
                        style={{
                          padding: '3px 9px',
                          borderRadius: '6px',
                          border: '1px solid rgba(17,17,16,0.2)',
                          background: '#FFFFFF',
                          color: '#111110',
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {copied ? 'Copied!' : 'Copy'}
                      </button>
                    </div>
                  )}
                </div>

                {order.trackingUrl ? (
                  <a
                    href={order.trackingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      marginTop: '4px',
                      padding: '13px 18px',
                      borderRadius: '10px',
                      background: '#C9561E',
                      color: '#FFFFFF',
                      fontSize: '0.88rem',
                      fontWeight: 800,
                      textDecoration: 'none',
                      letterSpacing: '0.03em',
                    }}
                  >
                    <span>
                      Track Live on {order.courierName || 'Courier'} →
                    </span>
                  </a>
                ) : (
                  <div style={{ fontSize: '0.8rem', color: '#6E655B' }}>
                    Direct courier link will appear here once dispatched.
                  </div>
                )}
              </>
            ) : (
              <div style={{ fontSize: '0.86rem', color: '#4B453E', lineHeight: 1.5 }}>
                Your order is being prepared at our Pune workshop. As soon as it is handed over to our courier partner (Bluedart / Delhivery / DTDC), your live AWB number and tracking link will appear right here.
              </div>
            )}
          </div>

          {/* Items Summary */}
          {Array.isArray(order.items) && order.items.length > 0 && (
            <div>
              <div style={{ fontSize: '0.72rem', fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#7A7166', marginBottom: '8px' }}>
                Items in This Order
              </div>
              <div style={{ display: 'grid', gap: '6px' }}>
                {order.items.map((it, idx) => (
                  <div
                    key={`${order.orderRef}-${idx}`}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.86rem',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      background: '#FAF7F0',
                    }}
                  >
                    <span>{it.name}</span>
                    <strong>× {it.qty}</strong>
                  </div>
                ))}
              </div>
              {order.freeAssembly && (
                <div style={{ marginTop: '8px', fontSize: '0.78rem', color: '#166534', fontWeight: 700 }}>
                  ✓ Includes Free VOC-Free Workshop Assembly &amp; Edge Tape
                </div>
              )}
            </div>
          )}

          {/* Support Footer */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid rgba(17,17,16,0.08)', paddingTop: '14px' }}>
            <a
              href={waSupportUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '9px 14px',
                borderRadius: '9px',
                background: '#25D366',
                color: '#111110',
                fontSize: '0.8rem',
                fontWeight: 800,
                textDecoration: 'none',
              }}
            >
              WhatsApp Support →
            </a>
            <Link
              href="/products"
              style={{ fontSize: '0.8rem', fontWeight: 700, color: '#C9561E', textDecoration: 'none' }}
            >
              Continue Shopping →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

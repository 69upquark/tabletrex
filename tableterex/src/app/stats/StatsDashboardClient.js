'use client';

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import MarketingKitTab from './MarketingKitTab';

const DASHBOARD_KEY_STORAGE = 'tabletrex_stats_key_v1';
const KEY_SYNC_EVENT = 'tabletrex-stats-key-sync';

function subscribeKey(callback) {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('storage', callback);
  window.addEventListener(KEY_SYNC_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(KEY_SYNC_EVENT, callback);
  };
}

function readStoredKey() {
  if (typeof window === 'undefined') return '';
  try {
    return window.sessionStorage.getItem(DASHBOARD_KEY_STORAGE) || '';
  } catch {
    return '';
  }
}

function writeStoredKey(val) {
  if (typeof window === 'undefined') return;
  try {
    if (val) {
      window.sessionStorage.setItem(DASHBOARD_KEY_STORAGE, val);
    } else {
      window.sessionStorage.removeItem(DASHBOARD_KEY_STORAGE);
    }
    window.dispatchEvent(new CustomEvent(KEY_SYNC_EVENT));
  } catch {
    // Ignore private browsing storage restrictions
  }
}

function formatInr(amount) {
  const num = Number(amount) || 0;
  return `₹${num.toLocaleString('en-IN')}`;
}

function formatDateTimeIst(isoOrEpoch) {
  if (isoOrEpoch === null || isoOrEpoch === undefined || isoOrEpoch === '') return '—';
  try {
    const normalized =
      typeof isoOrEpoch === 'string' && /^\d+$/.test(isoOrEpoch.trim())
        ? Number(isoOrEpoch.trim())
        : isoOrEpoch;
    const dt = new Date(normalized);
    if (Number.isNaN(dt.getTime())) return String(isoOrEpoch);
    return dt.toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return String(isoOrEpoch);
  }
}

function normalizePhoneForWa(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  if (digits.length > 10) return digits;
  return '';
}

function parseOrderItems(items) {
  if (Array.isArray(items)) return items;
  if (typeof items === 'string' && items.trim()) {
    try {
      const parsed = JSON.parse(items);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

function DailyVisitsOrdersChart({ daily = [] }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  if (!Array.isArray(daily) || daily.length === 0) {
    return (
      <div
        style={{
          padding: '36px 20px',
          textAlign: 'center',
          color: '#6B6558',
          fontSize: '0.85rem',
        }}
      >
        No daily visit or order series recorded yet for this window.
      </div>
    );
  }

  const width = 760;
  const height = 240;
  const padLeft = 44;
  const padRight = 24;
  const padTop = 24;
  const padBottom = 38;
  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;

  const maxVisits = Math.max(
    1,
    ...daily.map((d) => Number(d.visits ?? d.unique_visits ?? d.pageViews ?? d.page_views ?? 0))
  );
  const maxOrders = Math.max(
    1,
    ...daily.map((d) => Number(d.orders ?? d.whatsapp_orders ?? 0))
  );

  const slotW = chartW / daily.length;
  const barW = Math.min(18, Math.max(5, slotW * 0.34));
  const activeDay = hoveredIdx !== null ? daily[hoveredIdx] : daily[daily.length - 1];
  const activeDate = activeDay ? activeDay.day_ist || activeDay.date || '' : '';

  return (
    <div>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '10px',
          marginBottom: '12px',
          fontSize: '0.78rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 700 }}>
            <span style={{ width: '10px', height: '10px', borderRadius: '2px', background: '#111110' }} />
            Unique Visits
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 700 }}>
            <span style={{ width: '10px', height: '10px', borderRadius: '2px', background: '#C9561E' }} />
            WhatsApp Orders
          </span>
        </div>
        {activeDay && (
          <div
            style={{
              padding: '5px 11px',
              borderRadius: '999px',
              background: '#EFE7D8',
              color: '#111110',
              fontSize: '0.74rem',
              fontWeight: 700,
            }}
          >
            {activeDate}: {Number(activeDay.visits ?? activeDay.unique_visits ?? 0)} visits ·{' '}
            {Number(activeDay.orders ?? activeDay.whatsapp_orders ?? 0)} orders
          </div>
        )}
      </div>

      <div style={{ width: '100%', overflowX: 'auto' }}>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          style={{ width: '100%', minWidth: '520px', height: 'auto', display: 'block' }}
          role="img"
          aria-label="Daily visits versus WhatsApp orders bar chart"
        >
          {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
            const y = padTop + chartH * (1 - ratio);
            const val = Math.round(maxVisits * ratio);
            return (
              <g key={ratio}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="rgba(17,17,16,0.1)"
                  strokeDasharray="3 3"
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="10"
                  fill="#6B6558"
                  fontWeight="600"
                >
                  {val}
                </text>
              </g>
            );
          })}

          {daily.map((d, idx) => {
            const dayLabel = d.day_ist || d.date || '';
            const visits = Number(d.visits ?? d.unique_visits ?? d.pageViews ?? d.page_views ?? 0);
            const orders = Number(d.orders ?? d.whatsapp_orders ?? 0);
            const visitH = Math.max(visits > 0 ? 4 : 0, (visits / maxVisits) * chartH);
            const orderH = Math.max(orders > 0 ? 4 : 0, (orders / maxOrders) * chartH);
            const centerX = padLeft + idx * slotW + slotW / 2;
            const showLabel =
              daily.length <= 10 || idx === 0 || idx === daily.length - 1 || idx % 5 === 0;
            const shortDate = String(dayLabel).slice(5);

            return (
              <g
                key={dayLabel || idx}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                style={{ cursor: 'pointer' }}
              >
                <rect
                  x={centerX - barW - 1.5}
                  y={padTop + chartH - visitH}
                  width={barW}
                  height={visitH}
                  rx="3"
                  fill={hoveredIdx === idx ? '#2E2D2A' : '#111110'}
                >
                  <title>{`${dayLabel}: ${visits} unique visits`}</title>
                </rect>

                <rect
                  x={centerX + 1.5}
                  y={padTop + chartH - orderH}
                  width={barW}
                  height={orderH}
                  rx="3"
                  fill={hoveredIdx === idx ? '#E06830' : '#C9561E'}
                >
                  <title>{`${dayLabel}: ${orders} WhatsApp orders`}</title>
                </rect>

                {showLabel && (
                  <text
                    x={centerX}
                    y={height - 12}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#6B6558"
                    fontWeight="700"
                  >
                    {shortDate}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

const STATUS_BADGE_MAP = {
  initiated: { bg: 'rgba(201, 86, 30, 0.14)', color: '#B8471F', label: 'Initiated' },
  pending: { bg: 'rgba(201, 86, 30, 0.14)', color: '#B8471F', label: 'Pending' },
  confirmed: { bg: 'rgba(27, 138, 75, 0.14)', color: '#1B8A4B', label: 'Confirmed' },
  paid: { bg: 'rgba(27, 138, 75, 0.14)', color: '#1B8A4B', label: 'Confirmed' },
  shipped: { bg: 'rgba(17, 17, 16, 0.12)', color: '#111110', label: 'Shipped' },
  cancelled: { bg: 'rgba(180, 35, 24, 0.12)', color: '#B42318', label: 'Cancelled' },
};

export default function StatsDashboardClient() {
  const storedKey = useSyncExternalStore(subscribeKey, readStoredKey, () => '');

  const [keyInput, setKeyInput] = useState('');
  const [days, setDays] = useState(7);
  const [activeTab, setActiveTab] = useState('telemetry');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [updatingOrderKey, setUpdatingOrderKey] = useState('');

  const fetchStats = useCallback(async (dashKey, periodDays) => {
    if (!dashKey) return;
    setIsRefreshing(true);
    setError('');
    try {
      const res = await fetch(`/api/stats?days=${encodeURIComponent(periodDays)}`, {
        headers: {
          'X-Dashboard-Key': dashKey,
        },
        cache: 'no-store',
      });

      if (res.status === 401 || res.status === 403) {
        writeStoredKey('');
        setData(null);
        setError('Invalid dashboard key. Please re-enter the owner secret.');
        return;
      }

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        setError(
          'Live D1 /api/stats endpoint is unavailable on this local server. Deploy on Cloudflare Pages or run with Pages Functions enabled.'
        );
        return;
      }

      const json = await res.json();
      if (!res.ok) {
        setError(json?.error || `Failed to load analytics (${res.status}).`);
        return;
      }

      setData(json);
    } catch {
      setError('Network error while connecting to /api/stats.');
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!storedKey) return;
    let active = true;

    fetch(`/api/stats?days=${encodeURIComponent(days)}`, {
      headers: { 'X-Dashboard-Key': storedKey },
      cache: 'no-store',
    })
      .then(async (res) => {
        if (!active) return;
        if (res.status === 401 || res.status === 403) {
          writeStoredKey('');
          setData(null);
          setError('Invalid dashboard key. Please re-enter the owner secret.');
          return;
        }
        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
          setError(
            'Live D1 /api/stats endpoint is unavailable on this local server. Deploy on Cloudflare Pages or run with Pages Functions enabled.'
          );
          return;
        }
        const json = await res.json();
        if (!res.ok) {
          setError(json?.error || `Failed to load analytics (${res.status}).`);
          return;
        }
        setError('');
        setData(json);
      })
      .catch(() => {
        if (active) setError('Network error while connecting to /api/stats.');
      });

    return () => {
      active = false;
    };
  }, [storedKey, days]);

  const handleUnlock = (e) => {
    e.preventDefault();
    const cleaned = keyInput.trim();
    if (!cleaned) {
      setError('Please enter your owner dashboard key.');
      return;
    }
    setError('');
    writeStoredKey(cleaned);
    setKeyInput('');
  };

  const handleLock = () => {
    writeStoredKey('');
    setData(null);
    setError('');
  };

  const handleOrderStatus = async (order, nextStatus) => {
    if (!storedKey || !order) return;
    const rowKey = order.id || order.order_ref;
    setUpdatingOrderKey(`${rowKey}:${nextStatus}`);
    try {
      const res = await fetch('/api/stats', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'X-Dashboard-Key': storedKey,
        },
        body: JSON.stringify({
          type: 'order',
          id: order.id,
          order_ref: order.order_ref,
          status: nextStatus,
        }),
      });
      if (res.ok) {
        await fetchStats(storedKey, days);
      }
    } catch {
      // Keep UI responsive on transient errors
    } finally {
      setUpdatingOrderKey('');
    }
  };

  const orders = useMemo(
    () =>
      Array.isArray(data?.recentOrders)
        ? data.recentOrders
        : Array.isArray(data?.orders)
          ? data.orders
          : [],
    [data]
  );
  const leads = useMemo(
    () =>
      Array.isArray(data?.recentLeads)
        ? data.recentLeads
        : Array.isArray(data?.leads)
          ? data.leads
          : [],
    [data]
  );

  const summary = useMemo(() => {
    const raw = data?.range || data?.summary || data || {};

    const uniqueVisits = Number(raw.visits ?? raw.unique_visits ?? raw.uniqueVisits ?? 0);
    const pageViews = Number(raw.pageViews ?? raw.page_views ?? 0);
    const addToCarts = Number(raw.addToCarts ?? raw.add_to_cart ?? 0);
    const rawRate = raw.add_to_cart_rate ?? raw.addToBagRate;
    const addToBagRate =
      rawRate !== undefined && rawRate !== null
        ? Number(rawRate)
        : uniqueVisits > 0
          ? Number(((addToCarts / uniqueVisits) * 100).toFixed(1))
          : 0;

    const whatsappOrders = Number(
      raw.whatsappOrders ?? raw.whatsapp_orders ?? orders.length
    );
    const computedConfirmedRev = orders
      .filter((o) => {
        const st = String(o.status || '').toLowerCase();
        return st === 'confirmed' || st === 'shipped';
      })
      .reduce((sum, o) => sum + (Number(o.total_inr) || 0), 0);
    const confirmedRevenue = Number(
      raw.confirmedRevenue ?? raw.confirmed_revenue_inr ?? computedConfirmedRev
    );
    const leadsCount = Number(raw.leadsCount ?? raw.leads_count ?? leads.length);

    return {
      uniqueVisits,
      pageViews,
      addToBagRate,
      whatsappOrders,
      confirmedRevenue,
      leadsCount,
    };
  }, [data, orders, leads]);

  const dailySeries = useMemo(
    () => (Array.isArray(data?.dailySeries) ? data.dailySeries : Array.isArray(data?.daily) ? data.daily : []),
    [data]
  );
  const sources = useMemo(() => (Array.isArray(data?.sources) ? data.sources : []), [data]);
  const topPages = useMemo(
    () => (Array.isArray(data?.topPages) ? data.topPages : Array.isArray(data?.top_pages) ? data.top_pages : []),
    [data]
  );
  const topProducts = useMemo(
    () =>
      Array.isArray(data?.topProducts)
        ? data.topProducts
        : Array.isArray(data?.top_products)
          ? data.top_products
          : [],
    [data]
  );

  const maxSourceCount = Math.max(
    1,
    ...sources.map((s) => Number(s.visits ?? s.count ?? 0))
  );

  const cardStyle = {
    background: '#FFFFFF',
    border: '1px solid rgba(17, 17, 16, 0.1)',
    borderRadius: '14px',
    padding: '18px 20px',
    boxShadow: '0 6px 20px rgba(17, 17, 16, 0.04)',
  };

  if (!storedKey) {
    return (
      <main
        style={{
          minHeight: '100vh',
          background: '#E8E0D0',
          color: '#111110',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: '420px',
            background: '#111110',
            color: '#F5F0E8',
            borderRadius: '18px',
            padding: '28px',
            boxShadow: '0 24px 60px rgba(0, 0, 0, 0.25)',
          }}
        >
          <div
            style={{
              fontSize: '0.7rem',
              fontWeight: 800,
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
              color: '#C9561E',
              marginBottom: '6px',
            }}
          >
            TABLETREX INDIA · PRIVATE CONSOLE
          </div>
          <h1 style={{ margin: '0 0 8px', fontSize: '1.5rem', fontWeight: 800 }}>
            Owner Live Visits &amp; Orders
          </h1>
          <p style={{ margin: '0 0 20px', fontSize: '0.86rem', color: 'rgba(245,240,232,0.72)', lineHeight: 1.5 }}>
            Enter your TableTrex dashboard secret key to view live Cloudflare D1 storefront traffic,
            WhatsApp orders, and player consultation leads.
          </p>

          <form onSubmit={handleUnlock} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <input
              type="password"
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              placeholder="Enter X-Dashboard-Key"
              aria-label="Dashboard secret key"
              style={{
                width: '100%',
                padding: '12px 14px',
                borderRadius: '10px',
                border: '1px solid rgba(255,255,255,0.2)',
                background: '#1C1C1A',
                color: '#FFFFFF',
                fontSize: '0.9rem',
                boxSizing: 'border-box',
              }}
            />

            {error && (
              <div role="alert" style={{ fontSize: '0.8rem', fontWeight: 600, color: '#FF7A59' }}>
                {error}
              </div>
            )}

            <button
              type="submit"
              style={{
                padding: '12px 18px',
                borderRadius: '10px',
                border: 'none',
                background: '#C9561E',
                color: '#FFFFFF',
                fontSize: '0.82rem',
                fontWeight: 800,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                cursor: 'pointer',
              }}
            >
              Unlock Console →
            </button>
          </form>

          <div style={{ marginTop: '18px', textAlign: 'center' }}>
            <Link
              href="/"
              style={{
                color: 'rgba(245,240,232,0.68)',
                fontSize: '0.78rem',
                textDecoration: 'underline',
              }}
            >
              ← Return to TableTrex Store
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main
      style={{
        minHeight: '100vh',
        background: '#E8E0D0',
        color: '#111110',
        padding: '24px 20px 64px',
      }}
    >
      <div style={{ maxWidth: '1280px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {/* Header Bar */}
        <header
          style={{
            background: '#111110',
            color: '#F5F0E8',
            borderRadius: '16px',
            padding: '18px 22px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '14px',
            }}
          >
            <div>
              <div
                style={{
                  fontSize: '0.68rem',
                  fontWeight: 800,
                  letterSpacing: '0.14em',
                  textTransform: 'uppercase',
                  color: '#C9561E',
                }}
              >
                TABLETREX.IN · LIVE STORE TELEMETRY
              </div>
              <h1 style={{ margin: '2px 0 0', fontSize: '1.45rem', fontWeight: 800 }}>
                Owner Visits, Orders &amp; Marketing Console
              </h1>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
              {[
                { label: 'Today', value: 1 },
                { label: '7 Days', value: 7 },
                { label: '30 Days', value: 30 },
              ].map((opt) => {
                const active = days === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setDays(opt.value)}
                    style={{
                      padding: '8px 13px',
                      borderRadius: '999px',
                      border: active ? '1px solid #C9561E' : '1px solid rgba(255,255,255,0.2)',
                      background: active ? '#C9561E' : 'transparent',
                      color: '#FFFFFF',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {opt.label}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => fetchStats(storedKey, days)}
                disabled={isRefreshing}
                style={{
                  padding: '8px 14px',
                  borderRadius: '999px',
                  border: '1px solid rgba(255,255,255,0.25)',
                  background: 'rgba(255,255,255,0.08)',
                  color: '#FFFFFF',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {isRefreshing ? 'Refreshing…' : '↻ Refresh'}
              </button>

              <button
                type="button"
                onClick={handleLock}
                style={{
                  padding: '8px 12px',
                  borderRadius: '999px',
                  border: '1px solid rgba(255,255,255,0.2)',
                  background: 'transparent',
                  color: 'rgba(245,240,232,0.75)',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Lock
              </button>
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Stats Dashboard Sections"
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '8px',
              paddingTop: '12px',
              borderTop: '1px solid rgba(255,255,255,0.12)',
            }}
          >
            {[
              { id: 'telemetry', label: 'Live Telemetry & Orders' },
              { id: 'marketing', label: '5 Free Marketing Bots & Posters' },
            ].map((tab) => {
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    padding: '9px 16px',
                    borderRadius: '10px',
                    border: isSelected ? '1px solid #C9561E' : '1px solid rgba(255,255,255,0.16)',
                    background: isSelected ? '#C9561E' : 'rgba(255,255,255,0.06)',
                    color: '#FFFFFF',
                    fontSize: '0.78rem',
                    fontWeight: 800,
                    letterSpacing: '0.02em',
                    cursor: 'pointer',
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </header>

        {error && (
          <div
            role="alert"
            style={{
              padding: '14px 18px',
              borderRadius: '12px',
              background: '#FFF4F2',
              border: '1px solid rgba(180, 35, 24, 0.35)',
              color: '#912018',
              fontSize: '0.86rem',
              fontWeight: 600,
            }}
          >
            {error}
          </div>
        )}

        {activeTab === 'marketing' ? (
          <MarketingKitTab
            storedKey={storedKey}
            statsData={data}
            onRefresh={() => fetchStats(storedKey, days)}
          />
        ) : (
          <>

        {/* KPI Cards */}
        <section
          aria-label="Storefront Key Performance Metrics"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '12px',
          }}
        >
          {[
            { label: 'Unique Visits', value: summary.uniqueVisits.toLocaleString('en-IN'), accent: '#111110' },
            { label: 'Page Views', value: summary.pageViews.toLocaleString('en-IN'), accent: '#111110' },
            { label: 'Add-to-Bag Rate', value: `${summary.addToBagRate}%`, accent: '#C9561E' },
            { label: 'WhatsApp Orders', value: summary.whatsappOrders.toLocaleString('en-IN'), accent: '#1B8A4B' },
            { label: 'Confirmed Revenue', value: formatInr(summary.confirmedRevenue), accent: '#1B8A4B' },
            { label: 'Leads', value: summary.leadsCount.toLocaleString('en-IN'), accent: '#C9561E' },
          ].map((kpi) => (
            <div key={kpi.label} style={cardStyle}>
              <div
                style={{
                  fontSize: '0.68rem',
                  fontWeight: 800,
                  letterSpacing: '0.09em',
                  textTransform: 'uppercase',
                  color: '#6B6558',
                  marginBottom: '6px',
                }}
              >
                {kpi.label}
              </div>
              <div style={{ fontSize: '1.65rem', fontWeight: 800, color: kpi.accent }}>
                {data ? kpi.value : '—'}
              </div>
            </div>
          ))}
        </section>

        {/* Chart + Traffic Sources */}
        <section
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: '16px',
          }}
        >
          <div style={{ ...cardStyle, gridColumn: 'span 1' }}>
            <h2 style={{ margin: '0 0 12px', fontSize: '1.05rem', fontWeight: 800 }}>
              Daily Visits vs WhatsApp Orders ({days}d)
            </h2>
            <DailyVisitsOrdersChart daily={dailySeries} />
          </div>

          <div style={cardStyle}>
            <h2 style={{ margin: '0 0 12px', fontSize: '1.05rem', fontWeight: 800 }}>
              Traffic Sources
            </h2>
            {sources.length === 0 ? (
              <p style={{ margin: 0, fontSize: '0.84rem', color: '#6B6558' }}>
                No traffic source breakdown recorded yet.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {sources.map((src, idx) => {
                  const label = src.source_label || src.source || src.label || 'Direct';
                  const count = Number(src.visits ?? src.count ?? 0);
                  const pct = Math.max(4, Math.round((count / maxSourceCount) * 100));
                  return (
                    <div key={`${label}-${idx}`}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: '0.8rem',
                          fontWeight: 700,
                          marginBottom: '4px',
                        }}
                      >
                        <span>{label}</span>
                        <span>{count.toLocaleString('en-IN')}</span>
                      </div>
                      <div
                        style={{
                          height: '7px',
                          borderRadius: '999px',
                          background: '#EFE7D8',
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            width: `${pct}%`,
                            height: '100%',
                            background: label.includes('ChatGPT') || label.includes('Perplexity')
                              ? '#1B8A4B'
                              : '#C9561E',
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Top Viewed Pages & Top Products */}
        <section
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '16px',
          }}
        >
          <div style={cardStyle}>
            <h2 style={{ margin: '0 0 12px', fontSize: '1.05rem', fontWeight: 800 }}>
              Top Viewed Pages
            </h2>
            {topPages.length === 0 ? (
              <p style={{ margin: 0, fontSize: '0.84rem', color: '#6B6558' }}>
                No page views recorded yet.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {topPages.map((pg, idx) => (
                  <div
                    key={`${pg.path}-${idx}`}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '8px 10px',
                      borderRadius: '8px',
                      background: '#FAF7F2',
                      fontSize: '0.8rem',
                      gap: '12px',
                    }}
                  >
                    <span style={{ fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {pg.path || '/'}
                    </span>
                    <span style={{ fontWeight: 800, color: '#C9561E', flexShrink: 0 }}>
                      {Number(pg.views ?? pg.count ?? 0).toLocaleString('en-IN')} views
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div style={cardStyle}>
            <h2 style={{ margin: '0 0 12px', fontSize: '1.05rem', fontWeight: 800 }}>
              Top Products (Views &amp; Bag Adds)
            </h2>
            {topProducts.length === 0 ? (
              <p style={{ margin: 0, fontSize: '0.84rem', color: '#6B6558' }}>
                No product events recorded yet.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {topProducts.map((prod, idx) => (
                  <div
                    key={`${prod.product_id || prod.product_name}-${idx}`}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '8px 10px',
                      borderRadius: '8px',
                      background: '#FAF7F2',
                      fontSize: '0.8rem',
                      gap: '12px',
                    }}
                  >
                    <span style={{ fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {prod.product_name || prod.name || prod.product_id || 'Product'}
                    </span>
                    <span style={{ fontWeight: 800, color: '#111110', flexShrink: 0 }}>
                      {Number(prod.views ?? 0)} views · {Number(prod.carts ?? prod.add_to_cart ?? prod.adds ?? 0)} adds
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* WhatsApp Orders Table */}
        <section style={cardStyle}>
          <h2 style={{ margin: '0 0 14px', fontSize: '1.1rem', fontWeight: 800 }}>
            WhatsApp Orders ({orders.length})
          </h2>

          {orders.length === 0 ? (
            <p style={{ margin: 0, fontSize: '0.85rem', color: '#6B6558' }}>
              No WhatsApp orders initiated in this window yet.
            </p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid rgba(17,17,16,0.12)', color: '#6B6558', textTransform: 'uppercase', fontSize: '0.68rem', letterSpacing: '0.07em' }}>
                    <th style={{ padding: '10px 8px' }}>Order Ref &amp; Time</th>
                    <th style={{ padding: '10px 8px' }}>Customer</th>
                    <th style={{ padding: '10px 8px' }}>Items &amp; Setup</th>
                    <th style={{ padding: '10px 8px' }}>Total</th>
                    <th style={{ padding: '10px 8px' }}>Status</th>
                    <th style={{ padding: '10px 8px' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order, idx) => {
                    const rowId = order.id || order.order_ref || idx;
                    const items = parseOrderItems(order.items ?? order.items_json);
                    const statusKey = String(order.status || 'initiated').toLowerCase();
                    const badge = STATUS_BADGE_MAP[statusKey] || STATUS_BADGE_MAP.initiated;
                    const isConfirmedOrShipped =
                      statusKey === 'confirmed' || statusKey === 'paid' || statusKey === 'shipped';
                    const waPhone = normalizePhoneForWa(order.customer_phone);
                    const waText = encodeURIComponent(
                      `Hi ${order.customer_name || 'there'}! Regarding your TableTrex order ${order.order_ref || ''} (${formatInr(order.total_inr)}): `
                    );

                    return (
                      <tr key={rowId} style={{ borderBottom: '1px solid rgba(17,17,16,0.08)', verticalAlign: 'top' }}>
                        <td style={{ padding: '12px 8px', whiteSpace: 'nowrap' }}>
                          <div style={{ fontWeight: 800 }}>{order.order_ref || `#${rowId}`}</div>
                          <div style={{ fontSize: '0.72rem', color: '#6B6558' }}>
                            {formatDateTimeIst(order.created_at ?? order.ts)}
                          </div>
                        </td>
                        <td style={{ padding: '12px 8px' }}>
                          <div style={{ fontWeight: 700 }}>{order.customer_name || 'Guest'}</div>
                          <div style={{ fontSize: '0.73rem', color: '#6B6558' }}>
                            {order.customer_phone || 'No phone'} · {order.city_pincode || 'India'}
                          </div>
                          <div style={{ fontSize: '0.7rem', color: '#6B6558' }}>
                            {order.payment_method || 'UPI'}
                            {order.promo_code ? ` · Promo: ${order.promo_code}` : ''}
                          </div>
                        </td>
                        <td style={{ padding: '12px 8px', minWidth: '210px' }}>
                          {items.length > 0 ? (
                            items.map((it, i) => (
                              <div key={i} style={{ marginBottom: '2px' }}>
                                {it.qty || 1}× {it.name || it.id}
                              </div>
                            ))
                          ) : (
                            <span>Catalog order</span>
                          )}
                          {Boolean(order.free_assembly) && (
                            <span
                              style={{
                                display: 'inline-block',
                                marginTop: '4px',
                                fontSize: '0.66rem',
                                fontWeight: 700,
                                padding: '2px 7px',
                                borderRadius: '999px',
                                background: '#EFE7D8',
                              }}
                            >
                              Free VOC Assembly
                            </span>
                          )}
                        </td>
                        <td style={{ padding: '12px 8px', fontWeight: 800, whiteSpace: 'nowrap' }}>
                          {formatInr(order.total_inr)}
                        </td>
                        <td style={{ padding: '12px 8px', whiteSpace: 'nowrap' }}>
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '4px 9px',
                              borderRadius: '999px',
                              background: badge.bg,
                              color: badge.color,
                              fontSize: '0.7rem',
                              fontWeight: 800,
                            }}
                          >
                            {badge.label}
                          </span>
                        </td>
                        <td style={{ padding: '12px 8px', whiteSpace: 'nowrap' }}>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                            <button
                              type="button"
                              disabled={
                                isConfirmedOrShipped ||
                                updatingOrderKey === `${order.id || order.order_ref}:confirmed`
                              }
                              onClick={() => handleOrderStatus(order, 'confirmed')}
                              style={{
                                padding: '6px 10px',
                                borderRadius: '8px',
                                border: 'none',
                                background: isConfirmedOrShipped ? '#E4DFD3' : '#1B8A4B',
                                color: isConfirmedOrShipped ? '#6B6558' : '#FFFFFF',
                                fontSize: '0.7rem',
                                fontWeight: 700,
                                cursor: isConfirmedOrShipped ? 'default' : 'pointer',
                              }}
                            >
                              Confirm Order
                            </button>

                            <button
                              type="button"
                              disabled={
                                statusKey === 'shipped' ||
                                updatingOrderKey === `${order.id || order.order_ref}:shipped`
                              }
                              onClick={() => handleOrderStatus(order, 'shipped')}
                              style={{
                                padding: '6px 10px',
                                borderRadius: '8px',
                                border: 'none',
                                background: statusKey === 'shipped' ? '#E4DFD3' : '#111110',
                                color: statusKey === 'shipped' ? '#6B6558' : '#FFFFFF',
                                fontSize: '0.7rem',
                                fontWeight: 700,
                                cursor: statusKey === 'shipped' ? 'default' : 'pointer',
                              }}
                            >
                              Mark Shipped
                            </button>

                            {waPhone && (
                              <a
                                href={`https://wa.me/${waPhone}?text=${waText}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{
                                  padding: '6px 10px',
                                  borderRadius: '8px',
                                  background: '#25D366',
                                  color: '#111110',
                                  textDecoration: 'none',
                                  fontSize: '0.7rem',
                                  fontWeight: 800,
                                }}
                              >
                                Reply WhatsApp
                              </a>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Leads Table */}
        <section style={cardStyle}>
          <h2 style={{ margin: '0 0 14px', fontSize: '1.1rem', fontWeight: 800 }}>
            Consultation, Newsletter &amp; Academy Leads ({leads.length})
          </h2>

          {leads.length === 0 ? (
            <p style={{ margin: 0, fontSize: '0.85rem', color: '#6B6558' }}>
              No leads captured in this window yet.
            </p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid rgba(17,17,16,0.12)', color: '#6B6558', textTransform: 'uppercase', fontSize: '0.68rem', letterSpacing: '0.07em' }}>
                    <th style={{ padding: '10px 8px' }}>Date</th>
                    <th style={{ padding: '10px 8px' }}>Type</th>
                    <th style={{ padding: '10px 8px' }}>Contact</th>
                    <th style={{ padding: '10px 8px' }}>Details</th>
                    <th style={{ padding: '10px 8px' }}>Source</th>
                    <th style={{ padding: '10px 8px' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {leads.map((lead, idx) => {
                    const waPhone = normalizePhoneForWa(lead.phone);
                    const waText = encodeURIComponent(
                      `Hi ${lead.name || 'there'}! Thanks for contacting TableTrex regarding ${lead.looking_for || 'your TT gear inquiry'}. `
                    );
                    return (
                      <tr key={lead.id || idx} style={{ borderBottom: '1px solid rgba(17,17,16,0.08)', verticalAlign: 'top' }}>
                        <td style={{ padding: '11px 8px', whiteSpace: 'nowrap', color: '#6B6558' }}>
                          {formatDateTimeIst(lead.created_at ?? lead.ts)}
                        </td>
                        <td style={{ padding: '11px 8px', whiteSpace: 'nowrap' }}>
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '3px 8px',
                              borderRadius: '999px',
                              background: '#EFE7D8',
                              fontSize: '0.7rem',
                              fontWeight: 800,
                              textTransform: 'capitalize',
                            }}
                          >
                            {lead.lead_type || 'consultation'}
                          </span>
                        </td>
                        <td style={{ padding: '11px 8px' }}>
                          <div style={{ fontWeight: 700 }}>{lead.name || lead.email || 'Visitor'}</div>
                          <div style={{ fontSize: '0.73rem', color: '#6B6558' }}>
                            {lead.phone || lead.email || '—'}
                            {lead.city_pincode ? ` · ${lead.city_pincode}` : ''}
                          </div>
                        </td>
                        <td style={{ padding: '11px 8px', minWidth: '200px' }}>
                          <div>{lead.looking_for || '—'}</div>
                          {(lead.level || lead.budget) && (
                            <div style={{ fontSize: '0.72rem', color: '#6B6558' }}>
                              {[lead.level, lead.budget].filter(Boolean).join(' · ')}
                            </div>
                          )}
                        </td>
                        <td style={{ padding: '11px 8px', whiteSpace: 'nowrap', fontSize: '0.75rem' }}>
                          {lead.source_label || lead.source || 'Direct'}
                        </td>
                        <td style={{ padding: '11px 8px', whiteSpace: 'nowrap' }}>
                          {waPhone ? (
                            <a
                              href={`https://wa.me/${waPhone}?text=${waText}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{
                                padding: '6px 10px',
                                borderRadius: '8px',
                                background: '#25D366',
                                color: '#111110',
                                textDecoration: 'none',
                                fontSize: '0.7rem',
                                fontWeight: 800,
                              }}
                            >
                              Reply WhatsApp
                            </a>
                          ) : (
                            <span style={{ fontSize: '0.72rem', color: '#6B6558' }}>Email / Saved</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
          </>
        )}
      </div>
    </main>
  );
}

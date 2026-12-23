'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ALL_PRODUCTS } from '@/data/allProducts';
import { PRO_COMBOS } from '@/data/combos';
import { WHATSAPP_PHONE } from '@/utils/whatsapp';
import { formatINR } from '@/utils/pricing';
import { getAttribution, inferSourceLabel, sendTelemetry, trackEvent } from '@/utils/analytics';
import { addProductToCart, openStoreDrawer, usePersistentCart } from '@/utils/storeStorage';

const BUDGET_OPTIONS = [
  { id: 'under-2k', label: 'Under ₹2k', min: 0, max: 1999 },
  { id: '2k-5k', label: '₹2k–5k', min: 2000, max: 5000 },
  { id: '5k-12k', label: '₹5k–12k', min: 5001, max: 12000 },
  { id: 'pro-12k', label: 'Pro ₹12k+', min: 12001, max: Infinity },
];

const STYLE_OPTIONS = ['Spin', 'Speed', 'Control', 'Long Pips'];

const PRO_COMBO_FEATURED_IDS = new Set(
  PRO_COMBOS.flatMap((c) => [c.bladeId, c.fhRubberId, c.bhRubberId]).filter(Boolean)
);

const PLAYABLE_PRODUCTS = ALL_PRODUCTS.filter((p) =>
  ['Ready Bats', 'Rubbers', 'Blades'].includes(p.category)
);

function scoreProductForFinder(product, style, budgetId) {
  const text = `${product.name || ''} ${product.specs || ''} ${product.desc || ''} ${product.category || ''} ${product.brand || ''}`.toLowerCase();
  let score = (Number(product.rating) || 4.5) * 2 + Math.min(8, (Number(product.reviews) || 0) / 35);

  if (PRO_COMBO_FEATURED_IDS.has(product.id)) {
    score += 10;
  }

  if (style === 'Spin') {
    if (/dignics 09|tenergy 05|fastarc g1|fastarc|hurricane|hybrid k3|bluegrip|glayzer 09c|mx-p|bluestorm|baracuda|spin|loop|tacky/.test(text)) {
      score += 50;
    }
    if (/timo boll alc|timoboll alc|fan zhendong alc|korbel|powerwood|acuda s1|rakza|rozena|magic carbon|liga/.test(text)) {
      score += 24;
    }
    if (/anti|spike|feint|fient|grass|defplay|diode|divode/.test(text)) {
      score -= 45;
    }
  } else if (style === 'Speed') {
    if (/viscaria|super alc|super zlc|mizutani|carbospeed|primorac carbon|sardius|tenergy 64|dignics 64|bluefire m1|blue fire m1|bluestorm z1|zyre|speed|off\+/.test(text)) {
      score += 52;
    }
    if (/alc|zlc|carbon|mx-p|powergrip|power grip|velociti|violin/.test(text)) {
      score += 24;
    }
    if (/def|chop|anti|spike|feint|fient|grass|allplay|control/.test(text)) {
      score -= 40;
    }
  } else if (style === 'Control') {
    if (/ovtcharov|innerforce|allplay|primorac fl|korbel|acoustic|flyatt|flextra|glayzer|wakaba|timo boll 1000|timo boll 2000|alexis lebrun|all\+/.test(text)) {
      score += 50;
    }
    if (/all-round|all|5-ply|soft|fx|control|desto f3/.test(text)) {
      score += 20;
    }
    if (/super zlc|carbospeed|off\+|spike|grass|fient|feint/.test(text)) {
      score -= 30;
    }
  } else if (style === 'Long Pips') {
    if (/spike p1|spike p2|grass d\.tecs|grass d\.techs|fient long|feint long|super anti/.test(text)) {
      score += 85;
    } else if (/diode|divode|defplay|tackiness chop|tackness chop/.test(text)) {
      score += 65;
    } else if (/def|anti|pips|chop|ovtcharov|innerforce/.test(text)) {
      score += 25;
    }
    if (/carbospeed|super zlc|off\+/.test(text)) {
      score -= 30;
    }
  }

  // Gentle budget-fit & mid-range bias so Under ₹2k doesn't over-index on ₹400 entry toys
  const price = Number(product.numericPrice) || 0;
  if (budgetId === 'under-2k') {
    if (price >= 1200) score += 12;
    if (product.category === 'Ready Bats' && style !== 'Long Pips') score += 8;
  } else if (budgetId === '2k-5k' || budgetId === '5k-12k') {
    if (product.category === 'Rubbers' || product.category === 'Blades') score += 10;
  }

  return score;
}

function computeTopPicks(budgetId, style) {
  const bucket = BUDGET_OPTIONS.find((b) => b.id === budgetId) || BUDGET_OPTIONS[1];
  let pool = PLAYABLE_PRODUCTS.filter(
    (p) => (Number(p.numericPrice) || 0) >= bucket.min && (Number(p.numericPrice) || 0) <= bucket.max
  );

  if (pool.length < 2) {
    pool = PLAYABLE_PRODUCTS;
  }

  const ranked = [...pool].sort(
    (a, b) => scoreProductForFinder(b, style, budgetId) - scoreProductForFinder(a, style, budgetId)
  );

  return ranked.slice(0, 2);
}

function WhatsAppIcon({ size = 15 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2zm5.78 14.12c-.24.68-1.39 1.31-1.92 1.39-.5.08-1.14.12-3.69-.93-3.26-1.35-5.36-4.66-5.52-4.88-.16-.22-1.32-1.76-1.32-3.36s.84-2.39 1.14-2.72c.3-.33.66-.41.88-.41.22 0 .44 0 .63.01.2.01.47-.08.74.56.27.66.93 2.27 1.01 2.44.08.16.14.36.03.58-.11.22-.16.36-.33.56-.16.2-.35.45-.5.6-.16.16-.33.34-.14.67.19.33.84 1.39 1.8 2.25 1.24 1.1 2.28 1.44 2.61 1.6.33.16.52.14.71-.08.19-.22.82-.96 1.04-1.29.22-.33.44-.27.74-.16.3.11 1.92.9 2.25 1.06.33.16.55.25.63.39.08.14.08.82-.16 1.5z" />
    </svg>
  );
}

export default function FloatingConcierge() {
  const pathname = usePathname();
  const [, setCart] = usePersistentCart();
  const [isOpen, setIsOpen] = useState(false);
  const [budgetId, setBudgetId] = useState('2k-5k');
  const [style, setStyle] = useState('Spin');
  const [addedId, setAddedId] = useState('');

  const activeBudget = useMemo(
    () => BUDGET_OPTIONS.find((b) => b.id === budgetId) || BUDGET_OPTIONS[1],
    [budgetId]
  );

  const topPicks = useMemo(() => computeTopPicks(budgetId, style), [budgetId, style]);

  if (pathname?.startsWith('/stats')) {
    return null;
  }

  const emitRecommendationTelemetry = (nextBudgetId, nextStyle, nextPicks) => {
    const budgetObj = BUDGET_OPTIONS.find((b) => b.id === nextBudgetId) || BUDGET_OPTIONS[1];
    sendTelemetry({
      event_type: 'bot_recommend',
      path: pathname || '/',
      meta_json: JSON.stringify({
        budget: budgetObj.label,
        style: nextStyle,
        picks: nextPicks.map((p) => ({
          id: p.id,
          name: p.name,
          price: p.numericPrice,
        })),
      }),
    });
  };

  const handleBudgetSelect = (nextBudgetId) => {
    if (nextBudgetId === budgetId) return;
    setBudgetId(nextBudgetId);
    const nextPicks = computeTopPicks(nextBudgetId, style);
    emitRecommendationTelemetry(nextBudgetId, style, nextPicks);
  };

  const handleStyleSelect = (nextStyle) => {
    if (nextStyle === style) return;
    setStyle(nextStyle);
    const nextPicks = computeTopPicks(budgetId, nextStyle);
    emitRecommendationTelemetry(budgetId, nextStyle, nextPicks);
  };

  const handleAddToBag = (product) => {
    if (!product) return;
    const itemToAdd = {
      ...product,
      selectedOptions: {
        'TrexBot Match': `${activeBudget.label} · ${style}`,
      },
    };

    setCart((prev) => addProductToCart(prev, itemToAdd, 1));

    const unitPrice = Number(product.numericPrice) || 0;
    trackEvent('add_to_cart', {
      currency: 'INR',
      value: unitPrice,
      items: [
        {
          item_id: product.id,
          item_name: product.name,
          item_brand: product.brand,
          item_category: product.category,
          price: unitPrice,
          quantity: 1,
        },
      ],
    });

    openStoreDrawer('cart');
    setAddedId(product.id);
    setTimeout(() => {
      setAddedId((prev) => (prev === product.id ? '' : prev));
    }, 1500);
  };

  const buildCoachWhatsAppUrl = () => {
    const currentPath =
      pathname || (typeof window !== 'undefined' ? window.location.pathname : '/');
    const attrib = getAttribution();
    const sourceLabel = inferSourceLabel(attrib);

    const pickLines = topPicks.map(
      (p, idx) =>
        `${idx + 1}. ${p.name} (${formatINR(p.numericPrice)} · ${p.discountPercent || 47}% OFF)`
    );

    const lines = [
      'Hi TableTrex! I am ready to buy and would like to confirm stock & payment QR for:',
      '',
      `💰 Budget: ${activeBudget.label}`,
      `🏓 Play Style: ${style}`,
      '✨ Selected Picks:',
      ...pickLines,
      '',
      `🔗 Page: ${currentPath}`,
      sourceLabel && sourceLabel !== 'Direct' ? `📣 Source: ${sourceLabel}` : null,
      '',
      'Please share availability & payment QR to place this order.',
    ].filter(Boolean);

    return `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(lines.join('\n'))}`;
  };

  if (!isOpen) {
    return (
      <div className="trex-concierge-anchor">
        <style>{`
          .trex-concierge-anchor {
            position: fixed;
            right: 16px;
            bottom: 16px;
            z-index: 950;
            max-width: calc(100vw - 32px);
          }
          .trex-concierge-pill {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 9px;
            background: rgba(17, 17, 16, 0.96);
            color: #F5F0E8;
            border: 1px solid rgba(245, 240, 232, 0.2);
            border-radius: 999px;
            padding: 10px 16px 10px 13px;
            font-size: 0.76rem;
            font-weight: 800;
            letter-spacing: 0.02em;
            white-space: nowrap;
            box-shadow: 0 14px 34px rgba(0, 0, 0, 0.34);
            backdrop-filter: blur(10px);
            cursor: pointer;
          }
          .trex-pill-desktop {
            display: inline-flex;
            align-items: center;
            gap: 9px;
          }
          .trex-bubble-mobile {
            display: none;
            position: relative;
            align-items: center;
            justify-content: center;
            width: 100%;
            height: 100%;
          }
          @media (max-width: 640px) {
            .trex-concierge-anchor {
              right: 14px;
              bottom: 14px;
            }
            .trex-concierge-pill {
              width: 44px;
              height: 44px;
              min-width: 44px;
              min-height: 44px;
              flex-shrink: 0;
              padding: 0;
              border-radius: 999px;
              box-shadow: 0 10px 26px rgba(0, 0, 0, 0.38);
            }
            .trex-pill-desktop {
              display: none;
            }
            .trex-bubble-mobile {
              display: inline-flex;
            }
          }
        `}</style>
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Ask TrexBot for gear help"
          className="trex-concierge-pill"
        >
          <span className="trex-pill-desktop">
            <span
              aria-hidden="true"
              style={{
                width: '8px',
                height: '8px',
                borderRadius: '999px',
                background: '#25D366',
                boxShadow: '0 0 0 3px rgba(37, 211, 102, 0.22)',
                flexShrink: 0,
              }}
            />
            <span style={{ color: '#25D366', display: 'inline-flex' }}>
              <WhatsAppIcon size={15} />
            </span>
            <span>Ask TrexBot</span>
          </span>
          <span className="trex-bubble-mobile" aria-hidden="true">
            <span style={{ color: '#25D366', display: 'inline-flex' }}>
              <WhatsAppIcon size={20} />
            </span>
            <span
              style={{
                position: 'absolute',
                top: '6px',
                right: '6px',
                width: '7px',
                height: '7px',
                borderRadius: '999px',
                background: '#25D366',
                boxShadow: '0 0 0 2px #111110',
                pointerEvents: 'none',
              }}
            />
          </span>
        </button>
      </div>
    );
  }

  return (
    <aside
      aria-label="TrexBot 24/7 Equipment Finder"
      style={{
        position: 'fixed',
        right: '16px',
        bottom: '16px',
        zIndex: 1050,
        width: 'min(340px, calc(100vw - 32px))',
        maxWidth: '340px',
        maxHeight: 'min(580px, calc(100svh - 24px))',
        background: '#111110',
        color: '#F5F0E8',
        border: '1px solid rgba(245, 240, 232, 0.18)',
        borderRadius: '14px',
        overflowY: 'auto',
        overflowX: 'hidden',
        overscrollBehavior: 'contain',
        boxShadow: '0 22px 48px rgba(0, 0, 0, 0.42)',
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          padding: '11px 14px',
          borderBottom: '1px solid rgba(245, 240, 232, 0.12)',
          background: '#171715',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span
            aria-hidden="true"
            style={{
              width: '8px',
              height: '8px',
              borderRadius: '999px',
              background: '#25D366',
              boxShadow: '0 0 0 3px rgba(37, 211, 102, 0.2)',
            }}
          />
          <div>
            <div style={{ fontSize: '0.78rem', fontWeight: 800, letterSpacing: '0.03em' }}>
              TrexBot · Gear Help
            </div>
            <div style={{ fontSize: '0.65rem', color: 'rgba(245, 240, 232, 0.65)' }}>
              Order enquiries only — message when ready to buy.
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setIsOpen(false)}
          aria-label="Minimize TrexBot finder"
          style={{
            width: '26px',
            height: '26px',
            borderRadius: '999px',
            border: '1px solid rgba(245, 240, 232, 0.16)',
            background: 'rgba(255, 255, 255, 0.06)',
            color: '#F5F0E8',
            fontSize: '0.74rem',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          ✕
        </button>
      </div>

      {/* Body */}
      <div
        style={{
          padding: '12px 14px 14px',
          background: '#F5F0E8',
          color: '#111110',
        }}
      >
        {/* Budget Picker */}
        <div style={{ marginBottom: '10px' }}>
          <div
            style={{
              fontSize: '0.64rem',
              fontWeight: 800,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: '#6B6558',
              marginBottom: '5px',
            }}
          >
            1. Budget (INR)
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '4px' }}>
            {BUDGET_OPTIONS.map((opt) => {
              const active = opt.id === budgetId;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleBudgetSelect(opt.id)}
                  style={{
                    padding: '6px 4px',
                    borderRadius: '6px',
                    border: active ? '1px solid #C9561E' : '1px solid rgba(17, 17, 16, 0.16)',
                    background: active ? '#C9561E' : '#FFFFFF',
                    color: active ? '#FFFFFF' : '#111110',
                    fontSize: '0.65rem',
                    fontWeight: 800,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Style Picker */}
        <div style={{ marginBottom: '11px' }}>
          <div
            style={{
              fontSize: '0.64rem',
              fontWeight: 800,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: '#6B6558',
              marginBottom: '5px',
            }}
          >
            2. Playing Style
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '4px' }}>
            {STYLE_OPTIONS.map((opt) => {
              const active = opt === style;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handleStyleSelect(opt)}
                  style={{
                    padding: '6px 4px',
                    borderRadius: '6px',
                    border: active ? '1px solid #111110' : '1px solid rgba(17, 17, 16, 0.16)',
                    background: active ? '#111110' : '#FFFFFF',
                    color: active ? '#F5F0E8' : '#111110',
                    fontSize: '0.65rem',
                    fontWeight: 800,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        </div>

        {/* Top 2 Verified Picks */}
        <div
          style={{
            fontSize: '0.64rem',
            fontWeight: 800,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            color: '#6B6558',
            marginBottom: '6px',
          }}
        >
          Top 2 Verified Picks · {activeBudget.label} · {style}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '7px', marginBottom: '11px' }}>
          {topPicks.map((product) => {
            const discount = product.discountPercent || 47;
            const isAdded = addedId === product.id;
            return (
              <div
                key={product.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '9px',
                  padding: '8px',
                  background: '#FFFFFF',
                  border: '1px solid rgba(17, 17, 16, 0.12)',
                  borderRadius: '9px',
                }}
              >
                <Link
                  href={`/products/${product.id}`}
                  style={{
                    display: 'inline-flex',
                    flexShrink: 0,
                    borderRadius: '6px',
                    overflow: 'hidden',
                    border: '1px solid rgba(17, 17, 16, 0.08)',
                    background: '#FAF7F0',
                  }}
                >
                  <Image
                    src={product.image || '/images/hero-athlete.webp'}
                    alt={product.name}
                    width={36}
                    height={36}
                    style={{
                      width: '36px',
                      height: '36px',
                      objectFit: 'contain',
                    }}
                  />
                </Link>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <Link
                    href={`/products/${product.id}`}
                    style={{
                      display: 'block',
                      fontSize: '0.73rem',
                      fontWeight: 800,
                      color: '#111110',
                      textDecoration: 'none',
                      lineHeight: 1.25,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                    title={product.name}
                  >
                    {product.name}
                  </Link>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px',
                      marginTop: '2px',
                      fontSize: '0.68rem',
                      fontWeight: 700,
                    }}
                  >
                    <span style={{ color: '#111110' }}>{formatINR(product.numericPrice)}</span>
                    <span
                      style={{
                        background: 'rgba(201, 86, 30, 0.12)',
                        color: '#C9561E',
                        padding: '1px 5px',
                        borderRadius: '4px',
                        fontSize: '0.6rem',
                        fontWeight: 800,
                      }}
                    >
                      {discount}% OFF
                    </span>
                  </div>
                </div>

                <Link
                  href={`/products/${product.id}`}
                  aria-label={`View ${product.name}`}
                  style={{
                    padding: '6px 10px',
                    borderRadius: '6px',
                    border: 'none',
                    background: '#111110',
                    color: '#F5F0E8',
                    fontSize: '0.67rem',
                    fontWeight: 800,
                    letterSpacing: '0.04em',
                    textDecoration: 'none',
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                  }}
                >
                  View →
                </Link>
              </div>
            );
          })}
        </div>

        {/* WhatsApp & Builder Footer */}
        <div style={{ fontSize: '0.64rem', color: '#7a6352', fontWeight: 600, marginBottom: '6px', textAlign: 'center' }}>
          Please message on WhatsApp only if you are ready to place an order.
        </div>
        <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
          <a
            href={buildCoachWhatsAppUrl()}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              flex: 1,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              background: '#25D366',
              color: '#111110',
              borderRadius: '8px',
              padding: '9px 11px',
              fontSize: '0.72rem',
              fontWeight: 800,
              textDecoration: 'none',
              whiteSpace: 'nowrap',
            }}
          >
            <WhatsAppIcon size={14} />
            <span>Ready to Buy? WhatsApp →</span>
          </a>
          <Link
            href="/builder"
            style={{
              padding: '9px 10px',
              borderRadius: '8px',
              background: '#111110',
              color: '#F5F0E8',
              fontSize: '0.68rem',
              fontWeight: 800,
              textDecoration: 'none',
              whiteSpace: 'nowrap',
            }}
          >
            Builder
          </Link>
        </div>
      </div>
    </aside>
  );
}

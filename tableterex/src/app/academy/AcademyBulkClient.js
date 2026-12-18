'use client';

import { useId, useMemo, useState } from 'react';
import { getProductById, PRO_COMBOS } from '@/data/combos';
import { formatINR } from '@/utils/pricing';
import { WHATSAPP_PHONE } from '@/utils/whatsapp';
import * as analytics from '@/utils/analytics';

const LEADS_STORAGE_KEY = 'tabletrex_leads_v1';

function buildOption(productId, fallbackName, fallbackPrice, fallbackMrp) {
  const p = getProductById(productId);
  return {
    id: productId,
    name: p?.name || fallbackName,
    price: Number(p?.numericPrice) || fallbackPrice,
    mrp: Number(p?.mrpPrice) || fallbackMrp,
  };
}

function buildComboOption(comboId, fallbackName) {
  const c = PRO_COMBOS.find((item) => item.id === comboId) || PRO_COMBOS[0];
  return {
    id: c?.id || comboId,
    name: c ? `${c.name} (${c.blade} + ${c.fhRubber} + ${c.bhRubber})` : fallbackName,
    price: Number(c?.totalNumeric) || 4500,
    mrp: Number(c?.totalMrp) || 8500,
  };
}

const BULK_CATEGORIES = [
  {
    key: 'starterBats',
    title: 'Starter Ready Bats',
    subtitle: 'Factory pre-assembled ITTF-rubber rackets for school & beginner coaching batches',
    defaultQty: 6,
    options: [
      buildOption('tt-but-001', 'Butterfly RDJ S1', 810, 1530),
      buildOption('tt-but-003', 'Butterfly RDJ S3', 921, 1740),
      buildOption('tt-don-213', 'Donic Legend Silver Bat', 1640, 3100),
    ],
  },
  {
    key: 'intermediateSetups',
    title: 'Intermediate Custom Setups',
    subtitle: '3-piece Blade + 2 Rubbers with Free VOC-Free Assembly & Edge Tape',
    defaultQty: 3,
    options: [
      buildComboOption('s1', 'Club All-Round Starter'),
      buildComboOption('s2', 'Swedish Spin Builder'),
      buildComboOption('s3', 'Tournament Spin Looper'),
    ],
  },
  {
    key: 'proCombos',
    title: 'Pro Carbon Combos',
    subtitle: 'Tournament ALC / Carbon frames with Dignics, Tenergy, MX-P or Bluestorm + Free Assembly',
    defaultQty: 0,
    options: [
      buildComboOption('s4', 'High-Speed Carbon Destroyer'),
      buildComboOption('s5', 'Timo Boll ALC Pro'),
      buildComboOption('s6', 'Modern Defender Long-Pips'),
    ],
  },
  {
    key: 'ballCartons',
    title: 'Training 40+ Balls (Box / Carton of 72 or 144 Balls)',
    subtitle: 'Multi-ball & robot-ready ABS 40+ boxes for daily academy drills',
    defaultQty: 2,
    options: [
      buildOption('tt-tib-280', 'Tibhar 40+ *** SL Pack of 72 (Seamless)', 1053, 1990),
      buildOption('tt-loo-340', 'Looop 1-Star 40+ ABS (144-Ball Carton)', 3440, 6500),
      buildOption('tt-loo-342', 'Looop 3-Star H40+ ABS (144-Ball Carton)', 6774, 12800),
    ],
  },
  {
    key: 'glueAndTape',
    title: 'Water-Based Glue 500ml & Edge Tape Rolls',
    subtitle: 'Workshop-size 500ml VOC-free adhesive bottles & 50m edge tape spools',
    defaultQty: 1,
    options: [
      buildOption('tt-tib-287', 'Tibhar Clean Fix 500g Water-Based Glue', 2688, 5080),
      buildOption('tt-but-103', 'Butterfly Free Chack 500ml Glue', 4001, 7560),
      buildOption('tt-don-243', 'Donic Edge Tape 10mm / 50m Roll', 1926, 3640),
      buildOption('tt-tib-330', 'Tibhar Edge Tape 50m Roll', 3085, 5830),
    ],
  },
];

function getTierInfo(totalItems) {
  if (totalItems >= 50) {
    return {
      rate: 0.12,
      percentLabel: '12%',
      badge: '50+ ITEMS · INSTITUTIONAL TIER',
      perk: 'Extra 12% Institutional Tier + GST Tax Invoice',
      nextMessage: 'Maximum 12% institutional academy tier unlocked!',
      progressPct: 100,
    };
  }
  if (totalItems >= 15) {
    return {
      rate: 0.08,
      percentLabel: '8%',
      badge: '15–49 ITEMS · ACADEMY PRO TIER',
      perk: 'Extra 8% Rebate + Priority Free Assembly',
      nextMessage: `Add ${50 - totalItems} more item${50 - totalItems === 1 ? '' : 's'} to unlock Extra 12% Institutional Tier + GST Tax Invoice`,
      progressPct: Math.min(99, Math.round((totalItems / 50) * 100)),
    };
  }
  if (totalItems >= 5) {
    return {
      rate: 0.05,
      percentLabel: '5%',
      badge: '5–14 ITEMS · ACADEMY STARTER TIER',
      perk: 'Extra 5% Academy Rebate',
      nextMessage: `Add ${15 - totalItems} more item${15 - totalItems === 1 ? '' : 's'} to unlock Extra 8% Rebate + Priority Free Assembly`,
      progressPct: Math.min(60, Math.round((totalItems / 50) * 100)),
    };
  }
  return {
    rate: 0,
    percentLabel: '0%',
    badge: 'UNDER 5 ITEMS · STANDARD STORE PRICING',
    perk: 'Standard Discounted Store Price',
    nextMessage: `Add ${5 - totalItems} more item${5 - totalItems === 1 ? '' : 's'} to unlock Extra 5% Academy Rebate`,
    progressPct: Math.round((totalItems / 50) * 100),
  };
}

function saveBulkLead(payload) {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(LEADS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    const list = Array.isArray(parsed) ? parsed : [];
    window.localStorage.setItem(
      LEADS_STORAGE_KEY,
      JSON.stringify([payload, ...list].slice(0, 50))
    );
  } catch {
    // Ignore storage quota or private mode errors
  }
}

export default function AcademyBulkClient() {
  const uid = useId();

  const [quantities, setQuantities] = useState(() =>
    Object.fromEntries(BULK_CATEGORIES.map((c) => [c.key, c.defaultQty]))
  );
  const [selectedSkuIds, setSelectedSkuIds] = useState(() =>
    Object.fromEntries(BULK_CATEGORIES.map((c) => [c.key, c.options[0].id]))
  );

  const [coachName, setCoachName] = useState('');
  const [academyName, setAcademyName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [gstin, setGstin] = useState('');
  const [error, setError] = useState('');
  const [submittedWaUrl, setSubmittedWaUrl] = useState('');

  const summary = useMemo(() => {
    const lines = BULK_CATEGORIES.map((cat) => {
      const qty = Math.max(0, Number(quantities[cat.key]) || 0);
      const option =
        cat.options.find((o) => o.id === selectedSkuIds[cat.key]) ||
        cat.options[0];
      return {
        key: cat.key,
        categoryTitle: cat.title,
        option,
        qty,
        lineSubtotal: option.price * qty,
        lineMrp: option.mrp * qty,
      };
    });

    const totalItems = lines.reduce((sum, l) => sum + l.qty, 0);
    const baseSubtotal = lines.reduce((sum, l) => sum + l.lineSubtotal, 0);
    const totalMrp = lines.reduce((sum, l) => sum + l.lineMrp, 0);
    const tier = getTierInfo(totalItems);
    const tierDiscount = Math.round(baseSubtotal * tier.rate);
    const netTotal = Math.max(0, baseSubtotal - tierDiscount);
    const totalSavingsVsMrp = Math.max(0, totalMrp - netTotal);

    return {
      lines,
      totalItems,
      baseSubtotal,
      totalMrp,
      tier,
      tierDiscount,
      netTotal,
      totalSavingsVsMrp,
    };
  }, [quantities, selectedSkuIds]);

  const updateQty = (key, nextVal) => {
    const parsed = Math.max(0, Math.min(500, Math.floor(Number(nextVal) || 0)));
    setQuantities((prev) => ({ ...prev, [key]: parsed }));
    setError('');
  };

  const applyPreset = (presetMap) => {
    setQuantities(presetMap);
    setError('');
    setSubmittedWaUrl('');
  };

  const handleRequestQuote = (e) => {
    e.preventDefault();

    if (summary.totalItems <= 0) {
      setError('Please select a quantity of at least 1 item to estimate your bulk quote.');
      return;
    }

    setError('');

    const activeLines = summary.lines.filter((l) => l.qty > 0);
    const lineSummaryText = activeLines
      .map(
        (l, idx) =>
          `${idx + 1}. *${l.categoryTitle}* — ${l.option.name} × ${l.qty} (${formatINR(l.lineSubtotal)})`
      )
      .join('\n');

    const leadPayload = {
      id: `academy_${Date.now()}`,
      lead_type: 'academy_bulk',
      total_items: summary.totalItems,
      tier_badge: summary.tier.badge,
      tier_discount_pct: summary.tier.percentLabel,
      base_subtotal: summary.baseSubtotal,
      net_total: summary.netTotal,
      coach_name: coachName.trim(),
      academy_name: academyName.trim(),
      phone: phone.trim(),
      city: city.trim(),
      gstin: gstin.trim().toUpperCase(),
      items: activeLines.map((l) => ({
        category: l.categoryTitle,
        skuId: l.option.id,
        name: l.option.name,
        qty: l.qty,
        unitPrice: l.option.price,
      })),
      createdAt: new Date().toISOString(),
    };

    saveBulkLead(leadPayload);

    analytics.trackEvent?.('generate_lead', {
      lead_type: 'academy_bulk',
      value: summary.netTotal,
      currency: 'INR',
      item_count: summary.totalItems,
      academy_tier: summary.tier.percentLabel,
      city: city.trim() || 'India',
    });

    if (typeof analytics.sendTelemetry === 'function') {
      analytics.sendTelemetry('academy_bulk_quote', leadPayload);
    } else {
      const endpoint = process.env.NEXT_PUBLIC_LEAD_ENDPOINT;
      if (endpoint) {
        fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(leadPayload),
          keepalive: true,
        }).catch(() => {});
      }
    }

    const message = [
      'Hi TableTrex Institutional & Academy Desk! 👋',
      '',
      'Please send an official Academy / Club Bulk Quote for the following equipment:',
      '',
      lineSummaryText,
      '',
      '-----------------------------------',
      `📦 *Total Quantity:* ${summary.totalItems} items`,
      `🏆 *Unlocked Tier:* ${summary.tier.perk}`,
      `💵 *Catalog Subtotal:* ${formatINR(summary.baseSubtotal)}`,
      summary.tierDiscount > 0
        ? `🏷️ *Academy Rebate (${summary.tier.percentLabel}):* − ${formatINR(summary.tierDiscount)}`
        : null,
      `💳 *Estimated Net Total:* ${formatINR(summary.netTotal)} (MRP ${formatINR(summary.totalMrp)})`,
      '🚚 *Shipping:* ₹0 Free Insured Pan-India Express Shipping',
      '',
      '*Academy / Contact Details:*',
      coachName.trim() ? `• Coach / Captain: ${coachName.trim()}` : null,
      academyName.trim() ? `• Academy / School / Club: ${academyName.trim()}` : null,
      phone.trim() ? `• Phone / WhatsApp: ${phone.trim()}` : null,
      city.trim() ? `• City: ${city.trim()}` : null,
      gstin.trim() ? `• GSTIN (18% Tax Invoice): ${gstin.trim().toUpperCase()}` : '• GST Tax Invoice: Required if applicable',
      '',
      'Please confirm stock & share proforma / GST invoice details. Thank you!',
    ]
      .filter((line) => line !== null)
      .join('\n');

    const waUrl = `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(message)}`;
    setSubmittedWaUrl(waUrl);

    if (typeof window !== 'undefined') {
      window.open(waUrl, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <section className="acad-calc" aria-label="Academy and Club Bulk Quote Estimator">
      <style>{`
        .acad-calc {
          display: grid;
          grid-template-columns: 1.45fr 1fr;
          gap: 24px;
          align-items: start;
        }
        .acad-panel {
          background: #f5f0e6;
          border: 1.5px solid rgba(17, 17, 16, 0.16);
          border-radius: 12px;
          padding: 24px;
        }
        .acad-summary-panel {
          background: #111110;
          color: #f5f0e6;
          border-radius: 12px;
          padding: 24px;
          position: sticky;
          top: calc(var(--nav-h, 72px) + 18px);
        }
        .acad-presets {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-bottom: 18px;
        }
        .acad-preset-btn {
          background: #ffffff;
          color: #111110;
          border: 1px solid rgba(17, 17, 16, 0.22);
          border-radius: 999px;
          padding: 6px 12px;
          font-size: 0.72rem;
          font-weight: 700;
          cursor: pointer;
        }
        .acad-preset-btn:hover {
          border-color: #c85a32;
          color: #c85a32;
        }
        .acad-row {
          background: #ffffff;
          border: 1px solid rgba(17, 17, 16, 0.12);
          border-radius: 10px;
          padding: 16px;
          margin-bottom: 14px;
        }
        .acad-row-top {
          display: flex;
          flex-wrap: wrap;
          justify-content: space-between;
          gap: 10px;
          margin-bottom: 10px;
        }
        .acad-row-title {
          font-size: 1rem;
          font-weight: 800;
          color: #111110;
          margin: 0 0 3px;
        }
        .acad-row-sub {
          font-size: 0.8rem;
          font-weight: 500;
          color: #5c564a;
          margin: 0;
        }
        .acad-row-controls {
          display: grid;
          grid-template-columns: 1fr auto;
          gap: 12px;
          align-items: center;
        }
        .acad-select {
          width: 100%;
          padding: 10px 12px;
          border: 1px solid rgba(17, 17, 16, 0.22);
          border-radius: 6px;
          background: #fbf9f4;
          color: #111110;
          font-size: 0.84rem;
        }
        .acad-stepper {
          display: inline-flex;
          align-items: center;
          border: 1px solid rgba(17, 17, 16, 0.24);
          border-radius: 6px;
          overflow: hidden;
          background: #fbf9f4;
        }
        .acad-step-btn {
          width: 34px;
          height: 38px;
          border: none;
          background: transparent;
          color: #111110;
          font-size: 1rem;
          font-weight: 800;
          cursor: pointer;
        }
        .acad-step-btn:hover {
          background: rgba(200, 90, 50, 0.14);
        }
        .acad-qty-input {
          width: 52px;
          height: 38px;
          border: none;
          border-left: 1px solid rgba(17, 17, 16, 0.14);
          border-right: 1px solid rgba(17, 17, 16, 0.14);
          background: #ffffff;
          text-align: center;
          font-size: 0.9rem;
          font-weight: 800;
          color: #111110;
        }
        .acad-tier-box {
          background: rgba(200, 90, 50, 0.16);
          border: 1px solid rgba(224, 104, 48, 0.45);
          border-radius: 8px;
          padding: 14px;
          margin-bottom: 18px;
        }
        .acad-progress-track {
          height: 7px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.14);
          overflow: hidden;
          margin: 10px 0 8px;
        }
        .acad-progress-fill {
          height: 100%;
          background: #e06830;
          transition: width 0.25s ease;
        }
        .acad-line-stat {
          display: flex;
          justify-content: space-between;
          font-size: 0.88rem;
          padding: 6px 0;
          color: rgba(245, 240, 230, 0.85);
        }
        .acad-line-total {
          display: flex;
          justify-content: space-between;
          align-items: baseline;
          padding-top: 12px;
          margin-top: 8px;
          border-top: 1px dashed rgba(255, 255, 255, 0.22);
          font-size: 1.25rem;
          font-weight: 800;
          color: #ffffff;
        }
        .acad-form-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 10px;
          margin-top: 16px;
        }
        .acad-field-label {
          display: block;
          font-size: 0.68rem;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: rgba(245, 240, 230, 0.72);
          margin-bottom: 4px;
        }
        .acad-field {
          width: 100%;
          padding: 10px 11px;
          border-radius: 6px;
          border: 1px solid rgba(255, 255, 255, 0.22);
          background: #1c1c1a;
          color: #ffffff;
          font-size: 0.85rem;
        }
        .acad-submit {
          width: 100%;
          margin-top: 16px;
          padding: 14px 18px;
          border: none;
          border-radius: 8px;
          background: #25d366;
          color: #111110;
          font-size: 0.82rem;
          font-weight: 800;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          cursor: pointer;
        }
        .acad-submit:hover {
          background: #2ee070;
        }
        @media (max-width: 980px) {
          .acad-calc {
            grid-template-columns: 1fr;
          }
          .acad-summary-panel {
            position: static;
          }
        }
        @media (max-width: 600px) {
          .acad-row-controls,
          .acad-form-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      {/* Left: Interactive Equipment & Quantity Picker */}
      <div className="acad-panel">
        <div style={{ marginBottom: 14 }}>
          <span
            style={{
              fontSize: '0.72rem',
              fontWeight: 800,
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              color: '#c85a32',
            }}
          >
            STEP 1 · PICK ACADEMY &amp; CLUB QUANTITIES
          </span>
          <h2
            style={{
              fontFamily: "var(--font-display, 'Bebas Neue', sans-serif)",
              fontSize: '1.9rem',
              margin: '4px 0 6px',
              color: '#111110',
            }}
          >
            Interactive Bulk Equipment Estimator
          </h2>
          <p style={{ margin: 0, fontSize: '0.88rem', color: '#464137' }}>
            Mix starter bats, custom setups, training ball cartons, and 500ml glue rolls.
            Tier rebates apply automatically on top of discounted TableTrex pricing.
          </p>
        </div>

        <div className="acad-presets" aria-label="Quick Academy Presets">
          <button
            type="button"
            className="acad-preset-btn"
            onClick={() =>
              applyPreset({
                starterBats: 8,
                intermediateSetups: 2,
                proCombos: 0,
                ballCartons: 2,
                glueAndTape: 1,
              })
            }
          >
            School Batch (13 Items · 5% Tier)
          </button>
          <button
            type="button"
            className="acad-preset-btn"
            onClick={() =>
              applyPreset({
                starterBats: 10,
                intermediateSetups: 6,
                proCombos: 2,
                ballCartons: 4,
                glueAndTape: 2,
              })
            }
          >
            Club &amp; District Pack (24 Items · 8% Tier)
          </button>
          <button
            type="button"
            className="acad-preset-btn"
            onClick={() =>
              applyPreset({
                starterBats: 24,
                intermediateSetups: 12,
                proCombos: 4,
                ballCartons: 8,
                glueAndTape: 4,
              })
            }
          >
            Institutional Center (52 Items · 12% Tier)
          </button>
          <button
            type="button"
            className="acad-preset-btn"
            onClick={() =>
              applyPreset({
                starterBats: 0,
                intermediateSetups: 0,
                proCombos: 0,
                ballCartons: 0,
                glueAndTape: 0,
              })
            }
          >
            Clear All
          </button>
        </div>

        {BULK_CATEGORIES.map((cat, idx) => {
          const qty = quantities[cat.key] || 0;
          const selectedOpt =
            cat.options.find((o) => o.id === selectedSkuIds[cat.key]) ||
            cat.options[0];

          return (
            <div key={cat.key} className="acad-row">
              <div className="acad-row-top">
                <div>
                  <h3 className="acad-row-title">
                    {idx + 1}. {cat.title}
                  </h3>
                  <p className="acad-row-sub">{cat.subtitle}</p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '0.96rem', fontWeight: 800, color: '#111110' }}>
                    {formatINR(selectedOpt.price * qty)}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#6b6558' }}>
                    {formatINR(selectedOpt.price)} / unit
                  </div>
                </div>
              </div>

              <div className="acad-row-controls">
                <select
                  aria-label={`${cat.title} model`}
                  className="acad-select"
                  value={selectedOpt.id}
                  onChange={(e) =>
                    setSelectedSkuIds((prev) => ({
                      ...prev,
                      [cat.key]: e.target.value,
                    }))
                  }
                >
                  {cat.options.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.name} — {formatINR(opt.price)} (MRP {formatINR(opt.mrp)})
                    </option>
                  ))}
                </select>

                <div className="acad-stepper" aria-label={`${cat.title} quantity`}>
                  <button
                    type="button"
                    className="acad-step-btn"
                    aria-label={`Decrease ${cat.title} quantity`}
                    onClick={() => updateQty(cat.key, qty - 1)}
                  >
                    −
                  </button>
                  <input
                    type="number"
                    min={0}
                    max={500}
                    aria-label={`${cat.title} quantity input`}
                    className="acad-qty-input"
                    value={qty}
                    onChange={(e) => updateQty(cat.key, e.target.value)}
                  />
                  <button
                    type="button"
                    className="acad-step-btn"
                    aria-label={`Increase ${cat.title} quantity`}
                    onClick={() => updateQty(cat.key, qty + 1)}
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Right: Live Tiered Quote Summary & WhatsApp Form */}
      <form className="acad-summary-panel" onSubmit={handleRequestQuote} noValidate>
        <div className="acad-tier-box">
          <div
            style={{
              fontSize: '0.68rem',
              fontWeight: 800,
              letterSpacing: '0.1em',
              color: '#ffb18b',
            }}
          >
            {summary.tier.badge}
          </div>
          <div
            style={{
              fontSize: '1.05rem',
              fontWeight: 800,
              marginTop: 4,
              color: '#ffffff',
            }}
          >
            {summary.tier.perk}
          </div>
          <div className="acad-progress-track" aria-hidden="true">
            <div
              className="acad-progress-fill"
              style={{ width: `${summary.tier.progressPct}%` }}
            />
          </div>
          <div style={{ fontSize: '0.76rem', color: 'rgba(245, 240, 230, 0.85)' }}>
            {summary.tier.nextMessage}
          </div>
        </div>

        <div className="acad-line-stat">
          <span>Total Equipment Units</span>
          <strong>{summary.totalItems} items</strong>
        </div>
        <div className="acad-line-stat">
          <span>Combined MRP Value</span>
          <span style={{ textDecoration: 'line-through', opacity: 0.7 }}>
            {formatINR(summary.totalMrp)}
          </span>
        </div>
        <div className="acad-line-stat">
          <span>TableTrex Discounted Subtotal</span>
          <span>{formatINR(summary.baseSubtotal)}</span>
        </div>
        <div className="acad-line-stat" style={{ color: '#ffb18b' }}>
          <span>Extra Academy Rebate ({summary.tier.percentLabel})</span>
          <strong>− {formatINR(summary.tierDiscount)}</strong>
        </div>
        <div className="acad-line-stat">
          <span>Insured Pan-India Express Shipping</span>
          <strong style={{ color: '#25d366' }}>₹0 (FREE)</strong>
        </div>

        <div className="acad-line-total">
          <span>Estimated Net Total</span>
          <span>{formatINR(summary.netTotal)}</span>
        </div>
        <div
          style={{
            fontSize: '0.75rem',
            color: 'rgba(245, 240, 230, 0.72)',
            marginTop: 4,
          }}
        >
          Total Savings vs MRP: {formatINR(summary.totalSavingsVsMrp)} · Includes Free
          VOC-Free Assembly on Custom Combos
        </div>

        <div className="acad-form-grid">
          <div>
            <label htmlFor={`${uid}-coach`} className="acad-field-label">
              Coach / Captain Name (Optional)
            </label>
            <input
              id={`${uid}-coach`}
              type="text"
              className="acad-field"
              value={coachName}
              onChange={(e) => setCoachName(e.target.value)}
              placeholder="e.g., Coach Rohit Patil"
            />
          </div>
          <div>
            <label htmlFor={`${uid}-academy`} className="acad-field-label">
              Academy / School / Club
            </label>
            <input
              id={`${uid}-academy`}
              type="text"
              className="acad-field"
              value={academyName}
              onChange={(e) => setAcademyName(e.target.value)}
              placeholder="e.g., Deccan TT Academy"
            />
          </div>
          <div>
            <label htmlFor={`${uid}-phone`} className="acad-field-label">
              Phone / WhatsApp
            </label>
            <input
              id={`${uid}-phone`}
              type="tel"
              className="acad-field"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98..."
            />
          </div>
          <div>
            <label htmlFor={`${uid}-city`} className="acad-field-label">
              City
            </label>
            <input
              id={`${uid}-city`}
              type="text"
              className="acad-field"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="e.g., Pune / Delhi"
            />
          </div>
          <div style={{ gridColumn: '1 / -1' }}>
            <label htmlFor={`${uid}-gstin`} className="acad-field-label">
              GSTIN (Optional — for 18% GST Tax Invoice)
            </label>
            <input
              id={`${uid}-gstin`}
              type="text"
              className="acad-field"
              value={gstin}
              onChange={(e) => setGstin(e.target.value)}
              placeholder="e.g., 27AABCU9603R1ZM"
            />
          </div>
        </div>

        {error && (
          <p
            role="alert"
            style={{
              margin: '12px 0 0',
              fontSize: '0.82rem',
              fontWeight: 700,
              color: '#ff7a5c',
            }}
          >
            {error}
          </p>
        )}

        <button type="submit" className="acad-submit">
          Send Bulk Quote on WhatsApp →
        </button>

        {submittedWaUrl && (
          <div
            role="status"
            style={{
              marginTop: 14,
              padding: 12,
              borderRadius: 8,
              background: 'rgba(37, 211, 102, 0.14)',
              border: '1px solid rgba(37, 211, 102, 0.45)',
              fontSize: '0.8rem',
              lineHeight: 1.5,
            }}
          >
            ✓ Bulk quote ready! If WhatsApp did not open automatically,{' '}
            <a
              href={submittedWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: '#25d366', fontWeight: 800 }}
            >
              click here to open WhatsApp Bulk Desk →
            </a>
          </div>
        )}
      </form>
    </section>
  );
}

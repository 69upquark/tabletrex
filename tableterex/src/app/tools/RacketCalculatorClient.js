'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  PRO_COMBOS,
  buildCartItemsFromSetup,
  estimateSetupStats,
  getSelectableBlades,
  getSelectableRubbers,
} from '@/data/combos';
import { getRubberColorOptions } from '@/utils/productOptions';
import { calcDiscountPercent, formatINR, inferMrpFromSale } from '@/utils/pricing';
import {
  addProductToCart,
  openStoreDrawer,
  usePersistentCart,
} from '@/utils/storeStorage';
import { trackEvent } from '@/utils/analytics';

const BRAND_FILTERS = ['ALL', 'Butterfly', 'Nittaku', 'Donic', 'Tibhar'];

const CUT_FIT_OPTIONS = [
  {
    id: 'cut-157x150',
    label: 'Cut & Trimmed (157×150mm)',
    short: '157×150mm Standard Cut',
    multiplier: 1.0,
    note: 'Standard offensive blade head flush-cut (~27% off uncut 170×170mm square).',
  },
  {
    id: 'attack-compact',
    label: 'Standard Attack Head (154×148mm)',
    short: '154×148mm Compact Attack',
    multiplier: 0.96,
    note: 'Slightly tighter head geometry; saves ~2g–3g per trimmed rubber sheet.',
  },
  {
    id: 'defensive-large',
    label: 'Large Defensive Head (165×156mm)',
    short: '165×156mm Oversize Chopper',
    multiplier: 1.09,
    note: 'Oversized chopping head surface; adds ~4g–5g per trimmed rubber sheet.',
  },
];

function estimateBladeWeightRange(blade) {
  const text = `${blade?.name || ''} ${blade?.specs || ''} ${blade?.desc || ''}`.toLowerCase();

  if (
    text.includes('zlc') ||
    text.includes('super alc') ||
    text.includes('diode') ||
    text.includes('divode') ||
    text.includes('sardius') ||
    text.includes('primorac carbon') ||
    text.includes('mizutani')
  ) {
    return {
      min: 87,
      max: 94,
      classLabel: 'ZLC / Super-ALC / Chopper Head Class (87–94g)',
      isCarbon: !text.includes('diode') && !text.includes('divode'),
    };
  }

  if (
    text.includes('alc') ||
    text.includes('innerforce') ||
    text.includes('viscaria') ||
    text.includes('carbospeed') ||
    text.includes('carbon') ||
    text.includes('krypto') ||
    text.includes('timoboll') ||
    text.includes('timo boll')
  ) {
    return {
      min: 85,
      max: 92,
      classLabel: 'Carbon / ALC Pro Class (85–92g)',
      isCarbon: true,
    };
  }

  if (
    text.includes('balsa') ||
    text.includes('alfa') ||
    text.includes('tj') ||
    text.includes('allplay') ||
    text.includes('primorac') ||
    text.includes('flyatt') ||
    text.includes('testra') ||
    text.includes('waldner')
  ) {
    return {
      min: 80,
      max: 87,
      classLabel: 'Light / All-Round Class (80–87g)',
      isCarbon: text.includes('carbon') || text.includes('flyatt'),
    };
  }

  return {
    min: 83,
    max: 91,
    classLabel: '5-Ply / 7-Ply Wood Class (83–91g)',
    isCarbon: false,
  };
}

function estimateRubberCutWeightRange(rubber, cutMultiplier = 1.0) {
  const text = `${rubber?.name || ''} ${rubber?.specs || ''} ${rubber?.desc || ''}`.toLowerCase();

  let baseMin = 43;
  let baseMax = 50;
  let classLabel = 'Standard Inverted Cut Sheet (43–50g)';

  if (
    text.includes('grass d.tecs') || text.includes('grass d.techs') ||
    text.includes('fient') ||
    text.includes('feint') ||
    text.includes('spike p') ||
    text.includes('piranja') ||
    text.includes('super anti')
  ) {
    baseMin = 22;
    baseMax = 32;
    classLabel = 'Long-Pips / Anti Cut Sheet (22–32g)';
  } else if (
    text.includes('hurricane') ||
    text.includes('09c') ||
    text.includes('bluegrip') ||
    text.includes('bluestar') ||
    text.includes('hybrid k3') ||
    text.includes('zyre')
  ) {
    baseMin = 47;
    baseMax = 54;
    classLabel = 'Dense Tacky Hybrid Cut Sheet (47–54g)';
  } else if (
    text.includes('fx') ||
    text.includes('soft') ||
    text.includes('liga') ||
    text.includes('flextra') ||
    text.includes('twingo') ||
    text.includes('game') ||
    text.includes('sriver el')
  ) {
    baseMin = 41;
    baseMax = 46;
    classLabel = 'Control / Soft Sponge Cut Sheet (41–46g)';
  } else if (
    text.includes('tenergy') ||
    text.includes('dignics') ||
    text.includes('fastarc') ||
    text.includes('mx-p') ||
    text.includes('bluestorm') ||
    text.includes('baracuda') ||
    text.includes('acuda') ||
    text.includes('quantum') ||
    text.includes('rozena')
  ) {
    baseMin = 45;
    baseMax = 51;
    classLabel = 'Pro Tensor Cut Sheet (45–51g)';
  }

  return {
    min: Math.round(baseMin * cutMultiplier),
    max: Math.round(baseMax * cutMultiplier),
    classLabel,
  };
}

function getWeightClass(midWeight) {
  if (midWeight < 172) {
    return {
      label: 'Featherweight (<172g)',
      tone: '#1b8a4b',
      summary: 'Rapid wrist recovery, effortless close-to-table blocking & junior/all-round comfort.',
    };
  }
  if (midWeight <= 184) {
    return {
      label: 'Tournament Balanced (173–184g)',
      tone: '#c85a32',
      summary: 'Optimal match-play momentum combining crisp loops with fast backhand transitions.',
    };
  }
  return {
    label: 'Power Heavy (185g+)',
    tone: '#8f3016',
    summary: 'Maximum mass behind topspin drives and mid-distance counter-looping punch.',
  };
}

function getBalanceProfile({ bladeInfo, fhMid, bhMid }) {
  const bladeMid = (bladeInfo.min + bladeInfo.max) / 2;
  const rubberSum = fhMid + bhMid;
  const delta = rubberSum - bladeMid;

  if (delta >= 12) {
    return {
      label: bladeInfo.isCarbon ? 'Head-Heavy Carbon Loop Bias' : 'Head-Heavy Topspin Bias',
      detail:
        'Combined cut rubber mass exceeds blade handle counterweight, amplifying topspin whip and swing momentum.',
    };
  }
  if (delta <= -8) {
    return {
      label: 'Handle-Balanced / Agile Touch',
      detail:
        'Lighter rubber or pips pairing keeps center-of-gravity closer to your palm for rapid wrist flicks.',
    };
  }
  return {
    label: bladeInfo.isCarbon ? 'Neutral Carbon Balance' : 'Even All-Wood Balance',
    detail:
      'Well-centered sweet-spot distribution between handle and blade head for versatile FH/BH transitions.',
  };
}

function resolveColorOption(rubber, preferred) {
  const opts = getRubberColorOptions(rubber);
  if (!opts.length) return preferred;
  return opts.includes(preferred) ? preferred : opts[0];
}

function getSafePricing(product) {
  const sale = Number(product?.numericPrice) || 0;
  const mrp = inferMrpFromSale(sale, product?.mrpPrice);
  return { sale, mrp };
}

export default function RacketCalculatorClient() {
  const blades = useMemo(() => getSelectableBlades(), []);
  const rubbers = useMemo(() => getSelectableRubbers(), []);
  const defaultCombo = PRO_COMBOS[2] || PRO_COMBOS[0];

  const [, setCart] = usePersistentCart();
  const [brandFilter, setBrandFilter] = useState('ALL');
  const [bladeId, setBladeId] = useState(defaultCombo?.bladeObj?.id || blades[0]?.id || '');
  const [fhId, setFhId] = useState(defaultCombo?.fhObj?.id || rubbers[0]?.id || '');
  const [bhId, setBhId] = useState(defaultCombo?.bhObj?.id || rubbers[0]?.id || '');
  const [fhColor, setFhColor] = useState(defaultCombo?.fhColor || 'Black');
  const [bhColor, setBhColor] = useState(defaultCombo?.bhColor || 'Red');
  const [cutFitId, setCutFitId] = useState('cut-157x150');
  const [includeGlueAndTape, setIncludeGlueAndTape] = useState(true);
  const [addedBanner, setAddedBanner] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const filteredBlades = useMemo(() => {
    if (brandFilter === 'ALL') return blades;
    return blades.filter((b) => b.brand === brandFilter);
  }, [blades, brandFilter]);

  const filteredRubbers = useMemo(() => {
    if (brandFilter === 'ALL') return rubbers;
    return rubbers.filter((r) => r.brand === brandFilter);
  }, [rubbers, brandFilter]);

  const selectedBlade = useMemo(
    () => blades.find((b) => b.id === bladeId) || blades[0],
    [blades, bladeId]
  );
  const selectedFh = useMemo(
    () => rubbers.find((r) => r.id === fhId) || rubbers[0],
    [rubbers, fhId]
  );
  const selectedBh = useMemo(
    () => rubbers.find((r) => r.id === bhId) || rubbers[0],
    [rubbers, bhId]
  );

  const resolvedFhColor = useMemo(
    () => resolveColorOption(selectedFh, fhColor),
    [selectedFh, fhColor]
  );
  const resolvedBhColor = useMemo(
    () => resolveColorOption(selectedBh, bhColor),
    [selectedBh, bhColor]
  );

  const cutFit = useMemo(
    () => CUT_FIT_OPTIONS.find((opt) => opt.id === cutFitId) || CUT_FIT_OPTIONS[0],
    [cutFitId]
  );

  const telemetry = useMemo(() => {
    const bladeInfo = estimateBladeWeightRange(selectedBlade);
    const fhInfo = estimateRubberCutWeightRange(selectedFh, cutFit.multiplier);
    const bhInfo = estimateRubberCutWeightRange(selectedBh, cutFit.multiplier);
    const glueRange = includeGlueAndTape
      ? { min: 4, max: 6, nominal: 5 }
      : { min: 0, max: 0, nominal: 0 };

    const totalMin = bladeInfo.min + fhInfo.min + bhInfo.min + glueRange.min;
    const totalMax = bladeInfo.max + fhInfo.max + bhInfo.max + glueRange.max;
    const totalMid = Math.round((totalMin + totalMax) / 2);

    const fhMid = Math.round((fhInfo.min + fhInfo.max) / 2);
    const bhMid = Math.round((bhInfo.min + bhInfo.max) / 2);

    const weightClass = getWeightClass(totalMid);
    const balanceProfile = getBalanceProfile({ bladeInfo, fhMid, bhMid });
    const stats = estimateSetupStats({
      blade: selectedBlade,
      fhRubber: selectedFh,
      bhRubber: selectedBh,
    });

    const bladePrice = getSafePricing(selectedBlade);
    const fhPrice = getSafePricing(selectedFh);
    const bhPrice = getSafePricing(selectedBh);
    const totalPrice = bladePrice.sale + fhPrice.sale + bhPrice.sale;
    const totalMrp = bladePrice.mrp + fhPrice.mrp + bhPrice.mrp;
    const savings = Math.max(0, totalMrp - totalPrice);
    const discountPct = calcDiscountPercent(totalMrp, totalPrice);

    return {
      bladeInfo,
      fhInfo,
      bhInfo,
      glueRange,
      totalMin,
      totalMax,
      totalMid,
      weightClass,
      balanceProfile,
      stats,
      totalPrice,
      totalMrp,
      savings,
      discountPct,
    };
  }, [selectedBlade, selectedFh, selectedBh, cutFit, includeGlueAndTape]);

  const builderHref = useMemo(() => {
    const params = new URLSearchParams();
    if (selectedBlade?.id) params.set('b', selectedBlade.id);
    if (selectedFh?.id) params.set('fh', selectedFh.id);
    if (selectedBh?.id) params.set('bh', selectedBh.id);
    if (resolvedFhColor) params.set('fhc', resolvedFhColor);
    if (resolvedBhColor) params.set('bhc', resolvedBhColor);
    params.set('mode', 'custom');
    return `/builder?${params.toString()}`;
  }, [selectedBlade, selectedFh, selectedBh, resolvedFhColor, resolvedBhColor]);

  const whatsappShareUrl = useMemo(() => {
    const setupUrl = `https://tabletrex.in${builderHref}`;
    const msg = `Hi TableTrex! 👋 Here is my calculated custom bat spec from TableTrex Racket Calculator:

🪵 *Blade:* ${selectedBlade?.name} (${telemetry.bladeInfo.min}–${telemetry.bladeInfo.max}g est.)
🔴 *FH Rubber:* ${selectedFh?.name} [${resolvedFhColor}] (${telemetry.fhInfo.min}–${telemetry.fhInfo.max}g cut)
⚫ *BH Rubber:* ${selectedBh?.name} [${resolvedBhColor}] (${telemetry.bhInfo.min}–${telemetry.bhInfo.max}g cut)
✂️ *Head Trim:* ${cutFit.label}
🧴 *Glue & Edge Tape:* ${includeGlueAndTape ? '+5g Free VOC-Free Assembly & Edge Tape' : '0g (Unassembled)'}

⚖️ *Total Estimated Weight:* ~${telemetry.totalMin}g – ${telemetry.totalMax}g (${telemetry.weightClass.label})
🎯 *Balance:* ${telemetry.balanceProfile.label}
📊 *Stats:* Speed ${telemetry.stats.speed} · Spin ${telemetry.stats.spin} · Control ${telemetry.stats.control} · Dwell ${telemetry.stats.dwell}

💰 *Combined Price:* ${formatINR(telemetry.totalPrice)} (MRP ${formatINR(telemetry.totalMrp)} · Save ${formatINR(telemetry.savings)})
🚚 *Shipping:* Insured Pan-India Express Shipping
🔗 *Open in Builder:* ${setupUrl}`;

    return `https://wa.me/917249821567?text=${encodeURIComponent(msg)}`;
  }, [
    builderHref,
    selectedBlade,
    selectedFh,
    selectedBh,
    resolvedFhColor,
    resolvedBhColor,
    cutFit,
    includeGlueAndTape,
    telemetry,
  ]);

  const handleLoadCombo = (combo) => {
    if (!combo) return;
    setBrandFilter('ALL');
    if (combo.bladeObj?.id) setBladeId(combo.bladeObj.id);
    if (combo.fhObj?.id) setFhId(combo.fhObj.id);
    if (combo.bhObj?.id) setBhId(combo.bhObj.id);
    if (combo.fhColor) setFhColor(combo.fhColor);
    if (combo.bhColor) setBhColor(combo.bhColor);
  };

  const handleAddSetupToBag = () => {
    const items = buildCartItemsFromSetup({
      blade: selectedBlade,
      fhRubber: selectedFh,
      bhRubber: selectedBh,
      fhColor: resolvedFhColor,
      bhColor: resolvedBhColor,
      assemblyLabel: includeGlueAndTape
        ? 'Free VOC-Free Assembly + Edge Tape'
        : 'Unassembled Components',
    });

    setCart((prev) =>
      items.reduce((acc, item) => addProductToCart(acc, item, item.qty || 1), prev)
    );

    trackEvent('add_to_cart', {
      currency: 'INR',
      value: telemetry.totalPrice,
      items: items.map((item) => ({
        item_id: item.id,
        item_name: item.name,
        item_brand: item.brand,
        item_category: item.category,
        price: Number(item.numericPrice) || 0,
        quantity: 1,
      })),
    });

    openStoreDrawer('cart');
    setAddedBanner(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setAddedBanner(false), 2400);
  };

  const fhColorOpts = getRubberColorOptions(selectedFh);
  const bhColorOpts = getRubberColorOptions(selectedBh);

  const statRows = [
    { key: 'speed', label: 'Speed', value: telemetry.stats.speed, color: '#e06830' },
    { key: 'spin', label: 'Spin', value: telemetry.stats.spin, color: '#c85a32' },
    { key: 'control', label: 'Control', value: telemetry.stats.control, color: '#1b8a4b' },
    { key: 'dwell', label: 'Dwell Time', value: telemetry.stats.dwell, color: '#2b6cb0' },
  ];

  return (
    <div className="calc-shell">
      <style>{`
        .calc-shell {
          display: grid;
          grid-template-columns: 1.08fr 0.92fr;
          gap: 24px;
          align-items: start;
        }
        .calc-panel {
          background: #f5f0e6;
          border: 1px solid rgba(17, 17, 16, 0.14);
          border-radius: 12px;
          padding: 24px;
          min-width: 0;
        }
        .calc-panel-dark {
          background: #111110;
          color: #f5f0e6;
          border: 1px solid rgba(255, 255, 255, 0.12);
          border-radius: 12px;
          padding: 24px;
          position: sticky;
          top: calc(var(--nav-h, 72px) + 18px);
        }
        .calc-sec-label {
          font-size: 0.72rem;
          font-weight: 800;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: #c85a32;
          margin: 0 0 10px;
          display: block;
        }
        .calc-preset-row {
          display: flex;
          flex-wrap: wrap;
          gap: 7px;
          margin-bottom: 18px;
        }
        .calc-pill {
          border: 1px solid rgba(17, 17, 16, 0.22);
          background: #ffffff;
          color: #111110;
          border-radius: 999px;
          padding: 6px 12px;
          font-size: 0.73rem;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.15s ease;
        }
        .calc-pill:hover {
          border-color: #c85a32;
          color: #c85a32;
        }
        .calc-pill.is-active {
          background: #111110;
          border-color: #111110;
          color: #f5f0e6;
        }
        .calc-brand-bar {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          margin-bottom: 18px;
          padding-bottom: 14px;
          border-bottom: 1px solid rgba(17, 17, 16, 0.12);
        }
        .calc-group {
          background: #ffffff;
          border: 1px solid rgba(17, 17, 16, 0.12);
          border-radius: 10px;
          padding: 15px 16px;
          margin-bottom: 14px;
          min-width: 0;
        }
        .calc-group-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          margin-bottom: 8px;
        }
        .calc-group-title {
          font-size: 0.82rem;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.07em;
          color: #111110;
        }
        .calc-group-price {
          font-size: 0.84rem;
          font-weight: 800;
          color: #c85a32;
        }
        .calc-select {
          width: 100%;
          max-width: 100%;
          min-width: 0;
          overflow: hidden;
          text-overflow: ellipsis;
          box-sizing: border-box;
          background: #f9f6ef;
          color: #111110;
          border: 1px solid rgba(17, 17, 16, 0.22);
          border-radius: 7px;
          padding: 10px 12px;
          font-size: 0.9rem;
          font-weight: 600;
          margin-bottom: 10px;
        }
        .calc-item-preview {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .calc-thumb {
          border-radius: 8px;
          background: #f5f0e6;
          border: 1px solid rgba(17, 17, 16, 0.1);
          object-fit: contain;
          flex-shrink: 0;
        }
        .calc-item-meta {
          font-size: 0.78rem;
          color: #4b473e;
          line-height: 1.45;
        }
        .calc-color-row {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 6px;
          margin-top: 8px;
        }
        .calc-color-chip {
          border: 1px solid rgba(17, 17, 16, 0.22);
          background: #f5f0e6;
          color: #111110;
          border-radius: 999px;
          padding: 4px 10px;
          font-size: 0.72rem;
          font-weight: 700;
          cursor: pointer;
        }
        .calc-color-chip.is-active {
          background: #111110;
          color: #ffffff;
          border-color: #111110;
        }
        .calc-fit-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 8px;
          margin-bottom: 10px;
        }
        .calc-fit-btn {
          text-align: left;
          background: #f9f6ef;
          border: 1.5px solid rgba(17, 17, 16, 0.16);
          border-radius: 8px;
          padding: 10px 11px;
          cursor: pointer;
          transition: all 0.15s ease;
        }
        .calc-fit-btn.is-active {
          background: #111110;
          color: #f5f0e6;
          border-color: #111110;
        }
        .calc-fit-name {
          display: block;
          font-size: 0.76rem;
          font-weight: 800;
          line-height: 1.3;
        }
        .calc-toggle-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          background: #f9f6ef;
          border: 1px solid rgba(17, 17, 16, 0.16);
          border-radius: 8px;
          padding: 12px 14px;
          cursor: pointer;
        }
        .calc-weight-hero {
          background: rgba(255, 255, 255, 0.06);
          border: 1px solid rgba(255, 255, 255, 0.14);
          border-radius: 10px;
          padding: 18px 20px;
          margin-bottom: 18px;
        }
        .calc-range-tag {
          display: inline-block;
          font-size: 0.68rem;
          font-weight: 800;
          letter-spacing: 0.09em;
          text-transform: uppercase;
          color: #ffb18b;
          background: rgba(224, 104, 48, 0.18);
          border: 1px solid rgba(224, 104, 48, 0.42);
          padding: 4px 10px;
          border-radius: 999px;
          margin-bottom: 8px;
        }
        .calc-weight-num {
          font-family: var(--font-display, 'Bebas Neue', sans-serif);
          font-size: clamp(2.3rem, 4vw, 3.2rem);
          line-height: 0.98;
          color: #ffffff;
          margin: 0 0 6px;
        }
        .calc-class-pill {
          display: inline-block;
          font-size: 0.74rem;
          font-weight: 800;
          padding: 4px 10px;
          border-radius: 6px;
          color: #ffffff;
          margin-bottom: 8px;
        }
        .calc-breakdown-list {
          list-style: none;
          margin: 0 0 18px;
          padding: 0;
          display: grid;
          gap: 8px;
        }
        .calc-breakdown-item {
          display: flex;
          justify-content: space-between;
          align-items: baseline;
          gap: 12px;
          font-size: 0.84rem;
          padding-bottom: 8px;
          border-bottom: 1px solid rgba(255, 255, 255, 0.1);
        }
        .calc-breakdown-item strong {
          white-space: nowrap;
          flex-shrink: 0;
        }
        .calc-stat-row {
          margin-bottom: 10px;
        }
        .calc-stat-head {
          display: flex;
          justify-content: space-between;
          font-size: 0.76rem;
          font-weight: 700;
          margin-bottom: 4px;
          color: rgba(245, 240, 230, 0.9);
        }
        .calc-stat-track {
          height: 8px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.12);
          overflow: hidden;
        }
        .calc-stat-fill {
          height: 100%;
          border-radius: 999px;
          transition: width 0.25s ease;
        }
        .calc-price-box {
          background: rgba(255, 255, 255, 0.06);
          border-radius: 9px;
          padding: 14px 16px;
          margin: 18px 0;
        }
        .calc-actions {
          display: grid;
          gap: 10px;
        }
        .calc-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          width: 100%;
          box-sizing: border-box;
          padding: 13px 18px;
          border-radius: 7px;
          border: none;
          font-size: 0.78rem;
          font-weight: 800;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          text-decoration: none;
          cursor: pointer;
          transition: background 0.2s ease, transform 0.15s ease;
        }
        .calc-btn-primary {
          background: #c85a32;
          color: #ffffff;
        }
        .calc-btn-primary.is-added {
          background: #1b8a4b;
        }
        .calc-btn-secondary {
          background: #f5f0e6;
          color: #111110;
        }
        .calc-btn-wa {
          background: #25d366;
          color: #0b2413;
        }
        @media (max-width: 960px) {
          .calc-shell {
            grid-template-columns: minmax(0, 1fr);
          }
          .calc-panel-dark {
            position: static;
          }
        }
        @media (max-width: 620px) {
          .calc-panel,
          .calc-panel-dark {
            padding: 18px 16px;
          }
          .calc-fit-grid {
            grid-template-columns: minmax(0, 1fr);
          }
        }
      `}</style>

      {/* LEFT: Component & Trim Configuration */}
      <div className="calc-panel">
        <span className="calc-sec-label">1 · Quick-Load Pro Rig or Filter Brand</span>
        <div className="calc-preset-row" aria-label="Load Pro Preset Setup">
          {PRO_COMBOS.map((combo) => (
            <button
              key={combo.id}
              type="button"
              className="calc-pill"
              onClick={() => handleLoadCombo(combo)}
            >
              {combo.name}
            </button>
          ))}
        </div>

        <div className="calc-brand-bar" role="group" aria-label="Filter components by brand">
          {BRAND_FILTERS.map((brand) => (
            <button
              key={brand}
              type="button"
              className={`calc-pill ${brandFilter === brand ? 'is-active' : ''}`}
              onClick={() => setBrandFilter(brand)}
            >
              {brand === 'ALL' ? 'All Brands' : brand}
            </button>
          ))}
        </div>

        {/* Blade Selector */}
        <div className="calc-group">
          <div className="calc-group-head">
            <label htmlFor="calc-blade-select" className="calc-group-title">
              🪵 Blade Core
            </label>
            <span className="calc-group-price">
              {formatINR(selectedBlade?.numericPrice)}
            </span>
          </div>
          <select
            id="calc-blade-select"
            className="calc-select"
            value={selectedBlade?.id || ''}
            onChange={(e) => setBladeId(e.target.value)}
          >
            {!filteredBlades.some((b) => b.id === selectedBlade?.id) && selectedBlade && (
              <option value={selectedBlade.id}>
                {selectedBlade.name} — {formatINR(selectedBlade.numericPrice)}
              </option>
            )}
            {filteredBlades.map((blade) => (
              <option key={blade.id} value={blade.id}>
                {blade.name} ({blade.brand}) — {formatINR(blade.numericPrice)}
              </option>
            ))}
          </select>
          {selectedBlade && (
            <div className="calc-item-preview">
              {selectedBlade.image && (
                <Image
                  src={selectedBlade.image}
                  alt={selectedBlade.name}
                  width={56}
                  height={56}
                  className="calc-thumb"
                />
              )}
              <div className="calc-item-meta">
                <div>
                  <strong>{telemetry.bladeInfo.classLabel}</strong>
                </div>
                <div>{selectedBlade.specs || selectedBlade.origin}</div>
              </div>
            </div>
          )}
        </div>

        {/* Forehand Rubber Selector */}
        <div className="calc-group">
          <div className="calc-group-head">
            <label htmlFor="calc-fh-select" className="calc-group-title">
              🔴 Forehand Rubber
            </label>
            <span className="calc-group-price">
              {formatINR(selectedFh?.numericPrice)}
            </span>
          </div>
          <select
            id="calc-fh-select"
            className="calc-select"
            value={selectedFh?.id || ''}
            onChange={(e) => setFhId(e.target.value)}
          >
            {!filteredRubbers.some((r) => r.id === selectedFh?.id) && selectedFh && (
              <option value={selectedFh.id}>
                {selectedFh.name} — {formatINR(selectedFh.numericPrice)}
              </option>
            )}
            {filteredRubbers.map((rubber) => (
              <option key={rubber.id} value={rubber.id}>
                {rubber.name} ({rubber.brand}) — {formatINR(rubber.numericPrice)}
              </option>
            ))}
          </select>
          {selectedFh && (
            <div className="calc-item-preview">
              {selectedFh.image && (
                <Image
                  src={selectedFh.image}
                  alt={selectedFh.name}
                  width={56}
                  height={56}
                  className="calc-thumb"
                />
              )}
              <div className="calc-item-meta">
                <div>
                  <strong>{telemetry.fhInfo.classLabel}</strong>
                </div>
                <div className="calc-color-row">
                  <span>Color:</span>
                  {fhColorOpts.map((col) => (
                    <button
                      key={col}
                      type="button"
                      className={`calc-color-chip ${resolvedFhColor === col ? 'is-active' : ''}`}
                      onClick={() => setFhColor(col)}
                    >
                      {col}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Backhand Rubber Selector */}
        <div className="calc-group">
          <div className="calc-group-head">
            <label htmlFor="calc-bh-select" className="calc-group-title">
              ⚫ Backhand Rubber
            </label>
            <span className="calc-group-price">
              {formatINR(selectedBh?.numericPrice)}
            </span>
          </div>
          <select
            id="calc-bh-select"
            className="calc-select"
            value={selectedBh?.id || ''}
            onChange={(e) => setBhId(e.target.value)}
          >
            {!filteredRubbers.some((r) => r.id === selectedBh?.id) && selectedBh && (
              <option value={selectedBh.id}>
                {selectedBh.name} — {formatINR(selectedBh.numericPrice)}
              </option>
            )}
            {filteredRubbers.map((rubber) => (
              <option key={rubber.id} value={rubber.id}>
                {rubber.name} ({rubber.brand}) — {formatINR(rubber.numericPrice)}
              </option>
            ))}
          </select>
          {selectedBh && (
            <div className="calc-item-preview">
              {selectedBh.image && (
                <Image
                  src={selectedBh.image}
                  alt={selectedBh.name}
                  width={56}
                  height={56}
                  className="calc-thumb"
                />
              )}
              <div className="calc-item-meta">
                <div>
                  <strong>{telemetry.bhInfo.classLabel}</strong>
                </div>
                <div className="calc-color-row">
                  <span>Color:</span>
                  {bhColorOpts.map((col) => (
                    <button
                      key={col}
                      type="button"
                      className={`calc-color-chip ${resolvedBhColor === col ? 'is-active' : ''}`}
                      onClick={() => setBhColor(col)}
                    >
                      {col}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Cut Rubber Fit & Glue/Tape */}
        <div className="calc-group" style={{ marginBottom: 0 }}>
          <span className="calc-sec-label" style={{ marginBottom: 8 }}>
            2 · Cut Rubber Fit &amp; Workshop Glue/Tape
          </span>
          <div className="calc-fit-grid" role="radiogroup" aria-label="Cut Rubber Fit">
            {CUT_FIT_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`calc-fit-btn ${cutFitId === opt.id ? 'is-active' : ''}`}
                onClick={() => setCutFitId(opt.id)}
              >
                <span className="calc-fit-name">{opt.label}</span>
              </button>
            ))}
          </div>
          <p style={{ margin: '0 0 12px', fontSize: '0.78rem', color: '#4b473e' }}>
            {cutFit.note}
          </p>

          <label className="calc-toggle-row">
            <span>
              <strong style={{ display: 'block', fontSize: '0.84rem' }}>
                +5g VOC-Free Glue &amp; Edge Tape
              </strong>
              <span style={{ fontSize: '0.76rem', color: '#4b473e' }}>
                2 coats water-based latex glue (~2.5g) + branded protective edge tape (~2.5g) —
                Free at TableTrex Pune workshop.
              </span>
            </span>
            <input
              type="checkbox"
              checked={includeGlueAndTape}
              onChange={(e) => setIncludeGlueAndTape(e.target.checked)}
              style={{ width: 20, height: 20, accentColor: '#c85a32', flexShrink: 0 }}
            />
          </label>
        </div>
      </div>

      {/* RIGHT: Estimated Weight, Balance, Telemetry & Checkout */}
      <aside className="calc-panel-dark" aria-live="polite">
        <div className="calc-weight-hero">
          <span className="calc-range-tag">
            Estimated Range · Wood &amp; Sponge Batch Variance
          </span>
          <div className="calc-weight-num">
            ~{telemetry.totalMin}g – {telemetry.totalMax}g
          </div>
          <span
            className="calc-class-pill"
            style={{ background: telemetry.weightClass.tone }}
          >
            {telemetry.weightClass.label}
          </span>
          <p
            style={{
              margin: '4px 0 0',
              fontSize: '0.83rem',
              lineHeight: 1.5,
              color: 'rgba(245, 240, 230, 0.82)',
            }}
          >
            {telemetry.weightClass.summary}
          </p>
        </div>

        {/* Weight Breakdown */}
        <span className="calc-sec-label" style={{ color: '#ffb18b' }}>
          Assembled Weight Breakdown (Estimated Range)
        </span>
        <ul className="calc-breakdown-list">
          <li className="calc-breakdown-item">
            <span>Blade ({selectedBlade?.name})</span>
            <strong>
              {telemetry.bladeInfo.min}g – {telemetry.bladeInfo.max}g
            </strong>
          </li>
          <li className="calc-breakdown-item">
            <span>FH Cut Rubber ({selectedFh?.name})</span>
            <strong>
              {telemetry.fhInfo.min}g – {telemetry.fhInfo.max}g
            </strong>
          </li>
          <li className="calc-breakdown-item">
            <span>BH Cut Rubber ({selectedBh?.name})</span>
            <strong>
              {telemetry.bhInfo.min}g – {telemetry.bhInfo.max}g
            </strong>
          </li>
          <li className="calc-breakdown-item">
            <span>VOC-Free Glue &amp; Edge Tape ({cutFit.short})</span>
            <strong>
              {includeGlueAndTape
                ? `+${telemetry.glueRange.nominal}g (${telemetry.glueRange.min}–${telemetry.glueRange.max}g)`
                : '+0g (Dry / Unassembled)'}
            </strong>
          </li>
        </ul>

        {/* Balance Profile */}
        <div
          style={{
            background: 'rgba(255, 255, 255, 0.05)',
            borderLeft: '3px solid #e06830',
            padding: '10px 12px',
            borderRadius: '0 8px 8px 0',
            marginBottom: 18,
          }}
        >
          <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#ffb18b', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
            Balance Profile: {telemetry.balanceProfile.label}
          </div>
          <p style={{ margin: '4px 0 0', fontSize: '0.78rem', color: 'rgba(245,240,230,0.8)', lineHeight: 1.45 }}>
            {telemetry.balanceProfile.detail}
          </p>
        </div>

        {/* Speed / Spin / Control / Dwell Telemetry */}
        <span className="calc-sec-label" style={{ color: '#ffb18b' }}>
          Performance Telemetry (Speed · Spin · Control · Dwell)
        </span>
        {statRows.map((row) => (
          <div key={row.key} className="calc-stat-row">
            <div className="calc-stat-head">
              <span>{row.label}</span>
              <span>{row.value}/100</span>
            </div>
            <div className="calc-stat-track">
              <div
                className="calc-stat-fill"
                style={{ width: `${row.value}%`, background: row.color }}
              />
            </div>
          </div>
        ))}

        {/* Live Price vs MRP */}
        <div className="calc-price-box">
          <div
            style={{
              display: 'flex',
              alignItems: 'baseline',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap',
            }}
          >
            <div>
              <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'rgba(245,240,230,0.7)' }}>
                Combined Setup Price
              </div>
              <div style={{ fontSize: '1.55rem', fontWeight: 800, color: '#ffffff' }}>
                {formatINR(telemetry.totalPrice)}{' '}
                <span
                  style={{
                    fontSize: '0.9rem',
                    fontWeight: 500,
                    textDecoration: 'line-through',
                    color: 'rgba(245,240,230,0.52)',
                  }}
                >
                  {formatINR(telemetry.totalMrp)}
                </span>
              </div>
            </div>
            <span
              style={{
                background: '#1b8a4b',
                color: '#ffffff',
                padding: '5px 10px',
                borderRadius: 6,
                fontSize: '0.74rem',
                fontWeight: 800,
              }}
            >
              Save {formatINR(telemetry.savings)} ({telemetry.discountPct}% OFF)
            </span>
          </div>
          <div style={{ marginTop: 8, fontSize: '0.76rem', color: '#ffb18b', fontWeight: 700 }}>
            ✓ Free VOC-Free Assembly + Edge Tape (₹0) · ✓ Insured Pan-India Express Shipping
          </div>
        </div>

        {/* Conversion Buttons */}
        <div className="calc-actions">
          <button
            type="button"
            onClick={handleAddSetupToBag}
            className={`calc-btn calc-btn-primary ${addedBanner ? 'is-added' : ''}`}
          >
            {addedBanner
              ? '✓ Complete Setup Added to Bag'
              : 'Add Complete Calculated Setup to Bag'}
          </button>
          <Link href={builderHref} className="calc-btn calc-btn-secondary">
            Fine-Tune in Builder →
          </Link>
          <a
            href={whatsappShareUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="calc-btn calc-btn-wa"
          >
            Share Specs on WhatsApp
          </a>
        </div>
      </aside>
    </div>
  );
}

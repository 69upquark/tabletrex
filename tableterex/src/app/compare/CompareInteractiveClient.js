'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import AddToBagMiniButton from '@/components/AddToBagMiniButton';
import { ALL_PRODUCTS } from '@/data/allProducts';
import {
  estimateProductMetrics,
  getAllResolvedComparisons,
  getComparisonBuilderHref,
} from '@/data/comparisons';
import {
  calcDiscountPercent,
  formatINR,
  inferMrpFromSale,
} from '@/utils/pricing';

const PICKER_CATEGORIES = ['All Gear', 'Rubbers', 'Blades', 'Ready Bats'];
const GUIDE_CATEGORIES = ['All', 'Rubbers', 'Blades', 'Ready Bats'];

const QUICK_PRESETS = [
  { label: 'Tenergy 05 vs Dignics 09C', leftId: 'tt-but-039', rightId: 'tt-but-045' },
  { label: 'Timo Boll ALC vs Viscaria', leftId: 'tt-but-065', rightId: 'tt-but-063' },
  { label: 'Fastarc G1 vs Tenergy 05', leftId: 'tt-nit-123', rightId: 'tt-but-039' },
  { label: 'Korbel vs Waldner Allplay', leftId: 'tt-but-053', rightId: 'tt-don-197' },
];

function normalizeName(value) {
  return String(value || '').replace(/\s+/g, ' ').trim();
}

function formatShortOrigin(origin) {
  if (!origin) return 'Imported Stock';
  return String(origin).replace(/^Made in\s+/i, '');
}

export default function CompareInteractiveClient() {
  const searchParams = useSearchParams();
  const resolvedMatchups = useMemo(() => getAllResolvedComparisons(), []);

  const [pickerCategory, setPickerCategory] = useState('All Gear');
  const [leftSearch, setLeftSearch] = useState('');
  const [rightSearch, setRightSearch] = useState('');
  const [leftId, setLeftId] = useState(() => {
    const l = searchParams?.get('left');
    return l && ALL_PRODUCTS.some((p) => p.id === l) ? l : 'tt-but-039';
  });
  const [rightId, setRightId] = useState(() => {
    const r = searchParams?.get('right');
    return r && ALL_PRODUCTS.some((p) => p.id === r) ? r : 'tt-but-045';
  });
  const [guideCategory, setGuideCategory] = useState('All');

  const categoryPool = useMemo(() => {
    if (pickerCategory === 'All Gear') return ALL_PRODUCTS;
    return ALL_PRODUCTS.filter((p) => p.category === pickerCategory);
  }, [pickerCategory]);

  const leftOptions = useMemo(() => {
    const q = leftSearch.trim().toLowerCase();
    const filtered = q
      ? ALL_PRODUCTS.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.brand.toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q) ||
            p.id.toLowerCase().includes(q)
        )
      : categoryPool;
    const current = ALL_PRODUCTS.find((p) => p.id === leftId);
    if (current && !filtered.some((p) => p.id === current.id)) {
      return [current, ...filtered];
    }
    return filtered;
  }, [categoryPool, leftSearch, leftId]);

  const rightOptions = useMemo(() => {
    const q = rightSearch.trim().toLowerCase();
    const filtered = q
      ? ALL_PRODUCTS.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.brand.toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q) ||
            p.id.toLowerCase().includes(q)
        )
      : categoryPool;
    const current = ALL_PRODUCTS.find((p) => p.id === rightId);
    if (current && !filtered.some((p) => p.id === current.id)) {
      return [current, ...filtered];
    }
    return filtered;
  }, [categoryPool, rightSearch, rightId]);

  const leftProduct = useMemo(
    () => ALL_PRODUCTS.find((p) => p.id === leftId) || ALL_PRODUCTS[0],
    [leftId]
  );
  const rightProduct = useMemo(
    () => ALL_PRODUCTS.find((p) => p.id === rightId) || ALL_PRODUCTS[1] || ALL_PRODUCTS[0],
    [rightId]
  );

  // Check if the selected pair matches a curated guide (in either order)
  const matchingCuratedGuide = useMemo(() => {
    return (
      resolvedMatchups.find(
        (m) =>
          (m.leftId === leftProduct.id && m.rightId === rightProduct.id) ||
          (m.leftId === rightProduct.id && m.rightId === leftProduct.id)
      ) || null
    );
  }, [resolvedMatchups, leftProduct.id, rightProduct.id]);

  const leftMetrics = useMemo(() => {
    if (matchingCuratedGuide) {
      if (matchingCuratedGuide.leftId === leftProduct.id) {
        return {
          ...matchingCuratedGuide.specsLeft,
          structure: matchingCuratedGuide.specsLeft.hardness,
        };
      }
      return {
        ...matchingCuratedGuide.specsRight,
        structure: matchingCuratedGuide.specsRight.hardness,
      };
    }
    return estimateProductMetrics(leftProduct);
  }, [matchingCuratedGuide, leftProduct]);

  const rightMetrics = useMemo(() => {
    if (matchingCuratedGuide) {
      if (matchingCuratedGuide.rightId === rightProduct.id) {
        return {
          ...matchingCuratedGuide.specsRight,
          structure: matchingCuratedGuide.specsRight.hardness,
        };
      }
      return {
        ...matchingCuratedGuide.specsLeft,
        structure: matchingCuratedGuide.specsLeft.hardness,
      };
    }
    return estimateProductMetrics(rightProduct);
  }, [matchingCuratedGuide, rightProduct]);

  const leftSale = Number(leftProduct.numericPrice) || 0;
  const rightSale = Number(rightProduct.numericPrice) || 0;
  const leftMrp = inferMrpFromSale(leftSale, leftProduct.mrpPrice);
  const rightMrp = inferMrpFromSale(rightSale, rightProduct.mrpPrice);
  const leftDiscount =
    Number(leftProduct.discountPercent) || calcDiscountPercent(leftMrp, leftSale);
  const rightDiscount =
    Number(rightProduct.discountPercent) || calcDiscountPercent(rightMrp, rightSale);

  const priceDiff = Math.abs(leftSale - rightSale);
  const priceBannerText =
    leftProduct.id === rightProduct.id
      ? 'Select two different products to compare price & performance.'
      : priceDiff === 0
        ? `Identical TableTrex Price (${formatINR(leftSale)}) — Decide by Spin, Speed & Sponge Feel`
        : leftSale < rightSale
          ? `Save ${formatINR(priceDiff)} with ${normalizeName(leftProduct.name)} (Option A)`
          : `Save ${formatINR(priceDiff)} with ${normalizeName(rightProduct.name)} (Option B)`;

  const builderHref = useMemo(
    () => getComparisonBuilderHref(leftProduct, rightProduct),
    [leftProduct, rightProduct]
  );

  const filteredGuides = useMemo(() => {
    if (guideCategory === 'All') return resolvedMatchups;
    return resolvedMatchups.filter((m) => m.category === guideCategory);
  }, [resolvedMatchups, guideCategory]);

  const handleCategorySwitch = (cat) => {
    setPickerCategory(cat);
    if (cat === 'All Gear') return;
    const pool = ALL_PRODUCTS.filter((p) => p.category === cat);
    if (pool.length >= 2) {
      if (leftProduct.category !== cat) setLeftId(pool[0].id);
      if (rightProduct.category !== cat) setRightId(pool[1].id);
    }
  };

  const handleSwap = () => {
    setLeftId(rightProduct.id);
    setRightId(leftProduct.id);
  };

  return (
    <main className="cmp-page">
      <style>{`
        .cmp-page {
          background: #e7dfcf;
          color: #111110;
          min-height: 100vh;
          padding: calc(var(--nav-h, 72px) + 28px) 0 88px;
          overflow-x: clip;
        }
        .cmp-wrap {
          max-width: 1320px;
          margin: 0 auto;
          padding: 0 24px;
        }
        .cmp-breadcrumb {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 8px;
          font-size: 0.72rem;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: #5c564a;
          margin-bottom: 18px;
        }
        .cmp-breadcrumb a {
          color: #111110;
          text-decoration: none;
          border-bottom: 1px solid rgba(17, 17, 16, 0.25);
        }
        .cmp-breadcrumb a:hover {
          color: #c85a32;
          border-color: #c85a32;
        }
        .cmp-hero {
          padding-bottom: 24px;
          border-bottom: 1.5px solid rgba(17, 17, 16, 0.16);
          margin-bottom: 28px;
        }
        .cmp-eyebrow {
          display: inline-block;
          font-size: 0.72rem;
          font-weight: 700;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: #c85a32;
          margin-bottom: 10px;
        }
        .cmp-h1 {
          font-family: var(--font-display, 'Bebas Neue', sans-serif);
          font-size: clamp(2.3rem, 5vw, 4rem);
          line-height: 0.96;
          letter-spacing: 0.02em;
          color: #111110;
          margin: 0 0 14px;
        }
        .cmp-lead {
          max-width: 780px;
          font-size: 0.96rem;
          font-weight: 500;
          line-height: 1.65;
          color: #2b2924;
          margin: 0;
        }
        .cmp-picker-shell {
          background: #f5f0e6;
          border: 1.5px solid rgba(17, 17, 16, 0.14);
          border-radius: 14px;
          padding: 24px;
          margin-bottom: 44px;
          box-shadow: 0 12px 32px rgba(17, 17, 16, 0.05);
        }
        .cmp-toolbar {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 18px;
        }
        .cmp-pills {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }
        .cmp-pill {
          padding: 7px 14px;
          border-radius: 999px;
          border: 1px solid rgba(17, 17, 16, 0.22);
          background: rgba(255, 255, 255, 0.6);
          color: #111110;
          font-size: 0.74rem;
          font-weight: 700;
          letter-spacing: 0.05em;
          text-transform: uppercase;
          cursor: pointer;
          transition: all 0.18s ease;
        }
        .cmp-pill:hover {
          border-color: #c85a32;
          color: #c85a32;
        }
        .cmp-pill-active {
          background: #111110;
          color: #f5f0e6;
          border-color: #111110;
        }
        .cmp-pill-active:hover {
          color: #f5f0e6;
          border-color: #111110;
        }
        .cmp-presets {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 8px;
          margin-bottom: 20px;
        }
        .cmp-presets-label {
          font-size: 0.7rem;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: #6b6558;
          margin-right: 4px;
        }
        .cmp-preset-btn {
          padding: 5px 11px;
          border-radius: 6px;
          border: 1px dashed rgba(17, 17, 16, 0.28);
          background: transparent;
          color: #111110;
          font-size: 0.72rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.15s ease;
        }
        .cmp-preset-btn:hover {
          border-color: #c85a32;
          color: #c85a32;
          background: rgba(200, 90, 50, 0.06);
        }
        .cmp-controls-grid {
          display: grid;
          grid-template-columns: 1fr auto 1fr;
          gap: 14px;
          align-items: end;
          margin-bottom: 20px;
        }
        .cmp-selector-box {
          display: flex;
          flex-direction: column;
          gap: 8px;
          background: #ede6d8;
          border: 1px solid rgba(17, 17, 16, 0.12);
          border-radius: 10px;
          padding: 14px;
          min-width: 0;
        }
        .cmp-selector-label {
          font-size: 0.7rem;
          font-weight: 700;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: #c85a32;
        }
        .cmp-input,
        .cmp-select {
          width: 100%;
          max-width: 100%;
          min-width: 0;
          box-sizing: border-box;
          padding: 10px 12px;
          border-radius: 8px;
          border: 1px solid rgba(17, 17, 16, 0.22);
          background: #ffffff;
          color: #111110;
          font-size: 0.85rem;
          font-weight: 600;
          outline: none;
        }
        .cmp-select {
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .cmp-input:focus,
        .cmp-select:focus {
          border-color: #c85a32;
        }
        .cmp-swap-btn {
          height: 44px;
          padding: 0 14px;
          border-radius: 999px;
          border: 1.5px solid #111110;
          background: #111110;
          color: #f5f0e6;
          font-size: 0.75rem;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          cursor: pointer;
          white-space: nowrap;
          transition: all 0.18s ease;
        }
        .cmp-swap-btn:hover {
          background: #c85a32;
          border-color: #c85a32;
        }
        .cmp-savings-banner {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          background: #111110;
          color: #f5f0e6;
          border-radius: 10px;
          padding: 14px 18px;
          margin-bottom: 20px;
        }
        .cmp-savings-main {
          font-size: 0.88rem;
          font-weight: 700;
          letter-spacing: 0.03em;
        }
        .cmp-savings-main span {
          color: #e06830;
          margin-right: 8px;
          font-size: 0.75rem;
          letter-spacing: 0.08em;
          text-transform: uppercase;
        }
        .cmp-guide-pill-link {
          display: inline-flex;
          align-items: center;
          padding: 6px 12px;
          border-radius: 999px;
          background: #c85a32;
          color: #ffffff;
          font-size: 0.74rem;
          font-weight: 700;
          text-decoration: none;
          letter-spacing: 0.04em;
        }
        .cmp-guide-pill-link:hover {
          background: #e06830;
        }
        .cmp-dual-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 20px;
        }
        .cmp-sku-card {
          background: #ffffff;
          border: 1px solid rgba(17, 17, 16, 0.12);
          border-radius: 12px;
          padding: 20px;
          display: flex;
          flex-direction: column;
          gap: 14px;
        }
        .cmp-sku-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }
        .cmp-sku-badge {
          font-size: 0.68rem;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: #6b6558;
        }
        .cmp-off-badge {
          padding: 4px 8px;
          border-radius: 999px;
          background: #111110;
          color: #f5f0e6;
          font-size: 0.68rem;
          font-weight: 700;
          letter-spacing: 0.05em;
        }
        .cmp-img-stage {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          height: 210px;
          background: #f5f0e6;
          border-radius: 10px;
          padding: 16px;
        }
        .cmp-sku-title {
          font-family: var(--font-display, 'Bebas Neue', sans-serif);
          font-size: 1.65rem;
          line-height: 1.05;
          letter-spacing: 0.02em;
          color: #111110;
          text-decoration: none;
        }
        .cmp-sku-title:hover {
          color: #c85a32;
        }
        .cmp-price-row {
          display: flex;
          flex-wrap: wrap;
          align-items: baseline;
          gap: 10px;
        }
        .cmp-price {
          font-size: 1.35rem;
          font-weight: 800;
          color: #111110;
        }
        .cmp-mrp {
          font-size: 0.9rem;
          color: #7c7568;
          text-decoration: line-through;
        }
        .cmp-save-chip {
          font-size: 0.72rem;
          font-weight: 700;
          color: #156d3b;
          background: rgba(21, 109, 59, 0.1);
          padding: 3px 8px;
          border-radius: 6px;
        }
        .cmp-meta-list {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 8px 12px;
          padding: 12px;
          border-radius: 8px;
          background: #f8f5ef;
          font-size: 0.78rem;
        }
        .cmp-meta-k {
          display: block;
          font-size: 0.65rem;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: #6b6558;
        }
        .cmp-meta-v {
          font-weight: 700;
          color: #111110;
        }
        .cmp-bars {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .cmp-bar-row {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .cmp-bar-head {
          display: flex;
          justify-content: space-between;
          font-size: 0.72rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.06em;
        }
        .cmp-bar-track {
          height: 8px;
          background: #e7dfcf;
          border-radius: 999px;
          overflow: hidden;
        }
        .cmp-bar-fill {
          height: 100%;
          border-radius: 999px;
          background: linear-gradient(90deg, #111110 0%, #c85a32 100%);
          transition: width 0.35s ease;
        }
        .cmp-card-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          margin-top: auto;
          padding-top: 6px;
        }
        .cmp-view-link {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 10px 14px;
          border-radius: 8px;
          border: 1px solid rgba(17, 17, 16, 0.24);
          color: #111110;
          font-size: 0.78rem;
          font-weight: 700;
          text-decoration: none;
          transition: all 0.18s ease;
        }
        .cmp-view-link:hover {
          border-color: #c85a32;
          color: #c85a32;
        }
        .cmp-builder-bar {
          margin-top: 20px;
          padding: 16px 20px;
          border-radius: 12px;
          background: #ede6d8;
          border: 1px solid rgba(17, 17, 16, 0.14);
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
        }
        .cmp-builder-copy {
          font-size: 0.86rem;
          font-weight: 600;
          color: #2b2924;
          margin: 0;
        }
        .cmp-builder-btn {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 11px 18px;
          border-radius: 8px;
          background: #c85a32;
          color: #ffffff;
          font-size: 0.82rem;
          font-weight: 700;
          letter-spacing: 0.04em;
          text-decoration: none;
          transition: background 0.18s ease;
        }
        .cmp-builder-btn:hover {
          background: #111110;
        }
        .cmp-section-head {
          display: flex;
          flex-wrap: wrap;
          align-items: flex-end;
          justify-content: space-between;
          gap: 16px;
          margin-bottom: 20px;
        }
        .cmp-h2 {
          font-family: var(--font-display, 'Bebas Neue', sans-serif);
          font-size: clamp(1.8rem, 3.6vw, 2.7rem);
          line-height: 1;
          color: #111110;
          margin: 6px 0 0;
        }
        .cmp-guides-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 18px;
        }
        .cmp-guide-card {
          background: #f5f0e6;
          border: 1px solid rgba(17, 17, 16, 0.14);
          border-radius: 12px;
          padding: 18px;
          display: flex;
          flex-direction: column;
          gap: 12px;
          text-decoration: none;
          color: inherit;
          transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease;
        }
        .cmp-guide-card:hover {
          transform: translateY(-3px);
          border-color: #c85a32;
          box-shadow: 0 12px 26px rgba(17, 17, 16, 0.08);
        }
        .cmp-guide-thumbs {
          display: grid;
          grid-template-columns: 1fr auto 1fr;
          align-items: center;
          gap: 8px;
          background: #ffffff;
          border-radius: 10px;
          padding: 12px;
        }
        .cmp-thumb-box {
          display: flex;
          align-items: center;
          justify-content: center;
          height: 92px;
        }
        .cmp-vs-chip {
          width: 30px;
          height: 30px;
          border-radius: 999px;
          background: #111110;
          color: #f5f0e6;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-size: 0.65rem;
          font-weight: 800;
          letter-spacing: 0.06em;
        }
        .cmp-guide-cat {
          font-size: 0.68rem;
          font-weight: 700;
          letter-spacing: 0.09em;
          text-transform: uppercase;
          color: #c85a32;
        }
        .cmp-guide-title {
          font-family: var(--font-display, 'Bebas Neue', sans-serif);
          font-size: 1.45rem;
          line-height: 1.05;
          color: #111110;
          margin: 0;
        }
        .cmp-guide-prices {
          font-size: 0.8rem;
          font-weight: 700;
          color: #2b2924;
        }
        .cmp-guide-save {
          display: inline-block;
          align-self: flex-start;
          padding: 4px 9px;
          border-radius: 6px;
          background: rgba(200, 90, 50, 0.12);
          color: #a94418;
          font-size: 0.72rem;
          font-weight: 700;
        }
        .cmp-guide-cta {
          margin-top: auto;
          font-size: 0.76rem;
          font-weight: 700;
          letter-spacing: 0.04em;
          color: #111110;
          border-top: 1px solid rgba(17, 17, 16, 0.1);
          padding-top: 10px;
        }
        @media (max-width: 1020px) {
          .cmp-guides-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }
        @media (max-width: 860px) {
          .cmp-controls-grid,
          .cmp-dual-grid {
            grid-template-columns: minmax(0, 1fr);
          }
          .cmp-swap-btn {
            width: 100%;
          }
        }
        @media (max-width: 640px) {
          .cmp-wrap {
            padding: 0 14px;
          }
          .cmp-picker-shell {
            padding: 0;
            background: transparent;
            border: 0;
          }
          .cmp-sku-card {
            padding: 14px;
          }
          .cmp-input,
          .cmp-select {
            font-size: 1rem;
            min-height: 44px;
          }
          .cmp-pills,
          .cmp-presets {
            flex-wrap: nowrap;
            overflow-x: auto;
            scrollbar-width: none;
            padding-bottom: 4px;
          }
          .cmp-pills::-webkit-scrollbar,
          .cmp-presets::-webkit-scrollbar {
            display: none;
          }
          .cmp-pill,
          .cmp-preset-btn {
            flex: 0 0 auto;
            min-height: 38px;
            white-space: nowrap;
          }
          .cmp-card-actions {
            flex-direction: column;
          }
          .cmp-card-actions > * {
            width: 100%;
            justify-content: center;
          }
          .cmp-guides-grid {
            grid-template-columns: minmax(0, 1fr);
          }
        }
        /* Minimal cream editorial alignment */
        .cmp-page {
          background: #FAF7F0;
        }
        .cmp-hero {
          border-bottom: 1px solid rgba(17, 17, 16, 0.1);
        }
        .cmp-eyebrow,
        .cmp-guide-cat {
          color: #C9561E;
        }
        .cmp-h1,
        .cmp-h2,
        .cmp-guide-title {
          font-family: 'Plus Jakarta Sans', var(--font-sans, sans-serif);
          font-weight: 800;
          letter-spacing: -0.025em;
          line-height: 1.1;
        }
        .cmp-picker-shell,
        .cmp-sku-card,
        .cmp-guide-card {
          background: #FFFFFF;
          border: 1px solid rgba(17, 17, 16, 0.09);
          border-radius: 16px;
          box-shadow: none;
        }
        .cmp-savings-banner {
          background: #F0EBE1;
          color: #111110;
          border-left: 3px solid #C9561E;
          border-radius: 10px;
        }
        .cmp-savings-banner strong {
          color: #C9561E;
        }
        .cmp-builder-btn,
        .cmp-pill-active {
          background: #111110;
          color: #FAF7F0;
          border-color: #111110;
        }
        .cmp-pill,
        .cmp-preset-btn {
          border-radius: 999px;
          border-style: solid;
          border-color: rgba(17, 17, 16, 0.14);
        }
      `}</style>

      <div className="cmp-wrap">
        <nav className="cmp-breadcrumb" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">Compare Table Tennis Gear</span>
        </nav>

        <header className="cmp-hero">
          <span className="cmp-eyebrow">
            TableTrex Equipment Lab · {ALL_PRODUCTS.length} SKUs · {resolvedMatchups.length} Guides
          </span>
          <h1 className="cmp-h1">Compare Any Two Blades, Rubbers or Ready Bats</h1>
          <p className="cmp-lead">
            Put any two products from our {ALL_PRODUCTS.length}-SKU catalog across 19 brands (Butterfly, Nittaku, Donic, Yasaka, Victas, Andro, Stiga, XIOM, DHS &amp; more)
            side-by-side. Compare live TableTrex INR prices, speed, spin, control, and origin—with free VOC-free workshop gluing and insured pan-India shipping.
          </p>
        </header>

        {/* Interactive Side-by-Side Comparison Picker */}
        <section className="cmp-picker-shell" aria-label="Interactive Side-by-Side Gear Picker">
          <div className="cmp-toolbar">
            <div className="cmp-pills" role="tablist" aria-label="Filter catalog category">
              {PICKER_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={pickerCategory === cat}
                  className={`cmp-pill${pickerCategory === cat ? ' cmp-pill-active' : ''}`}
                  onClick={() => handleCategorySwitch(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
            <span className="cmp-presets-label">
              Showing {categoryPool.length} SKUs · Insured Pan-India Shipping
            </span>
          </div>

          <div className="cmp-presets">
            <span className="cmp-presets-label">Quick Matchups:</span>
            {QUICK_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                className="cmp-preset-btn"
                onClick={() => {
                  setPickerCategory('All Gear');
                  setLeftSearch('');
                  setRightSearch('');
                  setLeftId(preset.leftId);
                  setRightId(preset.rightId);
                }}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="cmp-controls-grid">
            <div className="cmp-selector-box">
              <label htmlFor="compare-left-search" className="cmp-selector-label">
                Option A · Search or Select Any SKU
              </label>
              <input
                id="compare-left-search"
                type="search"
                className="cmp-input"
                placeholder="Search Butterfly, Tenergy, Viscaria, Korbel..."
                value={leftSearch}
                onChange={(e) => setLeftSearch(e.target.value)}
              />
              <select
                aria-label="Select Option A product"
                className="cmp-select"
                value={leftProduct.id}
                onChange={(e) => setLeftId(e.target.value)}
              >
                {leftOptions.map((item) => (
                  <option key={item.id} value={item.id}>
                    {normalizeName(item.name)} — {item.price} ({item.category})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              className="cmp-swap-btn"
              onClick={handleSwap}
              aria-label="Swap Option A and Option B"
            >
              Swap A ↔ B
            </button>

            <div className="cmp-selector-box">
              <label htmlFor="compare-right-search" className="cmp-selector-label">
                Option B · Search or Select Any SKU
              </label>
              <input
                id="compare-right-search"
                type="search"
                className="cmp-input"
                placeholder="Search Dignics, Fastarc, Rakza, Donic..."
                value={rightSearch}
                onChange={(e) => setRightSearch(e.target.value)}
              />
              <select
                aria-label="Select Option B product"
                className="cmp-select"
                value={rightProduct.id}
                onChange={(e) => setRightId(e.target.value)}
              >
                {rightOptions.map((item) => (
                  <option key={item.id} value={item.id}>
                    {normalizeName(item.name)} — {item.price} ({item.category})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="cmp-savings-banner">
            <div className="cmp-savings-main">
              <span>[ LIVE VERDICT ]</span>
              {priceBannerText}
            </div>
            {matchingCuratedGuide && (
              <Link
                href={`/compare/${matchingCuratedGuide.slug}`}
                className="cmp-guide-pill-link"
              >
                Open Full Pro Guide &amp; FAQs →
              </Link>
            )}
          </div>

          <div className="cmp-dual-grid">
            {[
              {
                side: 'Option A',
                product: leftProduct,
                metrics: leftMetrics,
                sale: leftSale,
                mrp: leftMrp,
                discount: leftDiscount,
              },
              {
                side: 'Option B',
                product: rightProduct,
                metrics: rightMetrics,
                sale: rightSale,
                mrp: rightMrp,
                discount: rightDiscount,
              },
            ].map(({ side, product, metrics, sale }) => {
              const cleanTitle = normalizeName(product.name);
              return (
                <article key={`${side}-${product.id}`} className="cmp-sku-card">
                  <div className="cmp-sku-top">
                    <span className="cmp-sku-badge">
                      {side} · {product.brand} · {product.category}
                    </span>
                  </div>

                  <Link href={`/products/${product.id}`} className="cmp-img-stage">
                    <Image
                      src={product.image || '/images/hero-action.webp'}
                      alt={`${cleanTitle} — ${product.brand} ${product.category}`}
                      width={210}
                      height={180}
                      style={{ objectFit: 'contain', maxHeight: '175px', width: 'auto' }}
                    />
                  </Link>

                  <Link href={`/products/${product.id}`} className="cmp-sku-title">
                    {cleanTitle}
                  </Link>

                  <div className="cmp-price-row">
                    <span className="cmp-price">{formatINR(sale)}</span>
                  </div>

                  <div className="cmp-meta-list">
                    <div>
                      <span className="cmp-meta-k">Availability</span>
                      <span className="cmp-meta-v">
                        {product.inStock === false ? 'Out of Stock · Check Similar' : 'In Stock · Pune'}
                      </span>
                    </div>
                    <div>
                      <span className="cmp-meta-k">Origin</span>
                      <span className="cmp-meta-v">{formatShortOrigin(product.origin)}</span>
                    </div>
                    <div>
                      <span className="cmp-meta-k">Spec / Profile</span>
                      <span className="cmp-meta-v">{metrics.structure}</span>
                    </div>
                    <div>
                      <span className="cmp-meta-k">Pan-India Shipping</span>
                      <span className="cmp-meta-v">Insured Express</span>
                    </div>
                  </div>

                  <div className="cmp-bars" aria-label={`${cleanTitle} performance bars`}>
                    {[
                      { label: 'Speed', val: metrics.speed },
                      { label: 'Spin', val: metrics.spin },
                      { label: 'Control', val: metrics.control },
                    ].map((stat) => (
                      <div key={stat.label} className="cmp-bar-row">
                        <div className="cmp-bar-head">
                          <span>{stat.label}</span>
                          <span>{stat.val}/100</span>
                        </div>
                        <div className="cmp-bar-track">
                          <div
                            className="cmp-bar-fill"
                            style={{ width: `${Math.min(100, Math.max(20, stat.val))}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="cmp-card-actions">
                    <AddToBagMiniButton
                      product={product}
                      label={`Add ${side} to Bag`}
                    />
                    <Link href={`/products/${product.id}`} className="cmp-view-link">
                      Full Specs →
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="cmp-builder-bar">
            <p className="cmp-builder-copy">
              Want to combine a blade and rubber—or put one rubber on Forehand and the other on
              Backhand? TableTrex assembles &amp; edge-tapes your bat for ₹0.
            </p>
            <Link href={builderHref} className="cmp-builder-btn">
              Pair in Custom Bat Builder →
            </Link>
          </div>
        </section>

        {/* Flagship Head-to-Head Guides */}
        <section aria-labelledby="flagship-matchups-heading">
          <div className="cmp-section-head">
            <div>
              <span className="cmp-eyebrow">{resolvedMatchups.length} Head-to-Head Guides</span>
              <h2 id="flagship-matchups-heading" className="cmp-h2">
                Gear Matchups &amp; Player Verdicts
              </h2>
            </div>
            <div className="cmp-pills" role="tablist" aria-label="Filter matchup guides">
              {GUIDE_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={guideCategory === cat}
                  className={`cmp-pill${guideCategory === cat ? ' cmp-pill-active' : ''}`}
                  onClick={() => setGuideCategory(cat)}
                >
                  {cat === 'All' ? `All (${resolvedMatchups.length})` : cat}
                </button>
              ))}
            </div>
          </div>

          <div className="cmp-guides-grid">
            {filteredGuides.map((matchup) => {
              const leftName = normalizeName(matchup.leftProduct.name);
              const rightName = normalizeName(matchup.rightProduct.name);
              return (
                <Link
                  key={matchup.slug}
                  href={`/compare/${matchup.slug}`}
                  className="cmp-guide-card"
                >
                  <div className="cmp-guide-thumbs">
                    <div className="cmp-thumb-box">
                      <Image
                        src={matchup.leftProduct.image || '/images/hero-action.webp'}
                        alt={leftName}
                        width={96}
                        height={86}
                        style={{ objectFit: 'contain', maxHeight: '84px', width: 'auto' }}
                      />
                    </div>
                    <span className="cmp-vs-chip">VS</span>
                    <div className="cmp-thumb-box">
                      <Image
                        src={matchup.rightProduct.image || '/images/hero-action.webp'}
                        alt={rightName}
                        width={96}
                        height={86}
                        style={{ objectFit: 'contain', maxHeight: '84px', width: 'auto' }}
                      />
                    </div>
                  </div>

                  <span className="cmp-guide-cat">{matchup.category} Matchup</span>
                  <h3 className="cmp-guide-title">{matchup.shortTitle}</h3>
                  <div className="cmp-guide-prices">
                    {formatINR(matchup.leftProduct.numericPrice)} vs{' '}
                    {formatINR(matchup.rightProduct.numericPrice)}
                  </div>
                  <span className="cmp-guide-save">{matchup.priceNote}</span>
                  <span className="cmp-guide-cta">Read Side-by-Side Verdict &amp; FAQs →</span>
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
}

'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ALL_PRODUCTS } from '@/data/allProducts';
import { searchProducts } from '@/utils/productSearch';
import { calcDiscountPercent, formatINR, inferMrpFromSale } from '@/utils/pricing';
import AddToBagMiniButton from '@/components/AddToBagMiniButton';
import ReferralGenerator from '@/components/ReferralGenerator';

const BRAND_TABS = ['ALL', 'Butterfly', 'Nittaku', 'Donic', 'Yasaka', 'Looop'];

const CATEGORY_TABS = [
  'ALL',
  'Blades',
  'Rubbers',
  'Ready Bats',
  'Plastic Balls',
  'Care & Glue',
];

const SORT_OPTIONS = [
  { value: 'featured', label: 'Featured' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
];

const PRICE_LIST_FAQS = [
  {
    question: 'Are all prices on the TableTrex price list inclusive of GST with tax invoice?',
    answer:
      'Yes. Every price listed on TableTrex (tabletrex.in) is inclusive of applicable Indian GST. Academies, schools, corporate clubs, and players can enter their GSTIN at checkout or via WhatsApp concierge to receive a formal GST tax invoice with every dispatch.',
  },
  {
    question: 'How are TableTrex prices structured?',
    answer:
      'TableTrex sources through verified table tennis distribution channels across Butterfly, Nittaku, Donic, Yasaka, and 16 more brands. Operating as an online table tennis shop from Pune, we publish straightforward direct INR prices for individual players, coaches, and clubs.',
  },
  {
    question: 'What is the shipping cost for orders placed from this price list?',
    answer:
      'Every catalog order dispatches from our Pune warehouse via Insured Pan-India Express Shipping in tamper-proof, shock-protected packaging with end-to-end transit insurance across 19,000+ Indian pin codes. Courier charges are calculated transparently at checkout.',
  },
  {
    question: 'Do you provide Free VOC-free rubber gluing and custom blade assembly?',
    answer:
      'Yes. When you pair any blade with two rubbers from the price list, TableTrex technicians perform complimentary ITTF-compliant VOC-free water-based gluing, precision edge trimming, blade sealing, and protective edge taping at ₹0 extra charge before dispatch.',
  },
];

function normalizeText(value) {
  return String(value || '').replace(/\s+/g, ' ').trim();
}

const ENRICHED_PRODUCTS = ALL_PRODUCTS.map((product) => {
  const saleNum = Number(product.numericPrice) || 0;
  const mrpNum = inferMrpFromSale(saleNum, product.mrpPrice);
  const savingsNum = Math.max(0, mrpNum - saleNum);
  const discountPct =
    Number(product.discountPercent) || calcDiscountPercent(mrpNum, saleNum);

  return {
    ...product,
    cleanName: normalizeText(product.name),
    cleanSpecs: normalizeText(product.specs),
    saleNum,
    mrpNum,
    savingsNum,
    discountPct,
  };
});

export default function PriceListClient() {
  const [selectedBrand, setSelectedBrand] = useState('ALL');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('featured');

  const searchedPool = useMemo(() => {
    const q = searchQuery.trim();
    if (!q) return ENRICHED_PRODUCTS;
    return searchProducts(ENRICHED_PRODUCTS, q);
  }, [searchQuery]);

  const brandCounts = useMemo(() => {
    const counts = { ALL: 0 };
    for (const brand of BRAND_TABS) {
      if (brand !== 'ALL') counts[brand] = 0;
    }
    for (const item of searchedPool) {
      if (selectedCategory !== 'ALL' && item.category !== selectedCategory) continue;
      counts.ALL += 1;
      if (Object.prototype.hasOwnProperty.call(counts, item.brand)) {
        counts[item.brand] += 1;
      }
    }
    return counts;
  }, [searchedPool, selectedCategory]);

  const categoryCounts = useMemo(() => {
    const counts = { ALL: 0 };
    for (const cat of CATEGORY_TABS) {
      if (cat !== 'ALL') counts[cat] = 0;
    }
    for (const item of searchedPool) {
      if (selectedBrand !== 'ALL' && item.brand !== selectedBrand) continue;
      counts.ALL += 1;
      if (Object.prototype.hasOwnProperty.call(counts, item.category)) {
        counts[item.category] += 1;
      }
    }
    return counts;
  }, [searchedPool, selectedBrand]);

  const filteredProducts = useMemo(() => {
    const list = searchedPool.filter((item) => {
      if (selectedBrand !== 'ALL' && item.brand !== selectedBrand) return false;
      if (selectedCategory !== 'ALL' && item.category !== selectedCategory) return false;
      return true;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.saleNum - b.saleNum);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.saleNum - a.saleNum);
    }
    return list;
  }, [searchedPool, selectedBrand, selectedCategory, sortBy]);

  const summaryStats = useMemo(() => {
    const count = filteredProducts.length;
    if (count === 0) {
      return {
        totalSkus: 0,
        avgSavingsPct: 47,
        lowestPrice: 0,
        highestSavings: 0,
      };
    }

    let pctSum = 0;
    let lowest = Infinity;
    let maxSave = 0;

    for (const item of filteredProducts) {
      pctSum += item.discountPct;
      if (item.saleNum > 0 && item.saleNum < lowest) lowest = item.saleNum;
      if (item.savingsNum > maxSave) maxSave = item.savingsNum;
    }

    return {
      totalSkus: count,
      avgSavingsPct: Math.round(pctSum / count),
      lowestPrice: Number.isFinite(lowest) ? lowest : 0,
      highestSavings: maxSave,
    };
  }, [filteredProducts]);

  const whatsappShareUrl = useMemo(() => {
    const filterParts = [];
    if (selectedBrand !== 'ALL') filterParts.push(`Brand: ${selectedBrand}`);
    if (selectedCategory !== 'ALL') filterParts.push(`Category: ${selectedCategory}`);
    if (searchQuery.trim()) filterParts.push(`Search: "${searchQuery.trim()}"`);

    const scopeLine =
      filterParts.length > 0
        ? `Filtered View (${filterParts.join(' · ')}) — ${summaryStats.totalSkus} SKUs`
        : `Complete Official Catalog — ${ALL_PRODUCTS.length} Verified SKUs`;

    const lines = [
      '🏓 *TableTrex India — Official Table Tennis Price List*',
      '',
      `📋 ${scopeLine}`,
      summaryStats.lowestPrice > 0
        ? `💰 Starting from ${formatINR(summaryStats.lowestPrice)}`
        : null,
      '🧾 GST Tax Invoice Ready · Free VOC-Free Assembly',
      '🚚 Insured Pan-India Express Shipping',
      '',
      '🔗 View Live Price List & Order:',
      'https://tabletrex.in/price-list',
    ].filter((line) => line !== null);

    return `https://wa.me/?text=${encodeURIComponent(lines.join('\n'))}`;
  }, [selectedBrand, selectedCategory, searchQuery, summaryStats]);

  const hasActiveFilters =
    selectedBrand !== 'ALL' ||
    selectedCategory !== 'ALL' ||
    searchQuery.trim().length > 0 ||
    sortBy !== 'featured';

  const handleResetFilters = () => {
    setSelectedBrand('ALL');
    setSelectedCategory('ALL');
    setSearchQuery('');
    setSortBy('featured');
  };

  const handlePrint = () => {
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  return (
    <main className="pl-page">
      <style>{`
        .pl-sr-only {
          position: absolute;
          width: 1px;
          height: 1px;
          padding: 0;
          margin: -1px;
          overflow: hidden;
          clip: rect(0, 0, 0, 0);
          white-space: nowrap;
          border: 0;
        }
        .pl-page {
          background: #e7dfcf;
          color: #111110;
          min-height: 100vh;
          padding: calc(var(--nav-h, 72px) + 28px) 0 88px;
        }
        .pl-wrap {
          max-width: 1340px;
          margin: 0 auto;
          padding: 0 24px;
        }
        .pl-print-header {
          display: none;
        }
        .pl-breadcrumb {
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
        .pl-breadcrumb a {
          color: #111110;
          text-decoration: none;
          border-bottom: 1px solid rgba(17, 17, 16, 0.25);
        }
        .pl-breadcrumb a:hover {
          color: #c9561e;
          border-color: #c9561e;
        }
        .pl-hero {
          background: #111110;
          color: #f5f0e6;
          border-radius: 14px;
          padding: 34px 32px;
          margin-bottom: 22px;
          border: 1px solid rgba(255, 255, 255, 0.08);
        }
        .pl-eyebrow {
          display: inline-block;
          font-size: 0.72rem;
          font-weight: 800;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: #e06830;
          margin-bottom: 10px;
        }
        .pl-h1 {
          font-family: var(--font-display, 'Bebas Neue', sans-serif);
          font-size: clamp(2.2rem, 5vw, 3.9rem);
          line-height: 0.96;
          letter-spacing: 0.02em;
          color: #ffffff;
          margin: 0 0 12px;
        }
        .pl-hero-copy {
          font-size: 0.95rem;
          font-weight: 500;
          line-height: 1.65;
          color: rgba(245, 240, 230, 0.86);
          max-width: 880px;
          margin: 0 0 22px;
        }
        .pl-actions-bar {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 10px;
        }
        .pl-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 11px 18px;
          border-radius: 8px;
          font-size: 0.75rem;
          font-weight: 800;
          letter-spacing: 0.07em;
          text-transform: uppercase;
          text-decoration: none;
          cursor: pointer;
          border: 1px solid transparent;
          transition: transform 0.15s ease, background 0.2s ease, border-color 0.2s ease;
        }
        .pl-btn:hover {
          transform: translateY(-1px);
        }
        .pl-btn-orange {
          background: #c9561e;
          color: #ffffff;
        }
        .pl-btn-orange:hover {
          background: #e06830;
        }
        .pl-btn-whatsapp {
          background: #1b8a4b;
          color: #ffffff;
        }
        .pl-btn-whatsapp:hover {
          background: #15733e;
        }
        .pl-btn-dark {
          background: rgba(245, 240, 230, 0.1);
          color: #f5f0e6;
          border-color: rgba(245, 240, 230, 0.26);
        }
        .pl-btn-dark:hover {
          background: rgba(245, 240, 230, 0.18);
          border-color: rgba(245, 240, 230, 0.5);
        }
        .pl-stats-strip {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 14px;
          margin-bottom: 22px;
        }
        .pl-stat-card {
          background: #f5f0e6;
          border: 1px solid rgba(17, 17, 16, 0.14);
          border-radius: 10px;
          padding: 16px 18px;
        }
        .pl-stat-label {
          font-size: 0.68rem;
          font-weight: 700;
          letter-spacing: 0.09em;
          text-transform: uppercase;
          color: #6b6558;
          margin-bottom: 6px;
        }
        .pl-stat-value {
          font-family: var(--font-display, 'Bebas Neue', sans-serif);
          font-size: clamp(1.7rem, 2.8vw, 2.25rem);
          line-height: 1;
          color: #111110;
          font-variant-numeric: tabular-nums;
        }
        .pl-stat-value.accent {
          color: #c9561e;
        }
        .pl-controls-wrap {
          background: #f5f0e6;
          border: 1px solid rgba(17, 17, 16, 0.14);
          border-radius: 12px;
          padding: 18px 20px;
          margin-bottom: 20px;
          display: flex;
          flex-direction: column;
          gap: 14px;
        }
        .pl-search-sort-row {
          display: grid;
          grid-template-columns: 1fr 240px auto;
          gap: 12px;
          align-items: center;
        }
        .pl-input-wrap {
          position: relative;
          min-width: 0;
        }
        .pl-search-input {
          width: 100%;
          max-width: 100%;
          min-width: 0;
          box-sizing: border-box;
          padding: 11px 14px;
          border-radius: 8px;
          border: 1.5px solid rgba(17, 17, 16, 0.2);
          background: #ffffff;
          color: #111110;
          font-size: 0.88rem;
          font-weight: 600;
          outline: none;
          transition: border-color 0.2s ease;
        }
        .pl-search-input:focus {
          border-color: #c9561e;
        }
        .pl-select {
          width: 100%;
          max-width: 100%;
          min-width: 0;
          box-sizing: border-box;
          padding: 11px 12px;
          border-radius: 8px;
          border: 1.5px solid rgba(17, 17, 16, 0.2);
          background: #ffffff;
          color: #111110;
          font-size: 0.82rem;
          font-weight: 700;
          cursor: pointer;
          outline: none;
        }
        .pl-select:focus {
          border-color: #c9561e;
        }
        .pl-reset-btn {
          padding: 11px 14px;
          border-radius: 8px;
          border: 1px solid rgba(17, 17, 16, 0.22);
          background: transparent;
          color: #111110;
          font-size: 0.74rem;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          cursor: pointer;
        }
        .pl-reset-btn:hover {
          background: #111110;
          color: #f5f0e6;
        }
        .pl-filter-group {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 8px;
        }
        .pl-filter-title {
          font-size: 0.68rem;
          font-weight: 800;
          letter-spacing: 0.09em;
          text-transform: uppercase;
          color: #6b6558;
          min-width: 78px;
        }
        .pl-tab {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 7px 12px;
          border-radius: 999px;
          border: 1px solid rgba(17, 17, 16, 0.18);
          background: #ffffff;
          color: #111110;
          font-size: 0.74rem;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.15s ease;
        }
        .pl-tab:hover {
          border-color: #c9561e;
          color: #c9561e;
        }
        .pl-tab.active {
          background: #111110;
          color: #f5f0e6;
          border-color: #111110;
        }
        .pl-tab-count {
          font-size: 0.68rem;
          opacity: 0.72;
          font-variant-numeric: tabular-nums;
        }
        .pl-table-shell {
          background: #f5f0e6;
          border: 1px solid rgba(17, 17, 16, 0.15);
          border-radius: 12px;
          overflow: hidden;
          box-shadow: 0 10px 26px rgba(17, 17, 16, 0.05);
        }
        .pl-table-meta {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          padding: 13px 18px;
          background: #ebe3d3;
          border-bottom: 1px solid rgba(17, 17, 16, 0.12);
          font-size: 0.75rem;
          font-weight: 700;
          color: #4b463c;
        }
        .pl-table {
          width: 100%;
          border-collapse: collapse;
          text-align: left;
        }
        .pl-table thead th {
          background: #111110;
          color: #f5f0e6;
          font-size: 0.69rem;
          font-weight: 800;
          letter-spacing: 0.09em;
          text-transform: uppercase;
          padding: 13px 14px;
          white-space: nowrap;
        }
        .pl-table tbody tr {
          border-bottom: 1px solid rgba(17, 17, 16, 0.1);
          transition: background 0.15s ease;
        }
        .pl-table tbody tr:hover {
          background: rgba(255, 255, 255, 0.65);
        }
        .pl-table tbody td {
          padding: 11px 14px;
          vertical-align: middle;
          font-size: 0.86rem;
        }
        .pl-thumb-box {
          width: 44px;
          height: 44px;
          border-radius: 8px;
          background: #ffffff;
          border: 1px solid rgba(17, 17, 16, 0.1);
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          padding: 2px;
        }
        .pl-brand-cat {
          display: flex;
          flex-direction: column;
          gap: 3px;
        }
        .pl-brand-pill {
          display: inline-block;
          width: fit-content;
          font-size: 0.68rem;
          font-weight: 800;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          color: #111110;
          background: #e7dfcf;
          padding: 2px 7px;
          border-radius: 4px;
        }
        .pl-cat-label {
          font-size: 0.72rem;
          font-weight: 600;
          color: #6b6558;
        }
        .pl-product-link {
          color: #111110;
          font-weight: 700;
          font-size: 0.92rem;
          text-decoration: none;
          line-height: 1.3;
          display: inline-block;
        }
        .pl-product-link:hover {
          color: #c9561e;
          text-decoration: underline;
        }
        .pl-specs-sub {
          font-size: 0.73rem;
          font-weight: 500;
          color: #6b6558;
          margin-top: 2px;
          line-height: 1.35;
        }
        .pl-num {
          font-variant-numeric: tabular-nums;
          white-space: nowrap;
        }
        .pl-sale-price {
          font-size: 0.98rem;
          font-weight: 800;
          color: #111110;
        }
        .pl-mrp-price {
          font-size: 0.82rem;
          font-weight: 600;
          color: #7b7466;
          text-decoration: line-through;
        }
        .pl-save-badge {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 4px 8px;
          border-radius: 5px;
          background: rgba(201, 86, 30, 0.12);
          color: #b44612;
          font-size: 0.74rem;
          font-weight: 800;
          white-space: nowrap;
          font-variant-numeric: tabular-nums;
        }
        .pl-empty {
          padding: 48px 24px;
          text-align: center;
        }
        .pl-empty-title {
          font-family: var(--font-display, 'Bebas Neue', sans-serif);
          font-size: 1.8rem;
          margin-bottom: 8px;
        }
        .pl-empty-copy {
          font-size: 0.88rem;
          color: #6b6558;
          margin-bottom: 16px;
        }
        .pl-referral-wrap {
          margin-top: 34px;
        }
        .pl-faq-section {
          margin-top: 36px;
          background: #f5f0e6;
          border: 1px solid rgba(17, 17, 16, 0.14);
          border-radius: 12px;
          padding: 26px 24px;
        }
        .pl-faq-heading {
          font-family: var(--font-display, 'Bebas Neue', sans-serif);
          font-size: clamp(1.6rem, 3vw, 2.2rem);
          letter-spacing: 0.03em;
          margin: 0 0 16px;
        }
        .pl-faq-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 16px;
        }
        .pl-faq-card {
          background: #ffffff;
          border: 1px solid rgba(17, 17, 16, 0.1);
          border-radius: 9px;
          padding: 16px 18px;
        }
        .pl-faq-q {
          font-size: 0.88rem;
          font-weight: 800;
          color: #111110;
          margin: 0 0 6px;
          line-height: 1.4;
        }
        .pl-faq-a {
          font-size: 0.82rem;
          font-weight: 500;
          color: #4f4a40;
          margin: 0;
          line-height: 1.55;
        }

        @media (max-width: 980px) {
          .pl-stats-strip {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
          .pl-search-sort-row {
            grid-template-columns: minmax(0, 1fr);
          }
          .pl-faq-grid {
            grid-template-columns: minmax(0, 1fr);
          }
        }

        @media (max-width: 768px) {
          .pl-wrap {
            padding: 0 14px;
          }
          .pl-hero {
            padding: 24px 18px;
          }
          .pl-filter-title {
            width: 100%;
            margin-bottom: 4px;
          }
          .pl-table thead {
            display: none;
          }
          .pl-table,
          .pl-table tbody,
          .pl-table tr,
          .pl-table td {
            display: block;
            width: 100%;
          }
          .pl-table tbody tr {
            padding: 14px;
            background: #f5f0e6;
            border-bottom: 6px solid #e7dfcf;
          }
          .pl-table tbody td {
            padding: 4px 0;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
          }
          .pl-table tbody td[data-label]::before {
            content: attr(data-label);
            font-size: 0.68rem;
            font-weight: 800;
            letter-spacing: 0.08em;
            text-transform: uppercase;
            color: #6b6558;
            flex-shrink: 0;
          }
          .pl-table tbody td.pl-td-product {
            flex-direction: column;
            align-items: flex-start;
          }
          .pl-table tbody td.pl-td-thumb {
            justify-content: flex-start;
          }
          .pl-table tbody td.pl-col-action {
            padding-top: 10px;
            margin-top: 6px;
            border-top: 1px dashed rgba(17, 17, 16, 0.14);
            justify-content: flex-end;
          }
        }

        @media print {
          @page {
            size: A4 portrait;
            margin: 12mm;
          }
          body {
            background: #ffffff !important;
            color: #000000 !important;
          }
          body::before,
          .navbar,
          .footer,
          .cursor,
          .cursor-ring,
          .pl-no-print,
          .pl-col-action {
            display: none !important;
          }
          .pl-sr-only {
          position: absolute;
          width: 1px;
          height: 1px;
          padding: 0;
          margin: -1px;
          overflow: hidden;
          clip: rect(0, 0, 0, 0);
          white-space: nowrap;
          border: 0;
        }
        .pl-page {
            background: #ffffff !important;
            padding: 0 !important;
            min-height: auto !important;
          }
          .pl-wrap {
            max-width: 100% !important;
            padding: 0 !important;
          }
          .pl-print-header {
            display: block !important;
            border-bottom: 2px solid #111110;
            padding-bottom: 10px;
            margin-bottom: 14px;
          }
          .pl-print-title {
            font-family: var(--font-display, 'Bebas Neue', sans-serif);
            font-size: 22pt;
            letter-spacing: 0.03em;
            margin: 0 0 4px;
            color: #111110;
          }
          .pl-print-sub {
            font-size: 8.5pt;
            color: #333333;
            margin: 0;
            line-height: 1.45;
          }
          .pl-stats-strip {
            grid-template-columns: repeat(4, minmax(0, 1fr)) !important;
            gap: 8px !important;
            margin-bottom: 12px !important;
          }
          .pl-stat-card {
            background: #ffffff !important;
            border: 1px solid #cccccc !important;
            padding: 8px 10px !important;
          }
          .pl-stat-value {
            font-size: 14pt !important;
          }
          .pl-table-shell {
            background: #ffffff !important;
            border: 1px solid #bbbbbb !important;
            box-shadow: none !important;
            border-radius: 0 !important;
          }
          .pl-table-meta {
            background: #f5f5f5 !important;
            font-size: 8pt !important;
            padding: 6px 10px !important;
          }
          .pl-table thead {
            display: table-header-group !important;
          }
          .pl-table thead th {
            background: #111110 !important;
            color: #ffffff !important;
            font-size: 7.5pt !important;
            padding: 7px 8px !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .pl-table tbody tr {
            break-inside: avoid;
            page-break-inside: avoid;
          }
          .pl-table tbody td {
            padding: 6px 8px !important;
            font-size: 8.5pt !important;
            border-bottom: 1px solid #e2e2e2 !important;
          }
          .pl-thumb-box {
            width: 30px !important;
            height: 30px !important;
          }
          .pl-product-link {
            font-size: 8.5pt !important;
            text-decoration: none !important;
          }
          .pl-specs-sub {
            font-size: 7pt !important;
          }
          .pl-faq-section {
            background: #ffffff !important;
            border: 1px solid #cccccc !important;
            margin-top: 16px !important;
            padding: 12px !important;
            break-inside: avoid;
          }
          .pl-faq-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 8px !important;
          }
        }
        /* Minimal cream editorial alignment + mobile pill rails */
        .pl-page {
          background: #FAF7F0;
          overflow-x: clip;
        }
        .pl-hero {
          background: #F0EBE1;
          color: #111110;
          border: 1px solid rgba(17, 17, 16, 0.09);
          border-radius: 18px;
        }
        .pl-hero h1,
        .pl-h1,
        .pl-h2 {
          font-family: 'Plus Jakarta Sans', var(--font-sans, sans-serif);
          font-weight: 800;
          letter-spacing: -0.025em;
          color: #111110;
        }
        .pl-hero p,
        .pl-hero-sub,
        .pl-hero-copy {
          color: #3f3b33 !important;
        }
        .pl-btn-dark {
          background: #111110 !important;
          color: #FAF7F0 !important;
          border: 1px solid #111110 !important;
          border-radius: 999px;
        }
        .pl-btn {
          border-radius: 999px;
        }
        .pl-eyebrow {
          color: #C9561E;
        }
        .pl-controls-wrap,
        .pl-faq-section {
          background: #FFFFFF;
          border: 1px solid rgba(17, 17, 16, 0.09);
          border-radius: 16px;
        }
        @media (max-width: 768px) {
          .pl-wrap {
            padding: 0 14px;
          }
          .pl-hero {
            padding: 20px 16px;
          }
          .pl-filter-group {
            flex-wrap: nowrap;
            overflow-x: auto;
            scrollbar-width: none;
            padding-bottom: 4px;
          }
          .pl-filter-group::-webkit-scrollbar {
            display: none;
          }
          .pl-tab {
            flex: 0 0 auto;
            white-space: nowrap;
            min-height: 38px;
          }
          .pl-input,
          .pl-select {
            font-size: 1rem;
            min-height: 44px;
          }
          .pl-table tbody tr {
            border-bottom: 1px solid rgba(17, 17, 16, 0.08) !important;
            border-radius: 14px;
            background: #FFFFFF;
            margin-bottom: 10px;
            overflow: hidden;
          }
        }
      `}</style>

      <div className="pl-wrap">
        {/* Print-Only Official Letterhead */}
        <div className="pl-print-header">
          <p className="pl-print-title">
            TABLETREX INDIA — OFFICIAL TABLE TENNIS PRICE LIST
          </p>
          <p className="pl-print-sub">
            tabletrex.in · hello@tabletrex.in · +91 72498 21567 · Pune, Maharashtra ·
            GST Tax Invoice Ready · Free VOC-Free Gluing · Insured Pan-India Express Shipping ·
            Showing {summaryStats.totalSkus} SKUs
            {selectedBrand !== 'ALL' ? ` · Brand: ${selectedBrand}` : ''}
            {selectedCategory !== 'ALL' ? ` · Category: ${selectedCategory}` : ''}
          </p>
        </div>

        {/* Breadcrumb */}
        <nav className="pl-breadcrumb pl-no-print" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span aria-hidden="true">/</span>
          <span>Price List</span>
        </nav>

        {/* Hero & Action Toolbar */}
        <section className="pl-hero pl-no-print" aria-labelledby="pl-heading">
          <span className="pl-eyebrow">
            2026 Verified Catalog · {ALL_PRODUCTS.length} Official SKUs · 19 Brands · GST Invoice Ready
          </span>
          <h1 id="pl-heading" className="pl-h1">
            Table Tennis Blades &amp; Rubbers Price List India
          </h1>
          <p className="pl-hero-copy">
            Direct INR price sheet across 19 global brands including Butterfly, Nittaku, Donic, Yasaka, Victas, Andro, Stiga, XIOM, DHS, Yinhe, Joola &amp; more. Every SKU includes GST tax invoicing, complimentary VOC-free
            rubber gluing on blade+rubber combos, and Insured Pan-India Express Shipping
            from Pune, Maharashtra.
          </p>

          <div className="pl-actions-bar">
            <button
              type="button"
              onClick={handlePrint}
              className="pl-btn pl-btn-orange"
            >
              🖨️ Print / Save Price List PDF
            </button>
            <a
              href={whatsappShareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="pl-btn pl-btn-whatsapp"
            >
              💬 Share Price List on WhatsApp
            </a>
            <Link href="/academy" className="pl-btn pl-btn-dark">
              Order Academy Bulk →
            </Link>
          </div>
        </section>

        {/* Summary Stats Strip */}
        <section className="pl-stats-strip" aria-label="Price list summary metrics">
          <div className="pl-stat-card">
            <div className="pl-stat-label">Matching Verified SKUs</div>
            <div className="pl-stat-value">{summaryStats.totalSkus}</div>
          </div>
          <div className="pl-stat-card">
            <div className="pl-stat-label">Active Brands</div>
            <div className="pl-stat-value accent">20</div>
          </div>
          <div className="pl-stat-card">
            <div className="pl-stat-label">Starting Price In View</div>
            <div className="pl-stat-value">
              {summaryStats.lowestPrice > 0 ? formatINR(summaryStats.lowestPrice) : '—'}
            </div>
          </div>
          <div className="pl-stat-card">
            <div className="pl-stat-label">Pricing Basis</div>
            <div className="pl-stat-value accent" style={{ fontSize: 'clamp(1.2rem, 2vw, 1.6rem)' }}>GST Incl.</div>
          </div>
        </section>

        {/* Interactive Search, Brand/Category Tabs & Sort */}
        <section className="pl-controls-wrap pl-no-print" aria-label="Filter and sort price list">
          <div className="pl-search-sort-row">
            <div className="pl-input-wrap">
              <label htmlFor="pl-search-input" className="pl-sr-only">
                Search table tennis blades, rubbers, rackets, or balls
              </label>
              <input
                id="pl-search-input"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search any SKU (e.g. Viscaria, Tenergy 05, Rakza 7, Fastarc G1, 3-Star)..."
                className="pl-search-input"
              />
            </div>

            <div>
              <label htmlFor="pl-sort-select" className="pl-sr-only">
                Sort price list
              </label>
              <select
                id="pl-sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="pl-select"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    Sort: {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="pl-reset-btn"
              >
                Reset
              </button>
            )}
          </div>

          <div className="pl-filter-group" role="tablist" aria-label="Filter by Brand">
            <span className="pl-filter-title">Brand</span>
            {BRAND_TABS.map((brand) => {
              const active = selectedBrand === brand;
              return (
                <button
                  key={brand}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedBrand(brand)}
                  className={`pl-tab${active ? ' active' : ''}`}
                >
                  <span>{brand}</span>
                  <span className="pl-tab-count">({brandCounts[brand] ?? 0})</span>
                </button>
              );
            })}
          </div>

          <div className="pl-filter-group" role="tablist" aria-label="Filter by Category">
            <span className="pl-filter-title">Category</span>
            {CATEGORY_TABS.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(cat)}
                  className={`pl-tab${active ? ' active' : ''}`}
                >
                  <span>{cat}</span>
                  <span className="pl-tab-count">({categoryCounts[cat] ?? 0})</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Price Table */}
        <section className="pl-table-shell" aria-label="Official TableTrex Price Table">
          <div className="pl-table-meta">
            <span>
              Displaying <strong>{filteredProducts.length}</strong> of{' '}
              <strong>{ALL_PRODUCTS.length}</strong> verified TableTrex India SKUs
            </span>
            <span>
              GST Inclusive · Insured Pan-India Express Shipping · Free VOC-Free Assembly
            </span>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="pl-empty">
              <h2 className="pl-empty-title">No Matching SKUs Found</h2>
              <p className="pl-empty-copy">
                Try clearing your search term or switching brand/category filters.
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="pl-btn pl-btn-orange"
              >
                Show All {ALL_PRODUCTS.length} Products
              </button>
            </div>
          ) : (
            <table className="pl-table">
              <thead>
                <tr>
                  <th scope="col">Photo</th>
                  <th scope="col">Brand &amp; Category</th>
                  <th scope="col">Product Name &amp; Specs</th>
                  <th scope="col">Price (INR)</th>
                  <th scope="col" className="pl-col-action">
                    Bag
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map((product) => (
                  <tr key={product.id}>
                    <td className="pl-td-thumb">
                      <Link
                        href={`/products/${product.id}`}
                        aria-label={`View ${product.cleanName}`}
                      >
                        <span className="pl-thumb-box">
                          <Image
                            src={product.image || '/images/pro-blade.webp'}
                            alt={product.cleanName}
                            width={40}
                            height={40}
                            style={{
                              width: '40px',
                              height: '40px',
                              objectFit: 'contain',
                            }}
                          />
                        </span>
                      </Link>
                    </td>

                    <td data-label="Brand / Category">
                      <div className="pl-brand-cat">
                        <span className="pl-brand-pill">{product.brand}</span>
                        <span className="pl-cat-label">{product.category}</span>
                      </div>
                    </td>

                    <td className="pl-td-product">
                      <Link href={`/products/${product.id}`} className="pl-product-link">
                        {product.cleanName}
                      </Link>
                      {product.cleanSpecs && (
                        <div className="pl-specs-sub">{product.cleanSpecs}</div>
                      )}
                    </td>

                    <td data-label="Price (INR)" className="pl-num">
                      <span className="pl-sale-price">{formatINR(product.saleNum)}</span>
                    </td>

                    <td className="pl-col-action">
                      <AddToBagMiniButton product={product} label="+ Bag" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        {/* Coach / Player Referral Link Generator */}
        <section
          className="pl-referral-wrap pl-no-print"
          aria-label="Generate Referral Link for Price List"
        >
          <ReferralGenerator />
        </section>

        {/* Pricing & GST Invoice FAQs */}
        <section className="pl-faq-section" aria-labelledby="pl-faq-heading">
          <h2 id="pl-faq-heading" className="pl-faq-heading">
            Price List, GST Invoice &amp; Dispatch FAQs
          </h2>
          <div className="pl-faq-grid">
            {PRICE_LIST_FAQS.map((faq) => (
              <article key={faq.question} className="pl-faq-card">
                <h3 className="pl-faq-q">{faq.question}</h3>
                <p className="pl-faq-a">{faq.answer}</p>
              </article>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}

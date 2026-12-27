'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  RUBBER_COLORS,
  buildSeedInventory,
  getDefaultCategoryImage,
  getItemTotalStock,
} from '@/data/adminInventory';
import './admin.css';

const STORAGE_KEYS = {
  inventory: 'tabletrex_admin_inventory_v1',
  sales: 'tabletrex_admin_sales_v1',
  coupons: 'tabletrex_admin_coupons_v1',
  pin: 'tabletrex_admin_pin_v1',
  sessionPin: 'tabletrex_admin_session_pin_v1',
  actor: 'tabletrex_admin_actor_v1',
};

const EMPTY_COUPON_FORM = {
  code: '',
  discountType: 'percent',
  discountValue: 10,
  minOrderInr: 0,
  maxDiscountInr: 0,
  usageLimit: 0,
  expiresAt: '',
  active: true,
  note: '',
};

const DEFAULT_PIN = '';

const SALES_CHANNELS = [
  'WhatsApp',
  'Academy / Walk-in',
  'Website',
  'Tournament',
  'Dealer / B2B',
  'Instagram',
  'Other',
];

const COLOR_HEX = {
  red: '#DC2626',
  black: '#18181B',
  green: '#16A34A',
  blue: '#2563EB',
  violet: '#7C3AED',
};

function formatInr(amount) {
  const num = Number(amount) || 0;
  return `₹${num.toLocaleString('en-IN')}`;
}

function toLocalDateTimeInputValue(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

function formatDateTimeIst(isoString) {
  if (!isoString) return '—';
  const dt = new Date(isoString);
  if (Number.isNaN(dt.getTime())) return String(isoString);
  return dt.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function escapeCsvCell(val) {
  const s = String(val ?? '');
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function downloadTextFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/** Merge image/specs metadata into inventory rows */
function hydrateSavedInventory(savedList) {
  const seedMap = new Map(buildSeedInventory().map((s) => [s.id, s]));
  return savedList.map((item) => {
    const seed = seedMap.get(item.id);
    return {
      ...item,
      image: item.image || seed?.image || getDefaultCategoryImage(item.category),
      specs: item.specs || seed?.specs || `${item.brand} • ${item.category}`,
      storeProductId: item.storeProductId ?? seed?.storeProductId ?? null,
      storeProductName: item.storeProductName ?? seed?.storeProductName ?? null,
      mrpPrice: item.mrpPrice ?? seed?.mrpPrice ?? 0,
      archived: Boolean(item.archived),
    };
  });
}

export default function AdminStockClient() {
  const [mounted, setMounted] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [activePin, setActivePin] = useState('');
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [unlocking, setUnlocking] = useState(false);

  const [cloudSynced, setCloudSynced] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [actor, setActor] = useState('You');

  const [inventory, setInventory] = useState([]);
  const [sales, setSales] = useState([]);
  const [orders, setOrders] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [couponForm, setCouponForm] = useState(EMPTY_COUPON_FORM);
  const [editingCouponCode, setEditingCouponCode] = useState('');
  const [savingCoupon, setSavingCoupon] = useState(false);
  const [updatingCouponCode, setUpdatingCouponCode] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('All');
  const [updatingOrderId, setUpdatingOrderId] = useState(null);
  const [updatingReviewId, setUpdatingReviewId] = useState(null);
  const [trackingDrafts, setTrackingDrafts] = useState({});
  const [activeTab, setActiveTab] = useState('stock');

  // Stock View & Filters
  const [viewMode, setViewMode] = useState('cards');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [brandFilter, setBrandFilter] = useState('All');
  const [stockFilter, setStockFilter] = useState('All');
  const [sortBy, setSortBy] = useState('sheet');
  const [visibleCount, setVisibleCount] = useState(36);
  const [expandedColorIds, setExpandedColorIds] = useState({});

  // Sales Filters
  const [salesSearch, setSalesSearch] = useState('');
  const [salesRange, setSalesRange] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Record Sale Modal
  const [saleModalOpen, setSaleModalOpen] = useState(false);
  const [submittingSale, setSubmittingSale] = useState(false);
  const [saleForm, setSaleForm] = useState({
    itemId: '',
    variant: 'red',
    qty: 1,
    unitSellPrice: 0,
    unitCostPrice: 0,
    soldAt: toLocalDateTimeInputValue(),
    channel: 'WhatsApp',
    buyerName: '',
    note: '',
    updateSkuPricing: true,
  });

  // Add Item Modal
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [submittingItem, setSubmittingItem] = useState(false);
  const [newSkuForm, setNewSkuForm] = useState({
    category: 'Rubber',
    brand: 'Butterfly',
    name: '',
    costPrice: 0,
    sellPrice: 0,
    qty: 1,
    red: 1,
    black: 1,
    green: 0,
    blue: 0,
    violet: 0,
  });

  const [pinChangeForm, setPinChangeForm] = useState({ newPin: '', confirmPin: '' });
  const [toastMsg, setToastMsg] = useState('');
  const patchTimersRef = useRef({});

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    window.clearTimeout(showToast._t);
    showToast._t = window.setTimeout(() => setToastMsg(''), 3200);
  }, []);

  /** Load full state from shared Cloudflare D1 API (/api/admin). Returns status/data. */
  const fetchCloudState = useCallback(
    async (pinToUse, { seedIfEmpty = false, quiet = false } = {}) => {
      if (!pinToUse) return { mode: 'unauthorized' };
      if (!quiet) setSyncing(true);
      try {
        const res = await fetch('/api/admin', {
          method: 'GET',
          headers: { 'X-Admin-Pin': pinToUse },
          cache: 'no-store',
        });

        if (res.status === 401) {
          return { mode: 'unauthorized' };
        }
        if (res.status === 404) {
          // Local Next.js dev server without Cloudflare Worker /api/admin route
          return { mode: 'local-fallback' };
        }
        if (!res.ok) {
          return { mode: 'error' };
        }

        const data = await res.json();
        if (!data.seeded && seedIfEmpty) {
          const initialSeed = buildSeedInventory();
          const seedRes = await fetch('/api/admin/seed', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Admin-Pin': pinToUse,
            },
            body: JSON.stringify({ items: initialSeed, updatedBy: actor }),
          });
          if (seedRes.ok) {
            const seedData = await seedRes.json();
            const hydrated = hydrateSavedInventory(seedData.inventory || initialSeed);
            setInventory(hydrated);
            setSales(Array.isArray(data.sales) ? data.sales : []);
            setCloudSynced(true);
            return { mode: 'cloud', inventory: hydrated };
          }
        }

        const hydrated = hydrateSavedInventory(data.inventory || []);
        setInventory(hydrated);
        setSales(Array.isArray(data.sales) ? data.sales : []);
        setOrders(Array.isArray(data.orders) ? data.orders : []);
        setReviews(Array.isArray(data.reviews) ? data.reviews : []);
        setCoupons(Array.isArray(data.coupons) ? data.coupons : []);
        setCloudSynced(true);
        return { mode: 'cloud', inventory: hydrated };
      } catch {
        return { mode: 'local-fallback' };
      } finally {
        if (!quiet) setSyncing(false);
      }
    },
    [actor]
  );

  // Initial mount: restore actor & session unlock if available
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const savedActor = window.localStorage.getItem(STORAGE_KEYS.actor);
        if (savedActor === 'You' || savedActor === 'Dad') setActor(savedActor);

        const sessionPin = window.sessionStorage.getItem(STORAGE_KEYS.sessionPin) || '';
        const rawInv = window.localStorage.getItem(STORAGE_KEYS.inventory);
        const rawSales = window.localStorage.getItem(STORAGE_KEYS.sales);
        const rawCoupons = window.localStorage.getItem(STORAGE_KEYS.coupons);
        const localInv = rawInv ? hydrateSavedInventory(JSON.parse(rawInv)) : buildSeedInventory();
        const localSales = rawSales ? JSON.parse(rawSales) : [];
        const localCoupons = rawCoupons ? JSON.parse(rawCoupons) : [];

        if (!cancelled) {
          setInventory(Array.isArray(localInv) && localInv.length ? localInv : buildSeedInventory());
          if (Array.isArray(localSales)) setSales(localSales);
          if (Array.isArray(localCoupons)) setCoupons(localCoupons);
        }

        if (sessionPin) {
          const result = await fetchCloudState(sessionPin, { seedIfEmpty: true, quiet: true });
          if (cancelled) return;
          if (result.mode === 'cloud') {
            setActivePin(sessionPin);
            setUnlocked(true);
          } else if (result.mode === 'local-fallback') {
            const localPin = window.localStorage.getItem(STORAGE_KEYS.pin) || DEFAULT_PIN;
            if (sessionPin === localPin) {
              setActivePin(sessionPin);
              setUnlocked(true);
            }
          }
        }
      } catch {
        if (!cancelled) setInventory(buildSeedInventory());
      } finally {
        if (!cancelled) setMounted(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [fetchCloudState]);

  // Persist local cache whenever inventory or sales update
  useEffect(() => {
    if (!mounted) return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.inventory, JSON.stringify(inventory));
    } catch {
      // Ignore storage quota errors
    }
  }, [inventory, mounted]);

  useEffect(() => {
    if (!mounted) return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.sales, JSON.stringify(sales));
    } catch {
      // Ignore storage quota errors
    }
  }, [sales, mounted]);

  // Live auto-refresh every 20s and on window focus so User & Dad stay in sync
  useEffect(() => {
    if (!unlocked || !cloudSynced || !activePin) return undefined;
    const syncNow = () => {
      if (document.visibilityState === 'visible') {
        fetchCloudState(activePin, { quiet: true });
      }
    };
    const intervalId = window.setInterval(syncNow, 20000);
    window.addEventListener('focus', syncNow);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', syncNow);
    };
  }, [unlocked, cloudSynced, activePin, fetchCloudState]);

  const handleSelectActor = (nextActor) => {
    setActor(nextActor);
    try {
      window.localStorage.setItem(STORAGE_KEYS.actor, nextActor);
    } catch {
      // Ignore
    }
    showToast(`Active user set to: ${nextActor}`);
  };

  const allBrands = useMemo(() => {
    const set = new Set(inventory.filter((i) => !i.archived).map((i) => i.brand).filter(Boolean));
    return ['All', ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  }, [inventory]);

  const kpis = useMemo(() => {
    let activeSkus = 0;
    let archivedCount = 0;
    let totalRubberSheets = 0;
    let totalBlades = 0;
    let totalCostVal = 0;
    let totalRetailVal = 0;
    let expectedProfitVal = 0;
    let bothPricedSkus = 0;
    let missingCostCount = 0;
    let missingSellCount = 0;
    let lowStockCount = 0;
    let outStockCount = 0;

    for (const item of inventory) {
      if (item.archived) {
        archivedCount += 1;
        continue;
      }
      activeSkus += 1;
      const total = getItemTotalStock(item);
      if (item.category === 'Rubber') totalRubberSheets += total;
      else totalBlades += total;

      const cost = Number(item.costPrice) || 0;
      const sell = Number(item.sellPrice) || 0;
      totalCostVal += total * cost;
      totalRetailVal += total * sell;
      if (cost > 0 && sell > 0) {
        bothPricedSkus += 1;
        expectedProfitVal += total * (sell - cost);
      }

      if (total > 0 && cost <= 0) missingCostCount += 1;
      if (total > 0 && sell <= 0) missingSellCount += 1;
      if (total === 0) outStockCount += 1;
      else if (total <= 3) lowStockCount += 1;
    }

    const activeSales = sales.filter((s) => !s.voided);
    const totalRevenue = activeSales.reduce((a, s) => a + (Number(s.totalRevenue) || 0), 0);
    const totalProfit = activeSales.reduce((a, s) => a + (Number(s.profit) || 0), 0);
    const totalUnitsSold = activeSales.reduce((a, s) => a + (Number(s.qty) || 0), 0);
    const marginPct = totalRevenue > 0 ? Math.round((totalProfit / totalRevenue) * 100) : 0;

    return {
      totalSkus: activeSkus,
      archivedCount,
      totalUnits: totalRubberSheets + totalBlades,
      totalRubberSheets,
      totalBlades,
      totalCostVal,
      totalRetailVal,
      expectedProfitVal,
      bothPricedSkus,
      missingCostCount,
      missingSellCount,
      lowStockCount,
      outStockCount,
      salesCount: activeSales.length,
      totalUnitsSold,
      totalRevenue,
      totalProfit,
      marginPct,
    };
  }, [inventory, sales]);

  const filteredInventory = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = inventory.filter((item) => {
      if (stockFilter === 'archived') {
        if (!item.archived) return false;
      } else if (item.archived) {
        return false;
      }
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
      if (brandFilter !== 'All' && item.brand !== brandFilter) return false;

      const total = getItemTotalStock(item);
      if (stockFilter === 'in' && total <= 0) return false;
      if (stockFilter === 'low' && (total <= 0 || total > 3)) return false;
      if (stockFilter === 'out' && total !== 0) return false;
      if (stockFilter === 'nocost' && (total === 0 || (Number(item.costPrice) || 0) > 0)) {
        return false;
      }
      if (stockFilter === 'nosell' && (total === 0 || (Number(item.sellPrice) || 0) > 0)) {
        return false;
      }

      if (q) {
        const hay = `${item.brand} ${item.name} ${item.rawName || ''} ${item.specs || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'stock_desc') {
      return [...list].sort((a, b) => getItemTotalStock(b) - getItemTotalStock(a));
    }
    if (sortBy === 'stock_asc') {
      return [...list].sort((a, b) => getItemTotalStock(a) - getItemTotalStock(b));
    }
    if (sortBy === 'name') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return list;
  }, [inventory, search, categoryFilter, brandFilter, stockFilter, sortBy]);

  const displayedInventory = useMemo(() => {
    if (search.trim() || brandFilter !== 'All' || stockFilter !== 'All') {
      return filteredInventory;
    }
    return filteredInventory.slice(0, visibleCount);
  }, [filteredInventory, search, brandFilter, stockFilter, visibleCount]);

  const filteredSales = useMemo(() => {
    const q = salesSearch.trim().toLowerCase();
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const sevenDaysAgo = startOfToday - 6 * 24 * 60 * 60 * 1000;
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

    return sales
      .filter((s) => {
        if (s.voided) return false;
        const ts = new Date(s.soldAt).getTime();
        if (salesRange === 'today' && ts < startOfToday) return false;
        if (salesRange === '7d' && ts < sevenDaysAgo) return false;
        if (salesRange === 'month' && ts < startOfMonth) return false;
        if (salesRange === 'custom') {
          if (dateFrom && ts < new Date(`${dateFrom}T00:00:00`).getTime()) return false;
          if (dateTo && ts > new Date(`${dateTo}T23:59:59`).getTime()) return false;
        }
        if (q) {
          const hay = `${s.itemName} ${s.brand} ${s.variant} ${s.buyerName || ''} ${
            s.channel || ''
          } ${s.soldBy || ''} ${s.note || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => new Date(b.soldAt).getTime() - new Date(a.soldAt).getTime());
  }, [sales, salesSearch, salesRange, dateFrom, dateTo]);

  // Cost & Profit Analytics Report (uses active inventory + filteredSales)
  const reportData = useMemo(() => {
    const stockByBrandMap = new Map();
    for (const item of inventory) {
      if (item.archived) continue;
      const units = getItemTotalStock(item);
      const cost = Number(item.costPrice) || 0;
      const sell = Number(item.sellPrice) || 0;
      const entry = stockByBrandMap.get(item.brand) || {
        brand: item.brand,
        skus: 0,
        units: 0,
        costVal: 0,
        sellVal: 0,
        expectedProfit: 0,
        missingCost: 0,
      };
      entry.skus += 1;
      entry.units += units;
      entry.costVal += units * cost;
      entry.sellVal += units * sell;
      if (cost > 0 && sell > 0) entry.expectedProfit += units * (sell - cost);
      if (units > 0 && cost <= 0) entry.missingCost += 1;
      stockByBrandMap.set(item.brand, entry);
    }
    const stockByBrand = Array.from(stockByBrandMap.values()).sort(
      (a, b) => b.units - a.units || b.sellVal - a.sellVal
    );

    const accumulate = (map, key, s) => {
      const row = map.get(key) || { key, orders: 0, units: 0, revenue: 0, cost: 0, profit: 0 };
      row.orders += 1;
      row.units += Number(s.qty) || 0;
      row.revenue += Number(s.totalRevenue) || 0;
      row.cost += Number(s.totalCost) || 0;
      row.profit += Number(s.profit) || 0;
      map.set(key, row);
    };

    const byBrand = new Map();
    const byChannel = new Map();
    const byActor = new Map();
    const byDay = new Map();
    const bySku = new Map();

    let totalRev = 0;
    let totalCost = 0;
    let totalProf = 0;
    let totalUnits = 0;

    for (const s of filteredSales) {
      totalRev += Number(s.totalRevenue) || 0;
      totalCost += Number(s.totalCost) || 0;
      totalProf += Number(s.profit) || 0;
      totalUnits += Number(s.qty) || 0;

      accumulate(byBrand, s.brand || 'Other', s);
      accumulate(byChannel, s.channel || 'Other', s);
      accumulate(byActor, s.soldBy || 'Owner', s);
      const dayKey = new Date(s.soldAt).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
      accumulate(byDay, dayKey, s);
      accumulate(bySku, `${s.brand} — ${s.itemName}`, s);
    }

    const toSortedList = (map, sortField = 'profit') =>
      Array.from(map.values())
        .map((r) => ({ ...r, marginPct: r.revenue > 0 ? Math.round((r.profit / r.revenue) * 100) : 0 }))
        .sort((a, b) => b[sortField] - a[sortField]);

    return {
      stockByBrand,
      totalRev,
      totalCost,
      totalProf,
      totalUnits,
      orders: filteredSales.length,
      marginPct: totalRev > 0 ? Math.round((totalProf / totalRev) * 100) : 0,
      salesByBrand: toSortedList(byBrand, 'profit'),
      salesByChannel: toSortedList(byChannel, 'revenue'),
      salesByActor: toSortedList(byActor, 'revenue'),
      salesByDay: Array.from(byDay.values())
        .map((r) => ({ ...r, marginPct: r.revenue > 0 ? Math.round((r.profit / r.revenue) * 100) : 0 }))
        .sort((a, b) => b.key.localeCompare(a.key))
        .slice(0, 14),
      topSkus: toSortedList(bySku, 'profit').slice(0, 12),
    };
  }, [inventory, filteredSales]);

  // PIN Auth
  const handleUnlock = async (e) => {
    e.preventDefault();
    const pin = pinInput.trim();
    if (!pin) return;
    setUnlocking(true);
    setPinError('');

    const result = await fetchCloudState(pin, { seedIfEmpty: true });
    if (result.mode === 'cloud') {
      setActivePin(pin);
      setUnlocked(true);
      try {
        window.sessionStorage.setItem(STORAGE_KEYS.sessionPin, pin);
      } catch {
        // Ignore
      }
    } else if (result.mode === 'local-fallback') {
      const localPin = window.localStorage.getItem(STORAGE_KEYS.pin) || '';
      if (localPin && pin === localPin) {
        setActivePin(pin);
        setUnlocked(true);
        setCloudSynced(false);
        try {
          window.sessionStorage.setItem(STORAGE_KEYS.sessionPin, pin);
        } catch {
          // Ignore
        }
      } else {
        setPinError('Wrong PIN. Please try again.');
      }
    } else {
      setPinError('Wrong PIN. Check the PIN and try again.');
    }
    setUnlocking(false);
  };

  const getTrackingDraft = (ord) => {
    const existing = trackingDrafts[ord.id];
    if (existing) return existing;
    return {
      courierName: ord.courierName || '',
      trackingId: ord.trackingId || '',
      trackingUrl: ord.trackingUrl || '',
    };
  };

  const setTrackingField = (orderId, ord, field, value) => {
    setTrackingDrafts((prev) => ({
      ...prev,
      [orderId]: {
        ...getTrackingDraft(ord),
        ...(prev[orderId] || {}),
        [field]: value,
      },
    }));
  };

  const handleSaveOrderTracking = async (ord, markShipped = true) => {
    if (!cloudSynced || !activePin) return;
    const draft = getTrackingDraft(ord);
    const trackingUrl = String(draft.trackingUrl || '').trim();
    if (trackingUrl && !/^https?:\/\//i.test(trackingUrl)) {
      showToast('Tracking link must start with https:// or http://');
      return;
    }
    setUpdatingOrderId(ord.id);
    try {
      const payload = {
        id: ord.id,
        courierName: String(draft.courierName || '').trim(),
        trackingId: String(draft.trackingId || '').trim(),
        trackingUrl,
        ...(markShipped ? { status: 'shipped' } : {}),
      };
      const res = await fetch('/api/admin/order', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'X-Admin-Pin': activePin,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.ok) {
        setOrders((prev) =>
          prev.map((o) =>
            o.id === ord.id
              ? {
                  ...o,
                  status: data.status || o.status,
                  courierName: data.courierName ?? o.courierName,
                  trackingId: data.trackingId ?? o.trackingId,
                  trackingUrl: data.trackingUrl ?? o.trackingUrl,
                }
              : o
          )
        );
        showToast(markShipped ? `Tracking saved & ${ord.orderRef} marked Shipped` : `Tracking saved for ${ord.orderRef}`);
      } else {
        showToast(data?.error || 'Could not save tracking');
      }
    } catch {
      showToast('Network error saving tracking');
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleUpdateOrderStatus = async (orderId, nextStatus) => {
    if (!cloudSynced || !activePin) return;
    setUpdatingOrderId(orderId);
    try {
      const res = await fetch('/api/admin/order', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'X-Admin-Pin': activePin,
        },
        body: JSON.stringify({ id: orderId, status: nextStatus }),
      });
      if (res.ok) {
        setOrders((prev) =>
          prev.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o))
        );
        showToast(`Order status updated to ${nextStatus}`);
      } else {
        showToast('Could not update order status');
      }
    } catch {
      showToast('Network error updating order');
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleDeleteOrder = async (orderId, orderRef) => {
    if (!cloudSynced || !activePin) return;
    if (!window.confirm(`Delete enquiry ${orderRef || orderId}? This cannot be undone.`)) {
      return;
    }
    setUpdatingOrderId(orderId);
    try {
      const res = await fetch('/api/admin/order', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'X-Admin-Pin': activePin,
        },
        body: JSON.stringify({ id: orderId }),
      });
      if (res.ok) {
        setOrders((prev) => prev.filter((o) => o.id !== orderId));
        showToast(`Deleted enquiry ${orderRef || orderId}`);
      } else {
        showToast('Could not delete enquiry');
      }
    } catch {
      showToast('Network error deleting enquiry');
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleToggleReviewApproved = async (reviewId, nextApproved) => {
    if (!cloudSynced || !activePin) return;
    setUpdatingReviewId(reviewId);
    try {
      const res = await fetch('/api/admin/review', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'X-Admin-Pin': activePin,
        },
        body: JSON.stringify({ id: reviewId, approved: Boolean(nextApproved) }),
      });
      if (res.ok) {
        setReviews((prev) =>
          prev.map((r) => (r.id === reviewId ? { ...r, approved: Boolean(nextApproved) } : r))
        );
        showToast(nextApproved ? 'Review approved & published live' : 'Review hidden from public page');
      } else {
        showToast('Could not update review status');
      }
    } catch {
      showToast('Network error updating review');
    } finally {
      setUpdatingReviewId(null);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    if (!cloudSynced || !activePin) return;
    if (!window.confirm('Delete this buyer review permanently? This cannot be undone.')) {
      return;
    }
    setUpdatingReviewId(reviewId);
    try {
      const res = await fetch('/api/admin/review', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'X-Admin-Pin': activePin,
        },
        body: JSON.stringify({ id: reviewId }),
      });
      if (res.ok) {
        setReviews((prev) => prev.filter((r) => r.id !== reviewId));
        showToast('Deleted buyer review');
      } else {
        showToast('Could not delete review');
      }
    } catch {
      showToast('Network error deleting review');
    } finally {
      setUpdatingReviewId(null);
    }
  };

  const persistLocalCoupons = (nextList) => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.coupons, JSON.stringify(nextList));
    } catch {
      // Ignore quota errors
    }
  };

  const handleSaveCoupon = async (e) => {
    e.preventDefault();
    const code = String(couponForm.code || '')
      .trim()
      .toUpperCase()
      .replace(/\s+/g, '');
    if (!/^[A-Z0-9_-]{2,32}$/.test(code)) {
      showToast('Code must be 2–32 chars (letters, numbers, - or _)');
      return;
    }
    const discountType = couponForm.discountType === 'fixed' ? 'fixed' : 'percent';
    const discountValue = Number(couponForm.discountValue) || 0;
    if (discountType === 'percent' && (discountValue <= 0 || discountValue > 90)) {
      showToast('Percent discount must be between 1 and 90');
      return;
    }
    if (discountType === 'fixed' && discountValue <= 0) {
      showToast('Flat discount must be greater than ₹0');
      return;
    }

    const payload = {
      code,
      discountType,
      discountValue,
      minOrderInr: Math.max(0, Number(couponForm.minOrderInr) || 0),
      maxDiscountInr:
        discountType === 'percent' ? Math.max(0, Number(couponForm.maxDiscountInr) || 0) : 0,
      usageLimit: Math.max(0, Math.floor(Number(couponForm.usageLimit) || 0)),
      expiresAt: String(couponForm.expiresAt || '').trim(),
      active: Boolean(couponForm.active),
      note: String(couponForm.note || '').trim(),
    };

    if (!cloudSynced || !activePin) {
      const localItem = { ...payload, usedCount: 0, createdAt: Date.now(), updatedAt: Date.now() };
      const next = [localItem, ...coupons.filter((c) => c.code !== code)];
      setCoupons(next);
      persistLocalCoupons(next);
      setCouponForm(EMPTY_COUPON_FORM);
      setEditingCouponCode('');
      showToast(`Saved coupon ${code} (local preview)`);
      return;
    }

    setSavingCoupon(true);
    try {
      const res = await fetch('/api/admin/coupon', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Admin-Pin': activePin,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.ok && data?.coupon) {
        setCoupons((prev) => [data.coupon, ...prev.filter((c) => c.code !== data.coupon.code)]);
        setCouponForm(EMPTY_COUPON_FORM);
        setEditingCouponCode('');
        showToast(editingCouponCode ? `Updated coupon ${data.coupon.code}` : `Created coupon ${data.coupon.code}`);
      } else {
        showToast(data?.error || 'Could not save coupon');
      }
    } catch {
      showToast('Network error saving coupon');
    } finally {
      setSavingCoupon(false);
    }
  };

  const handleToggleCoupon = async (coupon) => {
    const nextActive = !coupon.active;
    if (!cloudSynced || !activePin) {
      const next = coupons.map((c) =>
        c.code === coupon.code ? { ...c, active: nextActive, updatedAt: Date.now() } : c
      );
      setCoupons(next);
      persistLocalCoupons(next);
      showToast(`${coupon.code} ${nextActive ? 'activated' : 'paused'} (local preview)`);
      return;
    }
    setUpdatingCouponCode(coupon.code);
    try {
      const res = await fetch('/api/admin/coupon', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'X-Admin-Pin': activePin,
        },
        body: JSON.stringify({ code: coupon.code, active: nextActive }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.ok && data?.coupon) {
        setCoupons((prev) => prev.map((c) => (c.code === coupon.code ? data.coupon : c)));
        showToast(`${coupon.code} ${nextActive ? 'activated' : 'paused'}`);
      } else {
        showToast(data?.error || 'Could not update coupon');
      }
    } catch {
      showToast('Network error updating coupon');
    } finally {
      setUpdatingCouponCode('');
    }
  };

  const handleDeleteCoupon = async (code) => {
    if (!window.confirm(`Delete coupon "${code}" permanently?`)) return;
    if (!cloudSynced || !activePin) {
      const next = coupons.filter((c) => c.code !== code);
      setCoupons(next);
      persistLocalCoupons(next);
      if (editingCouponCode === code) {
        setEditingCouponCode('');
        setCouponForm(EMPTY_COUPON_FORM);
      }
      showToast(`Deleted coupon ${code} (local preview)`);
      return;
    }
    setUpdatingCouponCode(code);
    try {
      const res = await fetch('/api/admin/coupon', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'X-Admin-Pin': activePin,
        },
        body: JSON.stringify({ code }),
      });
      if (res.ok) {
        setCoupons((prev) => prev.filter((c) => c.code !== code));
        if (editingCouponCode === code) {
          setEditingCouponCode('');
          setCouponForm(EMPTY_COUPON_FORM);
        }
        showToast(`Deleted coupon ${code}`);
      } else {
        showToast('Could not delete coupon');
      }
    } catch {
      showToast('Network error deleting coupon');
    } finally {
      setUpdatingCouponCode('');
    }
  };

  const handleEditCoupon = (coupon) => {
    setEditingCouponCode(coupon.code);
    setCouponForm({
      code: coupon.code,
      discountType: coupon.discountType === 'fixed' ? 'fixed' : 'percent',
      discountValue: coupon.discountValue,
      minOrderInr: coupon.minOrderInr || 0,
      maxDiscountInr: coupon.maxDiscountInr || 0,
      usageLimit: coupon.usageLimit || 0,
      expiresAt: coupon.expiresAt || '',
      active: Boolean(coupon.active),
      note: coupon.note || '',
    });
  };

  const handleLock = () => {
    setUnlocked(false);
    setActivePin('');
    setPinInput('');
    try {
      window.sessionStorage.removeItem(STORAGE_KEYS.sessionPin);
    } catch {
      // Ignore
    }
  };

  // Debounced cloud PATCH helper for inline edits
  const syncFieldToCloud = useCallback(
    (id, field, value) => {
      if (!cloudSynced || !activePin) return;
      const timerKey = `${id}:${field}`;
      window.clearTimeout(patchTimersRef.current[timerKey]);
      patchTimersRef.current[timerKey] = window.setTimeout(async () => {
        try {
          await fetch('/api/admin/item', {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              'X-Admin-Pin': activePin,
            },
            body: JSON.stringify({ id, field, value, updatedBy: actor }),
          });
        } catch {
          // Ignore transient network hiccups; manual sync remains available
        }
      }, 280);
    },
    [cloudSynced, activePin, actor]
  );

  const updateItemField = (id, field, value) => {
    const cleanVal = Math.max(0, Number(value) || 0);
    setInventory((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: cleanVal } : item))
    );
    syncFieldToCloud(id, field, cleanVal);
  };

  const updateRubberColor = (id, colorKey, value) => {
    const cleanVal = Math.max(0, Math.floor(Number(value) || 0));
    setInventory((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        return {
          ...item,
          colors: { ...(item.colors || {}), [colorKey]: cleanVal },
        };
      })
    );
    syncFieldToCloud(id, colorKey, cleanVal);
  };

  const openSaleModalForItem = (item) => {
    const firstColor =
      item?.category === 'Rubber'
        ? RUBBER_COLORS.find((c) => (Number(item.colors?.[c.key]) || 0) > 0)?.key || 'red'
        : 'blade';

    setSaleForm({
      itemId: item?.id || inventory[0]?.id || '',
      variant: firstColor,
      qty: 1,
      unitSellPrice: Number(item?.sellPrice) || 0,
      unitCostPrice: Number(item?.costPrice) || 0,
      soldAt: toLocalDateTimeInputValue(new Date()),
      channel: 'WhatsApp',
      buyerName: '',
      note: '',
      updateSkuPricing: true,
    });
    setSaleModalOpen(true);
  };

  const selectedSaleItem = useMemo(
    () => inventory.find((i) => i.id === saleForm.itemId) || null,
    [inventory, saleForm.itemId]
  );

  const handleSelectSaleItem = (nextId) => {
    const item = inventory.find((i) => i.id === nextId);
    if (!item) return;
    const firstColor =
      item.category === 'Rubber'
        ? RUBBER_COLORS.find((c) => (Number(item.colors?.[c.key]) || 0) > 0)?.key || 'red'
        : 'blade';
    setSaleForm((prev) => ({
      ...prev,
      itemId: nextId,
      variant: firstColor,
      unitSellPrice: Number(item.sellPrice) || 0,
      unitCostPrice: Number(item.costPrice) || 0,
    }));
  };

  const handleRecordSale = async (e) => {
    e.preventDefault();
    if (!selectedSaleItem || submittingSale) return;
    setSubmittingSale(true);

    const qty = Math.max(1, Math.floor(Number(saleForm.qty) || 1));
    const unitSell = Math.max(0, Number(saleForm.unitSellPrice) || 0);
    const unitCost = Math.max(0, Number(saleForm.unitCostPrice) || 0);
    const totalRevenue = qty * unitSell;
    const totalCost = qty * unitCost;
    const profit = totalRevenue - totalCost;
    const soldAtIso = saleForm.soldAt
      ? new Date(saleForm.soldAt).toISOString()
      : new Date().toISOString();

    const variantLabel =
      selectedSaleItem.category === 'Rubber'
        ? RUBBER_COLORS.find((c) => c.key === saleForm.variant)?.label || saleForm.variant
        : 'Blade';

    const newSale = {
      id: `sale-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      soldAt: soldAtIso,
      itemId: selectedSaleItem.id,
      itemName: selectedSaleItem.name,
      brand: selectedSaleItem.brand,
      category: selectedSaleItem.category,
      variant: variantLabel,
      colorKey: selectedSaleItem.category === 'Rubber' ? saleForm.variant : null,
      qty,
      unitSellPrice: unitSell,
      unitCostPrice: unitCost,
      totalRevenue,
      totalCost,
      profit,
      channel: saleForm.channel,
      buyerName: saleForm.buyerName.trim(),
      note: saleForm.note.trim(),
      soldBy: actor,
      voided: false,
    };

    if (cloudSynced && activePin) {
      try {
        const res = await fetch('/api/admin/sale', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Admin-Pin': activePin,
          },
          body: JSON.stringify({
            sale: newSale,
            updateSkuPricing: saleForm.updateSkuPricing,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.sale) setSales((prev) => [data.sale, ...prev]);
          if (data.item) {
            const hydratedItem = hydrateSavedInventory([data.item])[0];
            setInventory((prev) => prev.map((i) => (i.id === hydratedItem.id ? hydratedItem : i)));
          }
          setSaleModalOpen(false);
          setSubmittingSale(false);
          showToast(`Saved live! Sold ${qty}x ${selectedSaleItem.name} • Profit ${formatInr(profit)}`);
          return;
        }
      } catch {
        // Fallback below if offline
      }
    }

    setInventory((prev) =>
      prev.map((item) => {
        if (item.id !== selectedSaleItem.id) return item;
        const updated = { ...item };
        if (saleForm.updateSkuPricing) {
          if (unitCost > 0) updated.costPrice = unitCost;
          if (unitSell > 0) updated.sellPrice = unitSell;
        }
        if (item.category === 'Rubber') {
          const cur = Number(item.colors?.[saleForm.variant]) || 0;
          updated.colors = {
            ...(item.colors || {}),
            [saleForm.variant]: Math.max(0, cur - qty),
          };
        } else {
          updated.qty = Math.max(0, (Number(item.qty) || 0) - qty);
        }
        return updated;
      })
    );

    setSales((prev) => [newSale, ...prev]);
    setSaleModalOpen(false);
    setSubmittingSale(false);
    showToast(`Sold ${qty}x ${selectedSaleItem.name} • Profit ${formatInr(profit)}`);
  };

  const handleUndoSale = async (saleId) => {
    const target = sales.find((s) => s.id === saleId);
    if (!target || target.voided) return;
    if (!window.confirm(`Undo this sale and add ${target.qty}x ${target.itemName} back to stock?`)) {
      return;
    }

    if (cloudSynced && activePin) {
      try {
        const res = await fetch('/api/admin/sale/undo', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Admin-Pin': activePin,
          },
          body: JSON.stringify({ saleId, updatedBy: actor }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.item) {
            const hydratedItem = hydrateSavedInventory([data.item])[0];
            setInventory((prev) => prev.map((i) => (i.id === hydratedItem.id ? hydratedItem : i)));
          }
          setSales((prev) => prev.map((s) => (s.id === saleId ? { ...s, voided: true } : s)));
          showToast(`Restored ${target.qty}x ${target.itemName} to live stock.`);
          return;
        }
      } catch {
        // Fallback below
      }
    }

    setInventory((prev) =>
      prev.map((item) => {
        if (item.id !== target.itemId) return item;
        if (item.category === 'Rubber' && target.colorKey) {
          return {
            ...item,
            colors: {
              ...(item.colors || {}),
              [target.colorKey]: (Number(item.colors?.[target.colorKey]) || 0) + target.qty,
            },
          };
        }
        return { ...item, qty: (Number(item.qty) || 0) + target.qty };
      })
    );
    setSales((prev) => prev.map((s) => (s.id === saleId ? { ...s, voided: true } : s)));
    showToast(`Restored ${target.qty}x ${target.itemName} back to stock.`);
  };

  const handleAddNewSku = async (e) => {
    e.preventDefault();
    const cleanName = newSkuForm.name.trim();
    if (!cleanName || submittingItem) return;
    setSubmittingItem(true);

    const newItem = {
      id: `custom-${Date.now()}`,
      category: newSkuForm.category,
      brand: newSkuForm.brand.trim() || 'Other',
      name: cleanName,
      rawName: cleanName,
      image: getDefaultCategoryImage(newSkuForm.category),
      specs: `${newSkuForm.brand.trim() || 'Other'} • ${newSkuForm.category}`,
      costPrice: Math.max(0, Number(newSkuForm.costPrice) || 0),
      sellPrice: Math.max(0, Number(newSkuForm.sellPrice) || 0),
      mrpPrice: 0,
      ...(newSkuForm.category === 'Rubber'
        ? {
            colors: {
              red: Math.max(0, Number(newSkuForm.red) || 0),
              black: Math.max(0, Number(newSkuForm.black) || 0),
              green: Math.max(0, Number(newSkuForm.green) || 0),
              blue: Math.max(0, Number(newSkuForm.blue) || 0),
              violet: Math.max(0, Number(newSkuForm.violet) || 0),
            },
          }
        : { qty: Math.max(0, Number(newSkuForm.qty) || 0) }),
    };

    if (cloudSynced && activePin) {
      try {
        const res = await fetch('/api/admin/item', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Admin-Pin': activePin,
          },
          body: JSON.stringify({ item: newItem, updatedBy: actor }),
        });
        if (res.ok) {
          const data = await res.json();
          const savedItem = hydrateSavedInventory([data.item || newItem])[0];
          setInventory((prev) => [savedItem, ...prev]);
          setAddModalOpen(false);
          setSubmittingItem(false);
          setNewSkuForm({
            category: 'Rubber',
            brand: 'Butterfly',
            name: '',
            costPrice: 0,
            sellPrice: 0,
            qty: 1,
            red: 1,
            black: 1,
            green: 0,
            blue: 0,
            violet: 0,
          });
          showToast(`Added ${cleanName} live for both You & Dad!`);
          return;
        }
      } catch {
        // Fallback below
      }
    }

    setInventory((prev) => [newItem, ...prev]);
    setAddModalOpen(false);
    setSubmittingItem(false);
    showToast(`Added ${cleanName} to stock.`);
  };

  // Archive / Unarchive or Permanently Delete an SKU
  const handleToggleArchiveItem = async (item) => {
    const nextArchived = !item.archived;
    if (cloudSynced && activePin) {
      try {
        const res = await fetch('/api/admin/item', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            'X-Admin-Pin': activePin,
          },
          body: JSON.stringify({
            id: item.id,
            field: 'archived',
            value: nextArchived,
            updatedBy: actor,
          }),
        });
        if (!res.ok) {
          showToast('Could not update archive status on cloud.');
          return;
        }
      } catch {
        // Fall through to local update if offline
      }
    }
    setInventory((prev) =>
      prev.map((i) => (i.id === item.id ? { ...i, archived: nextArchived } : i))
    );
    showToast(nextArchived ? `Archived ${item.name}` : `Restored ${item.name} to active stock`);
  };

  const handleDeleteItem = async (item) => {
    if (
      !window.confirm(
        `Permanently delete "${item.name}" from stock? (Past sales records stay safe.)`
      )
    ) {
      return;
    }
    if (cloudSynced && activePin) {
      try {
        const res = await fetch(`/api/admin/item?id=${encodeURIComponent(item.id)}`, {
          method: 'DELETE',
          headers: { 'X-Admin-Pin': activePin },
        });
        if (!res.ok) {
          showToast('Could not delete item on cloud.');
          return;
        }
      } catch {
        // Fall through to local removal if offline
      }
    }
    setInventory((prev) => prev.filter((i) => i.id !== item.id));
    showToast(`Deleted ${item.name}`);
  };

  // CSV & Backup Exports
  const handleExportProfitReportCsv = () => {
    const header = ['Section', 'Label', 'Orders/SKUs', 'Units', 'Revenue / Sell ₹', 'Cost ₹', 'Profit ₹', 'Margin %'];
    const rows = [
      ...reportData.stockByBrand.map((b) => [
        'Stock Valuation',
        b.brand,
        b.skus,
        b.units,
        b.sellVal,
        b.costVal,
        b.expectedProfit,
        b.sellVal > 0 ? Math.round((b.expectedProfit / b.sellVal) * 100) : 0,
      ]),
      ...reportData.salesByBrand.map((b) => [
        'Sales by Brand',
        b.key,
        b.orders,
        b.units,
        b.revenue,
        b.cost,
        b.profit,
        b.marginPct,
      ]),
      ...reportData.salesByChannel.map((c) => [
        'Sales by Channel',
        c.key,
        c.orders,
        c.units,
        c.revenue,
        c.cost,
        c.profit,
        c.marginPct,
      ]),
      ...reportData.salesByDay.map((d) => [
        'Daily Sales',
        d.key,
        d.orders,
        d.units,
        d.revenue,
        d.cost,
        d.profit,
        d.marginPct,
      ]),
    ];
    const csv = [header, ...rows].map((r) => r.map(escapeCsvCell).join(',')).join('\n');
    downloadTextFile(
      `tabletrex-profit-report-${new Date().toISOString().slice(0, 10)}.csv`,
      csv,
      'text/csv;charset=utf-8'
    );
    showToast('Profit report CSV downloaded!');
  };

  const handleExportStockCsv = () => {
    const header = [
      'Category',
      'Brand',
      'Product Name',
      'Red',
      'Black',
      'Green',
      'Blue',
      'Violet',
      'Blade Qty',
      'Total Stock',
      'Cost Price (INR)',
      'Sell Price (INR)',
      'Profit / Unit (INR)',
    ];
    const rows = inventory.map((i) => {
      const total = getItemTotalStock(i);
      const cost = Number(i.costPrice) || 0;
      const sell = Number(i.sellPrice) || 0;
      return [
        i.category,
        i.brand,
        i.name,
        i.category === 'Rubber' ? i.colors?.red || 0 : '',
        i.category === 'Rubber' ? i.colors?.black || 0 : '',
        i.category === 'Rubber' ? i.colors?.green || 0 : '',
        i.category === 'Rubber' ? i.colors?.blue || 0 : '',
        i.category === 'Rubber' ? i.colors?.violet || 0 : '',
        i.category === 'Blade' ? i.qty || 0 : '',
        total,
        cost,
        sell,
        sell > 0 && cost > 0 ? sell - cost : '',
      ]
        .map(escapeCsvCell)
        .join(',');
    });
    downloadTextFile(
      `tabletrex-stock-${new Date().toISOString().slice(0, 10)}.csv`,
      [header.map(escapeCsvCell).join(','), ...rows].join('\n'),
      'text/csv;charset=utf-8'
    );
    showToast('Downloaded Stock CSV.');
  };

  const handleExportSalesCsv = () => {
    const header = [
      'Date & Time (IST)',
      'Sold By',
      'Brand',
      'Item',
      'Color / Type',
      'Qty',
      'Sold Price / Unit',
      'Cost Price / Unit',
      'Total Sale',
      'Net Profit',
      'Channel',
      'Buyer',
      'Note',
    ];
    const rows = sales
      .filter((s) => !s.voided)
      .map((s) =>
        [
          formatDateTimeIst(s.soldAt),
          s.soldBy || 'Owner',
          s.brand,
          s.itemName,
          s.variant,
          s.qty,
          s.unitSellPrice,
          s.unitCostPrice,
          s.totalRevenue,
          s.profit,
          s.channel,
          s.buyerName || '',
          s.note || '',
        ]
          .map(escapeCsvCell)
          .join(',')
      );
    downloadTextFile(
      `tabletrex-sales-${new Date().toISOString().slice(0, 10)}.csv`,
      [header.map(escapeCsvCell).join(','), ...rows].join('\n'),
      'text/csv;charset=utf-8'
    );
    showToast('Downloaded Sales CSV.');
  };

  const handleExportJsonBackup = () => {
    downloadTextFile(
      `tabletrex-backup-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify({ exportedAt: new Date().toISOString(), inventory, sales }, null, 2),
      'application/json;charset=utf-8'
    );
    showToast('Saved full JSON backup.');
  };

  const handleImportJsonBackup = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        if (!Array.isArray(parsed.inventory)) {
          alert('Invalid backup file.');
          return;
        }
        const hydrated = hydrateSavedInventory(parsed.inventory);
        if (cloudSynced && activePin) {
          await fetch('/api/admin/seed', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-Admin-Pin': activePin },
            body: JSON.stringify({ items: hydrated, force: true, updatedBy: actor }),
          });
        }
        setInventory(hydrated);
        if (Array.isArray(parsed.sales)) setSales(parsed.sales);
        showToast('Backup restored!');
      } catch {
        alert('Could not read JSON file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleResetToSeed = async () => {
    if (!window.confirm('Reset stock counts back to the original 11-page PDF sheet?')) return;
    const fresh = buildSeedInventory();
    if (cloudSynced && activePin) {
      await fetch('/api/admin/seed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Admin-Pin': activePin },
        body: JSON.stringify({ items: fresh, force: true, updatedBy: actor }),
      });
    }
    setInventory(fresh);
    showToast('Stock reset to original PDF counts.');
  };

  const handleChangePin = async (e) => {
    e.preventDefault();
    const p1 = pinChangeForm.newPin.trim();
    if (p1.length < 4 || p1 !== pinChangeForm.confirmPin.trim()) {
      alert('PIN must match and be at least 4 characters.');
      return;
    }

    if (cloudSynced && activePin) {
      const res = await fetch('/api/admin/pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Admin-Pin': activePin },
        body: JSON.stringify({ newPin: p1 }),
      });
      if (!res.ok) {
        alert('Could not update PIN on cloud.');
        return;
      }
    }

    setActivePin(p1);
    window.sessionStorage.setItem(STORAGE_KEYS.sessionPin, p1);
    window.localStorage.setItem(STORAGE_KEYS.pin, p1);
    setPinChangeForm({ newPin: '', confirmPin: '' });
    showToast('Shared PIN updated across all devices!');
  };

  if (!mounted) {
    return (
      <div className="tt-pin-wrap">
        <div style={{ fontSize: '0.9rem', color: '#6B6558' }}>Loading TableTrex Admin…</div>
      </div>
    );
  }

  // PIN SCREEN
  if (!unlocked) {
    return (
      <div className="tt-pin-wrap">
        <div className="tt-pin-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
            <span className="tt-admin-logo-mark">TT</span>
            <div>
              <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#C9561E', letterSpacing: '0.08em' }}>
                TABLETREX OWNER PANEL
              </div>
              <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.9rem', lineHeight: 1 }}>
                Stock &amp; Sales Admin
              </h1>
            </div>
          </div>

          <p style={{ fontSize: '0.82rem', fontWeight: 500, color: '#6B6558', marginBottom: '18px', lineHeight: 1.5 }}>
            Enter your shared PIN to access live synced stock counts, prices, and sales across your phone and laptop.
          </p>

          <form onSubmit={handleUnlock} className="tt-form-stack">
            <div>
              <label className="tt-field-label">Shared PIN</label>
              <input
                type="password"
                inputMode="numeric"
                autoFocus
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="Enter PIN"
                className="tt-input"
              />
              {pinError && (
                <div style={{ color: '#B42318', fontSize: '0.75rem', marginTop: '6px' }}>{pinError}</div>
              )}
            </div>
            <button
              type="submit"
              disabled={unlocking}
              className="tt-btn tt-btn-primary"
              style={{ padding: '12px 18px' }}
            >
              {unlocking ? 'Connecting & Syncing…' : 'Unlock Stock Panel'}
            </button>
          </form>

          <div style={{ marginTop: '20px', paddingTop: '14px', borderTop: '1px solid rgba(17,17,16,0.1)', display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem' }}>
            <Link href="/" style={{ color: '#6B6558', textDecoration: 'none' }}>
              ← Back to Store
            </Link>
            <Link href="/stats" style={{ color: '#C9561E', textDecoration: 'none' }}>
              Store Stats →
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="tt-admin-page">
      {toastMsg && <div className="tt-toast">{toastMsg}</div>}

      {/* Top TableTrex Header */}
      <header className="tt-admin-header">
        <div className="tt-admin-header-inner">
          <div className="tt-admin-brand-group">
            <Link href="/" className="tt-admin-logo-link" title="Back to Storefront">
              <span className="tt-admin-logo-mark">TT</span>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <div className="tt-admin-title">TableTrex Stock Room</div>
                  <span className={`tt-sync-badge ${cloudSynced ? 'live' : 'local'}`}>
                    {cloudSynced ? '● Live Cloud Synced' : '○ Local Preview'}
                  </span>
                </div>
                <div className="tt-admin-subtitle">
                  {kpis.totalSkus} Products • {kpis.totalUnits.toLocaleString('en-IN')} Units Ready
                </div>
              </div>
            </Link>
          </div>

          <div className="tt-admin-header-actions">
            <div className="tt-actor-switch" title="Choose who is recording stock/sales">
              {['You', 'Dad'].map((person) => (
                <button
                  key={person}
                  type="button"
                  onClick={() => handleSelectActor(person)}
                  className={actor === person ? 'active' : ''}
                >
                  {person}
                </button>
              ))}
            </div>

            {cloudSynced && (
              <button
                type="button"
                onClick={() => fetchCloudState(activePin)}
                disabled={syncing}
                className="tt-btn tt-btn-dark-ghost"
              >
                {syncing ? 'Syncing…' : '↻ Sync'}
              </button>
            )}

            <button
              type="button"
              onClick={() => openSaleModalForItem(inventory[0])}
              className="tt-btn tt-btn-green"
            >
              + Record a Sale
            </button>
            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="tt-btn tt-btn-primary"
            >
              + Add New Product
            </button>
            <button type="button" onClick={handleLock} className="tt-btn tt-btn-dark-ghost">
              Lock
            </button>
          </div>
        </div>
      </header>

      <main className="tt-admin-main">
        {/* Clean 4-Card Summary */}
        <section className="tt-kpi-grid">
          <div className="tt-kpi-card">
            <div className="tt-kpi-label">Total Stock on Hand</div>
            <div className="tt-kpi-value">{kpis.totalUnits.toLocaleString('en-IN')}</div>
            <div className="tt-kpi-meta">
              <span>{kpis.totalRubberSheets.toLocaleString('en-IN')} Rubbers</span>
              <span>•</span>
              <span>{kpis.totalBlades.toLocaleString('en-IN')} Blades</span>
            </div>
          </div>

          <div className="tt-kpi-card">
            <div className="tt-kpi-label">Stock Value (Cost vs Retail)</div>
            <div className="tt-kpi-value">{formatInr(kpis.totalCostVal)}</div>
            <div className="tt-kpi-meta">
              <span>Sell Value: {formatInr(kpis.totalRetailVal)}</span>
              {kpis.missingCostCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('stock');
                    setStockFilter('nocost');
                  }}
                  className="tt-kpi-link-btn"
                >
                  {kpis.missingCostCount} need Cost ₹
                </button>
              )}
            </div>
          </div>

          <div className="tt-kpi-card">
            <div className="tt-kpi-label">Total Sales Revenue</div>
            <div className="tt-kpi-value orange">{formatInr(kpis.totalRevenue)}</div>
            <div className="tt-kpi-meta">
              <span>{kpis.salesCount} orders</span>
              <span>•</span>
              <span>{kpis.totalUnitsSold} items sold</span>
            </div>
          </div>

          <div className="tt-kpi-card">
            <div className="tt-kpi-label">Net Profit Earned</div>
            <div className="tt-kpi-value green">{formatInr(kpis.totalProfit)}</div>
            <div className="tt-kpi-meta">
              <span>Profit Margin: {kpis.marginPct}%</span>
              {kpis.lowStockCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('stock');
                    setStockFilter('low');
                  }}
                  className="tt-kpi-link-btn"
                >
                  {kpis.lowStockCount} low stock
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Simple 5-Tab Switcher */}
        <div className="tt-tabs-bar">
          <div className="tt-tabs-list">
            <button
              type="button"
              onClick={() => setActiveTab('stock')}
              className={`tt-tab-btn ${activeTab === 'stock' ? 'active' : ''}`}
            >
              1. My Stock ({kpis.totalSkus})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className={`tt-tab-btn ${activeTab === 'orders' ? 'active' : ''}`}
            >
              2. Enquiries ({orders.filter((o) => o.status === 'initiated').length} pending)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('sales')}
              className={`tt-tab-btn ${activeTab === 'sales' ? 'active' : ''}`}
            >
              3. Sold History ({kpis.salesCount})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('reports')}
              className={`tt-tab-btn ${activeTab === 'reports' ? 'active' : ''}`}
            >
              4. Reports
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={`tt-tab-btn ${activeTab === 'settings' ? 'active' : ''}`}
            >
              5. Settings
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('reviews')}
              className={`tt-tab-btn ${activeTab === 'reviews' ? 'active' : ''}`}
            >
              6. Reviews ({reviews.filter((r) => !r.approved).length} pending)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('coupons')}
              className={`tt-tab-btn ${activeTab === 'coupons' ? 'active' : ''}`}
            >
              7. Coupons ({coupons.filter((c) => c.active).length} active)
            </button>
          </div>
        </div>

        {/* ===================== TAB 1: PRODUCT STOCK SHOWCASE ===================== */}
        {activeTab === 'stock' && (
          <>
            <section className="tt-toolbar">
              <div className="tt-toolbar-row">
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search product or brand (e.g. Tenergy 05, Viscaria, Mark V)…"
                  className="tt-input"
                />

                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="tt-select"
                >
                  <option value="All">All Products</option>
                  <option value="Rubber">Rubbers Only</option>
                  <option value="Blade">Blades Only</option>
                </select>

                <select
                  value={brandFilter}
                  onChange={(e) => setBrandFilter(e.target.value)}
                  className="tt-select"
                >
                  {allBrands.map((b) => (
                    <option key={b} value={b}>
                      {b === 'All' ? 'All Brands' : b}
                    </option>
                  ))}
                </select>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="tt-select"
                >
                  <option value="sheet">Sheet Order</option>
                  <option value="stock_desc">Most Stock First</option>
                  <option value="stock_asc">Lowest Stock First</option>
                  <option value="name">Name A–Z</option>
                </select>

                <div className="tt-view-toggle" title="Switch display layout">
                  <button
                    type="button"
                    onClick={() => setViewMode('cards')}
                    className={viewMode === 'cards' ? 'active' : ''}
                  >
                    Showcase Cards
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('table')}
                    className={viewMode === 'table' ? 'active' : ''}
                  >
                    Compact List
                  </button>
                </div>
              </div>

              <div className="tt-filter-pills">
                <div className="tt-pills-group">
                  {[
                    { id: 'All', label: 'All Items' },
                    { id: 'in', label: 'In Stock' },
                    { id: 'low', label: 'Low (1–3)' },
                    { id: 'out', label: 'Out (0)' },
                    { id: 'nocost', label: `Need Cost ₹ (${kpis.missingCostCount})` },
                    { id: 'nosell', label: `Need Sell ₹ (${kpis.missingSellCount})` },
                    { id: 'archived', label: `Archived (${kpis.archivedCount})` },
                  ].map((pill) => (
                    <button
                      key={pill.id}
                      type="button"
                      onClick={() => setStockFilter(pill.id)}
                      className={`tt-pill ${stockFilter === pill.id ? 'active' : ''}`}
                    >
                      {pill.label}
                    </button>
                  ))}
                </div>
                <span style={{ fontSize: '0.76rem', color: '#6B6558' }}>
                  Showing <strong>{displayedInventory.length}</strong> of {filteredInventory.length}{' '}
                  matching products
                </span>
              </div>
            </section>

            {/* VIEW A: PRODUCT SHOWCASE CARDS */}
            {viewMode === 'cards' ? (
              <section className="tt-product-grid">
                {displayedInventory.map((item) => {
                  const total = getItemTotalStock(item);
                  const cost = Number(item.costPrice) || 0;
                  const sell = Number(item.sellPrice) || 0;
                  const profit = cost > 0 && sell > 0 ? sell - cost : null;
                  const showAllColors =
                    expandedColorIds[item.id] ||
                    (Number(item.colors?.green) || 0) > 0 ||
                    (Number(item.colors?.blue) || 0) > 0 ||
                    (Number(item.colors?.violet) || 0) > 0;

                  const visibleColors = showAllColors
                    ? RUBBER_COLORS
                    : RUBBER_COLORS.slice(0, 2);

                  const stockClass =
                    total === 0 ? 'tt-stock-zero' : total <= 3 ? 'tt-stock-low' : 'tt-stock-ok';

                  return (
                    <article key={item.id} className="tt-product-card">
                      <div className="tt-card-media">
                        <span className="tt-card-brand-badge">{item.brand}</span>
                        <span className={`tt-card-stock-badge ${stockClass}`}>
                          {total === 0 ? 'Out of Stock' : `${total} in stock`}
                        </span>
                        <img
                          src={item.image || getDefaultCategoryImage(item.category)}
                          alt={item.name}
                          loading="lazy"
                        />
                      </div>

                      <div className="tt-card-body">
                        <div className="tt-card-title-row">
                          <div>
                            <h3 className="tt-card-title">{item.name}</h3>
                            <p className="tt-card-specs">
                              {item.category}
                              {item.storeProductName ? ' • Listed on TableTrex' : ''}
                            </p>
                          </div>
                          {item.storeProductId && (
                            <Link
                              href={`/products/${item.storeProductId}`}
                              target="_blank"
                              className="tt-site-link"
                            >
                              View ↗
                            </Link>
                          )}
                        </div>

                        <div className="tt-stock-box">
                          <div className="tt-stock-box-header">
                            <span>{item.category === 'Rubber' ? 'Stock by Color' : 'Blade Stock'}</span>
                            {item.category === 'Rubber' && !showAllColors && (
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedColorIds((prev) => ({ ...prev, [item.id]: true }))
                                }
                                className="tt-more-colors-btn"
                              >
                                + Green / Blue / Violet
                              </button>
                            )}
                          </div>

                          {item.category === 'Rubber' ? (
                            <div className="tt-color-rows">
                              {visibleColors.map((c) => {
                                const val = Number(item.colors?.[c.key]) || 0;
                                return (
                                  <div key={c.key} className="tt-color-stepper">
                                    <span className="tt-color-label">
                                      <span
                                        className="tt-color-dot"
                                        style={{ backgroundColor: COLOR_HEX[c.key] }}
                                      />
                                      {c.label}
                                    </span>
                                    <div className="tt-stepper-controls">
                                      <button
                                        type="button"
                                        className="tt-step-btn"
                                        onClick={() =>
                                          updateRubberColor(item.id, c.key, Math.max(0, val - 1))
                                        }
                                      >
                                        −
                                      </button>
                                      <input
                                        type="number"
                                        min="0"
                                        value={val}
                                        onChange={(e) =>
                                          updateRubberColor(item.id, c.key, e.target.value)
                                        }
                                        className="tt-step-input"
                                      />
                                      <button
                                        type="button"
                                        className="tt-step-btn"
                                        onClick={() => updateRubberColor(item.id, c.key, val + 1)}
                                      >
                                        +
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <div className="tt-color-stepper">
                              <span className="tt-color-label">Pieces Ready</span>
                              <div className="tt-stepper-controls">
                                <button
                                  type="button"
                                  className="tt-step-btn"
                                  onClick={() =>
                                    updateItemField(item.id, 'qty', Math.max(0, total - 1))
                                  }
                                >
                                  −
                                </button>
                                <input
                                  type="number"
                                  min="0"
                                  value={total}
                                  onChange={(e) => updateItemField(item.id, 'qty', e.target.value)}
                                  className="tt-step-input"
                                />
                                <button
                                  type="button"
                                  className="tt-step-btn"
                                  onClick={() => updateItemField(item.id, 'qty', total + 1)}
                                >
                                  +
                                </button>
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="tt-price-grid">
                          <div className={`tt-price-cell ${total > 0 && cost === 0 ? 'needs-cost' : ''}`}>
                            <label>Cost Price</label>
                            <div className="tt-price-input-wrap">
                              <span>₹</span>
                              <input
                                type="number"
                                min="0"
                                value={cost}
                                onChange={(e) =>
                                  updateItemField(item.id, 'costPrice', e.target.value)
                                }
                                className="tt-price-input"
                              />
                            </div>
                          </div>

                          <div className="tt-price-cell">
                            <label>Sell Price</label>
                            <div className="tt-price-input-wrap">
                              <span>₹</span>
                              <input
                                type="number"
                                min="0"
                                value={sell}
                                onChange={(e) =>
                                  updateItemField(item.id, 'sellPrice', e.target.value)
                                }
                                className="tt-price-input"
                              />
                            </div>
                          </div>

                          <div className="tt-price-cell">
                            <label>Profit / Pc</label>
                            {profit !== null ? (
                              <div className={`tt-profit-val ${profit >= 0 ? 'pos' : 'neg'}`}>
                                {profit >= 0 ? '+' : ''}
                                {formatInr(profit)}
                              </div>
                            ) : (
                              <div className="tt-profit-val empty">Set ₹</div>
                            )}
                          </div>
                        </div>

                        <div className="tt-card-footer">
                          <span style={{ fontSize: '0.72rem', color: '#6B6558' }}>
                            Worth: <strong>{formatInr(total * (sell || cost))}</strong>
                          </span>
                          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                            <button
                              type="button"
                              onClick={() => handleToggleArchiveItem(item)}
                              className="tt-btn tt-btn-sm"
                              title={item.archived ? 'Restore SKU to active stock' : 'Hide/archive SKU'}
                            >
                              {item.archived ? 'Restore' : 'Archive'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteItem(item)}
                              className="tt-btn tt-btn-danger-soft tt-btn-sm"
                              title="Permanently delete SKU"
                            >
                              Del
                            </button>
                            {!item.archived && (
                              <button
                                type="button"
                                onClick={() => openSaleModalForItem(item)}
                                className="tt-btn tt-btn-primary tt-btn-sm"
                              >
                                Sell →
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </section>
            ) : (
              /* VIEW B: COMPACT TABLE VIEW */
              <section className="tt-table-card">
                <div className="tt-table-scroll">
                  <table className="tt-table">
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>Stock Breakdown</th>
                        <th style={{ textAlign: 'center' }}>Total</th>
                        <th>Cost ₹</th>
                        <th>Sell ₹</th>
                        <th>Profit / Pc</th>
                        <th style={{ textAlign: 'right' }}>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {displayedInventory.map((item) => {
                        const total = getItemTotalStock(item);
                        const cost = Number(item.costPrice) || 0;
                        const sell = Number(item.sellPrice) || 0;
                        const profit = cost > 0 && sell > 0 ? sell - cost : null;
                        return (
                          <tr key={item.id}>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <span className="tt-mini-thumb">
                                  <img
                                    src={item.image || getDefaultCategoryImage(item.category)}
                                    alt={item.name}
                                    loading="lazy"
                                  />
                                </span>
                                <div>
                                  <div style={{ fontWeight: 800 }}>{item.name}</div>
                                  <div style={{ fontSize: '0.72rem', color: '#6B6558' }}>
                                    {item.brand} • {item.category}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td>
                              {item.category === 'Rubber' ? (
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                                  {RUBBER_COLORS.map((c) => (
                                    <label
                                      key={c.key}
                                      style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '4px',
                                        background: '#ffffff',
                                        border: '1px solid rgba(17,17,16,0.14)',
                                        borderRadius: '8px',
                                        padding: '3px 7px',
                                        fontSize: '0.72rem',
                                      }}
                                    >
                                      <span
                                        className="tt-color-dot"
                                        style={{ backgroundColor: COLOR_HEX[c.key] }}
                                      />
                                      {c.short}
                                      <input
                                        type="number"
                                        min="0"
                                        value={Number(item.colors?.[c.key]) || 0}
                                        onChange={(e) =>
                                          updateRubberColor(item.id, c.key, e.target.value)
                                        }
                                        style={{
                                          width: '36px',
                                          border: 'none',
                                          textAlign: 'center',
                                          fontWeight: 800,
                                          outline: 'none',
                                        }}
                                      />
                                    </label>
                                  ))}
                                </div>
                              ) : (
                                <input
                                  type="number"
                                  min="0"
                                  value={total}
                                  onChange={(e) => updateItemField(item.id, 'qty', e.target.value)}
                                  className="tt-input"
                                  style={{ width: '78px', padding: '6px 10px' }}
                                />
                              )}
                            </td>
                            <td style={{ textAlign: 'center', fontWeight: 800 }}>{total}</td>
                            <td>
                              <input
                                type="number"
                                min="0"
                                value={cost}
                                onChange={(e) =>
                                  updateItemField(item.id, 'costPrice', e.target.value)
                                }
                                className="tt-input"
                                style={{ width: '92px', padding: '6px 10px' }}
                              />
                            </td>
                            <td>
                              <input
                                type="number"
                                min="0"
                                value={sell}
                                onChange={(e) =>
                                  updateItemField(item.id, 'sellPrice', e.target.value)
                                }
                                className="tt-input"
                                style={{ width: '92px', padding: '6px 10px' }}
                              />
                            </td>
                            <td style={{ fontWeight: 800, color: profit >= 0 ? '#1B8A4B' : '#B42318' }}>
                              {profit !== null ? `${profit >= 0 ? '+' : ''}${formatInr(profit)}` : '—'}
                            </td>
                            <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                              <div style={{ display: 'inline-flex', gap: '6px' }}>
                                {!item.archived && (
                                  <button
                                    type="button"
                                    onClick={() => openSaleModalForItem(item)}
                                    className="tt-btn tt-btn-primary tt-btn-sm"
                                  >
                                    Sell
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleToggleArchiveItem(item)}
                                  className="tt-btn tt-btn-sm"
                                >
                                  {item.archived ? 'Restore' : 'Archive'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteItem(item)}
                                  className="tt-btn tt-btn-danger-soft tt-btn-sm"
                                >
                                  Del
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {filteredInventory.length === 0 && (
              <div className="tt-kpi-card" style={{ textAlign: 'center', padding: '40px 20px' }}>
                <p style={{ color: '#6B6558' }}>No matching products found. Try clearing your filters.</p>
              </div>
            )}

            {displayedInventory.length < filteredInventory.length && (
              <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', paddingTop: '8px' }}>
                <button
                  type="button"
                  onClick={() => setVisibleCount((c) => c + 48)}
                  className="tt-btn"
                >
                  Load 48 More ({filteredInventory.length - displayedInventory.length} remaining)
                </button>
                <button
                  type="button"
                  onClick={() => setVisibleCount(filteredInventory.length)}
                  className="tt-btn tt-btn-primary"
                >
                  Show All {filteredInventory.length}
                </button>
              </div>
            )}
          </>
        )}

        {/* ===================== TAB 2: INCOMING WEB ORDERS ===================== */}
        {activeTab === 'orders' && (() => {
          const filteredOrders =
            orderStatusFilter === 'All'
              ? orders
              : orders.filter((o) => o.status === orderStatusFilter);
          const formatOrderTime = (ts, fallbackDay) => {
            const num = Number(ts);
            if (!Number.isFinite(num) || num <= 0) return fallbackDay || '—';
            try {
              return (
                new Date(num).toLocaleString('en-IN', {
                  timeZone: 'Asia/Kolkata',
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                  hour: 'numeric',
                  minute: '2-digit',
                  hour12: true,
                }) + ' IST'
              );
            } catch {
              return fallbackDay || '—';
            }
          };
          const statusColors = {
            initiated: { bg: '#FFF1EB', fg: '#C9561E', label: 'Enquiry (Not Confirmed)' },
            confirmed: { bg: '#EAF4FF', fg: '#1D4ED8', label: 'Confirmed' },
            shipped: { bg: '#ECFDF3', fg: '#15803D', label: 'Shipped' },
            cancelled: { bg: '#F4F3F0', fg: '#6B6558', label: 'Cancelled' },
          };
          return (
            <section className="tt-toolbar">
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '10px', marginBottom: '12px' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {[
                    { id: 'All', label: `All (${orders.length})` },
                    { id: 'initiated', label: `Enquiry (${orders.filter((o) => o.status === 'initiated').length})` },
                    { id: 'confirmed', label: `Confirmed (${orders.filter((o) => o.status === 'confirmed').length})` },
                    { id: 'shipped', label: `Shipped (${orders.filter((o) => o.status === 'shipped').length})` },
                    { id: 'cancelled', label: `Cancelled (${orders.filter((o) => o.status === 'cancelled').length})` },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setOrderStatusFilter(f.id)}
                      className={`tt-pill-btn ${orderStatusFilter === f.id ? 'active' : ''}`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => fetchCloudState(activePin)}
                  className="tt-btn tt-btn-ghost"
                  style={{ padding: '7px 14px', fontSize: '0.76rem' }}
                >
                  {syncing ? 'Refreshing…' : '↻ Refresh Orders'}
                </button>
              </div>

              {filteredOrders.length === 0 ? (
                <div className="tt-kpi-card" style={{ padding: '28px', textAlign: 'center', color: '#6B6558' }}>
                  No {orderStatusFilter === 'All' ? '' : orderStatusFilter + ' '}website orders yet. Both Direct Web orders and WhatsApp checkout orders appear here automatically.
                </div>
              ) : (
                <div style={{ display: 'grid', gap: '12px' }}>
                  {filteredOrders.map((ord) => {
                    const badge = statusColors[ord.status] || statusColors.initiated;
                    const rawDigits = String(ord.customerPhone || '').replace(/\D/g, '');
                    const waDigits = rawDigits.length === 10 ? `91${rawDigits}` : rawDigits;
                    const waConfirmMsg = `Hi ${ord.customerName || ''}! We received your TableTrex order ${ord.orderRef} (₹${Number(ord.totalInr || 0).toLocaleString('en-IN')}). Confirming stock & payment details now.`;
                    return (
                      <div key={ord.id} className="tt-kpi-card" style={{ padding: '16px', display: 'grid', gap: '10px' }}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                          <div>
                            <span style={{ fontWeight: 800, fontSize: '0.92rem', marginRight: '8px' }}>{ord.orderRef}</span>
                            <span style={{ fontSize: '0.72rem', fontWeight: 700, padding: '2px 8px', borderRadius: '999px', background: badge.bg, color: badge.fg }}>
                              {badge.label}
                            </span>
                            <div style={{ fontSize: '0.74rem', color: '#6B6558', marginTop: '2px' }}>
                              Initiated: <strong>{formatOrderTime(ord.ts, ord.dayIst)}</strong> · {ord.paymentMethod || 'UPI'}{ord.freeAssembly ? ' · Free Assembly' : ''}{ord.promoCode ? ` · Promo: ${ord.promoCode}` : ''}
                            </div>
                          </div>
                          <div style={{ fontWeight: 800, fontSize: '1.15rem', color: '#111110' }}>
                            ₹{Number(ord.totalInr || 0).toLocaleString('en-IN')}
                          </div>
                        </div>

                        <div style={{ fontSize: '0.82rem', color: '#2B2823', lineHeight: 1.45 }}>
                          <strong>{ord.customerName || 'Guest'}</strong>
                          {ord.customerPhone ? ` · ${ord.customerPhone}` : ''}
                          {ord.customerEmail ? ` · ${ord.customerEmail}` : ''}
                          {ord.cityPincode ? ` · ${ord.cityPincode}` : ''}
                        </div>

                        {Array.isArray(ord.items) && ord.items.length > 0 && (
                          <div style={{ background: '#FAF7F2', borderRadius: '10px', padding: '8px 10px', fontSize: '0.76rem', display: 'grid', gap: '3px' }}>
                            {ord.items.map((it, idx) => (
                              <div key={`${ord.id}-${idx}`} style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                                <span>{it.name || it.id} × {Number(it.qty) || 1}</span>
                                <span style={{ fontWeight: 700 }}>₹{(Number(it.price || 0) * (Number(it.qty) || 1)).toLocaleString('en-IN')}</span>
                              </div>
                            ))}
                          </div>
                        )}

                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center', justifyContent: 'space-between' }}>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                            {rawDigits.length >= 10 && (
                              <a
                                href={`tel:${rawDigits}`}
                                className="tt-btn tt-btn-ghost"
                                style={{ padding: '6px 12px', fontSize: '0.74rem', textDecoration: 'none' }}
                              >
                                Call Buyer
                              </a>
                            )}
                            {waDigits.length >= 10 && (
                              <a
                                href={`https://wa.me/${waDigits}?text=${encodeURIComponent(waConfirmMsg)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="tt-btn"
                                style={{ padding: '6px 12px', fontSize: '0.74rem', background: '#25D366', color: '#fff', textDecoration: 'none' }}
                              >
                                WhatsApp Buyer
                              </a>
                            )}
                            {ord.customerEmail && (
                              <a
                                href={`mailto:${ord.customerEmail}?subject=${encodeURIComponent(`TableTrex Order ${ord.orderRef} Confirmation`)}&body=${encodeURIComponent(waConfirmMsg)}`}
                                className="tt-btn tt-btn-ghost"
                                style={{ padding: '6px 12px', fontSize: '0.74rem', textDecoration: 'none' }}
                              >
                                Email Buyer
                              </a>
                            )}
                          </div>

                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                            <select
                              aria-label={`Order status for ${ord.orderRef}`}
                              value={ord.status}
                              disabled={updatingOrderId === ord.id}
                              onChange={(e) => handleUpdateOrderStatus(ord.id, e.target.value)}
                              className="tt-input"
                              style={{ width: 'auto', minWidth: '140px', padding: '6px 10px', fontSize: '0.76rem' }}
                            >
                              <option value="initiated">Enquiry (Not Confirmed)</option>
                              <option value="confirmed">Confirmed</option>
                              <option value="shipped">Shipped</option>
                              <option value="cancelled">Cancelled</option>
                            </select>
                            <button
                              type="button"
                              disabled={updatingOrderId === ord.id}
                              onClick={() => handleDeleteOrder(ord.id, ord.orderRef)}
                              className="tt-btn tt-btn-ghost"
                              style={{ padding: '6px 12px', fontSize: '0.74rem', color: '#B42318', borderColor: 'rgba(180,35,24,0.28)' }}
                            >
                              Delete
                            </button>
                          </div>
                        </div>

                        {(() => {
                          const draft = getTrackingDraft(ord);
                          const brandedTrackUrl = `https://tabletrex.in/track?ref=${encodeURIComponent(ord.orderRef)}`;
                          const waShipMsg = `Hi ${ord.customerName || 'there'}! Your TableTrex order ${ord.orderRef} has been dispatched${draft.courierName ? ` via ${draft.courierName}` : ''}${draft.trackingId ? ` (AWB: ${draft.trackingId})` : ''}.\n\nTrack your live shipment here:\n${brandedTrackUrl}`;
                          return (
                            <div
                              style={{
                                marginTop: '4px',
                                background: '#FAF7F2',
                                border: '1px solid rgba(17,17,16,0.1)',
                                borderRadius: '10px',
                                padding: '10px',
                                display: 'grid',
                                gap: '8px',
                              }}
                            >
                              <div style={{ fontSize: '0.68rem', fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#C9561E' }}>
                                Shipment &amp; Live Tracking (Branded Link)
                              </div>
                              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '8px' }}>
                                <input
                                  type="text"
                                  value={draft.courierName}
                                  onChange={(e) => setTrackingField(ord.id, ord, 'courierName', e.target.value)}
                                  placeholder="Courier (e.g. Delhivery / Bluedart)"
                                  className="tt-input"
                                  style={{ padding: '6px 9px', fontSize: '0.74rem' }}
                                />
                                <input
                                  type="text"
                                  value={draft.trackingId}
                                  onChange={(e) => setTrackingField(ord.id, ord, 'trackingId', e.target.value)}
                                  placeholder="Tracking ID / AWB"
                                  className="tt-input"
                                  style={{ padding: '6px 9px', fontSize: '0.74rem' }}
                                />
                                <input
                                  type="url"
                                  value={draft.trackingUrl}
                                  onChange={(e) => setTrackingField(ord.id, ord, 'trackingUrl', e.target.value)}
                                  placeholder="Courier tracking link (https://...)"
                                  className="tt-input"
                                  style={{ padding: '6px 9px', fontSize: '0.74rem' }}
                                />
                              </div>
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                                <button
                                  type="button"
                                  disabled={updatingOrderId === ord.id}
                                  onClick={() => handleSaveOrderTracking(ord, true)}
                                  className="tt-btn"
                                  style={{ padding: '6px 12px', fontSize: '0.73rem', background: '#C9561E', color: '#fff' }}
                                >
                                  Save &amp; Mark Shipped
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    try {
                                      await navigator.clipboard.writeText(brandedTrackUrl);
                                      showToast('Copied branded tracking link');
                                    } catch {
                                      showToast(brandedTrackUrl);
                                    }
                                  }}
                                  className="tt-btn tt-btn-ghost"
                                  style={{ padding: '6px 11px', fontSize: '0.73rem' }}
                                >
                                  Copy Track Link
                                </button>
                                <a
                                  href={brandedTrackUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="tt-btn tt-btn-ghost"
                                  style={{ padding: '6px 11px', fontSize: '0.73rem', textDecoration: 'none' }}
                                >
                                  Preview ↗
                                </a>
                                {waDigits.length >= 10 && (
                                  <a
                                    href={`https://wa.me/${waDigits}?text=${encodeURIComponent(waShipMsg)}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="tt-btn"
                                    style={{ padding: '6px 12px', fontSize: '0.73rem', background: '#111110', color: '#FAF7F0', textDecoration: 'none' }}
                                  >
                                    Share Shipment on WhatsApp
                                  </a>
                                )}
                                {(() => {
                                  const reviewUrl = `https://tabletrex.in/review?ref=${encodeURIComponent(ord.orderRef)}`;
                                  const waReviewMsg = `Hi ${ord.customerName || 'there'}! Hope you're loving your new TableTrex gear (Order ${ord.orderRef}).\n\nCould you share a quick verified review & photo here? It really helps fellow Indian players:\n${reviewUrl}`;
                                  return (
                                    <>
                                      <button
                                        type="button"
                                        onClick={async () => {
                                          try {
                                            await navigator.clipboard.writeText(reviewUrl);
                                            showToast('Copied verified review link');
                                          } catch {
                                            showToast(reviewUrl);
                                          }
                                        }}
                                        className="tt-btn tt-btn-ghost"
                                        style={{ padding: '6px 11px', fontSize: '0.73rem' }}
                                      >
                                        Copy Review Link
                                      </button>
                                      {waDigits.length >= 10 && (
                                        <a
                                          href={`https://wa.me/${waDigits}?text=${encodeURIComponent(waReviewMsg)}`}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="tt-btn"
                                          style={{ padding: '6px 12px', fontSize: '0.73rem', background: '#166534', color: '#fff', textDecoration: 'none' }}
                                        >
                                          Request Review (WhatsApp)
                                        </a>
                                      )}
                                    </>
                                  );
                                })()}
                              </div>
                            </div>
                          );
                        })()}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })()}

        {/* ===================== TAB 6: VERIFIED BUYER REVIEWS ===================== */}
        {activeTab === 'reviews' && (
          <section className="tt-toolbar" style={{ display: 'grid', gap: '14px' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>Verified Buyer Reviews</h2>
                <p style={{ margin: '4px 0 0', fontSize: '0.78rem', color: '#5A554E' }}>
                  Approve submitted order-verified reviews &amp; photos to show them live at{' '}
                  <a href="https://tabletrex.in/review" target="_blank" rel="noopener noreferrer" style={{ color: '#C9561E', fontWeight: 700 }}>
                    tabletrex.in/review
                  </a>
                  .
                </p>
              </div>
              <button
                type="button"
                onClick={() => activePin && syncFromCloud(activePin)}
                className="tt-btn tt-btn-ghost"
                style={{ padding: '7px 14px', fontSize: '0.76rem' }}
              >
                ↻ Refresh Reviews
              </button>
            </div>

            {reviews.length === 0 ? (
              <div style={{ background: '#FAF7F2', borderRadius: '12px', padding: '24px', textAlign: 'center', fontSize: '0.84rem', color: '#5A554E' }}>
                No buyer reviews submitted yet. Use <strong>Request Review (WhatsApp)</strong> on any order card in <strong>2. Enquiries</strong> to collect your first verified review.
              </div>
            ) : (
              <div style={{ display: 'grid', gap: '12px' }}>
                {reviews.map((rev) => (
                  <div
                    key={rev.id}
                    style={{
                      background: '#fff',
                      border: `1px solid ${rev.approved ? 'rgba(22,101,52,0.28)' : 'rgba(201,86,30,0.28)'}`,
                      borderRadius: '12px',
                      padding: '14px',
                      display: 'grid',
                      gap: '10px',
                    }}
                  >
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                      <div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                          <span style={{ fontWeight: 800, fontSize: '0.92rem' }}>{rev.reviewerName}</span>
                          {rev.city && <span style={{ fontSize: '0.76rem', color: '#5A554E' }}>· {rev.city}</span>}
                          <span
                            style={{
                              fontSize: '0.68rem',
                              fontWeight: 700,
                              padding: '2px 8px',
                              borderRadius: '999px',
                              background: rev.approved ? '#DCFCE7' : '#FFEDD5',
                              color: rev.approved ? '#166534' : '#9A3412',
                            }}
                          >
                            {rev.approved ? 'Approved (Live)' : 'Pending Review'}
                          </span>
                          <span style={{ fontSize: '0.74rem', fontFamily: 'monospace', color: '#5A554E' }}>
                            {rev.orderRef}
                          </span>
                        </div>
                        <div style={{ marginTop: '4px', fontSize: '0.88rem', color: '#C9561E', letterSpacing: '1px' }}>
                          {'★'.repeat(Math.max(1, Math.min(5, Number(rev.rating) || 5)))}
                          <span style={{ color: '#D6D1C8' }}>
                            {'★'.repeat(Math.max(0, 5 - Math.max(1, Math.min(5, Number(rev.rating) || 5))))}
                          </span>
                          <span style={{ marginLeft: '8px', fontSize: '0.72rem', color: '#5A554E', letterSpacing: 0 }}>
                            {rev.createdAt ? formatDateTimeIst(new Date(rev.createdAt).toISOString()) : ''}
                          </span>
                        </div>
                      </div>

                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                        <button
                          type="button"
                          disabled={updatingReviewId === rev.id}
                          onClick={() => handleToggleReviewApproved(rev.id, !rev.approved)}
                          className="tt-btn"
                          style={{
                            padding: '6px 12px',
                            fontSize: '0.74rem',
                            background: rev.approved ? '#5A554E' : '#166534',
                            color: '#fff',
                          }}
                        >
                          {rev.approved ? 'Hide Review' : 'Approve & Publish'}
                        </button>
                        <button
                          type="button"
                          disabled={updatingReviewId === rev.id}
                          onClick={() => handleDeleteReview(rev.id)}
                          className="tt-btn tt-btn-ghost"
                          style={{ padding: '6px 12px', fontSize: '0.74rem', color: '#B42318', borderColor: 'rgba(180,35,24,0.28)' }}
                        >
                          Delete
                        </button>
                      </div>
                    </div>

                    <p style={{ margin: 0, fontSize: '0.86rem', lineHeight: 1.5, color: '#26231F', whiteSpace: 'pre-wrap' }}>
                      {rev.comment}
                    </p>

                    {rev.photoData && (
                      <div>
                        <img
                          src={rev.photoData}
                          alt={`Review photo by ${rev.reviewerName}`}
                          style={{
                            maxWidth: '240px',
                            maxHeight: '240px',
                            borderRadius: '10px',
                            objectFit: 'cover',
                            border: '1px solid rgba(17,17,16,0.12)',
                          }}
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* ===================== TAB 7: CUSTOM COUPONS ===================== */}
        {activeTab === 'coupons' && (
          <section style={{ display: 'grid', gap: '18px' }}>
            <div className="tt-kpi-card" style={{ padding: '22px' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '10px', marginBottom: '14px' }}>
                <div>
                  <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.45rem', margin: 0 }}>
                    {editingCouponCode ? `Edit Coupon: ${editingCouponCode}` : 'Create Custom Coupon'}
                  </h2>
                  <p style={{ fontSize: '0.78rem', color: '#6B6558', margin: '4px 0 0', fontWeight: 500 }}>
                    Coupons created here work immediately inside the storefront Bag / Checkout drawer.
                  </p>
                </div>
                {editingCouponCode && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCouponCode('');
                      setCouponForm(EMPTY_COUPON_FORM);
                    }}
                    className="tt-btn tt-btn-ghost tt-btn-sm"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <form onSubmit={handleSaveCoupon} style={{ display: 'grid', gap: '12px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
                  <div>
                    <label className="tt-field-label">Coupon Code *</label>
                    <input
                      type="text"
                      required
                      disabled={Boolean(editingCouponCode)}
                      value={couponForm.code}
                      onChange={(e) =>
                        setCouponForm((p) => ({
                          ...p,
                          code: e.target.value.toUpperCase().replace(/\s+/g, ''),
                        }))
                      }
                      placeholder="e.g. SAVE10 or PUNE500"
                      className="tt-input"
                      style={{ textTransform: 'uppercase', fontWeight: 800, letterSpacing: '0.06em' }}
                    />
                  </div>
                  <div>
                    <label className="tt-field-label">Discount Type</label>
                    <select
                      value={couponForm.discountType}
                      onChange={(e) =>
                        setCouponForm((p) => ({ ...p, discountType: e.target.value }))
                      }
                      className="tt-select"
                    >
                      <option value="percent">Percentage (%)</option>
                      <option value="fixed">Flat Amount (₹)</option>
                    </select>
                  </div>
                  <div>
                    <label className="tt-field-label">
                      {couponForm.discountType === 'fixed' ? 'Discount Amount (₹) *' : 'Discount Percent (%) *'}
                    </label>
                    <input
                      type="number"
                      min="1"
                      max={couponForm.discountType === 'fixed' ? '50000' : '90'}
                      step="1"
                      required
                      value={couponForm.discountValue}
                      onChange={(e) =>
                        setCouponForm((p) => ({ ...p, discountValue: e.target.value }))
                      }
                      className="tt-input"
                    />
                  </div>
                  <div>
                    <label className="tt-field-label">Min Order (₹)</label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={couponForm.minOrderInr}
                      onChange={(e) =>
                        setCouponForm((p) => ({ ...p, minOrderInr: e.target.value }))
                      }
                      placeholder="0 = no minimum"
                      className="tt-input"
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
                  <div>
                    <label className="tt-field-label">Max Discount Cap (₹, for %)</label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      disabled={couponForm.discountType === 'fixed'}
                      value={couponForm.maxDiscountInr}
                      onChange={(e) =>
                        setCouponForm((p) => ({ ...p, maxDiscountInr: e.target.value }))
                      }
                      placeholder="0 = no cap"
                      className="tt-input"
                    />
                  </div>
                  <div>
                    <label className="tt-field-label">Usage Limit (0 = unlimited)</label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={couponForm.usageLimit}
                      onChange={(e) =>
                        setCouponForm((p) => ({ ...p, usageLimit: e.target.value }))
                      }
                      className="tt-input"
                    />
                  </div>
                  <div>
                    <label className="tt-field-label">Expiry Date (optional)</label>
                    <input
                      type="date"
                      value={couponForm.expiresAt}
                      onChange={(e) =>
                        setCouponForm((p) => ({ ...p, expiresAt: e.target.value }))
                      }
                      className="tt-input"
                    />
                  </div>
                  <div>
                    <label className="tt-field-label">Internal Note (optional)</label>
                    <input
                      type="text"
                      value={couponForm.note}
                      onChange={(e) =>
                        setCouponForm((p) => ({ ...p, note: e.target.value }))
                      }
                      placeholder="e.g. Insta Reel Offer"
                      className="tt-input"
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '12px', paddingTop: '4px' }}>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={Boolean(couponForm.active)}
                      onChange={(e) =>
                        setCouponForm((p) => ({ ...p, active: e.target.checked }))
                      }
                    />
                    Active immediately
                  </label>
                  <button
                    type="submit"
                    disabled={savingCoupon}
                    className="tt-btn tt-btn-primary"
                  >
                    {savingCoupon
                      ? 'Saving…'
                      : editingCouponCode
                        ? 'Save Coupon Changes'
                        : '+ Create Coupon'}
                  </button>
                </div>
              </form>
            </div>

            <div className="tt-table-card">
              <div className="tt-report-card-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                <span>Live Coupons ({coupons.length})</span>
                <button
                  type="button"
                  onClick={() => fetchCloudState(activePin, { quiet: false })}
                  className="tt-btn tt-btn-ghost tt-btn-sm"
                  disabled={syncing || !cloudSynced}
                >
                  {syncing ? 'Refreshing…' : '↻ Refresh'}
                </button>
              </div>
              <div className="tt-table-scroll">
                <table className="tt-table tt-table-compact">
                  <thead>
                    <tr>
                      <th>Code</th>
                      <th>Discount</th>
                      <th>Min Order</th>
                      <th>Uses</th>
                      <th>Expiry</th>
                      <th>Status</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {coupons.map((c) => {
                      const busy = updatingCouponCode === c.code;
                      return (
                        <tr key={c.code}>
                          <td>
                            <div style={{ fontWeight: 800, letterSpacing: '0.05em', color: '#111110' }}>
                              {c.code}
                            </div>
                            {c.note && (
                              <div style={{ fontSize: '0.7rem', color: '#6B6558', marginTop: '2px' }}>
                                {c.note}
                              </div>
                            )}
                          </td>
                          <td style={{ fontWeight: 700, color: '#C9561E', whiteSpace: 'nowrap' }}>
                            {c.discountType === 'fixed'
                              ? `₹${Number(c.discountValue).toLocaleString('en-IN')} OFF`
                              : `${c.discountValue}% OFF${c.maxDiscountInr > 0 ? ` (max ₹${Number(c.maxDiscountInr).toLocaleString('en-IN')})` : ''}`}
                          </td>
                          <td style={{ whiteSpace: 'nowrap' }}>
                            {c.minOrderInr > 0 ? `₹${Number(c.minOrderInr).toLocaleString('en-IN')}` : 'None'}
                          </td>
                          <td style={{ whiteSpace: 'nowrap' }}>
                            {c.usedCount || 0} / {c.usageLimit > 0 ? c.usageLimit : '∞'}
                          </td>
                          <td style={{ whiteSpace: 'nowrap' }}>
                            {c.expiresAt || 'Never'}
                          </td>
                          <td>
                            <span
                              style={{
                                display: 'inline-block',
                                fontSize: '0.68rem',
                                fontWeight: 800,
                                padding: '3px 9px',
                                borderRadius: '999px',
                                background: c.active ? '#ECFDF3' : '#F3F4F6',
                                color: c.active ? '#067647' : '#4B5563',
                                border: `1px solid ${c.active ? '#ABEFC6' : '#D1D5DB'}`,
                              }}
                            >
                              {c.active ? 'ACTIVE' : 'PAUSED'}
                            </span>
                          </td>
                          <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                            <div style={{ display: 'inline-flex', gap: '6px' }}>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleEditCoupon(c)}
                                className="tt-btn tt-btn-ghost tt-btn-sm"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleToggleCoupon(c)}
                                className="tt-btn tt-btn-sm"
                                style={{
                                  background: c.active ? '#5A554E' : '#166534',
                                  color: '#fff',
                                  border: 'none',
                                }}
                              >
                                {c.active ? 'Pause' : 'Activate'}
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleDeleteCoupon(c.code)}
                                className="tt-btn tt-btn-ghost tt-btn-sm"
                                style={{ color: '#B42318', borderColor: 'rgba(180,35,24,0.28)' }}
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {coupons.length === 0 && (
                      <tr>
                        <td colSpan={7} style={{ textAlign: 'center', padding: '24px', color: '#6B6558' }}>
                          No coupons yet. Create your first custom coupon above (e.g. SAVE10 or PUNE500).
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {/* ===================== TAB 3: SOLD HISTORY & PROFIT ===================== */}
        {activeTab === 'sales' && (
          <>
            <section className="tt-toolbar">
              <div className="tt-sales-toolbar-row">
                <input
                  type="text"
                  value={salesSearch}
                  onChange={(e) => setSalesSearch(e.target.value)}
                  placeholder="Search sold product, buyer, Dad/You, channel…"
                  className="tt-input"
                />
                <select
                  value={salesRange}
                  onChange={(e) => setSalesRange(e.target.value)}
                  className="tt-select"
                >
                  <option value="all">All Dates</option>
                  <option value="today">Today</option>
                  <option value="7d">Last 7 Days</option>
                  <option value="month">This Month</option>
                  <option value="custom">Custom Dates</option>
                </select>
                <button type="button" onClick={handleExportSalesCsv} className="tt-btn">
                  Export Sales CSV
                </button>
                <button
                  type="button"
                  onClick={() => openSaleModalForItem(inventory[0])}
                  className="tt-btn tt-btn-green"
                >
                  + Record Sale
                </button>
              </div>

              {salesRange === 'custom' && (
                <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
                  <label style={{ fontSize: '0.78rem' }}>
                    From:{' '}
                    <input
                      type="date"
                      value={dateFrom}
                      onChange={(e) => setDateFrom(e.target.value)}
                      className="tt-input"
                      style={{ width: 'auto', marginLeft: '6px' }}
                    />
                  </label>
                  <label style={{ fontSize: '0.78rem' }}>
                    To:{' '}
                    <input
                      type="date"
                      value={dateTo}
                      onChange={(e) => setDateTo(e.target.value)}
                      className="tt-input"
                      style={{ width: 'auto', marginLeft: '6px' }}
                    />
                  </label>
                </div>
              )}
            </section>

            <section className="tt-table-card">
              <div className="tt-table-scroll">
                <table className="tt-table">
                  <thead>
                    <tr>
                      <th>When Sold (IST)</th>
                      <th>Product &amp; Color</th>
                      <th style={{ textAlign: 'center' }}>Qty</th>
                      <th style={{ textAlign: 'right' }}>Sold For</th>
                      <th style={{ textAlign: 'right' }}>Cost</th>
                      <th style={{ textAlign: 'right' }}>Your Profit</th>
                      <th>Buyer / Who Sold</th>
                      <th style={{ textAlign: 'right' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredSales.map((s) => (
                      <tr key={s.id}>
                        <td style={{ fontSize: '0.78rem', color: '#6B6558', whiteSpace: 'nowrap' }}>
                          {formatDateTimeIst(s.soldAt)}
                        </td>
                        <td>
                          <div style={{ fontWeight: 800 }}>{s.itemName}</div>
                          <div style={{ fontSize: '0.74rem', color: '#6B6558' }}>
                            {s.brand} • {s.variant}
                          </div>
                        </td>
                        <td style={{ textAlign: 'center', fontWeight: 800 }}>{s.qty}</td>
                        <td style={{ textAlign: 'right', fontWeight: 800 }}>
                          {formatInr(s.totalRevenue)}
                          <div style={{ fontSize: '0.7rem', color: '#6B6558', fontWeight: 500 }}>
                            {formatInr(s.unitSellPrice)} / pc
                          </div>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          {formatInr(s.totalCost)}
                          <div style={{ fontSize: '0.7rem', color: '#6B6558', fontWeight: 500 }}>
                            {formatInr(s.unitCostPrice)} / pc
                          </div>
                        </td>
                        <td
                          style={{
                            textAlign: 'right',
                            fontWeight: 800,
                            color: s.profit >= 0 ? '#1B8A4B' : '#B42318',
                          }}
                        >
                          {s.profit >= 0 ? '+' : ''}
                          {formatInr(s.profit)}
                        </td>
                        <td style={{ fontSize: '0.78rem' }}>
                          <strong>{s.channel}</strong>
                          {s.soldBy && (
                            <span style={{ color: '#C9561E', marginLeft: '6px' }}>({s.soldBy})</span>
                          )}
                          {s.buyerName && <div>{s.buyerName}</div>}
                          {s.note && <div style={{ color: '#6B6558' }}>{s.note}</div>}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <button
                            type="button"
                            onClick={() => handleUndoSale(s.id)}
                            className="tt-btn tt-btn-danger-soft tt-btn-sm"
                          >
                            Undo Sale
                          </button>
                        </td>
                      </tr>
                    ))}
                    {filteredSales.length === 0 && (
                      <tr>
                        <td colSpan={8} style={{ textAlign: 'center', padding: '44px 16px', color: '#6B6558' }}>
                          No sales recorded yet. Click <strong>Record Sale</strong> on any product card when you or your dad sell something.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}

        {/* ===================== TAB 3: COST & PROFIT REPORTS ===================== */}
        {activeTab === 'reports' && (
          <>
            <section className="tt-toolbar">
              <div className="tt-report-toolbar-row">
                <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#111110', alignSelf: 'center' }}>
                  Profit &amp; Cost Reports ({reportData.orders} orders • {reportData.totalUnits} units)
                </div>
                <select
                  value={salesRange}
                  onChange={(e) => setSalesRange(e.target.value)}
                  className="tt-select"
                >
                  <option value="all">All Dates</option>
                  <option value="today">Today</option>
                  <option value="7d">Last 7 Days</option>
                  <option value="month">This Month</option>
                  <option value="custom">Custom Dates</option>
                </select>
                <button type="button" onClick={handleExportProfitReportCsv} className="tt-btn tt-btn-primary">
                  Export Report CSV
                </button>
              </div>
              {salesRange === 'custom' && (
                <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
                  <label style={{ fontSize: '0.78rem' }}>
                    From:{' '}
                    <input
                      type="date"
                      value={dateFrom}
                      onChange={(e) => setDateFrom(e.target.value)}
                      className="tt-input"
                      style={{ width: 'auto', marginLeft: '6px' }}
                    />
                  </label>
                  <label style={{ fontSize: '0.78rem' }}>
                    To:{' '}
                    <input
                      type="date"
                      value={dateTo}
                      onChange={(e) => setDateTo(e.target.value)}
                      className="tt-input"
                      style={{ width: 'auto', marginLeft: '6px' }}
                    />
                  </label>
                </div>
              )}
            </section>

            {/* Report Summary Cards */}
            <section className="tt-kpi-grid">
              <div className="tt-kpi-card">
                <div className="tt-kpi-label">Stock Invested (Cost)</div>
                <div className="tt-kpi-value">{formatInr(kpis.totalCostVal)}</div>
                <div className="tt-kpi-meta">
                  <span>{kpis.missingCostCount} active SKUs missing Cost ₹</span>
                </div>
              </div>
              <div className="tt-kpi-card">
                <div className="tt-kpi-label">Expected Gross Profit</div>
                <div className="tt-kpi-value green">{formatInr(kpis.expectedProfitVal)}</div>
                <div className="tt-kpi-meta">
                  <span>Across {kpis.bothPricedSkus} SKUs with Cost + Sell ₹</span>
                </div>
              </div>
              <div className="tt-kpi-card">
                <div className="tt-kpi-label">Period Revenue</div>
                <div className="tt-kpi-value orange">{formatInr(reportData.totalRev)}</div>
                <div className="tt-kpi-meta">
                  <span>Cost: {formatInr(reportData.totalCost)}</span>
                </div>
              </div>
              <div className="tt-kpi-card">
                <div className="tt-kpi-label">Period Net Profit</div>
                <div className="tt-kpi-value green">{formatInr(reportData.totalProf)}</div>
                <div className="tt-kpi-meta">
                  <span>Margin: {reportData.marginPct}%</span>
                </div>
              </div>
            </section>

            {/* Breakdown Grid: By Channel & By Actor */}
            <section className="tt-report-grid-2">
              <div className="tt-table-card">
                <div className="tt-report-card-head">Sales by Channel</div>
                <div className="tt-table-scroll">
                  <table className="tt-table tt-table-compact">
                    <thead>
                      <tr>
                        <th>Channel</th>
                        <th style={{ textAlign: 'right' }}>Orders</th>
                        <th style={{ textAlign: 'right' }}>Revenue</th>
                        <th style={{ textAlign: 'right' }}>Profit</th>
                        <th style={{ textAlign: 'right' }}>Margin</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reportData.salesByChannel.map((row) => (
                        <tr key={row.key}>
                          <td style={{ fontWeight: 700 }}>{row.key}</td>
                          <td style={{ textAlign: 'right' }}>{row.orders}</td>
                          <td style={{ textAlign: 'right', fontWeight: 700 }}>{formatInr(row.revenue)}</td>
                          <td style={{ textAlign: 'right', fontWeight: 800, color: row.profit >= 0 ? '#1B8A4B' : '#B42318' }}>
                            {formatInr(row.profit)}
                          </td>
                          <td style={{ textAlign: 'right' }}>{row.marginPct}%</td>
                        </tr>
                      ))}
                      {reportData.salesByChannel.length === 0 && (
                        <tr>
                          <td colSpan={5} style={{ textAlign: 'center', padding: '24px', color: '#6B6558' }}>
                            No sales in this date range.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="tt-table-card">
                <div className="tt-report-card-head">Sales by Person (You vs Dad)</div>
                <div className="tt-table-scroll">
                  <table className="tt-table tt-table-compact">
                    <thead>
                      <tr>
                        <th>Who Sold</th>
                        <th style={{ textAlign: 'right' }}>Orders</th>
                        <th style={{ textAlign: 'right' }}>Units</th>
                        <th style={{ textAlign: 'right' }}>Revenue</th>
                        <th style={{ textAlign: 'right' }}>Profit</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reportData.salesByActor.map((row) => (
                        <tr key={row.key}>
                          <td style={{ fontWeight: 700 }}>{row.key}</td>
                          <td style={{ textAlign: 'right' }}>{row.orders}</td>
                          <td style={{ textAlign: 'right' }}>{row.units}</td>
                          <td style={{ textAlign: 'right', fontWeight: 700 }}>{formatInr(row.revenue)}</td>
                          <td style={{ textAlign: 'right', fontWeight: 800, color: row.profit >= 0 ? '#1B8A4B' : '#B42318' }}>
                            {formatInr(row.profit)}
                          </td>
                        </tr>
                      ))}
                      {reportData.salesByActor.length === 0 && (
                        <tr>
                          <td colSpan={5} style={{ textAlign: 'center', padding: '24px', color: '#6B6558' }}>
                            No sales recorded yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>

            {/* Stock Valuation by Brand */}
            <section className="tt-table-card">
              <div className="tt-report-card-head">Stock Valuation &amp; Cost Coverage by Brand</div>
              <div className="tt-table-scroll">
                <table className="tt-table tt-table-compact">
                  <thead>
                    <tr>
                      <th>Brand</th>
                      <th style={{ textAlign: 'right' }}>SKUs</th>
                      <th style={{ textAlign: 'right' }}>Units</th>
                      <th style={{ textAlign: 'right' }}>Cost Value</th>
                      <th style={{ textAlign: 'right' }}>Retail Value</th>
                      <th style={{ textAlign: 'right' }}>Missing Cost</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportData.stockByBrand.map((b) => (
                      <tr key={b.brand}>
                        <td style={{ fontWeight: 800 }}>{b.brand}</td>
                        <td style={{ textAlign: 'right' }}>{b.skus}</td>
                        <td style={{ textAlign: 'right', fontWeight: 700 }}>{b.units}</td>
                        <td style={{ textAlign: 'right' }}>{formatInr(b.costVal)}</td>
                        <td style={{ textAlign: 'right', fontWeight: 700 }}>{formatInr(b.sellVal)}</td>
                        <td style={{ textAlign: 'right', color: b.missingCost > 0 ? '#C9561E' : '#1B8A4B', fontWeight: 700 }}>
                          {b.missingCost > 0 ? `${b.missingCost} SKUs` : 'OK'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Top Profitable SKUs & Daily Breakdown */}
            <section className="tt-report-grid-2">
              <div className="tt-table-card">
                <div className="tt-report-card-head">Top Profitable Products</div>
                <div className="tt-table-scroll">
                  <table className="tt-table tt-table-compact">
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th style={{ textAlign: 'right' }}>Units</th>
                        <th style={{ textAlign: 'right' }}>Profit</th>
                        <th style={{ textAlign: 'right' }}>Margin</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reportData.topSkus.map((s) => (
                        <tr key={s.key}>
                          <td style={{ fontWeight: 700 }}>{s.key}</td>
                          <td style={{ textAlign: 'right' }}>{s.units}</td>
                          <td style={{ textAlign: 'right', fontWeight: 800, color: s.profit >= 0 ? '#1B8A4B' : '#B42318' }}>
                            {formatInr(s.profit)}
                          </td>
                          <td style={{ textAlign: 'right' }}>{s.marginPct}%</td>
                        </tr>
                      ))}
                      {reportData.topSkus.length === 0 && (
                        <tr>
                          <td colSpan={4} style={{ textAlign: 'center', padding: '24px', color: '#6B6558' }}>
                            Record sales to see top products.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="tt-table-card">
                <div className="tt-report-card-head">Daily Profit Summary (Last 14 Active Days)</div>
                <div className="tt-table-scroll">
                  <table className="tt-table tt-table-compact">
                    <thead>
                      <tr>
                        <th>Date (IST)</th>
                        <th style={{ textAlign: 'right' }}>Orders</th>
                        <th style={{ textAlign: 'right' }}>Revenue</th>
                        <th style={{ textAlign: 'right' }}>Profit</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reportData.salesByDay.map((d) => (
                        <tr key={d.key}>
                          <td style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{d.key}</td>
                          <td style={{ textAlign: 'right' }}>{d.orders}</td>
                          <td style={{ textAlign: 'right' }}>{formatInr(d.revenue)}</td>
                          <td style={{ textAlign: 'right', fontWeight: 800, color: d.profit >= 0 ? '#1B8A4B' : '#B42318' }}>
                            {formatInr(d.profit)}
                          </td>
                        </tr>
                      ))}
                      {reportData.salesByDay.length === 0 && (
                        <tr>
                          <td colSpan={4} style={{ textAlign: 'center', padding: '24px', color: '#6B6558' }}>
                            No daily sales yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          </>
        )}

        {/* ===================== TAB 4: EXPORT & SETTINGS ===================== */}
        {activeTab === 'settings' && (
          <section className="tt-form-grid-2" style={{ gap: '18px' }}>
            <div className="tt-kpi-card" style={{ padding: '24px' }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', marginBottom: '8px' }}>
                Export &amp; Backups
              </h2>
              <p style={{ fontSize: '0.8rem', color: '#6B6558', fontWeight: 500, lineHeight: 1.5, marginBottom: '16px' }}>
                {cloudSynced
                  ? 'All stock changes and sales sync live across devices via TableTrex Cloud. Download CSV spreadsheets for Excel anytime.'
                  : 'Running in local preview mode. Download CSV spreadsheets or JSON backups anytime.'}
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '20px' }}>
                <button type="button" onClick={handleExportStockCsv} className="tt-btn">
                  Download Stock CSV
                </button>
                <button type="button" onClick={handleExportSalesCsv} className="tt-btn">
                  Download Sales CSV
                </button>
                <button type="button" onClick={handleExportProfitReportCsv} className="tt-btn">
                  Download Profit Report CSV
                </button>
                <button type="button" onClick={handleExportJsonBackup} className="tt-btn tt-btn-primary">
                  Download Backup (.json)
                </button>
              </div>

              <div style={{ paddingTop: '16px', borderTop: '1px solid rgba(17,17,16,0.1)' }}>
                <label className="tt-field-label">Restore From Backup (.json)</label>
                <input type="file" accept=".json,application/json" onChange={handleImportJsonBackup} />
              </div>

              <div style={{ paddingTop: '16px', marginTop: '16px', borderTop: '1px solid rgba(17,17,16,0.1)' }}>
                <button type="button" onClick={handleResetToSeed} className="tt-btn tt-btn-danger-soft tt-btn-sm">
                  Reset Stock Counts Back to Original PDF Sheet
                </button>
              </div>
            </div>

            <div className="tt-kpi-card" style={{ padding: '24px' }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', marginBottom: '8px' }}>
                Change Shared Admin PIN
              </h2>
              <p style={{ fontSize: '0.8rem', color: '#6B6558', fontWeight: 500, marginBottom: '16px' }}>
                Both you and your dad use the same shared PIN to access the live stock panel.
              </p>
              <form onSubmit={handleChangePin} className="tt-form-stack">
                <div>
                  <label className="tt-field-label">New PIN (4+ digits)</label>
                  <input
                    type="password"
                    value={pinChangeForm.newPin}
                    onChange={(e) => setPinChangeForm((p) => ({ ...p, newPin: e.target.value }))}
                    className="tt-input"
                  />
                </div>
                <div>
                  <label className="tt-field-label">Confirm New PIN</label>
                  <input
                    type="password"
                    value={pinChangeForm.confirmPin}
                    onChange={(e) =>
                      setPinChangeForm((p) => ({ ...p, confirmPin: e.target.value }))
                    }
                    className="tt-input"
                  />
                </div>
                <div>
                  <button type="submit" className="tt-btn tt-btn-green">
                    Save Shared PIN
                  </button>
                </div>
              </form>
            </div>
          </section>
        )}
      </main>

      {/* ===================== MODAL: RECORD SALE ===================== */}
      {saleModalOpen && (
        <div className="tt-modal-backdrop">
          <div className="tt-modal">
            <div className="tt-modal-header">
              <h2 className="tt-modal-title">Record Sale ({actor})</h2>
              <button
                type="button"
                onClick={() => setSaleModalOpen(false)}
                className="tt-modal-close"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleRecordSale} className="tt-form-stack">
              <div>
                <label className="tt-field-label">Product</label>
                <select
                  value={saleForm.itemId}
                  onChange={(e) => handleSelectSaleItem(e.target.value)}
                  className="tt-select"
                >
                  {inventory.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.brand} — {i.name} ({getItemTotalStock(i)} left)
                    </option>
                  ))}
                </select>
              </div>

              {selectedSaleItem?.category === 'Rubber' && (
                <div>
                  <label className="tt-field-label">Which Color?</label>
                  <div className="tt-color-picker-grid">
                    {RUBBER_COLORS.map((c) => {
                      const avail = Number(selectedSaleItem.colors?.[c.key]) || 0;
                      const active = saleForm.variant === c.key;
                      return (
                        <button
                          key={c.key}
                          type="button"
                          onClick={() => setSaleForm((f) => ({ ...f, variant: c.key }))}
                          className={`tt-color-pick-btn ${active ? 'active' : ''}`}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                            <span
                              className="tt-color-dot"
                              style={{ backgroundColor: COLOR_HEX[c.key] }}
                            />
                            {c.short}
                          </div>
                          <div style={{ fontSize: '0.68rem', color: '#6B6558', marginTop: '2px' }}>
                            ({avail})
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="tt-form-grid-3">
                <div>
                  <label className="tt-field-label">Qty Sold</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={saleForm.qty}
                    onChange={(e) => setSaleForm((f) => ({ ...f, qty: e.target.value }))}
                    className="tt-input"
                  />
                </div>
                <div>
                  <label className="tt-field-label">Sold Price ₹</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={saleForm.unitSellPrice}
                    onChange={(e) =>
                      setSaleForm((f) => ({ ...f, unitSellPrice: e.target.value }))
                    }
                    className="tt-input"
                  />
                </div>
                <div>
                  <label className="tt-field-label">Cost Price ₹</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={saleForm.unitCostPrice}
                    onChange={(e) =>
                      setSaleForm((f) => ({ ...f, unitCostPrice: e.target.value }))
                    }
                    className="tt-input"
                  />
                </div>
              </div>

              <div className="tt-form-grid-2">
                <div>
                  <label className="tt-field-label">Date &amp; Time</label>
                  <input
                    type="datetime-local"
                    value={saleForm.soldAt}
                    onChange={(e) => setSaleForm((f) => ({ ...f, soldAt: e.target.value }))}
                    className="tt-input"
                  />
                </div>
                <div>
                  <label className="tt-field-label">Where Sold</label>
                  <select
                    value={saleForm.channel}
                    onChange={(e) => setSaleForm((f) => ({ ...f, channel: e.target.value }))}
                    className="tt-select"
                  >
                    {SALES_CHANNELS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="tt-form-grid-2">
                <div>
                  <label className="tt-field-label">Buyer Name / Phone</label>
                  <input
                    type="text"
                    value={saleForm.buyerName}
                    onChange={(e) => setSaleForm((f) => ({ ...f, buyerName: e.target.value }))}
                    placeholder="Optional"
                    className="tt-input"
                  />
                </div>
                <div>
                  <label className="tt-field-label">Note</label>
                  <input
                    type="text"
                    value={saleForm.note}
                    onChange={(e) => setSaleForm((f) => ({ ...f, note: e.target.value }))}
                    placeholder="Optional note"
                    className="tt-input"
                  />
                </div>
              </div>

              {(() => {
                const q = Math.max(1, Number(saleForm.qty) || 1);
                const rev = q * (Number(saleForm.unitSellPrice) || 0);
                const cost = q * (Number(saleForm.unitCostPrice) || 0);
                const prof = rev - cost;
                return (
                  <div className="tt-profit-preview">
                    <span>
                      Sale: <strong>{formatInr(rev)}</strong> • Cost:{' '}
                      <strong>{formatInr(cost)}</strong>
                    </span>
                    <strong style={{ color: prof >= 0 ? '#1B8A4B' : '#B42318' }}>
                      Profit: {formatInr(prof)}
                    </strong>
                  </div>
                );
              })()}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '4px' }}>
                <button
                  type="button"
                  onClick={() => setSaleModalOpen(false)}
                  className="tt-btn"
                >
                  Cancel
                </button>
                <button type="submit" disabled={submittingSale} className="tt-btn tt-btn-green">
                  {submittingSale ? 'Saving…' : 'Confirm & Deduct Stock'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================== MODAL: ADD NEW PRODUCT ===================== */}
      {addModalOpen && (
        <div className="tt-modal-backdrop">
          <div className="tt-modal">
            <div className="tt-modal-header">
              <h2 className="tt-modal-title">Add New Product</h2>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="tt-modal-close"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleAddNewSku} className="tt-form-stack">
              <div className="tt-form-grid-2">
                <div>
                  <label className="tt-field-label">Type</label>
                  <select
                    value={newSkuForm.category}
                    onChange={(e) => setNewSkuForm((f) => ({ ...f, category: e.target.value }))}
                    className="tt-select"
                  >
                    <option value="Rubber">Rubber</option>
                    <option value="Blade">Blade</option>
                  </select>
                </div>
                <div>
                  <label className="tt-field-label">Brand</label>
                  <input
                    type="text"
                    required
                    value={newSkuForm.brand}
                    onChange={(e) => setNewSkuForm((f) => ({ ...f, brand: e.target.value }))}
                    className="tt-input"
                  />
                </div>
              </div>

              <div>
                <label className="tt-field-label">Product Name</label>
                <input
                  type="text"
                  required
                  value={newSkuForm.name}
                  onChange={(e) => setNewSkuForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. Dignics 05 or Viscaria FL"
                  className="tt-input"
                />
              </div>

              <div className="tt-form-grid-2">
                <div>
                  <label className="tt-field-label">Cost Price ₹</label>
                  <input
                    type="number"
                    min="0"
                    value={newSkuForm.costPrice}
                    onChange={(e) => setNewSkuForm((f) => ({ ...f, costPrice: e.target.value }))}
                    className="tt-input"
                  />
                </div>
                <div>
                  <label className="tt-field-label">Sell Price ₹</label>
                  <input
                    type="number"
                    min="0"
                    value={newSkuForm.sellPrice}
                    onChange={(e) => setNewSkuForm((f) => ({ ...f, sellPrice: e.target.value }))}
                    className="tt-input"
                  />
                </div>
              </div>

              {newSkuForm.category === 'Rubber' ? (
                <div>
                  <label className="tt-field-label">Initial Stock by Color</label>
                  <div className="tt-color-picker-grid">
                    {RUBBER_COLORS.map((c) => (
                      <div key={c.key} style={{ textAlign: 'center' }}>
                        <div style={{ fontSize: '0.68rem', color: '#6B6558', marginBottom: '4px' }}>
                          {c.label}
                        </div>
                        <input
                          type="number"
                          min="0"
                          value={newSkuForm[c.key]}
                          onChange={(e) =>
                            setNewSkuForm((f) => ({ ...f, [c.key]: e.target.value }))
                          }
                          className="tt-input"
                          style={{ padding: '7px 4px', textAlign: 'center' }}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div>
                  <label className="tt-field-label">Initial Qty</label>
                  <input
                    type="number"
                    min="0"
                    value={newSkuForm.qty}
                    onChange={(e) => setNewSkuForm((f) => ({ ...f, qty: e.target.value }))}
                    className="tt-input"
                  />
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '4px' }}>
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="tt-btn"
                >
                  Cancel
                </button>
                <button type="submit" disabled={submittingItem} className="tt-btn tt-btn-primary">
                  {submittingItem ? 'Adding…' : 'Add Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

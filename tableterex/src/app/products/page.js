'use client';

import { useState, useEffect, useRef, useCallback, useMemo, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import Navbar from '@/components/Navbar';
import { ALL_PRODUCTS } from '@/data/allProducts';
import WaterCanvas from '@/components/WaterCanvas';
import Footer from '@/components/Footer';
import AnimatedCartButton from '@/components/AnimatedCartButton';
import StoreDrawer from '@/components/StoreDrawer';
import { searchProducts } from '@/utils/productSearch';
import { inferMrpFromSale } from '@/utils/pricing';
import { WHATSAPP_PHONE } from '@/utils/whatsapp';
import {
  usePersistentCart,
  usePersistentWishlist,
  addProductToCart,
  openStoreDrawer,
  getCartItemKey,
} from '@/utils/storeStorage';
import './products.css';

/* ─── 4 Value Props for the Continuous Right-to-Left Marquee ─── */
const VALUE_PROPS = [
  {
    icon: (
      <svg className="nl-vp-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      </svg>
    ),
    title: '100% Genuine Gear',
    desc: 'Authorized Indian Distributors',
  },
  {
    icon: (
      <svg className="nl-vp-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <rect x="1" y="3" width="15" height="13" />
        <polygon points="16 8 20 8 23 11 23 16 16 16 8" />
        <circle cx="5.5" cy="18.5" r="2.5" />
        <circle cx="18.5" cy="18.5" r="2.5" />
      </svg>
    ),
    title: 'Free Pan-India Dispatch',
    desc: '₹0 insured express shipping',
  },
  {
    icon: (
      <svg className="nl-vp-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <polygon points="12 2 2 7 12 12 22 7 12 2" />
        <polyline points="2 17 12 22 22 17" />
        <polyline points="2 12 12 17 22 12" />
      </svg>
    ),
    title: 'Custom Assembly',
    desc: 'Pro rubber cutting & VOC-free gluing',
  },
  {
    icon: (
      <svg className="nl-vp-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
      </svg>
    ),
    title: 'Secure Payments',
    desc: 'UPI, Cards & Netbanking Verified',
  },
];

/* ─── 4 Secondary Guarantees for Continuous Marquee ─── */
const SECONDARY_TRUST = [
  {
    icon: (
      <svg className="nl-vp-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      </svg>
    ),
    title: 'Genuine Import',
    desc: 'Authorized Indian Stock',
  },
  {
    icon: (
      <svg className="nl-vp-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <polygon points="12 2 2 7 12 12 22 7 12 2" />
        <polyline points="2 17 12 22 22 17" />
        <polyline points="2 12 12 17 22 12" />
      </svg>
    ),
    title: 'Competition Grade',
    desc: 'ITTF Tournament Approved',
  },
  {
    icon: (
      <svg className="nl-vp-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        <polyline points="9 22 9 12 15 12 15 22" />
      </svg>
    ),
    title: 'Pro Craftsmanship',
    desc: 'Free Racket Assembly',
  },
  {
    icon: (
      <svg className="nl-vp-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
      </svg>
    ),
    title: 'Trusted by Pros',
    desc: '10,000+ players nationwide',
  },
];

/* ─── 5 Equipment Category Cards ─── */
const CATEGORIES = [
  {
    name: 'Rubbers',
    titleBold: 'Tournament',
    titleLight: 'Rubbers',
    theme: 'orange',
    img: '/images/categories/rubber.webp',
  },
  {
    name: 'Blades',
    titleBold: 'Pro Carbon',
    titleLight: 'Blades',
    theme: 'white',
    img: '/images/categories/blade.webp',
  },
  {
    name: 'Ready Bats',
    titleBold: 'Pre-Assembled',
    titleLight: 'Match Bats',
    theme: 'black',
    img: '/images/categories/racket.webp',
  },
  {
    name: 'Plastic Balls',
    titleBold: '3-Star ITTF',
    titleLight: 'Plastic Balls',
    theme: 'white',
    img: '/images/categories/balls.webp',
  },
  {
    name: 'Care & Glue',
    titleBold: 'VOC-Free Glue',
    titleLight: '& Care',
    theme: 'black',
    img: '/images/categories/glue.webp',
  },
];

/* ─── Price Tier Filter Options (Matches ShopByBudget Links) ─── */
const BUDGET_TIERS = [
  { key: 'under-2000', label: 'Under ₹2k', fullLabel: 'Under ₹2,000', min: 0, max: 1999 },
  { key: '2000-5000', label: '₹2k–₹5k', fullLabel: '₹2,000 – ₹5,000', min: 2000, max: 4999 },
  { key: '5000-10000', label: '₹5k–₹10k', fullLabel: '₹5,000 – ₹10,000', min: 5000, max: 9999 },
  { key: '10000-20000', label: '₹10k–₹20k', fullLabel: '₹10,000 – ₹20,000', min: 10000, max: 19999 },
  { key: '20000-plus', label: '₹20k+', fullLabel: '₹20,000+', min: 20000, max: null },
];

/* ─── Sort Options ─── */
const SORT_OPTIONS = [
  { value: 'featured', label: 'Featured' },
  { value: 'bestsellers', label: 'Bestsellers (Most Reviewed)' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'savings', label: 'Biggest Savings (₹)' },
];

/* ─── Play-Style Filter Options ─── */
const PLAY_STYLES = [
  { value: 'all', label: 'All Styles' },
  { value: 'offensive', label: 'Offensive / Loop' },
  { value: 'all-round', label: 'All-Round' },
  { value: 'defensive', label: 'Defensive / Pips' },
  { value: 'carbon', label: 'Carbon / ALC / ZLC' },
  { value: 'all-wood', label: 'All-Wood' },
];

/* ─── 4 Verified Customer Testimonials (Auto-Rotates in 1 Clean Card) ─── */
const REVIEWS = [
  {
    name: 'Coach Rajesh M.',
    initials: 'RM',
    badge: 'National Level Coach · Pune TT Academy',
    setup: 'Butterfly Dignics 09C + Timo Boll ALC',
    rating: 5,
    quote: '“Every rubber and blade arrived factory-sealed in mint condition. The Butterfly Dignics 09C and Timo Boll ALC pairing gave my state academy players extraordinary arc, explosive spin, and counter-drive control.”',
  },
  {
    name: 'Vikram S.',
    initials: 'VS',
    badge: 'Verified Tournament Player · Maharashtra State Ranking',
    setup: 'Nittaku Fastarc G-1 + Donic Waldner 909',
    rating: 5,
    quote: '“Authentic products directly from authorized importers. Nittaku Fastarc G-1 and Donic Waldner 909 are the real deal. Super fast dispatch, prompt WhatsApp tracking updates, and impeccable customer care.”',
  },
  {
    name: 'Ananya P.',
    initials: 'AP',
    badge: 'State Cadet Champion · All-India Junior Circuit',
    setup: 'Tibhar Evolution MX-P + Free Chack II Assembly',
    rating: 5,
    quote: '“The custom assembly was flawless — zero air bubbles, perfect edge-tape alignment, and genuine Free Chack II used. TableTrex is our entire team’s official go-to equipment store for tournament season.”',
  },
  {
    name: 'Devendra K.',
    initials: 'DK',
    badge: 'Club Captain · Mumbai Suburban TT League',
    setup: 'Stiga Pro Carbon Blade + Butterfly Rozena',
    rating: 5,
    quote: '“Getting genuine ITTF tournament-grade gear delivered in 48 hours with batch codes matching official distributor imports gives complete peace of mind. Hands down India’s finest table tennis catalog.”',
  },
];

/* ─── Iconic Brand Sub-Groups by Product Name / Series ─── */
const BRAND_SUBGROUPS = {
  Butterfly: [
    { label: 'Timo Boll', keywords: ['timo boll', 'timoboll', 'tb5'] },
    { label: 'Dignics', keywords: ['dignics'] },
    { label: 'Tenergy', keywords: ['tenergy'] },
    { label: 'Viscaria', keywords: ['viscaria'] },
    { label: 'Fan Zhendong', keywords: ['fan zhendong'] },
    { label: 'Innerforce & Harimoto', keywords: ['innerforce', 'innerforace', 'harimoto', 'franziska'] },
    { label: 'Primorac & Korbel', keywords: ['primorac', 'korbel', 'konglin'] },
    { label: 'Mizutani Jun', keywords: ['mizutani'] },
    { label: 'RDJ & Addoy Bats', keywords: ['rdj', 'addoy', 'wakaba', 'stayer', 'logo racket', 'outdoor racket'] },
    { label: 'Sriver & Flextra', keywords: ['sriver', 'flextra', 'tackiness', 'tackness', 'fient', 'super anti'] },
    { label: 'Rozena & Glayzer', keywords: ['rozena', 'glayzer', 'bryce', 'impartial', 'bugler', 'challenger', 'zyre'] },
    { label: 'Pro Carbon Blades', keywords: ['outerforce', 'outerfforce', 'sardius', 'hadraw', 'diode', 'divode', 'ovtcharov', 'tiago apolonia', 'zhang jike', 'lin yun-ju', 'revolida', 'freitas'] },
    { label: 'Balls & Care Gear', keywords: ['ball', 'chack', 'cleaner', 'protector', 'sheet', 'cure water', 'glue free'] },
  ],
  Nittaku: [
    { label: 'Acoustic Series', keywords: ['acoustic'] },
    { label: 'Fastarc Series', keywords: ['fastarc'] },
    { label: 'Hurricane Series', keywords: ['hurricane'] },
    { label: 'Violin Series', keywords: ['violin'] },
    { label: 'Genextion & Hammond', keywords: ['genextion', 'hammond'] },
    { label: 'Moristo Pips', keywords: ['moristo'] },
    { label: 'Flyatt & Septear', keywords: ['flyatt', 'magic carbon', 'septear'] },
    { label: '3-Star Premium Balls', keywords: ['3-star', '3 star', 'ball'] },
    { label: 'Accessories & Care', keywords: ['tape', 'protect'] },
  ],
  Donic: [
    { label: 'Waldner Series', keywords: ['waldner'] },
    { label: 'Bluestorm & Bluestar', keywords: ['bluestorm', 'bluestrorm', 'bluestar'] },
    { label: 'Bluegrip & Bluefire', keywords: ['bluegrip', 'blue fire'] },
    { label: 'Carbotec Carbon Bats', keywords: ['carbotec'] },
    { label: 'Acuda Series', keywords: ['acuda'] },
    { label: 'Baracuda Series', keywords: ['barracudda', 'baracuda'] },
    { label: 'Persson & Appelgren', keywords: ['persson', 'person', 'appelgreen', 'appelgren'] },
    { label: 'Coppa & Desto', keywords: ['coppa', 'desto', 'spike', 'piranja', 'sonex', 'vario', 'liga', 'twingo'] },
    { label: 'Original Carbon Blades', keywords: ['zhang jike', 'original', 'balsa', 'testra', 'anders lind', 'defplay', 'whiper'] },
    { label: 'Legend & Sensation Bats', keywords: ['legend', 'top team', 'sensation', 'young champ'] },
    { label: 'Balls, Cleaners & Care', keywords: ['schildkrot', '40+', '40 +', 'elite', 'clean', 'formula', 'tape'] },
  ],
  Tibhar: [
    { label: 'Hybrid Series', keywords: ['hybrid'] },
    { label: 'Evolution Series', keywords: ['evolution'] },
    { label: 'Lebrun Series', keywords: ['lebrun'] },
    { label: 'Samsonov Series', keywords: ['samsonov'] },
    { label: 'Grass & Speedy Soft', keywords: ['grass', 'speedy'] },
    { label: 'Quantum & Aurus', keywords: ['quantum', 'aurus', 'genius'] },
    { label: 'Gravity & Carbon Blades', keywords: ['gravity', 'carbon shot', 'velociti', 'kratos', 'cca', 'krypto', 'libra', 'champ', 'game'] },
    { label: 'Ready Match Bats', keywords: ['samsonov powergrip', 'xxx'] },
    { label: 'Balls & Table Tennis Care', keywords: ['pack of', 'clean', 'glue', 'cleaner', 'tape', 'spin', 'blade', 'ball', 'rolling pin'] },
  ],
  Looop: [
    { label: '3-Star H40+ Balls', keywords: ['3 star', '3-star'] },
    { label: '1-Star 40+ Balls', keywords: ['1 star', '1-star'] },
    { label: 'Ripple 9C Blade', keywords: ['ripple'] },
  ],
};

function BrandPillButton({
  brand,
  isSelected,
  hasActiveBrand,
  isOpen,
  activeSubGroup,
  onClick,
}) {
  const [isHovered, setIsHovered] = useState(false);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0, vx: 0, vy: 0 });
  const lastMouseRef = useRef({ x: 0, y: 0, t: 0 });

  const handleMouseEnter = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    lastMouseRef.current = { x, y, t: performance.now() };
    setMousePos({ x, y, vx: 0, vy: 0 });
    setIsHovered(true);
  };

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const now = performance.now();
    const dt = Math.max(1, now - lastMouseRef.current.t);
    const vx = ((x - lastMouseRef.current.x) / dt) * 16;
    const vy = ((y - lastMouseRef.current.y) / dt) * 16;
    lastMouseRef.current = { x, y, t: now };
    setMousePos({ x, y, vx, vy });
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
  };

  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={handleMouseEnter}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`nl-brand-pill ${isSelected ? 'active' : ''} ${hasActiveBrand && !isSelected ? 'inactive' : ''}`}
      aria-expanded={isOpen}
      aria-haspopup="true"
      id={`brand-btn-${brand.toLowerCase()}`}
    >
      <WaterCanvas isHovered={isHovered} mousePos={mousePos} />

      <span className="nl-brand-name">{brand}</span>
      {isSelected && activeSubGroup && (
        <span className="nl-brand-subtag">· {activeSubGroup}</span>
      )}
      <svg
        className={`nl-brand-chevron ${isOpen ? 'open' : ''}`}
        width="12"
        height="12"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
      >
        <polyline points="6 9 12 15 18 9" />
      </svg>
    </button>
  );
}

const CATEGORY_ALIASES = {
  blade: 'Blades',
  blades: 'Blades',
  rubber: 'Rubbers',
  rubbers: 'Rubbers',
  'ready-made': 'Ready Bats',
  'ready bats': 'Ready Bats',
  'ready+bats': 'Ready Bats',
  balls: 'Plastic Balls',
  'plastic balls': 'Plastic Balls',
  accessories: 'Care & Glue',
  'care & glue': 'Care & Glue',
};

const BRAND_ALIASES = {
  butterfly: 'Butterfly',
  donic: 'Donic',
  nittaku: 'Nittaku',
  tibhar: 'Tibhar',
  looop: 'Looop',
};

const STYLE_ALIASES = {
  all: 'all',
  offensive: 'offensive',
  loop: 'offensive',
  'all-round': 'all-round',
  allround: 'all-round',
  defensive: 'defensive',
  pips: 'defensive',
  carbon: 'carbon',
  alc: 'carbon',
  zlc: 'carbon',
  'all-wood': 'all-wood',
  allwood: 'all-wood',
};

const VALID_SORTS = new Set(['featured', 'bestsellers', 'price-asc', 'price-desc', 'savings']);

function normalizeCategoryParam(raw) {
  if (!raw) return null;
  return CATEGORY_ALIASES[raw.trim().toLowerCase()] || null;
}

function normalizeBrandParam(raw) {
  if (!raw) return null;
  return BRAND_ALIASES[raw.trim().toLowerCase()] || null;
}

function normalizeSortParam(raw) {
  if (!raw) return 'featured';
  const normalized = raw.trim().toLowerCase();
  return VALID_SORTS.has(normalized) ? normalized : 'featured';
}

function normalizeStyleParam(raw) {
  if (!raw) return 'all';
  return STYLE_ALIASES[raw.trim().toLowerCase()] || 'all';
}

function parseBudgetParam(raw) {
  if (!raw) return null;
  const normalized = String(raw).trim().toLowerCase();
  const preset = BUDGET_TIERS.find((t) => t.key === normalized);
  if (preset) {
    return {
      key: preset.key,
      label: preset.fullLabel,
      min: preset.min,
      max: preset.max,
    };
  }
  const num = Number(normalized);
  if (Number.isFinite(num) && num > 0) {
    return {
      key: String(num),
      label: `Under ₹${num.toLocaleString('en-IN')}`,
      min: 0,
      max: num,
    };
  }
  return null;
}

function isCarbonProduct(product) {
  const name = product?.name || '';
  const specs = product?.specs || '';
  return (
    /\b(carbon|alc|zlc|szlc|super zlc|arylate|innerforce|innerforace|outerforce|outerfforce|cnf|kevlar|hyper|carbotec|carbospeed|salc|super alc|caf|viscaria|mizutani|zhang jike|lin yun-ju|freitas|tiago|franziska|sardius|t5000|tamca|ultrasenso|black devil|carbonado|powercarbon|spirit)\b/i.test(
      name
    ) || /\b(carbon|alc|zlc)\b/i.test(specs)
  );
}

function matchesPlayStyle(product, style) {
  if (!style || style === 'all') return true;
  if (style === 'carbon') return isCarbonProduct(product);
  if (style === 'all-wood') return product?.category === 'Blades' && !isCarbonProduct(product);

  const text = `${product?.name || ''} ${product?.specs || ''} ${product?.desc || ''}`;
  if (style === 'offensive') {
    return /\b(off|off\+|off-|offensive|attack|fast|power|speed|loop|spin|tenergy|dignics|evolution|bluestorm|fastarc|hybrid|viscaria|timo|fan zhendong|harimoto|mizutani|rozena|glayzer|bluegrip|acuda|baracuda|barracudda)\b/i.test(
      text
    );
  }
  if (style === 'all-round') {
    return /\b(all|all\+|all-|allround|all-round|control|balanced|versatile|classic|korbel|primorac|allplay|appelgreen|appelgren|waldner|persson|person|sriver|flextra|coppa|desto|acoustic|violin)\b/i.test(
      text
    );
  }
  if (style === 'defensive') {
    return /\b(def|def\+|def-|defensive|defense|defence|chop|pips|pimples|long|anti|feint|fient|grass|moristo|spike|piranja|defplay|tackiness|tackness|diode|divode|chopper|impartial)\b/i.test(
      text
    );
  }
  return true;
}

function SearchParamsSync({ onSync }) {
  const searchParams = useSearchParams();
  const qParam = searchParams.get('q') || '';
  const catParam = searchParams.get('category');
  const brandParam = searchParams.get('brand');
  const budgetParam = searchParams.get('budget');
  const sortParam = searchParams.get('sort');
  const styleParam = searchParams.get('style');

  useEffect(() => {
    onSync({
      q: qParam,
      category: normalizeCategoryParam(catParam),
      brand: normalizeBrandParam(brandParam),
      budget: parseBudgetParam(budgetParam),
      sort: normalizeSortParam(sortParam),
      style: normalizeStyleParam(styleParam),
    });
  }, [qParam, catParam, brandParam, budgetParam, sortParam, styleParam, onSync]);

  return null;
}

export default function ProductsPage() {
  const [activeCategory, setActiveCategory] = useState(null);
  const [activeBrand, setActiveBrand] = useState(null);
  const [activeSubGroup, setActiveSubGroup] = useState(null);
  const [budgetFilter, setBudgetFilter] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('featured');
  const [playStyle, setPlayStyle] = useState('all');
  const [visibleCount, setVisibleCount] = useState(24);
  const [wishlist, setWishlist] = usePersistentWishlist();
  const [cart, setCart] = usePersistentCart();
  const [cartOpen, setCartOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState('bag');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [reviewIdx, setReviewIdx] = useState(0);
  const [openBrandDropdown, setOpenBrandDropdown] = useState(null);
  const hasSyncedUrlRef = useRef(false);

  const handleSearchParamsSync = useCallback(({ q, category, brand, budget, sort, style }) => {
    setSearchQuery((prev) => (prev === q ? prev : q));
    setActiveCategory((prev) => (prev === category ? prev : category));
    setActiveBrand((prev) => {
      if (prev !== brand) {
        setActiveSubGroup(null);
      }
      return prev === brand ? prev : brand;
    });
    setBudgetFilter((prev) => (prev?.key === budget?.key ? prev : budget));
    setSortBy((prev) => (prev === sort ? prev : sort));
    setPlayStyle((prev) => (prev === style ? prev : style));
    hasSyncedUrlRef.current = true;
  }, []);

  /* Sync active filter/search state back into URL cleanly via replaceState */
  useEffect(() => {
    if (!hasSyncedUrlRef.current || typeof window === 'undefined') return;
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    if (activeCategory) params.set('category', activeCategory);
    if (activeBrand) params.set('brand', activeBrand);
    if (budgetFilter?.key) params.set('budget', budgetFilter.key);
    if (sortBy && sortBy !== 'featured') params.set('sort', sortBy);
    if (playStyle && playStyle !== 'all') params.set('style', playStyle);

    const nextQuery = params.toString();
    const nextUrl = `${window.location.pathname}${nextQuery ? `?${nextQuery}` : ''}${window.location.hash || ''}`;
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash || ''}`;
    if (nextUrl !== currentUrl) {
      window.history.replaceState(null, '', nextUrl);
    }
  }, [searchQuery, activeCategory, activeBrand, budgetFilter, sortBy, playStyle]);

  /* Global StoreDrawer event listener (supports openStoreDrawer('cart' | 'bag' | 'wishlist')) */
  useEffect(() => {
    const handleOpenDrawer = (e) => {
      const requestedTab = e?.detail?.tab;
      setDrawerTab(requestedTab === 'wishlist' ? 'wishlist' : 'bag');
      setCartOpen(true);
    };
    window.addEventListener('tabletrex:open-drawer', handleOpenDrawer);
    return () => window.removeEventListener('tabletrex:open-drawer', handleOpenDrawer);
  }, []);

  /* Auto-rotate testimonial card continuously every 4 seconds */
  useEffect(() => {
    const interval = setInterval(() => {
      setReviewIdx((prev) => (prev + 1) % REVIEWS.length);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (!e.target.closest('.nl-brand-dropdown-wrapper')) {
        setOpenBrandDropdown(null);
      }
    };
    document.addEventListener('click', handleOutsideClick);
    return () => document.removeEventListener('click', handleOutsideClick);
  }, []);

  const resetAllFilters = useCallback(() => {
    setActiveCategory(null);
    setActiveBrand(null);
    setActiveSubGroup(null);
    setBudgetFilter(null);
    setOpenBrandDropdown(null);
    setSearchQuery('');
    setSortBy('featured');
    setPlayStyle('all');
    setVisibleCount(24);
  }, []);

  const toggleWishlist = (id, e) => {
    if (e) e.stopPropagation();
    setWishlist((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const addToCart = (product, e, immediateDrawer = false) => {
    if (e) e.stopPropagation();
    setCart((prev) => addProductToCart(prev, product, 1));
    if (immediateDrawer) {
      openStoreDrawer('bag');
    } else {
      setTimeout(() => {
        openStoreDrawer('bag');
      }, 1550);
    }
  };

  const updateCartQty = (itemKey, delta) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (getCartItemKey(item) === itemKey || item.id === itemKey) {
            const newQty = (Number(item.qty) || 1) + delta;
            return newQty > 0 ? { ...item, qty: newQty } : null;
          }
          return item;
        })
        .filter(Boolean)
    );
  };

  const cartCount = cart.reduce((sum, item) => sum + (Number(item.qty) || 1), 0);

  const filteredProducts = useMemo(() => {
    const baseList = searchQuery.trim()
      ? searchProducts(ALL_PRODUCTS, searchQuery)
      : ALL_PRODUCTS;

    const matched = baseList.filter((p) => {
      const matchCat = activeCategory ? p.category === activeCategory : true;
      const matchBrand = activeBrand ? p.brand === activeBrand : true;

      let matchSubGroup = true;
      if (activeBrand && activeSubGroup) {
        const groups = BRAND_SUBGROUPS[activeBrand] || [];
        const current = groups.find((g) => g.label === activeSubGroup);
        if (current) {
          matchSubGroup = current.keywords.some((k) =>
            p.name.toLowerCase().includes(k.toLowerCase())
          );
        }
      }

      const price = Number(p.numericPrice) || 0;
      const matchBudget = budgetFilter
        ? (budgetFilter.min != null ? price >= budgetFilter.min : true) &&
          (budgetFilter.max != null ? price <= budgetFilter.max : true)
        : true;

      const matchStyle = matchesPlayStyle(p, playStyle);

      return matchCat && matchBrand && matchSubGroup && matchBudget && matchStyle;
    });

    if (sortBy === 'featured') {
      return matched;
    }

    const sorted = [...matched];
    if (sortBy === 'bestsellers') {
      sorted.sort((a, b) => (Number(b.reviews) || 0) - (Number(a.reviews) || 0));
    } else if (sortBy === 'price-asc') {
      sorted.sort((a, b) => (Number(a.numericPrice) || 0) - (Number(b.numericPrice) || 0));
    } else if (sortBy === 'price-desc') {
      sorted.sort((a, b) => (Number(b.numericPrice) || 0) - (Number(a.numericPrice) || 0));
    } else if (sortBy === 'savings') {
      sorted.sort((a, b) => {
        const savA = inferMrpFromSale(a.numericPrice, a.mrpPrice) - (Number(a.numericPrice) || 0);
        const savB = inferMrpFromSale(b.numericPrice, b.mrpPrice) - (Number(b.numericPrice) || 0);
        return savB - savA;
      });
    }
    return sorted;
  }, [activeCategory, activeBrand, activeSubGroup, budgetFilter, searchQuery, playStyle, sortBy]);

  const displayedProducts = filteredProducts.slice(0, visibleCount);

  const hasAnyFilter = Boolean(
    activeCategory ||
      activeBrand ||
      activeSubGroup ||
      budgetFilter ||
      searchQuery.trim() ||
      playStyle !== 'all' ||
      sortBy !== 'featured'
  );

  const activeStyleLabel = PLAY_STYLES.find((s) => s.value === playStyle)?.label;
  const activeSortLabel = SORT_OPTIONS.find((s) => s.value === sortBy)?.label;

  const emptyQueryLabel =
    searchQuery.trim() || activeSubGroup || activeBrand || activeCategory || 'table tennis gear';
  const emptyWhatsAppUrl = `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(
    `Hi TableTrex! I'm looking for "${emptyQueryLabel}" on tabletrex.in. Can you help me check stock or recommend an alternative?`
  )}`;

  return (
    <div className="nl-page-container">
      <Suspense fallback={null}>
        <SearchParamsSync onSync={handleSearchParamsSync} />
      </Suspense>

      {/* ── 2. UNIFIED STORE NAVBAR ── */}
      <Navbar
        rightActions={
          <>
            <button
              className="nav-action-btn"
              aria-label="Wishlist"
              onClick={() => openStoreDrawer('wishlist')}
              title="Saved Wishlist"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
              <span className="nav-action-label">WISHLIST</span>
              {wishlist.length > 0 && <span className="nav-action-badge">{wishlist.length}</span>}
            </button>

            <button
              className="nav-action-btn"
              onClick={() => openStoreDrawer('bag')}
              aria-label="Shopping Cart"
              title="View Shopping Bag"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <path d="M16 10a4 4 0 0 1-8 0" />
              </svg>
              <span className="nav-action-label">CART</span>
              {cartCount > 0 && <span className="nav-action-badge">{cartCount}</span>}
            </button>
          </>
        }
      />

      {/* ── 3. HERO SHOWCASE SECTION ── */}
      <section className="hero" id="hero">
        <div className="hero-bg">
          <img
            src="/images/hero-action.webp"
            alt="Table tennis pro player in action"
            fetchPriority="high"
          />
          <div className="hero-bg-overlay" />
        </div>

        <div className="hero-content">
          <span className="hero-eyebrow text-label">
            OFFICIAL STORE &nbsp;•&nbsp; INDIA&apos;S PREMIUM TABLE TENNIS CATALOG
          </span>

          <h1 className="hero-headline-wrap" style={{ marginTop: 0, fontWeight: 'inherit' }}>
            <span className="hero-line-1 text-display">PLAY BEYOND</span>
            <span className="hero-line-2 text-display hero-accent">LIMITS</span>
          </h1>

          <div className="hero-text-badge">
            WHOLESALE PRICES · RETAIL QUANTITIES
          </div>

          <p className="hero-tagline">
            Shop table tennis rackets and performance-focused rubber from fresh weekly batches. Build your setup around the way you play.
          </p>

          <div className="hero-cta-group">
            <a href="#categories" className="btn-primary" id="hero-btn-rackets">SHOP BY CATEGORY</a>
            <a href="#bestsellers" className="btn-outline" id="hero-btn-rubber">VIEW ALL PRODUCTS</a>
          </div>
        </div>

        <div className="hero-scroll-hint" aria-hidden="true">
          <div className="hero-scroll-line" />
          <span>SCROLL</span>
        </div>
      </section>

      {/* ── 4. VALUE PROPS / TRUST BAR ── */}
      <section className="nl-value-props" aria-label="Store Guarantees">
        <div className="nl-vp-marquee">
          <div className="nl-vp-track">
            {[0, 1, 2, 3].map((copyIndex) => (
              <div key={copyIndex} className="nl-vp-group" aria-hidden={copyIndex > 0 ? 'true' : undefined}>
                {VALUE_PROPS.map((vp, i) => (
                  <div key={i} className="nl-vp-item">
                    {vp.icon}
                    <div>
                      <div className="nl-vp-title">{vp.title}</div>
                      <div className="nl-vp-desc">{vp.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── 5. SHOP BY CATEGORY ── */}
      <section className="nl-categories-section" id="categories">
        <div className="nl-section-header">
          <div>
            <span className="nl-mono-label">EQUIPMENT CATEGORIES</span>
            <h2 className="nl-section-title nl-serif">Find Equipment for Every Style</h2>
          </div>
          {hasAnyFilter ? (
            <button
              type="button"
              className="nl-view-all-link"
              style={{ background: 'none', border: 'none', cursor: 'pointer' }}
              onClick={resetAllFilters}
            >
              Clear Filter {activeCategory ? `(${activeCategory})` : ''} ✕
            </button>
          ) : (
            <a href="#bestsellers" className="nl-view-all-link">
              View all →
            </a>
          )}
        </div>

        <div className="nl-categories-grid">
          {CATEGORIES.map((cat) => {
            const isSelected = activeCategory === cat.name;
            return (
              <button
                key={cat.name}
                type="button"
                className={`nl-cat-feature-card nl-theme-${cat.theme}${isSelected ? ' is-selected' : ''}`}
                onClick={() => {
                  const nextCat = isSelected ? null : cat.name;
                  setActiveCategory(nextCat);
                  setVisibleCount(24);
                  const el = document.getElementById('bestsellers');
                  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
              >
                <div className="nl-cat-content">
                  <div className="nl-cat-titles">
                    <span className="nl-cat-title-bold">{cat.titleBold}</span>
                    <span className="nl-cat-title-light">{cat.titleLight}</span>
                  </div>
                </div>

                <div className="nl-cat-img-wrapper">
                  <img src={cat.img} alt={cat.name} className="nl-cat-hero-img" loading="lazy" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* ── 7. BESTSELLERS / PRODUCT CATALOG GRID ── */}
      <section className="nl-bestsellers-section" id="bestsellers">
        <div className="nl-section-header" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '18px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '16px' }}>
            <div>
              <span className="nl-mono-label">
                {activeSubGroup
                  ? `${activeBrand?.toUpperCase()} · ${activeSubGroup.toUpperCase()}`
                  : activeBrand
                  ? `BRAND: ${activeBrand.toUpperCase()}`
                  : activeCategory
                  ? `CATEGORY: ${activeCategory.toUpperCase()}`
                  : 'OFFICIAL MANUFACTURER CATALOG'}
              </span>
              <h2 className="nl-section-title nl-serif">
                {activeSubGroup
                  ? `${activeBrand} ${activeSubGroup}`
                  : activeBrand
                  ? `${activeBrand} Collection`
                  : activeCategory
                  ? `${activeCategory} Collection`
                  : `All ${ALL_PRODUCTS.length} Competition Equipment Items`}
              </h2>
              <p style={{ margin: '6px 0 0', fontSize: '0.82rem', color: 'rgba(17, 17, 16, 0.65)', fontFamily: 'var(--font-mono)' }}>
                Showing {displayedProducts.length} of {filteredProducts.length} products
                {activeBrand ? ` in ${activeBrand}` : ' from Butterfly, Nittaku, Donic, Tibhar & Looop'}
                {activeSubGroup ? ` (${activeSubGroup})` : ''}
                {budgetFilter ? ` · ${budgetFilter.label}` : ''}
                {playStyle !== 'all' && activeStyleLabel ? ` · ${activeStyleLabel}` : ''}
              </p>
            </div>

            {/* Search + Sort Toolbar */}
            <div className="nl-search-sort-bar">
              <div className="nl-catalog-search-wrap">
                <input
                  type="text"
                  placeholder="Search by name, spec or brand..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setVisibleCount(24);
                  }}
                  autoComplete="off"
                  suppressHydrationWarning
                  aria-label="Search catalog"
                  className="nl-catalog-search-input"
                />
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', opacity: 0.5 }}
                >
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Clear search text"
                    onClick={() => {
                      setSearchQuery('');
                      setVisibleCount(24);
                    }}
                    className="nl-catalog-search-clear"
                  >
                    ✕
                  </button>
                )}
              </div>

              <label className="nl-sort-wrap">
                <span className="nl-sort-label">SORT</span>
                <select
                  aria-label="Sort products"
                  value={sortBy}
                  onChange={(e) => {
                    setSortBy(e.target.value);
                    setVisibleCount(24);
                  }}
                  className="nl-sort-select"
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          {/* Brand Filter Buttons with Name-based Sub-Groups (Click active pill to toggle OFF) */}
          <div className="nl-brand-pills-bar">
            {['Butterfly', 'Nittaku', 'Donic', 'Tibhar', 'Looop'].map((b) => {
              const isSelected = activeBrand === b;
              const isOpen = openBrandDropdown === b;
              const hasActiveBrand = activeBrand !== null;
              const brandProducts = ALL_PRODUCTS.filter((p) => p.brand === b);
              const brandGroups = BRAND_SUBGROUPS[b] || [];

              return (
                <div key={b} className="nl-brand-dropdown-wrapper">
                  <BrandPillButton
                    brand={b}
                    isSelected={isSelected}
                    hasActiveBrand={hasActiveBrand}
                    isOpen={isOpen}
                    activeSubGroup={activeSubGroup}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (isSelected) {
                        setActiveBrand(null);
                        setActiveSubGroup(null);
                        setOpenBrandDropdown(null);
                        setVisibleCount(24);
                      } else {
                        setActiveBrand(b);
                        setActiveSubGroup(null);
                        setOpenBrandDropdown(b);
                        setVisibleCount(24);
                      }
                    }}
                  />

                  {isOpen && (
                    <div
                      className={`nl-brand-dropdown-menu ${b === 'Tibhar' || b === 'Looop' ? 'align-right' : ''}`}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="nl-bdd-cats">
                        <button
                          type="button"
                          className={`nl-bdd-cat-btn ${isSelected && !activeSubGroup ? 'active' : ''}`}
                          onClick={() => {
                            setActiveBrand(b);
                            setActiveSubGroup(null);
                            setVisibleCount(24);
                            setOpenBrandDropdown(null);
                          }}
                        >
                          <span>All {b} Gear</span>
                          <span className="nl-bdd-cat-count">{brandProducts.length}</span>
                        </button>
                        {brandGroups.map((g) => {
                          const isGroupActive = isSelected && activeSubGroup === g.label;
                          const gCount = brandProducts.filter((p) =>
                            g.keywords.some((k) => p.name.toLowerCase().includes(k.toLowerCase()))
                          ).length;

                          return (
                            <button
                              key={g.label}
                              type="button"
                              className={`nl-bdd-cat-btn ${isGroupActive ? 'active' : ''}`}
                              onClick={() => {
                                setActiveBrand(b);
                                setActiveSubGroup(g.label);
                                setVisibleCount(24);
                                setOpenBrandDropdown(null);
                              }}
                            >
                              <span>{g.label}</span>
                              <span className="nl-bdd-cat-count">{gCount}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Price Tier & Play-Style Filter Rows */}
          <div className="nl-secondary-filters-stack">
            <div className="nl-filter-pills-row" role="group" aria-label="Filter by price tier">
              <span className="nl-filter-row-label">PRICE TIER:</span>
              <button
                type="button"
                className={`nl-filter-chip ${!budgetFilter ? 'active' : ''}`}
                onClick={() => {
                  setBudgetFilter(null);
                  setVisibleCount(24);
                }}
              >
                All Prices
              </button>
              {BUDGET_TIERS.map((tier) => {
                const isActive = budgetFilter?.key === tier.key;
                return (
                  <button
                    key={tier.key}
                    type="button"
                    className={`nl-filter-chip ${isActive ? 'active' : ''}`}
                    onClick={() => {
                      setBudgetFilter(
                        isActive
                          ? null
                          : { key: tier.key, label: tier.fullLabel, min: tier.min, max: tier.max }
                      );
                      setVisibleCount(24);
                    }}
                  >
                    {tier.label}
                  </button>
                );
              })}
            </div>

            <div className="nl-filter-pills-row" role="group" aria-label="Filter by play style">
              <span className="nl-filter-row-label">PLAY STYLE:</span>
              {PLAY_STYLES.map((style) => {
                const isActive = playStyle === style.value;
                return (
                  <button
                    key={style.value}
                    type="button"
                    className={`nl-filter-chip ${isActive ? 'active' : ''}`}
                    onClick={() => {
                      setPlayStyle(isActive && style.value !== 'all' ? 'all' : style.value);
                      setVisibleCount(24);
                    }}
                  >
                    {style.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Removable Active Filter Chips */}
          {hasAnyFilter && (
            <div className="nl-active-chips-row" aria-label="Active filters">
              {searchQuery.trim() && (
                <button
                  type="button"
                  className="nl-active-chip"
                  onClick={() => {
                    setSearchQuery('');
                    setVisibleCount(24);
                  }}
                >
                  Clear Search &ldquo;{searchQuery.trim()}&rdquo; ✕
                </button>
              )}
              {activeCategory && (
                <button
                  type="button"
                  className="nl-active-chip"
                  onClick={() => {
                    setActiveCategory(null);
                    setVisibleCount(24);
                  }}
                >
                  Category: {activeCategory} ✕
                </button>
              )}
              {activeBrand && (
                <button
                  type="button"
                  className="nl-active-chip"
                  onClick={() => {
                    setActiveBrand(null);
                    setActiveSubGroup(null);
                    setVisibleCount(24);
                  }}
                >
                  Brand: {activeBrand} ✕
                </button>
              )}
              {activeSubGroup && (
                <button
                  type="button"
                  className="nl-active-chip"
                  onClick={() => {
                    setActiveSubGroup(null);
                    setVisibleCount(24);
                  }}
                >
                  Series: {activeSubGroup} ✕
                </button>
              )}
              {budgetFilter && (
                <button
                  type="button"
                  className="nl-active-chip"
                  onClick={() => {
                    setBudgetFilter(null);
                    setVisibleCount(24);
                  }}
                >
                  Clear Budget ({budgetFilter.label}) ✕
                </button>
              )}
              {playStyle !== 'all' && activeStyleLabel && (
                <button
                  type="button"
                  className="nl-active-chip"
                  onClick={() => {
                    setPlayStyle('all');
                    setVisibleCount(24);
                  }}
                >
                  Style: {activeStyleLabel} ✕
                </button>
              )}
              {sortBy !== 'featured' && activeSortLabel && (
                <button
                  type="button"
                  className="nl-active-chip"
                  onClick={() => {
                    setSortBy('featured');
                    setVisibleCount(24);
                  }}
                >
                  Sort: {activeSortLabel} ✕
                </button>
              )}
              <button
                type="button"
                className="nl-reset-filters-btn"
                onClick={resetAllFilters}
              >
                Reset All Filters ✕
              </button>
            </div>
          )}
        </div>

        {displayedProducts.length === 0 ? (
          <div className="nl-empty-catalog-state">
            <h3 style={{ fontSize: '1.25rem', fontFamily: 'var(--font-serif)', marginBottom: '8px' }}>
              No products match your criteria
            </h3>
            <p style={{ fontSize: '0.86rem', color: 'rgba(17, 17, 16, 0.68)', marginBottom: '20px', maxWidth: '520px', marginInline: 'auto' }}>
              Try adjusting your search terms, price tier, or clearing selected brand and category filters — or message our pro desk directly on WhatsApp.
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap' }}>
              <a
                href={emptyWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="nl-empty-wa-btn"
              >
                Ask on WhatsApp for &ldquo;{searchQuery.trim() || emptyQueryLabel}&rdquo; →
              </a>
              <button
                type="button"
                className="nl-btn-secondary"
                onClick={resetAllFilters}
              >
                Clear All Filters
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="nl-products-grid">
              {displayedProducts.map((prod) => {
                const isFav = wishlist.includes(prod.id);
                const inCart = cart.some((item) => item.id === prod.id);
                const unitPrice = Number(prod.numericPrice) || 0;
                const unitMrp = inferMrpFromSale(unitPrice, prod.mrpPrice);
                const savingsAmount = Math.max(0, unitMrp - unitPrice);
                const displayPrice =
                  typeof prod.price === 'string'
                    ? prod.price.replace(/\.00$/, '')
                    : `₹${unitPrice.toLocaleString('en-IN')}`;
                const displayMrp =
                  typeof prod.mrp === 'string'
                    ? prod.mrp.replace(/\.00$/, '')
                    : unitMrp > unitPrice
                    ? `₹${unitMrp.toLocaleString('en-IN')}`
                    : '';
                const discountPct = prod.discountPercent || 47;
                const ratingVal = Number(prod.rating) || 5;
                const reviewsCount = Number(prod.reviews) || 0;
                const isBestseller = reviewsCount >= 120;

                return (
                  <Link
                    key={prod.id}
                    href={`/products/${prod.id}`}
                    className="nl-product-card"
                    style={{ textDecoration: 'none', color: 'inherit' }}
                  >
                    <img
                      src={prod.image}
                      alt={prod.name}
                      className="nl-product-card-bg"
                      loading="lazy"
                    />

                    <div className="nl-product-card-overlay" />

                    {/* Top-Left Fulfillment / Bestseller Badge */}
                    <span className={`nl-card-top-badge ${isBestseller ? 'is-bestseller' : ''}`}>
                      {isBestseller ? 'Bestseller' : 'Ships 24h'}
                    </span>

                    {/* Top-Right Quick View + Wishlist */}
                    <div className="nl-card-top-actions">
                      <button
                        type="button"
                        className="nl-card-quickview-btn"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setSelectedProduct(prod);
                        }}
                        aria-label={`Quick view ${prod.name}`}
                        title="Quick View"
                      >
                        <svg
                          width="17"
                          height="17"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="#ffffff"
                          strokeWidth="1.9"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                          <circle cx="12" cy="12" r="3" />
                        </svg>
                      </button>

                      <button
                        type="button"
                        className={`nl-card-heart-btn${isFav ? ' active' : ''}`}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          toggleWishlist(prod.id, e);
                        }}
                        aria-label={isFav ? 'Remove from Wishlist' : 'Save to Wishlist'}
                      >
                        <svg
                          width="18"
                          height="18"
                          viewBox="0 0 24 24"
                          fill={isFav ? '#ff3b30' : 'none'}
                          stroke={isFav ? '#ff3b30' : '#ffffff'}
                          strokeWidth="1.9"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                        </svg>
                      </button>
                    </div>

                    {/* Bottom Info & Cart Action */}
                    <div className="nl-card-bottom">
                      <div className="nl-card-text">
                        <div className="nl-card-rating">
                          ★ {ratingVal}.0 <span>({reviewsCount})</span>
                        </div>
                        <h3 className="nl-card-title">{prod.name}</h3>
                        <div className="nl-card-subtitle">{prod.brand}</div>
                        <div className="nl-card-price-row">
                          <div className="nl-card-price">{displayPrice}</div>
                          {displayMrp && <span className="nl-card-mrp">{displayMrp}</span>}
                          <span className="nl-card-off-badge">{discountPct}% OFF</span>
                          {savingsAmount > 0 && (
                            <span className="nl-card-save-badge">
                              Save ₹{savingsAmount.toLocaleString('en-IN')}
                            </span>
                          )}
                        </div>
                      </div>

                      <AnimatedCartButton
                        onAddToCart={(e) => addToCart(prod, e)}
                        inCart={inCart}
                        ariaLabel={`Add ${prod.name} to cart`}
                        id={`nl-add-cart-${prod.id}`}
                      />
                    </div>
                  </Link>
                );
              })}
            </div>

            {visibleCount < filteredProducts.length && (
              <div style={{ textAlign: 'center', marginTop: '48px' }}>
                <button
                  type="button"
                  className="nl-btn-secondary"
                  onClick={() => setVisibleCount((prev) => prev + 24)}
                  style={{
                    padding: '16px 40px',
                    fontSize: '0.82rem',
                    fontFamily: 'var(--font-mono)',
                    fontWeight: 700,
                    letterSpacing: '0.08em',
                    cursor: 'pointer',
                  }}
                >
                  LOAD MORE PRODUCTS ({filteredProducts.length - visibleCount} REMAINING) ↓
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {/* ── 8. BRAND HERITAGE & QUALITY GUARANTEE ── */}
      <section className="nl-story-section" id="story">
        <div className="nl-story-grid">
          <div className="nl-story-img-card">
            <img
              src="/images/hero-athlete.webp"
              alt="Professional Table Tennis Athlete"
              className="nl-story-img"
              loading="lazy"
            />
          </div>

          <div className="nl-story-center-card">
            <span className="nl-mono-label">AUTHENTIC TOURNAMENT EQUIPMENT</span>
            <h2 className="nl-story-title nl-serif">
              Engineered for
              <br />
              Championship Play
            </h2>
            <p className="nl-story-desc">
              Every rubber sheet, blade ply, and competition table in our inventory is sourced directly from authorized Indian distribution channels of Butterfly, Nittaku, Donic, and Tibhar.
            </p>
            <div>
              <a href="#bestsellers" className="nl-btn-primary">
                VIEW CATALOG →
              </a>
            </div>
          </div>

          <div className="nl-story-dark-card">
            <div className="nl-story-dark-overlay" />
            <div className="nl-story-dark-content">
              <h3 className="nl-story-dark-title">
                TableTrex
                <br />
                Pro Quality Guarantee
              </h3>

              <ul className="nl-pillars-list">
                <li className="nl-pillar-item">
                  <svg className="nl-pillar-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="9 12 11 14 15 10" />
                  </svg>
                  <span>100% Factory Sealed Batches</span>
                </li>
                <li className="nl-pillar-item">
                  <svg className="nl-pillar-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="9 12 11 14 15 10" />
                  </svg>
                  <span>Official ITTF Approved Stamps</span>
                </li>
                <li className="nl-pillar-item">
                  <svg className="nl-pillar-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="9 12 11 14 15 10" />
                  </svg>
                  <span>Laser-Checked Blade Weight</span>
                </li>
                <li className="nl-pillar-item">
                  <svg className="nl-pillar-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="9 12 11 14 15 10" />
                  </svg>
                  <span>Free Professional Assembly</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ── 9. SECONDARY TRUST MARQUEE ── */}
      <section className="nl-secondary-trust" aria-label="Secondary Guarantees">
        <div className="nl-vp-marquee">
          <div className="nl-vp-track">
            {[0, 1, 2, 3].map((copyIndex) => (
              <div key={copyIndex} className="nl-vp-group" aria-hidden={copyIndex > 0 ? 'true' : undefined}>
                {SECONDARY_TRUST.map((item, i) => (
                  <div key={i} className="nl-vp-item">
                    {item.icon}
                    <div>
                      <div className="nl-vp-title">{item.title}</div>
                      <div className="nl-vp-desc">{item.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── 10. SINGLE CLEAN AUTO-ROTATING TESTIMONIAL CARD ── */}
      <section className="nl-reviews-section" id="reviews">
        <div className="nl-reviews-header">
          <span className="nl-mono-label">VERIFIED COMMUNITY REVIEWS</span>
          <h2 className="nl-section-title nl-serif">Trusted by Players & Academies</h2>
        </div>

        <div className="nl-single-review-card">
          <div key={reviewIdx} className="nl-single-review-body">
            <div className="nl-single-review-top">
              <div className="nl-single-rating-wrap">
                <div className="nl-single-stars" aria-label="5 out of 5 stars">
                  ★★★★★
                </div>
                <span className="nl-single-verified-pill">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  VERIFIED PURCHASE
                </span>
              </div>
              <div className="nl-single-quote-mark" aria-hidden="true">
                “
              </div>
            </div>

            <p className="nl-single-quote-text">
              {REVIEWS[reviewIdx].quote}
            </p>

            <div className="nl-single-author-row">
              <div className="nl-single-author-profile">
                <div className="nl-single-avatar-box">
                  <div className="nl-single-avatar-initials" aria-hidden="true">
                    {REVIEWS[reviewIdx].initials}
                  </div>
                  <span className="nl-single-avatar-check" title="Verified Customer">✓</span>
                </div>
                <div>
                  <h4 className="nl-single-author-name">{REVIEWS[reviewIdx].name}</h4>
                  <span className="nl-single-author-role">{REVIEWS[reviewIdx].badge}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="nl-single-card-footer">
            <div className="nl-single-dots">
              {REVIEWS.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  className={`nl-single-dot${i === reviewIdx ? ' active' : ''}`}
                  onClick={() => setReviewIdx(i)}
                  aria-label={`Show testimonial ${i + 1}`}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── 13. GLOBAL DARK FOOTER ── */}
      <Footer />

      {/* ── 14. QUICK VIEW MODAL ── */}
      {selectedProduct && (
        <div className="nl-modal-backdrop" onClick={() => setSelectedProduct(null)}>
          <div className="nl-modal-card" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="nl-modal-close"
              onClick={() => setSelectedProduct(null)}
              aria-label="Close modal"
            >
              ✕
            </button>

            <div className="nl-modal-img-wrap">
              <img
                src={selectedProduct.image}
                alt={selectedProduct.name}
                className="nl-modal-img"
              />
            </div>

            <div className="nl-modal-body">
              <span className="nl-mono-label" style={{ color: 'var(--orange)' }}>
                {selectedProduct.brand} · {selectedProduct.category}
              </span>
              <h2 className="nl-modal-title nl-serif">{selectedProduct.name}</h2>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px', flexWrap: 'wrap' }}>
                <div className="nl-modal-price" style={{ fontSize: '1.35rem', fontWeight: 800 }}>
                  {selectedProduct.price}
                </div>
                {(() => {
                  const unitPrice = Number(selectedProduct.numericPrice) || 0;
                  const mrpPrice = inferMrpFromSale(unitPrice, selectedProduct.mrpPrice);
                  const savings = Math.max(0, mrpPrice - unitPrice);
                  return savings > 0 ? (
                    <>
                      <span style={{ fontSize: '0.85rem', textDecoration: 'line-through', opacity: 0.5 }}>
                        ₹{mrpPrice.toLocaleString('en-IN')}
                      </span>
                      <span className="nl-card-save-badge">
                        Save ₹{savings.toLocaleString('en-IN')}
                      </span>
                    </>
                  ) : null;
                })()}
              </div>

              <div className="nl-product-rating" style={{ marginBottom: '4px' }}>
                <span className="nl-stars" style={{ color: 'var(--orange)' }}>
                  {'★'.repeat(Number(selectedProduct.rating) || 5)}
                </span>{' '}
                <span className="nl-reviews-count" style={{ fontSize: '0.8rem', opacity: 0.75 }}>
                  {Number(selectedProduct.rating) || 5}.0 ({selectedProduct.reviews} verified reviews)
                </span>
              </div>

              <p className="nl-modal-desc" style={{ fontSize: '0.85rem', lineHeight: 1.55, opacity: 0.8 }}>
                {selectedProduct.desc}
              </p>

              <div className="nl-modal-specs" style={{ display: 'grid', gap: '6px', fontSize: '0.78rem' }}>
                <div className="nl-spec-row">
                  <span className="nl-spec-k" style={{ fontWeight: 700 }}>Specifications: </span>
                  <span className="nl-spec-v">{selectedProduct.specs}</span>
                </div>
                <div className="nl-spec-row">
                  <span className="nl-spec-k" style={{ fontWeight: 700 }}>Material / Build: </span>
                  <span className="nl-spec-v">{selectedProduct.material}</span>
                </div>
                <div className="nl-spec-row">
                  <span className="nl-spec-k" style={{ fontWeight: 700 }}>Origin: </span>
                  <span className="nl-spec-v">{selectedProduct.origin}</span>
                </div>
              </div>

              <div className="nl-modal-actions" style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '8px' }}>
                <button
                  type="button"
                  className="nl-btn-primary"
                  style={{ width: '100%' }}
                  onClick={() => {
                    addToCart(selectedProduct, null, true);
                    setSelectedProduct(null);
                  }}
                >
                  ADD TO BAG ({selectedProduct.price})
                </button>
                <Link
                  href={`/products/${selectedProduct.id}`}
                  className="nl-btn-secondary"
                  style={{ width: '100%', textAlign: 'center' }}
                  onClick={() => setSelectedProduct(null)}
                >
                  VIEW FULL SPECS & OPTIONS →
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── 15. PREMIUM SLIDE-OUT BAG & WISHLIST DRAWER ── */}
      <StoreDrawer
        open={cartOpen}
        activeTab={drawerTab}
        onTabChange={setDrawerTab}
        onClose={() => setCartOpen(false)}
        cart={cart}
        wishlistIds={wishlist}
        onUpdateQty={updateCartQty}
        onRemoveFromCart={(itemKey) =>
          setCart((prev) =>
            prev.filter((item) => getCartItemKey(item) !== itemKey && item.id !== itemKey)
          )
        }
        onClearCart={() => setCart([])}
        onAddToCart={addToCart}
        onToggleWishlist={toggleWishlist}
      />
    </div>
  );
}

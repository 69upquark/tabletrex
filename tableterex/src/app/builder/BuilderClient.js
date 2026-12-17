'use client';

import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import {
  HANDLE_GRIPS,
  PRO_COMBOS,
  QUIZ_OPTIONS,
  getProductById,
  getSelectableBlades,
  getSelectableRubbers,
  getCareAddons,
  estimateSetupStats,
  recommendSetup,
  buildCartItemsFromSetup,
  getBuilderWhatsAppUrl,
} from '@/data/combos';
import {
  getRubberThicknessOptions,
  getRubberColorOptions,
  getBladeGripOptions,
} from '@/utils/productOptions';
import { calcDiscountPercent, formatINR, inferMrpFromSale } from '@/utils/pricing';
import {
  addProductToCart,
  openStoreDrawer,
  usePersistentCart,
} from '@/utils/storeStorage';
import { captureAttribution, getAttribution, trackEvent } from '@/utils/analytics';

const BRANDS = ['ALL', 'Butterfly', 'Nittaku', 'Donic', 'Tibhar'];

const QUIZ_BUDGETS = [
  { id: 'under-5k', label: 'Under ₹5,000', sub: 'Club starter & high-value 5-ply builds' },
  { id: '5k-10k', label: '₹5,000 – ₹10,000', sub: 'Intermediate spin & Japanese tensor progression' },
  { id: '10k-18k', label: '₹10,000 – ₹18,000', sub: 'Carbon & tournament-grade performers' },
  { id: 'pro-unlimited', label: 'Pro Unlimited ₹18k+', sub: 'World Tour ALC/ZLC & Dignics/Tenergy' },
];

const QUIZ_LEVELS = [
  { id: 'beginner', label: 'Beginner', sub: 'Building clean fundamentals & ball touch' },
  { id: 'intermediate', label: 'Intermediate', sub: 'Consistent topspin loops & rally speed' },
  { id: 'tournament', label: 'Club / Tournament', sub: 'Ranked league, academy & state competition' },
];

const QUIZ_STYLES = [
  { id: 'spin-loop', label: 'Spin & Loop', sub: 'Heavy topspin arc, tacky grip & serve spin' },
  { id: 'fast-attack', label: 'Fast Carbon Attack', sub: 'Explosive third-ball kills & flat drives' },
  { id: 'all-round', label: 'All-Round Control', sub: 'Balanced placement, blocking & rally touch' },
  { id: 'defensive-pips', label: 'Defensive / Long Pips', sub: 'Chopping control, reversal & spin variation' },
];

const QUIZ_THICKNESSES = [
  { id: '1.9mm', label: '1.9mm', sub: 'Extra dwell time & placement control' },
  { id: '2.1mm', label: '2.1mm', sub: 'Balanced tournament speed & spin arc' },
  { id: 'Max', label: 'Max', sub: 'Maximum catapult & sponge depth' },
];

function normalizeGripParam(raw) {
  if (!raw) return 'FL (Flared)';
  const upper = raw.trim().toUpperCase();
  if (upper.startsWith('ST')) return 'ST (Straight)';
  if (upper.startsWith('AN')) return 'AN (Anatomic)';
  return 'FL (Flared)';
}

function shortGripCode(gripLabel) {
  const upper = String(gripLabel || 'FL').toUpperCase();
  if (upper.startsWith('ST')) return 'ST';
  if (upper.startsWith('AN')) return 'AN';
  return 'FL';
}

function resolveOption(options, preferred, fallback) {
  if (Array.isArray(options) && options.length > 0) {
    if (preferred && options.includes(preferred)) return preferred;
    return options[0];
  }
  return preferred || fallback;
}

function getGripOptionsForBlade(blade) {
  const explicit = getBladeGripOptions(blade);
  if (explicit.length > 0) return explicit;
  return HANDLE_GRIPS.map((g) => g.label);
}

function resolveInitialConfig(searchParams) {
  const defaultCombo = PRO_COMBOS[2] || PRO_COMBOS[0];
  const presetId = searchParams?.get('preset');
  const bParam = searchParams?.get('b');
  const fhParam = searchParams?.get('fh');
  const bhParam = searchParams?.get('bh');
  const fhtParam = searchParams?.get('fht');
  const bhtParam = searchParams?.get('bht');
  const fhcParam = searchParams?.get('fhc');
  const bhcParam = searchParams?.get('bhc');
  const gripParam = searchParams?.get('grip');
  const modeParam = searchParams?.get('mode');

  const presetCombo = presetId
    ? PRO_COMBOS.find((c) => c.id.toLowerCase() === presetId.toLowerCase())
    : null;

  if (presetCombo) {
    return {
      initialMode: 'custom',
      blade: presetCombo.bladeObj,
      fhRubber: presetCombo.fhObj,
      bhRubber: presetCombo.bhObj,
      grip: gripParam ? normalizeGripParam(gripParam) : presetCombo.grip,
      fhThickness: fhtParam || presetCombo.fhThickness,
      bhThickness: bhtParam || presetCombo.bhThickness,
      fhColor: fhcParam || presetCombo.fhColor,
      bhColor: bhcParam || presetCombo.bhColor,
      activePresetName: presetCombo.name,
    };
  }

  const hasCustomParams = Boolean(bParam || fhParam || bhParam);
  if (hasCustomParams) {
    const blade = getProductById(bParam) || defaultCombo.bladeObj;
    const fhRubber = getProductById(fhParam) || defaultCombo.fhObj;
    const bhRubber = getProductById(bhParam) || getProductById(fhParam) || defaultCombo.bhObj;
    const gripOptions = getGripOptionsForBlade(blade);
    const grip = resolveOption(gripOptions, normalizeGripParam(gripParam), 'FL (Flared)');
    const fhThickness = resolveOption(
      getRubberThicknessOptions(fhRubber),
      fhtParam,
      '2.1mm'
    );
    const bhThickness = resolveOption(
      getRubberThicknessOptions(bhRubber),
      bhtParam || fhtParam,
      '2.0mm'
    );
    const fhColor = resolveOption(getRubberColorOptions(fhRubber), fhcParam || 'Black', 'Black');
    const bhColor = resolveOption(getRubberColorOptions(bhRubber), bhcParam || 'Red', 'Red');

    return {
      initialMode: 'custom',
      blade,
      fhRubber,
      bhRubber,
      grip,
      fhThickness,
      bhThickness,
      fhColor,
      bhColor,
      activePresetName: 'Shared Custom Setup',
    };
  }

  return {
    initialMode: modeParam === 'custom' ? 'custom' : 'quiz',
    blade: defaultCombo.bladeObj,
    fhRubber: defaultCombo.fhObj,
    bhRubber: defaultCombo.bhObj,
    grip: defaultCombo.grip,
    fhThickness: defaultCombo.fhThickness,
    bhThickness: defaultCombo.bhThickness,
    fhColor: defaultCombo.fhColor,
    bhColor: defaultCombo.bhColor,
    activePresetName: null,
  };
}

function getSafePricing(product) {
  const sale = Number(product?.numericPrice) || 0;
  const mrp = inferMrpFromSale(sale, product?.mrpPrice);
  return { sale, mrp };
}

function BuilderWorkbench({ initialConfig, urlRef, faqs }) {
  const blades = useMemo(() => getSelectableBlades(), []);
  const rubbers = useMemo(() => getSelectableRubbers(), []);
  const careAddons = useMemo(() => getCareAddons(), []);

  const [, setCart] = usePersistentCart();

  // Mode: 'quiz' (Mode A) or 'custom' (Mode B)
  const [mode, setMode] = useState(initialConfig.initialMode);
  const [presetBadge, setPresetBadge] = useState(initialConfig.activePresetName);

  // Mode A — 4-Step Quiz state
  const [quizStep, setQuizStep] = useState(1);
  const [quizBudget, setQuizBudget] = useState('5k-10k');
  const [quizLevel, setQuizLevel] = useState('intermediate');
  const [quizStyle, setQuizStyle] = useState('spin-loop');
  const [quizGrip, setQuizGrip] = useState('FL (Flared)');
  const [quizThickness, setQuizThickness] = useState('2.1mm');

  // Mode B — Manual Customizer state
  const [selectedBlade, setSelectedBlade] = useState(initialConfig.blade || blades[0]);
  const [selectedFh, setSelectedFh] = useState(initialConfig.fhRubber || rubbers[0]);
  const [selectedBh, setSelectedBh] = useState(initialConfig.bhRubber || rubbers[0]);
  const [grip, setGrip] = useState(initialConfig.grip || 'FL (Flared)');
  const [fhThickness, setFhThickness] = useState(initialConfig.fhThickness || '2.1mm');
  const [bhThickness, setBhThickness] = useState(initialConfig.bhThickness || '2.0mm');
  const [fhColor, setFhColor] = useState(initialConfig.fhColor || 'Black');
  const [bhColor, setBhColor] = useState(initialConfig.bhColor || 'Red');

  // Search & brand filters for Mode B pickers
  const [bladeSearch, setBladeSearch] = useState('');
  const [bladeBrand, setBladeBrand] = useState('ALL');
  const [fhSearch, setFhSearch] = useState('');
  const [fhBrand, setFhBrand] = useState('ALL');
  const [bhSearch, setBhSearch] = useState('');
  const [bhBrand, setBhBrand] = useState('ALL');

  // Optional Care & Glue Add-Ons (shared across active summary)
  const [selectedAddonIds, setSelectedAddonIds] = useState([]);

  // Action feedback states
  const [copiedLink, setCopiedLink] = useState(false);
  const [addedToBag, setAddedToBag] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState(0);

  // Filtered product lists
  const filteredBlades = useMemo(() => {
    const q = bladeSearch.trim().toLowerCase();
    return blades.filter((item) => {
      if (bladeBrand !== 'ALL' && item.brand !== bladeBrand) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.brand.toLowerCase().includes(q) ||
        (item.specs || '').toLowerCase().includes(q)
      );
    });
  }, [blades, bladeSearch, bladeBrand]);

  const filteredFhRubbers = useMemo(() => {
    const q = fhSearch.trim().toLowerCase();
    return rubbers.filter((item) => {
      if (fhBrand !== 'ALL' && item.brand !== fhBrand) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.brand.toLowerCase().includes(q) ||
        (item.specs || '').toLowerCase().includes(q)
      );
    });
  }, [rubbers, fhSearch, fhBrand]);

  const filteredBhRubbers = useMemo(() => {
    const q = bhSearch.trim().toLowerCase();
    return rubbers.filter((item) => {
      if (bhBrand !== 'ALL' && item.brand !== bhBrand) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.brand.toLowerCase().includes(q) ||
        (item.specs || '').toLowerCase().includes(q)
      );
    });
  }, [rubbers, bhSearch, bhBrand]);

  // Quiz recommendation computation
  const quizRecommendation = useMemo(
    () =>
      recommendSetup({
        budgetTier: quizBudget,
        level: quizLevel,
        style: quizStyle,
        grip: quizGrip,
        thickness: quizThickness,
      }),
    [quizBudget, quizLevel, quizStyle, quizGrip, quizThickness]
  );

  const selectedAddons = useMemo(
    () => careAddons.filter((a) => selectedAddonIds.includes(a.id)),
    [careAddons, selectedAddonIds]
  );

  // Active setup object (tracks either Mode A quiz result or Mode B manual customizer)
  const activeSetup = useMemo(() => {
    const base =
      mode === 'quiz'
        ? {
            blade: quizRecommendation.blade,
            fhRubber: quizRecommendation.fhRubber,
            bhRubber: quizRecommendation.bhRubber,
            grip: quizRecommendation.grip,
            fhThickness: quizRecommendation.fhThickness,
            bhThickness: quizRecommendation.bhThickness,
            fhColor: quizRecommendation.fhColor,
            bhColor: quizRecommendation.bhColor,
            reason: quizRecommendation.reason,
            stats: quizRecommendation.stats,
          }
        : {
            blade: selectedBlade,
            fhRubber: selectedFh,
            bhRubber: selectedBh,
            grip,
            fhThickness,
            bhThickness,
            fhColor,
            bhColor,
            reason: presetBadge
              ? `Loaded from ${presetBadge} — tweak any layer, sponge thickness, or add-on below.`
              : 'Custom 3-piece tournament configuration assembled with VOC-free latex glue and flush contour trim.',
            stats: estimateSetupStats({
              blade: selectedBlade,
              fhRubber: selectedFh,
              bhRubber: selectedBh,
            }),
          };

    const bladePricing = getSafePricing(base.blade);
    const fhPricing = getSafePricing(base.fhRubber);
    const bhPricing = getSafePricing(base.bhRubber);
    const addonsPricing = selectedAddons.reduce(
      (acc, item) => {
        const p = getSafePricing(item);
        return { sale: acc.sale + p.sale, mrp: acc.mrp + p.mrp };
      },
      { sale: 0, mrp: 0 }
    );

    const totalPrice =
      bladePricing.sale + fhPricing.sale + bhPricing.sale + addonsPricing.sale;
    const totalMrp =
      bladePricing.mrp + fhPricing.mrp + bhPricing.mrp + addonsPricing.mrp;
    const savings = Math.max(0, totalMrp - totalPrice);
    const discountPct = calcDiscountPercent(totalMrp, totalPrice);

    return {
      ...base,
      addons: selectedAddons,
      bladePricing,
      fhPricing,
      bhPricing,
      addonsSale: addonsPricing.sale,
      totalPrice,
      totalMrp,
      savings,
      discountPct,
    };
  }, [
    mode,
    quizRecommendation,
    selectedBlade,
    selectedFh,
    selectedBh,
    grip,
    fhThickness,
    bhThickness,
    fhColor,
    bhColor,
    presetBadge,
    selectedAddons,
  ]);

  const handleSelectBlade = (blade) => {
    setSelectedBlade(blade);
    setPresetBadge(null);
    const validGrips = getGripOptionsForBlade(blade);
    if (!validGrips.includes(grip)) {
      setGrip(validGrips[0] || 'FL (Flared)');
    }
  };

  const handleSelectFh = (rubber) => {
    setSelectedFh(rubber);
    setPresetBadge(null);
    const thicknesses = getRubberThicknessOptions(rubber);
    const colors = getRubberColorOptions(rubber);
    setFhThickness((prev) => resolveOption(thicknesses, prev, thicknesses[0] || '2.1mm'));
    setFhColor((prev) => resolveOption(colors, prev, colors[0] || 'Black'));
  };

  const handleSelectBh = (rubber) => {
    setSelectedBh(rubber);
    setPresetBadge(null);
    const thicknesses = getRubberThicknessOptions(rubber);
    const colors = getRubberColorOptions(rubber);
    setBhThickness((prev) => resolveOption(thicknesses, prev, thicknesses[0] || '2.0mm'));
    setBhColor((prev) => resolveOption(colors, prev, colors[0] || 'Red'));
  };

  const handleLoadPreset = (combo) => {
    if (!combo) return;
    setSelectedBlade(combo.bladeObj);
    setSelectedFh(combo.fhObj);
    setSelectedBh(combo.bhObj);
    setGrip(combo.grip);
    setFhThickness(combo.fhThickness);
    setBhThickness(combo.bhThickness);
    setFhColor(combo.fhColor);
    setBhColor(combo.bhColor);
    setPresetBadge(combo.name);
    setMode('custom');
  };

  const handleFineTuneQuizInManual = () => {
    setSelectedBlade(quizRecommendation.blade);
    setSelectedFh(quizRecommendation.fhRubber);
    setSelectedBh(quizRecommendation.bhRubber);
    setGrip(quizRecommendation.grip);
    setFhThickness(quizRecommendation.fhThickness);
    setBhThickness(quizRecommendation.bhThickness);
    setFhColor(quizRecommendation.fhColor);
    setBhColor(quizRecommendation.bhColor);
    setPresetBadge('Quiz Match');
    setMode('custom');
  };

  const toggleAddon = (addonId) => {
    setSelectedAddonIds((prev) =>
      prev.includes(addonId) ? prev.filter((id) => id !== addonId) : [...prev, addonId]
    );
  };

  const buildShareUrl = () => {
    const params = new URLSearchParams();
    if (activeSetup.blade?.id) params.set('b', activeSetup.blade.id);
    if (activeSetup.fhRubber?.id) params.set('fh', activeSetup.fhRubber.id);
    if (activeSetup.bhRubber?.id) params.set('bh', activeSetup.bhRubber.id);
    if (activeSetup.fhThickness) params.set('fht', activeSetup.fhThickness);
    if (activeSetup.bhThickness) params.set('bht', activeSetup.bhThickness);
    if (activeSetup.fhColor) params.set('fhc', activeSetup.fhColor);
    if (activeSetup.bhColor) params.set('bhc', activeSetup.bhColor);
    if (activeSetup.grip) params.set('grip', shortGripCode(activeSetup.grip));

    const storedAttrib = getAttribution();
    const refVal =
      urlRef ||
      storedAttrib?.lastTouch?.ref ||
      storedAttrib?.firstTouch?.ref ||
      '';
    if (refVal) {
      params.set('ref', refVal);
    }

    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://tabletrex.in';
    return `${origin}/builder?${params.toString()}`;
  };

  const handleCopyShareLink = async () => {
    const shareUrl = buildShareUrl();
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else if (typeof document !== 'undefined') {
        const input = document.createElement('input');
        input.value = shareUrl;
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
      }
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2600);
    } catch {
      setCopiedLink(false);
    }
  };

  const handleAddSetupToBag = () => {
    const items = buildCartItemsFromSetup({
      blade: activeSetup.blade,
      fhRubber: activeSetup.fhRubber,
      bhRubber: activeSetup.bhRubber,
      grip: activeSetup.grip,
      fhColor: activeSetup.fhColor,
      fhThickness: activeSetup.fhThickness,
      bhColor: activeSetup.bhColor,
      bhThickness: activeSetup.bhThickness,
      addons: activeSetup.addons,
      assemblyLabel: 'Free VOC-Free Assembly + Edge Tape',
    });

    setCart((prev) =>
      items.reduce((acc, item) => addProductToCart(acc, item, item.qty || 1), prev)
    );

    trackEvent('add_to_cart', {
      currency: 'INR',
      value: activeSetup.totalPrice,
      items: items.map((item) => ({
        item_id: item.id,
        item_name: item.name,
        item_brand: item.brand,
        item_category: item.category,
        price: Number(item.numericPrice) || 0,
        quantity: item.qty || 1,
      })),
    });

    setAddedToBag(true);
    setTimeout(() => setAddedToBag(false), 2400);
    openStoreDrawer('cart');
  };

  const whatsAppUrl = getBuilderWhatsAppUrl({
    blade: activeSetup.blade,
    fhRubber: activeSetup.fhRubber,
    bhRubber: activeSetup.bhRubber,
    grip: activeSetup.grip,
    fhColor: activeSetup.fhColor,
    fhThickness: activeSetup.fhThickness,
    bhColor: activeSetup.bhColor,
    bhThickness: activeSetup.bhThickness,
    addons: activeSetup.addons,
    totalPrice: activeSetup.totalPrice,
    totalMrp: activeSetup.totalMrp,
    savings: activeSetup.savings,
    shareUrl: typeof window !== 'undefined' ? buildShareUrl() : '',
  });

  const handleWhatsAppClick = () => {
    trackEvent('generate_lead', {
      method: 'whatsapp_builder',
      currency: 'INR',
      value: activeSetup.totalPrice,
    });
  };

  const bladeGripChoices = getGripOptionsForBlade(selectedBlade);
  const fhColorChoices = getRubberColorOptions(selectedFh);
  const fhThicknessChoices = getRubberThicknessOptions(selectedFh);
  const bhColorChoices = getRubberColorOptions(selectedBh);
  const bhThicknessChoices = getRubberThicknessOptions(selectedBh);
  const sameSideColors =
    activeSetup.fhColor &&
    activeSetup.bhColor &&
    activeSetup.fhColor.toLowerCase() === activeSetup.bhColor.toLowerCase();

  return (
    <div className="tt-builder-shell">
      {/* Hero Banner */}
      <section className="tt-builder-hero">
        <div className="tt-builder-container">
          <div className="tt-builder-hero-top">
            <div>
              <span className="tt-builder-eyebrow">
                TABLETREX WORKSHOP LAB · PUNE, MAHARASHTRA
              </span>
              <h1 className="tt-builder-title text-display">
                CUSTOM RACKET BUILDER &amp; SETUP QUIZ
              </h1>
              <p className="tt-builder-subtitle">
                Take our 4-step playing style quiz or hand-pick any ITTF-approved blade,
                forehand rubber, backhand rubber, sponge thickness &amp; handle grip. Every
                3-piece setup ships free across India with complimentary VOC-free workshop gluing.
              </p>
            </div>

            <div className="tt-builder-perks-card">
              <div className="tt-perk-line">
                <span className="tt-perk-badge">₹0</span>
                <span>VOC-Free Water Gluing &amp; 0.2mm Flush Trim</span>
              </div>
              <div className="tt-perk-line">
                <span className="tt-perk-badge">₹0</span>
                <span>Branded Protective Edge Tape Applied</span>
              </div>
              <div className="tt-perk-line">
                <span className="tt-perk-badge">₹0</span>
                <span>Free Insured Pan-India Express Shipping</span>
              </div>
            </div>
          </div>

          {/* Mode Toggle + Quick Pro Presets */}
          <div className="tt-builder-controls-bar">
            <div className="tt-mode-tabs" role="tablist" aria-label="Builder Mode">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'quiz'}
                className={`tt-mode-tab${mode === 'quiz' ? ' active' : ''}`}
                onClick={() => setMode('quiz')}
                id="builder-tab-quiz"
              >
                <span className="tt-tab-kicker">MODE A</span>
                <span>4-STEP SETUP QUIZ</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'custom'}
                className={`tt-mode-tab${mode === 'custom' ? ' active' : ''}`}
                onClick={() => setMode('custom')}
                id="builder-tab-custom"
              >
                <span className="tt-tab-kicker">MODE B</span>
                <span>MANUAL CUSTOMIZER</span>
              </button>
            </div>

            <div className="tt-presets-strip" aria-label="Quick Pro Presets">
              <span className="tt-presets-label">PRO PRESETS:</span>
              {PRO_COMBOS.map((combo) => (
                <button
                  key={combo.id}
                  type="button"
                  onClick={() => handleLoadPreset(combo)}
                  className={`tt-preset-chip${
                    mode === 'custom' && presetBadge === combo.name ? ' active' : ''
                  }`}
                >
                  {combo.num} · {combo.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Main Two-Column Workbench */}
      <section className="tt-builder-main">
        <div className="tt-builder-container tt-builder-grid">
          {/* LEFT WORKSPACE */}
          <div className="tt-builder-left">
            {mode === 'quiz' ? (
              <div className="tt-panel" id="builder-quiz-panel">
                <div className="tt-panel-head">
                  <div>
                    <span className="tt-panel-kicker">MODE A · GUIDED RECOMMENDER</span>
                    <h2 className="tt-panel-title">4-STEP SETUP FINDER</h2>
                  </div>
                  <span className="tt-step-counter">STEP {quizStep} OF 4</span>
                </div>

                {/* Clickable 4-step progress bar */}
                <div className="tt-quiz-steps" role="navigation" aria-label="Quiz Steps">
                  {[
                    { num: 1, title: '01 · Budget' },
                    { num: 2, title: '02 · Level' },
                    { num: 3, title: '03 · Playstyle' },
                    { num: 4, title: '04 · Grip & Sponge' },
                  ].map((s) => (
                    <button
                      key={s.num}
                      type="button"
                      onClick={() => setQuizStep(s.num)}
                      className={`tt-quiz-step-pill${quizStep === s.num ? ' active' : ''}${
                        quizStep > s.num ? ' done' : ''
                      }`}
                    >
                      {s.title}
                    </button>
                  ))}
                </div>

                {/* Step 1: Budget */}
                {quizStep === 1 && (
                  <div className="tt-quiz-stage">
                    <h3 className="tt-quiz-question">1. What is your target budget for the complete 3-piece bat?</h3>
                    <div className="tt-quiz-options">
                      {QUIZ_BUDGETS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setQuizBudget(opt.id);
                            setQuizStep(2);
                          }}
                          className={`tt-quiz-card${quizBudget === opt.id ? ' active' : ''}`}
                        >
                          <span className="tt-quiz-card-title">{opt.label}</span>
                          <span className="tt-quiz-card-sub">{opt.sub}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Step 2: Level */}
                {quizStep === 2 && (
                  <div className="tt-quiz-stage">
                    <h3 className="tt-quiz-question">2. What is your current playing level?</h3>
                    <div className="tt-quiz-options tt-quiz-options--3">
                      {QUIZ_LEVELS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setQuizLevel(opt.id);
                            setQuizStep(3);
                          }}
                          className={`tt-quiz-card${quizLevel === opt.id ? ' active' : ''}`}
                        >
                          <span className="tt-quiz-card-title">{opt.label}</span>
                          <span className="tt-quiz-card-sub">{opt.sub}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Step 3: Style */}
                {quizStep === 3 && (
                  <div className="tt-quiz-stage">
                    <h3 className="tt-quiz-question">3. Which playing style describes your strokes best?</h3>
                    <div className="tt-quiz-options">
                      {QUIZ_STYLES.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setQuizStyle(opt.id);
                            setQuizStep(4);
                          }}
                          className={`tt-quiz-card${quizStyle === opt.id ? ' active' : ''}`}
                        >
                          <span className="tt-quiz-card-title">{opt.label}</span>
                          <span className="tt-quiz-card-sub">{opt.sub}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Step 4: Grip & Sponge */}
                {quizStep === 4 && (
                  <div className="tt-quiz-stage">
                    <h3 className="tt-quiz-question">4. Choose your handle grip &amp; preferred sponge thickness</h3>

                    <div className="tt-quiz-subblock">
                      <span className="tt-subblock-label">HANDLE GRIP SHAPE</span>
                      <div className="tt-quiz-options tt-quiz-options--3">
                        {QUIZ_OPTIONS.grips.map((g) => (
                          <button
                            key={g.id}
                            type="button"
                            onClick={() => setQuizGrip(g.label)}
                            className={`tt-quiz-card${quizGrip === g.label ? ' active' : ''}`}
                          >
                            <span className="tt-quiz-card-title">{g.id}</span>
                            <span className="tt-quiz-card-sub">{g.short} Handle</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="tt-quiz-subblock">
                      <span className="tt-subblock-label">SPONGE THICKNESS</span>
                      <div className="tt-quiz-options tt-quiz-options--3">
                        {QUIZ_THICKNESSES.map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setQuizThickness(t.id)}
                            className={`tt-quiz-card${quizThickness === t.id ? ' active' : ''}`}
                          >
                            <span className="tt-quiz-card-title">{t.label}</span>
                            <span className="tt-quiz-card-sub">{t.sub}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Quiz navigation & Fine-tune CTA */}
                <div className="tt-quiz-footer">
                  <div className="tt-quiz-nav-btns">
                    <button
                      type="button"
                      className="tt-btn-ghost"
                      disabled={quizStep === 1}
                      onClick={() => setQuizStep((s) => Math.max(1, s - 1))}
                    >
                      ← PREVIOUS STEP
                    </button>
                    {quizStep < 4 ? (
                      <button
                        type="button"
                        className="tt-btn-outline"
                        onClick={() => setQuizStep((s) => Math.min(4, s + 1))}
                      >
                        NEXT STEP →
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="tt-btn-outline"
                        onClick={handleFineTuneQuizInManual}
                      >
                        FINE-TUNE IN MANUAL BUILDER →
                      </button>
                    )}
                  </div>
                </div>

                {/* Live Quiz Verdict Callout */}
                <div className="tt-quiz-verdict">
                  <div className="tt-verdict-top">
                    <span className="tt-verdict-tag">WORKSHOP RECOMMENDATION</span>
                    <button
                      type="button"
                      className="tt-link-action"
                      onClick={handleFineTuneQuizInManual}
                    >
                      SWAP INDIVIDUAL PARTS →
                    </button>
                  </div>
                  <p className="tt-verdict-reason">{quizRecommendation.reason}</p>
                </div>
              </div>
            ) : (
              /* MODE B — FULL MANUAL CUSTOMIZER */
              <div className="tt-manual-stack" id="builder-manual-panel">
                {/* 1. BLADE PICKER */}
                <div className="tt-panel">
                  <div className="tt-panel-head">
                    <div>
                      <span className="tt-panel-kicker">COMPONENT 01 · CORE FOUNDATION</span>
                      <h2 className="tt-panel-title">SELECT YOUR BLADE</h2>
                    </div>
                    <span className="tt-count-pill">{filteredBlades.length} BLADES</span>
                  </div>

                  <div className="tt-filter-row">
                    <input
                      type="search"
                      value={bladeSearch}
                      onChange={(e) => setBladeSearch(e.target.value)}
                      placeholder="Search Butterfly, Nittaku, Donic, Tibhar blades..."
                      className="tt-search-input"
                      aria-label="Search blades"
                    />
                    <div className="tt-brand-pills" role="group" aria-label="Filter blades by brand">
                      {BRANDS.map((b) => (
                        <button
                          key={b}
                          type="button"
                          onClick={() => setBladeBrand(b)}
                          className={`tt-brand-pill${bladeBrand === b ? ' active' : ''}`}
                        >
                          {b}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="tt-picker-grid" role="listbox" aria-label="Blade options">
                    {filteredBlades.map((blade) => {
                      const active = selectedBlade?.id === blade.id;
                      const p = getSafePricing(blade);
                      return (
                        <button
                          key={blade.id}
                          type="button"
                          role="option"
                          aria-selected={active}
                          onClick={() => handleSelectBlade(blade)}
                          className={`tt-product-option${active ? ' active' : ''}`}
                        >
                          <Image
                            src={blade.image}
                            alt={blade.name}
                            width={48}
                            height={48}
                            className="tt-option-thumb"
                          />
                          <div className="tt-option-meta">
                            <span className="tt-option-brand">{blade.brand}</span>
                            <span className="tt-option-name">{blade.name}</span>
                            <span className="tt-option-price">
                              {formatINR(p.sale)}{' '}
                              <span className="tt-option-mrp">{formatINR(p.mrp)}</span>
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Handle Grip Selector */}
                  <div className="tt-variant-bar">
                    <div className="tt-variant-group">
                      <span className="tt-variant-label">HANDLE GRIP:</span>
                      <div className="tt-variant-pills">
                        {bladeGripChoices.map((g) => (
                          <button
                            key={g}
                            type="button"
                            onClick={() => setGrip(g)}
                            className={`tt-variant-pill${grip === g ? ' active' : ''}`}
                          >
                            {g}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* 2. FOREHAND RUBBER PICKER */}
                <div className="tt-panel">
                  <div className="tt-panel-head">
                    <div>
                      <span className="tt-panel-kicker">COMPONENT 02 · FOREHAND WING</span>
                      <h2 className="tt-panel-title">SELECT FOREHAND RUBBER</h2>
                    </div>
                    <span className="tt-count-pill">{filteredFhRubbers.length} RUBBERS</span>
                  </div>

                  <div className="tt-filter-row">
                    <input
                      type="search"
                      value={fhSearch}
                      onChange={(e) => setFhSearch(e.target.value)}
                      placeholder="Search Tenergy 05, Dignics 09C, Fastarc G-1, MX-P..."
                      className="tt-search-input"
                      aria-label="Search forehand rubbers"
                    />
                    <div className="tt-brand-pills" role="group" aria-label="Filter forehand rubbers by brand">
                      {BRANDS.map((b) => (
                        <button
                          key={b}
                          type="button"
                          onClick={() => setFhBrand(b)}
                          className={`tt-brand-pill${fhBrand === b ? ' active' : ''}`}
                        >
                          {b}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="tt-picker-grid" role="listbox" aria-label="Forehand rubber options">
                    {filteredFhRubbers.map((rubber) => {
                      const active = selectedFh?.id === rubber.id;
                      const p = getSafePricing(rubber);
                      return (
                        <button
                          key={rubber.id}
                          type="button"
                          role="option"
                          aria-selected={active}
                          onClick={() => handleSelectFh(rubber)}
                          className={`tt-product-option${active ? ' active' : ''}`}
                        >
                          <Image
                            src={rubber.image}
                            alt={rubber.name}
                            width={48}
                            height={48}
                            className="tt-option-thumb"
                          />
                          <div className="tt-option-meta">
                            <span className="tt-option-brand">{rubber.brand}</span>
                            <span className="tt-option-name">{rubber.name}</span>
                            <span className="tt-option-price">
                              {formatINR(p.sale)}{' '}
                              <span className="tt-option-mrp">{formatINR(p.mrp)}</span>
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="tt-variant-bar">
                    <div className="tt-variant-group">
                      <span className="tt-variant-label">FH COLOR:</span>
                      <div className="tt-variant-pills">
                        {fhColorChoices.map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setFhColor(c)}
                            className={`tt-variant-pill${fhColor === c ? ' active' : ''}`}
                          >
                            {c}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="tt-variant-group">
                      <span className="tt-variant-label">FH SPONGE:</span>
                      <div className="tt-variant-pills">
                        {fhThicknessChoices.map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => setFhThickness(t)}
                            className={`tt-variant-pill${fhThickness === t ? ' active' : ''}`}
                          >
                            {t}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* 3. BACKHAND RUBBER PICKER */}
                <div className="tt-panel">
                  <div className="tt-panel-head">
                    <div>
                      <span className="tt-panel-kicker">COMPONENT 03 · BACKHAND WING</span>
                      <h2 className="tt-panel-title">SELECT BACKHAND RUBBER</h2>
                    </div>
                    <span className="tt-count-pill">{filteredBhRubbers.length} RUBBERS</span>
                  </div>

                  <div className="tt-filter-row">
                    <input
                      type="search"
                      value={bhSearch}
                      onChange={(e) => setBhSearch(e.target.value)}
                      placeholder="Search backhand rubbers, soft tensors, or long pips..."
                      className="tt-search-input"
                      aria-label="Search backhand rubbers"
                    />
                    <div className="tt-brand-pills" role="group" aria-label="Filter backhand rubbers by brand">
                      {BRANDS.map((b) => (
                        <button
                          key={b}
                          type="button"
                          onClick={() => setBhBrand(b)}
                          className={`tt-brand-pill${bhBrand === b ? ' active' : ''}`}
                        >
                          {b}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="tt-picker-grid" role="listbox" aria-label="Backhand rubber options">
                    {filteredBhRubbers.map((rubber) => {
                      const active = selectedBh?.id === rubber.id;
                      const p = getSafePricing(rubber);
                      return (
                        <button
                          key={rubber.id}
                          type="button"
                          role="option"
                          aria-selected={active}
                          onClick={() => handleSelectBh(rubber)}
                          className={`tt-product-option${active ? ' active' : ''}`}
                        >
                          <Image
                            src={rubber.image}
                            alt={rubber.name}
                            width={48}
                            height={48}
                            className="tt-option-thumb"
                          />
                          <div className="tt-option-meta">
                            <span className="tt-option-brand">{rubber.brand}</span>
                            <span className="tt-option-name">{rubber.name}</span>
                            <span className="tt-option-price">
                              {formatINR(p.sale)}{' '}
                              <span className="tt-option-mrp">{formatINR(p.mrp)}</span>
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="tt-variant-bar">
                    <div className="tt-variant-group">
                      <span className="tt-variant-label">BH COLOR:</span>
                      <div className="tt-variant-pills">
                        {bhColorChoices.map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setBhColor(c)}
                            className={`tt-variant-pill${bhColor === c ? ' active' : ''}`}
                          >
                            {c}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="tt-variant-group">
                      <span className="tt-variant-label">BH SPONGE:</span>
                      <div className="tt-variant-pills">
                        {bhThicknessChoices.map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => setBhThickness(t)}
                            className={`tt-variant-pill${bhThickness === t ? ' active' : ''}`}
                          >
                            {t}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {sameSideColors && (
                    <p className="tt-ittf-tip">
                      ITTF Tournament Note: Official matches require one Black rubber side and one
                      contrasting color (Red/Blue/Green/Pink/Violet) on the opposite side.
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* 4. OPTIONAL 1-CLICK CARE & GLUE ADD-ONS (Available in both Mode A and Mode B) */}
            <div className="tt-panel" id="builder-addons-panel">
              <div className="tt-panel-head">
                <div>
                  <span className="tt-panel-kicker">OPTIONAL 1-CLICK CARE &amp; BALLS</span>
                  <h2 className="tt-panel-title">COMPLETE YOUR KIT ADD-ONS</h2>
                </div>
                <span className="tt-count-pill">
                  {selectedAddons.length} SELECTED
                </span>
              </div>

              <div className="tt-addons-grid">
                {careAddons.map((addon) => {
                  const isAdded = selectedAddonIds.includes(addon.id);
                  const p = getSafePricing(addon);
                  return (
                    <button
                      key={addon.id}
                      type="button"
                      onClick={() => toggleAddon(addon.id)}
                      className={`tt-addon-card${isAdded ? ' active' : ''}`}
                      aria-pressed={isAdded}
                    >
                      <Image
                        src={addon.image}
                        alt={addon.name}
                        width={40}
                        height={40}
                        className="tt-addon-thumb"
                      />
                      <div className="tt-addon-info">
                        <span className="tt-option-brand">{addon.brand}</span>
                        <span className="tt-addon-name">{addon.name}</span>
                        <span className="tt-option-price">{formatINR(p.sale)}</span>
                      </div>
                      <span className="tt-addon-badge">{isAdded ? 'ADDED ✓' : '+ ADD'}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* RIGHT STICKY SUMMARY & CONVERSION PANEL */}
          <aside className="tt-builder-summary" aria-label="Custom Setup Summary">
            <div className="tt-summary-card">
              <div className="tt-summary-header">
                <span className="tt-panel-kicker">
                  {mode === 'quiz' ? 'QUIZ-MATCHED 3-PIECE SETUP' : 'CUSTOM 3-PIECE CONFIGURATION'}
                </span>
                <span className="tt-discount-pill">{activeSetup.discountPct}% OFF MRP</span>
              </div>

              {/* 3-Piece Itemized Breakdown */}
              <div className="tt-summary-lines">
                <div className="tt-summary-line">
                  <Image
                    src={activeSetup.blade?.image || '/images/tableterex-logo.png'}
                    alt={activeSetup.blade?.name || 'Selected Blade'}
                    width={44}
                    height={44}
                    className="tt-sum-thumb"
                  />
                  <div className="tt-sum-info">
                    <span className="tt-sum-role">BLADE · {activeSetup.grip}</span>
                    <Link
                      href={`/products/${activeSetup.blade?.id}`}
                      className="tt-sum-name"
                    >
                      {activeSetup.blade?.name}
                    </Link>
                    <span className="tt-sum-sub">{activeSetup.blade?.brand}</span>
                  </div>
                  <div className="tt-sum-prices">
                    <span className="tt-sum-sale">{formatINR(activeSetup.bladePricing.sale)}</span>
                    <span className="tt-sum-mrp">{formatINR(activeSetup.bladePricing.mrp)}</span>
                  </div>
                </div>

                <div className="tt-summary-line">
                  <Image
                    src={activeSetup.fhRubber?.image || '/images/tableterex-logo.png'}
                    alt={activeSetup.fhRubber?.name || 'Forehand Rubber'}
                    width={44}
                    height={44}
                    className="tt-sum-thumb"
                  />
                  <div className="tt-sum-info">
                    <span className="tt-sum-role">
                      FOREHAND · {activeSetup.fhColor} · {activeSetup.fhThickness}
                    </span>
                    <Link
                      href={`/products/${activeSetup.fhRubber?.id}`}
                      className="tt-sum-name"
                    >
                      {activeSetup.fhRubber?.name}
                    </Link>
                    <span className="tt-sum-sub">{activeSetup.fhRubber?.brand}</span>
                  </div>
                  <div className="tt-sum-prices">
                    <span className="tt-sum-sale">{formatINR(activeSetup.fhPricing.sale)}</span>
                    <span className="tt-sum-mrp">{formatINR(activeSetup.fhPricing.mrp)}</span>
                  </div>
                </div>

                <div className="tt-summary-line">
                  <Image
                    src={activeSetup.bhRubber?.image || '/images/tableterex-logo.png'}
                    alt={activeSetup.bhRubber?.name || 'Backhand Rubber'}
                    width={44}
                    height={44}
                    className="tt-sum-thumb"
                  />
                  <div className="tt-sum-info">
                    <span className="tt-sum-role">
                      BACKHAND · {activeSetup.bhColor} · {activeSetup.bhThickness}
                    </span>
                    <Link
                      href={`/products/${activeSetup.bhRubber?.id}`}
                      className="tt-sum-name"
                    >
                      {activeSetup.bhRubber?.name}
                    </Link>
                    <span className="tt-sum-sub">{activeSetup.bhRubber?.brand}</span>
                  </div>
                  <div className="tt-sum-prices">
                    <span className="tt-sum-sale">{formatINR(activeSetup.bhPricing.sale)}</span>
                    <span className="tt-sum-mrp">{formatINR(activeSetup.bhPricing.mrp)}</span>
                  </div>
                </div>

                {activeSetup.addons.map((addon) => {
                  const p = getSafePricing(addon);
                  return (
                    <div key={addon.id} className="tt-summary-line tt-summary-line--addon">
                      <Image
                        src={addon.image}
                        alt={addon.name}
                        width={44}
                        height={44}
                        className="tt-sum-thumb"
                      />
                      <div className="tt-sum-info">
                        <span className="tt-sum-role">KIT ADD-ON</span>
                        <span className="tt-sum-name">{addon.name}</span>
                      </div>
                      <div className="tt-sum-prices">
                        <span className="tt-sum-sale">{formatINR(p.sale)}</span>
                        <button
                          type="button"
                          onClick={() => toggleAddon(addon.id)}
                          className="tt-sum-remove"
                        >
                          REMOVE
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Speed / Spin / Control Balance Meter */}
              <div className="tt-stats-box">
                <span className="tt-stats-title">PERFORMANCE BALANCE METER</span>
                {[
                  { label: 'SPEED', val: activeSetup.stats.speed },
                  { label: 'SPIN', val: activeSetup.stats.spin },
                  { label: 'CONTROL', val: activeSetup.stats.control },
                  { label: 'DWELL', val: activeSetup.stats.dwell },
                ].map((stat) => (
                  <div key={stat.label} className="tt-stat-row">
                    <div className="tt-stat-head">
                      <span>{stat.label}</span>
                      <span>{stat.val}/100</span>
                    </div>
                    <div className="tt-stat-track">
                      <div className="tt-stat-fill" style={{ width: `${stat.val}%` }} />
                    </div>
                  </div>
                ))}
              </div>

              {/* Free Assembly & Shipping Callout */}
              <div className="tt-assembly-callout">
                <strong>Free VOC-Free Workshop Assembly + Flush Cut + Branded Edge Tape (₹0 extra)</strong>
                <span>
                  Includes pre-dispatch hologram photo verification via WhatsApp &amp; Free
                  Insured Pan-India Express Shipping (₹0).
                </span>
              </div>

              {/* Combined Price vs MRP & Total Savings */}
              <div className="tt-totals-box">
                <div className="tt-total-row">
                  <span>Combined MRP</span>
                  <span className="tt-mrp-strike">{formatINR(activeSetup.totalMrp)}</span>
                </div>
                <div className="tt-total-row tt-total-row--savings">
                  <span>Total Builder Savings</span>
                  <span>− {formatINR(activeSetup.savings)}</span>
                </div>
                <div className="tt-total-row">
                  <span>Workshop Assembly &amp; Pan-India Shipping</span>
                  <span className="tt-free-tag">FREE (₹0)</span>
                </div>
                <div className="tt-total-grand">
                  <span>SETUP TOTAL</span>
                  <span>{formatINR(activeSetup.totalPrice)}</span>
                </div>
              </div>

              {/* Conversion CTAs */}
              <div className="tt-cta-stack">
                <button
                  type="button"
                  onClick={handleAddSetupToBag}
                  className="tt-cta-primary"
                  id="builder-add-setup-to-bag"
                >
                  {addedToBag
                    ? '3-PIECE SETUP ADDED TO BAG ✓'
                    : 'ADD COMPLETE 3-PIECE SETUP TO BAG'}
                </button>

                <a
                  href={whatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleWhatsAppClick}
                  className="tt-cta-whatsapp"
                  id="builder-whatsapp-order"
                >
                  1-CLICK WHATSAPP SETUP ORDER
                </a>

                <button
                  type="button"
                  onClick={handleCopyShareLink}
                  className="tt-cta-share"
                  id="builder-share-link"
                >
                  {copiedLink ? 'COPIED SETUP LINK ✓' : 'SHARE / COPY SETUP LINK'}
                </button>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {/* Builder FAQs */}
      {Array.isArray(faqs) && faqs.length > 0 && (
        <section className="tt-builder-faq" aria-labelledby="builder-faq-heading">
          <div className="tt-builder-container">
            <span className="tt-builder-eyebrow">WORKSHOP &amp; ASSEMBLY QUESTIONS</span>
            <h2 id="builder-faq-heading" className="tt-faq-heading text-display">
              CUSTOM RACKET BUILDER FAQ
            </h2>

            <div className="tt-faq-list">
              {faqs.map((faq, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div key={faq.question} className="tt-faq-item">
                    <button
                      type="button"
                      className="tt-faq-trigger"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                    >
                      <span>{faq.question}</span>
                      <span className="tt-faq-icon" aria-hidden="true">
                        {isOpen ? '−' : '+'}
                      </span>
                    </button>
                    {isOpen && <p className="tt-faq-answer">{faq.answer}</p>}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      <style jsx>{`
        .tt-builder-shell {
          background: #111110;
          color: #e8e0d0;
          min-height: 100vh;
          padding-top: var(--nav-h, 72px);
        }

        .tt-builder-container {
          max-width: 1380px;
          margin: 0 auto;
          padding: 0 24px;
        }

        .tt-builder-hero {
          padding: 44px 0 28px;
          border-bottom: 1px solid rgba(232, 224, 208, 0.12);
          background: radial-gradient(
            circle at 12% 15%,
            rgba(201, 86, 30, 0.14),
            transparent 55%
          );
        }

        .tt-builder-hero-top {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 28px;
          flex-wrap: wrap;
        }

        .tt-builder-eyebrow {
          display: inline-block;
          font-family: var(--font-mono);
          font-size: 0.68rem;
          letter-spacing: 0.18em;
          color: #ff5a27;
          margin-bottom: 10px;
          text-transform: uppercase;
        }

        .tt-builder-title {
          font-size: clamp(2.3rem, 4.6vw, 4.2rem);
          line-height: 0.94;
          color: #f5f0e8;
          margin: 0 0 12px;
        }

        .tt-builder-subtitle {
          max-width: 680px;
          font-family: var(--font-sans);
          font-size: 0.92rem;
          line-height: 1.6;
          color: rgba(232, 224, 208, 0.78);
          font-weight: 400;
        }

        .tt-builder-perks-card {
          background: rgba(232, 224, 208, 0.04);
          border: 1px solid rgba(255, 90, 39, 0.32);
          padding: 16px 20px;
          display: flex;
          flex-direction: column;
          gap: 10px;
          min-width: 280px;
        }

        .tt-perk-line {
          display: flex;
          align-items: center;
          gap: 10px;
          font-family: var(--font-mono);
          font-size: 0.72rem;
          color: #f5f0e8;
        }

        .tt-perk-badge {
          background: #ff5a27;
          color: #111110;
          font-weight: 800;
          font-size: 0.65rem;
          padding: 2px 7px;
          border-radius: 2px;
          flex-shrink: 0;
        }

        .tt-builder-controls-bar {
          margin-top: 28px;
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .tt-mode-tabs {
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
        }

        .tt-mode-tab {
          background: rgba(255, 255, 255, 0.04);
          border: 1px solid rgba(232, 224, 208, 0.16);
          color: rgba(232, 224, 208, 0.78);
          padding: 12px 20px;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 10px;
          font-family: var(--font-mono);
          font-size: 0.76rem;
          letter-spacing: 0.1em;
          transition: all 0.2s ease;
        }

        .tt-mode-tab.active {
          background: #ff5a27;
          border-color: #ff5a27;
          color: #111110;
        }

        .tt-tab-kicker {
          font-size: 0.62rem;
          padding: 2px 6px;
          background: rgba(17, 17, 16, 0.25);
          color: inherit;
          font-weight: 800;
        }

        .tt-presets-strip {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
        }

        .tt-presets-label {
          font-family: var(--font-mono);
          font-size: 0.64rem;
          letter-spacing: 0.14em;
          color: rgba(232, 224, 208, 0.55);
          margin-right: 4px;
        }

        .tt-preset-chip {
          background: rgba(232, 224, 208, 0.05);
          border: 1px solid rgba(232, 224, 208, 0.14);
          color: #e8e0d0;
          padding: 6px 12px;
          font-size: 0.68rem;
          letter-spacing: 0.05em;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .tt-preset-chip:hover,
        .tt-preset-chip.active {
          border-color: #ff5a27;
          color: #ff5a27;
          background: rgba(255, 90, 39, 0.1);
        }

        .tt-builder-main {
          padding: 32px 0 64px;
        }

        .tt-builder-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.35fr) minmax(320px, 0.85fr);
          gap: 28px;
          align-items: start;
        }

        .tt-builder-left,
        .tt-manual-stack {
          display: flex;
          flex-direction: column;
          gap: 24px;
        }

        .tt-panel {
          background: #171715;
          border: 1px solid rgba(232, 224, 208, 0.12);
          padding: 24px;
        }

        .tt-panel-head {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          gap: 12px;
          margin-bottom: 18px;
          border-bottom: 1px solid rgba(232, 224, 208, 0.08);
          padding-bottom: 12px;
          flex-wrap: wrap;
        }

        .tt-panel-kicker {
          display: block;
          font-size: 0.62rem;
          letter-spacing: 0.16em;
          color: #ff5a27;
          margin-bottom: 4px;
          text-transform: uppercase;
        }

        .tt-panel-title {
          font-family: var(--font-display);
          font-size: 1.8rem;
          letter-spacing: 0.04em;
          color: #f5f0e8;
          line-height: 1;
          margin: 0;
        }

        .tt-step-counter,
        .tt-count-pill {
          font-size: 0.65rem;
          letter-spacing: 0.14em;
          color: rgba(232, 224, 208, 0.72);
          border: 1px solid rgba(232, 224, 208, 0.18);
          padding: 4px 10px;
        }

        .tt-quiz-steps {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 8px;
          margin-bottom: 22px;
        }

        .tt-quiz-step-pill {
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid rgba(232, 224, 208, 0.12);
          color: rgba(232, 224, 208, 0.65);
          padding: 10px 8px;
          font-size: 0.66rem;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          cursor: pointer;
        }

        .tt-quiz-step-pill.done {
          border-color: rgba(255, 90, 39, 0.45);
          color: #e8e0d0;
        }

        .tt-quiz-step-pill.active {
          background: rgba(255, 90, 39, 0.15);
          border-color: #ff5a27;
          color: #ff5a27;
        }

        .tt-quiz-question {
          font-family: var(--font-sans);
          font-size: 1.05rem;
          font-weight: 600;
          color: #f5f0e8;
          margin: 0 0 16px;
        }

        .tt-quiz-options {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
        }

        .tt-quiz-options--3 {
          grid-template-columns: repeat(3, minmax(0, 1fr));
        }

        .tt-quiz-card {
          text-align: left;
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid rgba(232, 224, 208, 0.14);
          padding: 16px;
          cursor: pointer;
          display: flex;
          flex-direction: column;
          gap: 6px;
          transition: all 0.2s ease;
        }

        .tt-quiz-card:hover {
          border-color: rgba(232, 224, 208, 0.4);
        }

        .tt-quiz-card.active {
          background: rgba(255, 90, 39, 0.14);
          border-color: #ff5a27;
          box-shadow: 0 0 0 1px #ff5a27;
        }

        .tt-quiz-card-title {
          font-family: var(--font-display);
          font-size: 1.35rem;
          letter-spacing: 0.04em;
          color: #f5f0e8;
        }

        .tt-quiz-card.active .tt-quiz-card-title {
          color: #ff5a27;
        }

        .tt-quiz-card-sub {
          font-family: var(--font-sans);
          font-size: 0.78rem;
          font-weight: 400;
          color: rgba(232, 224, 208, 0.68);
          line-height: 1.4;
        }

        .tt-quiz-subblock {
          margin-bottom: 18px;
        }

        .tt-subblock-label {
          display: block;
          font-size: 0.65rem;
          letter-spacing: 0.14em;
          color: rgba(232, 224, 208, 0.6);
          margin-bottom: 8px;
        }

        .tt-quiz-footer {
          margin-top: 20px;
          padding-top: 16px;
          border-top: 1px solid rgba(232, 224, 208, 0.08);
        }

        .tt-quiz-nav-btns {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
        }

        .tt-btn-ghost,
        .tt-btn-outline {
          padding: 10px 16px;
          font-size: 0.7rem;
          letter-spacing: 0.12em;
          cursor: pointer;
          text-transform: uppercase;
        }

        .tt-btn-ghost {
          background: transparent;
          border: 1px solid rgba(232, 224, 208, 0.18);
          color: #e8e0d0;
        }

        .tt-btn-ghost:disabled {
          opacity: 0.35;
          cursor: not-allowed;
        }

        .tt-btn-outline {
          background: rgba(255, 90, 39, 0.14);
          border: 1px solid #ff5a27;
          color: #ff5a27;
        }

        .tt-quiz-verdict {
          margin-top: 18px;
          background: rgba(232, 224, 208, 0.04);
          border-left: 3px solid #ff5a27;
          padding: 14px 16px;
        }

        .tt-verdict-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          margin-bottom: 6px;
          flex-wrap: wrap;
        }

        .tt-verdict-tag {
          font-size: 0.62rem;
          letter-spacing: 0.14em;
          color: #ff5a27;
        }

        .tt-link-action {
          background: none;
          border: none;
          color: #e8e0d0;
          font-size: 0.66rem;
          letter-spacing: 0.12em;
          cursor: pointer;
          text-decoration: underline;
        }

        .tt-verdict-reason {
          font-family: var(--font-sans);
          font-size: 0.86rem;
          font-weight: 400;
          line-height: 1.55;
          color: rgba(232, 224, 208, 0.85);
          margin: 0;
        }

        .tt-filter-row {
          display: flex;
          flex-direction: column;
          gap: 10px;
          margin-bottom: 14px;
        }

        .tt-search-input {
          width: 100%;
          background: #111110;
          border: 1px solid rgba(232, 224, 208, 0.2);
          color: #f5f0e8;
          padding: 10px 14px;
          font-size: 0.84rem;
          font-weight: 400;
          outline: none;
        }

        .tt-search-input:focus {
          border-color: #ff5a27;
        }

        .tt-brand-pills {
          display: flex;
          gap: 6px;
          flex-wrap: wrap;
        }

        .tt-brand-pill {
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid rgba(232, 224, 208, 0.15);
          color: rgba(232, 224, 208, 0.78);
          padding: 5px 12px;
          font-size: 0.66rem;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          cursor: pointer;
        }

        .tt-brand-pill.active {
          background: #e8e0d0;
          color: #111110;
          border-color: #e8e0d0;
        }

        .tt-picker-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 10px;
          max-height: 310px;
          overflow-y: auto;
          padding-right: 4px;
        }

        .tt-product-option {
          display: flex;
          align-items: center;
          gap: 10px;
          text-align: left;
          background: #111110;
          border: 1px solid rgba(232, 224, 208, 0.12);
          padding: 10px;
          cursor: pointer;
          transition: border-color 0.2s ease, background 0.2s ease;
        }

        .tt-product-option:hover {
          border-color: rgba(232, 224, 208, 0.35);
        }

        .tt-product-option.active {
          border-color: #ff5a27;
          background: rgba(255, 90, 39, 0.12);
        }

        .tt-option-thumb {
          width: 48px;
          height: 48px;
          object-fit: cover;
          background: #1f1f1c;
          flex-shrink: 0;
        }

        .tt-option-meta {
          display: flex;
          flex-direction: column;
          gap: 2px;
          min-width: 0;
        }

        .tt-option-brand {
          font-size: 0.58rem;
          letter-spacing: 0.14em;
          color: #ff5a27;
          text-transform: uppercase;
        }

        .tt-option-name {
          font-family: var(--font-sans);
          font-size: 0.78rem;
          font-weight: 600;
          color: #f5f0e8;
          line-height: 1.25;
        }

        .tt-option-price {
          font-size: 0.74rem;
          color: #e8e0d0;
        }

        .tt-option-mrp {
          font-size: 0.66rem;
          color: rgba(232, 224, 208, 0.45);
          text-decoration: line-through;
          margin-left: 4px;
        }

        .tt-variant-bar {
          margin-top: 16px;
          padding-top: 14px;
          border-top: 1px solid rgba(232, 224, 208, 0.08);
          display: flex;
          flex-wrap: wrap;
          gap: 16px;
        }

        .tt-variant-group {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
        }

        .tt-variant-label {
          font-size: 0.64rem;
          letter-spacing: 0.12em;
          color: rgba(232, 224, 208, 0.65);
        }

        .tt-variant-pills {
          display: flex;
          gap: 6px;
          flex-wrap: wrap;
        }

        .tt-variant-pill {
          background: rgba(255, 255, 255, 0.04);
          border: 1px solid rgba(232, 224, 208, 0.2);
          color: #e8e0d0;
          padding: 5px 11px;
          font-size: 0.68rem;
          cursor: pointer;
        }

        .tt-variant-pill.active {
          background: #ff5a27;
          border-color: #ff5a27;
          color: #111110;
        }

        .tt-ittf-tip {
          margin-top: 12px;
          font-family: var(--font-sans);
          font-size: 0.76rem;
          font-weight: 400;
          color: #f3b562;
          background: rgba(243, 181, 98, 0.08);
          border: 1px solid rgba(243, 181, 98, 0.28);
          padding: 8px 12px;
        }

        .tt-addons-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 10px;
        }

        .tt-addon-card {
          display: flex;
          align-items: center;
          gap: 10px;
          text-align: left;
          background: #111110;
          border: 1px solid rgba(232, 224, 208, 0.12);
          padding: 10px 12px;
          cursor: pointer;
        }

        .tt-addon-card.active {
          border-color: #ff5a27;
          background: rgba(255, 90, 39, 0.1);
        }

        .tt-addon-thumb {
          width: 40px;
          height: 40px;
          object-fit: cover;
          flex-shrink: 0;
        }

        .tt-addon-info {
          display: flex;
          flex-direction: column;
          gap: 2px;
          flex: 1;
          min-width: 0;
        }

        .tt-addon-name {
          font-family: var(--font-sans);
          font-size: 0.75rem;
          color: #f5f0e8;
        }

        .tt-addon-badge {
          font-size: 0.62rem;
          letter-spacing: 0.1em;
          padding: 4px 8px;
          border: 1px solid rgba(232, 224, 208, 0.22);
          color: #e8e0d0;
          flex-shrink: 0;
        }

        .tt-addon-card.active .tt-addon-badge {
          background: #ff5a27;
          border-color: #ff5a27;
          color: #111110;
        }

        /* Sticky Summary */
        .tt-builder-summary {
          position: sticky;
          top: calc(var(--nav-h, 72px) + 20px);
        }

        .tt-summary-card {
          background: #171715;
          border: 1px solid rgba(255, 90, 39, 0.38);
          padding: 22px;
          display: flex;
          flex-direction: column;
          gap: 18px;
        }

        .tt-summary-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          border-bottom: 1px solid rgba(232, 224, 208, 0.1);
          padding-bottom: 12px;
        }

        .tt-discount-pill {
          background: #ff5a27;
          color: #111110;
          font-size: 0.64rem;
          font-weight: 800;
          letter-spacing: 0.1em;
          padding: 4px 8px;
        }

        .tt-summary-lines {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .tt-summary-line {
          display: flex;
          align-items: center;
          gap: 10px;
          background: #111110;
          border: 1px solid rgba(232, 224, 208, 0.08);
          padding: 10px;
        }

        .tt-sum-thumb {
          width: 44px;
          height: 44px;
          object-fit: cover;
          flex-shrink: 0;
        }

        .tt-sum-info {
          display: flex;
          flex-direction: column;
          gap: 2px;
          flex: 1;
          min-width: 0;
        }

        .tt-sum-role {
          font-size: 0.58rem;
          letter-spacing: 0.12em;
          color: #ff5a27;
        }

        .tt-sum-name {
          font-family: var(--font-sans);
          font-size: 0.8rem;
          color: #f5f0e8;
          text-decoration: none;
          line-height: 1.25;
        }

        .tt-sum-name:hover {
          text-decoration: underline;
        }

        .tt-sum-sub {
          font-size: 0.62rem;
          color: rgba(232, 224, 208, 0.52);
        }

        .tt-sum-prices {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 2px;
          flex-shrink: 0;
        }

        .tt-sum-sale {
          font-size: 0.78rem;
          color: #f5f0e8;
        }

        .tt-sum-mrp {
          font-size: 0.64rem;
          color: rgba(232, 224, 208, 0.45);
          text-decoration: line-through;
        }

        .tt-sum-remove {
          background: none;
          border: none;
          color: rgba(232, 224, 208, 0.55);
          font-size: 0.58rem;
          letter-spacing: 0.08em;
          cursor: pointer;
          text-decoration: underline;
        }

        .tt-stats-box {
          display: flex;
          flex-direction: column;
          gap: 8px;
          padding: 12px 14px;
          background: #111110;
          border: 1px solid rgba(232, 224, 208, 0.08);
        }

        .tt-stats-title {
          font-size: 0.62rem;
          letter-spacing: 0.14em;
          color: rgba(232, 224, 208, 0.65);
          margin-bottom: 2px;
        }

        .tt-stat-row {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .tt-stat-head {
          display: flex;
          justify-content: space-between;
          font-size: 0.64rem;
          color: #e8e0d0;
        }

        .tt-stat-track {
          height: 6px;
          background: rgba(232, 224, 208, 0.12);
          overflow: hidden;
        }

        .tt-stat-fill {
          height: 100%;
          background: linear-gradient(90deg, #c9561e, #ff5a27);
          transition: width 0.35s ease;
        }

        .tt-assembly-callout {
          background: rgba(255, 90, 39, 0.1);
          border: 1px solid rgba(255, 90, 39, 0.35);
          padding: 11px 13px;
          display: flex;
          flex-direction: column;
          gap: 4px;
          font-family: var(--font-sans);
          font-size: 0.76rem;
          color: #f5f0e8;
        }

        .tt-assembly-callout span {
          font-weight: 400;
          font-size: 0.72rem;
          color: rgba(232, 224, 208, 0.78);
        }

        .tt-totals-box {
          display: flex;
          flex-direction: column;
          gap: 6px;
          border-top: 1px solid rgba(232, 224, 208, 0.1);
          padding-top: 12px;
        }

        .tt-total-row {
          display: flex;
          justify-content: space-between;
          font-size: 0.74rem;
          color: rgba(232, 224, 208, 0.75);
        }

        .tt-mrp-strike {
          text-decoration: line-through;
          color: rgba(232, 224, 208, 0.45);
        }

        .tt-total-row--savings {
          color: #7ee081;
        }

        .tt-free-tag {
          color: #ff5a27;
        }

        .tt-total-grand {
          display: flex;
          justify-content: space-between;
          align-items: baseline;
          margin-top: 6px;
          padding-top: 10px;
          border-top: 1px dashed rgba(232, 224, 208, 0.2);
          font-family: var(--font-display);
          font-size: 1.75rem;
          letter-spacing: 0.04em;
          color: #f5f0e8;
        }

        .tt-cta-stack {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .tt-cta-primary,
        .tt-cta-whatsapp,
        .tt-cta-share {
          width: 100%;
          padding: 13px 16px;
          font-size: 0.74rem;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          text-align: center;
          text-decoration: none;
          cursor: pointer;
          border: 1px solid transparent;
          transition: all 0.2s ease;
        }

        .tt-cta-primary {
          background: #ff5a27;
          color: #111110;
          font-weight: 800;
        }

        .tt-cta-primary:hover {
          background: #f5f0e8;
        }

        .tt-cta-whatsapp {
          background: #1d8f4e;
          color: #ffffff;
        }

        .tt-cta-whatsapp:hover {
          background: #22a75b;
        }

        .tt-cta-share {
          background: transparent;
          border-color: rgba(232, 224, 208, 0.25);
          color: #e8e0d0;
        }

        .tt-cta-share:hover {
          border-color: #f5f0e8;
          color: #ffffff;
        }

        /* FAQ section */
        .tt-builder-faq {
          padding: 48px 0 72px;
          border-top: 1px solid rgba(232, 224, 208, 0.1);
        }

        .tt-faq-heading {
          font-size: clamp(1.9rem, 3.2vw, 2.8rem);
          color: #f5f0e8;
          margin: 0 0 22px;
        }

        .tt-faq-list {
          display: flex;
          flex-direction: column;
          gap: 10px;
          max-width: 920px;
        }

        .tt-faq-item {
          background: #171715;
          border: 1px solid rgba(232, 224, 208, 0.12);
        }

        .tt-faq-trigger {
          width: 100%;
          background: none;
          border: none;
          color: #f5f0e8;
          padding: 16px 20px;
          text-align: left;
          font-family: var(--font-sans);
          font-size: 0.92rem;
          font-weight: 600;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 16px;
          cursor: pointer;
        }

        .tt-faq-icon {
          color: #ff5a27;
          font-size: 1.2rem;
          flex-shrink: 0;
        }

        .tt-faq-answer {
          padding: 0 20px 18px;
          margin: 0;
          font-family: var(--font-sans);
          font-weight: 400;
          font-size: 0.86rem;
          line-height: 1.65;
          color: rgba(232, 224, 208, 0.78);
        }

        @media (max-width: 980px) {
          .tt-builder-grid {
            grid-template-columns: 1fr;
          }

          .tt-builder-summary {
            position: static;
          }
        }

        @media (max-width: 680px) {
          .tt-quiz-steps {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .tt-quiz-options,
          .tt-quiz-options--3,
          .tt-picker-grid,
          .tt-addons-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
}

export default function BuilderClient({ faqs = [] }) {
  const searchParams = useSearchParams();
  const paramKey = searchParams.toString();
  const urlRef = searchParams.get('ref') || '';

  useEffect(() => {
    captureAttribution();
  }, [paramKey]);

  const initialConfig = useMemo(() => resolveInitialConfig(searchParams), [searchParams]);

  return (
    <>
      <Navbar solid />
      <main>
        <BuilderWorkbench
          key={paramKey || 'default'}
          initialConfig={initialConfig}
          urlRef={urlRef}
          faqs={faqs}
        />
      </main>
      <Footer />
    </>
  );
}

import { ALL_PRODUCTS } from '@/data/allProducts';
import { calcDiscountPercent, formatINR } from '@/utils/pricing';
import { getRubberThicknessOptions, getRubberColorOptions } from '@/utils/productOptions';

export const HANDLE_GRIPS = [
  { id: 'FL', label: 'FL (Flared)', short: 'Flared' },
  { id: 'ST', label: 'ST (Straight)', short: 'Straight' },
  { id: 'AN', label: 'AN (Anatomic)', short: 'Anatomic' },
];

const NON_BLADE_PATTERNS = [
  'protector',
  'side tap',
  'ball',
  'check sheet',
  'free chack',
  'cure water',
  'cleaner',
  'glue',
  'midi blade',
  'blade maxi',
];

export function isSelectableBlade(product) {
  if (!product || product.category !== 'Blades') return false;
  const lower = (product.name || '').toLowerCase();
  return !NON_BLADE_PATTERNS.some((kw) => lower.includes(kw));
}

export function isSelectableRubber(product) {
  return Boolean(product && product.category === 'Rubbers');
}

export function getProductById(id) {
  if (!id) return null;
  return ALL_PRODUCTS.find((p) => p.id === id) || null;
}

export function getSelectableBlades() {
  return ALL_PRODUCTS.filter(isSelectableBlade);
}

export function getSelectableRubbers() {
  return ALL_PRODUCTS.filter(isSelectableRubber);
}

const CURATED_ADDON_IDS = [
  'tt-nit-140', // Nittaku Stripe Guard Edge Tape
  'tt-tib-325', // Tibhar Soft Edge Tape
  'tt-don-242', // Donic Edge-Tape 12mm/5m
  'tt-don-234', // Donic Exclusive 3* 40+ Balls
  'tt-nit-139', // Nittaku 3 Star 40+ Balls
  'tt-tib-292', // Tibhar Rubber Cleaner VOC Free 100ml
  'tt-don-240', // Donic Formula Pro Glue 30ml
];

export function getCareAddons() {
  return CURATED_ADDON_IDS.map((id) => getProductById(id)).filter(Boolean);
}

function resolveUnitPricing(product) {
  const numericPrice = Number(product?.numericPrice) || 0;
  const mrpPrice = Number(product?.mrpPrice) || Math.round(numericPrice / 0.5292);
  return { numericPrice, mrpPrice };
}

function normalizeDefaultThickness(product, preferred) {
  const opts = getRubberThicknessOptions(product);
  if (!opts.length) return preferred || '2.0mm';
  if (preferred && opts.includes(preferred)) return preferred;
  return opts[opts.length - 1] || opts[0];
}

function normalizeDefaultColor(product, preferred) {
  const opts = getRubberColorOptions(product);
  if (!opts.length) return preferred || 'Black';
  if (preferred && opts.includes(preferred)) return preferred;
  return opts[0];
}

/**
 * Dynamically estimates Speed / Spin / Control / Dwell telemetry (0-100)
 * from the actual selected blade and rubbers so the meter reacts in real time.
 */
export function estimateSetupStats({ blade, fhRubber, bhRubber }) {
  const bladeText = `${blade?.name || ''} ${blade?.specs || ''} ${blade?.desc || ''}`.toLowerCase();
  const fhText = `${fhRubber?.name || ''} ${fhRubber?.specs || ''} ${fhRubber?.desc || ''}`.toLowerCase();
  const bhText = `${bhRubber?.name || ''} ${bhRubber?.specs || ''} ${bhRubber?.desc || ''}`.toLowerCase();

  let speed = 72;
  let spin = 78;
  let control = 84;
  let dwell = 84;

  // Blade influence
  if (bladeText.includes('zlc') || bladeText.includes('super alc') || bladeText.includes('carbospeed') || bladeText.includes('sardius')) {
    speed += 20;
    control -= 10;
    dwell -= 8;
  } else if (bladeText.includes('alc') || bladeText.includes('carbon') || bladeText.includes('innerforce') || bladeText.includes('krypto')) {
    speed += 14;
    spin += 6;
    control -= 4;
  } else if (bladeText.includes('def') || bladeText.includes('diode') || bladeText.includes('flyatt')) {
    speed -= 14;
    control += 12;
    dwell += 10;
  } else if (bladeText.includes('all') || bladeText.includes('primorac') || bladeText.includes('korbel')) {
    speed += 2;
    control += 8;
    dwell += 7;
  } else {
    speed += 8;
    spin += 4;
  }

  // Rubber influence
  const combinedRubber = `${fhText} ${bhText}`;
  if (combinedRubber.includes('dignics') || combinedRubber.includes('tenergy') || combinedRubber.includes('zyre')) {
    spin += 14;
    speed += 10;
    dwell += 4;
  } else if (combinedRubber.includes('hurricane') || combinedRubber.includes('bluegrip') || combinedRubber.includes('hybrid k3')) {
    spin += 16;
    speed += 6;
    dwell += 8;
  } else if (combinedRubber.includes('mx-p') || combinedRubber.includes('bluestorm') || combinedRubber.includes('fastarc g1')) {
    spin += 12;
    speed += 10;
  } else if (combinedRubber.includes('spike') || combinedRubber.includes('fient') || combinedRubber.includes('feint') || combinedRubber.includes('grass') || combinedRubber.includes('anti')) {
    spin += 6;
    speed -= 12;
    control += 12;
    dwell += 10;
  } else if (combinedRubber.includes('liga') || combinedRubber.includes('twingo') || combinedRubber.includes('flextra')) {
    speed -= 8;
    control += 10;
    dwell += 8;
  } else {
    spin += 8;
    speed += 4;
  }

  const clamp = (n) => Math.max(45, Math.min(99, Math.round(n)));
  return {
    speed: clamp(speed),
    spin: clamp(spin),
    control: clamp(control),
    dwell: clamp(dwell),
  };
}

const RAW_PRO_COMBOS = [
  {
    id: 's1',
    num: '001',
    budgetTier: 'under-5k',
    budgetLabel: '₹2.5k–₹5k Club All-Round',
    intent: "I'M NEW · ₹2.5K–₹5K",
    range: '₹2.5K–₹5K',
    style: 'CLUB ALL-ROUND',
    level: 'Beginner / Club',
    name: 'Club All-Round Starter',
    bladeId: 'tt-tib-261',
    fhRubberId: 'tt-don-183',
    bhRubberId: 'tt-don-184',
    fhColor: 'Black',
    fhThickness: '2.0mm',
    bhColor: 'Red',
    bhThickness: '1.8mm',
    grip: 'FL (Flared)',
    weight: '~168G',
    tags: ['5-PLY WOOD', 'HIGH CONTROL', 'BEGINNER-FRIENDLY'],
    desc: 'A forgiving 5-ply club all-round frame paired with grippy European control sheets for clean stroke development and high rally consistency.',
  },
  {
    id: 's2',
    num: '002',
    budgetTier: '5k-8k',
    budgetLabel: '₹5k–₹8k Offensive Spinner',
    intent: 'OFFENSIVE SPINNER · ₹5K–₹8K',
    range: '₹5K–₹8K',
    style: 'OFFENSIVE SPIN',
    level: 'Intermediate',
    name: 'Swedish Spin Builder',
    bladeId: 'tt-don-197',
    fhRubberId: 'tt-nit-126',
    bhRubberId: 'tt-nit-128',
    fhColor: 'Black',
    fhThickness: '2.0mm',
    bhColor: 'Red',
    bhThickness: '1.8mm',
    grip: 'FL (Flared)',
    weight: '~172G',
    tags: ['SWEDISH TOUCH', 'JAPANESE TENSOR', 'LOOP & BLOCK'],
    desc: 'Jan-Ove Waldner’s classic all-wood feel upgraded with Nittaku Fastarc S1 on forehand and Flyatt Soft on backhand for crisp topspin progression.',
  },
  {
    id: 's3',
    num: '003',
    budgetTier: '9k-12k',
    budgetLabel: '₹9k–₹12k Tournament Spin Loop',
    intent: 'TOURNAMENT SPIN · ₹9K–₹12K',
    range: '₹9K–₹12K',
    style: 'SPIN LOOP',
    level: 'Club Tournament',
    name: 'Tournament Spin Looper',
    bladeId: 'tt-tib-265',
    fhRubberId: 'tt-nit-120',
    bhRubberId: 'tt-nit-123',
    fhColor: 'Black',
    fhThickness: '2.15mm',
    bhColor: 'Red',
    bhThickness: '2.0mm',
    grip: 'FL (Flared)',
    weight: '~180G',
    tags: ['TACKY FH LOOP', 'JAPAN #1 BH', 'STATE-LEVEL SPEC'],
    desc: 'Heavy-arc Hurricane 8-80 Power on forehand plus Nittaku Fastarc G1 on backhand over Samsonov’s lively 5-ply Powerwood core.',
  },
  {
    id: 's4',
    num: '004',
    budgetTier: '10k-18k',
    budgetLabel: 'High-Speed Carbon Destroyer',
    intent: 'HIGH-SPEED CARBON',
    range: '₹10K–₹14K',
    style: 'SPEED ATTACK',
    level: 'Advanced Attacker',
    name: 'High-Speed Carbon Destroyer',
    bladeId: 'tt-don-188',
    fhRubberId: 'tt-tib-251',
    bhRubberId: 'tt-don-151',
    fhColor: 'Black',
    fhThickness: 'Max',
    bhColor: 'Red',
    bhThickness: '2.1mm',
    grip: 'FL (Flared)',
    weight: '~182G',
    tags: ['CARBON SPEED', 'MX-P CATAPULT', 'DIRECT KILL SHOT'],
    desc: 'Built for flat hits and explosive third-ball attacks: Donic Original Carbospeed loaded with Evolution MX-P and Bluestorm Z1.',
  },
  {
    id: 's5',
    num: '005',
    budgetTier: '18k-25k',
    budgetLabel: '₹18k–₹25k Pro ALC Setup',
    intent: 'PRO ALC SETUP · ₹18K–₹25K',
    range: '₹18K–₹25K',
    style: 'PRO OFFENSIVE',
    level: 'Pro / National',
    name: 'Timo Boll ALC Pro',
    bladeId: 'tt-but-065',
    fhRubberId: 'tt-but-039',
    bhRubberId: 'tt-but-039',
    fhColor: 'Black',
    fhThickness: '2.1mm',
    bhColor: 'Red',
    bhThickness: '2.1mm',
    grip: 'FL (Flared)',
    weight: '~184G',
    tags: ['ARYLATE-CARBON', 'DUAL TENERGY 05', 'WORLD TOUR SPEC'],
    desc: 'The iconic Arylate-Carbon tournament benchmark pairing Butterfly Timo Boll ALC with Spring Sponge Tenergy 05 on both wings.',
  },
  {
    id: 's6',
    num: '006',
    budgetTier: '5k-8k',
    budgetLabel: 'Modern Defender Long-Pips Setup',
    intent: 'MODERN DEFENDER',
    range: '₹7K–₹8K',
    style: 'DEFENSIVE PIPS',
    level: 'Modern Defender',
    name: 'Modern Defender Long-Pips',
    bladeId: 'tt-nit-137',
    fhRubberId: 'tt-but-023',
    bhRubberId: 'tt-don-178',
    fhColor: 'Black',
    fhThickness: '1.9mm',
    bhColor: 'Red',
    bhThickness: '0.5mm',
    grip: 'FL (Flared)',
    weight: '~165G',
    tags: ['LONG-PIPS BH', 'CHOPPING CONTROL', 'SPIN REVERSAL'],
    desc: 'Dampened carbon control with Butterfly Tackiness Chop for FH counter-looping and Donic Spike P2 long-pips for deceptive backspin chops.',
  },
];

export const PRO_COMBOS = RAW_PRO_COMBOS.map((raw) => {
  const bladeObj = getProductById(raw.bladeId);
  const fhObj = getProductById(raw.fhRubberId);
  const bhObj = getProductById(raw.bhRubberId);

  const bPricing = resolveUnitPricing(bladeObj);
  const fhPricing = resolveUnitPricing(fhObj);
  const bhPricing = resolveUnitPricing(bhObj);

  const totalNumeric = bPricing.numericPrice + fhPricing.numericPrice + bhPricing.numericPrice;
  const totalMrp = bPricing.mrpPrice + fhPricing.mrpPrice + bhPricing.mrpPrice;
  const savings = Math.max(0, totalMrp - totalNumeric);
  const discountPct = calcDiscountPercent(totalMrp, totalNumeric);

  const fhThickness = normalizeDefaultThickness(fhObj, raw.fhThickness);
  const bhThickness = normalizeDefaultThickness(bhObj, raw.bhThickness);
  const fhColor = normalizeDefaultColor(fhObj, raw.fhColor);
  const bhColor = normalizeDefaultColor(bhObj, raw.bhColor);

  return {
    ...raw,
    bladeObj,
    fhObj,
    bhObj,
    fhThickness,
    bhThickness,
    fhColor,
    bhColor,
    // Compatibility strings for ExplodedBat3D & BatCalloutOverlay
    blade: bladeObj?.name || raw.bladeId,
    fhRubber: fhObj?.name || raw.fhRubberId,
    bhRubber: bhObj?.name || raw.bhRubberId,
    bladePrice: `${formatINR(bPricing.numericPrice)} (MRP ${formatINR(bPricing.mrpPrice)})`,
    rubberPrice: `${formatINR(fhPricing.numericPrice)} (MRP ${formatINR(fhPricing.mrpPrice)})`,
    bhRubberPrice: `${formatINR(bhPricing.numericPrice)} (MRP ${formatINR(bhPricing.mrpPrice)})`,
    totalNumeric,
    totalMrp,
    savings,
    discountPct,
    totalPrice: `${formatINR(totalNumeric)} (${discountPct}% OFF)`,
    assemblyPerks: 'Free VOC-Free Assembly + Free Edge Tape',
    stats: estimateSetupStats({ blade: bladeObj, fhRubber: fhObj, bhRubber: bhObj }),
  };
});

export const QUIZ_OPTIONS = {
  budgets: [
    { id: 'under-5k', label: 'Under ₹5k', sub: 'Club starter & value builds' },
    { id: '5k-10k', label: '₹5k–₹10k', sub: 'Intermediate spin & speed' },
    { id: '10k-18k', label: '₹10k–₹18k', sub: 'Carbon tournament performers' },
    { id: 'pro-unlimited', label: 'Pro Unlimited', sub: 'ALC / ZLC & Dignics / Tenergy' },
  ],
  levels: [
    { id: 'beginner', label: 'Beginner', sub: 'Building clean fundamentals & touch' },
    { id: 'intermediate', label: 'Intermediate', sub: 'Consistent topspin & footwork' },
    { id: 'tournament', label: 'Club Tournament', sub: 'Ranked league & state play' },
  ],
  styles: [
    { id: 'spin-loop', label: 'Spin Loop', sub: 'High-arc topspin & heavy serve spin' },
    { id: 'fast-attack', label: 'Fast Attack', sub: 'Direct drives, blocks & flat kills' },
    { id: 'all-round', label: 'All-Round Control', sub: 'Balanced placement & rally touch' },
    { id: 'defensive-pips', label: 'Defensive Pips', sub: 'Chopping & spin variation' },
  ],
  grips: HANDLE_GRIPS,
  thicknesses: [
    { id: '1.9mm', label: '1.9mm Control', sub: 'Extra dwell time & placement' },
    { id: '2.1mm', label: '2.1mm / Max Power', sub: 'Maximum catapult & topspin speed' },
  ],
};

/**
 * Maps quiz choices (budgetTier, level, style) to verified ALL_PRODUCTS SKU triplets.
 */
export const QUIZ_RECOMMENDATIONS = {
  'under-5k': {
    'spin-loop': { bladeId: 'tt-tib-264', fhRubberId: 'tt-nit-128', bhRubberId: 'tt-don-183', reason: 'Offensive 5-ply wood with Flyatt Soft FH grip and Liga BH stability under ₹5,700.' },
    'fast-attack': { bladeId: 'tt-don-201', fhRubberId: 'tt-tib-259', bhRubberId: 'tt-don-183', reason: 'Testra Carbon punch paired with Tibhar Game and Donic Liga for fast direct drives.' },
    'all-round': { bladeId: 'tt-tib-261', fhRubberId: 'tt-don-183', bhRubberId: 'tt-don-184', reason: 'Ideal ₹4.4k Club All-Round build for clean strokes, blocking, and high control.' },
    'defensive-pips': { bladeId: 'tt-tib-261', fhRubberId: 'tt-don-183', bhRubberId: 'tt-don-178', reason: 'Controlled all-wood touch with Donic Spike P2 long-pips for disruptive chop variation.' },
  },
  '5k-10k': {
    'spin-loop': { bladeId: 'tt-tib-265', fhRubberId: 'tt-nit-120', bhRubberId: 'tt-nit-123', reason: 'Tournament-favorite Powerwood paired with Hurricane 8-80 Power FH and Fastarc G1 BH.' },
    'fast-attack': { bladeId: 'tt-don-188', fhRubberId: 'tt-don-151', bhRubberId: 'tt-nit-126', reason: 'Carbospeed pace with Bluestorm Z1 explosive sponge and forgiving Fastarc S1 backhand.' },
    'all-round': { bladeId: 'tt-don-197', fhRubberId: 'tt-nit-126', bhRubberId: 'tt-nit-128', reason: 'Waldner Allplay touch upgraded with Japanese Tensor rubbers for balanced versatility.' },
    'defensive-pips': { bladeId: 'tt-nit-137', fhRubberId: 'tt-but-023', bhRubberId: 'tt-don-178', reason: 'Modern Defender pairing: Tackiness Chop FH + Spike P2 long-pips BH on Flyatt Carbon.' },
  },
  '10k-18k': {
    'spin-loop': { bladeId: 'tt-but-053', fhRubberId: 'tt-but-034', bhRubberId: 'tt-nit-123', reason: 'Butterfly Korbel wood resonance with hybrid Glayzer 09C FH and Fastarc G1 BH.' },
    'fast-attack': { bladeId: 'tt-don-188', fhRubberId: 'tt-tib-251', bhRubberId: 'tt-don-151', reason: 'High-Speed Carbon Destroyer: Carbospeed + Evolution MX-P + Bluestorm Z1.' },
    'all-round': { bladeId: 'tt-nit-131', fhRubberId: 'tt-nit-123', bhRubberId: 'tt-don-170', reason: 'Nittaku Acoustic luthier wood feel with Fastarc G1 and Donic Baracuda spin precision.' },
    'defensive-pips': { bladeId: 'tt-but-052', fhRubberId: 'tt-but-023', bhRubberId: 'tt-but-025', reason: 'Butterfly Diode V pro chopper frame with Tackiness Chop FH and Feint Long II BH.' },
  },
  'pro-unlimited': {
    'spin-loop': { bladeId: 'tt-but-065', fhRubberId: 'tt-but-045', bhRubberId: 'tt-but-039', reason: 'World-tour lethal spin: Timo Boll ALC + Dignics 09C tacky FH + Tenergy 05 BH.' },
    'fast-attack': { bladeId: 'tt-but-063', fhRubberId: 'tt-but-043', bhRubberId: 'tt-but-040', reason: 'Viscaria ALC speed machine with Dignics 05 FH and Tenergy 64 fast-arc BH.' },
    'all-round': { bladeId: 'tt-but-064', fhRubberId: 'tt-but-039', bhRubberId: 'tt-but-119', reason: 'Ovtcharov Innerforce ALC dwell control with Tenergy 05 FH and softer Tenergy 05 FX BH.' },
    'defensive-pips': { bladeId: 'tt-but-056', fhRubberId: 'tt-but-039', bhRubberId: 'tt-tib-257', reason: 'Modern pro chopper: Butterfly Diode Pro + Tenergy 05 FH counter-loop + Grass D.Techs BH.' },
  },
};

export function recommendSetup({
  budgetTier = '5k-10k',
  level = 'intermediate',
  style = 'spin-loop',
  grip = 'FL (Flared)',
  thickness = '2.1mm',
} = {}) {
  let effectiveBudget = budgetTier;
  // Gently align if beginner picked Pro Unlimited? No—respect explicit user budget choice,
  // only fallback gracefully on unknown keys.
  const tierMap = QUIZ_RECOMMENDATIONS[effectiveBudget] || QUIZ_RECOMMENDATIONS['5k-10k'];
  const pick = tierMap[style] || tierMap['spin-loop'];

  const blade = getProductById(pick.bladeId) || getSelectableBlades()[0];
  const fhRubber = getProductById(pick.fhRubberId) || getSelectableRubbers()[0];
  const bhRubber = getProductById(pick.bhRubberId) || getSelectableRubbers()[0];

  const isControlBias = thickness === '1.9mm' || level === 'beginner';
  const fhThickness = normalizeDefaultThickness(
    fhRubber,
    isControlBias ? getRubberThicknessOptions(fhRubber)[0] : thickness
  );
  const bhThickness = normalizeDefaultThickness(
    bhRubber,
    isControlBias ? getRubberThicknessOptions(bhRubber)[0] : thickness
  );

  const fhColor = normalizeDefaultColor(fhRubber, 'Black');
  const bhColor = normalizeDefaultColor(bhRubber, 'Red');

  const bP = resolveUnitPricing(blade);
  const fhP = resolveUnitPricing(fhRubber);
  const bhP = resolveUnitPricing(bhRubber);
  const totalPrice = bP.numericPrice + fhP.numericPrice + bhP.numericPrice;
  const totalMrp = bP.mrpPrice + fhP.mrpPrice + bhP.mrpPrice;
  const savings = Math.max(0, totalMrp - totalPrice);
  const discountPct = calcDiscountPercent(totalMrp, totalPrice);

  return {
    blade,
    fhRubber,
    bhRubber,
    grip,
    fhColor,
    fhThickness,
    bhColor,
    bhThickness,
    reason: pick.reason,
    totalPrice,
    totalMrp,
    savings,
    discountPct,
    stats: estimateSetupStats({ blade, fhRubber, bhRubber }),
  };
}

/**
 * Converts a custom 3-piece (+ optional add-on) setup into persistent cart line items
 * with distinct `variantKey`s so identical FH/BH rubber SKUs remain separate bag rows.
 */
export function buildCartItemsFromSetup({
  blade,
  fhRubber,
  bhRubber,
  grip = 'FL (Flared)',
  fhColor = 'Black',
  fhThickness = '2.1mm',
  bhColor = 'Red',
  bhThickness = '2.1mm',
  addons = [],
  assemblyLabel = 'Free VOC-Free Assembly + Edge Tape',
}) {
  const items = [];

  if (blade) {
    items.push({
      ...blade,
      qty: 1,
      variantKey: `${blade.id}::blade::${grip}`,
      variantLabel: `Blade · ${grip} · ${assemblyLabel}`,
      selectedOptions: {
        Role: 'Blade Core',
        Grip: grip,
        Assembly: 'VOC-Free Gluing Included',
      },
    });
  }

  if (fhRubber) {
    items.push({
      ...fhRubber,
      qty: 1,
      variantKey: `${fhRubber.id}::FH::${fhColor}::${fhThickness}`,
      variantLabel: `Forehand · ${fhColor} · ${fhThickness}`,
      selectedOptions: {
        Side: 'Forehand (FH)',
        Color: fhColor,
        Thickness: fhThickness,
      },
    });
  }

  if (bhRubber) {
    items.push({
      ...bhRubber,
      qty: 1,
      variantKey: `${bhRubber.id}::BH::${bhColor}::${bhThickness}`,
      variantLabel: `Backhand · ${bhColor} · ${bhThickness}`,
      selectedOptions: {
        Side: 'Backhand (BH)',
        Color: bhColor,
        Thickness: bhThickness,
      },
    });
  }

  if (Array.isArray(addons)) {
    addons.forEach((addon) => {
      if (!addon) return;
      items.push({
        ...addon,
        qty: 1,
        variantKey: `${addon.id}::addon`,
        variantLabel: 'Setup Add-On',
      });
    });
  }

  return items;
}

/**
 * Merges new setup items into a persistent cart array respecting `variantKey`.
 */
export function mergeSetupIntoCart(prevCart, newItems) {
  const next = Array.isArray(prevCart) ? [...prevCart] : [];
  newItems.forEach((incoming) => {
    const key = incoming.variantKey || incoming.id;
    const idx = next.findIndex((item) => (item.variantKey || item.id) === key);
    if (idx >= 0) {
      next[idx] = { ...next[idx], qty: (next[idx].qty || 1) + (incoming.qty || 1) };
    } else {
      next.push(incoming);
    }
  });
  return next;
}

export function getBuilderWhatsAppUrl({
  blade,
  fhRubber,
  bhRubber,
  grip = 'FL (Flared)',
  fhColor = 'Black',
  fhThickness = '2.1mm',
  bhColor = 'Red',
  bhThickness = '2.1mm',
  addons = [],
  totalPrice = 0,
  totalMrp = 0,
  savings = 0,
  shareUrl = '',
}) {
  const addonLines =
    addons.length > 0
      ? `\n🧩 *Add-Ons:*\n${addons.map((a) => `• ${a.name} (${formatINR(a.numericPrice)})`).join('\n')}`
      : '';

  const message = `Hi TableTrex! 👋

I built a custom 3-piece racket setup on TableTrex Builder and would like to order it:

🪵 *Blade:* ${blade?.name || 'Custom Blade'} (${formatINR(blade?.numericPrice)})
   • Handle Grip: ${grip}
🔴 *Forehand Rubber:* ${fhRubber?.name || 'Custom FH'} (${formatINR(fhRubber?.numericPrice)})
   • Color & Sponge: ${fhColor} · ${fhThickness}
⚫ *Backhand Rubber:* ${bhRubber?.name || 'Custom BH'} (${formatINR(bhRubber?.numericPrice)})
   • Color & Sponge: ${bhColor} · ${bhThickness}${addonLines}

-----------------------------------
💰 *Combined Price:* ${formatINR(totalPrice)} (MRP ${formatINR(totalMrp)} · Save ${formatINR(savings)})
🛠️ *Workshop Service:* Free VOC-Free Assembly + Flush Cut + Branded Edge Tape
🚚 *Shipping:* Free Insured Pan-India Express Shipping (₹0)
${shareUrl ? `🔗 *Setup Link:* ${shareUrl}\n` : ''}
Please confirm stock and share UPI / payment details for dispatch. Thank you!`;

  return `https://wa.me/917249821567?text=${encodeURIComponent(message)}`;
}

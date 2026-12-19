/**
 * Resolves valid selectable options per product so option buttons are only
 * shown when a product genuinely has multiple variants.
 */

export function getRubberThicknessOptions(product) {
  if (!product || !product.category?.toLowerCase().includes('rubber')) return [];
  const name = product.name.toLowerCase().replace(/\s+/g, ' ').trim();

  // Explicit single-thickness models
  if (name.includes('piranja')) return ['1.2mm'];

  // Explicit 2-thickness models from packaging/catalog
  if (name.includes('liga')) return ['1.8mm', '2.0mm'];
  if (name.includes('zyre 03')) return ['2.5mm', '2.7mm'];

  // Butterfly rubbers
  if (product.brand?.toLowerCase() === 'butterfly') {
    if (name.includes('fient long') || name.includes('feint long')) {
      return ['0.5mm', '1.1mm', '1.3mm'];
    }
    if (name.includes('super anti')) return ['1.5mm', '1.9mm'];
    if (name.includes('tackness') || name.includes('tackiness')) return ['1.5mm', '1.9mm'];
    if (name.includes('tenergy')) return ['1.7mm', '1.9mm', '2.1mm'];
    return ['1.9mm', '2.1mm'];
  }

  // Nittaku rubbers
  if (product.brand?.toLowerCase() === 'nittaku') {
    if (name.includes('hurricane')) return ['2.0mm', '2.15mm'];
    if (name.includes('fastarc')) return ['1.8mm', '2.0mm', 'Max'];
    if (name.includes('genextion') || name.includes('hammond')) return ['2.0mm', '2.1mm (Max)'];
    return ['1.8mm', '2.0mm'];
  }

  // Tibhar rubbers
  if (product.brand?.toLowerCase() === 'tibhar') {
    if (name.includes('grass d.tecs') || name.includes('grass d.techs')) return ['OX (No Sponge)', '0.5mm', '1.2mm'];
    if (name.includes('speedy soft')) return ['1.5mm', '2.0mm'];
    if (name.includes('game')) return ['1.8mm', '2.0mm'];
    return ['2.0mm', 'Max'];
  }

  // Donic rubbers
  if (product.brand?.toLowerCase() === 'donic') {
    if (name.includes('spike p1') || name.includes('spike p2')) return ['0.5mm', '1.0mm'];
    if (name.includes('twingo')) return ['1.8mm', '2.0mm'];
    if (name.includes('bluestorm') || name.includes('bluestrorm')) return ['1.9mm', '2.1mm', 'Max+'];
    if (name.includes('baracuda') || name.includes('barracudda')) return ['1.8mm', '2.0mm', 'Max'];
    if (
      name.includes('bluestar') ||
      name.includes('bluegrip c') ||
      name.includes('bluegrip j') ||
      name.includes('bluegrip r') ||
      name.includes('s1 turbo') ||
      name.includes('x1 turbo')
    ) {
      return ['2.0mm', 'Max'];
    }
    return ['1.8mm', '2.0mm', 'Max'];
  }

  return ['1.8mm', '2.0mm'];
}

export function getRubberColorOptions(product) {
  if (!product || !product.category?.toLowerCase().includes('rubber')) return [];
  const name = product.name.toLowerCase().replace(/\s+/g, ' ').trim();
  const brand = (product.brand || '').toLowerCase();

  if (brand === 'tibhar') {
    if (name.includes('quantum x pro')) return ['Black', 'Red', 'Blue', 'Pink', 'Violet'];
    if (name.includes('grass d.tecs') || name.includes('grass d.techs')) return ['Black', 'Red', 'Green'];
    if (name.includes('tibhar game')) return ['Black', 'Red', 'Blue', 'Green', 'Pink', 'Violet'];
    return ['Black', 'Red'];
  }

  if (brand === 'donic') {
    if ((name.includes('baracuda') || name.includes('barracudda')) && !name.includes('big slam')) {
      return ['Black', 'Red', 'Blue', 'Pink', 'Violet'];
    }
    if (name.includes('acuda s1') && !name.includes('turbo')) {
      return ['Black', 'Red', 'Blue', 'Pink'];
    }
    if (name.includes('acuda s2')) {
      return ['Black', 'Red', 'Blue', 'Pink', 'Violet'];
    }
    if (
      name.includes('bluestorm z1') ||
      name.includes('bluestrorm z1') ||
      name.includes('bluestorm z2') ||
      name.includes('bluestrorm z2') ||
      name.includes('bluestorm z3') ||
      name.includes('bluestrorm z3') ||
      name.includes('bluestar a1')
    ) {
      return ['Black', 'Red', 'Blue'];
    }
    return ['Black', 'Red'];
  }

  // Victas rubbers
  if (brand === 'victas') {
    if (name.includes('v>15 extra') || name.includes('v>22 double extra')) {
      return ['Black', 'Red', 'Blue'];
    }
    return ['Black', 'Red'];
  }

  // Joola Dynaryz rubbers
  if (brand === 'joola') {
    if (name.includes('dynaryz acc') || name.includes('dynaryz agr') || name.includes('dynaryz inferno')) {
      return ['Black', 'Red', 'Violet'];
    }
    return ['Black', 'Red'];
  }

  // Andro rubbers (selected models ship in Green or Blue per stock sheet)
  if (brand === 'andro') {
    if (name.includes('hexer grip') || name.includes('r48')) return ['Black', 'Red', 'Green'];
    if (name.includes('hexer duro')) return ['Black', 'Red', 'Blue'];
    if (name.includes('good')) return ['Black', 'Red', 'Green'];
    return ['Black', 'Red'];
  }

  // Materialspezialist rubbers (per stock sheet colors)
  if (brand === 'materialspezialist') {
    if (name.includes('kamikaze')) return ['Black', 'Red', 'Green'];
    if (name.includes('spinfire')) return ['Black', 'Red', 'Green', 'Violet'];
    return ['Black', 'Red'];
  }

  // Yinhe & Dawei (per stock sheet colors)
  if (brand === 'yinhe' && name.includes('moxa')) return ['Black', 'Red', 'Green', 'Blue'];
  if (brand === 'dawei') return ['Black', 'Red', 'Green'];

  // Other brands ship in Black & Red
  return ['Black', 'Red'];
}

export function getBladeGripOptions() {
  return [];
}

const CARE_COLOR_KEYWORDS = new Set([
  'blue',
  'red',
  'black',
  'white',
  'yellow',
  'neon',
  'green',
  'pink',
  'orange',
  'violet',
  'purple',
  'grey',
  'gray',
  'navy',
  'gold',
  'silver',
]);

function looksLikeColorOption(token) {
  const words = token.toLowerCase().split(/[\s/]+/).filter(Boolean);
  return words.length > 0 && words.every((w) => CARE_COLOR_KEYWORDS.has(w));
}

export function getCareColorOptions(product) {
  if (!product || product.category !== 'Care & Glue') return [];
  const name = (product.name || '').replace(/\s+/g, ' ').trim();

  const parenMatches = name.match(/\(([^)]+)\)/g) || [];
  for (const group of parenMatches) {
    const inner = group.slice(1, -1);
    if (!inner.includes(',')) continue;
    const parts = inner.split(',').map((p) => p.trim()).filter(Boolean);
    if (parts.length > 1 && parts.every(looksLikeColorOption)) {
      return parts;
    }
  }

  const slashColorMatch = name.match(/\b([A-Za-z]+\/[A-Za-z]+)$/);
  if (slashColorMatch) {
    const parts = slashColorMatch[1].split('/').map((p) => p.trim()).filter(Boolean);
    if (parts.length > 1 && parts.every(looksLikeColorOption)) {
      return parts;
    }
  }

  return [];
}

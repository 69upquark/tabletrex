/* ─── Shared Product Search & Relevance Ranking Utility ─── */

const SPELLING_ALIASES = [
  ['innerforace', 'innerforce'],
  ['outerfforce', 'outerforce'],
  ['fient', 'feint'],
  ['tackness', 'tackiness'],
  ['barracudda', 'baracuda'],
  ['bluestrorm', 'bluestorm'],
  ['appelgreen', 'appelgren'],
  ['divode', 'diode'],
  ['bugler', 'bugller'],
  ['revolida', 'revoldia'],
  ['tokozama', 'tomokazu'],
  ['konglin', 'kong linghui'],
  ['d.techs', 'd.tecs'],
  ['check sheet', 'chack sheet'],
  ['free check', 'free chack'],
  ['side tap', 'side tape'],
  ['person', 'persson'],
];

const PLURAL_WORDS = [
  ['balls', 'ball'],
  ['blades', 'blade'],
  ['rubbers', 'rubber'],
  ['rackets', 'racket'],
  ['bats', 'bat'],
];

function applyAliases(raw) {
  let s = (raw || '').toLowerCase();
  for (const [wrong, right] of SPELLING_ALIASES) {
    if (s.includes(wrong)) {
      s = s.split(wrong).join(right);
    }
  }
  // Normalize star ratings for table tennis balls (e.g. 3* / *** -> 3 star)
  s = s.replace(/\*\*\*/g, ' 3 star ');
  s = s.replace(/(\d)\s*\*/g, ' $1 star ');
  s = s.replace(/\b(\d)star\b/g, '$1 star');
  for (const [plural, singular] of PLURAL_WORDS) {
    s = s.replace(new RegExp(`\\b${plural}\\b`, 'g'), singular);
  }
  return s;
}

/**
 * Normalizes spacing, hyphens, `+`, and dots for compact token comparison
 * (e.g. "Dignics 09C" -> "dignics09c", "Evolution MX-P" -> "evolutionmxp", "P 40 +" -> "p40")
 */
export function normalizeCompact(str) {
  return applyAliases(str).replace(/[^a-z0-9]/g, '');
}

/**
 * Normalizes into space-separated alphanumeric tokens.
 */
export function normalizeSpaced(str) {
  return applyAliases(str)
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function stripLeadingBrand(name, brand) {
  const n = (name || '').trim();
  const b = (brand || '').trim();
  if (!b) return n;
  const lowerN = n.toLowerCase();
  const lowerB = b.toLowerCase();
  if (lowerN.startsWith(lowerB)) {
    return n.slice(b.length).trim();
  }
  return n;
}

function hasWholeWordMatch(spacedText, spacedNeedle) {
  if (!spacedText || !spacedNeedle) return false;
  const escaped = spacedNeedle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?:^|\\s)${escaped}(?:$|\\s)`).test(spacedText);
}

/**
 * Searches and ranks products without ever matching currency price substrings.
 * @param {Array} products
 * @param {string} query
 * @returns {Array}
 */
export function searchProducts(products, query) {
  if (!Array.isArray(products)) return [];
  const rawQuery = (query || '').trim();
  if (!rawQuery) return products;

  const compactQuery = normalizeCompact(rawQuery);
  const spacedQuery = normalizeSpaced(rawQuery);
  const queryWords = spacedQuery.split(/\s+/).filter(Boolean);

  if (!compactQuery && queryWords.length === 0) {
    return products;
  }

  const scored = [];

  for (const product of products) {
    const name = product?.name || '';
    const brand = product?.brand || '';
    const category = product?.category || '';
    const specs = product?.specs || '';

    const nameNoBrand = stripLeadingBrand(name, brand);
    const compactName = normalizeCompact(name);
    const compactNameNoBrand = normalizeCompact(nameNoBrand);
    const spacedName = normalizeSpaced(name);
    const spacedNameNoBrand = normalizeSpaced(nameNoBrand);

    // Intentionally exclude price/mrp fields so currency substrings never match text queries
    const metaText = `${brand} ${category} ${specs}`;
    const compactMeta = normalizeCompact(metaText);
    const spacedMeta = normalizeSpaced(metaText);

    const allWordsInName =
      queryWords.length > 0 &&
      queryWords.every((w) => spacedName.includes(w) || compactName.includes(w));

    const allWordsAcrossFields =
      queryWords.length > 0 &&
      queryWords.every(
        (w) =>
          spacedName.includes(w) ||
          compactName.includes(w) ||
          spacedMeta.includes(w) ||
          compactMeta.includes(w)
      );

    const phraseInName =
      compactQuery.length > 0 &&
      (compactName.includes(compactQuery) || spacedName.includes(spacedQuery));

    const phraseInMeta =
      compactQuery.length > 0 &&
      (compactMeta.includes(compactQuery) || spacedMeta.includes(spacedQuery));

    if (!phraseInName && !allWordsInName && !allWordsAcrossFields && !phraseInMeta) {
      continue;
    }

    let score = 0;

    if (
      compactQuery &&
      (compactName === compactQuery || compactNameNoBrand === compactQuery)
    ) {
      // Exact match on product name (with or without leading brand)
      score = 600;
    } else if (
      compactQuery &&
      (compactName.startsWith(compactQuery) ||
        compactNameNoBrand.startsWith(compactQuery) ||
        (spacedQuery &&
          (spacedName.startsWith(spacedQuery) || spacedNameNoBrand.startsWith(spacedQuery))))
    ) {
      // Starts-with match on product name
      score = 500;
    } else if (phraseInName) {
      // Contiguous phrase match inside product name
      score = 400;
      if (hasWholeWordMatch(spacedName, spacedQuery)) {
        score += 40;
      }
    } else if (allWordsInName) {
      // All query tokens appear inside product name
      score = 300;
    } else {
      // Brand / category / specs match (with partial name boost if any token hits name)
      const anyWordInName = queryWords.some(
        (w) => spacedName.includes(w) || compactName.includes(w)
      );
      score = anyWordInName ? 200 : 100;
    }

    scored.push({ product, score });
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return (b.product.reviews || 0) - (a.product.reviews || 0);
  });

  return scored.map((entry) => entry.product);
}

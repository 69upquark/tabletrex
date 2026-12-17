import { ALL_PRODUCTS } from '@/data/allProducts';

const EXPLICIT_ALIASES = {
  'butterfly primorac classic': 'tt-but-049',
  'butterfly petr korbel': 'tt-but-053',
  'butterfly timo boll alc': 'tt-but-065',
  'butterfly dignics 09c': 'tt-but-045',
  'nittaku fastarc g-1': 'tt-nit-123',
  'fastarc g-1': 'tt-nit-123',
  'nittaku moristo sp ax': 'tt-nit-125',
  'donic appelgren allplay': 'tt-don-207',
  'donic baracuda': 'tt-don-170',
  'samsonov stratus powerwood': 'tt-tib-265',
  'waldner ultrasenso carbon': 'tt-don-194',
  'waldner black devil': 'tt-don-193',
  'waldner 400': 'tt-don-222',
  'waldner 500': 'tt-don-221',
  'waldner 600': 'tt-don-220',
  'waldner 700': 'tt-don-219',
  'waldner 800': 'tt-don-218',
  'waldner 900': 'tt-don-217',
  'waldner 1000': 'tt-don-216',
  'waldner 3000': 'tt-don-215',
  'waldner 5000': 'tt-don-214',
  'top team 300': 'tt-don-223',
};

const norm = (s) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

function pickClosestMatch(candidates, target) {
  if (!candidates.length) return null;
  let best = candidates[0];
  let bestDelta = Math.abs(norm(best.name).length - target.length);
  for (let i = 1; i < candidates.length; i += 1) {
    const delta = Math.abs(norm(candidates[i].name).length - target.length);
    if (delta < bestDelta) {
      best = candidates[i];
      bestDelta = delta;
    }
  }
  return best;
}

export function getProductIdByName(name) {
  if (!name) return null;
  const lower = name.trim().toLowerCase();
  if (EXPLICIT_ALIASES[lower]) return EXPLICIT_ALIASES[lower];

  const target = norm(name);
  if (!target) return null;

  const exact = ALL_PRODUCTS.find((p) => norm(p.name) === target);
  if (exact) return exact.id;

  const partialMatches = ALL_PRODUCTS.filter((p) => norm(p.name).includes(target));
  if (partialMatches.length > 0) {
    return pickClosestMatch(partialMatches, target).id;
  }

  const stripped = target.replace(/^(donic|nittaku|butterfly|tibhar|looop)/, '');
  if (stripped) {
    const strippedMatches = ALL_PRODUCTS.filter((p) => norm(p.name).includes(stripped));
    if (strippedMatches.length > 0) {
      return pickClosestMatch(strippedMatches, stripped).id;
    }
  }
  return null;
}

export function getProductHref(name, brand) {
  const id = getProductIdByName(name);
  if (id) return `/products/${id}`;
  if (brand) {
    const formattedBrand = brand.charAt(0).toUpperCase() + brand.slice(1).toLowerCase();
    return `/products?brand=${encodeURIComponent(formattedBrand)}`;
  }
  return '/products';
}

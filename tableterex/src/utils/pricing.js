/**
 * Pricing Formula:
 * - Buy Cost = MRP - 58% (0.42 * MRP)
 * - Landed Cost (+5% GST) = 0.42 * 1.05 * MRP = 0.441 * MRP
 * - Selling Price (+20% markup on landed cost) = 0.441 * 1.20 * MRP = 0.5292 * MRP (~47% OFF MRP)
 */

export const SALE_MULTIPLIER = 0.42 * 1.05 * 1.2; // 0.5292

export function calcSalePrice(mrp) {
  return Math.round(mrp * SALE_MULTIPLIER);
}

export function calcDiscountPercent(mrp, salePrice) {
  if (!mrp || mrp <= 0) return 0;
  return Math.round(((mrp - salePrice) / mrp) * 100);
}

export function formatINR(amount, withDecimals = false) {
  const num = Number(amount) || 0;
  return `₹${num.toLocaleString('en-IN')}${withDecimals ? '.00' : ''}`;
}

export function formatMrpSaleTag(mrp) {
  const sale = calcSalePrice(mrp);
  const pct = calcDiscountPercent(mrp, sale);
  return `${formatINR(sale)} (${pct}% OFF MRP ${formatINR(mrp)})`;
}

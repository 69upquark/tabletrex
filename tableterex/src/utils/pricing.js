/**
 * Catalog Pricing & INR Formatting Utilities
 */

export const SALE_MULTIPLIER = 0.5292;

export function inferMrpFromSale(salePrice, explicitMrp) {
  const mrpNum = Number(explicitMrp);
  if (Number.isFinite(mrpNum) && mrpNum > 0) {
    return Math.round(mrpNum);
  }
  const saleNum = Number(salePrice);
  if (!Number.isFinite(saleNum) || saleNum <= 0) {
    return 0;
  }
  return Math.round(saleNum / SALE_MULTIPLIER);
}

export function calcSalePrice(mrp) {
  const mrpNum = Number(mrp);
  if (!Number.isFinite(mrpNum) || mrpNum <= 0) return 0;
  return Math.round(mrpNum * SALE_MULTIPLIER);
}

export function calcDiscountPercent(mrp, salePrice) {
  const mrpNum = Number(mrp);
  const saleNum = Number(salePrice);
  if (!Number.isFinite(mrpNum) || mrpNum <= 0 || !Number.isFinite(saleNum) || saleNum >= mrpNum) {
    return 0;
  }
  return Math.max(0, Math.round(((mrpNum - saleNum) / mrpNum) * 100));
}

export function formatINR(amount, withDecimals = false) {
  const num = Number(amount);
  const safeNum = Number.isFinite(num) ? num : 0;
  return `₹${safeNum.toLocaleString('en-IN')}${withDecimals ? '.00' : ''}`;
}

export function formatMrpSaleTag(mrp) {
  const sale = calcSalePrice(mrp);
  const pct = calcDiscountPercent(mrp, sale);
  return `${formatINR(sale)} (${pct}% OFF MRP ${formatINR(mrp)})`;
}

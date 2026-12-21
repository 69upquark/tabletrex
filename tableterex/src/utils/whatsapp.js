/* ─── Official WhatsApp Click-to-Chat Helper (100% Free wa.me API) ─── */

export const WHATSAPP_PHONE = '917249821567';
export const ORDER_EMAIL = 'hello@tabletrex.in';

/**
 * Detects desktop browsers so WhatsApp links can open WhatsApp Web directly
 * instead of bouncing through wa.me's native-app prompt.
 */
export function isDesktopBrowser() {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
  return !isMobile;
}

/**
 * Converts a wa.me URL into a direct web.whatsapp.com/send URL on desktop.
 */
export function toWhatsAppWebUrl(href) {
  if (!href || typeof href !== 'string') return href;
  try {
    const url = new URL(href);
    if (url.hostname !== 'wa.me' && url.hostname !== 'www.wa.me') return href;
    const phone = url.pathname.replace(/^\//, '').replace(/\D/g, '');
    const text = url.searchParams.get('text') || '';
    const params = new URLSearchParams();
    if (phone) params.set('phone', phone);
    if (text) params.set('text', text);
    return `https://web.whatsapp.com/send?${params.toString()}`;
  } catch {
    return href;
  }
}

function getAttributionTag() {
  if (typeof window === 'undefined') return '';
  try {
    const raw = window.localStorage.getItem('tabletrex_attrib_v1');
    if (!raw) return '';
    const trimmed = raw.trim();
    if (!trimmed) return '';
    if (trimmed.startsWith('{')) {
      const data = JSON.parse(trimmed);
      const src = data.src || data.source || data.utm_source || '';
      const camp = data.camp || data.campaign || data.utm_campaign || '';
      const ref = data.ref || data.referrer || data.medium || data.utm_medium || '';
      if (!src && !camp && !ref) return '';
      return `[Ref: ${src || 'direct'}/${camp || '-'}/${ref || '-'}]`;
    }
    return `[Ref: ${trimmed}]`;
  } catch {
    return '';
  }
}

/**
 * Builds a direct WhatsApp click-to-chat URL with pre-filled inquiry / order text
 */
export function getWhatsAppProductUrl(product, selectedOptions = {}, qty = 1) {
  if (!product) {
    return `https://wa.me/${WHATSAPP_PHONE}`;
  }

  const parsedQtyFromOpts = parseInt(String(selectedOptions?.Quantity || ''), 10);
  const safeQty = Math.max(
    1,
    Number(qty) > 1
      ? Number(qty)
      : Number.isFinite(parsedQtyFromOpts) && parsedQtyFromOpts > 0
        ? parsedQtyFromOpts
        : Number(qty) || 1
  );

  const unitPrice = Number(product.numericPrice) || 0;
  const lineTotalText =
    unitPrice > 0
      ? `₹${(unitPrice * safeQty).toLocaleString('en-IN')}.00`
      : product.price || 'Price on request';

  const optionsEntries = Object.entries(selectedOptions || {}).filter(([, val]) => Boolean(val));
  const optionsText =
    optionsEntries.length > 0
      ? optionsEntries.map(([key, val]) => `• *${key}:* ${val}`).join('\n')
      : '';

  const attribTag = getAttributionTag();

  const message = [
    'Hi TableTrex! 👋',
    '',
    'I would like to order / inquire about this product from your official store:',
    '',
    `🏓 *Product:* ${product.name}`,
    `🔢 *Quantity:* ${safeQty}`,
    `💰 *Line Total:* ${lineTotalText}`,
    `🏷️ *Brand:* ${product.brand}`,
    `📁 *Category:* ${product.category}`,
    product.specs ? `📦 *Specs:* ${product.specs}` : null,
    optionsText ? `\n*Selected Options:*\n${optionsText}` : null,
    '',
    '-----------------------------------',
    '🚚 *Shipping:* Insured Pan-India Express Courier',
    '*Please help me with:*',
    '[1] Confirm availability for Pan-India express dispatch',
    '[2] Payment details (UPI / Netbanking / Cards / COD)',
    '[3] Free professional VOC-free rubber assembly & gluing',
    '',
    'Thank you!',
    attribTag || null,
  ]
    .filter((line) => line !== null)
    .join('\n');

  return `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(message)}`;
}

/**
 * Builds the plain-text order summary shared by WhatsApp, Email, and Copy Order.
 */
export function getCartOrderText(cartItems = [], subtotal = 0, meta = {}) {
  const items = Array.isArray(cartItems) ? cartItems : [];

  const itemList = items
    .map((item, index) => {
      const itemQty = Math.max(1, Number(item?.qty) || 1);
      const unitPrice = Number(item?.numericPrice) || 0;
      const lineTotal =
        unitPrice > 0
          ? `₹${(unitPrice * itemQty).toLocaleString('en-IN')}`
          : item?.price || '₹0';
      const optParts = Object.entries(item?.selectedOptions || {})
        .filter(([, val]) => Boolean(val))
        .map(([key, val]) => `${key}: ${val}`);
      const optText = optParts.length > 0 ? ` [${optParts.join(', ')}]` : '';

      return `${index + 1}. ${item?.name || 'Product'} (${item?.brand || 'TableTrex'})${optText} × ${itemQty} — ${lineTotal}`;
    })
    .join('\n');

  const computedSubtotal =
    Number(subtotal) > 0
      ? Number(subtotal)
      : items.reduce(
          (sum, item) => sum + (Number(item?.numericPrice) || 0) * Math.max(1, Number(item?.qty) || 1),
          0
        );
  const discountAmount = Math.max(0, Number(meta?.discountAmount) || 0);
  const finalTotal = Math.max(0, computedSubtotal - discountAmount);

  const customer = meta?.customer || {};
  const hasPromo = Boolean(meta?.promoCode) || discountAmount > 0;
  const attribTag = getAttributionTag();

  return [
    meta?.orderRef ? `TableTrex Order Ref: ${meta.orderRef}` : 'Hi TableTrex!',
    '',
    'Order Summary:',
    '',
    itemList || '(Bag is empty)',
    '',
    '-----------------------------------',
    `Order Subtotal: ₹${computedSubtotal.toLocaleString('en-IN')}.00`,
    hasPromo
      ? `Promo (${meta?.promoCode || 'APPLIED'}): ${
          discountAmount > 0
            ? `− ₹${discountAmount.toLocaleString('en-IN')}.00`
            : 'Academy / Combo Perk Noted'
        }`
      : null,
    discountAmount > 0 ? `Net Payable: ₹${finalTotal.toLocaleString('en-IN')}.00` : null,
    'Shipping: Insured Pan-India Express Courier',
    meta?.freeAssembly
      ? 'Workshop Assembly: FREE VOC-Free Gluing, Flush Cut & Edge Tape'
      : null,
    meta?.freeAssembly && meta?.assemblyNote?.trim()
      ? `Assembly Note: ${meta.assemblyNote.trim()}`
      : null,
    '',
    'Customer Delivery Info:',
    `• Full Name: ${customer.name?.trim() || ''}`,
    `• Contact / WhatsApp: ${customer.phone?.trim() || ''}`,
    customer.email?.trim() ? `• Email: ${customer.email.trim()}` : null,
    `• City & Pincode: ${customer.cityPincode?.trim() || ''}`,
    `• Delivery Address: ${customer.address?.trim() || ''}`,
    `• Preferred Payment: ${customer.paymentMethod || 'UPI / Card / Netbanking / COD'}`,
    customer.gstin?.trim() ? `• GSTIN (Tax Invoice): ${customer.gstin.trim()}` : null,
    '',
    'Please verify stock and share payment QR / order confirmation. Thank you!',
    attribTag || null,
  ]
    .filter((line) => line !== null)
    .join('\n');
}

/**
 * Builds a mailto: URL containing the full cart order summary.
 */
export function getCartMailtoUrl(cartItems = [], subtotal = 0, meta = {}) {
  const refPart = meta?.orderRef ? ` ${meta.orderRef}` : '';
  const subject = `TableTrex Order${refPart}`;
  const body = getCartOrderText(cartItems, subtotal, meta);
  return `mailto:${ORDER_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/**
 * Builds a WhatsApp URL for the complete cart order
 */
export function getWhatsAppCartUrl(cartItems = [], subtotal = 0, meta = {}) {
  const items = Array.isArray(cartItems) ? cartItems : [];

  const itemList = items
    .map((item, index) => {
      const itemQty = Math.max(1, Number(item?.qty) || 1);
      const unitPrice = Number(item?.numericPrice) || 0;
      const lineTotal =
        unitPrice > 0
          ? `₹${(unitPrice * itemQty).toLocaleString('en-IN')}`
          : item?.price || '₹0';
      const optParts = Object.entries(item?.selectedOptions || {})
        .filter(([, val]) => Boolean(val))
        .map(([key, val]) => `${key}: ${val}`);
      const optText = optParts.length > 0 ? ` [${optParts.join(', ')}]` : '';

      return `${index + 1}. *${item?.name || 'Product'}* (${item?.brand || 'TableTrex'})${optText} × ${itemQty} — ${lineTotal}`;
    })
    .join('\n');

  const computedSubtotal =
    Number(subtotal) > 0
      ? Number(subtotal)
      : items.reduce(
          (sum, item) => sum + (Number(item?.numericPrice) || 0) * Math.max(1, Number(item?.qty) || 1),
          0
        );
  const discountAmount = Math.max(0, Number(meta?.discountAmount) || 0);
  const finalTotal = Math.max(0, computedSubtotal - discountAmount);

  const customer = meta?.customer || {};
  const hasPromo = Boolean(meta?.promoCode) || discountAmount > 0;
  const attribTag = getAttributionTag();

  const message = [
    'Hi TableTrex! 👋',
    '',
    'I would like to place an order for the items in my shopping bag:',
    '',
    itemList || '(Bag is empty)',
    '',
    '-----------------------------------',
    `💵 *Order Subtotal:* ₹${computedSubtotal.toLocaleString('en-IN')}.00`,
    hasPromo
      ? `🏷️ *Promo (${meta?.promoCode || 'APPLIED'}):* ${
          discountAmount > 0
            ? `− ₹${discountAmount.toLocaleString('en-IN')}.00`
            : 'Academy / Combo Perk Noted'
        }`
      : null,
    discountAmount > 0 ? `💳 *Net Payable:* ₹${finalTotal.toLocaleString('en-IN')}.00` : null,
    '🚚 *Shipping:* Insured Pan-India Express Courier',
    meta?.freeAssembly
      ? '🔧 *Workshop Assembly:* FREE VOC-Free Gluing, Flush Cut & Edge Tape'
      : null,
    meta?.freeAssembly && meta?.assemblyNote?.trim()
      ? `📝 *Assembly Note:* ${meta.assemblyNote.trim()}`
      : null,
    '',
    '*Customer Delivery Info:*',
    `• Full Name: ${customer.name?.trim() || ''}`,
    `• Contact / WhatsApp: ${customer.phone?.trim() || ''}`,
    customer.email?.trim() ? `• Email: ${customer.email.trim()}` : null,
    `• City & Pincode: ${customer.cityPincode?.trim() || ''}`,
    `• Delivery Address: ${customer.address?.trim() || ''}`,
    `• Preferred Payment: ${customer.paymentMethod || 'UPI / Card / Netbanking / COD'}`,
    customer.gstin?.trim() ? `• GSTIN (Tax Invoice): ${customer.gstin.trim()}` : null,
    '',
    'Please verify stock and share payment QR / order confirmation. Thank you!',
    attribTag || null,
  ]
    .filter((line) => line !== null)
    .join('\n');

  return `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(message)}`;
}

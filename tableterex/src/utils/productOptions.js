/**
 * Resolves valid selectable options per product so option buttons are only
 * shown when a product genuinely has multiple variants.
 */

export function getRubberThicknessOptions(product) {
  if (!product || !product.category?.toLowerCase().includes('rubber')) return [];
  const name = product.name.toLowerCase();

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
    if (name.includes('grass d.techs')) return ['OX (No Sponge)', '0.5mm', '1.2mm'];
    if (name.includes('speedy soft')) return ['1.5mm', '2.0mm'];
    if (name.includes('game')) return ['1.8mm', '2.0mm'];
    return ['2.0mm', 'Max'];
  }

  // Donic rubbers
  if (product.brand?.toLowerCase() === 'donic') {
    if (name.includes('spike p1') || name.includes('spike p2')) return ['0.5mm', '1.0mm'];
    if (name.includes('twingo')) return ['1.8mm', '2.0mm'];
    if (name.includes('bluestorm')) return ['1.9mm', '2.1mm', 'Max+'];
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
  return ['Black', 'Red'];
}

export function getBladeGripOptions(product) {
  if (!product || !product.category?.toLowerCase().includes('blade')) return [];
  const trimmed = product.name.trim();

  if (/FL\s*\/\s*ST$/i.test(trimmed)) return ['Flared (FL)', 'Straight (ST)'];
  if (/\bFL$/i.test(trimmed)) return ['Flared (FL)'];
  if (/\bST$/i.test(trimmed)) return ['Straight (ST)'];
  if (/\bAN$/i.test(trimmed)) return ['Anatomic (AN)'];

  return ['Flared (FL)', 'Straight (ST)'];
}

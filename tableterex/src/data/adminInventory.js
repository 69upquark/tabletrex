import { ALL_PRODUCTS } from './allProducts';

export const RUBBER_COLORS = [
  { key: 'red', label: 'Red', short: 'R', dotClass: 'bg-red-500' },
  { key: 'black', label: 'Black', short: 'B', dotClass: 'bg-zinc-900 border border-zinc-500' },
  { key: 'green', label: 'Green', short: 'G', dotClass: 'bg-emerald-500' },
  { key: 'blue', label: 'Blue', short: 'Bl', dotClass: 'bg-blue-500' },
  { key: 'violet', label: 'Violet', short: 'V', dotClass: 'bg-violet-500' },
];

const emptyColors = () => ({ red: 0, black: 0, green: 0, blue: 0, violet: 0 });

function rubber(id, brand, name, rawName, pdfPage, colors = {}, batchRaw = '', note = '') {
  return {
    id,
    category: 'Rubber',
    brand,
    name,
    rawName,
    pdfPage,
    colors: { ...emptyColors(), ...colors },
    batchRaw,
    note,
  };
}

function blade(id, brand, name, rawName, pdfPage, qty = 0, note = '') {
  return {
    id,
    category: 'Blade',
    brand,
    name,
    rawName,
    pdfPage,
    qty,
    note,
  };
}

/**
 * Complete 11-page PDF stock ledger transcribed row-for-row from table_taines_1.pdf.
 * Pages 1-7: Rubbers (Red | Black | Green | Blue [Bule] | Violet [Yalet])
 * Pages 8-11: Blades (12 brands)
 */
export const INITIAL_PDF_INVENTORY = [
  // ================= PAGE 1 — RUBBERS (Butterfly Tenergy, Dignics, Sriver, Tackiness, Yasaka) =================
  rubber('rub-p1-tenergy-05', 'Butterfly', 'Tenergy 05', 'Tenergy 0.5', 1, { red: 41, black: 62 }),
  rubber('rub-p1-tenergy-05fx', 'Butterfly', 'Tenergy 05 FX', 'Tenergy 0.5 Fx', 1, { red: 7, black: 12 }),
  rubber('rub-p1-tenergy-64', 'Butterfly', 'Tenergy 64', 'Tenergy 64', 1, { red: 6, black: 12 }),
  rubber('rub-p1-tenergy-64-apex', 'Butterfly', 'Tenergy 64 Apex', 'Tenergy 64 Apex', 1, { red: 1, black: 1 }),
  rubber('rub-p1-tenergy-80', 'Butterfly', 'Tenergy 80', 'Tenergy 80', 1, { red: 2, black: 3 }),
  rubber('rub-p1-tenergy-80-apex', 'Butterfly', 'Tenergy 80 Apex', 'Tenergy 80 Apex', 1, {}, '', 'Empty in sheet'),
  rubber('rub-p1-tenergy-19', 'Butterfly', 'Tenergy 19', 'Tenergy 19', 1, { red: 3, black: 3 }),
  rubber('rub-p1-tenergy-05-hard', 'Butterfly', 'Tenergy 05 Hard', 'Tenergy 05 Hard', 1, { red: 12, black: 9 }),
  rubber('rub-p1-feint-long-2', 'Butterfly', 'Feint Long II', 'Fient long ||', 1, { red: 1, black: 3 }),
  rubber('rub-p1-feint-long-3', 'Butterfly', 'Feint Long III', 'Fient long |||', 1, { red: 2, black: 2 }, 'Black: 1+1'),
  rubber('rub-p1-bugler', 'Butterfly', 'Bugler', 'Bugller', 1, { red: 2, black: 2 }),
  rubber('rub-p1-impartial-xs', 'Butterfly', 'Impartial XS', 'Impartial XS', 1, { red: 2, black: 6 }),
  rubber('rub-p1-impartial-xb', 'Butterfly', 'Impartial XB', 'Impartial XB', 1, { red: 2, black: 2 }),
  rubber('rub-p1-super-anti', 'Butterfly', 'Super Anti', 'Super anti', 1, { red: 5, black: 6 }),
  rubber('rub-p1-glayzer', 'Butterfly', 'Glayzer', 'Glayzer', 1, { red: 7, black: 25 }),
  rubber('rub-p1-glayzer-09c', 'Butterfly', 'Glayzer 09C', 'Glayzer 09C', 1, { red: 21, black: 17 }),
  rubber('rub-p1-challenger-attack', 'Butterfly', 'Challenger Attack', 'Challenger attack', 1, { red: 1, black: 2 }),
  rubber('rub-p1-orthodox-dx', 'Butterfly', 'Orthodox DX', 'Orthodox DX', 1, { red: 4, black: 3 }),
  rubber('rub-p1-flextra', 'Butterfly', 'Flextra', 'Flextra', 1, { red: 19, black: 19 }),
  rubber('rub-p1-rozena', 'Butterfly', 'Rozena', 'Rozena', 1, { red: 22, black: 30 }),
  rubber('rub-p1-dignics-05', 'Butterfly', 'Dignics 05', 'Dignis 05', 1, { red: 8, black: 7 }),
  rubber('rub-p1-dignics-09c', 'Butterfly', 'Dignics 09C', 'Dignis 09C', 1, { red: 5, black: 4 }),
  rubber('rub-p1-dignics-64', 'Butterfly', 'Dignics 64', 'Dignis 64', 1, { red: 3, black: 1 }),
  rubber('rub-p1-dignics-80', 'Butterfly', 'Dignics 80', 'Dignis 80', 1, { red: 3, black: 4 }),
  rubber('rub-p1-zyre-03-25', 'Butterfly', 'Zyre 03 2.5', 'Zyre 03 2.5', 1, { red: 2, black: 2 }),
  rubber('rub-p1-zyre-03-27', 'Butterfly', 'Zyre 03 2.7', 'Zyre 03 2.7', 1, { red: 5, black: 5 }),
  rubber('rub-p1-sriver', 'Butterfly', 'Sriver', 'Sriver', 1, { red: 1, black: 1 }),
  rubber('rub-p1-sriver-el', 'Butterfly', 'Sriver EL', 'Sriver El', 1, {}, '', 'Empty in sheet'),
  rubber('rub-p1-sriver-fx', 'Butterfly', 'Sriver FX', 'Sriver FX', 1, { red: 4 }),
  rubber('rub-p1-tackiness-chop', 'Butterfly', 'Tackiness Chop', 'Teckness chop', 1, {}, '', 'Empty in sheet'),
  rubber('rub-p1-tackiness-chop-2', 'Butterfly', 'Tackiness Chop II', 'Teckness chop ||', 1, { red: 2, black: 3 }),
  rubber('rub-p1-yasaka-mark-v', 'Yasaka', 'Yasaka Mark V', 'Yasaka Mark V', 1, { red: 63, black: 57 }, 'Red: 45+18 | Black: 35+22'),
  rubber('rub-p1-yasaka-anti-power', 'Yasaka', 'Yasaka Anti Power', 'Yasaka Anti power', 1, { red: 14, black: 11 }, 'Red: 10+4 | Black: 10+1'),

  // ================= PAGE 2 — RUBBERS (Yasaka, Donic, Victas) =================
  rubber('rub-p2-yasaka-anti-power-20', 'Yasaka', 'Yasaka Anti Power 2.0', 'Yasaka Anti power 2.0', 2, { red: 7, black: 4 }),
  rubber('rub-p2-yasaka-phantom-008', 'Yasaka', 'Yasaka Phantom 008', 'Yasaka phantom 008', 2, { red: 2, black: 2 }),
  rubber('rub-p2-yasaka-phantom-0012', 'Yasaka', 'Yasaka Phantom 0012', 'Yasaka phantom 0012', 2, { red: 2, black: 2 }),
  rubber('rub-p2-yasaka-original-soft-20', 'Yasaka', 'Yasaka Original Soft 2.0', 'Yasaka original soft 2.0', 2, { red: 2, black: 1 }),
  rubber('rub-p2-rakza-7', 'Yasaka', 'Rakza 7', 'RAKZA 7', 2, { red: 57, black: 48 }, 'Red: 29+28 | Black: 30+18'),
  rubber('rub-p2-rakza-7-soft', 'Yasaka', 'Rakza 7 Soft', 'RAKZA 7 soft', 2, { red: 11, black: 14 }),
  rubber('rub-p2-rakza-9', 'Yasaka', 'Rakza 9', 'RAKZA 9', 2, { red: 5, black: 11 }, 'Red: 3+2 | Black: 7+4'),
  rubber('rub-p2-rakza-x', 'Yasaka', 'Rakza X', 'RAKZA X', 2, { red: 7, black: 7 }, 'Red: 5+2 | Black: 5+2'),
  rubber('rub-p2-rakza-z', 'Yasaka', 'Rakza Z', 'RAKZA Z', 2, { red: 1, black: 5 }, 'Black: 3+2'),
  rubber('rub-p2-rakza-z-extra-hard', 'Yasaka', 'Rakza Z Extra Hard', 'RAKZA Z extra hard', 2, { red: 6, black: 8 }),
  rubber('rub-p2-rakza-po', 'Yasaka', 'Rakza PO', 'RAKZA PO', 2, { red: 4, black: 4 }, 'Black: 3+1'),
  rubber('rub-p2-donic-sonex-jp-gold', 'Donic', 'Donic Sonex JP Gold', 'Donic sonex jp gold', 2, { red: 7, black: 5 }),
  rubber('rub-p2-donic-bluestar-a1', 'Donic', 'Donic BlueStar A1', 'Donic bule star A1', 2, { red: 1, black: 1 }),
  rubber('rub-p2-donic-baracuda', 'Donic', 'Donic Baracuda', 'Donic Baracuda', 2, { red: 2, black: 2 }, 'Red: 2H | Black: 2H'),
  rubber('rub-p2-donic-bluefire-m1', 'Donic', 'Donic Bluefire M1', 'Donic bule fire M1', 2, { red: 1, black: 1 }),
  rubber('rub-p2-donic-bluefire-m2', 'Donic', 'Donic Bluefire M2', 'Donic bule fire M2', 2, { red: 7, black: 1 }, 'Red: 5+2'),
  rubber('rub-p2-donic-bluegrip-j1', 'Donic', 'Donic Bluegrip J1', 'Donic bule grip J1', 2, { red: 3, black: 1 }),
  rubber('rub-p2-donic-bluegrip-j2', 'Donic', 'Donic Bluegrip J2', 'Donic bule grip J 2', 2, { black: 4 }),
  rubber('rub-p2-donic-bluegrip-j3', 'Donic', 'Donic Bluegrip J3', 'Donic bule grip J 3', 2, { black: 3 }),
  rubber('rub-p2-donic-bluegrip-c2', 'Donic', 'Donic Bluegrip C2', 'Donic bule grip C2', 2, { red: 1 }, 'Black: -'),
  rubber('rub-p2-donic-bluestorm-z1', 'Donic', 'Donic Bluestorm Z1', 'Donic blue strom Z 1', 2, { red: 1, black: 1 }),
  rubber('rub-p2-donic-bluestorm-z2', 'Donic', 'Donic Bluestorm Z2', 'Donic blue strom Z 2', 2, { red: 1 }),
  rubber('rub-p2-coppa-jo-gold-max', 'Donic', 'Donic Coppa JO Gold Max', 'Coppa jo gold mex', 2, { red: 20, black: 20 }, 'Red: 20 H | Black: 20 H'),
  rubber('rub-p2-victas-p1-ox', 'Victas', 'Victas P1 OX', 'Victac P1 Ox', 2, { red: 3 }),
  rubber('rub-p2-victas-p-05', 'Victas', 'Victas P 0.5', 'Victac P 0.5', 2, { red: 9, black: 11 }),
  rubber('rub-p2-victas-p1-10', 'Victas', 'Victas P1 1.0', 'Victac P 1 1.0', 2, { red: 10, black: 9 }),
  rubber('rub-p2-victas-p-15', 'Victas', 'Victas P 1.5', 'Victac P 1.5', 2, { black: 3 }),
  rubber('rub-p2-victas-p4-10', 'Victas', 'Victas P4 1.0', 'Victac P4 1.0', 2, { red: 3, black: 3 }, 'Red: 2+1 | Black: 2+1'),
  rubber('rub-p2-victas-p4-05', 'Victas', 'Victas P4 0.5', 'Victac P4 0.5', 2, { red: 2, black: 2 }, 'Red: 2 H | Black: 2 H'),
  rubber('rub-p2-victas-s1', 'Victas', 'Victas S1', 'Victac S1', 2, { red: 5, black: 7 }, 'Red: 3+2 | Black: 5+2'),
  rubber('rub-p2-victas-s1-16', 'Victas', 'Victas S1 1.6', 'Victac S1 1.6', 2, { black: 1 }),
  rubber('rub-p2-victas-s2', 'Victas', 'Victas S2', 'Victac S2', 2, { red: 14, black: 13 }),

  // ================= PAGE 3 — RUBBERS (Victas, Tibhar) =================
  rubber('rub-p3-victas-s3', 'Victas', 'Victas S3', 'Victac S3', 3, { red: 10, black: 10 }, 'Red: 1+9 | Black: 2+8'),
  rubber('rub-p3-victas-s3-16', 'Victas', 'Victas S3 1.6', 'Victac S3 1.6', 3, { black: 1 }),
  rubber('rub-p3-victas-d1-20', 'Victas', 'Victas D1 2.0', 'Victac D1. 2. 0', 3, { red: 1, black: 1 }),
  rubber('rub-p3-victas-d3-20', 'Victas', 'Victas D3 2.0', 'Victac D3 2.0', 3, { black: 1 }),
  rubber('rub-p3-victas-101', 'Victas', 'Victas 101', 'Victac 101', 3, { red: 5, black: 5 }, 'Red: 2+3 | Black: 2+3'),
  rubber('rub-p3-victas-102', 'Victas', 'Victas 102', 'Victac 102', 3, { red: 4, black: 5 }, 'Red: 2+2 | Black: 1+4'),
  rubber('rub-p3-victas-103', 'Victas', 'Victas 103', 'Victac 103', 3, { red: 4, black: 3 }, 'Black: 2+1'),
  rubber('rub-p3-victas-15-extra', 'Victas', 'Victas V>15 Extra', 'Victac 15 extra', 3, { red: 10, black: 8, blue: 9 }),
  rubber('rub-p3-victas-22-double-extra', 'Victas', 'Victas V>22 Double Extra', 'Victac 22 double extra', 3, { red: 9, black: 5, blue: 6 }),
  rubber('rub-p3-victas-20-double-extra', 'Victas', 'Victas V>20 Double Extra', 'Victac 20 double extra', 3, { red: 2, black: 1 }),
  rubber('rub-p3-victas-15-sticky', 'Victas', 'Victas V>15 Sticky', 'Victac 15 Sticky', 3, { red: 4, black: 1 }),
  rubber('rub-p3-victas-402-limber', 'Victas', 'Victas VS>402 Limber', 'Victac 402 limber', 3, { red: 1, black: 1 }),
  rubber('rub-p3-victas-402-double-extra', 'Victas', 'Victas VS>402 Double Extra', 'Victac 402 double extra', 3, { red: 1, black: 1 }),
  rubber('rub-p3-victas-vl-limber', 'Victas', 'Victas VL Limber', 'Victac VL limber', 3, { red: 2 }),
  rubber('rub-p3-tibhar-infinity-mxp', 'Tibhar', 'Tibhar Evolution Infinity MX-P', 'Tibhar infinity MX-P', 3, { red: 4, black: 4 }, 'Red: 1+3 | Black: 1+3'),
  rubber('rub-p3-tibhar-mx-d', 'Tibhar', 'Tibhar Evolution MX-D', 'Tibhar MX- D', 3, { red: 5, black: 8 }),
  rubber('rub-p3-tibhar-mx-p', 'Tibhar', 'Tibhar Evolution MX-P', 'Tibhar MX- P', 3, { red: 22, black: 23 }),
  rubber('rub-p3-tibhar-mx-s', 'Tibhar', 'Tibhar Evolution MX-S', 'Tibhar MX- S', 3, { red: 1, black: 4 }),
  rubber('rub-p3-tibhar-k3', 'Tibhar', 'Tibhar Hybrid K3', 'Tibhar k 3', 3, { red: 11, black: 11 }),
  rubber('rub-p3-tibhar-k3-pro', 'Tibhar', 'Tibhar Hybrid K3 Pro', 'Tibhar k3 pro', 3, { black: 1 }),
  rubber('rub-p3-tibhar-aurus-21', 'Tibhar', 'Tibhar Aurus 2.1', 'Tibhar Aurus 2.1', 3, { red: 1, black: 1 }),
  rubber('rub-p3-tibhar-aurus-supreme', 'Tibhar', 'Tibhar Aurus Supreme', 'Tibhar Aurus supreme', 3, { red: 10, black: 10 }),
  rubber('rub-p3-tibhar-genius-supreme', 'Tibhar', 'Tibhar Genius Supreme', 'Tibhar genius supreme', 3, { red: 2, black: 5 }),
  rubber('rub-p3-tibhar-genius-optimum-max', 'Tibhar', 'Tibhar Genius Optimum Max', 'Tibhar genius optimum mex', 3, { red: 2, black: 2 }),
  rubber('rub-p3-tibhar-quantum-pro', 'Tibhar', 'Tibhar Quantum X Pro', 'Tibhar Quantum pro', 3, { red: 1, black: 1 }),
  rubber('rub-p3-tibhar-grass-ox', 'Tibhar', 'Tibhar Grass D.TecS OX', 'Tibhar grass Ox', 3, { red: 28, black: 17 }, 'Green: Nil'),
  rubber('rub-p3-tibhar-grass-05', 'Tibhar', 'Tibhar Grass D.TecS 0.5', 'Tibhar grass 0.5', 3, { red: 1, black: 3, green: 1 }),
  rubber('rub-p3-tibhar-grass-09', 'Tibhar', 'Tibhar Grass D.TecS 0.9', 'Tibhar grass 0.9', 3, { red: 2, black: 3, green: 2 }),
  rubber('rub-p3-tibhar-grass-12', 'Tibhar', 'Tibhar Grass D.TecS 1.2', 'Tibhar grass 1.2', 3, { red: 4, black: 2 }),
  rubber('rub-p3-tibhar-grass-06', 'Tibhar', 'Tibhar Grass D.TecS 0.6', 'Tibhar grass 0.6', 3, { red: 3, black: 2, green: 2 }),
  rubber('rub-p3-tibhar-mk-pro', 'Tibhar', 'Tibhar MK Pro', 'Tibbar M k pro', 3, { black: 1 }),
  rubber('rub-p3-tibhar-volcano-max', 'Tibhar', 'Tibhar Volcano+ Max', 'Tibbar Volcano + mex', 3, { red: 2, black: 3 }),
  rubber('rub-p3-tibhar-sinus', 'Tibhar', 'Tibhar Sinus', 'Tibhar sinus', 3, { red: 3, black: 1 }),

  // ================= PAGE 4 — RUBBERS (Tibhar, Nittaku, Stiga, Dr Neubauer, Andro) =================
  rubber('rub-p4-tibhar-aurus-select', 'Tibhar', 'Tibhar Aurus Select', 'Tibhar Aurus select', 4, { black: 2 }),
  rubber('rub-p4-tibhar-5q-sound-19', 'Tibhar', 'Tibhar 5Q Sound 1.9', 'Tibbar 5Q sound 1.9', 4, { black: 2 }),
  rubber('rub-p4-nittaku-fastarc-g1', 'Nittaku', 'Nittaku Fastarc G-1', 'Nittaku fastarc G-1', 4, { red: 2, black: 14 }, 'Black: 10+4'),
  rubber('rub-p4-nittaku-moristo-sp', 'Nittaku', 'Nittaku Moristo SP', 'Nittaku moristo SP', 4, { red: 6, black: 6 }),
  rubber('rub-p4-nittaku-best-anti', 'Nittaku', 'Nittaku Best Anti', 'Nittaku Best Anti', 4, { red: 3, black: 3 }),
  rubber('rub-p4-nittaku-hammond-z2', 'Nittaku', 'Nittaku Hammond Z2', 'Nittaku Hammond Z 2', 4, { red: 1, black: 1 }),
  rubber('rub-p4-nittaku-pro-3-turbo', 'Nittaku', 'Nittaku Hurricane Pro III Turbo', 'Nittaku Pro ||| Turbo', 4, { red: 1 }),
  rubber('rub-p4-nittaku-renanos-22', 'Nittaku', 'Nittaku Renanos 2.2', 'Nittaku Renanos 2.2', 4, { black: 2 }, 'Red: -'),
  rubber('rub-p4-stiga-calibra-lt', 'Stiga', 'Stiga Calibra LT (Sheet 4)', 'Stiga calibra LT', 4, {}, '', 'Blank row on p4; stock listed on p6'),
  rubber('rub-p4-dr-neubauer-viper-soft-ox', 'Dr Neubauer', 'Dr Neubauer Viper Soft OX', 'Dr Neubauer viper soft OX', 4, { red: 3, black: 3 }),
  rubber('rub-p4-dr-neubauer-desperado-ox', 'Dr Neubauer', 'Dr Neubauer Desperado OX', 'Dr Neubauer Desperado ox', 4, { black: 1 }),
  rubber('rub-p4-dr-neubauer-desperado-05', 'Dr Neubauer', 'Dr Neubauer Desperado 0.5mm', 'Dr Neubauer Desperado 0.5mm', 4, { black: 1 }, 'Red: -'),
  rubber('rub-p4-dr-neubauer-gorilla-13', 'Dr Neubauer', 'Dr Neubauer Gorilla 1.3', 'Dr Neubauer Gorilla 1.3', 4, { black: 2 }, 'Red: -'),
  rubber('rub-p4-dr-neubauer-killer-15', 'Dr Neubauer', 'Dr Neubauer Killer 1.5', 'Dr Neubauer killer 1.5', 4, { red: 1, black: 1 }),
  rubber('rub-p4-dr-neubauer-killer-18', 'Dr Neubauer', 'Dr Neubauer Killer 1.8', 'Dr Neubauer killer 1.8', 4, { red: 2, black: 2 }),
  rubber('rub-p4-dr-neubauer-killer-20', 'Dr Neubauer', 'Dr Neubauer Killer 2.0', 'Dr Neubauer killer 2.0', 4, { red: 7, black: 6 }),
  rubber('rub-p4-dr-neubauer-killer-pro-20', 'Dr Neubauer', 'Dr Neubauer Killer Pro 2.0', 'Dr Neubauer killer PRO 2.0', 4, { red: 2, black: 2 }),
  rubber('rub-p4-dr-neubauer-killer-extreme-20', 'Dr Neubauer', 'Dr Neubauer Killer Extreme 2.0', 'Dr Neubauer killer Extreme 2.0', 4, { red: 1, black: 1 }),
  rubber('rub-p4-andro-nuzn-50', 'Andro', 'Andro Nuzn 50', 'Andro Nuzn 50', 4, {}, '', 'Empty in sheet'),
  rubber('rub-p4-andro-nuzn-55', 'Andro', 'Andro Nuzn 55', 'Andro Nuzn 55', 4, { red: 2, black: 2 }),
  rubber('rub-p4-andro-hexer-grip-21', 'Andro', 'Andro Hexer Grip 2.1', 'Andro Hexer grip 2.1', 4, { red: 5, black: 4, green: 1 }),
  rubber('rub-p4-andro-hexer-power-grip-21', 'Andro', 'Andro Hexer Power Grip 2.1', 'Andro Hexer power grip 2.1', 4, { red: 4, black: 5 }),

  // ================= PAGE 5 — RUBBERS (Andro, Butterfly, DHS, Stiga) =================
  rubber('rub-p5-andro-hexer-power-grip-sfx-21', 'Andro', 'Andro Hexer Power Grip SFX 2.1', 'Andro Hexer power grip SFX 2.1', 5, { red: 1 }),
  rubber('rub-p5-andro-hexer-duro-21', 'Andro', 'Andro Hexer Duro 2.1', 'Andro Hexer Duro 2.1', 5, { red: 4, black: 4, blue: 1 }),
  rubber('rub-p5-andro-r48', 'Andro', 'Andro Rasanter R48', 'Andro R48', 5, { red: 1, black: 1, green: 1 }),
  rubber('rub-p5-andro-r53', 'Andro', 'Andro Rasanter R53', 'Andro R53', 5, { red: 1, black: 1 }),
  rubber('rub-p5-andro-chintac-52s', 'Andro', 'Andro Chintac 52 S', 'Andro chintac 52 S', 5, { red: 2, black: 2 }),
  rubber('rub-p5-andro-chintac-57s', 'Andro', 'Andro Chintac 57 S', 'Andro chintac 57 s', 5, { red: 2, black: 2 }),
  rubber('rub-p5-andro-good', 'Andro', 'Andro Good', 'Andro Good', 5, { green: 1 }),
  rubber('rub-p5-andro-hyq48-21', 'Andro', 'Andro HYQ48 2.1', 'Andro HYQ48 2.1', 5, { red: 3, black: 3 }),
  rubber('rub-p5-bryce-high-speed', 'Butterfly', 'Bryce Highspeed', 'Bryce high speed', 5, {}, '', 'Empty in sheet'),
  rubber('rub-p5-bugler-repeat', 'Butterfly', 'Bugler (Sheet 5)', 'Bugler', 5, {}, '', 'Blank row on p5; stock on p1'),
  rubber('rub-p5-dhs-c7', 'DHS', 'DHS C7', 'DHS Double happiness C 7', 5, { red: 7, black: 7 }),
  rubber('rub-p5-dhs-c8', 'DHS', 'DHS C8 Long Pips', 'DHS Double happiness C8 pimples long', 5, { red: 7, black: 9 }),
  rubber('rub-p5-dhs-652', 'DHS', 'DHS 652', 'DHS Double happiness 652', 5, { red: 8, black: 8 }),
  rubber('rub-p5-dhs-cloud-fog-3', 'DHS', 'DHS Cloud & Fog III', 'DHS 31 Cloud &fog |||', 5, { red: 3, black: 1 }),
  rubber('rub-p5-dhs-dragonow', 'DHS', 'DHS Dragonow', 'DHS Dragonow', 5, { red: 1 }),
  rubber('rub-p5-dhs-hurricane-2-side-cat', 'DHS', 'DHS Hurricane (2 side cat)', 'DHS hurricane 2 side cat', 5, { red: 5, black: 33 }),
  rubber('rub-p5-dhs-hurricane-3-4-side-cat', 'DHS', 'DHS Hurricane 3 (4 side cat)', 'DHS hurricane 3 4 side cat', 5, { red: 6, black: 5 }),
  rubber('rub-p5-dhs-hurricane-l-4-side-no-cat', 'DHS', 'DHS Hurricane L (4 side no cat)', 'DHS hurricane L 4 side no cat', 5, { black: 4 }, 'Red: -'),
  rubber('rub-p5-dhs-hurricane-bargany', 'DHS', 'DHS Hurricane Bargany', 'DHS hurricane bargany', 5, { red: 2, black: 2 }),
  rubber('rub-p5-dhs-white', 'DHS', 'DHS White', 'DHS white', 5, { black: 2 }),
  rubber('rub-p5-dhs-pf4-50', 'DHS', 'DHS PF4-50', 'DHS PF 4 50', 5, { red: 7, black: 3 }),
  rubber('rub-p5-dhs-pf4', 'DHS', 'DHS PF4', 'DHS PF. 4', 5, { red: 1, black: 1 }),
  rubber('rub-p5-dhs-6512', 'DHS', 'DHS 6512', 'DHS 6512', 5, { red: 1, black: 1 }),
  rubber('rub-p5-stiga-dna-pro', 'Stiga', 'Stiga DNA Pro', 'Stiga DNA PRO', 5, { red: 2, black: 3 }),
  rubber('rub-p5-stiga-dna-future-21', 'Stiga', 'Stiga DNA Future 2.1', 'Stiga DNA future 2.1', 5, { black: 3 }),
  rubber('rub-p5-stiga-dna-dragon-grip-23', 'Stiga', 'Stiga DNA Dragon Grip 2.3', 'Stiga DNA Dragon grip 2.3', 5, { red: 5 }),
  rubber('rub-p5-stiga-pro-21', 'Stiga', 'Stiga Pro 2.1', 'Stiga Pro 2.1', 5, { red: 2, black: 1 }),

  // ================= PAGE 6 — RUBBERS (Stiga, Saviga, Pips Kingdom, 729, Joola, Yinhe) =================
  rubber('rub-p6-stiga-professional-21', 'Stiga', 'Stiga Professional 2.1', 'Stiga professional 2.1', 6, { black: 4 }),
  rubber('rub-p6-stiga-dna-pro-h-21', 'Stiga', 'Stiga DNA Pro H 2.1', 'Stiga DNA pro H 2.1', 6, { red: 1 }),
  rubber('rub-p6-stiga-fastarc-c1', 'Stiga', 'Stiga Fastarc C-1', 'Stiga fastarc C-1', 6, { black: 5 }),
  rubber('rub-p6-stiga-calibra-lt', 'Stiga', 'Stiga Calibra LT', 'Stiga calibra LT', 6, { red: 2 }),
  rubber('rub-p6-stiga-calibra-tour-m', 'Stiga', 'Stiga Calibra Tour M', 'Stiga calibra tour M', 6, { red: 1 }),
  rubber('rub-p6-stiga-calibra-tour-s', 'Stiga', 'Stiga Calibra Tour S', 'Stiga calibra tour S', 6, { red: 1 }),
  rubber('rub-p6-stiga-innova-ultra-light', 'Stiga', 'Stiga Innova Ultra Light', 'Stiga innova ultra light', 6, { red: 1 }),
  rubber('rub-p6-stiga-asto-21', 'Stiga', 'Stiga ASTO 2.1', 'Stiga ASTO 2.1', 6, { black: 1 }),
  rubber('rub-p6-stiga-genesis-22', 'Stiga', 'Stiga Genesis 2.2', 'Stiga Genesis 2.2', 6, { red: 1, black: 1 }),
  rubber('rub-p6-saviga-388d-ox', 'Saviga', 'Saviga 388D OX', 'Saviga 388D OX', 6, { red: 20, black: 20 }),
  rubber('rub-p6-saviga-388d-05', 'Saviga', 'Saviga 388D 0.5', 'Saviga 388D 0.5', 6, { red: 2, black: 3 }),
  rubber('rub-p6-saviga-388d-10', 'Saviga', 'Saviga 388D 1.0', 'Saviga 388D 1.0', 6, { red: 4, black: 4 }),
  rubber('rub-p6-saviga-v-ox', 'Saviga', 'Saviga V OX', 'Saviga V OX', 6, { red: 3, black: 3 }),
  rubber('rub-p6-saviga-v-05', 'Saviga', 'Saviga V 0.5', 'Saviga V 0.5', 6, { black: 1 }),
  rubber('rub-p6-saviga-v-10', 'Saviga', 'Saviga V 1.0', 'Saviga V. 1.0', 6, { red: 1, black: 1 }),
  rubber('rub-p6-pips-kingdom-c1', 'Pips Kingdom', 'Pips Kingdom C1', 'Pips kingdom C1', 6, { black: 2 }),
  rubber('rub-p6-pips-kingdom-b1', 'Pips Kingdom', 'Pips Kingdom B1', 'Pips kingdom B1', 6, { red: 2, black: 3 }),
  rubber('rub-p6-pips-kingdom-ox-388d1', 'Pips Kingdom', 'Pips Kingdom OX 388D-1', 'Pips kingdom OX 388D-1', 6, { red: 6, black: 6 }),
  rubber('rub-p6-729-spin', '729', '729 Spin', '729 Spin', 6, { red: 1, black: 3 }, 'Black: 1+2'),
  rubber('rub-p6-729-power', '729', '729 Power', '729 Power', 6, { red: 4, black: 3 }),
  rubber('rub-p6-729-802-mystery', '729', '729 802 Mystery', '729 802 mystery', 6, { black: 2 }),
  rubber('rub-p6-729-802-40-mystery-3', '729', '729 802-40 Mystery III', '729 802-40 mystery |||', 6, {}, '', 'Empty in sheet'),
  rubber('rub-p6-729-cross', '729', '729 Cross', '729 Cross', 6, { red: 3, green: 1, violet: 2 }),
  rubber('rub-p6-joola-dynaryz-acc', 'Joola', 'Joola Dynaryz ACC', 'Joola Daynryz Acc', 6, { red: 2, black: 2, violet: 4 }),
  rubber('rub-p6-joola-dynaryz-zgr', 'Joola', 'Joola Dynaryz ZGR', 'Joola Daynryz ZGR', 6, { red: 1, black: 1 }),
  rubber('rub-p6-joola-dynaryz-agr', 'Joola', 'Joola Dynaryz AGR', 'Joola Daynryz AGR', 6, { red: 1, black: 3, violet: 3 }),
  rubber('rub-p6-joola-dynaryz-inferno', 'Joola', 'Joola Dynaryz Inferno', 'Joola Daynryz inferno', 6, { red: 1, violet: 1 }),
  rubber('rub-p6-yinhe-big-dipper-v', 'Yinhe', 'Yinhe Big Dipper V', 'BIG DIPPER V', 6, { red: 10, black: 9 }),
  rubber('rub-p6-yinhe-big-dipper-max-tense', 'Yinhe', 'Yinhe Big Dipper Max Tense', 'BIG DIPPER MAX TENES', 6, { red: 1 }),
  rubber('rub-p6-yinhe-moon-pro', 'Yinhe', 'Yinhe Moon Pro', 'Yinhe moon pro', 6, { red: 4 }),

  // ================= PAGE 7 — RUBBERS (Yinhe, Materialspezialist, Double Fish, Dawei, XIOM, TSP, Inn) =================
  rubber('rub-p7-yinhe-apollo-5-h39', 'Yinhe', 'Yinhe Apollo 5 H39', 'Yinhe Apollo 5 H39', 7, { red: 2, black: 2 }),
  rubber('rub-p7-yinhe-pluto-out', 'Yinhe', 'Yinhe Pluto Out', 'Yinhe Pluto out', 7, { red: 1, black: 1 }),
  rubber('rub-p7-yinhe-uranus', 'Yinhe', 'Yinhe Uranus', 'Yinhe Uranus', 7, { red: 1, black: 1 }),
  rubber('rub-p7-yinhe-moxa-955', 'Yinhe', 'Yinhe Moxa 955', 'Yinhe Moxa 955', 7, { green: 1 }),
  rubber('rub-p7-yinhe-9000-training', 'Yinhe', 'Yinhe 9000 Training', 'Yinhe 9000 Training', 7, { red: 1 }, 'Red: 1 per'),
  rubber('rub-p7-yinhe-qing-07', 'Yinhe', 'Yinhe Qing 0.7', 'Yinhe Qing 0.7', 7, { red: 1, black: 1 }),
  rubber('rub-p7-materialspezialist-kamikaze', 'Materialspezialist', 'Materialspezialist Kamikaze', 'Materilspezoalites Komikaji', 7, { green: 3 }),
  rubber('rub-p7-materialspezialist-spinfire-21', 'Materialspezialist', 'Materialspezialist Spinfire 2.1', 'Materilspezoalist Spinfire 2.1', 7, { green: 2, violet: 1 }),
  rubber('rub-p7-materialspezialist-spinfire-18', 'Materialspezialist', 'Materialspezialist Spinfire 1.8', 'Materilspezoalist Spinfire 1.8', 7, { red: 2, green: 1, violet: 1 }),
  rubber('rub-p7-double-fish-1615', 'Double Fish', 'Double Fish 1615', 'Double fish 1615', 7, { red: 3, black: 3 }),
  rubber('rub-p7-dawei-18', 'Dawei', 'Dawei 1.8', 'Dawei 1.8', 7, { red: 3, black: 1, green: 1 }),
  rubber('rub-p7-dawei-15', 'Dawei', 'Dawei 1.5', 'Dawei 1.5', 7, { red: 1, black: 1 }),
  rubber('rub-p7-xiom-vega-spo', 'XIOM', 'XIOM Vega Spo', 'XIOM VEGA SPO', 7, { black: 6 }),
  rubber('rub-p7-xiom-vii-pro', 'XIOM', 'XIOM VII Pro', 'XIOM VII PRO', 7, { red: 8, black: 6 }),
  rubber('rub-p7-xiom-vii-euro', 'XIOM', 'XIOM VII Euro', 'XIOM VII EURO', 7, { red: 2, black: 2 }),
  rubber('rub-p7-xiom-viii-pro', 'XIOM', 'XIOM VIII Pro', 'XIOM VIII PRO', 7, { red: 1, black: 1 }),
  rubber('rub-p7-xiom-vega-korea', 'XIOM', 'XIOM Vega Korea', 'XIOM VEGA KOREA', 7, { red: 2 }),
  rubber('rub-p7-xiom-europe-lifetime', 'XIOM', 'XIOM Vega Europe Lifetime', 'XIOM Europe life time', 7, { red: 2 }),
  rubber('rub-p7-xiom-pro-x2', 'XIOM', 'XIOM Pro X2', 'XIOM PRO X2', 7, { red: 6, black: 7 }),
  rubber('rub-p7-xiom-vega', 'XIOM', 'XIOM Vega', 'XIOM VEGA', 7, { red: 3, black: 3 }),
  rubber('rub-p7-xiom-jekyll-hyde', 'XIOM', 'XIOM Jekyll & Hyde', 'XEOM jekll &Hyde', 7, { red: 2 }),
  rubber('rub-p7-tsp-curl-p3', 'TSP', 'TSP Curl P-3', 'TSP CURL P-3', 7, { red: 6, black: 10 }),
  rubber('rub-p7-tsp-regalis-blue', 'TSP', 'TSP Regalis Blue', 'TPS Regalia blue', 7, { black: 1 }),
  rubber('rub-p7-tsp-spectol', 'TSP', 'TSP Spectol', 'TPS spectol', 7, { black: 2 }),
  rubber('rub-p7-tsp-spectol-red', 'TSP', 'TSP Spectol Red', 'TSP spectol Red', 7, { black: 1 }),
  rubber('rub-p7-inn-ox', 'Other', 'Inn OX', 'Inn 0x', 7, { red: 2, black: 3 }),

  // ================= PAGE 8 — BLADES (Butterfly #1..#19) =================
  blade('bld-p8-bf-01-viscaria-fl', 'Butterfly', 'Viscaria FL', 'Viscariya FL', 8, 17),
  blade('bld-p8-bf-02-viscaria-super-alc-fl', 'Butterfly', 'Viscaria Super ALC FL', 'Viscariya Super ALC FL', 8, 2),
  blade('bld-p8-bf-03-timo-boll-alc', 'Butterfly', 'Timo Boll ALC', 'Timo Boll ALC', 8, 13),
  blade('bld-p8-bf-04-timo-boll-spirit-fl', 'Butterfly', 'Timo Boll Spirit FL', 'Timo Boll spirit FL', 8, 6),
  blade('bld-p8-bf-05-timo-boll-tj-fl', 'Butterfly', 'Timo Boll TJ FL', 'Timo Boll TJ FL', 8, 9),
  blade('bld-p8-bf-06-timo-boll-af-fl', 'Butterfly', 'Timo Boll AF FL', 'Timo Boll AF FL', 8, 3),
  blade('bld-p8-bf-07-timo-boll-zlf', 'Butterfly', 'Timo Boll ZLF', 'Timo Boll ZLF', 8, 1),
  blade('bld-p8-bf-08-timo-boll-zlc', 'Butterfly', 'Timo Boll ZLC', 'Timo Boll ZLC', 8, 1),
  blade('bld-p8-bf-09-timo-boll-j-fl', 'Butterfly', 'Timo Boll J FL', 'Timo Boll j FL', 8, 9),
  blade('bld-p8-bf-10-tb-5a-fl', 'Butterfly', 'TB 5a-FL', 'TB 5a-FL', 8, 16),
  blade('bld-p8-bf-11-sardius-fl', 'Butterfly', 'Sardius FL', 'Sardius FL', 8, 5),
  blade('bld-p8-bf-12-innerforce-zlf', 'Butterfly', 'Innerforce Layer ZLF', 'Inner Layer ZLF', 8, 1),
  blade('bld-p8-bf-13-innerforce-alc', 'Butterfly', 'Innerforce Layer ALC', 'Inner layer ALC', 8, 5),
  blade('bld-p8-bf-14-innerforce-zlc', 'Butterfly', 'Innerforce Layer ZLC', 'Inner layer ZLC', 8, 2),
  blade('bld-p8-bf-15-primorac-carbon-fl', 'Butterfly', 'Primorac Carbon FL', 'Primorac Carban FL', 8, 10),
  blade('bld-p8-bf-16-primorac-fl', 'Butterfly', 'Primorac FL', 'Primorac FL', 8, 17),
  blade('bld-p8-bf-17-diode-pro-fl', 'Butterfly', 'Diode Pro FL', 'DIODE Pro FL', 8, 2),
  blade('bld-p8-bf-18-diode-v-fl', 'Butterfly', 'Diode V FL', 'DIODE V FL', 8, 2),
  blade('bld-p8-bf-19-famcima-fl', 'Butterfly', 'Famcima FL', 'Famcima FL', 8, 1),

  // ================= PAGE 9 — BLADES (Butterfly #20..#40, Yasaka, Andro, Nittaku) =================
  blade('bld-p9-bf-20-outerforce-alc-fl', 'Butterfly', 'Outerforce ALC FL', 'Outer force ALC FL', 9, 1),
  blade('bld-p9-bf-21-outerforce-alc-st', 'Butterfly', 'Outerforce ALC ST', 'Outer force ALC ST', 9, 1),
  blade('bld-p9-bf-22-outerforce-caf', 'Butterfly', 'Outerforce CAF', 'Outer force CAF', 9, 1),
  blade('bld-p9-bf-23-korbel-sk7', 'Butterfly', 'Korbel SK7', 'Karbel SK7', 9, 3),
  blade('bld-p9-bf-24-korbel-fl-24', 'Butterfly', 'Korbel FL (Row 24)', 'Karbel FL', 9, 3),
  blade('bld-p9-bf-25-mj-zlc-fl', 'Butterfly', 'Mizutani Jun ZLC FL (MJ)', 'MJ ZLC FL', 9, 10),
  blade('bld-p9-bf-26-mizutani-major-fl', 'Butterfly', 'Mizutani Major FL', 'Mizutani Major FL', 9, 6),
  blade('bld-p9-bf-27-fan-zhendong-zlc', 'Butterfly', 'Fan Zhendong ZLC', 'Fanzhedong ZLC', 9, 1),
  blade('bld-p9-bf-28-fan-zhendong-super-alc', 'Butterfly', 'Fan Zhendong Super ALC', 'Fanzhedong super ALC', 9, 6),
  blade('bld-p9-bf-29-harimoto-innerforce-super-zlc', 'Butterfly', 'Harimoto Innerforce Super ZLC', 'Harimoto innerforce super ZLC', 9, 1),
  blade('bld-p9-bf-30-harimoto-innerforce-zlc', 'Butterfly', 'Harimoto Innerforce ZLC', 'Harimoto innerforce ZLC', 9, 2),
  blade('bld-p9-bf-31-harimoto-innerforce-alc', 'Butterfly', 'Harimoto Innerforce ALC', 'Harimoto innerforce ALC', 9, 6),
  blade('bld-p9-bf-32-korbel-fl-32', 'Butterfly', 'Korbel FL (Row 32)', 'Korbel FL', 9, 5),
  blade('bld-p9-bf-33-mizutani-jun-zlc-fl', 'Butterfly', 'Mizutani Jun ZLC FL', 'Mizutani Jun ZLC FL', 9, 2),
  blade('bld-p9-bf-34-marcos-freitas-alc', 'Butterfly', 'Marcos Freitas ALC', 'Marcos foritrs ALC', 9, 1),
  blade('bld-p9-bf-35-lin-yun-ju-super-zlc', 'Butterfly', 'Lin Yun-Ju Super ZLC', 'Linyun ju super ZLC', 9, 1),
  blade('bld-p9-bf-36-zhang-jike-alc', 'Butterfly', 'Zhang Jike ALC', 'Zharig jike ALC', 9, 3),
  blade('bld-p9-bf-37-zhang-jike-zlc', 'Butterfly', 'Zhang Jike ZLC', 'Zharig jike ZLC', 9, 5),
  blade('bld-p9-bf-38-dimitrij-ovtcharov-alc', 'Butterfly', 'Dimitrij Ovtcharov ALC', 'Dimitril Over ALC', 9, 9),
  blade('bld-p9-bf-39-franziska-innerforce-zlc', 'Butterfly', 'Franziska Innerforce ZLC', 'Franziska inner ZLC', 9, 1),
  blade('bld-p9-bf-40-tiago-apolonia-zlc', 'Butterfly', 'Tiago Apolonia ZLC', 'Tiago Apolonia ZLC', 9, 2),

  blade('bld-p9-yas-01-sweden-extra', 'Yasaka', 'Yasaka Sweden Extra', 'Sweden extra', 9, 6),
  blade('bld-p9-yas-02-sweden-classic', 'Yasaka', 'Yasaka Sweden Classic', 'Sweden classic', 9, 1),
  blade('bld-p9-yas-03-myth-extra-offensive', 'Yasaka', 'Yasaka MYTH Extra Offensive', 'MYTH extra offensive', 9, 3),
  blade('bld-p9-yas-04-myth-carbon', 'Yasaka', 'Yasaka MYTH Carbon', 'MYTH carbon', 9, 1),

  blade('bld-p9-and-01-treiber-co-offs', 'Andro', 'Andro Treiber CO OFF/S', 'Treiber co off/s', 9, 4),
  blade('bld-p9-and-02-treiber-ci-off', 'Andro', 'Andro Treiber CI OFF', 'Treiber. Ci off', 9, 2),

  blade('bld-p9-nit-01-acoustic-carbon-g-rev-fl', 'Nittaku', 'Nittaku Acoustic Carbon G Revision FL', 'Acoustic carbon G Revision FL', 9, 1),
  blade('bld-p9-nit-02-acoustic-carbon-fl', 'Nittaku', 'Nittaku Acoustic Carbon FL', 'Acoustic carbon FL', 9, 1),
  blade('bld-p9-nit-03-septear-fl', 'Nittaku', 'Nittaku Septear FL', 'Septear FL', 9, 2),

  // ================= PAGE 10 — BLADES (Stiga, Victas, DHS, Yinhe, Dr Neubauer, Tibhar #1..#8) =================
  blade('bld-p10-sti-01-professional-blade', 'Stiga', 'Stiga Professional Blade', 'Professional Blade', 10, 1),
  blade('bld-p10-sti-02-allround-classic', 'Stiga', 'Stiga Allround Classic', 'All rounder classic', 10, 1),

  blade('bld-p10-vic-01-koji-matsushita-defensive', 'Victas', 'Victas Koji Matsushita Defensive', 'Koji Matsushita Defensive', 10, 2),
  blade('bld-p10-vic-02-koji-matsushita', 'Victas', 'Victas Koji Matsushita', 'Koji Matsushita', 10, 2),

  blade('bld-p10-dhs-01-pg7', 'DHS', 'DHS PG7', 'P G 7', 10, 5),
  blade('bld-p10-dhs-02-cw-c', 'DHS', 'DHS CW-C', 'CW-C', 10, 1),
  blade('bld-p10-dhs-03-w1030', 'DHS', 'DHS W1030', 'W1030', 10, 1),
  blade('bld-p10-dhs-04-hurricane-long-5', 'DHS', 'DHS Hurricane Long 5', 'Hurricane Long 5', 10, 1),
  blade('bld-p10-dhs-05-h301', 'DHS', 'DHS Hurricane 301 (H301)', 'H 301', 10, 11),
  blade('bld-p10-dhs-06-b2x-fl', 'DHS', 'DHS B2X FL', 'B2X FL', 10, 2),

  blade('bld-p10-yin-01-t1s', 'Yinhe', 'Yinhe T-1S', 'T-1S', 10, 1),
  blade('bld-p10-yin-02-t2s', 'Yinhe', 'Yinhe T-2S', 'T-2S', 10, 1),
  blade('bld-p10-yin-03-40plus', 'Yinhe', 'Yinhe 40+', '40+', 10, 5),
  blade('bld-p10-yin-04-balsa-t9', 'Yinhe', 'Yinhe Balsa T-9', 'Balsa T-9', 10, 2),
  blade('bld-p10-yin-05-balsa-t11s', 'Yinhe', 'Yinhe Balsa T-11S', 'Balsa T-11S', 10, 0, 'Empty in sheet'),
  blade('bld-p10-yin-06-houter-fiber-plc', 'Yinhe', 'Yinhe Houter Fiber PLC', 'Houter fiber PLC', 10, 1),
  blade('bld-p10-yin-07-mex01', 'Yinhe', 'Yinhe Mex-01', 'Mex- 01', 10, 1),
  blade('bld-p10-yin-08-excellent-volcaic-5', 'Yinhe', 'Yinhe Excellent Volcaic 5', 'Excellent volcaic 5', 10, 1),

  blade('bld-p10-drn-01-matador-texa-carbon', 'Dr Neubauer', 'Dr Neubauer Matador Texa Carbon', 'Matador texa carbon', 10, 1),
  blade('bld-p10-drn-02-world-champion-carbon', 'Dr Neubauer', 'Dr Neubauer World Champion Carbon', 'Word champion carbon', 10, 1),

  blade('bld-p10-tib-01-carbon-shot', 'Tibhar', 'Tibhar Carbon Shot', 'Carbon shot', 10, 20),
  blade('bld-p10-tib-02-stratus-power-wood', 'Tibhar', 'Tibhar Stratus Power Wood', 'Stratus Power wood', 10, 17),
  blade('bld-p10-tib-03-force-pro-black-3', 'Tibhar', "Tibhar Force' Pro Black (Row 3)", "Force’ Pro Black", 10, 4),
  blade('bld-p10-tib-04-blade-som-car', 'Tibhar', 'Tibhar Blade Som Car', 'Blade som car', 10, 3),
  blade('bld-p10-tib-05-sams-stratus-carbon', 'Tibhar', 'Tibhar Samsonov Stratus Carbon', 'SAMS stratus carbon', 10, 8),
  blade('bld-p10-tib-06-alexis-lebrun', 'Tibhar', 'Tibhar Blade Alexis Lebrun', 'Blade Alexis Lebrun', 10, 2),
  blade('bld-p10-tib-07-alexis-lebrun-all', 'Tibhar', 'Tibhar Blade Alexis Lebrun All', 'Blade Alexis Lebrun All', 10, 3),
  blade('bld-p10-tib-08-felix-lebrun-all', 'Tibhar', 'Tibhar Blade Felix Lebrun All', 'Blade Flelix Lebrun All', 10, 2),

  // ================= PAGE 11 — BLADES (Tibhar #9..#12, Xiom, Donic) =================
  blade('bld-p11-tib-09-force-pro-black-9', 'Tibhar', "Tibhar Force' Pro Black (Row 9)", "Force’ Pro Black", 11, 2),
  blade('bld-p11-tib-10-drinkhall-powerspin-carbon', 'Tibhar', 'Tibhar Drinkhall Powerspin Carbon', 'Drinkholl power spin carbon', 11, 6),
  blade('bld-p11-tib-11-samsonov-carbon', 'Tibhar', 'Tibhar Samsonov Carbon', 'Somson nov carbon', 11, 4),
  blade('bld-p11-tib-12-alexis-lebrun-carbon', 'Tibhar', 'Tibhar Blade Alexis Lebrun Carbon', 'Blade Alexis Lebrun carbon', 11, 1),

  blade('bld-p11-xio-01-5plus2-ply-carbon', 'Xiom', 'Xiom 5+2 Ply Carbon', '5+2 Ply carbon', 11, 2),
  blade('bld-p11-xio-02-7ply-allround', 'Xiom', 'Xiom 7 Ply Allrounds All', '7 ply Allrounds all', 11, 1),
  blade('bld-p11-xio-03-allround-all', 'Xiom', 'Xiom Allround All', 'Allround All', 11, 1),

  blade('bld-p11-don-01-carbon-speed', 'Donic', 'Donic Carbon Speed', 'Carbon speed', 11, 3),
];

function normalizeTokens(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9+]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((t) => t && !['fl', 'st', 'blade', 'row', 'sheet', 'ox', 'mm', 'mex', 'max'].includes(t));
}

function findMatchingStoreProduct(item) {
  const targetBrand = item.brand.toLowerCase();
  const wantCategory = item.category === 'Rubber' ? 'Rubbers' : 'Blades';
  const itemTokens = normalizeTokens(`${item.brand} ${item.name}`);

  let bestMatch = null;
  let bestScore = 0;

  for (const prod of ALL_PRODUCTS) {
    if (prod.category !== wantCategory) continue;
    const prodBrand = (prod.brand || '').toLowerCase();
    const brandMatches =
      prodBrand === targetBrand ||
      (targetBrand === 'materialspezialist' && prodBrand.includes('material')) ||
      (targetBrand === 'dr neubauer' && prodBrand.includes('neubauer')) ||
      (targetBrand === '729' && (prodBrand.includes('729') || prodBrand.includes('friendship')));
    if (!brandMatches) continue;

    const prodTokens = normalizeTokens(prod.name);
    let overlap = 0;
    for (const t of itemTokens) {
      if (prodTokens.includes(t)) overlap += 1;
    }
    const union = new Set([...itemTokens, ...prodTokens]).size || 1;
    const score = overlap / union;
    if (overlap >= 2 && score > bestScore) {
      bestScore = score;
      bestMatch = prod;
    }
  }

  return bestScore >= 0.45 ? bestMatch : null;
}

export function getDefaultCategoryImage(category) {
  return category === 'Blade' ? '/images/categories/blade.webp' : '/images/categories/rubber.webp';
}

export function buildSeedInventory() {
  return INITIAL_PDF_INVENTORY.map((item) => {
    const matched = findMatchingStoreProduct(item);
    return {
      ...item,
      costPrice: 0,
      sellPrice: matched?.numericPrice || 0,
      mrpPrice: matched?.mrpPrice || 0,
      image: matched?.image || getDefaultCategoryImage(item.category),
      specs: matched?.specs || `${item.brand} • ${item.category}`,
      storeProductId: matched?.id || null,
      storeProductName: matched?.name || null,
    };
  });
}

export function getItemTotalStock(item) {
  if (!item) return 0;
  if (item.category === 'Blade') return Math.max(0, Number(item.qty) || 0);
  const c = item.colors || {};
  return (
    (Number(c.red) || 0) +
    (Number(c.black) || 0) +
    (Number(c.green) || 0) +
    (Number(c.blue) || 0) +
    (Number(c.violet) || 0)
  );
}

'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ALL_PRODUCTS } from '@/data/allProducts';
import { calcDiscountPercent, formatINR, inferMrpFromSale } from '@/utils/pricing';

const FEATURED_POSTER_NAMES = [
  'Butterfly TENERGY 05',
  'Butterfly TIMOBOLL ALC FL',
  'Butterfly DIGNICS 09 C',
  'Nittaku Fastarc G1',
  'Tibhar EVOLUTION MX-P',
  'Donic Waldner 5000 Bat',
];

const MARKETING_BOTS = [
  {
    name: 'Cron Auto-Indexer',
    schedule: 'Daily Scheduled + Manual Trigger',
    role: 'Pings IndexNow (Bing, Yandex, Naver) & refreshes sitemap + llms.txt discovery.',
    status: 'Active',
  },
  {
    name: 'TrexBot 24/7 Recommender',
    schedule: 'Always-On Storefront Widget',
    role: 'Matches player style & budget to custom blade + rubber setups with 1-click bag add.',
    status: 'Active',
  },
  {
    name: 'Exit & Cart Rescue Bot',
    schedule: 'Idle / Exit Intent Trigger',
    role: 'Captures abandoning shoppers with Free VOC Gluing & WhatsApp expert setup help.',
    status: 'Active',
  },
  {
    name: '1080×1080 Promo Poster & UTM Bot',
    schedule: 'On-Demand Creative Studio',
    role: 'Generates crisp square deal PNGs + UTM-tagged captions tracked directly in /stats.',
    status: 'Active',
  },
  {
    name: 'Order/Lead Webhook Bot',
    schedule: 'Real-Time Edge Worker Hook',
    role: 'Saves orders & leads to Cloudflare D1 and pushes instant alerts to NOTIFY_WEBHOOK_URL.',
    status: 'Edge Ready',
  },
];

const ACQUISITION_TEMPLATES = [
  {
    id: 'reels-shorts',
    badge: 'IG REELS · YT SHORTS',
    title: 'Instagram Reels / YouTube Shorts 3-Script Pack',
    utmNote: 'utm_source=instagram & youtube · utm_medium=reels/shorts',
    body: `SCRIPT 1 (Hook: Fake vs Real Butterfly Gear - 25s)
[0-3s] "90% of Butterfly rubbers sold below ₹3,000 in India are fake — here is how to check."
[3-15s] Show sponge pores, laser batch code & ITTF mark on Butterfly Tenergy 05.
[15-25s] "Get 100% authentic Japan-imported Butterfly & Nittaku gear at 47% OFF MRP + FREE Pan-India shipping + FREE pro VOC gluing."
Link in bio / pinned comment:
https://tabletrex.in/authenticity?utm_source=instagram&utm_medium=reels&utm_campaign=3script_pack

SCRIPT 2 (Hook: Best ₹4,000-₹8,000 Upgrade - 30s)
[0-4s] "Stop playing district tournaments with a ₹1,200 readymade bat."
[4-18s] Pair a controlled all-wood/ALC blade with Nittaku Fastarc G1 or Tibhar Evolution MX-P.
[18-30s] "Try our free 30-second Custom Racket Builder — we glue & edge-tape it free before dispatch."
https://tabletrex.in/builder?utm_source=youtube&utm_medium=shorts&utm_campaign=3script_pack

SCRIPT 3 (Hook: Pro Gluing ASMR + Deal Drop - 20s)
[0-3s] Satisfying VOC-free glue roll + laser blade trim cut.
[3-14s] "Dignics 09C, Tenergy 05 & Timo Boll ALC — authentic batch, insured delivery across India."
[14-20s] "Tap the link for today's live price list."
https://tabletrex.in/deals?utm_source=instagram&utm_medium=reels&utm_campaign=pro_gluing_drop`,
  },
  {
    id: 'academy-coach',
    badge: 'ACADEMY · COACHES',
    title: 'Academy / Coach Bulk WhatsApp Outreach',
    utmNote: 'utm_source=whatsapp · utm_medium=coach_outreach',
    body: `Hello Coach! Quick update from TableTrex India (Pune) — we supply 100% authentic Butterfly, Nittaku, Tibhar & Donic blades, rubbers, and 3-star balls directly to TT academies across India.

What coaches love working with us for:
• Up to 47% OFF official MRP on authentic stock (Tenergy 05, Fastarc G1, Evolution MX-P, Waldner series)
• Extra Academy / Bulk team pricing for 5+ setups or ball boxes
• FREE pro VOC-free blade assembly, rubber cutting & edge tape
• FREE insured express shipping pan-India on every order

View academy rates & submit a quick team requirement (under 30 sec):
https://tabletrex.in/academy?utm_source=whatsapp&utm_medium=coach_outreach&utm_campaign=academy_bulk`,
  },
  {
    id: 'club-status',
    badge: 'WHATSAPP STATUS · CLUBS',
    title: 'TT Club / WhatsApp Status Blast',
    utmNote: 'utm_source=whatsapp · utm_medium=status_blast',
    body: `NEW STOCK DROP AT TABLETREX.IN
Upgrade before your next club ladder or ranking match:

• Butterfly Tenergy 05 — ₹5,610 (MRP ₹10,600 · 47% OFF)
• Nittaku Fastarc G1 — ₹3,095 (MRP ₹5,849 · 47% OFF)
• Tibhar Evolution MX-P — ₹3,818 (MRP ₹7,215 · 47% OFF)
• Butterfly Timo Boll ALC FL — ₹12,807 (MRP ₹24,200 · 47% OFF)

100% Authentic · Free Insured Pan-India Shipping · Free Pro VOC Assembly
Order directly on WhatsApp or explore live deals:
https://tabletrex.in/deals?utm_source=whatsapp&utm_medium=status_blast&utm_campaign=club_deals`,
  },
  {
    id: 'quora-reddit',
    badge: 'QUORA · REDDIT',
    title: 'Quora / Reddit Buyer Advice Templates',
    utmNote: 'utm_source=reddit & quora · utm_medium=buyer_advice',
    body: `TEMPLATE A — "Best custom TT racket upgrade in India (under ₹6k–₹10k)?"
If you are moving up from a premade bat, avoid over-fast carbon at first. Pair a controllable 5-ply / All+ blade with spin-friendly tensor rubbers like Nittaku Fastarc G1 (durable top sheet, great arc) or Donic Baracuda.
You can compare exact speed/spin ratings and total setup cost in INR here (includes free VOC assembly + pan-India insured shipping):
https://tabletrex.in/tools?utm_source=reddit&utm_medium=community_advice&utm_campaign=racket_finder

TEMPLATE B — "Butterfly Tenergy 05 vs Nittaku Fastarc G1 vs Tibhar MX-P?"
Quick rule of thumb from players in India:
1. Tenergy 05 — highest catapult + kick off the bounce, needs active stroke.
2. Fastarc G1 — most linear, super durable in humid Indian halls, crisp block.
3. Evolution MX-P — explosive mid-distance loop, slightly heavier sponge.
Side-by-side specs & current India pricing (47% OFF MRP):
https://tabletrex.in/compare?utm_source=quora&utm_medium=buyer_advice&utm_campaign=gear_compare`,
  },
];

function formatIndexRunInfo(lastIndexRun) {
  if (!lastIndexRun) {
    return {
      label: 'Not recorded yet in this telemetry window (runs daily via Worker Cron or manual trigger below)',
      detail: '',
    };
  }
  if (typeof lastIndexRun === 'string' || typeof lastIndexRun === 'number') {
    const dt = new Date(lastIndexRun);
    const formatted = Number.isNaN(dt.getTime())
      ? String(lastIndexRun)
      : dt.toLocaleString('en-IN', {
          timeZone: 'Asia/Kolkata',
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        });
    return { label: formatted, detail: 'Last recorded IndexNow run' };
  }
  if (typeof lastIndexRun === 'object') {
    const rawTs = lastIndexRun.ts ?? lastIndexRun.at ?? lastIndexRun.timestamp ?? lastIndexRun.created_at;
    let formatted = 'Recorded';
    if (rawTs) {
      const dt = new Date(typeof rawTs === 'string' && /^\d+$/.test(rawTs) ? Number(rawTs) : rawTs);
      formatted = Number.isNaN(dt.getTime())
        ? String(rawTs)
        : dt.toLocaleString('en-IN', {
            timeZone: 'Asia/Kolkata',
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          });
    }
    const parts = [];
    if (lastIndexRun.status) parts.push(`Status: ${lastIndexRun.status}`);
    if (lastIndexRun.submitted !== undefined) parts.push(`${lastIndexRun.submitted} URLs submitted`);
    if (lastIndexRun.urlsCount !== undefined) parts.push(`${lastIndexRun.urlsCount} URLs`);
    if (lastIndexRun.message) parts.push(String(lastIndexRun.message));
    return { label: formatted, detail: parts.join(' · ') };
  }
  return { label: String(lastIndexRun), detail: '' };
}

function wrapCanvasLines(ctx, text, maxWidth, maxLines = 2) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return ['TableTrex Pro Gear'];
  const lines = [];
  let current = '';

  for (let i = 0; i < words.length; i += 1) {
    const candidate = current ? `${current} ${words[i]}` : words[i];
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) {
        lines.push(current);
      }
      current = words[i];
      if (lines.length >= maxLines - 1) {
        // Fit remainder onto final line with ellipsis if needed
        const remaining = [current, ...words.slice(i + 1)].join(' ');
        let trimmed = remaining;
        while (trimmed.length > 3 && ctx.measureText(`${trimmed}...`).width > maxWidth) {
          trimmed = trimmed.slice(0, -1).trimEnd();
        }
        lines.push(trimmed === remaining ? trimmed : `${trimmed}...`);
        return lines;
      }
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, maxLines);
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export default function MarketingKitTab({ storedKey, statsData, onRefresh }) {
  const featuredProducts = useMemo(() => {
    const list = [];
    for (const targetName of FEATURED_POSTER_NAMES) {
      const found = ALL_PRODUCTS.find(
        (p) => p.name.toLowerCase() === targetName.toLowerCase()
      );
      if (found) list.push(found);
    }
    return list.length > 0 ? list : ALL_PRODUCTS.slice(0, 6);
  }, []);

  const [selectedProductId, setSelectedProductId] = useState(
    () => featuredProducts[0]?.id || ALL_PRODUCTS[0]?.id || ''
  );
  const [indexPingState, setIndexPingState] = useState({
    loading: false,
    ok: null,
    message: '',
  });
  const [copiedId, setCopiedId] = useState('');
  const [posterImageNote, setPosterImageNote] = useState('');

  const canvasRef = useRef(null);

  const selectedProduct = useMemo(() => {
    return (
      ALL_PRODUCTS.find((p) => p.id === selectedProductId) ||
      featuredProducts[0] ||
      ALL_PRODUCTS[0]
    );
  }, [selectedProductId, featuredProducts]);

  const productMetrics = useMemo(() => {
    if (!selectedProduct) {
      return { sale: 0, mrp: 0, discountPct: 47, savings: 0 };
    }
    const sale = Number(selectedProduct.numericPrice) || 0;
    const mrp = inferMrpFromSale(sale, selectedProduct.mrpPrice);
    const discountPct =
      Number(selectedProduct.discountPercent) || calcDiscountPercent(mrp, sale) || 47;
    const savings = Math.max(0, mrp - sale);
    return { sale, mrp, discountPct, savings };
  }, [selectedProduct]);

  const indexRunInfo = useMemo(
    () => formatIndexRunInfo(statsData?.lastIndexRun),
    [statsData?.lastIndexRun]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !selectedProduct) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cancelled = false;
    const size = 1080;

    const renderPoster = (loadedImg) => {
      if (cancelled) return;

      // 1. Background canvas
      ctx.fillStyle = '#E8E0D0';
      ctx.fillRect(0, 0, size, size);

      // Subtle editorial grid border frame
      ctx.strokeStyle = 'rgba(17, 17, 16, 0.12)';
      ctx.lineWidth = 2;
      ctx.strokeRect(28, 28, size - 56, size - 56);

      // 2. Top Brand Header Band
      drawRoundedRect(ctx, 48, 48, size - 96, 112, 22);
      ctx.fillStyle = '#111110';
      ctx.fill();

      ctx.fillStyle = '#F5F0E8';
      ctx.font = '800 36px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('TABLETREX.IN', 82, 102);

      ctx.fillStyle = 'rgba(245, 240, 232, 0.72)';
      ctx.font = '700 18px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.fillText('INDIA PRO TABLE TENNIS STORE', 82, 134);

      // Discount badge pill top-right
      const badgeText = `${productMetrics.discountPct}% OFF`;
      drawRoundedRect(ctx, size - 270, 72, 190, 64, 32);
      ctx.fillStyle = '#C9561E';
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 30px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(badgeText, size - 175, 115);

      // 3. White Product Showcase Frame
      const boxX = 48;
      const boxY = 184;
      const boxW = size - 96;
      const boxH = 446;
      drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 26);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = 'rgba(17, 17, 16, 0.1)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Origin & Category pill inside showcase top-left
      const tagLabel = `${String(selectedProduct.brand || 'PRO').toUpperCase()} · ${String(
        selectedProduct.category || 'GEAR'
      ).toUpperCase()}`;
      ctx.font = '800 18px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      const tagWidth = Math.min(460, ctx.measureText(tagLabel).width + 38);
      drawRoundedRect(ctx, boxX + 26, boxY + 24, tagWidth, 40, 20);
      ctx.fillStyle = '#EFE7D8';
      ctx.fill();
      ctx.fillStyle = '#111110';
      ctx.textAlign = 'left';
      ctx.fillText(tagLabel, boxX + 44, boxY + 50);

      if (selectedProduct.origin) {
        ctx.fillStyle = '#1B8A4B';
        ctx.font = '800 18px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(String(selectedProduct.origin).toUpperCase(), boxX + boxW - 28, boxY + 50);
      }

      // Draw .webp product image centered inside showcase frame
      if (loadedImg && loadedImg.naturalWidth > 0 && loadedImg.naturalHeight > 0) {
        const padX = 70;
        const topOffset = 78;
        const bottomPad = 24;
        const availW = boxW - padX * 2;
        const availH = boxH - topOffset - bottomPad;
        const ratio = Math.min(availW / loadedImg.naturalWidth, availH / loadedImg.naturalHeight);
        const drawW = loadedImg.naturalWidth * ratio;
        const drawH = loadedImg.naturalHeight * ratio;
        const imgX = boxX + (boxW - drawW) / 2;
        const imgY = boxY + topOffset + (availH - drawH) / 2;
        ctx.drawImage(loadedImg, imgX, imgY, drawW, drawH);
      } else {
        ctx.fillStyle = '#EFE7D8';
        drawRoundedRect(ctx, size / 2 - 170, boxY + 135, 340, 200, 20);
        ctx.fill();
        ctx.fillStyle = '#6B6558';
        ctx.font = '800 24px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(selectedProduct.brand || 'TABLETREX', size / 2, boxY + 235);
      }

      // 4. Product Title + Specs + Pricing Block
      const infoY = 666;
      ctx.fillStyle = '#111110';
      ctx.font = '900 44px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      const titleLines = wrapCanvasLines(ctx, selectedProduct.name, size - 110, 2);
      titleLines.forEach((line, idx) => {
        ctx.fillText(line, 54, infoY + idx * 52);
      });

      const specsY = infoY + titleLines.length * 52 + 8;
      ctx.fillStyle = '#575145';
      ctx.font = '600 23px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      const specLines = wrapCanvasLines(
        ctx,
        selectedProduct.specs || 'Tournament Grade ITTF Approved Table Tennis Equipment',
        size - 110,
        1
      );
      ctx.fillText(specLines[0], 54, specsY);

      // Pricing Card Band
      const priceCardY = 804;
      drawRoundedRect(ctx, 48, priceCardY, size - 96, 134, 22);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = 'rgba(201, 86, 30, 0.35)';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Sale price
      const saleText = formatINR(productMetrics.sale);
      ctx.fillStyle = '#C9561E';
      ctx.font = '900 68px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(saleText, 80, priceCardY + 86);
      const saleWidth = ctx.measureText(saleText).width;

      // MRP strikethrough
      if (productMetrics.mrp > productMetrics.sale) {
        const mrpX = 80 + saleWidth + 28;
        const mrpText = `MRP ${formatINR(productMetrics.mrp)}`;
        ctx.fillStyle = '#6B6558';
        ctx.font = '700 30px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        ctx.fillText(mrpText, mrpX, priceCardY + 66);
        const mrpW = ctx.measureText(mrpText).width;

        ctx.strokeStyle = '#B42318';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(mrpX - 4, priceCardY + 56);
        ctx.lineTo(mrpX + mrpW + 4, priceCardY + 56);
        ctx.stroke();

        ctx.fillStyle = '#1B8A4B';
        ctx.font = '800 22px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        ctx.fillText(`YOU SAVE ${formatINR(productMetrics.savings)}`, mrpX, priceCardY + 102);
      }

      // 5. Bottom Trust Bar
      drawRoundedRect(ctx, 48, 958, size - 96, 74, 18);
      ctx.fillStyle = '#111110';
      ctx.fill();

      ctx.fillStyle = '#F5F0E8';
      ctx.font = '800 22px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        '100% AUTHENTIC · FREE INDIA SHIPPING · FREE GLUING',
        size / 2,
        1003
      );
    };

    // Paint initial frame immediately so canvas is crisp while image loads
    renderPoster(null);

    if (selectedProduct.image) {
      const img = new window.Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (!cancelled) {
          setPosterImageNote('');
          renderPoster(img);
        }
      };
      img.onerror = () => {
        if (!cancelled) {
          setPosterImageNote('Preview image fallback active (product .webp unavailable locally).');
          renderPoster(null);
        }
      };
      img.src = selectedProduct.image;
    }

    return () => {
      cancelled = true;
    };
  }, [selectedProduct, productMetrics]);

  const handleRunIndexNow = async () => {
    if (!storedKey || indexPingState.loading) return;
    setIndexPingState({ loading: true, ok: null, message: 'Triggering IndexNow bot...' });
    try {
      const res = await fetch('/api/index-ping', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Dashboard-Key': storedKey,
        },
        body: JSON.stringify({ trigger: 'dashboard_manual' }),
      });

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        setIndexPingState({
          loading: false,
          ok: false,
          message: 'Live /api/index-ping endpoint requires Cloudflare Worker deployment.',
        });
        return;
      }

      const json = await res.json();
      if (!res.ok || json?.ok === false) {
        setIndexPingState({
          loading: false,
          ok: false,
          message: json?.error || `IndexNow trigger failed (${res.status}).`,
        });
        return;
      }

      const countPart =
        json?.submitted !== undefined
          ? `${json.submitted} URLs pinged`
          : json?.urlsCount !== undefined
            ? `${json.urlsCount} URLs pinged`
            : 'Sitemap URLs pinged';

      setIndexPingState({
        loading: false,
        ok: true,
        message: json?.message || `IndexNow bot completed (${countPart}).`,
      });
      if (typeof onRefresh === 'function') {
        onRefresh();
      }
    } catch {
      setIndexPingState({
        loading: false,
        ok: false,
        message: 'Network error while calling /api/index-ping.',
      });
    }
  };

  const handleDownloadPoster = () => {
    const canvas = canvasRef.current;
    if (!canvas || !selectedProduct) return;
    try {
      const dataUrl = canvas.toDataURL('image/png');
      const slug = String(selectedProduct.id || selectedProduct.name || 'promo')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-');
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `tabletrex-${slug}-1080x1080.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch {
      setPosterImageNote('Unable to export PNG in this browser context.');
    }
  };

  const copyText = async (key, text) => {
    if (typeof navigator === 'undefined' || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === key ? '' : prev));
      }, 2200);
    } catch {
      // Clipboard write blocked by browser permissions
    }
  };

  const posterCaption = useMemo(() => {
    if (!selectedProduct) return '';
    const productUrl = `https://tabletrex.in/products/${selectedProduct.id}?utm_source=instagram&utm_medium=poster&utm_campaign=deal_poster`;
    return [
      `${selectedProduct.name} — ${productMetrics.discountPct}% OFF INDIA DEAL`,
      `Sale Price: ${formatINR(productMetrics.sale)} (MRP ${formatINR(productMetrics.mrp)} · Save ${formatINR(productMetrics.savings)})`,
      selectedProduct.specs ? `Specs: ${selectedProduct.specs}` : null,
      '',
      '100% Authentic · Free Insured Pan-India Shipping · Free Pro VOC Assembly',
      `Order now: ${productUrl}`,
      '#TableTennisIndia #TableTrex #ButterflyTableTennis #TTIndia #TableTennisGear',
    ]
      .filter((line) => line !== null)
      .join('\n');
  }, [selectedProduct, productMetrics]);

  const cardStyle = {
    background: '#FFFFFF',
    border: '1px solid rgba(17, 17, 16, 0.1)',
    borderRadius: '14px',
    padding: '20px 22px',
    boxShadow: '0 6px 20px rgba(17, 17, 16, 0.04)',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Panel 1: Live Marketing Bots Status & IndexNow Trigger */}
      <section aria-label="Live Marketing Bots Status" style={cardStyle}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '14px',
            marginBottom: '16px',
          }}
        >
          <div>
            <div
              style={{
                fontSize: '0.68rem',
                fontWeight: 800,
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                color: '#C9561E',
                marginBottom: '4px',
              }}
            >
              ZERO-AD-SPEND GROWTH STACK
            </div>
            <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>
              5 Automated Free Marketing Bots
            </h2>
          </div>

          <button
            type="button"
            onClick={handleRunIndexNow}
            disabled={indexPingState.loading}
            style={{
              padding: '10px 18px',
              borderRadius: '10px',
              border: 'none',
              background: indexPingState.loading ? '#6B6558' : '#C9561E',
              color: '#FFFFFF',
              fontSize: '0.78rem',
              fontWeight: 800,
              letterSpacing: '0.04em',
              cursor: indexPingState.loading ? 'wait' : 'pointer',
            }}
          >
            {indexPingState.loading ? 'Pinging IndexNow…' : 'Run IndexNow Bot Now →'}
          </button>
        </div>

        {/* Last Index Run Banner */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '10px',
            padding: '12px 14px',
            borderRadius: '10px',
            background: '#FAF7F2',
            border: '1px solid rgba(17, 17, 16, 0.08)',
            marginBottom: '16px',
            fontSize: '0.8rem',
          }}
        >
          <div>
            <span style={{ fontWeight: 800, color: '#111110' }}>Last IndexNow Bot Run: </span>
            <span style={{ color: '#4A453B', fontWeight: 600 }}>{indexRunInfo.label}</span>
            {indexRunInfo.detail && (
              <span style={{ color: '#6B6558' }}> · {indexRunInfo.detail}</span>
            )}
          </div>

          {indexPingState.message && (
            <span
              role="status"
              style={{
                padding: '4px 10px',
                borderRadius: '999px',
                fontSize: '0.72rem',
                fontWeight: 800,
                background:
                  indexPingState.ok === true
                    ? 'rgba(27, 138, 75, 0.14)'
                    : indexPingState.ok === false
                      ? 'rgba(180, 35, 24, 0.12)'
                      : '#EFE7D8',
                color:
                  indexPingState.ok === true
                    ? '#1B8A4B'
                    : indexPingState.ok === false
                      ? '#B42318'
                      : '#111110',
              }}
            >
              {indexPingState.message}
            </span>
          )}
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '12px',
          }}
        >
          {MARKETING_BOTS.map((bot, idx) => (
            <div
              key={bot.name}
              style={{
                padding: '14px',
                borderRadius: '12px',
                background: '#FAF7F2',
                border: '1px solid rgba(17, 17, 16, 0.08)',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#C9561E' }}>
                  BOT 0{idx + 1}
                </span>
                <span
                  style={{
                    padding: '2px 8px',
                    borderRadius: '999px',
                    background: 'rgba(27, 138, 75, 0.14)',
                    color: '#1B8A4B',
                    fontSize: '0.66rem',
                    fontWeight: 800,
                  }}
                >
                  {bot.status}
                </span>
              </div>
              <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#111110' }}>
                {bot.name}
              </div>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#6B6558' }}>
                {bot.schedule}
              </div>
              <p style={{ margin: '2px 0 0', fontSize: '0.77rem', color: '#3F3A32', lineHeight: 1.45 }}>
                {bot.role}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Panel 2: 1080x1080 Downloadable Deal Poster Generator */}
      <section aria-label="1080 by 1080 Deal Poster Generator" style={cardStyle}>
        <div style={{ marginBottom: '16px' }}>
          <div
            style={{
              fontSize: '0.68rem',
              fontWeight: 800,
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              color: '#C9561E',
              marginBottom: '4px',
            }}
          >
            INSTANT SOCIAL CREATIVE STUDIO
          </div>
          <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>
            1080×1080 Downloadable Deal Poster Generator
          </h2>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '22px',
            alignItems: 'start',
          }}
        >
          {/* Left Controls */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <div
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  letterSpacing: '0.07em',
                  color: '#6B6558',
                  marginBottom: '8px',
                }}
              >
                Quick Picks (Top Converters)
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px' }}>
                {featuredProducts.map((prod) => {
                  const active = prod.id === selectedProduct?.id;
                  return (
                    <button
                      key={prod.id}
                      type="button"
                      onClick={() => setSelectedProductId(prod.id)}
                      style={{
                        padding: '7px 11px',
                        borderRadius: '999px',
                        border: active ? '1px solid #C9561E' : '1px solid rgba(17,17,16,0.15)',
                        background: active ? '#111110' : '#FAF7F2',
                        color: active ? '#FFFFFF' : '#111110',
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {prod.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="poster-product-select"
                style={{
                  display: 'block',
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  letterSpacing: '0.07em',
                  color: '#6B6558',
                  marginBottom: '6px',
                }}
              >
                Or Choose Any Catalog Product ({ALL_PRODUCTS.length} Items)
              </label>
              <select
                id="poster-product-select"
                value={selectedProduct?.id || ''}
                onChange={(e) => setSelectedProductId(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: '10px',
                  border: '1px solid rgba(17,17,16,0.2)',
                  background: '#FAF7F2',
                  color: '#111110',
                  fontSize: '0.84rem',
                  fontWeight: 700,
                }}
              >
                <optgroup label="Featured High-Converting Gear">
                  {featuredProducts.map((p) => (
                    <option key={`feat-${p.id}`} value={p.id}>
                      {p.name} — {formatINR(p.numericPrice)}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Complete TableTrex Catalog">
                  {ALL_PRODUCTS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.brand} · {p.name} ({formatINR(p.numericPrice)})
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            {selectedProduct && (
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: '10px',
                  background: '#FAF7F2',
                  border: '1px solid rgba(17, 17, 16, 0.08)',
                  fontSize: '0.8rem',
                  lineHeight: 1.5,
                }}
              >
                <div style={{ fontWeight: 800, color: '#111110' }}>{selectedProduct.name}</div>
                <div style={{ color: '#6B6558', fontSize: '0.75rem' }}>
                  {selectedProduct.specs}
                </div>
                <div style={{ marginTop: '6px', display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'baseline' }}>
                  <span style={{ fontWeight: 900, fontSize: '1.05rem', color: '#C9561E' }}>
                    {formatINR(productMetrics.sale)}
                  </span>
                  <span style={{ textDecoration: 'line-through', color: '#6B6558', fontSize: '0.78rem' }}>
                    MRP {formatINR(productMetrics.mrp)}
                  </span>
                  <span
                    style={{
                      padding: '2px 8px',
                      borderRadius: '999px',
                      background: 'rgba(27, 138, 75, 0.14)',
                      color: '#1B8A4B',
                      fontSize: '0.7rem',
                      fontWeight: 800,
                    }}
                  >
                    {productMetrics.discountPct}% OFF
                  </span>
                </div>
              </div>
            )}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
              <button
                type="button"
                onClick={handleDownloadPoster}
                style={{
                  padding: '11px 16px',
                  borderRadius: '10px',
                  border: 'none',
                  background: '#111110',
                  color: '#FFFFFF',
                  fontSize: '0.78rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                Download 1080×1080 Poster (PNG)
              </button>

              <button
                type="button"
                onClick={() => copyText('poster-caption', posterCaption)}
                style={{
                  padding: '11px 16px',
                  borderRadius: '10px',
                  border: '1px solid #C9561E',
                  background: copiedId === 'poster-caption' ? '#1B8A4B' : '#FFFFFF',
                  color: copiedId === 'poster-caption' ? '#FFFFFF' : '#C9561E',
                  borderColor: copiedId === 'poster-caption' ? '#1B8A4B' : '#C9561E',
                  fontSize: '0.78rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                {copiedId === 'poster-caption'
                  ? '✓ Caption + UTM Copied!'
                  : 'Copy WhatsApp / Instagram Caption (with ?utm_source=)'}
              </button>
            </div>

            {posterImageNote && (
              <div style={{ fontSize: '0.74rem', color: '#B42318', fontWeight: 600 }}>
                {posterImageNote}
              </div>
            )}

            <pre
              style={{
                margin: 0,
                padding: '12px',
                borderRadius: '10px',
                background: '#FAF7F2',
                border: '1px solid rgba(17, 17, 16, 0.08)',
                fontSize: '0.73rem',
                color: '#3F3A32',
                whiteSpace: 'pre-wrap',
                fontFamily: 'inherit',
                lineHeight: 1.5,
              }}
            >
              {posterCaption}
            </pre>
          </div>

          {/* Right Canvas Preview */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
            <canvas
              ref={canvasRef}
              width={1080}
              height={1080}
              aria-label="1080 by 1080 promotional poster preview"
              style={{
                width: '100%',
                maxWidth: '460px',
                height: 'auto',
                borderRadius: '14px',
                border: '1px solid rgba(17, 17, 16, 0.14)',
                boxShadow: '0 14px 36px rgba(17, 17, 16, 0.12)',
                display: 'block',
              }}
            />
            <span style={{ fontSize: '0.72rem', color: '#6B6558', fontWeight: 700 }}>
              Live 1080×1080px Square PNG Preview (Instagram · WhatsApp Status · Facebook)
            </span>
          </div>
        </div>
      </section>

      {/* Panel 3: Ready-to-Use Free Acquisition Templates + Webhook Guide */}
      <section aria-label="Ready-to-Use Free Acquisition Templates" style={cardStyle}>
        <div style={{ marginBottom: '16px' }}>
          <div
            style={{
              fontSize: '0.68rem',
              fontWeight: 800,
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              color: '#C9561E',
              marginBottom: '4px',
            }}
          >
            AUTO-TRACKED UTM DISTRIBUTION PACK
          </div>
          <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>
            Ready-to-Use Free Acquisition Templates (With Auto-Tracked UTM Links)
          </h2>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '14px',
            marginBottom: '18px',
          }}
        >
          {ACQUISITION_TEMPLATES.map((tpl) => {
            const isCopied = copiedId === tpl.id;
            return (
              <div
                key={tpl.id}
                style={{
                  padding: '16px',
                  borderRadius: '12px',
                  background: '#FAF7F2',
                  border: '1px solid rgba(17, 17, 16, 0.1)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '10px',
                }}
              >
                <div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '8px',
                      marginBottom: '6px',
                    }}
                  >
                    <span style={{ fontSize: '0.68rem', fontWeight: 800, color: '#C9561E', letterSpacing: '0.07em' }}>
                      {tpl.badge}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyText(tpl.id, tpl.body)}
                      style={{
                        padding: '6px 12px',
                        borderRadius: '8px',
                        border: 'none',
                        background: isCopied ? '#1B8A4B' : '#111110',
                        color: '#FFFFFF',
                        fontSize: '0.72rem',
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      {isCopied ? '✓ Copied!' : 'Copy Template'}
                    </button>
                  </div>

                  <h3 style={{ margin: '0 0 4px', fontSize: '0.94rem', fontWeight: 800 }}>
                    {tpl.title}
                  </h3>
                  <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#1B8A4B', marginBottom: '8px' }}>
                    Tracked via {tpl.utmNote}
                  </div>
                </div>

                <pre
                  style={{
                    margin: 0,
                    padding: '10px 12px',
                    borderRadius: '8px',
                    background: '#FFFFFF',
                    border: '1px solid rgba(17, 17, 16, 0.08)',
                    fontSize: '0.74rem',
                    color: '#2E2A23',
                    whiteSpace: 'pre-wrap',
                    fontFamily: 'inherit',
                    lineHeight: 1.48,
                    maxHeight: '220px',
                    overflowY: 'auto',
                  }}
                >
                  {tpl.body}
                </pre>
              </div>
            );
          })}
        </div>

        {/* Concise Telegram / Discord Webhook Setup Guide */}
        <div
          style={{
            padding: '16px 18px',
            borderRadius: '12px',
            background: '#111110',
            color: '#F5F0E8',
          }}
        >
          <div
            style={{
              fontSize: '0.7rem',
              fontWeight: 800,
              letterSpacing: '0.09em',
              textTransform: 'uppercase',
              color: '#C9561E',
              marginBottom: '4px',
            }}
          >
            REAL-TIME ORDER &amp; LEAD ALERTS
          </div>
          <h3 style={{ margin: '0 0 8px', fontSize: '1rem', fontWeight: 800 }}>
            Connect Free Telegram or Discord Alerts via Worker Secret
          </h3>
          <p style={{ margin: '0 0 10px', fontSize: '0.8rem', color: 'rgba(245,240,232,0.8)', lineHeight: 1.5 }}>
            Every WhatsApp order, consultation lead, newsletter signup, and academy bulk inquiry saved to D1
            automatically triggers a JSON POST to <code style={{ color: '#FF9E70' }}>NOTIFY_WEBHOOK_URL</code> when set:
          </p>
          <ol
            style={{
              margin: '0 0 10px',
              paddingLeft: '18px',
              fontSize: '0.78rem',
              color: 'rgba(245,240,232,0.86)',
              lineHeight: 1.65,
            }}
          >
            <li>
              <strong>Discord (Zero code):</strong> Server Settings → Integrations → Webhooks → Copy Webhook URL.
              <br />
              <strong>Telegram:</strong> Forward a free Cloudflare Worker / Pipedream / Make HTTPS URL to{' '}
              <code>https://api.telegram.org/bot&lt;TOKEN&gt;/sendMessage</code>.
            </li>
            <li>
              Inside <code>worker-telemetry</code>, store the HTTPS URL securely:
              <code
                style={{
                  display: 'inline-block',
                  marginLeft: '8px',
                  padding: '2px 8px',
                  borderRadius: '6px',
                  background: 'rgba(255,255,255,0.1)',
                  color: '#FF9E70',
                }}
              >
                npx wrangler secret put NOTIFY_WEBHOOK_URL
              </code>
            </li>
          </ol>
        </div>
      </section>
    </div>
  );
}

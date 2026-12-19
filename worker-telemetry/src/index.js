const IST_OFFSET_MS = 330 * 60 * 1000;
const MAX_BODY_CHARS = 16384;
const DEFAULT_DAYS = 7;
const MAX_DAYS = 90;

const BOT_UA_REGEX = /bot|crawler|spider|headless|curl|wget|lighthouse|pagespeed|GTmetrix|UptimeRobot/i;
const PAGES_DEV_ORIGIN_REGEX = /^https:\/\/[a-z0-9-]+\.tabletrex\.pages\.dev$/i;
const ALLOWED_EXACT_ORIGINS = new Set([
  'https://tabletrex.in',
  'https://www.tabletrex.in',
  'https://tabletrex.pages.dev',
]);

const LEAD_EVENT_TYPES = new Set(['lead_submit', 'newsletter', 'academy_bulk', 'exit_rescue']);
const ALLOWED_EXPLICIT_EVENTS = new Set(['bot_recommend']);
const ALLOWED_ORDER_STATUSES = new Set(['initiated', 'confirmed', 'shipped', 'cancelled']);

const INDEXNOW_KEY = '8f4c2b9a7e1d40c59b3e6a1f2d8c4b0e';
const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow';
const INDEXNOW_SITEMAP_URL = 'https://tabletrex.in/sitemap.xml';
const INDEXNOW_MAX_BATCH_SIZE = 10000;
const INDEXNOW_PRIORITY_URLS = [
  'https://tabletrex.in/',
  'https://tabletrex.in/deals',
  'https://tabletrex.in/price-list',
  'https://tabletrex.in/builder',
  'https://tabletrex.in/compare',
  'https://tabletrex.in/tools',
  'https://tabletrex.in/authenticity',
  'https://tabletrex.in/academy',
  'https://tabletrex.in/products',
  'https://tabletrex.in/blog',
  'https://tabletrex.in/collections/table-tennis-rackets-best-price-india',
  'https://tabletrex.in/collections/table-tennis-rubbers-india',
  'https://tabletrex.in/collections/table-tennis-blades-india',
  'https://tabletrex.in/collections/table-tennis-balls-3-star-india',
  'https://tabletrex.in/collections/butterfly-table-tennis-india',
  'https://tabletrex.in/collections/donic-table-tennis-india',
  'https://tabletrex.in/collections/nittaku-table-tennis-india',
  'https://tabletrex.in/collections/tibhar-table-tennis-india',
  'https://tabletrex.in/collections/table-tennis-rackets-under-2000-india',
  'https://tabletrex.in/collections/table-tennis-rackets-under-1000-india',
  'https://tabletrex.in/compare/tenergy-05-vs-dignics-09c',
  'https://tabletrex.in/compare/timo-boll-alc-vs-viscaria',
  'https://tabletrex.in/compare/fastarc-g1-vs-tenergy-05',
  'https://tabletrex.in/compare/evolution-mxp-vs-tenergy-05',
  'https://tabletrex.in/compare/dignics-09c-vs-evolution-mxp',
  'https://tabletrex.in/compare/viscaria-vs-harimoto-innerforce-alc',
  'https://tabletrex.in/compare/donic-bluestorm-z1-vs-tibhar-evolution-mxp',
  'https://tabletrex.in/compare/petr-korbel-vs-donic-waldner-allplay',
  'https://tabletrex.in/india/pune',
  'https://tabletrex.in/india/mumbai',
  'https://tabletrex.in/india/bangalore',
  'https://tabletrex.in/india/delhi',
  'https://tabletrex.in/sitemap.xml',
  'https://tabletrex.in/rss.xml',
  'https://tabletrex.in/llms-full.txt',
];
const EDGE_WARM_URLS = [
  'https://tabletrex.in/sitemap.xml',
  'https://tabletrex.in/merchant-feed.xml',
  'https://tabletrex.in/llms-full.txt',
];

const TEXT_ENCODER = new TextEncoder();

/**
 * Return YYYY-MM-DD in IST (+05:30) for a given epoch millisecond timestamp.
 */
function getIstDay(ms) {
  return new Date(ms + IST_OFFSET_MS).toISOString().slice(0, 10);
}

/**
 * Resolve an allowed CORS origin for TableTrex storefronts.
 */
function resolveCorsOrigin(request) {
  const origin = request.headers.get('Origin') || '';
  if (ALLOWED_EXACT_ORIGINS.has(origin) || PAGES_DEV_ORIGIN_REGEX.test(origin)) {
    return origin;
  }
  return 'https://tabletrex.in';
}

/**
 * Build standard CORS headers for /api/* responses.
 */
function buildCorsHeaders(request, extra = {}) {
  return {
    'Access-Control-Allow-Origin': resolveCorsOrigin(request),
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Dashboard-Key',
    'Vary': 'Origin',
    ...extra,
  };
}

/**
 * Return a JSON response with CORS headers.
 */
function jsonResponse(data, status, request, extraHeaders = {}) {
  return Response.json(data, {
    status,
    headers: buildCorsHeaders(request, extraHeaders),
  });
}

/**
 * Constant-time comparison of X-Dashboard-Key against env.DASHBOARD_KEY.
 * Fails closed when DASHBOARD_KEY is unset or empty.
 */
async function verifyDashboardAuth(request, env) {
  const expected = typeof env?.DASHBOARD_KEY === 'string' ? env.DASHBOARD_KEY : '';
  if (!expected) {
    return false;
  }

  const provided = request.headers.get('X-Dashboard-Key') || '';
  if (!provided) {
    return false;
  }

  const [providedHash, expectedHash] = await Promise.all([
    crypto.subtle.digest('SHA-256', TEXT_ENCODER.encode(provided)),
    crypto.subtle.digest('SHA-256', TEXT_ENCODER.encode(expected)),
  ]);

  return crypto.subtle.timingSafeEqual(providedHash, expectedHash);
}

/**
 * Check if User-Agent matches known bots, crawlers, or synthetic monitors.
 */
function isBotUserAgent(userAgent) {
  return BOT_UA_REGEX.test(userAgent || '');
}

/**
 * Hash visitor IP with the IST day salt so zero raw IPs are stored.
 */
async function hashVisitorDaily(ip, dayIst) {
  const input = `${ip || 'unknown'}:${dayIst}`;
  const digest = await crypto.subtle.digest('SHA-256', TEXT_ENCODER.encode(input));
  const bytes = new Uint8Array(digest);
  let hex = '';
  for (let i = 0; i < bytes.length; i += 1) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

/**
 * Stream-read and parse a JSON body while enforcing a strict < 16384 char limit.
 */
async function readBoundedJson(request) {
  const contentLengthHeader = request.headers.get('Content-Length');
  if (contentLengthHeader !== null) {
    const contentLength = Number.parseInt(contentLengthHeader, 10);
    if (Number.isFinite(contentLength) && contentLength >= MAX_BODY_CHARS) {
      return { error: 'Payload too large', status: 413 };
    }
  }

  if (!request.body) {
    return { error: 'Empty request body', status: 400 };
  }

  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let text = '';
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        totalBytes += value.byteLength;
        if (totalBytes >= MAX_BODY_CHARS) {
          await reader.cancel();
          return { error: 'Payload too large', status: 413 };
        }
        text += decoder.decode(value, { stream: true });
        if (text.length >= MAX_BODY_CHARS) {
          await reader.cancel();
          return { error: 'Payload too large', status: 413 };
        }
      }
    }
    text += decoder.decode();
  } catch {
    return { error: 'Unable to read request body', status: 400 };
  }

  if (!text || text.length >= MAX_BODY_CHARS) {
    return { error: text ? 'Payload too large' : 'Empty request body', status: text ? 413 : 400 };
  }

  try {
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { error: 'JSON payload must be an object', status: 400 };
    }
    return { data: parsed };
  } catch {
    return { error: 'Invalid JSON body', status: 400 };
  }
}

function cleanStr(value, maxLen = 256) {
  if (value === null || value === undefined) return null;
  const trimmed = String(value).trim();
  if (!trimmed) return null;
  return trimmed.length > maxLen ? trimmed.slice(0, maxLen) : trimmed;
}

function toFiniteNumber(value, fallback = 0) {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

function serializeJsonField(value, maxLen = 4096) {
  if (value === null || value === undefined) return null;
  try {
    const serialized = typeof value === 'string' ? value : JSON.stringify(value);
    if (!serialized) return null;
    return serialized.length > maxLen ? serialized.slice(0, maxLen) : serialized;
  } catch {
    return null;
  }
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Format a concise human-readable notification message for Slack/Discord/webhook consumers.
 */
function formatNotifyText(notifySummary) {
  if (notifySummary.type === 'whatsapp_order') {
    const orderRef = notifySummary.order_ref || 'NEW';
    const customer = notifySummary.customer_name || 'Guest';
    const city = notifySummary.city_pincode || 'India';
    const total = Number(notifySummary.total_inr || 0).toLocaleString('en-IN');
    return `TableTrex Order ${orderRef}: ₹${total} · ${customer} (${city}) [${notifySummary.source}]`;
  }
  const leadLabel = notifySummary.type || 'lead';
  const name = notifySummary.name || 'Visitor';
  const city = notifySummary.city_pincode || 'India';
  const note = notifySummary.looking_for ? ` · ${notifySummary.looking_for}` : '';
  return `TableTrex Lead (${leadLabel}): ${name} (${city})${note} [${notifySummary.source}]`;
}

/**
 * Send Slack/Discord-compatible webhook notification when NOTIFY_WEBHOOK_URL is configured.
 * Invoked inside ctx.waitUntil(...) via persistTelemetryAndNotify.
 */
async function notifyWebhookIfConfigured(env, notifySummary, nowMs) {
  if (!notifySummary || typeof env?.NOTIFY_WEBHOOK_URL !== 'string' || !env.NOTIFY_WEBHOOK_URL.startsWith('https://')) {
    return;
  }

  const messageText = formatNotifyText(notifySummary);

  try {
    await fetch(env.NOTIFY_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: messageText,
        content: messageText,
        service: 'tabletrex',
        ts: nowMs,
        ...notifySummary,
      }),
      signal: AbortSignal.timeout(5000),
    });
  } catch (webhookError) {
    console.error(
      JSON.stringify({
        level: 'error',
        route: '/api/track',
        message: 'Notify webhook failed',
        error: webhookError instanceof Error ? webhookError.message : String(webhookError),
      })
    );
  }
}

/**
 * Persist telemetry event (and order/lead row when applicable) in D1,
 * plus optional notification webhook when NOTIFY_WEBHOOK_URL is configured.
 */
async function persistTelemetryAndNotify(env, payload, visitorHash, nowMs, dayIst) {
  try {
    const db = env.DB;
    if (!db) {
      console.error(JSON.stringify({ level: 'error', route: '/api/track', message: 'D1 DB binding missing' }));
      return;
    }

    const eventType = cleanStr(payload.event_type, 64);
    const meta = isPlainObject(payload.meta) ? payload.meta : {};
    const path = cleanStr(payload.path ?? payload.page_path ?? payload.landingPath, 512);
    const sessionId = cleanStr(payload.session_id ?? payload.sessionId, 128);
    const source = cleanStr(payload.source ?? payload.utm_source, 128);
    const medium = cleanStr(payload.medium ?? payload.utm_medium, 128);
    const campaign = cleanStr(payload.campaign ?? payload.utm_campaign, 128);
    const ref = cleanStr(payload.ref, 128);
    const productId = cleanStr(payload.product_id ?? payload.productId, 128);
    const productName = cleanStr(payload.product_name ?? payload.productName, 256);
    const valueInr = toFiniteNumber(payload.value_inr ?? payload.value ?? payload.total_inr ?? payload.price, 0);
    const metaJson = Object.keys(meta).length > 0 ? serializeJsonField(meta, 4096) : null;

    const statements = [
      db
        .prepare(
          `INSERT INTO events (
            ts, day_ist, event_type, path, session_id, visitor_hash,
            source, medium, campaign, ref, product_id, product_name, value_inr, meta_json
          ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14)`
        )
        .bind(
          nowMs,
          dayIst,
          eventType,
          path,
          sessionId,
          visitorHash,
          source,
          medium,
          campaign,
          ref,
          productId,
          productName,
          valueInr,
          metaJson
        ),
    ];

    let notifySummary = null;

    if (eventType === 'whatsapp_order') {
      const orderRef = cleanStr(payload.order_ref ?? payload.orderRef ?? meta.order_ref, 64);
      const customerName = cleanStr(payload.customer_name ?? payload.customerName ?? payload.name ?? meta.customer_name, 128);
      const customerPhone = cleanStr(payload.customer_phone ?? payload.customerPhone ?? payload.phone ?? meta.customer_phone, 32);
      const cityPincode = cleanStr(payload.city_pincode ?? payload.cityPincode ?? payload.pincode ?? meta.city_pincode, 128);
      const paymentMethod = cleanStr(payload.payment_method ?? payload.paymentMethod ?? meta.payment_method, 64);
      const freeAssembly = payload.free_assembly ?? payload.freeAssembly ?? meta.free_assembly ? 1 : 0;
      const promoCode = cleanStr(payload.promo_code ?? payload.promoCode ?? meta.promo_code, 64);
      const totalInr = toFiniteNumber(payload.total_inr ?? payload.totalInr ?? payload.value_inr ?? payload.value ?? meta.total_inr, 0);
      const itemsJson = serializeJsonField(payload.items ?? payload.items_json ?? meta.items, 8192);

      statements.push(
        db
          .prepare(
            `INSERT INTO orders (
              ts, day_ist, order_ref, customer_name, customer_phone, city_pincode,
              payment_method, free_assembly, promo_code, total_inr, items_json,
              source, campaign, ref, status
            ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, 'initiated')`
          )
          .bind(
            nowMs,
            dayIst,
            orderRef,
            customerName,
            customerPhone,
            cityPincode,
            paymentMethod,
            freeAssembly,
            promoCode,
            totalInr,
            itemsJson,
            source,
            campaign,
            ref
          )
      );

      notifySummary = {
        type: 'whatsapp_order',
        day_ist: dayIst,
        order_ref: orderRef,
        customer_name: customerName,
        city_pincode: cityPincode,
        total_inr: totalInr,
        source: source || 'direct',
      };
    } else if (LEAD_EVENT_TYPES.has(eventType)) {
      const leadType = cleanStr(payload.lead_type ?? eventType, 64) || eventType;
      const name = cleanStr(payload.name ?? payload.customer_name ?? meta.name, 128);
      const phone = cleanStr(payload.phone ?? payload.customer_phone ?? meta.phone, 32);
      const email = cleanStr(payload.email ?? meta.email, 160);
      const cityPincode = cleanStr(payload.city_pincode ?? payload.cityPincode ?? payload.city ?? meta.city_pincode, 128);
      const level = cleanStr(payload.level ?? payload.player_level ?? meta.level, 64);
      const budget = cleanStr(payload.budget ?? meta.budget, 64);
      const lookingFor = cleanStr(payload.looking_for ?? payload.lookingFor ?? payload.message ?? meta.looking_for, 512);

      statements.push(
        db
          .prepare(
            `INSERT INTO leads (
              ts, day_ist, lead_type, name, phone, email, city_pincode,
              level, budget, looking_for, source, ref
            ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)`
          )
          .bind(
            nowMs,
            dayIst,
            leadType,
            name,
            phone,
            email,
            cityPincode,
            level,
            budget,
            lookingFor,
            source,
            ref
          )
      );

      notifySummary = {
        type: leadType,
        day_ist: dayIst,
        name,
        city_pincode: cityPincode,
        looking_for: lookingFor,
        source: source || 'direct',
      };
    }

    await db.batch(statements);

    await notifyWebhookIfConfigured(env, notifySummary, nowMs);
  } catch (error) {
    console.error(
      JSON.stringify({
        level: 'error',
        route: '/api/track',
        message: 'Failed to persist telemetry',
        error: error instanceof Error ? error.message : String(error),
      })
    );
  }
}

/**
 * Handle POST /api/track
 */
async function handleTrack(request, env, ctx) {
  const userAgent = request.headers.get('User-Agent') || '';
  if (isBotUserAgent(userAgent)) {
    return jsonResponse({ ok: true, bot: true }, 200, request);
  }

  const parsed = await readBoundedJson(request);
  if (parsed.error) {
    return jsonResponse({ ok: false, error: parsed.error }, parsed.status, request);
  }

  const payload = parsed.data;
  const eventType = cleanStr(payload.event_type, 64);
  if (!eventType || (!ALLOWED_EXPLICIT_EVENTS.has(eventType) && !/^[a-z0-9_:-]{1,64}$/i.test(eventType))) {
    return jsonResponse({ ok: false, error: 'Invalid or missing event_type' }, 400, request);
  }

  const nowMs = Date.now();
  const dayIst = getIstDay(nowMs);
  const sessionId = cleanStr(payload.session_id ?? payload.sessionId, 128);

  let visitorHash = null;
  if (!sessionId) {
    const clientIp =
      request.headers.get('CF-Connecting-IP') ||
      request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() ||
      'unknown';
    visitorHash = await hashVisitorDaily(clientIp, dayIst);
  }

  ctx.waitUntil(persistTelemetryAndNotify(env, { ...payload, event_type: eventType }, visitorHash, nowMs, dayIst));

  return jsonResponse({ ok: true, accepted: true, day_ist: dayIst }, 200, request);
}

/**
 * Build continuous list of IST YYYY-MM-DD strings from oldest to todayIst.
 */
function buildIstDayWindow(nowMs, days) {
  const list = [];
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    list.push(getIstDay(nowMs - offset * 86400000));
  }
  return list;
}

/**
 * Handle GET /api/stats?days=7
 */
async function handleGetStats(request, env, url) {
  const authorized = await verifyDashboardAuth(request, env);
  if (!authorized) {
    return jsonResponse({ ok: false, error: 'Unauthorized' }, 401, request);
  }

  if (!env.DB) {
    return jsonResponse({ ok: false, error: 'Database binding unavailable' }, 503, request);
  }

  const rawDays = Number.parseInt(url.searchParams.get('days') || String(DEFAULT_DAYS), 10);
  const days = Number.isFinite(rawDays) ? Math.min(MAX_DAYS, Math.max(1, rawDays)) : DEFAULT_DAYS;

  const nowMs = Date.now();
  const dayWindow = buildIstDayWindow(nowMs, days);
  const startDayIst = dayWindow[0];
  const todayIst = dayWindow[dayWindow.length - 1];

  const db = env.DB;

  const results = await db.batch([
    // 0: Today events summary
    db
      .prepare(
        `SELECT
          COUNT(DISTINCT COALESCE(NULLIF(session_id, ''), visitor_hash)) AS visits,
          SUM(CASE WHEN event_type IN ('page_view', 'pageview') THEN 1 ELSE 0 END) AS pageViews,
          SUM(CASE WHEN event_type IN ('product_view', 'view_item') THEN 1 ELSE 0 END) AS productViews,
          SUM(CASE WHEN event_type = 'add_to_cart' THEN 1 ELSE 0 END) AS addToCarts
        FROM events
        WHERE day_ist = ?1`
      )
      .bind(todayIst),

    // 1: Today orders summary
    db
      .prepare(
        `SELECT
          COUNT(*) AS whatsappOrders,
          SUM(CASE WHEN status IN ('confirmed', 'shipped') THEN 1 ELSE 0 END) AS confirmedOrders,
          COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total_inr ELSE 0 END), 0) AS initiatedRevenue,
          COALESCE(SUM(CASE WHEN status IN ('confirmed', 'shipped') THEN total_inr ELSE 0 END), 0) AS confirmedRevenue
        FROM orders
        WHERE day_ist = ?1`
      )
      .bind(todayIst),

    // 2: Today leads count
    db.prepare(`SELECT COUNT(*) AS leadsCount FROM leads WHERE day_ist = ?1`).bind(todayIst),

    // 3: Range events summary
    db
      .prepare(
        `SELECT
          COUNT(DISTINCT COALESCE(NULLIF(session_id, ''), visitor_hash)) AS visits,
          SUM(CASE WHEN event_type IN ('page_view', 'pageview') THEN 1 ELSE 0 END) AS pageViews,
          SUM(CASE WHEN event_type IN ('product_view', 'view_item') THEN 1 ELSE 0 END) AS productViews,
          SUM(CASE WHEN event_type = 'add_to_cart' THEN 1 ELSE 0 END) AS addToCarts
        FROM events
        WHERE day_ist >= ?1 AND day_ist <= ?2`
      )
      .bind(startDayIst, todayIst),

    // 4: Range orders summary
    db
      .prepare(
        `SELECT
          COUNT(*) AS whatsappOrders,
          SUM(CASE WHEN status IN ('confirmed', 'shipped') THEN 1 ELSE 0 END) AS confirmedOrders,
          COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total_inr ELSE 0 END), 0) AS initiatedRevenue,
          COALESCE(SUM(CASE WHEN status IN ('confirmed', 'shipped') THEN total_inr ELSE 0 END), 0) AS confirmedRevenue
        FROM orders
        WHERE day_ist >= ?1 AND day_ist <= ?2`
      )
      .bind(startDayIst, todayIst),

    // 5: Range leads count
    db.prepare(`SELECT COUNT(*) AS leadsCount FROM leads WHERE day_ist >= ?1 AND day_ist <= ?2`).bind(startDayIst, todayIst),

    // 6: Daily events series
    db
      .prepare(
        `SELECT
          day_ist,
          COUNT(DISTINCT COALESCE(NULLIF(session_id, ''), visitor_hash)) AS visits,
          SUM(CASE WHEN event_type IN ('page_view', 'pageview') THEN 1 ELSE 0 END) AS pageViews,
          SUM(CASE WHEN event_type = 'add_to_cart' THEN 1 ELSE 0 END) AS addToCarts
        FROM events
        WHERE day_ist >= ?1 AND day_ist <= ?2
        GROUP BY day_ist
        ORDER BY day_ist ASC`
      )
      .bind(startDayIst, todayIst),

    // 7: Daily orders series
    db
      .prepare(
        `SELECT
          day_ist,
          COUNT(*) AS orders,
          COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total_inr ELSE 0 END), 0) AS revenue
        FROM orders
        WHERE day_ist >= ?1 AND day_ist <= ?2
        GROUP BY day_ist
        ORDER BY day_ist ASC`
      )
      .bind(startDayIst, todayIst),

    // 8: Top 10 pages
    db
      .prepare(
        `SELECT
          path,
          COUNT(*) AS views,
          COUNT(DISTINCT COALESCE(NULLIF(session_id, ''), visitor_hash)) AS visits
        FROM events
        WHERE day_ist >= ?1 AND day_ist <= ?2
          AND event_type IN ('page_view', 'pageview')
          AND path IS NOT NULL AND path != ''
        GROUP BY path
        ORDER BY views DESC
        LIMIT 10`
      )
      .bind(startDayIst, todayIst),

    // 9: Top 12 products
    db
      .prepare(
        `SELECT
          product_id,
          COALESCE(MAX(NULLIF(product_name, '')), product_id) AS product_name,
          SUM(CASE WHEN event_type IN ('product_view', 'view_item') THEN 1 ELSE 0 END) AS views,
          SUM(CASE WHEN event_type = 'add_to_cart' THEN 1 ELSE 0 END) AS carts
        FROM events
        WHERE day_ist >= ?1 AND day_ist <= ?2
          AND product_id IS NOT NULL AND product_id != ''
          AND event_type IN ('product_view', 'view_item', 'add_to_cart')
        GROUP BY product_id
        ORDER BY carts DESC, views DESC
        LIMIT 12`
      )
      .bind(startDayIst, todayIst),

    // 10: Traffic sources (visits)
    db
      .prepare(
        `SELECT
          COALESCE(NULLIF(source, ''), 'direct') AS source,
          COUNT(DISTINCT COALESCE(NULLIF(session_id, ''), visitor_hash)) AS visits
        FROM events
        WHERE day_ist >= ?1 AND day_ist <= ?2
        GROUP BY COALESCE(NULLIF(source, ''), 'direct')`
      )
      .bind(startDayIst, todayIst),

    // 11: Traffic sources (orders & revenue)
    db
      .prepare(
        `SELECT
          COALESCE(NULLIF(source, ''), 'direct') AS source,
          COUNT(*) AS orders,
          COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total_inr ELSE 0 END), 0) AS revenue
        FROM orders
        WHERE day_ist >= ?1 AND day_ist <= ?2
        GROUP BY COALESCE(NULLIF(source, ''), 'direct')`
      )
      .bind(startDayIst, todayIst),

    // 12: Recent 30 orders
    db.prepare(`SELECT * FROM orders ORDER BY id DESC LIMIT 30`),

    // 13: Recent 30 leads
    db.prepare(`SELECT * FROM leads ORDER BY id DESC LIMIT 30`),

    // 14: Latest cron_index_run event
    db.prepare(
      `SELECT ts, day_ist, meta_json
       FROM events
       WHERE event_type = 'cron_index_run'
       ORDER BY id DESC
       LIMIT 1`
    ),
  ]);

  const todayEvents = results[0]?.results?.[0] || {};
  const todayOrders = results[1]?.results?.[0] || {};
  const todayLeads = results[2]?.results?.[0] || {};
  const rangeEvents = results[3]?.results?.[0] || {};
  const rangeOrders = results[4]?.results?.[0] || {};
  const rangeLeads = results[5]?.results?.[0] || {};

  const dailyEventMap = new Map();
  for (const row of results[6]?.results || []) {
    dailyEventMap.set(row.day_ist, row);
  }

  const dailyOrderMap = new Map();
  for (const row of results[7]?.results || []) {
    dailyOrderMap.set(row.day_ist, row);
  }

  const dailySeries = dayWindow.map((day) => {
    const ev = dailyEventMap.get(day) || {};
    const ord = dailyOrderMap.get(day) || {};
    return {
      day_ist: day,
      visits: Number(ev.visits || 0),
      pageViews: Number(ev.pageViews || 0),
      addToCarts: Number(ev.addToCarts || 0),
      orders: Number(ord.orders || 0),
      revenue: Number(ord.revenue || 0),
    };
  });

  const topPages = (results[8]?.results || []).map((row) => ({
    path: row.path,
    views: Number(row.views || 0),
    visits: Number(row.visits || 0),
  }));

  const topProducts = (results[9]?.results || []).map((row) => ({
    product_id: row.product_id,
    product_name: row.product_name,
    views: Number(row.views || 0),
    carts: Number(row.carts || 0),
  }));

  const sourceMap = new Map();
  for (const row of results[10]?.results || []) {
    sourceMap.set(row.source, {
      source: row.source,
      visits: Number(row.visits || 0),
      orders: 0,
      revenue: 0,
    });
  }
  for (const row of results[11]?.results || []) {
    const existing = sourceMap.get(row.source) || {
      source: row.source,
      visits: 0,
      orders: 0,
      revenue: 0,
    };
    existing.orders = Number(row.orders || 0);
    existing.revenue = Number(row.revenue || 0);
    sourceMap.set(row.source, existing);
  }
  const sources = Array.from(sourceMap.values()).sort(
    (a, b) => b.visits - a.visits || b.revenue - a.revenue
  );

  const lastIndexRow = results[14]?.results?.[0] || null;
  const lastIndexRun = lastIndexRow
    ? {
        ts: Number(lastIndexRow.ts || 0),
        day_ist: lastIndexRow.day_ist || null,
        meta_json: lastIndexRow.meta_json || null,
      }
    : null;

  return jsonResponse(
    {
      ok: true,
      days,
      today: {
        day_ist: todayIst,
        visits: Number(todayEvents.visits || 0),
        pageViews: Number(todayEvents.pageViews || 0),
        productViews: Number(todayEvents.productViews || 0),
        addToCarts: Number(todayEvents.addToCarts || 0),
        whatsappOrders: Number(todayOrders.whatsappOrders || 0),
        leadsCount: Number(todayLeads.leadsCount || 0),
        initiatedRevenue: Number(todayOrders.initiatedRevenue || 0),
        confirmedRevenue: Number(todayOrders.confirmedRevenue || 0),
        confirmedOrders: Number(todayOrders.confirmedOrders || 0),
      },
      range: {
        days,
        start_day_ist: startDayIst,
        end_day_ist: todayIst,
        visits: Number(rangeEvents.visits || 0),
        pageViews: Number(rangeEvents.pageViews || 0),
        productViews: Number(rangeEvents.productViews || 0),
        addToCarts: Number(rangeEvents.addToCarts || 0),
        whatsappOrders: Number(rangeOrders.whatsappOrders || 0),
        leadsCount: Number(rangeLeads.leadsCount || 0),
        initiatedRevenue: Number(rangeOrders.initiatedRevenue || 0),
        confirmedRevenue: Number(rangeOrders.confirmedRevenue || 0),
        confirmedOrders: Number(rangeOrders.confirmedOrders || 0),
      },
      dailySeries,
      topPages,
      topProducts,
      sources,
      recentOrders: results[12]?.results || [],
      recentLeads: results[13]?.results || [],
      lastIndexRun,
    },
    200,
    request,
    { 'Cache-Control': 'no-store' }
  );
}

/**
 * Handle PATCH /api/stats (update order status)
 */
async function handlePatchStats(request, env) {
  const authorized = await verifyDashboardAuth(request, env);
  if (!authorized) {
    return jsonResponse({ ok: false, error: 'Unauthorized' }, 401, request);
  }

  if (!env.DB) {
    return jsonResponse({ ok: false, error: 'Database binding unavailable' }, 503, request);
  }

  const parsed = await readBoundedJson(request);
  if (parsed.error) {
    return jsonResponse({ ok: false, error: parsed.error }, parsed.status, request);
  }

  const id = Number(parsed.data.id);
  const status = cleanStr(parsed.data.status, 32)?.toLowerCase() || '';

  if (!Number.isSafeInteger(id) || id <= 0) {
    return jsonResponse({ ok: false, error: 'Valid positive order id is required' }, 400, request);
  }

  if (!ALLOWED_ORDER_STATUSES.has(status)) {
    return jsonResponse(
      { ok: false, error: 'Status must be one of: initiated, confirmed, shipped, cancelled' },
      400,
      request
    );
  }

  const updateResult = await env.DB
    .prepare(`UPDATE orders SET status = ?1 WHERE id = ?2`)
    .bind(status, id)
    .run();

  if (!updateResult.meta || updateResult.meta.changes === 0) {
    return jsonResponse({ ok: false, error: 'Order not found' }, 404, request);
  }

  console.log(
    JSON.stringify({
      level: 'info',
      route: '/api/stats',
      method: 'PATCH',
      order_id: id,
      status,
    })
  );

  return jsonResponse({ ok: true, id, status }, 200, request, { 'Cache-Control': 'no-store' });
}

/**
 * Extract unique TableTrex URLs from sitemap XML `<loc>` elements.
 */
function extractSitemapUrls(xmlText) {
  const urls = [];
  const seen = new Set();
  const locRegex = /<loc>\s*([^<]+?)\s*<\/loc>/gi;

  for (const match of xmlText.matchAll(locRegex)) {
    const rawUrl = match[1]
      .trim()
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'");

    if (rawUrl.startsWith('https://tabletrex.in/') && !seen.has(rawUrl)) {
      seen.add(rawUrl);
      urls.push(rawUrl);
    }
  }

  return urls;
}

/**
 * Fetch live sitemap.xml and return all extracted URLs, falling back to
 * INDEXNOW_PRIORITY_URLS if fetching or XML parsing produces no URLs.
 */
async function getIndexNowUrlList() {
  try {
    const res = await fetch(INDEXNOW_SITEMAP_URL, {
      method: 'GET',
      headers: { 'User-Agent': 'TableTrex-IndexNowBot' },
      signal: AbortSignal.timeout(8000),
    });

    if (res.ok) {
      const xmlText = await res.text();
      const sitemapUrls = extractSitemapUrls(xmlText);
      if (sitemapUrls.length > 0) {
        return { urlList: sitemapUrls, source: 'sitemap' };
      }
    } else {
      await res.body?.cancel();
    }
  } catch (sitemapError) {
    console.error(
      JSON.stringify({
        level: 'warn',
        route: '/api/index-ping',
        message: 'Sitemap fetch failed; falling back to priority URLs',
        error: sitemapError instanceof Error ? sitemapError.message : String(sitemapError),
      })
    );
  }

  return { urlList: INDEXNOW_PRIORITY_URLS, source: 'fallback' };
}

/**
 * Submit all TableTrex sitemap URLs (with priority fallback) to IndexNow,
 * warm edge cache for key feeds, and log the run cleanly into D1 events.
 */
async function runIndexNowAndCacheWarm(env) {
  const nowMs = Date.now();
  const dayIst = getIstDay(nowMs);
  const { urlList, source } = await getIndexNowUrlList();
  const urlsCount = urlList.length;
  let status = 0;

  try {
    for (let i = 0; i < urlList.length; i += INDEXNOW_MAX_BATCH_SIZE) {
      const batch = urlList.slice(i, i + INDEXNOW_MAX_BATCH_SIZE);
      const indexRes = await fetch(INDEXNOW_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify({
          host: 'tabletrex.in',
          key: INDEXNOW_KEY,
          keyLocation: `https://tabletrex.in/${INDEXNOW_KEY}.txt`,
          urlList: batch,
        }),
        signal: AbortSignal.timeout(8000),
      });
      status = indexRes.status;
      await indexRes.body?.cancel();
    }
  } catch (indexError) {
    console.error(
      JSON.stringify({
        level: 'error',
        route: '/api/index-ping',
        message: 'IndexNow submission failed',
        error: indexError instanceof Error ? indexError.message : String(indexError),
      })
    );
  }

  await Promise.allSettled(
    EDGE_WARM_URLS.map(async (warmUrl) => {
      const res = await fetch(warmUrl, {
        method: 'GET',
        headers: { 'User-Agent': 'TableTrex-WarmBot' },
        signal: AbortSignal.timeout(8000),
      });
      await res.body?.cancel();
    })
  );

  if (env?.DB) {
    try {
      await env.DB
        .prepare(
          `INSERT INTO events (
            ts, day_ist, event_type, path, meta_json
          ) VALUES (?1, ?2, 'cron_index_run', '/api/index-ping', ?3)`
        )
        .bind(nowMs, dayIst, JSON.stringify({ status, urlsCount, source }))
        .run();
    } catch (dbError) {
      console.error(
        JSON.stringify({
          level: 'error',
          route: '/api/index-ping',
          message: 'Failed to log cron_index_run event',
          error: dbError instanceof Error ? dbError.message : String(dbError),
        })
      );
    }
  }

  return {
    status,
    urlsCount,
    source,
    timestamp: nowMs,
  };
}

/**
 * Handle POST /api/index-ping
 */
async function handleIndexPing(request, env) {
  const authorized = await verifyDashboardAuth(request, env);
  if (!authorized) {
    return jsonResponse({ ok: false, error: 'Unauthorized' }, 401, request);
  }

  const result = await runIndexNowAndCacheWarm(env);
  return jsonResponse(
    {
      ok: true,
      status: result.status,
      urlsCount: result.urlsCount,
      timestamp: result.timestamp,
    },
    200,
    request,
    { 'Cache-Control': 'no-store' }
  );
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const { pathname } = url;
    const method = request.method.toUpperCase();

    try {
      if (method === 'OPTIONS' && pathname.startsWith('/api/')) {
        return new Response(null, {
          status: 204,
          headers: buildCorsHeaders(request, { 'Access-Control-Max-Age': '86400' }),
        });
      }

      if (pathname === '/api/health') {
        if (method !== 'GET') {
          return jsonResponse({ ok: false, error: 'Method not allowed' }, 405, request, { Allow: 'GET, OPTIONS' });
        }
        return jsonResponse(
          {
            ok: true,
            service: 'tabletrex-telemetry',
            hasDb: Boolean(env?.DB),
            hasAuth: Boolean(env?.DASHBOARD_KEY),
          },
          200,
          request,
          { 'Cache-Control': 'no-store' }
        );
      }

      if (pathname === '/api/track') {
        if (method !== 'POST') {
          return jsonResponse({ ok: false, error: 'Method not allowed' }, 405, request, { Allow: 'POST, OPTIONS' });
        }
        return await handleTrack(request, env, ctx);
      }

      if (pathname === '/api/stats') {
        if (method === 'GET') {
          return await handleGetStats(request, env, url);
        }
        if (method === 'PATCH') {
          return await handlePatchStats(request, env);
        }
        return jsonResponse({ ok: false, error: 'Method not allowed' }, 405, request, {
          Allow: 'GET, PATCH, OPTIONS',
        });
      }

      if (pathname === '/api/index-ping') {
        if (method !== 'POST') {
          return jsonResponse({ ok: false, error: 'Method not allowed' }, 405, request, {
            Allow: 'POST, OPTIONS',
          });
        }
        return await handleIndexPing(request, env);
      }

      return jsonResponse({ ok: false, error: 'Not found' }, 404, request);
    } catch (error) {
      console.error(
        JSON.stringify({
          level: 'error',
          route: pathname,
          method,
          error: error instanceof Error ? error.message : String(error),
        })
      );
      return jsonResponse({ ok: false, error: 'Internal server error' }, 500, request);
    }
  },

  async scheduled(controller, env, ctx) {
    ctx.waitUntil(runIndexNowAndCacheWarm(env));
  },
};

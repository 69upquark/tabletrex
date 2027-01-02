const IST_OFFSET_MS = 330 * 60 * 1000;
const MAX_BODY_CHARS = 16384;
const MAX_ADMIN_BODY_CHARS = 524288;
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
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Dashboard-Key, X-Admin-Pin',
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

async function timingSafeMatch(provided, expected) {
  if (!provided || !expected) return false;
  const [providedHash, expectedHash] = await Promise.all([
    crypto.subtle.digest('SHA-256', TEXT_ENCODER.encode(provided)),
    crypto.subtle.digest('SHA-256', TEXT_ENCODER.encode(expected)),
  ]);
  return crypto.subtle.timingSafeEqual(providedHash, expectedHash);
}

/**
 * Constant-time comparison of X-Dashboard-Key against env.DASHBOARD_KEY.
 * Fails closed when DASHBOARD_KEY is unset or empty.
 */
async function verifyDashboardAuth(request, env) {
  const expected = typeof env?.DASHBOARD_KEY === 'string' ? env.DASHBOARD_KEY : '';
  const provided = request.headers.get('X-Dashboard-Key') || '';
  return timingSafeMatch(provided, expected);
}

/**
 * Verify Admin Stock panel PIN (from D1 admin_settings.admin_pin) or owner DASHBOARD_KEY.
 */
async function verifyAdminAuth(request, env) {
  if (await verifyDashboardAuth(request, env)) {
    return true;
  }
  const providedPin = cleanStr(request.headers.get('X-Admin-Pin'), 64);
  if (!providedPin || !env?.DB) {
    return false;
  }
  const row = await env.DB
    .prepare(`SELECT value FROM admin_settings WHERE key = 'admin_pin' LIMIT 1`)
    .first();
  const expectedPin = row?.value ? String(row.value) : '';
  if (!expectedPin) {
    return false;
  }
  return timingSafeMatch(providedPin, expectedPin);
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
 * Stream-read and parse a JSON body while enforcing a configurable max payload size.
 */
async function readBoundedJson(request, maxChars = MAX_BODY_CHARS) {
  const contentLengthHeader = request.headers.get('Content-Length');
  if (contentLengthHeader !== null) {
    const contentLength = Number.parseInt(contentLengthHeader, 10);
    if (Number.isFinite(contentLength) && contentLength >= maxChars) {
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
        if (totalBytes >= maxChars) {
          await reader.cancel();
          return { error: 'Payload too large', status: 413 };
        }
        text += decoder.decode(value, { stream: true });
        if (text.length >= maxChars) {
          await reader.cancel();
          return { error: 'Payload too large', status: 413 };
        }
      }
    }
    text += decoder.decode();
  } catch {
    return { error: 'Unable to read request body', status: 400 };
  }

  if (!text || text.length >= maxChars) {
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
    const phone = notifySummary.customer_phone ? ` (${notifySummary.customer_phone})` : '';
    const email = notifySummary.customer_email ? ` · ${notifySummary.customer_email}` : '';
    const city = notifySummary.city_pincode || 'India';
    const mode = notifySummary.payment_method ? ` · ${notifySummary.payment_method}` : '';
    const total = Number(notifySummary.total_inr || 0).toLocaleString('en-IN');
    return `TableTrex Order ${orderRef}: ₹${total} · ${customer}${phone}${email} · ${city}${mode} [${notifySummary.source}]`;
  }
  const leadLabel = notifySummary.type || 'lead';
  const name = notifySummary.name || 'Visitor';
  const city = notifySummary.city_pincode || 'India';
  const note = notifySummary.looking_for ? ` · ${notifySummary.looking_for}` : '';
  return `TableTrex Lead (${leadLabel}): ${name} (${city})${note} [${notifySummary.source}]`;
}

/**
 * Send instant notification when NOTIFY_WEBHOOK_URL (ntfy.sh, Slack, Discord, Zapier)
 * or Telegram (TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID) is configured.
 */
async function notifyWebhookIfConfigured(env, notifySummary, nowMs) {
  if (!notifySummary) return;

  const messageText = formatNotifyText(notifySummary);
  const titleText =
    notifySummary.type === 'whatsapp_order'
      ? `New Order ${notifySummary.order_ref || ''} — ₹${Number(notifySummary.total_inr || 0).toLocaleString('en-IN')}`
      : `New TableTrex Lead (${notifySummary.type || 'lead'})`;

  const tasks = [];

  if (typeof env?.NOTIFY_WEBHOOK_URL === 'string' && env.NOTIFY_WEBHOOK_URL.startsWith('https://')) {
    const isNtfy = /^https:\/\/ntfy\.sh\//i.test(env.NOTIFY_WEBHOOK_URL);
    tasks.push(
      fetch(
        env.NOTIFY_WEBHOOK_URL,
        isNtfy
          ? {
              method: 'POST',
              headers: {
                'Content-Type': 'text/plain; charset=utf-8',
                Title: titleText,
                Priority: notifySummary.type === 'whatsapp_order' ? 'high' : 'default',
                Tags: notifySummary.type === 'whatsapp_order' ? 'package,moneybag' : 'inbox_tray',
                Click: 'https://tabletrex.in/admin',
              },
              body: messageText,
              signal: AbortSignal.timeout(5000),
            }
          : {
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
            }
      ).catch((webhookError) => {
        console.error(
          JSON.stringify({
            level: 'error',
            route: '/api/track',
            message: 'Notify webhook failed',
            error: webhookError instanceof Error ? webhookError.message : String(webhookError),
          })
        );
      })
    );
  }

  if (env?.TELEGRAM_BOT_TOKEN && env?.TELEGRAM_CHAT_ID) {
    tasks.push(
      fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: String(env.TELEGRAM_CHAT_ID),
          text: `${titleText}\n${messageText}\nhttps://tabletrex.in/admin`,
        }),
        signal: AbortSignal.timeout(5000),
      }).catch((tgError) => {
        console.error(
          JSON.stringify({
            level: 'error',
            route: '/api/track',
            message: 'Telegram notify failed',
            error: tgError instanceof Error ? tgError.message : String(tgError),
          })
        );
      })
    );
  }

  if (tasks.length > 0) {
    await Promise.all(tasks);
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
      const customerEmail = cleanStr(payload.customer_email ?? payload.customerEmail ?? payload.email ?? meta.customer_email, 160);
      const cityPincode = cleanStr(payload.city_pincode ?? payload.cityPincode ?? payload.pincode ?? meta.city_pincode, 128);
      const paymentMethod = cleanStr(payload.payment_method ?? payload.paymentMethod ?? meta.payment_method, 64);
      const freeAssembly = payload.free_assembly ?? payload.freeAssembly ?? meta.free_assembly ? 1 : 0;
      const promoCode = cleanStr(payload.promo_code ?? payload.promoCode ?? meta.promo_code, 64);
      const totalInr = toFiniteNumber(payload.total_inr ?? payload.totalInr ?? payload.value_inr ?? payload.value ?? meta.total_inr, 0);
      const itemsJson = serializeJsonField(payload.items ?? payload.items_json ?? meta.items, 8192);

      const phoneDigits = String(customerPhone || '').replace(/\D/g, '');
      if (phoneDigits.length >= 10) {
        statements.push(
          db
            .prepare(
              `INSERT INTO orders (
              ts, day_ist, order_ref, customer_name, customer_phone, customer_email, city_pincode,
              payment_method, free_assembly, promo_code, total_inr, items_json,
              source, campaign, ref, status
            ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, 'initiated')`
            )
            .bind(
              nowMs,
              dayIst,
              orderRef,
              customerName,
              customerPhone,
              customerEmail,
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
        if (promoCode) {
          await ensureCouponsTable(db);
          statements.push(
            db
              .prepare(
                `UPDATE coupons SET used_count = COALESCE(used_count, 0) + 1, updated_at = ?2 WHERE code = ?1`
              )
              .bind(normalizeCouponCode(promoCode), nowMs)
          );
        }
      }

      notifySummary = {
        type: 'whatsapp_order',
        day_ist: dayIst,
        order_ref: orderRef,
        customer_name: customerName,
        customer_phone: customerPhone,
        customer_email: customerEmail,
        city_pincode: cityPincode,
        payment_method: paymentMethod,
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

  const cf = request.cf && typeof request.cf === 'object' ? request.cf : {};
  const existingMeta = isPlainObject(payload.meta) ? payload.meta : {};
  let refHost = cleanStr(existingMeta.ref_host ?? payload.ref_host, 128);
  if (!refHost) {
    const rawRef = request.headers.get('Referer') || '';
    if (rawRef) {
      try {
        const h = new URL(rawRef).hostname.replace(/^www\./i, '').toLowerCase();
        if (h && h !== 'tabletrex.in') refHost = h;
      } catch {}
    }
  }
  const enrichedMeta = {
    ...existingMeta,
    ...(cf.country ? { cf_country: cleanStr(cf.country, 8) } : {}),
    ...(cf.region ? { cf_region: cleanStr(cf.region, 64) } : {}),
    ...(cf.city ? { cf_city: cleanStr(cf.city, 64) } : {}),
    ...(refHost ? { ref_host: refHost } : {}),
  };

  ctx.waitUntil(
    persistTelemetryAndNotify(
      env,
      { ...payload, event_type: eventType, meta: enrichedMeta },
      visitorHash,
      nowMs,
      dayIst
    )
  );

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
 * Map a D1 admin_inventory row to frontend AdminStockClient item format.
 */
function mapAdminInventoryRow(r) {
  const base = {
    id: r.id,
    sortOrder: Number(r.sort_order) || 0,
    category: r.category,
    brand: r.brand,
    name: r.name,
    rawName: r.raw_name || r.name,
    pdfPage: r.pdf_page ?? null,
    image: r.image || null,
    specs: r.specs || `${r.brand} • ${r.category}`,
    costPrice: Number(r.cost_price) || 0,
    sellPrice: Number(r.sell_price) || 0,
    mrpPrice: Number(r.mrp_price) || 0,
    storeProductId: r.store_product_id || null,
    storeProductName: r.store_product_name || null,
    batchRaw: r.batch_raw || '',
    note: r.note || '',
    archived: Boolean(r.archived),
    updatedAt: Number(r.updated_at) || 0,
    updatedBy: r.updated_by || '',
  };
  if (r.category === 'Rubber') {
    base.colors = {
      red: Math.max(0, Number(r.red) || 0),
      black: Math.max(0, Number(r.black) || 0),
      green: Math.max(0, Number(r.green) || 0),
      blue: Math.max(0, Number(r.blue) || 0),
      violet: Math.max(0, Number(r.violet) || 0),
    };
  } else {
    base.qty = Math.max(0, Number(r.qty) || 0);
  }
  return base;
}

function mapAdminSaleRow(s) {
  return {
    id: s.id,
    soldAt: s.sold_at,
    itemId: s.item_id,
    itemName: s.item_name,
    brand: s.brand,
    category: s.category,
    variant: s.variant,
    colorKey: s.color_key || null,
    qty: Number(s.qty) || 0,
    unitSellPrice: Number(s.unit_sell_price) || 0,
    unitCostPrice: Number(s.unit_cost_price) || 0,
    totalRevenue: Number(s.total_revenue) || 0,
    totalCost: Number(s.total_cost) || 0,
    profit: Number(s.profit) || 0,
    channel: s.channel || 'Other',
    buyerName: s.buyer_name || '',
    note: s.note || '',
    soldBy: s.sold_by || '',
    voided: Boolean(s.voided),
  };
}

const VALID_COLOR_KEYS = new Set(['red', 'black', 'green', 'blue', 'violet']);
const COUPON_CODE_REGEX = /^[A-Z0-9_-]{2,32}$/;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function normalizeCouponCode(raw) {
  return String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '');
}

async function ensureCouponsTable(db) {
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS coupons (
        code TEXT PRIMARY KEY,
        discount_type TEXT NOT NULL,
        discount_value REAL NOT NULL,
        min_order_inr REAL DEFAULT 0,
        max_discount_inr REAL DEFAULT 0,
        usage_limit INTEGER DEFAULT 0,
        used_count INTEGER DEFAULT 0,
        expires_at TEXT,
        active INTEGER DEFAULT 1,
        note TEXT,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      )`
    )
    .run();

  await db
    .prepare(
      `INSERT OR IGNORE INTO coupons (
        code, discount_type, discount_value, min_order_inr, max_discount_inr,
        usage_limit, used_count, expires_at, active, note, created_at, updated_at
      ) VALUES (
        'TTXCLUB5', 'percent', 5, 10000, 0,
        0, 0, NULL, 1, 'Default club & combo discount (5% off orders ≥ ₹10,000)', ?1, ?1
      )`
    )
    .bind(Date.now())
    .run();
}

function mapCouponRow(c) {
  return {
    code: c.code,
    discountType: c.discount_type === 'fixed' ? 'fixed' : 'percent',
    discountValue: Number(c.discount_value) || 0,
    minOrderInr: Number(c.min_order_inr) || 0,
    maxDiscountInr: Number(c.max_discount_inr) || 0,
    usageLimit: Number(c.usage_limit) || 0,
    usedCount: Number(c.used_count) || 0,
    expiresAt: c.expires_at || '',
    active: Boolean(c.active),
    note: c.note || '',
    createdAt: Number(c.created_at) || 0,
    updatedAt: Number(c.updated_at) || 0,
  };
}

function evaluateCoupon(row, subtotalInr, nowMs = Date.now()) {
  if (!row) {
    return { valid: false, error: 'Coupon code not found.' };
  }
  const coupon = mapCouponRow(row);
  if (!coupon.active) {
    return { valid: false, error: `Coupon ${coupon.code} is currently paused.` };
  }
  const todayIst = getIstDay(nowMs);
  if (coupon.expiresAt && ISO_DATE_REGEX.test(coupon.expiresAt) && coupon.expiresAt < todayIst) {
    return { valid: false, error: `Coupon ${coupon.code} expired on ${coupon.expiresAt}.` };
  }
  if (coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit) {
    return { valid: false, error: `Coupon ${coupon.code} has reached its usage limit.` };
  }
  const subtotal = Math.max(0, toFiniteNumber(subtotalInr, 0));
  if (coupon.minOrderInr > 0 && subtotal < coupon.minOrderInr) {
    return {
      valid: false,
      error: `Add ₹${Math.ceil(coupon.minOrderInr - subtotal).toLocaleString('en-IN')} more to unlock ${coupon.code} (min order ₹${coupon.minOrderInr.toLocaleString('en-IN')}).`,
      minOrderInr: coupon.minOrderInr,
    };
  }
  let discountAmount =
    coupon.discountType === 'fixed'
      ? Math.round(coupon.discountValue)
      : Math.round((subtotal * coupon.discountValue) / 100);
  if (coupon.discountType === 'percent' && coupon.maxDiscountInr > 0) {
    discountAmount = Math.min(discountAmount, Math.round(coupon.maxDiscountInr));
  }
  discountAmount = Math.max(0, Math.min(discountAmount, Math.round(subtotal)));
  const summary =
    coupon.discountType === 'fixed'
      ? `₹${coupon.discountValue.toLocaleString('en-IN')} OFF`
      : `${coupon.discountValue}% OFF${coupon.maxDiscountInr > 0 ? ` (up to ₹${coupon.maxDiscountInr.toLocaleString('en-IN')})` : ''}`;
  return {
    valid: true,
    coupon: {
      code: coupon.code,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      minOrderInr: coupon.minOrderInr,
      maxDiscountInr: coupon.maxDiscountInr,
      discountAmount,
      message: `✓ ${coupon.code} applied — ${summary}!`,
    },
  };
}

async function handleAdminRoute(request, env, pathname, method) {
  if (!env?.DB) {
    return jsonResponse({ ok: false, error: 'Database not configured' }, 500, request);
  }

  const authorized = await verifyAdminAuth(request, env);
  if (!authorized) {
    return jsonResponse({ ok: false, error: 'Invalid admin PIN' }, 401, request);
  }

  // GET /api/admin — fetch full shared inventory + sales + incoming web orders + reviews + coupons
  if (pathname === '/api/admin' && method === 'GET') {
    await ensureCouponsTable(env.DB);
    const [invRes, salesRes, ordersRes, reviewsRes, couponsRes] = await Promise.all([
      env.DB.prepare(`SELECT * FROM admin_inventory ORDER BY sort_order ASC, brand ASC, name ASC`).all(),
      env.DB.prepare(`SELECT * FROM admin_sales ORDER BY sold_at DESC LIMIT 2000`).all(),
      env.DB.prepare(`SELECT * FROM orders ORDER BY ts DESC LIMIT 200`).all(),
      env.DB.prepare(`SELECT * FROM reviews ORDER BY created_at DESC LIMIT 200`).all(),
      env.DB.prepare(`SELECT * FROM coupons ORDER BY active DESC, created_at DESC`).all(),
    ]);
    const invRows = Array.isArray(invRes?.results) ? invRes.results : [];
    const saleRows = Array.isArray(salesRes?.results) ? salesRes.results : [];
    const orderRows = Array.isArray(ordersRes?.results) ? ordersRes.results : [];
    const reviewRows = Array.isArray(reviewsRes?.results) ? reviewsRes.results : [];
    const couponRows = Array.isArray(couponsRes?.results) ? couponsRes.results : [];
    return jsonResponse(
      {
        ok: true,
        seeded: invRows.length > 0,
        inventory: invRows.map(mapAdminInventoryRow),
        sales: saleRows.map(mapAdminSaleRow),
        orders: orderRows.map((o) => {
          let parsedItems = [];
          try {
            const raw = JSON.parse(o.items_json || '[]');
            parsedItems = Array.isArray(raw) ? raw : [];
          } catch {
            parsedItems = [];
          }
          return {
            id: Number(o.id),
            ts: Number(o.ts) || 0,
            dayIst: o.day_ist || '',
            orderRef: o.order_ref || `TTX-${o.id}`,
            customerName: o.customer_name || 'Guest',
            customerPhone: o.customer_phone || '',
            customerEmail: o.customer_email || '',
            cityPincode: o.city_pincode || '',
            paymentMethod: o.payment_method || 'UPI',
            freeAssembly: Boolean(o.free_assembly),
            promoCode: o.promo_code || '',
            totalInr: Number(o.total_inr) || 0,
            items: parsedItems,
            source: o.source || 'direct',
            status: o.status || 'initiated',
            courierName: o.courier_name || '',
            trackingId: o.tracking_id || '',
            trackingUrl: o.tracking_url || '',
          };
        }),
        reviews: reviewRows.map((r) => ({
          id: Number(r.id),
          orderRef: r.order_ref || '',
          productId: r.product_id || '',
          reviewerName: r.reviewer_name || 'Buyer',
          city: r.city || '',
          rating: Number(r.rating) || 5,
          comment: r.comment || '',
          photoData: r.photo_data || '',
          verified: Boolean(r.verified),
          approved: Boolean(r.approved),
          createdAt: Number(r.created_at) || 0,
        })),
        coupons: couponRows.map(mapCouponRow),
        serverTime: Date.now(),
      },
      200,
      request,
      { 'Cache-Control': 'no-store' }
    );
  }

  // PATCH /api/admin/order — update incoming web order status and/or shipment tracking from /admin
  if (pathname === '/api/admin/order' && method === 'PATCH') {
    const parsed = await readBoundedJson(request, MAX_BODY_CHARS);
    if (parsed.error) return jsonResponse({ ok: false, error: parsed.error }, parsed.status, request);

    const id = Number(parsed.data?.id);
    if (!Number.isSafeInteger(id) || id <= 0) {
      return jsonResponse({ ok: false, error: 'Valid positive order id is required' }, 400, request);
    }

    const sets = [];
    const binds = [];
    const result = { ok: true, id };

    if (parsed.data?.status !== undefined) {
      const status = cleanStr(parsed.data.status, 32)?.toLowerCase() || '';
      if (!ALLOWED_ORDER_STATUSES.has(status)) {
        return jsonResponse(
          { ok: false, error: 'Status must be one of: initiated, confirmed, shipped, cancelled' },
          400,
          request
        );
      }
      sets.push(`status = ?${binds.length + 1}`);
      binds.push(status);
      result.status = status;
    }

    if (parsed.data?.courierName !== undefined) {
      const courierName = cleanStr(parsed.data.courierName, 80) || null;
      sets.push(`courier_name = ?${binds.length + 1}`);
      binds.push(courierName);
      result.courierName = courierName || '';
    }

    if (parsed.data?.trackingId !== undefined) {
      const trackingId = cleanStr(parsed.data.trackingId, 80) || null;
      sets.push(`tracking_id = ?${binds.length + 1}`);
      binds.push(trackingId);
      result.trackingId = trackingId || '';
    }

    if (parsed.data?.trackingUrl !== undefined) {
      const rawUrl = cleanStr(parsed.data.trackingUrl, 500) || '';
      let safeUrl = null;
      if (rawUrl) {
        if (/^https?:\/\//i.test(rawUrl)) {
          safeUrl = rawUrl;
        } else {
          return jsonResponse(
            { ok: false, error: 'Tracking URL must start with https:// or http://' },
            400,
            request
          );
        }
      }
      sets.push(`tracking_url = ?${binds.length + 1}`);
      binds.push(safeUrl);
      result.trackingUrl = safeUrl || '';
    }

    if (sets.length === 0) {
      return jsonResponse({ ok: false, error: 'No fields to update' }, 400, request);
    }

    binds.push(id);
    const updateRes = await env.DB
      .prepare(`UPDATE orders SET ${sets.join(', ')} WHERE id = ?${binds.length}`)
      .bind(...binds)
      .run();
    if (!updateRes.meta || updateRes.meta.changes === 0) {
      return jsonResponse({ ok: false, error: 'Order not found' }, 404, request);
    }
    return jsonResponse(result, 200, request, { 'Cache-Control': 'no-store' });
  }

  // PATCH /api/admin/review — approve or hide a submitted buyer review
  if (pathname === '/api/admin/review' && method === 'PATCH') {
    const parsed = await readBoundedJson(request, MAX_BODY_CHARS);
    if (parsed.error) return jsonResponse({ ok: false, error: parsed.error }, parsed.status, request);
    const id = Number(parsed.data?.id);
    const approved = parsed.data?.approved ? 1 : 0;
    if (!Number.isSafeInteger(id) || id <= 0) {
      return jsonResponse({ ok: false, error: 'Valid review id is required' }, 400, request);
    }
    const upd = await env.DB.prepare(`UPDATE reviews SET approved = ?1 WHERE id = ?2`).bind(approved, id).run();
    if (!upd.meta || upd.meta.changes === 0) {
      return jsonResponse({ ok: false, error: 'Review not found' }, 404, request);
    }
    return jsonResponse({ ok: true, id, approved: Boolean(approved) }, 200, request, { 'Cache-Control': 'no-store' });
  }

  // DELETE /api/admin/review — delete a buyer review
  if (pathname === '/api/admin/review' && method === 'DELETE') {
    const parsed = await readBoundedJson(request, MAX_BODY_CHARS);
    if (parsed.error) return jsonResponse({ ok: false, error: parsed.error }, parsed.status, request);
    const id = Number(parsed.data?.id);
    if (!Number.isSafeInteger(id) || id <= 0) {
      return jsonResponse({ ok: false, error: 'Valid review id is required' }, 400, request);
    }
    const del = await env.DB.prepare(`DELETE FROM reviews WHERE id = ?1`).bind(id).run();
    if (!del.meta || del.meta.changes === 0) {
      return jsonResponse({ ok: false, error: 'Review not found' }, 404, request);
    }
    return jsonResponse({ ok: true, id }, 200, request, { 'Cache-Control': 'no-store' });
  }

  // DELETE /api/admin/order — permanently delete an order/enquiry from /admin
  if (pathname === '/api/admin/order' && method === 'DELETE') {
    const parsed = await readBoundedJson(request, MAX_BODY_CHARS);
    if (parsed.error) return jsonResponse({ ok: false, error: parsed.error }, parsed.status, request);

    const id = Number(parsed.data?.id);
    if (!Number.isSafeInteger(id) || id <= 0) {
      return jsonResponse({ ok: false, error: 'Valid positive order id is required' }, 400, request);
    }
    const delRes = await env.DB.prepare(`DELETE FROM orders WHERE id = ?1`).bind(id).run();
    if (!delRes.meta || delRes.meta.changes === 0) {
      return jsonResponse({ ok: false, error: 'Order not found' }, 404, request);
    }
    return jsonResponse({ ok: true, deletedId: id }, 200, request, { 'Cache-Control': 'no-store' });
  }

  // POST /api/admin/seed — seed initial inventory only if D1 table is empty (or force=true on reset)
  if (pathname === '/api/admin/seed' && method === 'POST') {
    const parsed = await readBoundedJson(request, MAX_ADMIN_BODY_CHARS);
    if (parsed.error) return jsonResponse({ ok: false, error: parsed.error }, parsed.status, request);

    const items = Array.isArray(parsed.data?.items) ? parsed.data.items : [];
    const force = Boolean(parsed.data?.force);
    const updatedBy = cleanStr(parsed.data?.updatedBy, 64) || 'Owner';

    if (items.length === 0) {
      return jsonResponse({ ok: false, error: 'No items supplied' }, 400, request);
    }

    const existingCountRow = await env.DB.prepare(`SELECT COUNT(*) AS cnt FROM admin_inventory`).first();
    const existingCount = Number(existingCountRow?.cnt) || 0;

    if (existingCount > 0 && !force) {
      const existing = await env.DB.prepare(
        `SELECT * FROM admin_inventory ORDER BY sort_order ASC, brand ASC, name ASC`
      ).all();
      return jsonResponse(
        {
          ok: true,
          alreadySeeded: true,
          inventory: (existing?.results || []).map(mapAdminInventoryRow),
        },
        200,
        request,
        { 'Cache-Control': 'no-store' }
      );
    }

    const nowMs = Date.now();
    const stmtSql = `
      INSERT OR REPLACE INTO admin_inventory (
        id, sort_order, category, brand, name, raw_name, pdf_page, image, specs,
        red, black, green, blue, violet, qty,
        cost_price, sell_price, mrp_price, store_product_id, store_product_name,
        batch_raw, note, updated_at, updated_by
      ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, ?19, ?20, ?21, ?22, ?23, ?24)
    `;

    if (force) {
      await env.DB.prepare(`DELETE FROM admin_inventory`).run();
    }

    // Batch inserts cleanly in chunks of 60 statements
    const CHUNK = 60;
    for (let i = 0; i < items.length; i += CHUNK) {
      const slice = items.slice(i, i + CHUNK);
      const stmts = slice.map((item, idx) => {
        const isRubber = item.category === 'Rubber';
        const c = item.colors || {};
        return env.DB.prepare(stmtSql).bind(
          cleanStr(item.id, 128) || crypto.randomUUID(),
          i + idx,
          isRubber ? 'Rubber' : 'Blade',
          cleanStr(item.brand, 80) || 'Other',
          cleanStr(item.name, 160) || 'Unnamed',
          cleanStr(item.rawName, 160),
          item.pdfPage ?? null,
          cleanStr(item.image, 256),
          cleanStr(item.specs, 256),
          isRubber ? Math.max(0, Math.floor(toFiniteNumber(c.red, 0))) : 0,
          isRubber ? Math.max(0, Math.floor(toFiniteNumber(c.black, 0))) : 0,
          isRubber ? Math.max(0, Math.floor(toFiniteNumber(c.green, 0))) : 0,
          isRubber ? Math.max(0, Math.floor(toFiniteNumber(c.blue, 0))) : 0,
          isRubber ? Math.max(0, Math.floor(toFiniteNumber(c.violet, 0))) : 0,
          isRubber ? 0 : Math.max(0, Math.floor(toFiniteNumber(item.qty, 0))),
          Math.max(0, toFiniteNumber(item.costPrice, 0)),
          Math.max(0, toFiniteNumber(item.sellPrice, 0)),
          Math.max(0, toFiniteNumber(item.mrpPrice, 0)),
          cleanStr(item.storeProductId, 80),
          cleanStr(item.storeProductName, 160),
          cleanStr(item.batchRaw, 128),
          cleanStr(item.note, 256),
          nowMs,
          updatedBy
        );
      });
      await env.DB.batch(stmts);
    }

    const res = await env.DB.prepare(
      `SELECT * FROM admin_inventory ORDER BY sort_order ASC, brand ASC, name ASC`
    ).all();
    return jsonResponse(
      { ok: true, alreadySeeded: false, inventory: (res?.results || []).map(mapAdminInventoryRow) },
      200,
      request,
      { 'Cache-Control': 'no-store' }
    );
  }

  // POST /api/admin/item — create a new product OR full update
  if (pathname === '/api/admin/item' && method === 'POST') {
    const parsed = await readBoundedJson(request, MAX_BODY_CHARS);
    if (parsed.error) return jsonResponse({ ok: false, error: parsed.error }, parsed.status, request);

    const item = parsed.data?.item;
    if (!isPlainObject(item)) {
      return jsonResponse({ ok: false, error: 'Missing item payload' }, 400, request);
    }

    const nowMs = Date.now();
    const id = cleanStr(item.id, 128) || `custom-${crypto.randomUUID().slice(0, 8)}`;
    const isRubber = item.category === 'Rubber';
    const c = item.colors || {};
    const updatedBy = cleanStr(parsed.data?.updatedBy, 64) || 'Owner';

    await env.DB.prepare(
      `INSERT INTO admin_inventory (
        id, sort_order, category, brand, name, raw_name, pdf_page, image, specs,
        red, black, green, blue, violet, qty,
        cost_price, sell_price, mrp_price, store_product_id, store_product_name,
        batch_raw, note, updated_at, updated_by
      ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, ?19, ?20, ?21, ?22, ?23, ?24)
      ON CONFLICT(id) DO UPDATE SET
        brand = excluded.brand,
        name = excluded.name,
        red = excluded.red,
        black = excluded.black,
        green = excluded.green,
        blue = excluded.blue,
        violet = excluded.violet,
        qty = excluded.qty,
        cost_price = excluded.cost_price,
        sell_price = excluded.sell_price,
        note = excluded.note,
        updated_at = excluded.updated_at,
        updated_by = excluded.updated_by`
    )
      .bind(
        id,
        typeof item.sortOrder === 'number' ? item.sortOrder : -1,
        isRubber ? 'Rubber' : 'Blade',
        cleanStr(item.brand, 80) || 'Other',
        cleanStr(item.name, 160) || 'New Product',
        cleanStr(item.rawName, 160) || cleanStr(item.name, 160),
        item.pdfPage ?? null,
        cleanStr(item.image, 256),
        cleanStr(item.specs, 256),
        isRubber ? Math.max(0, Math.floor(toFiniteNumber(c.red, 0))) : 0,
        isRubber ? Math.max(0, Math.floor(toFiniteNumber(c.black, 0))) : 0,
        isRubber ? Math.max(0, Math.floor(toFiniteNumber(c.green, 0))) : 0,
        isRubber ? Math.max(0, Math.floor(toFiniteNumber(c.blue, 0))) : 0,
        isRubber ? Math.max(0, Math.floor(toFiniteNumber(c.violet, 0))) : 0,
        isRubber ? 0 : Math.max(0, Math.floor(toFiniteNumber(item.qty, 0))),
        Math.max(0, toFiniteNumber(item.costPrice, 0)),
        Math.max(0, toFiniteNumber(item.sellPrice, 0)),
        Math.max(0, toFiniteNumber(item.mrpPrice, 0)),
        cleanStr(item.storeProductId, 80),
        cleanStr(item.storeProductName, 160),
        cleanStr(item.batchRaw, 128),
        cleanStr(item.note, 256),
        nowMs,
        updatedBy
      )
      .run();

    const saved = await env.DB.prepare(`SELECT * FROM admin_inventory WHERE id = ?1`).bind(id).first();
    return jsonResponse(
      { ok: true, item: saved ? mapAdminInventoryRow(saved) : null },
      200,
      request,
      { 'Cache-Control': 'no-store' }
    );
  }

  // PATCH /api/admin/item — fast inline field edit (color, qty, costPrice, sellPrice, archived)
  if (pathname === '/api/admin/item' && method === 'PATCH') {
    const parsed = await readBoundedJson(request, MAX_BODY_CHARS);
    if (parsed.error) return jsonResponse({ ok: false, error: parsed.error }, parsed.status, request);

    const id = cleanStr(parsed.data?.id, 128);
    const field = cleanStr(parsed.data?.field, 32);
    const rawValue = parsed.data?.value;
    const value = Math.max(0, Number(rawValue) || 0);
    const updatedBy = cleanStr(parsed.data?.updatedBy, 64) || 'Owner';
    const nowMs = Date.now();

    if (!id || !field) {
      return jsonResponse({ ok: false, error: 'Missing id or field' }, 400, request);
    }

    let col = null;
    let bindVal = Math.floor(value);
    if (VALID_COLOR_KEYS.has(field) || field === 'qty') {
      col = field;
    } else if (field === 'costPrice') {
      col = 'cost_price';
      bindVal = value;
    } else if (field === 'sellPrice') {
      col = 'sell_price';
      bindVal = value;
    } else if (field === 'archived') {
      col = 'archived';
      bindVal = rawValue ? 1 : 0;
    }

    if (!col) {
      return jsonResponse({ ok: false, error: 'Invalid field' }, 400, request);
    }

    await env.DB.prepare(
      `UPDATE admin_inventory SET ${col} = ?1, updated_at = ?2, updated_by = ?3 WHERE id = ?4`
    )
      .bind(bindVal, nowMs, updatedBy, id)
      .run();

    return jsonResponse(
      { ok: true, id, field, value: field === 'archived' ? Boolean(bindVal) : bindVal },
      200,
      request,
      { 'Cache-Control': 'no-store' }
    );
  }

  // DELETE /api/admin/item — permanently remove an SKU (preserves historical admin_sales rows)
  if (pathname === '/api/admin/item' && method === 'DELETE') {
    const reqUrl = new URL(request.url);
    let id = cleanStr(reqUrl.searchParams.get('id'), 128);
    if (!id) {
      const parsed = await readBoundedJson(request, MAX_BODY_CHARS);
      if (!parsed.error) {
        id = cleanStr(parsed.data?.id, 128);
      }
    }
    if (!id) {
      return jsonResponse({ ok: false, error: 'Missing id' }, 400, request);
    }

    const res = await env.DB.prepare(`DELETE FROM admin_inventory WHERE id = ?1`).bind(id).run();
    return jsonResponse(
      { ok: true, id, deleted: Number(res?.meta?.changes || 0) > 0 },
      200,
      request,
      { 'Cache-Control': 'no-store' }
    );
  }

  // POST /api/admin/sale — atomic sale record + stock deduction
  if (pathname === '/api/admin/sale' && method === 'POST') {
    const parsed = await readBoundedJson(request, MAX_BODY_CHARS);
    if (parsed.error) return jsonResponse({ ok: false, error: parsed.error }, parsed.status, request);

    const s = parsed.data?.sale;
    const updateSkuPricing = Boolean(parsed.data?.updateSkuPricing);
    if (!isPlainObject(s) || !cleanStr(s.itemId, 128)) {
      return jsonResponse({ ok: false, error: 'Missing sale payload' }, 400, request);
    }

    const saleId = cleanStr(s.id, 128) || `sale-${crypto.randomUUID()}`;
    const itemId = cleanStr(s.itemId, 128);
    const qty = Math.max(1, Math.floor(toFiniteNumber(s.qty, 1)));
    const unitSell = Math.max(0, toFiniteNumber(s.unitSellPrice, 0));
    const unitCost = Math.max(0, toFiniteNumber(s.unitCostPrice, 0));
    const totalRevenue = qty * unitSell;
    const totalCost = qty * unitCost;
    const profit = totalRevenue - totalCost;
    const colorKey = VALID_COLOR_KEYS.has(s.colorKey) ? s.colorKey : null;
    const soldBy = cleanStr(s.soldBy, 64) || 'Owner';
    const nowMs = Date.now();

    const insertSaleStmt = env.DB.prepare(
      `INSERT INTO admin_sales (
        id, sold_at, item_id, item_name, brand, category, variant, color_key,
        qty, unit_sell_price, unit_cost_price, total_revenue, total_cost, profit,
        channel, buyer_name, note, sold_by, voided, created_at
      ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, 0, ?19)`
    ).bind(
      saleId,
      cleanStr(s.soldAt, 64) || new Date(nowMs).toISOString(),
      itemId,
      cleanStr(s.itemName, 160) || 'Product',
      cleanStr(s.brand, 80) || 'Other',
      s.category === 'Rubber' ? 'Rubber' : 'Blade',
      cleanStr(s.variant, 64) || 'Blade',
      colorKey,
      qty,
      unitSell,
      unitCost,
      totalRevenue,
      totalCost,
      profit,
      cleanStr(s.channel, 64) || 'WhatsApp',
      cleanStr(s.buyerName, 128) || '',
      cleanStr(s.note, 256) || '',
      soldBy,
      nowMs
    );

    const stockCol = s.category === 'Rubber' && colorKey ? colorKey : 'qty';
    const deductStmt = updateSkuPricing && (unitCost > 0 || unitSell > 0)
      ? env.DB.prepare(
          `UPDATE admin_inventory
           SET ${stockCol} = MAX(0, ${stockCol} - ?1),
               cost_price = CASE WHEN ?2 > 0 THEN ?2 ELSE cost_price END,
               sell_price = CASE WHEN ?3 > 0 THEN ?3 ELSE sell_price END,
               updated_at = ?4,
               updated_by = ?5
           WHERE id = ?6`
        ).bind(qty, unitCost, unitSell, nowMs, soldBy, itemId)
      : env.DB.prepare(
          `UPDATE admin_inventory
           SET ${stockCol} = MAX(0, ${stockCol} - ?1),
               updated_at = ?2,
               updated_by = ?3
           WHERE id = ?4`
        ).bind(qty, nowMs, soldBy, itemId);

    await env.DB.batch([insertSaleStmt, deductStmt]);

    const [savedSale, savedItem] = await Promise.all([
      env.DB.prepare(`SELECT * FROM admin_sales WHERE id = ?1`).bind(saleId).first(),
      env.DB.prepare(`SELECT * FROM admin_inventory WHERE id = ?1`).bind(itemId).first(),
    ]);

    return jsonResponse(
      {
        ok: true,
        sale: savedSale ? mapAdminSaleRow(savedSale) : null,
        item: savedItem ? mapAdminInventoryRow(savedItem) : null,
      },
      200,
      request,
      { 'Cache-Control': 'no-store' }
    );
  }

  // POST /api/admin/sale/undo — atomic undo sale & restore stock
  if (pathname === '/api/admin/sale/undo' && method === 'POST') {
    const parsed = await readBoundedJson(request, MAX_BODY_CHARS);
    if (parsed.error) return jsonResponse({ ok: false, error: parsed.error }, parsed.status, request);

    const saleId = cleanStr(parsed.data?.saleId, 128);
    const updatedBy = cleanStr(parsed.data?.updatedBy, 64) || 'Owner';
    if (!saleId) return jsonResponse({ ok: false, error: 'Missing saleId' }, 400, request);

    const existingSale = await env.DB.prepare(
      `SELECT * FROM admin_sales WHERE id = ?1 AND voided = 0`
    )
      .bind(saleId)
      .first();

    if (!existingSale) {
      return jsonResponse({ ok: false, error: 'Sale not found or already undone' }, 404, request);
    }

    const stockCol =
      existingSale.category === 'Rubber' && VALID_COLOR_KEYS.has(existingSale.color_key)
        ? existingSale.color_key
        : 'qty';
    const qty = Math.max(0, Number(existingSale.qty) || 0);
    const nowMs = Date.now();

    await env.DB.batch([
      env.DB.prepare(`UPDATE admin_sales SET voided = 1 WHERE id = ?1 AND voided = 0`).bind(saleId),
      env.DB.prepare(
        `UPDATE admin_inventory SET ${stockCol} = ${stockCol} + ?1, updated_at = ?2, updated_by = ?3 WHERE id = ?4`
      ).bind(qty, nowMs, updatedBy, existingSale.item_id),
    ]);

    const updatedItem = await env.DB.prepare(`SELECT * FROM admin_inventory WHERE id = ?1`)
      .bind(existingSale.item_id)
      .first();

    return jsonResponse(
      { ok: true, saleId, item: updatedItem ? mapAdminInventoryRow(updatedItem) : null },
      200,
      request,
      { 'Cache-Control': 'no-store' }
    );
  }

  // POST /api/admin/coupon — create or update a custom storefront coupon
  if (pathname === '/api/admin/coupon' && method === 'POST') {
    await ensureCouponsTable(env.DB);
    const parsed = await readBoundedJson(request, MAX_BODY_CHARS);
    if (parsed.error) return jsonResponse({ ok: false, error: parsed.error }, parsed.status, request);
    const body = parsed.data || {};
    const code = normalizeCouponCode(body.code);
    if (!COUPON_CODE_REGEX.test(code)) {
      return jsonResponse(
        { ok: false, error: 'Coupon code must be 2–32 characters (letters, numbers, - or _).' },
        400,
        request
      );
    }
    const discountType = body.discountType === 'fixed' ? 'fixed' : 'percent';
    const discountValue = toFiniteNumber(body.discountValue, 0);
    if (discountType === 'percent' && (discountValue <= 0 || discountValue > 90)) {
      return jsonResponse({ ok: false, error: 'Percentage discount must be between 1 and 90.' }, 400, request);
    }
    if (discountType === 'fixed' && discountValue <= 0) {
      return jsonResponse({ ok: false, error: 'Fixed discount must be greater than ₹0.' }, 400, request);
    }
    const minOrderInr = Math.max(0, toFiniteNumber(body.minOrderInr, 0));
    const maxDiscountInr = discountType === 'percent' ? Math.max(0, toFiniteNumber(body.maxDiscountInr, 0)) : 0;
    const usageLimit = Math.max(0, Math.floor(toFiniteNumber(body.usageLimit, 0)));
    const expiresRaw = cleanStr(body.expiresAt, 16) || '';
    if (expiresRaw && !ISO_DATE_REGEX.test(expiresRaw)) {
      return jsonResponse({ ok: false, error: 'Expiry date must be YYYY-MM-DD.' }, 400, request);
    }
    const active = body.active === false ? 0 : 1;
    const note = cleanStr(body.note, 200) || '';
    const nowMs = Date.now();

    await env.DB.prepare(
      `INSERT INTO coupons (
        code, discount_type, discount_value, min_order_inr, max_discount_inr,
        usage_limit, used_count, expires_at, active, note, created_at, updated_at
      ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, 0, ?7, ?8, ?9, ?10, ?10)
      ON CONFLICT(code) DO UPDATE SET
        discount_type = excluded.discount_type,
        discount_value = excluded.discount_value,
        min_order_inr = excluded.min_order_inr,
        max_discount_inr = excluded.max_discount_inr,
        usage_limit = excluded.usage_limit,
        expires_at = excluded.expires_at,
        active = excluded.active,
        note = excluded.note,
        updated_at = excluded.updated_at`
    )
      .bind(code, discountType, discountValue, minOrderInr, maxDiscountInr, usageLimit, expiresRaw || null, active, note, nowMs)
      .run();

    const row = await env.DB.prepare(`SELECT * FROM coupons WHERE code = ?1`).bind(code).first();
    return jsonResponse({ ok: true, coupon: row ? mapCouponRow(row) : null }, 200, request, {
      'Cache-Control': 'no-store',
    });
  }

  // PATCH /api/admin/coupon — toggle active status or update a coupon field
  if (pathname === '/api/admin/coupon' && method === 'PATCH') {
    await ensureCouponsTable(env.DB);
    const parsed = await readBoundedJson(request, MAX_BODY_CHARS);
    if (parsed.error) return jsonResponse({ ok: false, error: parsed.error }, parsed.status, request);
    const code = normalizeCouponCode(parsed.data?.code);
    if (!COUPON_CODE_REGEX.test(code)) {
      return jsonResponse({ ok: false, error: 'Valid coupon code is required.' }, 400, request);
    }
    const active = parsed.data?.active ? 1 : 0;
    const upd = await env.DB.prepare(`UPDATE coupons SET active = ?1, updated_at = ?2 WHERE code = ?3`)
      .bind(active, Date.now(), code)
      .run();
    if (!upd.meta || upd.meta.changes === 0) {
      return jsonResponse({ ok: false, error: 'Coupon not found.' }, 404, request);
    }
    const row = await env.DB.prepare(`SELECT * FROM coupons WHERE code = ?1`).bind(code).first();
    return jsonResponse({ ok: true, coupon: row ? mapCouponRow(row) : null }, 200, request, {
      'Cache-Control': 'no-store',
    });
  }

  // DELETE /api/admin/coupon — delete a custom coupon permanently
  if (pathname === '/api/admin/coupon' && method === 'DELETE') {
    await ensureCouponsTable(env.DB);
    const parsed = await readBoundedJson(request, MAX_BODY_CHARS);
    if (parsed.error) return jsonResponse({ ok: false, error: parsed.error }, parsed.status, request);
    const code = normalizeCouponCode(parsed.data?.code);
    if (!COUPON_CODE_REGEX.test(code)) {
      return jsonResponse({ ok: false, error: 'Valid coupon code is required.' }, 400, request);
    }
    const del = await env.DB.prepare(`DELETE FROM coupons WHERE code = ?1`).bind(code).run();
    if (!del.meta || del.meta.changes === 0) {
      return jsonResponse({ ok: false, error: 'Coupon not found.' }, 404, request);
    }
    return jsonResponse({ ok: true, deletedCode: code }, 200, request, { 'Cache-Control': 'no-store' });
  }

  // POST /api/admin/pin — change shared PIN across devices
  if (pathname === '/api/admin/pin' && method === 'POST') {
    const parsed = await readBoundedJson(request, MAX_BODY_CHARS);
    if (parsed.error) return jsonResponse({ ok: false, error: parsed.error }, parsed.status, request);

    const newPin = cleanStr(parsed.data?.newPin, 64);
    if (!newPin || newPin.length < 4) {
      return jsonResponse({ ok: false, error: 'PIN must be at least 4 characters' }, 400, request);
    }

    await env.DB.prepare(
      `INSERT INTO admin_settings (key, value) VALUES ('admin_pin', ?1)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`
    )
      .bind(newPin)
      .run();

    return jsonResponse({ ok: true }, 200, request, { 'Cache-Control': 'no-store' });
  }

  return jsonResponse({ ok: false, error: 'Not found' }, 404, request);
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

      if (pathname === '/api/reviews') {
        if (method === 'GET') {
          const productId = cleanStr(url.searchParams.get('product_id'), 64) || '';
          const stmt = productId
            ? env.DB.prepare(
                `SELECT id, order_ref, product_id, reviewer_name, city, rating, comment, photo_data, verified, created_at
                 FROM reviews WHERE approved = 1 AND product_id = ?1 ORDER BY created_at DESC LIMIT 100`
              ).bind(productId)
            : env.DB.prepare(
                `SELECT id, order_ref, product_id, reviewer_name, city, rating, comment, photo_data, verified, created_at
                 FROM reviews WHERE approved = 1 ORDER BY created_at DESC LIMIT 100`
              );
          const { results } = await stmt.all();
          const rows = Array.isArray(results) ? results : [];
          return jsonResponse(
            {
              ok: true,
              reviews: rows.map((r) => ({
                id: Number(r.id),
                orderRef: r.order_ref,
                productId: r.product_id || '',
                reviewerName: r.reviewer_name,
                city: r.city || '',
                rating: Number(r.rating) || 5,
                comment: r.comment,
                photoData: r.photo_data || '',
                verified: Boolean(r.verified),
                createdAt: Number(r.created_at) || 0,
              })),
            },
            200,
            request,
            { 'Cache-Control': 'public, max-age=60' }
          );
        }

        if (method === 'POST') {
          const parsed = await readBoundedJson(request, 500000);
          if (parsed.error) return jsonResponse({ ok: false, error: parsed.error }, parsed.status, request);

          const orderRef = String(parsed.data?.orderRef || '').trim().toUpperCase().slice(0, 64);
          const reviewerName = cleanStr(parsed.data?.reviewerName, 80) || '';
          const city = cleanStr(parsed.data?.city, 80) || '';
          const productId = cleanStr(parsed.data?.productId, 64) || '';
          const comment = cleanStr(parsed.data?.comment, 1200) || '';
          const rating = Math.round(Number(parsed.data?.rating));
          const rawPhoto = typeof parsed.data?.photoData === 'string' ? parsed.data.photoData.trim() : '';

          if (!orderRef || orderRef.length < 5) {
            return jsonResponse({ ok: false, error: 'Please enter a valid TableTrex Order ID (e.g. TTX-...).' }, 400, request);
          }
          if (!reviewerName) {
            return jsonResponse({ ok: false, error: 'Please enter your name.' }, 400, request);
          }
          if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
            return jsonResponse({ ok: false, error: 'Please select a star rating between 1 and 5.' }, 400, request);
          }
          if (!comment || comment.length < 8) {
            return jsonResponse({ ok: false, error: 'Please write a short review (at least 8 characters).' }, 400, request);
          }

          let safePhoto = null;
          if (rawPhoto) {
            if (/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(rawPhoto) && rawPhoto.length <= 360000) {
              safePhoto = rawPhoto;
            } else {
              return jsonResponse({ ok: false, error: 'Photo must be a valid JPG, PNG, or WebP under 250 KB after compression.' }, 400, request);
            }
          }

          // Verify orderRef exists in real orders table!
          const orderRow = await env.DB.prepare(
            `SELECT order_ref FROM orders WHERE UPPER(order_ref) = ?1 LIMIT 1`
          )
            .bind(orderRef)
            .first();
          if (!orderRow) {
            return jsonResponse(
              { ok: false, error: 'Order ID not found. Only verified TableTrex buyers can submit a review.' },
              403,
              request
            );
          }

          const existing = await env.DB.prepare(
            `SELECT id FROM reviews WHERE UPPER(order_ref) = ?1 LIMIT 1`
          )
            .bind(orderRef)
            .first();
          if (existing) {
            return jsonResponse(
              { ok: false, error: 'A review has already been submitted for this order. Thank you!' },
              409,
              request
            );
          }

          const now = Date.now();
          const ins = await env.DB.prepare(
            `INSERT INTO reviews (order_ref, product_id, reviewer_name, city, rating, comment, photo_data, verified, approved, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 1, 0, ?8)`
          )
            .bind(orderRow.order_ref, productId || null, reviewerName, city || null, rating, comment, safePhoto, now)
            .run();

          return jsonResponse(
            {
              ok: true,
              id: ins.meta?.last_row_id || null,
              message: 'Thank you for your verified review! It will appear live right after quick verification.',
            },
            201,
            request,
            { 'Cache-Control': 'no-store' }
          );
        }

        return jsonResponse({ ok: false, error: 'Method not allowed' }, 405, request, { Allow: 'GET, POST, OPTIONS' });
      }

      if (pathname === '/api/track-order') {
        if (method !== 'GET') {
          return jsonResponse({ ok: false, error: 'Method not allowed' }, 405, request, { Allow: 'GET, OPTIONS' });
        }
        const ref = String(url.searchParams.get('ref') || '').trim().toUpperCase().slice(0, 64);
        if (!ref || ref.length < 5) {
          return jsonResponse({ ok: false, error: 'Please enter a valid TableTrex order ID (e.g. TTX-...).' }, 400, request);
        }
        const row = await env.DB.prepare(
          `SELECT order_ref, customer_name, city_pincode, day_ist, ts, status, free_assembly,
                  items_json, courier_name, tracking_id, tracking_url
           FROM orders
           WHERE UPPER(order_ref) = ?1
           LIMIT 1`
        )
          .bind(ref)
          .first();
        if (!row) {
          return jsonResponse({ ok: false, error: 'Order ID not found. Please check the reference or message us on WhatsApp.' }, 404, request);
        }
        let safeItems = [];
        try {
          const parsed = JSON.parse(row.items_json || '[]');
          if (Array.isArray(parsed)) {
            safeItems = parsed.map((it) => ({
              name: cleanStr(it?.name || it?.id, 120) || 'Item',
              qty: Math.max(1, Number(it?.qty) || 1),
            }));
          }
        } catch {
          safeItems = [];
        }
        const firstName = String(row.customer_name || 'Customer').trim().split(/\s+/)[0] || 'Customer';
        return jsonResponse(
          {
            ok: true,
            order: {
              orderRef: row.order_ref,
              firstName,
              city: row.city_pincode || 'India',
              dayIst: row.day_ist || '',
              ts: Number(row.ts) || 0,
              status: row.status || 'initiated',
              freeAssembly: Boolean(row.free_assembly),
              items: safeItems,
              courierName: row.courier_name || '',
              trackingId: row.tracking_id || '',
              trackingUrl: row.tracking_url || '',
            },
          },
          200,
          request,
          { 'Cache-Control': 'no-store' }
        );
      }

      if (pathname === '/api/stock') {
        if (method !== 'GET') {
          return jsonResponse({ ok: false, error: 'Method not allowed' }, 405, request, { Allow: 'GET, OPTIONS' });
        }
        const { results } = await env.DB.prepare(
          `SELECT store_product_id, category, red, black, green, blue, violet, qty
           FROM admin_inventory
           WHERE archived = 0 AND store_product_id IS NOT NULL`
        ).all();
        const stock = {};
        const colors = {};
        for (const r of results || []) {
          const sid = r.store_product_id;
          if (r.category === 'Rubber') {
            const red = Math.max(0, Number(r.red) || 0);
            const black = Math.max(0, Number(r.black) || 0);
            const green = Math.max(0, Number(r.green) || 0);
            const blue = Math.max(0, Number(r.blue) || 0);
            const violet = Math.max(0, Number(r.violet) || 0);
            const total = red + black + green + blue + violet;
            stock[sid] = (stock[sid] || 0) + total;
            if (!colors[sid]) {
              colors[sid] = { red: 0, black: 0, green: 0, blue: 0, violet: 0 };
            }
            colors[sid].red += red;
            colors[sid].black += black;
            colors[sid].green += green;
            colors[sid].blue += blue;
            colors[sid].violet += violet;
          } else {
            const total = Math.max(0, Number(r.qty) || 0);
            stock[sid] = (stock[sid] || 0) + total;
          }
        }
        return jsonResponse({ ok: true, stock, colors }, 200, request, {
          'Cache-Control': 'public, max-age=60',
        });
      }

      if (pathname === '/api/coupons/validate') {
        if (method !== 'GET') {
          return jsonResponse({ ok: false, error: 'Method not allowed' }, 405, request, { Allow: 'GET, OPTIONS' });
        }
        await ensureCouponsTable(env.DB);
        const code = normalizeCouponCode(url.searchParams.get('code'));
        const subtotal = Math.max(0, toFiniteNumber(url.searchParams.get('subtotal'), 0));
        if (!COUPON_CODE_REGEX.test(code)) {
          return jsonResponse({ ok: true, valid: false, error: 'Please enter a valid coupon code.' }, 200, request, {
            'Cache-Control': 'no-store',
          });
        }
        const row = await env.DB.prepare(`SELECT * FROM coupons WHERE code = ?1`).bind(code).first();
        const evaluation = evaluateCoupon(row, subtotal, Date.now());
        return jsonResponse({ ok: true, ...evaluation }, 200, request, { 'Cache-Control': 'no-store' });
      }

      if (pathname === '/api/admin' || pathname.startsWith('/api/admin/')) {
        return await handleAdminRoute(request, env, pathname, method);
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

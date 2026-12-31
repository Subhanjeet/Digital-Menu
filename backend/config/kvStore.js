/**
 * Lightweight Upstash Redis / Vercel KV REST Adapter (Zero Dependencies)
 * Supports KV_REST_API_URL + KV_REST_API_TOKEN or UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN
 */

const KV_KEY = 'digital_menu:state:v1';

function getKvConfig() {
  const url = (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '').trim().replace(/\/+$/, '');
  const token = (process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '').trim();
  if (!url || !token) return null;
  return { url, token };
}

function isKvConfigured() {
  return Boolean(getKvConfig());
}

async function kvCommand(args) {
  const cfg = getKvConfig();
  if (!cfg) {
    throw new Error('KV store is not configured.');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(cfg.url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(args),
      signal: controller.signal
    });
    if (!res.ok) {
      throw new Error(`KV request failed with HTTP ${res.status}.`);
    }
    const json = await res.json();
    if (json && json.error) {
      throw new Error(String(json.error));
    }
    return json ? json.result : null;
  } finally {
    clearTimeout(timer);
  }
}

async function readKvState() {
  const raw = await kvCommand(['GET', KV_KEY]);
  if (!raw || typeof raw !== 'string') return null;
  const parsed = JSON.parse(raw);
  if (!parsed || !Array.isArray(parsed.categories) || !Array.isArray(parsed.items)) {
    return null;
  }
  return parsed;
}

async function writeKvState(categories, items) {
  const payload = JSON.stringify({
    categories,
    items,
    updatedAt: new Date().toISOString()
  });
  await kvCommand(['SET', KV_KEY, payload]);
}

async function testKvConnection() {
  if (!isKvConfigured()) {
    return { isConnected: false, message: 'KV store not configured.' };
  }
  try {
    await kvCommand(['PING']);
    return { isConnected: true, message: 'Connected to Vercel KV / Upstash Redis.' };
  } catch {
    return { isConnected: false, message: 'KV store unreachable.' };
  }
}

module.exports = {
  isKvConfigured,
  readKvState,
  writeKvState,
  testKvConnection
};

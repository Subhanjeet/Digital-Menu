/**
 * Express Menu Router with MySQL -> Vercel KV/Upstash -> In-Memory Fallback
 */

const crypto = require('crypto');
const express = require('express');
const router = express.Router();
const { getPool } = require('../config/db');
const { isKvConfigured, readKvState, writeKvState } = require('../config/kvStore');
const { FALLBACK_CATEGORIES, FALLBACK_MENU_ITEMS } = require('../data/fallbackData');

let cacheCategories = FALLBACK_CATEGORIES.map((c) => ({ ...c }));
let cacheMenuItems = FALLBACK_MENU_ITEMS.map((i) => ({ ...i }));
let lastCacheTime = 0;
let lastDataSource = 'fallback';
let lastStorageMode = 'memory';
const MYSQL_CACHE_TTL_MS = 30000;
const KV_CACHE_TTL_MS = 2000;

const DB_OFFLINE_CODES = new Set([
  'ECONNREFUSED',
  'ENOTFOUND',
  'ETIMEDOUT',
  'EHOSTUNREACH',
  'ER_ACCESS_DENIED_ERROR',
  'ER_BAD_DB_ERROR',
  'PROTOCOL_CONNECTION_LOST'
]);

function isDbOfflineError(err) {
  if (!err) return false;
  if (DB_OFFLINE_CODES.has(err.code)) return true;
  if (Array.isArray(err.errors) && err.errors.some((sub) => isDbOfflineError(sub))) return true;
  return false;
}

function invalidateCache() {
  lastCacheTime = 0;
}

function isValidPositiveInt(raw) {
  return typeof raw === 'string' || typeof raw === 'number'
    ? /^\d+$/.test(String(raw)) && parseInt(String(raw), 10) > 0
    : false;
}

function isSafeImageUrl(url) {
  if (!url) return true;
  const trimmed = url.trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return true;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  return /^[a-zA-Z0-9._\-/]+$/.test(trimmed);
}

function toBooleanFlag(value, fallback = 0) {
  if (value === undefined) return fallback;
  return value === true || value === 1 || value === '1' || value === 'true' ? 1 : 0;
}

function parseItemPayload(body, categories) {
  if (!body || typeof body !== 'object') {
    return { data: null, error: 'Request body must be a JSON object.' };
  }

  const rawTitle = typeof body.title === 'string' ? body.title.trim() : '';
  if (!rawTitle || rawTitle.length > 150) {
    return { data: null, error: 'Title is required and must be 150 characters or fewer.' };
  }

  const categoryId = parseInt(String(body.category_id), 10);
  if (!Number.isInteger(categoryId) || categoryId <= 0) {
    return { data: null, error: 'A valid category_id is required.' };
  }

  const category = categories.find((c) => Number(c.id) === categoryId);
  if (!category) {
    return { data: null, error: 'Selected category does not exist.' };
  }

  if (body.price === undefined || body.price === null || body.price === '') {
    return { data: null, error: 'Price is required.' };
  }
  const numPrice = Number(body.price);
  if (!Number.isFinite(numPrice) || numPrice < 0 || numPrice > 999999.99) {
    return { data: null, error: 'Price must be a valid number between 0 and 999999.99.' };
  }

  const rawDescription = typeof body.description === 'string' ? body.description.trim() : '';
  if (rawDescription.length > 1000) {
    return { data: null, error: 'Description must be 1000 characters or fewer.' };
  }

  const rawImageUrl = typeof body.image_url === 'string' ? body.image_url.trim() : '';
  const imageUrl = rawImageUrl || 'images/default-dish.jpg';
  if (imageUrl.length > 255 || !isSafeImageUrl(imageUrl)) {
    return { data: null, error: 'Image URL must be a valid relative path or http(s) URL.' };
  }

  const rawPrepTime = typeof body.prep_time === 'string' ? body.prep_time.trim() : '';
  const prepTime = (rawPrepTime || '15 min').slice(0, 20);

  let calories = 300;
  if (body.calories !== undefined && body.calories !== null && body.calories !== '') {
    const parsedCal = parseInt(String(body.calories), 10);
    if (!Number.isInteger(parsedCal) || parsedCal < 0 || parsedCal > 20000) {
      return { data: null, error: 'Calories must be a non-negative integer.' };
    }
    calories = parsedCal;
  }

  return {
    data: {
      category_id: categoryId,
      category_slug: category.slug,
      category_name: category.name,
      title: rawTitle,
      description: rawDescription,
      price: numPrice.toFixed(2),
      image_url: imageUrl,
      prep_time: prepTime,
      calories,
      is_spicy: toBooleanFlag(body.is_spicy, 0),
      is_vegetarian: toBooleanFlag(body.is_vegetarian, 0),
      is_chef_special: toBooleanFlag(body.is_chef_special, 0),
      is_available: body.is_available === undefined ? 1 : toBooleanFlag(body.is_available, 1)
    },
    error: null
  };
}

function timingSafeMatch(provided, expected) {
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function requireAdminAuth(req, res, next) {
  const configuredKey = process.env.ADMIN_API_KEY || '';
  if (!configuredKey) {
    if (process.env.NODE_ENV === 'production') {
      return res.status(503).json({
        data: null,
        error: 'Admin write endpoints are disabled until ADMIN_API_KEY is configured.'
      });
    }
    return next();
  }

  const headerKey = req.get('x-admin-key') || '';
  const authHeader = req.get('authorization') || '';
  const bearerKey = authHeader.toLowerCase().startsWith('bearer ')
    ? authHeader.slice(7).trim()
    : '';
  const providedKey = headerKey || bearerKey;

  if (!providedKey || !timingSafeMatch(providedKey, configuredKey)) {
    return res.status(401).json({
      data: null,
      error: 'Unauthorized. Please provide a valid admin API key.'
    });
  }

  return next();
}

async function loadStateFromBackingStore(forceRefresh = false) {
  const now = Date.now();
  const ttl = lastStorageMode === 'kv' ? KV_CACHE_TTL_MS : MYSQL_CACHE_TTL_MS;

  if (!forceRefresh && lastCacheTime > 0 && now - lastCacheTime < ttl) {
    return;
  }

  // 1. Try MySQL first
  try {
    const dbPool = getPool();
    const [catRows] = await dbPool.query(
      'SELECT * FROM categories WHERE is_active = TRUE ORDER BY display_order ASC'
    );
    const [itemRows] = await dbPool.query(
      `SELECT m.*, c.slug AS category_slug, c.name AS category_name
       FROM menu_items m
       JOIN categories c ON m.category_id = c.id
       ORDER BY m.is_chef_special DESC, m.id ASC`
    );
    cacheCategories = Array.isArray(catRows) ? catRows : [];
    cacheMenuItems = Array.isArray(itemRows) ? itemRows : [];
    lastDataSource = 'live';
    lastStorageMode = 'mysql';
    lastCacheTime = now;
    return;
  } catch (err) {
    if (!isDbOfflineError(err)) {
      lastCacheTime = now;
      return;
    }
  }

  // 2. Try Vercel KV / Upstash Redis if configured
  if (isKvConfigured()) {
    try {
      const kvState = await readKvState();
      if (kvState) {
        cacheCategories = kvState.categories;
        cacheMenuItems = kvState.items;
      } else {
        cacheCategories = FALLBACK_CATEGORIES.map((c) => ({ ...c }));
        cacheMenuItems = FALLBACK_MENU_ITEMS.map((i) => ({ ...i }));
        await writeKvState(cacheCategories, cacheMenuItems);
      }
      lastDataSource = 'live';
      lastStorageMode = 'kv';
      lastCacheTime = now;
      return;
    } catch {
      // Fall back to in-memory copy
    }
  }

  // 3. In-memory fallback
  lastDataSource = 'fallback';
  lastStorageMode = 'memory';
  lastCacheTime = now;
}

async function getCachedData(includeUnavailable = false, forceRefresh = false) {
  await loadStateFromBackingStore(forceRefresh);

  const items = includeUnavailable
    ? cacheMenuItems.slice()
    : cacheMenuItems.filter((item) => item.is_available === 1 || item.is_available === true);

  return {
    categories: cacheCategories.slice(),
    items,
    source: lastDataSource,
    storage: lastStorageMode
  };
}

async function persistFallbackMutation() {
  if (!isKvConfigured()) {
    return { source: 'fallback', storage: 'memory' };
  }
  await writeKvState(cacheCategories, cacheMenuItems);
  lastDataSource = 'live';
  lastStorageMode = 'kv';
  invalidateCache();
  return { source: 'live', storage: 'kv' };
}

router.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

/**
 * GET /api/categories
 */
router.get('/categories', async (req, res) => {
  const { categories, source, storage } = await getCachedData(true);
  return res.status(200).json({ data: categories, error: null, source, storage });
});

/**
 * GET /api/menu
 */
router.get('/menu', async (req, res) => {
  const { category, search, dietFilter, admin, includeUnavailable } = req.query;
  const isAdminReq = admin === 'true' || includeUnavailable === 'true';

  const { items, source, storage } = await getCachedData(isAdminReq);
  let filtered = items;

  if (dietFilter === 'veg' || category === 'veg') {
    filtered = filtered.filter((item) => item.is_vegetarian === 1 || item.is_vegetarian === true);
  } else if (dietFilter === 'non-veg' || category === 'non-veg') {
    filtered = filtered.filter((item) => item.is_vegetarian === 0 || item.is_vegetarian === false);
  }

  if (category && category !== 'all' && category !== 'veg' && category !== 'non-veg') {
    filtered = filtered.filter(
      (item) => item.category_slug === category || String(item.category_id) === String(category)
    );
  }

  if (typeof search === 'string' && search.trim() !== '') {
    const term = search.trim().toLowerCase();
    filtered = filtered.filter((item) =>
      item.title.toLowerCase().includes(term) ||
      (item.description && item.description.toLowerCase().includes(term))
    );
  }

  return res.status(200).json({ data: filtered, error: null, source, storage });
});

/**
 * GET /api/menu/:id
 */
router.get('/menu/:id', async (req, res) => {
  if (!isValidPositiveInt(req.params.id)) {
    return res.status(400).json({ data: null, error: 'Invalid menu item ID.' });
  }
  const itemId = parseInt(req.params.id, 10);
  const { items, source, storage } = await getCachedData(true);
  const item = items.find((entry) => Number(entry.id) === itemId);

  if (!item) {
    return res.status(404).json({ data: null, error: 'Menu item not found.' });
  }

  return res.status(200).json({ data: item, error: null, source, storage });
});

/**
 * POST /api/menu
 */
router.post('/menu', requireAdminAuth, async (req, res) => {
  const { categories } = await getCachedData(true, isKvConfigured());
  const { data: payload, error } = parseItemPayload(req.body, categories);
  if (error) {
    return res.status(400).json({ data: null, error });
  }

  let newItemId = Date.now();
  let usedSource = 'fallback';
  let usedStorage = 'memory';

  try {
    const dbPool = getPool();
    const [result] = await dbPool.query(
      `INSERT INTO menu_items
        (category_id, title, description, price, currency, image_url, prep_time, calories, is_spicy, is_vegetarian, is_chef_special, is_available)
       VALUES (?, ?, ?, ?, '₹', ?, ?, ?, ?, ?, ?, ?)`,
      [
        payload.category_id, payload.title, payload.description, payload.price,
        payload.image_url, payload.prep_time, payload.calories, payload.is_spicy,
        payload.is_vegetarian, payload.is_chef_special, payload.is_available
      ]
    );
    newItemId = result.insertId;
    usedSource = 'live';
    usedStorage = 'mysql';
    lastDataSource = 'live';
    lastStorageMode = 'mysql';
  } catch (err) {
    if (!isDbOfflineError(err)) {
      return res.status(500).json({ data: null, error: 'Failed to create menu item.' });
    }
  }

  const newItem = {
    id: newItemId,
    ...payload,
    currency: '₹',
    rating: '4.8'
  };

  cacheMenuItems.unshift(newItem);
  if (usedStorage === 'mysql') {
    invalidateCache();
  } else {
    try {
      const saved = await persistFallbackMutation();
      usedSource = saved.source;
      usedStorage = saved.storage;
    } catch {
      cacheMenuItems.shift();
      return res.status(500).json({ data: null, error: 'Failed to save menu item to KV store.' });
    }
  }

  return res.status(201).json({ data: newItem, error: null, source: usedSource, storage: usedStorage });
});

/**
 * PUT /api/menu/:id
 */
router.put('/menu/:id', requireAdminAuth, async (req, res) => {
  if (!isValidPositiveInt(req.params.id)) {
    return res.status(400).json({ data: null, error: 'Invalid menu item ID.' });
  }
  const itemId = parseInt(req.params.id, 10);

  const { categories } = await getCachedData(true, isKvConfigured());
  const { data: payload, error } = parseItemPayload(req.body, categories);
  if (error) {
    return res.status(400).json({ data: null, error });
  }

  const existingIndex = cacheMenuItems.findIndex((item) => Number(item.id) === itemId);
  let usedSource = 'fallback';
  let usedStorage = 'memory';

  try {
    const dbPool = getPool();
    const [result] = await dbPool.query(
      `UPDATE menu_items
       SET category_id = ?, title = ?, description = ?, price = ?, image_url = ?,
           prep_time = ?, calories = ?, is_spicy = ?, is_vegetarian = ?,
           is_chef_special = ?, is_available = ?
       WHERE id = ?`,
      [
        payload.category_id, payload.title, payload.description, payload.price,
        payload.image_url, payload.prep_time, payload.calories, payload.is_spicy,
        payload.is_vegetarian, payload.is_chef_special, payload.is_available,
        itemId
      ]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ data: null, error: 'Menu item not found.' });
    }
    usedSource = 'live';
    usedStorage = 'mysql';
    lastDataSource = 'live';
    lastStorageMode = 'mysql';
  } catch (err) {
    if (!isDbOfflineError(err)) {
      return res.status(500).json({ data: null, error: 'Failed to update menu item.' });
    }
    if (existingIndex === -1) {
      return res.status(404).json({ data: null, error: 'Menu item not found.' });
    }
  }

  const previousItem = existingIndex !== -1 ? cacheMenuItems[existingIndex] : null;
  const updatedItem = {
    id: itemId,
    ...payload,
    currency: previousItem ? (previousItem.currency || '₹') : '₹',
    rating: previousItem ? (previousItem.rating || '4.8') : '4.8'
  };

  if (existingIndex !== -1) {
    cacheMenuItems[existingIndex] = updatedItem;
  } else {
    cacheMenuItems.unshift(updatedItem);
  }

  if (usedStorage === 'mysql') {
    invalidateCache();
  } else {
    try {
      const saved = await persistFallbackMutation();
      usedSource = saved.source;
      usedStorage = saved.storage;
    } catch {
      if (previousItem && existingIndex !== -1) cacheMenuItems[existingIndex] = previousItem;
      return res.status(500).json({ data: null, error: 'Failed to update menu item in KV store.' });
    }
  }

  return res.status(200).json({ data: updatedItem, error: null, source: usedSource, storage: usedStorage });
});

/**
 * PATCH /api/menu/:id/availability
 */
router.patch('/menu/:id/availability', requireAdminAuth, async (req, res) => {
  if (!isValidPositiveInt(req.params.id)) {
    return res.status(400).json({ data: null, error: 'Invalid menu item ID.' });
  }
  const itemId = parseInt(req.params.id, 10);

  if (!req.body || req.body.is_available === undefined) {
    return res.status(400).json({ data: null, error: 'is_available state is required.' });
  }
  if (typeof req.body.is_available !== 'boolean' && req.body.is_available !== 0 && req.body.is_available !== 1) {
    return res.status(400).json({ data: null, error: 'is_available must be a boolean or 0/1.' });
  }

  await getCachedData(true, isKvConfigured());

  const availFlag = toBooleanFlag(req.body.is_available, 1);
  const existingItem = cacheMenuItems.find((item) => Number(item.id) === itemId);
  let usedSource = 'fallback';
  let usedStorage = 'memory';

  try {
    const dbPool = getPool();
    const [result] = await dbPool.query(
      'UPDATE menu_items SET is_available = ? WHERE id = ?',
      [availFlag, itemId]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ data: null, error: 'Menu item not found.' });
    }
    usedSource = 'live';
    usedStorage = 'mysql';
    lastDataSource = 'live';
    lastStorageMode = 'mysql';
  } catch (err) {
    if (!isDbOfflineError(err)) {
      return res.status(500).json({ data: null, error: 'Failed to update availability.' });
    }
    if (!existingItem) {
      return res.status(404).json({ data: null, error: 'Menu item not found.' });
    }
  }

  const prevAvail = existingItem ? existingItem.is_available : 1;
  if (existingItem) {
    existingItem.is_available = availFlag;
  }

  if (usedStorage === 'mysql') {
    invalidateCache();
  } else {
    try {
      const saved = await persistFallbackMutation();
      usedSource = saved.source;
      usedStorage = saved.storage;
    } catch {
      if (existingItem) existingItem.is_available = prevAvail;
      return res.status(500).json({ data: null, error: 'Failed to save availability to KV store.' });
    }
  }

  return res.status(200).json({
    data: { id: itemId, is_available: availFlag },
    error: null,
    source: usedSource,
    storage: usedStorage
  });
});

/**
 * DELETE /api/menu/:id
 */
router.delete('/menu/:id', requireAdminAuth, async (req, res) => {
  if (!isValidPositiveInt(req.params.id)) {
    return res.status(400).json({ data: null, error: 'Invalid menu item ID.' });
  }
  const itemId = parseInt(req.params.id, 10);

  await getCachedData(true, isKvConfigured());

  const existingIndex = cacheMenuItems.findIndex((item) => Number(item.id) === itemId);
  let usedSource = 'fallback';
  let usedStorage = 'memory';

  try {
    const dbPool = getPool();
    const [result] = await dbPool.query('DELETE FROM menu_items WHERE id = ?', [itemId]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ data: null, error: 'Menu item not found.' });
    }
    usedSource = 'live';
    usedStorage = 'mysql';
    lastDataSource = 'live';
    lastStorageMode = 'mysql';
  } catch (err) {
    if (!isDbOfflineError(err)) {
      return res.status(500).json({ data: null, error: 'Failed to delete menu item.' });
    }
    if (existingIndex === -1) {
      return res.status(404).json({ data: null, error: 'Menu item not found.' });
    }
  }

  const prevItems = cacheMenuItems.slice();
  cacheMenuItems = cacheMenuItems.filter((item) => Number(item.id) !== itemId);

  if (usedStorage === 'mysql') {
    invalidateCache();
  } else {
    try {
      const saved = await persistFallbackMutation();
      usedSource = saved.source;
      usedStorage = saved.storage;
    } catch {
      cacheMenuItems = prevItems;
      return res.status(500).json({ data: null, error: 'Failed to delete menu item from KV store.' });
    }
  }

  return res.status(200).json({
    data: { success: true, id: itemId },
    error: null,
    source: usedSource,
    storage: usedStorage
  });
});

module.exports = router;

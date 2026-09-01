/**
 * Express Menu Router
 * Handles CRUD operations for Menu Categories and Menu Items with in-memory caching and local JSON storage persistence.
 */

const express = require('express');
const router = express.Router();
const { pool } = require('../config/database');
const { FALLBACK_CATEGORIES, FALLBACK_MENU_ITEMS } = require('../data/fallbackData');
const fs = require('fs');
const path = require('path');

const STORE_PATH = path.join(__dirname, '../data/localStore.json');

let cacheCategories = [...FALLBACK_CATEGORIES];
let cacheMenuItems = [...FALLBACK_MENU_ITEMS];
let lastCacheTime = 0;
const CACHE_TTL_MS = 30000;

function loadLocalStore() {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw);
      if (parsed.items && Array.isArray(parsed.items) && parsed.items.length > 0) {
        cacheMenuItems = parsed.items;
      }
      if (parsed.categories && Array.isArray(parsed.categories) && parsed.categories.length > 0) {
        cacheCategories = parsed.categories;
      }
    }
  } catch (e) {
    // Fallback safely
  }
}

function saveLocalStore() {
  try {
    const data = {
      items: cacheMenuItems,
      categories: cacheCategories,
      updatedAt: new Date().toISOString()
    };
    fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), 'utf8');
  } catch (e) {
    // Fallback safely
  }
}

loadLocalStore();

async function getCachedData(includeUnavailable = false) {
  const now = Date.now();

  if (pool && (now - lastCacheTime > CACHE_TTL_MS)) {
    try {
      const [catRows] = await pool.query(
        'SELECT * FROM categories WHERE is_active = TRUE ORDER BY display_order ASC'
      );
      const [itemRows] = await pool.query(
        `SELECT m.*, c.slug as category_slug, c.name as category_name 
         FROM menu_items m 
         JOIN categories c ON m.category_id = c.id 
         ORDER BY m.is_chef_special DESC, m.id ASC`
      );
      if (catRows && catRows.length > 0) cacheCategories = catRows;
      if (itemRows && itemRows.length > 0) cacheMenuItems = itemRows;
      lastCacheTime = now;
      saveLocalStore();
    } catch (err) {
      lastCacheTime = now;
    }
  }

  let itemsToReturn = [...cacheMenuItems];
  if (!includeUnavailable) {
    itemsToReturn = itemsToReturn.filter(item => item.is_available === 1 || item.is_available === true || item.is_available === undefined);
  }

  return { categories: cacheCategories, items: itemsToReturn, source: 'live' };
}

function resetCache() {
  lastCacheTime = 0;
  saveLocalStore();
}

/**
 * GET /api/categories - Fetch all categories
 */
router.get('/categories', async (req, res) => {
  const { categories, source } = await getCachedData(true);
  return res.status(200).json({ data: categories, error: null, source });
});

/**
 * GET /api/menu - Instant multi-filtered memory query
 */
router.get('/menu', async (req, res) => {
  const { category, search, dietFilter, admin, includeUnavailable } = req.query;
  const isAdminReq = admin === 'true' || includeUnavailable === 'true';
  
  const { items, source } = await getCachedData(isAdminReq);

  let filtered = [...items];

  // 1. Dietary Filter (veg / non-veg)
  if (dietFilter === 'veg' || category === 'veg') {
    filtered = filtered.filter(item => item.is_vegetarian === 1 || item.is_vegetarian === true);
  } else if (dietFilter === 'non-veg' || category === 'non-veg') {
    filtered = filtered.filter(item => item.is_vegetarian === 0 || item.is_vegetarian === false);
  }

  // 2. Category Filter
  if (category && category !== 'all' && category !== 'veg' && category !== 'non-veg') {
    filtered = filtered.filter(item => 
      item.category_slug === category || item.category_id == category
    );
  }

  // 3. Search Term Filter
  if (search && search.trim() !== '') {
    const term = search.trim().toLowerCase();
    filtered = filtered.filter(item =>
      item.title.toLowerCase().includes(term) ||
      (item.description && item.description.toLowerCase().includes(term))
    );
  }

  return res.status(200).json({ data: filtered, error: null, source });
});

/**
 * POST /api/menu - Create a new menu item
 */
router.post('/menu', async (req, res) => {
  const { 
    title, description, price, category_id, image_url, 
    prep_time, calories, is_spicy, is_vegetarian, is_chef_special, is_available 
  } = req.body;

  if (!title || !title.trim() || !category_id || price === undefined) {
    return res.status(400).json({ data: null, error: 'Title, category, and price are required fields.' });
  }

  const numPrice = parseFloat(price);
  if (isNaN(numPrice) || numPrice < 0) {
    return res.status(400).json({ data: null, error: 'Price must be a valid positive number.' });
  }

  const category = (cacheCategories || FALLBACK_CATEGORIES).find(c => c.id == category_id);
  const category_slug = category ? category.slug : 'starters';
  const category_name = category ? category.name : 'Starters';

  let newItemId = Date.now();

  if (pool) {
    try {
      const [result] = await pool.query(
        `INSERT INTO menu_items (category_id, title, description, price, currency, image_url, prep_time, calories, is_spicy, is_vegetarian, is_chef_special, is_available)
         VALUES (?, ?, ?, ?, '₹', ?, ?, ?, ?, ?, ?, ?)`,
        [
          category_id, title.trim(), description || '', numPrice.toFixed(2),
          image_url || 'images/default-dish.jpg', prep_time || '15 min',
          calories || 300, is_spicy ? 1 : 0, is_vegetarian ? 1 : 0,
          is_chef_special ? 1 : 0, is_available !== false ? 1 : 0
        ]
      );
      if (result && result.insertId) newItemId = result.insertId;
    } catch (err) {
      // Fallback
    }
  }

  const newItem = {
    id: newItemId,
    category_id: parseInt(category_id, 10),
    category_slug,
    category_name,
    title: title.trim(),
    description: description || '',
    price: numPrice.toFixed(2),
    currency: '₹',
    image_url: image_url || 'images/default-dish.jpg',
    rating: '4.8',
    prep_time: prep_time || '15 min',
    calories: calories ? parseInt(calories, 10) : 300,
    is_spicy: is_spicy ? 1 : 0,
    is_vegetarian: is_vegetarian ? 1 : 0,
    is_chef_special: is_chef_special ? 1 : 0,
    is_available: is_available !== false ? 1 : 0
  };

  cacheMenuItems.unshift(newItem);
  resetCache();

  return res.status(201).json({ data: newItem, error: null });
});

/**
 * PUT /api/menu/:id - Edit an existing menu item
 */
router.put('/menu/:id', async (req, res) => {
  const itemId = req.params.id;
  const { 
    title, description, price, category_id, image_url, 
    prep_time, calories, is_spicy, is_vegetarian, is_chef_special, is_available 
  } = req.body;

  if (!title || !title.trim() || !category_id || price === undefined) {
    return res.status(400).json({ data: null, error: 'Title, category, and price are required.' });
  }

  const numPrice = parseFloat(price);
  if (isNaN(numPrice) || numPrice < 0) {
    return res.status(400).json({ data: null, error: 'Price must be a valid positive number.' });
  }

  const category = (cacheCategories || FALLBACK_CATEGORIES).find(c => c.id == category_id);
  const category_slug = category ? category.slug : 'starters';
  const category_name = category ? category.name : 'Starters';

  if (pool) {
    try {
      await pool.query(
        `UPDATE menu_items 
         SET category_id = ?, title = ?, description = ?, price = ?, image_url = ?, prep_time = ?, calories = ?, is_spicy = ?, is_vegetarian = ?, is_chef_special = ?, is_available = ?
         WHERE id = ?`,
        [
          category_id, title.trim(), description || '', numPrice.toFixed(2),
          image_url || 'images/default-dish.jpg', prep_time || '15 min',
          calories || 300, is_spicy ? 1 : 0, is_vegetarian ? 1 : 0,
          is_chef_special ? 1 : 0, is_available ? 1 : 0, itemId
        ]
      );
    } catch (err) {
      // Fallback
    }
  }

  const index = cacheMenuItems.findIndex(item => item.id == itemId);
  const parsedId = (index !== -1 && cacheMenuItems[index].id) ? cacheMenuItems[index].id : (!isNaN(Number(itemId)) ? Number(itemId) : itemId);

  const updatedItem = {
    id: parsedId,
    category_id: parseInt(category_id, 10),
    category_slug,
    category_name,
    title: title.trim(),
    description: description || '',
    price: numPrice.toFixed(2),
    currency: '₹',
    image_url: image_url || 'images/default-dish.jpg',
    rating: index !== -1 ? cacheMenuItems[index].rating : '4.8',
    prep_time: prep_time || '15 min',
    calories: calories ? parseInt(calories, 10) : 300,
    is_spicy: is_spicy ? 1 : 0,
    is_vegetarian: is_vegetarian ? 1 : 0,
    is_chef_special: is_chef_special ? 1 : 0,
    is_available: is_available ? 1 : 0
  };

  if (index !== -1) {
    cacheMenuItems[index] = updatedItem;
  } else {
    cacheMenuItems.unshift(updatedItem);
  }
  resetCache();

  return res.status(200).json({ data: updatedItem, error: null });
});

/**
 * PATCH /api/menu/:id/availability - Toggle item stock availability
 */
router.patch('/menu/:id/availability', async (req, res) => {
  const itemId = req.params.id;
  const { is_available } = req.body;

  if (is_available === undefined) {
    return res.status(400).json({ data: null, error: 'is_available state is required.' });
  }

  const availFlag = is_available ? 1 : 0;

  if (pool) {
    try {
      await pool.query('UPDATE menu_items SET is_available = ? WHERE id = ?', [availFlag, itemId]);
    } catch (err) {
      // Fallback
    }
  }

  const item = cacheMenuItems.find(i => i.id == itemId);
  if (item) {
    item.is_available = availFlag;
  }
  resetCache();

  return res.status(200).json({ data: { id: itemId, is_available: availFlag }, error: null });
});

/**
 * DELETE /api/menu/:id - Delete a menu item
 */
router.delete('/menu/:id', async (req, res) => {
  const itemId = req.params.id;

  if (pool) {
    try {
      await pool.query('DELETE FROM menu_items WHERE id = ?', [itemId]);
    } catch (err) {
      // Fallback
    }
  }

  cacheMenuItems = cacheMenuItems.filter(item => item.id != itemId);
  resetCache();

  return res.status(200).json({ data: { success: true, id: itemId }, error: null });
});

module.exports = router;

/**
 * High Performance Express Menu Router with 30s Memory Query Cache
 */

const express = require('express');
const router = express.Router();
const { pool } = require('../config/db');
const { FALLBACK_CATEGORIES, FALLBACK_MENU_ITEMS } = require('../data/fallbackData');

let cacheCategories = null;
let cacheMenuItems = null;
let lastCacheTime = 0;
const CACHE_TTL_MS = 30000; // 30s memory cache

async function getCachedData() {
  const now = Date.now();
  if (cacheCategories && cacheMenuItems && (now - lastCacheTime < CACHE_TTL_MS)) {
    return { categories: cacheCategories, items: cacheMenuItems, source: 'memory-cache' };
  }

  try {
    if (pool) {
      const [catRows] = await pool.query(
        'SELECT * FROM categories WHERE is_active = TRUE ORDER BY display_order ASC'
      );
      const [itemRows] = await pool.query(
        `SELECT m.*, c.slug as category_slug, c.name as category_name 
         FROM menu_items m 
         JOIN categories c ON m.category_id = c.id 
         WHERE m.is_available = TRUE
         ORDER BY m.is_chef_special DESC, m.id ASC`
      );
      cacheCategories = catRows;
      cacheMenuItems = itemRows;
      lastCacheTime = now;
      return { categories: catRows, items: itemRows, source: 'mysql' };
    }
  } catch (err) {
    // Fallback gracefully
  }

  return { categories: FALLBACK_CATEGORIES, items: FALLBACK_MENU_ITEMS, source: 'fallback' };
}

/**
 * GET /api/categories - Ultra-fast <1ms response
 */
router.get('/categories', async (req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=60');
  const { categories, source } = await getCachedData();
  return res.status(200).json({ data: categories, error: null, source });
});

/**
 * GET /api/menu - Instant multi-filtered memory query
 */
router.get('/menu', async (req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=60');
  const { category, search, dietFilter } = req.query;
  const { items, source } = await getCachedData();

  let filtered = [...items];

  // 1. Dietary Filter (veg / non-veg)
  if (dietFilter === 'veg' || category === 'veg') {
    filtered = filtered.filter(item => item.is_vegetarian === 1 || item.is_vegetarian === true);
  } else if (dietFilter === 'non-veg' || category === 'non-veg') {
    filtered = filtered.filter(item => item.is_vegetarian === 0 || item.is_vegetarian === false);
  }

  // 2. Specific Category Filter
  if (category && category !== 'all' && category !== 'veg' && category !== 'non-veg') {
    filtered = filtered.filter(item => 
      item.category_slug === category || item.category_id == category
    );
  }

  // 3. Search Query Filter
  if (search && search.trim() !== '') {
    const term = search.trim().toLowerCase();
    filtered = filtered.filter(item =>
      item.title.toLowerCase().includes(term) ||
      (item.description && item.description.toLowerCase().includes(term))
    );
  }

  return res.status(200).json({ data: filtered, error: null, source });
});

module.exports = router;

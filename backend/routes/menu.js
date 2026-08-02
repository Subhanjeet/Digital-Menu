const express = require('express');
const router = express.Router();
const { getPool, testConnection } = require('../config/db');
const { FALLBACK_CATEGORIES, FALLBACK_MENU_ITEMS } = require('../data/fallbackData');

/**
 * GET /api/categories
 * Returns list of active menu categories
 */
router.get('/categories', async (req, res) => {
  try {
    const status = await testConnection();
    if (status.isConnected) {
      const pool = getPool();
      const [rows] = await pool.query(
        'SELECT id, slug, name, description, icon, display_order FROM categories WHERE is_active = TRUE ORDER BY display_order ASC'
      );
      return res.status(200).json({ data: rows, error: null, source: 'mysql' });
    }
    return res.status(200).json({ data: FALLBACK_CATEGORIES, error: null, source: 'fallback' });
  } catch (err) {
    return res.status(200).json({ data: FALLBACK_CATEGORIES, error: null, source: 'fallback' });
  }
});

/**
 * GET /api/menu
 * Query parameters: category (slug or id), search (string)
 */
router.get('/menu', async (req, res) => {
  const { category, search } = req.query;

  try {
    const status = await testConnection();
    if (status.isConnected) {
      const pool = getPool();
      let query = `
        SELECT m.id, m.category_id, c.slug as category_slug, m.title, m.description, 
               m.price, m.currency, m.image_url, m.rating, m.prep_time, m.calories, 
               m.is_spicy, m.is_vegetarian, m.is_chef_special, m.is_available 
        FROM menu_items m 
        JOIN categories c ON m.category_id = c.id 
        WHERE m.is_available = TRUE
      `;
      const params = [];

      if (category && category !== 'all') {
        if (!isNaN(category)) {
          query += ` AND m.category_id = ?`;
          params.push(parseInt(category, 10));
        } else {
          query += ` AND c.slug = ?`;
          params.push(category);
        }
      }

      if (search && search.trim() !== '') {
        query += ` AND (m.title LIKE ? OR m.description LIKE ?)`;
        const term = `%${search.trim()}%`;
        params.push(term, term);
      }

      query += ` ORDER BY m.is_chef_special DESC, m.id ASC`;

      const [rows] = await pool.query(query, params);
      return res.status(200).json({ data: rows, error: null, source: 'mysql' });
    }

    // Offline Fallback logic
    let items = [...FALLBACK_MENU_ITEMS];
    if (category && category !== 'all') {
      items = items.filter(item => item.category_slug === category || item.category_id == category);
    }
    if (search && search.trim() !== '') {
      const term = search.trim().toLowerCase();
      items = items.filter(item => 
        item.title.toLowerCase().includes(term) || item.description.toLowerCase().includes(term)
      );
    }
    return res.status(200).json({ data: items, error: null, source: 'fallback' });
  } catch (err) {
    return res.status(200).json({ data: FALLBACK_MENU_ITEMS, error: null, source: 'fallback' });
  }
});

/**
 * GET /api/menu/:id
 * Get single menu item detail by ID
 */
router.get('/menu/:id', async (req, res) => {
  const itemId = parseInt(req.params.id, 10);
  if (isNaN(itemId) || itemId <= 0) {
    return res.status(400).json({ data: null, error: 'Invalid menu item ID provided.' });
  }

  try {
    const status = await testConnection();
    if (status.isConnected) {
      const pool = getPool();
      const [rows] = await pool.query(
        `SELECT m.*, c.name as category_name, c.slug as category_slug 
         FROM menu_items m 
         JOIN categories c ON m.category_id = c.id 
         WHERE m.id = ? LIMIT 1`,
        [itemId]
      );
      if (rows.length === 0) {
        return res.status(404).json({ data: null, error: 'Menu item not found.' });
      }
      return res.status(200).json({ data: rows[0], error: null, source: 'mysql' });
    }

    const item = FALLBACK_MENU_ITEMS.find(i => i.id === itemId);
    if (!item) {
      return res.status(404).json({ data: null, error: 'Menu item not found.' });
    }
    return res.status(200).json({ data: item, error: null, source: 'fallback' });
  } catch (err) {
    return res.status(500).json({ data: null, error: 'Failed to retrieve menu item.' });
  }
});

module.exports = router;

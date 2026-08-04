/**
 * High-Speed Zero-Latency API Service Layer
 * Serves synchronous instant data in 0ms, revalidates asynchronously
 */

import { FALLBACK_CATEGORIES, FALLBACK_ITEMS } from './fallbackData.js';

const API_BASE_URL = 'http://localhost:5000/api';
let liveCategoriesCache = FALLBACK_CATEGORIES;
let liveItemsCache = FALLBACK_ITEMS;

async function backgroundSync() {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 300);

    const [catRes, itemRes] = await Promise.all([
      fetch(`${API_BASE_URL}/categories`, { signal: controller.signal }),
      fetch(`${API_BASE_URL}/menu`, { signal: controller.signal })
    ]);
    clearTimeout(timer);

    if (catRes.ok) {
      const catJson = await catRes.json();
      if (catJson.data) liveCategoriesCache = catJson.data;
    }
    if (itemRes.ok) {
      const itemJson = await itemRes.json();
      if (itemJson.data) liveItemsCache = itemJson.data;
    }
  } catch (err) {
    // Keep local cache active
  }
}

backgroundSync();

export function fetchCategoriesSync() {
  return liveCategoriesCache;
}

export function fetchMenuItemsSync(category = 'all', searchQuery = '', dietFilter = 'all') {
  let items = [...liveItemsCache];

  // 1. Dietary Filter (veg / non-veg)
  if (dietFilter === 'veg') {
    items = items.filter(i => i.is_vegetarian === 1 || i.is_vegetarian === true);
  } else if (dietFilter === 'non-veg') {
    items = items.filter(i => i.is_vegetarian === 0 || i.is_vegetarian === false);
  }
  
  // 2. Specific Course Category Filter
  if (category && category !== 'all' && category !== 'veg' && category !== 'non-veg') {
    items = items.filter(i => i.category_slug === category || i.category_id == category);
  }
  
  // 3. Search Query Filter
  if (searchQuery && searchQuery.trim() !== '') {
    const term = searchQuery.trim().toLowerCase();
    items = items.filter(i => 
      i.title.toLowerCase().includes(term) || 
      (i.description && i.description.toLowerCase().includes(term))
    );
  }
  
  return items;
}

export async function fetchCategories() {
  return fetchCategoriesSync();
}

export async function fetchMenuItems(category = 'all', searchQuery = '', dietFilter = 'all') {
  return fetchMenuItemsSync(category, searchQuery, dietFilter);
}

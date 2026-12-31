/**
 * Customer Menu API Service Layer with Fallback Cache
 */

import { FALLBACK_CATEGORIES, FALLBACK_ITEMS } from './fallbackData.js';
import { isFlagTrue, resolveApiBaseUrl } from './utils.js';

const API_BASE_URL = resolveApiBaseUrl();
const REQUEST_TIMEOUT_MS = 4000;

function getInitialLocalItems() {
  try {
    const saved = localStorage.getItem('royal_menu_custom_items');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Ignore storage errors
  }
  return FALLBACK_ITEMS;
}

let liveCategoriesCache = FALLBACK_CATEGORIES;
let liveItemsCache = getInitialLocalItems();

async function fetchWithTimeout(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export function fetchCategoriesSync() {
  return liveCategoriesCache;
}

export function fetchMenuItemsSync(category = 'all', searchQuery = '', dietFilter = 'all') {
  let items = liveItemsCache.filter((item) => isFlagTrue(item.is_available));

  if (dietFilter === 'veg') {
    items = items.filter((item) => isFlagTrue(item.is_vegetarian));
  } else if (dietFilter === 'non-veg') {
    items = items.filter((item) => !isFlagTrue(item.is_vegetarian));
  }

  if (category && category !== 'all' && category !== 'veg' && category !== 'non-veg') {
    items = items.filter(
      (item) => item.category_slug === category || String(item.category_id) === String(category)
    );
  }

  if (searchQuery && searchQuery.trim() !== '') {
    const term = searchQuery.trim().toLowerCase();
    items = items.filter((item) =>
      item.title.toLowerCase().includes(term) ||
      (item.description && item.description.toLowerCase().includes(term))
    );
  }

  return items;
}

export async function fetchCategories() {
  try {
    const res = await fetchWithTimeout(`${API_BASE_URL}/categories`, { cache: 'no-store' });
    if (res.ok) {
      const json = await res.json();
      if (Array.isArray(json.data)) {
        liveCategoriesCache = json.data;
        return { data: json.data, error: null, source: json.source || 'live' };
      }
    }
  } catch {
    // Fall back to local categories
  }
  return { data: fetchCategoriesSync(), error: null, source: 'fallback' };
}

function hasLocalAdminEdits() {
  try {
    return Boolean(
      localStorage.getItem('royal_menu_last_updated') &&
      localStorage.getItem('royal_menu_custom_items')
    );
  } catch {
    return false;
  }
}

export async function fetchMenuItems(category = 'all', searchQuery = '', dietFilter = 'all') {
  const params = new URLSearchParams({
    category,
    search: searchQuery,
    dietFilter
  });

  try {
    const res = await fetchWithTimeout(`${API_BASE_URL}/menu?${params.toString()}`, { cache: 'no-store' });
    if (!res.ok) {
      return {
        data: fetchMenuItemsSync(category, searchQuery, dietFilter),
        error: `Unable to refresh live menu (HTTP ${res.status}). Showing saved menu.`,
        source: 'fallback'
      };
    }

    const json = await res.json();
    if (Array.isArray(json.data)) {
      if (json.storage === 'memory' && hasLocalAdminEdits()) {
        liveItemsCache = getInitialLocalItems();
        return {
          data: fetchMenuItemsSync(category, searchQuery, dietFilter),
          error: null,
          source: 'fallback',
          storage: 'memory'
        };
      }
      if (category === 'all' && !searchQuery && dietFilter === 'all') {
        liveItemsCache = json.data;
      }
      return { data: json.data, error: null, source: json.source || 'live', storage: json.storage || 'mysql' };
    }
  } catch {
    liveItemsCache = getInitialLocalItems();
    return {
      data: fetchMenuItemsSync(category, searchQuery, dietFilter),
      error: 'Live menu server is offline. Showing saved menu.',
      source: 'fallback',
      storage: 'memory'
    };
  }

  return { data: fetchMenuItemsSync(category, searchQuery, dietFilter), error: null, source: 'fallback', storage: 'memory' };
}

/**
 * Admin API Service Layer with Strict Error Reporting & Cross-Tab Notification
 */

import { FALLBACK_CATEGORIES, FALLBACK_ITEMS } from './fallbackData.js';
import { isFlagTrue, resolveApiBaseUrl } from './utils.js';

const API_BASE_URL = resolveApiBaseUrl();
const REQUEST_TIMEOUT_MS = 5000;
const ADMIN_KEY_STORAGE = 'royal_admin_api_key';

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

export function getAdminApiKey() {
  try {
    return sessionStorage.getItem(ADMIN_KEY_STORAGE) || '';
  } catch {
    return '';
  }
}

export function setAdminApiKey(key) {
  try {
    if (key) {
      sessionStorage.setItem(ADMIN_KEY_STORAGE, key.trim());
    } else {
      sessionStorage.removeItem(ADMIN_KEY_STORAGE);
    }
  } catch {
    // Ignore storage errors
  }
}

function buildAuthHeaders(includeJson = true) {
  const headers = {};
  if (includeJson) headers['Content-Type'] = 'application/json';
  const apiKey = getAdminApiKey();
  if (apiKey) headers['X-Admin-Key'] = apiKey;
  return headers;
}

function saveLocalCache() {
  try {
    localStorage.setItem('royal_menu_custom_items', JSON.stringify(liveItemsCache));
  } catch {
    // Ignore storage errors
  }
}

function notifyMenuUpdated() {
  saveLocalCache();
  try {
    const bc = new BroadcastChannel('royal_menu_channel');
    bc.postMessage({ type: 'MENU_UPDATED', timestamp: Date.now() });
    bc.close();
  } catch {
    // BroadcastChannel unavailable
  }
  try {
    localStorage.setItem('royal_menu_last_updated', Date.now().toString());
  } catch {
    // Ignore storage errors
  }
}

async function fetchWithTimeout(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function parseJsonSafe(res) {
  try {
    return await res.json();
  } catch {
    return {};
  }
}

export function fetchCategoriesSync() {
  return liveCategoriesCache;
}

export function fetchMenuItemsSync(category = 'all', searchQuery = '', dietFilter = 'all', includeUnavailable = true) {
  let items = liveItemsCache.slice();

  if (!includeUnavailable) {
    items = items.filter((i) => isFlagTrue(i.is_available));
  }

  if (dietFilter === 'veg') {
    items = items.filter((i) => isFlagTrue(i.is_vegetarian));
  } else if (dietFilter === 'non-veg') {
    items = items.filter((i) => !isFlagTrue(i.is_vegetarian));
  }

  if (category && category !== 'all' && category !== 'veg' && category !== 'non-veg') {
    items = items.filter(
      (i) => i.category_slug === category || String(i.category_id) === String(category)
    );
  }

  if (searchQuery && searchQuery.trim() !== '') {
    const term = searchQuery.trim().toLowerCase();
    items = items.filter((i) =>
      i.title.toLowerCase().includes(term) ||
      (i.description && i.description.toLowerCase().includes(term))
    );
  }

  return items;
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

export async function fetchServerStatus() {
  try {
    const res = await fetchWithTimeout(`${API_BASE_URL}/status`, { cache: 'no-store' });
    if (!res.ok) return null;
    const json = await parseJsonSafe(res);
    return json && json.data ? json.data : null;
  } catch {
    return null;
  }
}

export async function fetchCategories() {
  try {
    const res = await fetchWithTimeout(`${API_BASE_URL}/categories`, { cache: 'no-store' });
    if (res.ok) {
      const json = await parseJsonSafe(res);
      if (Array.isArray(json.data)) {
        liveCategoriesCache = json.data;
        return { data: json.data, error: null };
      }
    }
    return {
      data: fetchCategoriesSync(),
      error: `Failed to load live categories (HTTP ${res.status}). Using cached list.`
    };
  } catch {
    return {
      data: fetchCategoriesSync(),
      error: 'Backend server is unreachable. Showing cached categories.'
    };
  }
}

export async function fetchMenuItems(category = 'all', searchQuery = '', dietFilter = 'all', includeUnavailable = true) {
  const params = new URLSearchParams({
    category,
    search: searchQuery,
    dietFilter
  });
  if (includeUnavailable) params.set('includeUnavailable', 'true');

  try {
    const res = await fetchWithTimeout(`${API_BASE_URL}/menu?${params.toString()}`, { cache: 'no-store' });
    if (!res.ok) {
      return {
        data: fetchMenuItemsSync(category, searchQuery, dietFilter, includeUnavailable),
        error: `Failed to load live menu (HTTP ${res.status}). Showing cached data.`
      };
    }

    const json = await parseJsonSafe(res);
    if (Array.isArray(json.data)) {
      if (json.storage === 'memory' && hasLocalAdminEdits()) {
        liveItemsCache = getInitialLocalItems();
        return {
          data: fetchMenuItemsSync(category, searchQuery, dietFilter, includeUnavailable),
          error: null,
          storage: 'memory'
        };
      }
      if (category === 'all' && !searchQuery && dietFilter === 'all' && includeUnavailable) {
        liveItemsCache = json.data;
        saveLocalCache();
      }
      return { data: json.data, error: null, storage: json.storage || 'mysql' };
    }
  } catch {
    return {
      data: fetchMenuItemsSync(category, searchQuery, dietFilter, includeUnavailable),
      error: 'Backend server is unreachable. Showing cached menu.'
    };
  }

  return {
    data: fetchMenuItemsSync(category, searchQuery, dietFilter, includeUnavailable),
    error: 'Unexpected response from server. Showing cached menu.'
  };
}

export async function createMenuItem(itemData) {
  try {
    const res = await fetchWithTimeout(`${API_BASE_URL}/menu`, {
      method: 'POST',
      headers: buildAuthHeaders(true),
      body: JSON.stringify(itemData)
    });
    const json = await parseJsonSafe(res);
    if (!res.ok) {
      return { data: null, error: json.error || `Failed to create dish (HTTP ${res.status}).`, status: res.status };
    }
    if (json.data) {
      liveItemsCache.unshift(json.data);
      notifyMenuUpdated();
    }
    return { data: json.data, error: null, status: res.status };
  } catch {
    return { data: null, error: 'Backend server is unreachable. Dish was not created.', status: 0 };
  }
}

export async function updateMenuItem(id, itemData) {
  try {
    const res = await fetchWithTimeout(`${API_BASE_URL}/menu/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: buildAuthHeaders(true),
      body: JSON.stringify(itemData)
    });
    const json = await parseJsonSafe(res);
    if (!res.ok) {
      return { data: null, error: json.error || `Failed to update dish (HTTP ${res.status}).`, status: res.status };
    }
    if (json.data) {
      const idx = liveItemsCache.findIndex((i) => String(i.id) === String(id));
      if (idx !== -1) {
        liveItemsCache[idx] = json.data;
      } else {
        liveItemsCache.unshift(json.data);
      }
      notifyMenuUpdated();
    }
    return { data: json.data, error: null, status: res.status };
  } catch {
    return { data: null, error: 'Backend server is unreachable. Changes were not saved.', status: 0 };
  }
}

export async function toggleItemAvailability(id, isAvailable) {
  try {
    const res = await fetchWithTimeout(`${API_BASE_URL}/menu/${encodeURIComponent(id)}/availability`, {
      method: 'PATCH',
      headers: buildAuthHeaders(true),
      body: JSON.stringify({ is_available: isAvailable })
    });
    const json = await parseJsonSafe(res);
    if (!res.ok) {
      return { data: null, error: json.error || `Failed to update availability (HTTP ${res.status}).`, status: res.status };
    }
    const idx = liveItemsCache.findIndex((i) => String(i.id) === String(id));
    if (idx !== -1) liveItemsCache[idx].is_available = isAvailable ? 1 : 0;
    notifyMenuUpdated();
    return { data: json.data, error: null, status: res.status };
  } catch {
    return { data: null, error: 'Backend server is unreachable. Stock status was not updated.', status: 0 };
  }
}

export async function deleteMenuItem(id) {
  try {
    const res = await fetchWithTimeout(`${API_BASE_URL}/menu/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: buildAuthHeaders(false)
    });
    const json = await parseJsonSafe(res);
    if (!res.ok) {
      return { data: null, error: json.error || `Failed to delete dish (HTTP ${res.status}).`, status: res.status };
    }
    liveItemsCache = liveItemsCache.filter((i) => String(i.id) !== String(id));
    notifyMenuUpdated();
    return { data: json.data || { success: true, id }, error: null, status: res.status };
  } catch {
    return { data: null, error: 'Backend server is unreachable. Dish was not deleted.', status: 0 };
  }
}

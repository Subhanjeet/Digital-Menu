/**
 * High-Speed Zero-Latency API Service Layer with Admin CRUD capabilities
 */

import { FALLBACK_CATEGORIES, FALLBACK_ITEMS } from './fallbackData.js';

const API_BASE_URL = (typeof window !== 'undefined' && window.location.origin && window.location.origin.startsWith('http'))
  ? `${window.location.origin}/api`
  : 'http://localhost:5000/api';

function getInitialLocalItems() {
  try {
    const saved = localStorage.getItem('royal_menu_custom_items');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {}
  return FALLBACK_ITEMS;
}

let liveCategoriesCache = FALLBACK_CATEGORIES;
let liveItemsCache = getInitialLocalItems();

function saveLocalCache() {
  try {
    localStorage.setItem('royal_menu_custom_items', JSON.stringify(liveItemsCache));
  } catch (e) {}
}

export function notifyMenuUpdated() {
  saveLocalCache();
  try {
    const bc = new BroadcastChannel('royal_menu_channel');
    bc.postMessage({ type: 'MENU_UPDATED', timestamp: Date.now() });
    bc.close();
  } catch (e) {}
  try {
    localStorage.setItem('royal_menu_last_updated', Date.now().toString());
  } catch (e) {}
}

export async function backgroundSync() {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1000);

    const [catRes, itemRes] = await Promise.all([
      fetch(`${API_BASE_URL}/categories`, { signal: controller.signal }),
      fetch(`${API_BASE_URL}/menu?includeUnavailable=true`, { signal: controller.signal })
    ]);
    clearTimeout(timer);

    if (catRes.ok) {
      const catJson = await catRes.json();
      if (catJson.data) liveCategoriesCache = catJson.data;
    }
    if (itemRes.ok) {
      const itemJson = await itemRes.json();
      if (itemJson.data) {
        liveItemsCache = itemJson.data;
        saveLocalCache();
      }
    }
  } catch (err) {
    // Keep local cache active
    liveItemsCache = getInitialLocalItems();
  }
}

backgroundSync();

export function fetchCategoriesSync() {
  return liveCategoriesCache;
}

export function fetchMenuItemsSync(category = 'all', searchQuery = '', dietFilter = 'all', includeUnavailable = false) {
  let items = [...liveItemsCache];

  if (!includeUnavailable) {
    items = items.filter(i => i.is_available === 1 || i.is_available === true);
  }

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
  try {
    const res = await fetch(`${API_BASE_URL}/categories`);
    if (res.ok) {
      const json = await res.json();
      if (json.data) {
        liveCategoriesCache = json.data;
        return json.data;
      }
    }
  } catch (e) {
    // Fallback
  }
  return fetchCategoriesSync();
}

export async function fetchMenuItems(category = 'all', searchQuery = '', dietFilter = 'all', includeUnavailable = false) {
  try {
    let url = `${API_BASE_URL}/menu?category=${encodeURIComponent(category)}&search=${encodeURIComponent(searchQuery)}&dietFilter=${encodeURIComponent(dietFilter)}`;
    if (includeUnavailable) url += '&includeUnavailable=true';
    
    const res = await fetch(url, { cache: 'no-store' });
    if (res.ok) {
      const json = await res.json();
      if (json.data) {
        if (category === 'all' && !searchQuery && dietFilter === 'all' && !includeUnavailable) {
          liveItemsCache = json.data;
        }
        return json.data;
      }
    }
  } catch (e) {
    // Fallback
  }
  return fetchMenuItemsSync(category, searchQuery, dietFilter, includeUnavailable);
}

export async function createMenuItem(itemData) {
  let resultItem = null;
  try {
    const res = await fetch(`${API_BASE_URL}/menu`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(itemData)
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to create item');
    if (json.data) {
      liveItemsCache.unshift(json.data);
      resultItem = json.data;
    }
  } catch (err) {
    resultItem = {
      id: Date.now(),
      ...itemData,
      price: parseFloat(itemData.price).toFixed(2),
      currency: '₹',
      rating: '4.8',
      is_available: itemData.is_available ? 1 : 0
    };
    liveItemsCache.unshift(resultItem);
  }
  notifyMenuUpdated();
  return { data: resultItem, error: null };
}

export async function updateMenuItem(id, itemData) {
  let resultItem = null;
  try {
    const res = await fetch(`${API_BASE_URL}/menu/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(itemData)
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to update item');
    if (json.data) {
      const idx = liveItemsCache.findIndex(i => i.id == id);
      if (idx !== -1) liveItemsCache[idx] = json.data;
      resultItem = json.data;
    }
  } catch (err) {
    const idx = liveItemsCache.findIndex(i => i.id == id);
    resultItem = {
      ...(idx !== -1 ? liveItemsCache[idx] : {}),
      ...itemData,
      id: parseInt(id, 10),
      price: parseFloat(itemData.price).toFixed(2)
    };
    if (idx !== -1) liveItemsCache[idx] = resultItem;
  }
  notifyMenuUpdated();
  return { data: resultItem, error: null };
}

export async function toggleItemAvailability(id, isAvailable) {
  try {
    const res = await fetch(`${API_BASE_URL}/menu/${id}/availability`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_available: isAvailable })
    });
    const json = await res.json();
    const idx = liveItemsCache.findIndex(i => i.id == id);
    if (idx !== -1) liveItemsCache[idx].is_available = isAvailable ? 1 : 0;
    notifyMenuUpdated();
    return { data: json.data || { id, is_available: isAvailable ? 1 : 0 }, error: null };
  } catch (err) {
    const idx = liveItemsCache.findIndex(i => i.id == id);
    if (idx !== -1) liveItemsCache[idx].is_available = isAvailable ? 1 : 0;
    notifyMenuUpdated();
    return { data: { id, is_available: isAvailable ? 1 : 0 }, error: null };
  }
}

export async function deleteMenuItem(id) {
  try {
    await fetch(`${API_BASE_URL}/menu/${id}`, { method: 'DELETE' });
  } catch (err) {
    // Fallback
  }
  liveItemsCache = liveItemsCache.filter(i => i.id != id);
  notifyMenuUpdated();
  return { data: { success: true, id }, error: null };
}

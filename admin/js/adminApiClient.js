/**
 * Admin API Client
 * Manages HTTP communication between Admin Dashboard UI and Backend API, handling local caching and offline fallbacks.
 */

import { FALLBACK_CATEGORIES, FALLBACK_ITEMS } from './fallbackData.js';

const API_BASE_URL = 'http://localhost:5000/api';
const LOCAL_STORAGE_KEY = 'royal_menu_local_items_v2';
const LAST_UPDATED_KEY = 'royal_menu_last_updated';

/**
 * Load locally cached menu items
 */
function getLocalCache() {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

/**
 * Save menu items to local cache
 */
function saveLocalCache(items) {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(items));
    localStorage.setItem(LAST_UPDATED_KEY, Date.now().toString());
  } catch (e) {}
}

/**
 * Fetch all categories
 */
export async function fetchCategories() {
  try {
    const response = await fetch(`${API_BASE_URL}/categories`, { cache: 'no-store' });
    if (!response.ok) throw new Error('Categories fetch failed');
    const json = await response.json();
    return json.data || FALLBACK_CATEGORIES;
  } catch (error) {
    return FALLBACK_CATEGORIES;
  }
}

/**
 * Fetch menu items with filtering and local availability merging
 */
export async function fetchMenuItems(category = 'all', search = '', dietFilter = 'all', includeUnavailable = true) {
  let localItems = getLocalCache();

  try {
    const params = new URLSearchParams();
    if (category && category !== 'all') params.append('category', category);
    if (search && search.trim() !== '') params.append('search', search.trim());
    if (dietFilter && dietFilter !== 'all') params.append('dietFilter', dietFilter);
    if (includeUnavailable) params.append('includeUnavailable', 'true');
    params.append('admin', 'true');

    const url = `${API_BASE_URL}/menu?${params.toString()}`;
    const response = await fetch(url, { cache: 'no-store' });
    
    if (!response.ok) throw new Error('Menu items fetch failed');
    const json = await response.json();
    let remoteItems = json.data || [];

    if (localItems && localItems.length > 0) {
      remoteItems = remoteItems.map(remoteItem => {
        const localMatch = localItems.find(l => l.id == remoteItem.id);
        if (localMatch && localMatch.is_available !== undefined) {
          return { ...remoteItem, is_available: localMatch.is_available };
        }
        return remoteItem;
      });
    }

    saveLocalCache(remoteItems);
    return remoteItems;
  } catch (error) {
    if (!localItems || localItems.length === 0) {
      localItems = FALLBACK_ITEMS;
      saveLocalCache(localItems);
    }

    let items = [...localItems];
    if (category && category !== 'all') {
      items = items.filter(i => i.category_slug === category || i.category_id == category);
    }
    if (dietFilter === 'veg') {
      items = items.filter(i => i.is_vegetarian === 1 || i.is_vegetarian === true);
    } else if (dietFilter === 'non-veg') {
      items = items.filter(i => i.is_vegetarian === 0 || i.is_vegetarian === false);
    }
    if (search && search.trim() !== '') {
      const term = search.trim().toLowerCase();
      items = items.filter(i => i.title.toLowerCase().includes(term) || (i.description && i.description.toLowerCase().includes(term)));
    }

    return items;
  }
}

/**
 * Synchronize local cache with backend in background
 */
export async function backgroundSync() {
  try {
    const res = await fetch(`${API_BASE_URL}/status`, { cache: 'no-store' });
    if (res.ok) {
      const menuRes = await fetch(`${API_BASE_URL}/menu?admin=true&includeUnavailable=true`, { cache: 'no-store' });
      if (menuRes.ok) {
        const json = await menuRes.json();
        if (json.data && json.data.length > 0) {
          let remoteItems = json.data;
          const localItems = getLocalCache();
          if (localItems && localItems.length > 0) {
            remoteItems = remoteItems.map(remoteItem => {
              const localMatch = localItems.find(l => l.id == remoteItem.id);
              if (localMatch && localMatch.is_available !== undefined) {
                return { ...remoteItem, is_available: localMatch.is_available };
              }
              return remoteItem;
            });
          }
          saveLocalCache(remoteItems);
        }
      }
    }
  } catch (e) {}
}

/**
 * Toggle dish stock availability
 */
export async function toggleItemAvailability(id, isAvailable) {
  let localItems = getLocalCache() || [...FALLBACK_ITEMS];
  const targetItem = localItems.find(i => i.id == id);
  if (targetItem) {
    targetItem.is_available = isAvailable ? 1 : 0;
    saveLocalCache(localItems);
  }

  try {
    const response = await fetch(`${API_BASE_URL}/menu/${id}/availability`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_available: isAvailable })
    });
    if (!response.ok) throw new Error('Failed to update availability');
    return await response.json();
  } catch (error) {
    return { data: { id, is_available: isAvailable ? 1 : 0 }, error: null, source: 'fallback' };
  }
}

/**
 * Add a new dish item
 */
export async function createMenuItem(itemData) {
  try {
    const response = await fetch(`${API_BASE_URL}/menu`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(itemData)
    });
    const json = await response.json();
    if (!response.ok) return { data: null, error: json.error || 'Creation failed' };
    
    let localItems = getLocalCache() || [];
    localItems.unshift(json.data);
    saveLocalCache(localItems);
    return json;
  } catch (error) {
    const newItem = { id: Date.now(), ...itemData };
    let localItems = getLocalCache() || [...FALLBACK_ITEMS];
    localItems.unshift(newItem);
    saveLocalCache(localItems);
    return { data: newItem, error: null };
  }
}

/**
 * Edit an existing dish item
 */
export async function updateMenuItem(id, itemData) {
  try {
    const response = await fetch(`${API_BASE_URL}/menu/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(itemData)
    });
    const json = await response.json();
    if (!response.ok) return { data: null, error: json.error || 'Update failed' };

    let localItems = getLocalCache() || [];
    const idx = localItems.findIndex(i => i.id == id);
    if (idx !== -1) localItems[idx] = json.data;
    saveLocalCache(localItems);
    return json;
  } catch (error) {
    let localItems = getLocalCache() || [...FALLBACK_ITEMS];
    const idx = localItems.findIndex(i => i.id == id);
    if (idx !== -1) localItems[idx] = { ...localItems[idx], ...itemData };
    saveLocalCache(localItems);
    return { data: { id, ...itemData }, error: null };
  }
}

/**
 * Delete a dish item
 */
export async function deleteMenuItem(id) {
  try {
    const response = await fetch(`${API_BASE_URL}/menu/${id}`, { method: 'DELETE' });
    const json = await response.json();
    if (!response.ok) return { data: null, error: json.error || 'Deletion failed' };

    let localItems = getLocalCache() || [];
    localItems = localItems.filter(i => i.id != id);
    saveLocalCache(localItems);
    return json;
  } catch (error) {
    let localItems = getLocalCache() || [...FALLBACK_ITEMS];
    localItems = localItems.filter(i => i.id != id);
    saveLocalCache(localItems);
    return { data: { success: true, id }, error: null };
  }
}

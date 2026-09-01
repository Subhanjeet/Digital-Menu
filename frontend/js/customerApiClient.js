/**
 * Customer API Client
 * Fetches categories and menu items for the customer menu view with local storage fallback.
 */

import { FALLBACK_CATEGORIES, FALLBACK_ITEMS } from './fallbackData.js';

const API_BASE_URL = 'http://localhost:5000/api';
const LOCAL_STORAGE_KEY = 'royal_menu_local_items_v2';
const LAST_UPDATED_KEY = 'royal_menu_last_updated';

function getLocalCache() {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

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
 * Synchronous categories fallback getter
 */
export function fetchCategoriesSync() {
  return FALLBACK_CATEGORIES;
}

/**
 * Fetch menu items with filtering and local state merging
 */
export async function fetchMenuItems(category = 'all', search = '', dietFilter = 'all') {
  let localItems = getLocalCache();

  try {
    const params = new URLSearchParams();
    if (category && category !== 'all') params.append('category', category);
    if (search && search.trim() !== '') params.append('search', search.trim());
    if (dietFilter && dietFilter !== 'all') params.append('dietFilter', dietFilter);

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
 * Synchronous menu items fallback getter
 */
export function fetchMenuItemsSync(category = 'all', search = '', dietFilter = 'all') {
  let items = getLocalCache() || [...FALLBACK_ITEMS];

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
    items = items.filter(i => 
      i.title.toLowerCase().includes(term) || 
      (i.description && i.description.toLowerCase().includes(term))
    );
  }

  return items;
}

/**
 * Background Sync to align local cache with backend
 */
export async function backgroundSync() {
  try {
    const res = await fetch(`${API_BASE_URL}/status`, { cache: 'no-store' });
    if (res.ok) {
      const menuRes = await fetch(`${API_BASE_URL}/menu`, { cache: 'no-store' });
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

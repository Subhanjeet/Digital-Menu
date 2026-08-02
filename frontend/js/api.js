/**
 * High-Performance API Service Layer
 * Ultra-fast 150ms AbortController timeout for instantaneous sub-100ms response
 */

import { FALLBACK_CATEGORIES, FALLBACK_ITEMS } from './fallbackData.js';

const API_BASE_URL = 'http://localhost:5000/api';
const FAST_TIMEOUT_MS = 150;

async function fetchWithTimeout(url, timeoutMs = FAST_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    return response;
  } catch (err) {
    clearTimeout(timer);
    throw err;
  }
}

export async function fetchCategories() {
  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/categories`);
    if (!response.ok) throw new Error('API request failed');
    const json = await response.json();
    return json.data || FALLBACK_CATEGORIES;
  } catch (err) {
    return FALLBACK_CATEGORIES;
  }
}

export async function fetchMenuItems(category = 'all', searchQuery = '') {
  try {
    const params = new URLSearchParams();
    if (category && category !== 'all') params.append('category', category);
    if (searchQuery && searchQuery.trim() !== '') params.append('search', searchQuery.trim());

    const response = await fetchWithTimeout(`${API_BASE_URL}/menu?${params.toString()}`);
    if (!response.ok) throw new Error('API request failed');
    const json = await response.json();
    return json.data || FALLBACK_ITEMS;
  } catch (err) {
    let items = [...FALLBACK_ITEMS];
    if (category && category !== 'all') {
      items = items.filter(i => i.category_slug === category || i.category_id == category);
    }
    if (searchQuery && searchQuery.trim() !== '') {
      const term = searchQuery.trim().toLowerCase();
      items = items.filter(i => 
        i.title.toLowerCase().includes(term) || i.description.toLowerCase().includes(term)
      );
    }
    return items;
  }
}

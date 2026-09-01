/**
 * Customer Application Controller
 * Manages category navigation, live search, dietary tab filtering, and modal interactions.
 */

import { fetchCategoriesSync, fetchMenuItemsSync, fetchMenuItems, fetchCategories, backgroundSync } from './customerApiClient.js';
import { openModal, closeModal } from './dishDetailModal.js';
import { 
  renderMenuItemCard, 
  renderCategoryNav, 
  renderEmptyState 
} from './menuRenderers.js';

let state = {
  categories: [],
  items: [],
  currentCategory: 'all',
  currentDietFilter: 'all',
  searchQuery: ''
};

// DOM Cache
let menuGridEl = null;
let searchInputEl = null;
let clearSearchBtnEl = null;
let dietTabs = [];

/**
 * Filter menu items based on state
 */
function getFilteredItems() {
  let filtered = [...state.items];

  // 1. Dietary Filter
  if (state.currentDietFilter === 'veg') {
    filtered = filtered.filter(item => item.is_vegetarian === 1 || item.is_vegetarian === true);
  } else if (state.currentDietFilter === 'non-veg') {
    filtered = filtered.filter(item => item.is_vegetarian === 0 || item.is_vegetarian === false);
  }

  // 2. Category Filter
  if (state.currentCategory !== 'all') {
    filtered = filtered.filter(item => 
      item.category_slug === state.currentCategory || item.category_id == state.currentCategory
    );
  }

  // 3. Search Query
  if (state.searchQuery.trim() !== '') {
    const term = state.searchQuery.trim().toLowerCase();
    filtered = filtered.filter(item =>
      item.title.toLowerCase().includes(term) ||
      (item.description && item.description.toLowerCase().includes(term))
    );
  }

  return filtered;
}

/**
 * Render Menu Grid View
 */
function renderMenuGrid() {
  if (!menuGridEl) return;

  const itemsToRender = getFilteredItems();

  if (itemsToRender.length === 0) {
    renderEmptyState(menuGridEl, state.searchQuery);
    return;
  }

  menuGridEl.innerHTML = itemsToRender.map(renderMenuItemCard).join('');
  if (window.lucide) window.lucide.createIcons();
  attachCardClickHandlers();
}

/**
 * Attach Card Event Handlers
 */
function attachCardClickHandlers() {
  const cards = menuGridEl.querySelectorAll('.menu-card');
  cards.forEach(card => {
    const id = card.getAttribute('data-id');
    const item = state.items.find(i => i.id == id);
    if (!item) return;

    card.addEventListener('click', () => openModal(item));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openModal(item);
      }
    });
  });
}

/**
 * Category Selection Handler
 */
function handleCategorySelect(categorySlug) {
  state.currentCategory = categorySlug;
  renderCategoryNav(state.categories, state.currentCategory, handleCategorySelect);
  renderMenuGrid();
}

/**
 * Dietary Filter Tab Handler
 */
function handleDietTabClick(filterType) {
  state.currentDietFilter = filterType;

  dietTabs.forEach(tab => {
    const type = tab.getAttribute('data-diet');
    if (type === filterType) {
      tab.classList.add('active');
    } else {
      tab.classList.remove('active');
    }
  });

  renderMenuGrid();
}

let lastFingerprint = '';

/**
 * Reload Items Live
 */
async function reloadItemsLive(force = false) {
  await backgroundSync();
  const items = await fetchMenuItems(state.currentCategory, state.searchQuery, state.currentDietFilter);
  const fingerprint = JSON.stringify(items);

  if (!force && fingerprint === lastFingerprint) return;
  lastFingerprint = fingerprint;

  state.items = items;
  renderCategoryNav(state.categories, state.currentCategory, handleCategorySelect);
  renderMenuGrid();
}

/**
 * Setup Realtime Intertab Synchronization
 */
function setupRealtimeIntertabSync() {
  try {
    const bc = new BroadcastChannel('royal_menu_channel');
    bc.onmessage = async (event) => {
      if (event.data && event.data.type === 'MENU_UPDATED') {
        await reloadItemsLive(true);
      }
    };
  } catch (e) {}

  window.addEventListener('storage', async (e) => {
    if (e.key === 'royal_menu_last_updated') {
      await reloadItemsLive(true);
    }
  });

  setInterval(async () => {
    await reloadItemsLive();
  }, 2000);
}

/**
 * Bind DOM Event Listeners
 */
function bindEventListeners() {
  if (searchInputEl) {
    searchInputEl.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      if (clearSearchBtnEl) {
        clearSearchBtnEl.style.display = state.searchQuery ? 'flex' : 'none';
      }
      renderMenuGrid();
    });
  }

  if (clearSearchBtnEl) {
    clearSearchBtnEl.addEventListener('click', () => {
      if (searchInputEl) searchInputEl.value = '';
      state.searchQuery = '';
      clearSearchBtnEl.style.display = 'none';
      renderMenuGrid();
    });
  }

  dietTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const type = tab.getAttribute('data-diet');
      handleDietTabClick(type);
    });
  });

  const closeModalBtn = document.getElementById('close-dish-modal');
  if (closeModalBtn) {
    closeModalBtn.addEventListener('click', closeModal);
  }

  const modalOverlay = document.getElementById('dish-detail-modal');
  if (modalOverlay) {
    modalOverlay.addEventListener('click', (e) => {
      if (e.target === modalOverlay) closeModal();
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });
}

/**
 * Initialize Application
 */
async function initApp() {
  menuGridEl = document.getElementById('menu-grid');
  searchInputEl = document.getElementById('search-input');
  clearSearchBtnEl = document.getElementById('clear-search-btn');
  dietTabs = document.querySelectorAll('.diet-tab');

  state.categories = fetchCategoriesSync();
  state.items = fetchMenuItemsSync();
  lastFingerprint = JSON.stringify(state.items);

  renderCategoryNav(state.categories, state.currentCategory, handleCategorySelect);
  renderMenuGrid();
  bindEventListeners();

  fetchCategories().then(cats => {
    state.categories = cats;
    renderCategoryNav(state.categories, state.currentCategory, handleCategorySelect);
  });

  fetchMenuItems('all', '', 'all').then(items => {
    state.items = items;
    lastFingerprint = JSON.stringify(items);
    renderCategoryNav(state.categories, state.currentCategory, handleCategorySelect);
    renderMenuGrid();
  });

  setupRealtimeIntertabSync();
}

document.addEventListener('DOMContentLoaded', initApp);

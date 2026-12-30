import { fetchCategories, fetchMenuItems, fetchMenuItemsSync } from './api.js';
import { openModal, closeModal, isModalOpen } from './modal.js';
import {
  renderCategoryTabs,
  renderCategoryBanner,
  renderMenuGrid,
  renderLoadingState,
  renderEmptyState,
  renderErrorBanner
} from './renderers.js';

const categoryNav = document.getElementById('category-nav');
const categoryHeaderBanner = document.getElementById('category-header-banner');
const menuGrid = document.getElementById('menu-grid');
const searchInput = document.getElementById('search-input');
const closeModalBtn = document.getElementById('close-modal-btn');
const adminPortalLink = document.getElementById('admin-portal-link');

const SYNC_INTERVAL_MS = 15000;

let dietFilter = 'all';
let activeCategory = 'all';
let currentSearch = '';
let searchDebounceTimer = null;
let allItemsCache = [];
let categoriesCache = [];
let lastRenderedFingerprint = '';
let latestRequestId = 0;

async function initApp() {
  checkAdminAccessVisibility();
  renderLoadingState(menuGrid);

  const catResult = await fetchCategories();
  categoriesCache = catResult.data;

  await loadMenuItemsLive({ force: true, refreshAllCounts: true });
  setupEventListeners();
  setupRealtimeIntertabSync();
}

function checkAdminAccessVisibility() {
  if (!adminPortalLink) return;

  const urlParams = new URLSearchParams(window.location.search);
  const isFromAdmin = urlParams.get('from') === 'admin';

  if (isFromAdmin) {
    try {
      sessionStorage.setItem('royal_admin_session', 'true');
    } catch {
      // Ignore storage errors
    }
  }

  let targetUrl = '/admin/?from=frontend';
  if (window.location.port === '3000') {
    targetUrl = `${window.location.protocol}//${window.location.hostname}:3001/?from=frontend`;
  } else if (window.location.protocol === 'file:') {
    targetUrl = '../admin/index.html?from=frontend';
  } else if (window.location.pathname.includes('/frontend/')) {
    targetUrl = window.location.pathname.replace(/\/frontend\/.*/, '/admin/index.html?from=frontend');
  }

  adminPortalLink.href = targetUrl;
  adminPortalLink.style.display = 'inline-flex';

  let hasAdminSession = false;
  try {
    hasAdminSession = sessionStorage.getItem('royal_admin_session') === 'true';
  } catch {
    // Ignore storage errors
  }

  const labelText = isFromAdmin || hasAdminSession ? 'Back to Admin' : 'Admin Portal';
  adminPortalLink.innerHTML = '<i data-lucide="shield-check"></i> <span></span>';
  const labelSpan = adminPortalLink.querySelector('span');
  if (labelSpan) labelSpan.textContent = labelText;

  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}

async function loadMenuItemsLive({ force = false, refreshAllCounts = false } = {}) {
  const requestId = ++latestRequestId;

  if (refreshAllCounts) {
    const allResult = await fetchMenuItems('all', '', 'all');
    if (requestId !== latestRequestId) return;
    if (activeCategory === 'all' && !currentSearch && dietFilter === 'all') {
      allItemsCache = allResult.data;
      renderMenuView(allResult.data, allResult.error, force);
      return;
    }
  }

  const result = await fetchMenuItems(activeCategory, currentSearch, dietFilter);
  if (requestId !== latestRequestId) return;

  allItemsCache = result.data;
  renderMenuView(result.data, result.error, force);
}

function renderMenuView(items, errorMessage, force) {
  const allForCounts = fetchMenuItemsSync('all', '', 'all');
  const currentFingerprint = `${activeCategory}_${currentSearch}_${dietFilter}_${errorMessage || ''}_${JSON.stringify(items)}`;
  if (!force && currentFingerprint === lastRenderedFingerprint) {
    return;
  }
  lastRenderedFingerprint = currentFingerprint;

  renderCategoryBanner(categoryHeaderBanner, categoriesCache, items.length, activeCategory, dietFilter);
  renderErrorBanner(categoryHeaderBanner, errorMessage);
  renderCategoryTabs(categoryNav, categoriesCache, allForCounts, activeCategory, dietFilter);

  if (!items || items.length === 0) {
    renderEmptyState(menuGrid);
    return;
  }

  renderMenuGrid(menuGrid, items);
}

function setupRealtimeIntertabSync() {
  try {
    const bc = new BroadcastChannel('royal_menu_channel');
    bc.onmessage = (event) => {
      if (event.data && event.data.type === 'MENU_UPDATED') {
        loadMenuItemsLive({ force: true, refreshAllCounts: true });
      }
    };
  } catch {
    // BroadcastChannel unavailable
  }

  window.addEventListener('storage', (e) => {
    if (e.key === 'royal_menu_last_updated' || e.key === 'royal_menu_custom_items') {
      loadMenuItemsLive({ force: true, refreshAllCounts: true });
    }
  });

  window.addEventListener('focus', () => {
    loadMenuItemsLive({ refreshAllCounts: true });
  });

  setInterval(() => {
    if (!document.hidden) {
      loadMenuItemsLive({ refreshAllCounts: true });
    }
  }, SYNC_INTERVAL_MS);
}

function setupEventListeners() {
  categoryNav.addEventListener('click', (e) => {
    const tabBtn = e.target.closest('.category-tab');
    if (!tabBtn) return;

    const slug = tabBtn.dataset.slug;
    if (slug === 'all') {
      dietFilter = 'all';
      activeCategory = 'all';
    } else {
      activeCategory = activeCategory === slug ? 'all' : slug;
    }

    loadMenuItemsLive();
  });

  const searchClearBtn = document.getElementById('search-clear-btn');
  const searchShortcutBadge = document.getElementById('search-shortcut-badge');

  function updateSearchUIState() {
    const val = searchInput.value;
    if (searchClearBtn) {
      if (val.length > 0) {
        searchClearBtn.classList.remove('hidden');
        if (searchShortcutBadge) searchShortcutBadge.style.display = 'none';
      } else {
        searchClearBtn.classList.add('hidden');
        if (searchShortcutBadge) searchShortcutBadge.style.display = 'block';
      }
    }
  }

  searchInput.addEventListener('input', (e) => {
    updateSearchUIState();
    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = setTimeout(() => {
      currentSearch = e.target.value;
      loadMenuItemsLive();
    }, 150);
  });

  if (searchClearBtn) {
    searchClearBtn.addEventListener('click', () => {
      searchInput.value = '';
      currentSearch = '';
      updateSearchUIState();
      searchInput.focus();
      loadMenuItemsLive();
    });
  }

  menuGrid.addEventListener('click', (e) => {
    const detailBtn = e.target.closest('.btn-details');
    if (!detailBtn) return;
    const itemId = detailBtn.dataset.id;
    const item = allItemsCache.find((i) => String(i.id) === String(itemId));
    if (item) openModal(item);
  });

  if (closeModalBtn) {
    closeModalBtn.addEventListener('click', closeModal);
  }

  document.addEventListener('keydown', (e) => {
    const activeTag = document.activeElement ? document.activeElement.tagName : '';
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      searchInput.focus();
    } else if (e.key === '/' && document.activeElement !== searchInput && activeTag !== 'INPUT' && activeTag !== 'TEXTAREA') {
      e.preventDefault();
      searchInput.focus();
    } else if (e.key === 'Escape' && !isModalOpen() && document.activeElement === searchInput && searchInput.value.length > 0) {
      searchInput.value = '';
      currentSearch = '';
      updateSearchUIState();
      loadMenuItemsLive();
    }
  });
}

document.addEventListener('DOMContentLoaded', initApp);

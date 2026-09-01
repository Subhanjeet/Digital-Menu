import { fetchCategoriesSync, fetchMenuItemsSync, fetchMenuItems, backgroundSync } from './api.js';
import { openModal, closeModal } from './modal.js';
import { 
  renderCategoryTabs, 
  renderCategoryBanner, 
  renderMenuGrid, 
  renderEmptyState 
} from './renderers.js';

const categoryNav = document.getElementById('category-nav');
const categoryHeaderBanner = document.getElementById('category-header-banner');
const menuGrid = document.getElementById('menu-grid');
const searchInput = document.getElementById('search-input');
const itemModal = document.getElementById('item-modal');
const closeModalBtn = document.getElementById('close-modal-btn');
const adminPortalLink = document.getElementById('admin-portal-link');

let dietFilter = 'all';
let activeCategory = 'all';
let currentSearch = '';
let searchDebounceTimer = null;
let allItemsCache = [];

async function initApp() {
  checkAdminAccessVisibility();
  const categories = fetchCategoriesSync();
  renderCategoryTabs(categoryNav, categories, activeCategory, dietFilter);
  await loadMenuItemsLive();
  setupEventListeners();
  setupRealtimeIntertabSync();
}

function checkAdminAccessVisibility() {
  if (!adminPortalLink) return;

  const urlParams = new URLSearchParams(window.location.search);
  const isFromAdmin = urlParams.get('from') === 'admin';

  if (isFromAdmin) {
    sessionStorage.setItem('royal_admin_session', 'true');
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

  const hasAdminSession = sessionStorage.getItem('royal_admin_session') === 'true';
  const labelText = (isFromAdmin || hasAdminSession) ? 'Back to Admin' : 'Admin Portal';
  adminPortalLink.innerHTML = `<i data-lucide="shield-check"></i> <span>${labelText}</span>`;

  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}

let lastRenderedFingerprint = '';

async function loadMenuItemsLive(force = false) {
  await backgroundSync();
  const items = await fetchMenuItems(activeCategory, currentSearch, dietFilter);
  const categories = fetchCategoriesSync();
  allItemsCache = items;

  const currentFingerprint = `${activeCategory}_${currentSearch}_${dietFilter}_${JSON.stringify(items)}`;
  if (!force && currentFingerprint === lastRenderedFingerprint) {
    return;
  }
  lastRenderedFingerprint = currentFingerprint;

  renderCategoryBanner(categoryHeaderBanner, categories, items.length, activeCategory, dietFilter);
  renderCategoryTabs(categoryNav, categories, activeCategory, dietFilter);

  if (!items || items.length === 0) {
    renderEmptyState(menuGrid);
    return;
  }

  renderMenuGrid(menuGrid, items);
}

function setupRealtimeIntertabSync() {
  try {
    const bc = new BroadcastChannel('royal_menu_channel');
    bc.onmessage = async (event) => {
      if (event.data && event.data.type === 'MENU_UPDATED') {
        await loadMenuItemsLive(true);
      }
    };
  } catch (e) {}

  window.addEventListener('storage', async (e) => {
    if (e.key === 'royal_menu_last_updated' || e.key === 'royal_menu_custom_items') {
      await loadMenuItemsLive(true);
    }
  });

  window.addEventListener('focus', async () => {
    await loadMenuItemsLive(true);
  });

  setInterval(async () => {
    await loadMenuItemsLive();
  }, 1000);
}

function setupEventListeners() {
  categoryNav.addEventListener('click', (e) => {
    const tabBtn = e.target.closest('.category-tab');
    if (!tabBtn) return;

    const slug = tabBtn.dataset.slug;

    if (slug === 'all') {
      dietFilter = 'all';
      activeCategory = 'all';
    } else if (slug === 'veg') {
      dietFilter = (dietFilter === 'veg') ? 'all' : 'veg';
    } else if (slug === 'non-veg') {
      dietFilter = (dietFilter === 'non-veg') ? 'all' : 'non-veg';
    } else {
      activeCategory = (activeCategory === slug) ? 'all' : slug;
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
    }, 15);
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

  const adminPortalLink = document.getElementById('admin-portal-link');
  if (adminPortalLink) {
    adminPortalLink.addEventListener('click', (e) => {
      e.preventDefault();
      const targetUrl = window.location.port === '3000' 
        ? `${window.location.protocol}//${window.location.hostname}:3001/?from=frontend` 
        : `${window.location.origin}/admin/?from=frontend`;
      window.location.href = targetUrl;
    });
  }

  menuGrid.addEventListener('click', (e) => {
    const detailBtn = e.target.closest('.btn-details');
    if (!detailBtn) return;
    const itemId = detailBtn.dataset.id;
    const item = allItemsCache.find(i => i.id == itemId);
    if (item) openModal(item);
  });

  if (closeModalBtn) {
    closeModalBtn.addEventListener('click', closeModal);
  }

  if (itemModal) {
    itemModal.addEventListener('click', (e) => {
      if (e.target === itemModal) closeModal();
    });
  }

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      searchInput.focus();
    } else if (e.key === '/' && document.activeElement !== searchInput && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
      e.preventDefault();
      searchInput.focus();
    } else if (e.key === 'Escape') {
      if (itemModal && itemModal.classList.contains('active')) {
        closeModal();
      } else if (document.activeElement === searchInput && searchInput.value.length > 0) {
        searchInput.value = '';
        currentSearch = '';
        updateSearchUIState();
        loadMenuItemsLive();
      }
    }
  });
}

document.addEventListener('DOMContentLoaded', initApp);

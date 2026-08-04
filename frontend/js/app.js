import { fetchCategoriesSync, fetchMenuItemsSync } from './api.js';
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

let dietFilter = 'all';
let activeCategory = 'all';
let currentSearch = '';
let searchDebounceTimer = null;
let allItemsCache = [];

function initApp() {
  const categories = fetchCategoriesSync();
  renderCategoryTabs(categoryNav, categories, activeCategory, dietFilter);
  loadMenuItems();
  setupEventListeners();
}

function loadMenuItems() {
  const items = fetchMenuItemsSync(activeCategory, currentSearch, dietFilter);
  const categories = fetchCategoriesSync();
  allItemsCache = items;

  renderCategoryBanner(categoryHeaderBanner, categories, items.length, activeCategory, dietFilter);
  renderCategoryTabs(categoryNav, categories, activeCategory, dietFilter);

  if (!items || items.length === 0) {
    renderEmptyState(menuGrid);
    return;
  }

  renderMenuGrid(menuGrid, items);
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

    loadMenuItems();
  });

  searchInput.addEventListener('input', (e) => {
    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = setTimeout(() => {
      currentSearch = e.target.value;
      loadMenuItems();
    }, 15);
  });

  menuGrid.addEventListener('click', (e) => {
    const detailBtn = e.target.closest('.btn-details');
    if (!detailBtn) return;
    const itemId = parseInt(detailBtn.dataset.id, 10);
    const item = allItemsCache.find(i => i.id === itemId);
    openModal(item);
  });

  closeModalBtn.addEventListener('click', closeModal);
  itemModal.addEventListener('click', (e) => {
    if (e.target === itemModal) closeModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && itemModal.classList.contains('active')) {
      closeModal();
    }
  });
}

document.addEventListener('DOMContentLoaded', initApp);

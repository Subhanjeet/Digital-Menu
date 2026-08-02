import { fetchCategories, fetchMenuItems } from './api.js';
import { openModal, closeModal } from './modal.js';
import { FALLBACK_CATEGORIES, FALLBACK_ITEMS } from './fallbackData.js';

// DOM Elements
const categoryNav = document.getElementById('category-nav');
const menuGrid = document.getElementById('menu-grid');
const searchInput = document.getElementById('search-input');
const itemModal = document.getElementById('item-modal');
const closeModalBtn = document.getElementById('close-modal-btn');

let activeCategory = 'all';
let currentSearch = '';
let searchDebounceTimer = null;
let allItemsCache = [...FALLBACK_ITEMS];

/**
 * Boot up app with instant 0ms pre-render
 */
async function initApp() {
  renderCategoryTabs(FALLBACK_CATEGORIES);
  renderMenuGrid(FALLBACK_ITEMS);
  setupEventListeners();

  // Background fast sync
  const [categories, items] = await Promise.all([
    fetchCategories(),
    fetchMenuItems(activeCategory, currentSearch)
  ]);
  
  if (categories && categories.length > 0) renderCategoryTabs(categories);
  if (items && items.length > 0) {
    allItemsCache = items;
    renderMenuGrid(items);
  }
}

function renderCategoryTabs(categories) {
  const categoryHTML = [
    `<button class="category-tab ${activeCategory === 'all' ? 'active' : ''}" data-slug="all">
      <span>All</span>
     </button>`,
    ...categories.map(cat => `
      <button class="category-tab ${activeCategory === cat.slug ? 'active' : ''}" data-slug="${cat.slug}">
        <span>${cat.name}</span>
      </button>
    `)
  ].join('');

  categoryNav.innerHTML = categoryHTML;
}

async function loadMenuItems(showSpinner = false) {
  if (showSpinner) renderLoadingState();
  const items = await fetchMenuItems(activeCategory, currentSearch);
  allItemsCache = items;

  if (!items || items.length === 0) {
    renderEmptyState();
    return;
  }

  renderMenuGrid(items);
}

function renderMenuGrid(items) {
  menuGrid.innerHTML = items.map((item, idx) => `
    <article class="menu-card animate-fade-in" style="animation-delay: ${Math.min(idx * 5, 50)}ms;">
      <div class="card-image-wrapper">
        <img src="${item.image_url}" alt="${item.title}" class="card-image" loading="lazy" />
        ${item.is_chef_special ? `<span class="card-badge">Chef's Choice</span>` : ''}
      </div>
      <div class="card-header">
        <h3 class="card-title">${item.title}</h3>
        <span class="card-price">${item.currency}${parseFloat(item.price).toFixed(2)}</span>
      </div>
      <p class="card-description">${item.description}</p>
      <div class="card-footer">
        <div class="card-meta">
          ${item.is_spicy ? `<span class="tag-pill spicy">🌶️ Spicy</span>` : ''}
          ${item.is_vegetarian ? `<span class="tag-pill veg">🌱 Veg</span>` : ''}
          <span>★ ${item.rating}</span>
        </div>
        <button class="btn-details" data-id="${item.id}" aria-label="View details for ${item.title}">
          View Item
        </button>
      </div>
    </article>
  `).join('');
}

function renderLoadingState() {
  menuGrid.innerHTML = `
    <div class="state-container">
      <div class="spinner"></div>
      <p>Loading fresh dishes...</p>
    </div>
  `;
}

function renderEmptyState() {
  menuGrid.innerHTML = `
    <div class="state-container">
      <p style="font-size: 2rem; margin-bottom: 8px;">🍽️</p>
      <h3>No items found</h3>
      <p>Try searching for a different dish or category.</p>
    </div>
  `;
}

function setupEventListeners() {
  categoryNav.addEventListener('click', (e) => {
    const tabBtn = e.target.closest('.category-tab');
    if (!tabBtn) return;

    document.querySelectorAll('.category-tab').forEach(t => t.classList.remove('active'));
    tabBtn.classList.add('active');

    activeCategory = tabBtn.dataset.slug;
    loadMenuItems(false);
  });

  searchInput.addEventListener('input', (e) => {
    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = setTimeout(() => {
      currentSearch = e.target.value;
      loadMenuItems(false);
    }, 60);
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

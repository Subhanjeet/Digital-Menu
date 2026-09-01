/**
 * Admin Panel Controller & Event Handlers
 */

import { 
  fetchCategories, 
  fetchMenuItems, 
  createMenuItem, 
  updateMenuItem, 
  deleteMenuItem, 
  toggleItemAvailability 
} from './api.js';

let allCategories = [];
let allMenuItems = [];
let currentSearch = '';
let currentCategory = 'all';
let currentDiet = 'all';
let itemToDeleteId = null;

// DOM Elements
const totalCountEl = document.getElementById('total-count');
const activeCountEl = document.getElementById('active-count');
const specialsCountEl = document.getElementById('specials-count');
const searchInput = document.getElementById('admin-search-input');
const categoryFilter = document.getElementById('admin-category-filter');
const dietFilter = document.getElementById('admin-diet-filter');
const tableBody = document.getElementById('admin-table-body');
const emptyState = document.getElementById('admin-empty-state');
const summaryText = document.getElementById('items-summary-text');

// Modal Elements
const editorModal = document.getElementById('item-editor-modal');
const deleteModal = document.getElementById('delete-confirm-modal');
const editorForm = document.getElementById('menu-item-form');
const formTitleHeader = document.getElementById('modal-form-title');
const formCategorySelect = document.getElementById('form-category');
const toastContainer = document.getElementById('toast-container');

// Helper to determine active state cleanly
function isItemAvailable(item) {
  return item.is_available === undefined || item.is_available === null || item.is_available === 1 || item.is_available === true;
}

// Toast Notification Helper
function showToast(message, type = 'success') {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <i data-lucide="${type === 'success' ? 'check-circle' : 'alert-circle'}"></i>
    <span>${message}</span>
  `;
  toastContainer.appendChild(toast);
  if (window.lucide) window.lucide.createIcons();

  setTimeout(() => {
    toast.remove();
  }, 3500);
}

// Update Counters
function updateMetrics() {
  const total = allMenuItems.length;
  const active = allMenuItems.filter(i => isItemAvailable(i)).length;
  const specials = allMenuItems.filter(i => i.is_chef_special === 1 || i.is_chef_special === true).length;

  totalCountEl.textContent = total;
  activeCountEl.textContent = active;
  specialsCountEl.textContent = specials;
}

// Filter Logic
function getFilteredItems() {
  let items = [...allMenuItems];

  if (currentDiet === 'veg') {
    items = items.filter(i => i.is_vegetarian === 1 || i.is_vegetarian === true);
  } else if (currentDiet === 'non-veg') {
    items = items.filter(i => i.is_vegetarian === 0 || i.is_vegetarian === false);
  }

  if (currentCategory !== 'all') {
    items = items.filter(i => i.category_slug === currentCategory || i.category_id == currentCategory);
  }

  if (currentSearch.trim() !== '') {
    const term = currentSearch.trim().toLowerCase();
    items = items.filter(i => 
      i.title.toLowerCase().includes(term) || 
      (i.description && i.description.toLowerCase().includes(term))
    );
  }

  return items;
}

// Helper to format image paths
function resolveImagePath(url) {
  if (!url) return './images/default-dish.jpg';
  if (url.startsWith('data:') || url.startsWith('http://') || url.startsWith('https://')) return url;
  if (url.startsWith('/images/') || url.startsWith('images/')) {
    const cleanName = url.replace(/^\/?(admin\/)?images\//, '');
    return `./images/${cleanName}`;
  }
  return `./images/${url}`;
}

// Render Table
function renderTable() {
  const items = getFilteredItems();
  tableBody.innerHTML = '';

  summaryText.textContent = `Showing ${items.length} of ${allMenuItems.length} dishes`;

  if (items.length === 0) {
    emptyState.classList.remove('hidden');
    return;
  }
  emptyState.classList.add('hidden');

  items.forEach(item => {
    const tr = document.createElement('tr');
    const isVeg = item.is_vegetarian === 1 || item.is_vegetarian === true;
    const isSpicy = item.is_spicy === 1 || item.is_spicy === true;
    const isSpecial = item.is_chef_special === 1 || item.is_chef_special === true;
    const isAvailable = isItemAvailable(item);

    const categoryObj = allCategories.find(c => c.id == item.category_id || c.slug === item.category_slug);
    const categoryName = categoryObj ? categoryObj.name : (item.category_name || item.category_slug || 'General');
    const imagePath = resolveImagePath(item.image_url);

    tr.innerHTML = `
      <td>
        <div class="dish-cell">
          <img src="${imagePath}" alt="${item.title}" class="dish-thumb" onerror="this.src='https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=100&auto=format&fit=crop&q=80'" />
          <div class="dish-details">
            <span class="dish-title">${item.title}</span>
            <span class="dish-desc-short">${item.description || 'No description provided.'}</span>
          </div>
        </div>
      </td>
      <td><strong>${categoryName}</strong></td>
      <td><span class="price-text">₹${parseFloat(item.price).toFixed(2)}</span></td>
      <td>
        <div style="display: flex; gap: 4px; flex-wrap: wrap;">
          <span class="badge-tag ${isVeg ? 'veg' : 'non-veg'}">${isVeg ? 'Veg' : 'Non-Veg'}</span>
          ${isSpicy ? '<span class="badge-tag spicy">Spicy</span>' : ''}
          ${isSpecial ? '<span class="badge-tag special">Special</span>' : ''}
        </div>
      </td>
      <td class="status-cell" data-id="${item.id}">
        <button type="button" class="switch-btn toggle-availability ${isAvailable ? 'active' : ''}" data-id="${item.id}" aria-label="Toggle availability for ${item.title}">
          <span class="switch-track">
            <span class="switch-thumb"></span>
          </span>
        </button>
      </td>
      <td class="text-right">
        <div class="actions-cell">
          <button class="btn-icon edit-btn" data-id="${item.id}" title="Edit Dish">
            <i data-lucide="edit-3"></i>
          </button>
          <button class="btn-icon danger delete-btn" data-id="${item.id}" title="Delete Dish">
            <i data-lucide="trash-2"></i>
          </button>
        </div>
      </td>
    `;

    tableBody.appendChild(tr);
  });

  if (window.lucide) window.lucide.createIcons();
}

// Populate Category Select Dropdowns
function populateCategories() {
  categoryFilter.innerHTML = '<option value="all">All Categories</option>';
  formCategorySelect.innerHTML = '';

  allCategories.forEach(cat => {
    if (cat.slug === 'veg' || cat.slug === 'non-veg') return;
    const optFilter = document.createElement('option');
    optFilter.value = cat.slug || cat.id;
    optFilter.textContent = cat.name;
    categoryFilter.appendChild(optFilter);

    const optForm = document.createElement('option');
    optForm.value = cat.id;
    optForm.textContent = cat.name;
    formCategorySelect.appendChild(optForm);
  });
}

// Modal Form Operations
function openEditorModal(item = null) {
  editorForm.reset();
  const previewImg = document.getElementById('form-image-preview');

  if (item) {
    formTitleHeader.textContent = 'Edit Menu Dish';
    document.getElementById('form-item-id').value = item.id;
    document.getElementById('form-title').value = item.title;
    document.getElementById('form-price').value = item.price;
    document.getElementById('form-category').value = item.category_id;
    document.getElementById('form-prep-time').value = item.prep_time || '15 min';
    document.getElementById('form-calories').value = item.calories || '';
    document.getElementById('form-description').value = item.description || '';
    document.getElementById('form-image').value = item.image_url || '';
    document.getElementById('form-veg').checked = item.is_vegetarian === 1 || item.is_vegetarian === true;
    document.getElementById('form-spicy').checked = item.is_spicy === 1 || item.is_spicy === true;
    document.getElementById('form-chef-special').checked = item.is_chef_special === 1 || item.is_chef_special === true;
    document.getElementById('form-available').checked = isItemAvailable(item);
    if (previewImg) previewImg.src = resolveImagePath(item.image_url);
  } else {
    formTitleHeader.textContent = 'Add New Menu Dish';
    document.getElementById('form-item-id').value = '';
    document.getElementById('form-available').checked = true;
    document.getElementById('form-veg').checked = true;
    if (previewImg) previewImg.src = '/images/default-dish.jpg';
  }

  editorModal.removeAttribute('aria-hidden');
  editorModal.classList.add('active');
}

function closeEditorModal() {
  editorModal.setAttribute('aria-hidden', 'true');
  editorModal.classList.remove('active');
}

function closeDeleteModal() {
  deleteModal.setAttribute('aria-hidden', 'true');
  deleteModal.classList.remove('active');
  itemToDeleteId = null;
}

// Load Initial Data
async function initDashboard() {
  allCategories = await fetchCategories();
  populateCategories();

  allMenuItems = await fetchMenuItems('all', '', 'all', true);
  updateMetrics();
  renderTable();

  setInterval(async () => {
    const items = await fetchMenuItems(currentCategory, currentSearch, currentDiet, true);
    allMenuItems = items;
    updateMetrics();
  }, 1000);
}

// Event Listeners Setup
function setupEventListeners() {
  searchInput.addEventListener('input', (e) => {
    currentSearch = e.target.value;
    renderTable();
  });

  categoryFilter.addEventListener('change', (e) => {
    currentCategory = e.target.value;
    renderTable();
  });

  dietFilter.addEventListener('change', (e) => {
    currentDiet = e.target.value;
    renderTable();
  });

  document.getElementById('add-item-btn').addEventListener('click', () => openEditorModal());
  document.getElementById('close-editor-modal').addEventListener('click', closeEditorModal);
  document.getElementById('cancel-editor-btn').addEventListener('click', closeEditorModal);

  const customerViewBtn = document.getElementById('customer-view-btn');
  const brandLogoLink = document.getElementById('admin-brand-logo-link');

  function resolveCustomerUrl() {
    if (window.location.protocol === 'file:') {
      return '../frontend/index.html';
    }
    if (window.location.port === '3001') {
      return `${window.location.protocol}//${window.location.hostname}:3000/`;
    }
    if (window.location.pathname.includes('/admin')) {
      return window.location.pathname.replace(/\/admin.*/, '/');
    }
    return `${window.location.origin}/`;
  }

  const resolvedUrl = resolveCustomerUrl();
  if (customerViewBtn) {
    customerViewBtn.href = resolvedUrl;
  }
  if (brandLogoLink) {
    brandLogoLink.href = resolvedUrl;
  }

  const formImageInput = document.getElementById('form-image');
  if (formImageInput) {
    formImageInput.addEventListener('input', (e) => {
      const previewImg = document.getElementById('form-image-preview');
      if (previewImg) previewImg.src = resolveImagePath(e.target.value.trim());
    });
  }

  // Close modals on overlay backdrop click or Escape key
  editorModal.addEventListener('click', (e) => {
    if (e.target === editorModal) closeEditorModal();
  });

  deleteModal.addEventListener('click', (e) => {
    if (e.target === deleteModal) closeDeleteModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeEditorModal();
      closeDeleteModal();
    }
  });

  // Table Delegates
  tableBody.addEventListener('click', async (e) => {
    const toggleBtn = e.target.closest('.status-cell, .toggle-availability, .switch-btn');
    if (toggleBtn) {
      const id = toggleBtn.dataset.id || toggleBtn.querySelector('[data-id]')?.dataset.id;
      const item = allMenuItems.find(i => i.id == id);
      if (!item) return;

      const newStatus = isItemAvailable(item) ? 0 : 1;
      item.is_available = newStatus;
      updateMetrics();
      renderTable();

      showToast(`Updated stock status for ${item.title}.`, 'success');

      const res = await toggleItemAvailability(id, newStatus === 1);
      if (res.error) {
        showToast(res.error, 'error');
        item.is_available = newStatus === 1 ? 0 : 1;
        updateMetrics();
        renderTable();
      }
      return;
    }

    const editBtn = e.target.closest('.edit-btn');
    if (editBtn) {
      const id = editBtn.dataset.id;
      const item = allMenuItems.find(i => i.id == id);
      if (item) openEditorModal(item);
      return;
    }

    const deleteBtn = e.target.closest('.delete-btn');
    if (deleteBtn) {
      itemToDeleteId = deleteBtn.dataset.id;
      const item = allMenuItems.find(i => i.id == itemToDeleteId);
      document.getElementById('delete-item-name').textContent = item ? item.title : 'this item';
      deleteModal.removeAttribute('aria-hidden');
      deleteModal.classList.add('active');
      return;
    }
  });

  // Save Form Handler
  editorForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('form-item-id').value;

    const title = document.getElementById('form-title').value.trim();
    const priceVal = parseFloat(document.getElementById('form-price').value);

    if (!title) {
      showToast('Dish title is required.', 'error');
      return;
    }

    if (isNaN(priceVal) || priceVal < 0) {
      showToast('Please enter a valid non-negative price.', 'error');
      return;
    }

    const payload = {
      title,
      price: priceVal.toFixed(2),
      category_id: parseInt(document.getElementById('form-category').value, 10),
      prep_time: document.getElementById('form-prep-time').value.trim() || '15 min',
      calories: document.getElementById('form-calories').value ? parseInt(document.getElementById('form-calories').value, 10) : 300,
      description: document.getElementById('form-description').value.trim(),
      image_url: document.getElementById('form-image').value.trim() || 'images/default-dish.jpg',
      is_vegetarian: document.getElementById('form-veg').checked,
      is_spicy: document.getElementById('form-spicy').checked,
      is_chef_special: document.getElementById('form-chef-special').checked,
      is_available: document.getElementById('form-available').checked
    };

    let result;
    if (id) {
      result = await updateMenuItem(id, payload);
    } else {
      result = await createMenuItem(payload);
    }

    if (result.error) {
      showToast(result.error, 'error');
    } else {
      closeEditorModal();
      showToast(id ? 'Dish updated successfully!' : 'New dish added successfully!', 'success');
      allMenuItems = await fetchMenuItems('all', '', 'all', true);
      updateMetrics();
      renderTable();
    }
  });

  // Delete Confirmation Listener
  document.getElementById('cancel-delete-btn').addEventListener('click', closeDeleteModal);

  document.getElementById('confirm-delete-btn').addEventListener('click', async () => {
    if (!itemToDeleteId) return;
    const res = await deleteMenuItem(itemToDeleteId);
    closeDeleteModal();

    if (res.error) {
      showToast(res.error, 'error');
    } else {
      showToast('Dish deleted from menu.', 'success');
      allMenuItems = allMenuItems.filter(i => i.id != itemToDeleteId);
      updateMetrics();
      renderTable();
    }
  });
}

// Customer View Link Resolver
function setupCustomerViewLinks() {
  const brandLogoLink = document.getElementById('admin-brand-logo-link');
  const customerViewBtn = document.getElementById('customer-view-btn');

  let targetUrl = '/?from=admin';
  if (window.location.protocol === 'file:') {
    targetUrl = '../frontend/index.html?from=admin';
  } else if (window.location.pathname.includes('/admin/')) {
    if (window.location.pathname.endsWith('.html')) {
      targetUrl = window.location.pathname.replace(/\/admin\/index\.html.*/, '/frontend/index.html?from=admin');
    } else {
      targetUrl = '/?from=admin';
    }
  }

  if (brandLogoLink) brandLogoLink.href = targetUrl;
  if (customerViewBtn) customerViewBtn.href = targetUrl;
}

// Run Application
document.addEventListener('DOMContentLoaded', () => {
  try { sessionStorage.setItem('royal_admin_session', 'true'); } catch(e) {}
  setupCustomerViewLinks();
  setupEventListeners();
  initDashboard();
});

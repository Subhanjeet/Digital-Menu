/**
 * Admin Dashboard Controller
 * Handles table rendering, metrics calculation, live filtering, and modal editor interactions.
 */

import { 
  fetchCategories, 
  fetchMenuItems, 
  createMenuItem, 
  updateMenuItem, 
  deleteMenuItem, 
  toggleItemAvailability,
  backgroundSync 
} from './adminApiClient.js';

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

/**
 * Determine active stock state
 */
function isItemAvailable(item) {
  if (!item) return false;
  if (item.is_available === 0 || item.is_available === false || item.is_available === '0' || item.is_available === 'false') {
    return false;
  }
  return true;
}

/**
 * Toast Notification Helper
 */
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

/**
 * Update Dashboard Summary Metrics
 */
function updateMetrics() {
  const total = allMenuItems.length;
  const active = allMenuItems.filter(i => isItemAvailable(i)).length;
  const specials = allMenuItems.filter(i => i.is_chef_special === 1 || i.is_chef_special === true).length;

  totalCountEl.textContent = total;
  activeCountEl.textContent = active;
  specialsCountEl.textContent = specials;
}

/**
 * Filter Items List
 */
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

/**
 * Image Path Resolver
 */
function resolveImagePath(url) {
  if (!url) return './images/default-dish.jpg';
  if (url.startsWith('data:') || url.startsWith('http://') || url.startsWith('https://')) return url;
  if (url.startsWith('/images/') || url.startsWith('images/')) {
    const cleanName = url.replace(/^\/?(admin\/)?images\//, '');
    return `./images/${cleanName}`;
  }
  return `./images/${url}`;
}

/**
 * Render Menu Table Rows
 */
function renderTable() {
  const items = getFilteredItems();
  tableBody.innerHTML = '';

  if (items.length === 0) {
    emptyState.classList.remove('hidden');
    summaryText.textContent = `Showing 0 of ${allMenuItems.length} dishes`;
    return;
  }

  emptyState.classList.add('hidden');
  summaryText.textContent = `Showing ${items.length} of ${allMenuItems.length} dishes`;

  items.forEach(item => {
    const tr = document.createElement('tr');
    const isAvailable = isItemAvailable(item);
    const isVeg = item.is_vegetarian === 1 || item.is_vegetarian === true;
    const isSpicy = item.is_spicy === 1 || item.is_spicy === true;
    const isSpecial = item.is_chef_special === 1 || item.is_chef_special === true;
    const priceNum = typeof item.price === 'number' ? item.price : parseFloat(item.price);
    const formattedPrice = isNaN(priceNum) ? '0.00' : priceNum.toFixed(2);

    tr.innerHTML = `
      <td>
        <div class="table-dish-cell">
          <img src="${resolveImagePath(item.image_url)}" alt="${item.title}" class="dish-thumb" onerror="this.onerror=null; this.src='https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=100&auto=format&fit=crop&q=80';" />
          <div>
            <div class="dish-name-row">
              <span class="diet-icon ${isVeg ? 'veg' : 'non-veg'}">●</span>
              <span class="table-dish-name">${item.title}</span>
            </div>
            <span class="table-dish-category">${item.category_name || 'Starters'}</span>
          </div>
        </div>
      </td>
      <td>
        <span class="price-badge">₹${formattedPrice}</span>
      </td>
      <td>
        <div class="tag-badges">
          ${isVeg ? '<span class="tag-badge veg">Pure Veg</span>' : '<span class="tag-badge non-veg">Non-Veg</span>'}
          ${isSpicy ? '<span class="tag-badge spicy">Spicy</span>' : ''}
          ${isSpecial ? '<span class="tag-badge special">Chef Special</span>' : ''}
        </div>
      </td>
      <td class="status-cell" data-id="${item.id}">
        <button type="button" class="switch-btn toggle-availability ${isAvailable ? 'active' : ''}" data-id="${item.id}" aria-label="Toggle availability for ${item.title}">
          <span class="switch-track" pointer-events="none">
            <span class="switch-thumb" pointer-events="none"></span>
          </span>
          <span class="switch-text" pointer-events="none">${isAvailable ? 'Available' : 'Unavailable'}</span>
        </button>
      </td>
      <td>
        <div class="action-buttons">
          <button class="action-btn edit-btn" data-id="${item.id}" title="Edit Dish">
            <i data-lucide="edit-3"></i>
          </button>
          <button class="action-btn delete-btn" data-id="${item.id}" title="Delete Dish">
            <i data-lucide="trash-2"></i>
          </button>
        </div>
      </td>
    `;
    tableBody.appendChild(tr);
  });

  if (window.lucide) window.lucide.createIcons();
}

/**
 * Populate Category Dropdown Options
 */
function populateCategories() {
  categoryFilter.innerHTML = '<option value="all">All Categories</option>';
  formCategorySelect.innerHTML = '';

  allCategories.forEach(cat => {
    const optFilter = document.createElement('option');
    optFilter.value = cat.slug;
    optFilter.textContent = cat.name;
    categoryFilter.appendChild(optFilter);

    const optForm = document.createElement('option');
    optForm.value = cat.id;
    optForm.textContent = cat.name;
    formCategorySelect.appendChild(optForm);
  });
}

/**
 * Image Source Tab Switcher
 */
function switchImageSourceTab(source) {
  const urlBtn = document.getElementById('img-source-url-btn');
  const fileBtn = document.getElementById('img-source-file-btn');
  const urlGroup = document.getElementById('image-url-group');
  const fileGroup = document.getElementById('image-file-group');

  if (source === 'url') {
    urlBtn.classList.add('active');
    fileBtn.classList.remove('active');
    urlGroup.classList.remove('hidden');
    fileGroup.classList.add('hidden');
  } else {
    fileBtn.classList.add('active');
    urlBtn.classList.remove('active');
    fileGroup.classList.remove('hidden');
    urlGroup.classList.add('hidden');
  }
}

/**
 * Open Editor Modal Form
 */
function openEditorModal(item = null) {
  editorForm.reset();
  const previewImg = document.getElementById('form-image-preview');
  const fileInput = document.getElementById('form-image-file');
  if (fileInput) fileInput.value = '';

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

    if (item.image_url && item.image_url.startsWith('data:')) {
      switchImageSourceTab('file');
    } else {
      switchImageSourceTab('url');
    }
  } else {
    formTitleHeader.textContent = 'Add New Menu Dish';
    document.getElementById('form-item-id').value = '';
    document.getElementById('form-available').checked = true;
    document.getElementById('form-veg').checked = true;
    if (previewImg) previewImg.src = './images/default-dish.jpg';
    switchImageSourceTab('url');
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

let lastAdminFingerprint = '';

async function reloadDashboardLive(force = false) {
  await backgroundSync();
  const items = await fetchMenuItems('all', '', 'all', true);
  const fingerprint = JSON.stringify(items);
  if (!force && fingerprint === lastAdminFingerprint) return;
  lastAdminFingerprint = fingerprint;

  allMenuItems = items;
  updateMetrics();
  renderTable();
}

function setupRealtimeIntertabSync() {
  try {
    const bc = new BroadcastChannel('royal_menu_channel');
    bc.onmessage = async (event) => {
      if (event.data && event.data.type === 'MENU_UPDATED') {
        await reloadDashboardLive(true);
      }
    };
  } catch (e) {}

  window.addEventListener('storage', async (e) => {
    if (e.key === 'royal_menu_last_updated') {
      await reloadDashboardLive(true);
    }
  });

  setInterval(async () => {
    await reloadDashboardLive();
  }, 2000);
}

/**
 * Load Initial Dashboard Data
 */
async function initDashboard() {
  allCategories = await fetchCategories();
  populateCategories();

  allMenuItems = await fetchMenuItems('all', '', 'all', true);
  lastAdminFingerprint = JSON.stringify(allMenuItems);
  updateMetrics();
  renderTable();
  setupRealtimeIntertabSync();
}

/**
 * Event Listeners Registration
 */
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

  const urlTabBtn = document.getElementById('img-source-url-btn');
  const fileTabBtn = document.getElementById('img-source-file-btn');

  if (urlTabBtn) urlTabBtn.addEventListener('click', () => switchImageSourceTab('url'));
  if (fileTabBtn) fileTabBtn.addEventListener('click', () => switchImageSourceTab('file'));

  const formImageInput = document.getElementById('form-image');
  if (formImageInput) {
    formImageInput.addEventListener('input', (e) => {
      const previewImg = document.getElementById('form-image-preview');
      if (previewImg) previewImg.src = resolveImagePath(e.target.value.trim());
    });
  }

  const formFileInput = document.getElementById('form-image-file');
  if (formFileInput) {
    formFileInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) {
        if (file.size > 5 * 1024 * 1024) {
          showToast('Image file size must be less than 5MB.', 'error');
          formFileInput.value = '';
          return;
        }
        const reader = new FileReader();
        reader.onload = (event) => {
          const dataUrl = event.target.result;
          document.getElementById('form-image').value = dataUrl;
          const previewImg = document.getElementById('form-image-preview');
          if (previewImg) previewImg.src = dataUrl;
        };
        reader.readAsDataURL(file);
      }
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
      lastAdminFingerprint = JSON.stringify(allMenuItems);
      updateMetrics();
      renderTable();

      showToast(`Updated stock status for ${item.title}.`, 'success');

      const res = await toggleItemAvailability(id, newStatus === 1);
      if (res.error) {
        showToast(res.error, 'error');
        item.is_available = newStatus === 1 ? 0 : 1;
        lastAdminFingerprint = JSON.stringify(allMenuItems);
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
  document.getElementById('close-delete-modal').addEventListener('click', closeDeleteModal);

  document.getElementById('confirm-delete-btn').addEventListener('click', async () => {
    if (!itemToDeleteId) return;

    const res = await deleteMenuItem(itemToDeleteId);
    closeDeleteModal();

    if (res.error) {
      showToast(res.error, 'error');
    } else {
      showToast('Dish deleted successfully!', 'success');
      allMenuItems = await fetchMenuItems('all', '', 'all', true);
      updateMetrics();
      renderTable();
    }
  });
}

// Bootstrap Dashboard Application
document.addEventListener('DOMContentLoaded', () => {
  initDashboard();
  setupEventListeners();
});

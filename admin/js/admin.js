/**
 * Admin Panel Controller & Event Handlers
 */

import {
  fetchCategories,
  fetchMenuItems,
  fetchServerStatus,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem,
  toggleItemAvailability,
  setAdminApiKey
} from './api.js';
import {
  escapeHtml,
  isFlagTrue,
  isItemAvailable,
  resolveImagePath,
  resolveCustomerUrl,
  FALLBACK_IMAGE_URL
} from './utils.js';

const SYNC_INTERVAL_MS = 15000;

let allCategories = [];
let allMenuItems = [];
let currentSearch = '';
let currentCategory = 'all';
let currentDiet = 'all';
let itemToDeleteId = null;
let lastDataFingerprint = '';
let isSubmitting = false;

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
const saveItemBtn = document.getElementById('save-item-btn');
const confirmDeleteBtn = document.getElementById('confirm-delete-btn');
const toastContainer = document.getElementById('toast-container');

function showToast(message, type = 'success') {
  const toast = document.createElement('div');
  toast.className = `toast ${type === 'error' ? 'error' : 'success'}`;
  toast.setAttribute('role', 'status');

  const icon = document.createElement('i');
  icon.setAttribute('data-lucide', type === 'success' ? 'check-circle' : 'alert-circle');
  const text = document.createElement('span');
  text.textContent = message;

  toast.appendChild(icon);
  toast.appendChild(text);
  toastContainer.appendChild(toast);
  if (window.lucide) window.lucide.createIcons();

  setTimeout(() => {
    toast.remove();
  }, 3500);
}

function showConnectionBanner(message) {
  let banner = document.getElementById('admin-status-banner');
  if (!message) {
    if (banner) banner.remove();
    return;
  }
  if (!banner) {
    banner = document.createElement('div');
    banner.id = 'admin-status-banner';
    banner.className = 'admin-status-banner';
    banner.setAttribute('role', 'alert');
    const container = document.querySelector('.admin-container');
    if (container) container.prepend(banner);
  }
  banner.textContent = message;
}

function promptForAdminKey() {
  const entered = window.prompt('Enter your Admin API Key to authorize changes:');
  if (entered && entered.trim()) {
    setAdminApiKey(entered.trim());
    return true;
  }
  return false;
}

async function runWithAuthRetry(operation) {
  let result = await operation();
  if (result.status === 401 && promptForAdminKey()) {
    result = await operation();
  }
  return result;
}

function updateMetrics() {
  totalCountEl.textContent = allMenuItems.length;
  activeCountEl.textContent = allMenuItems.filter((i) => isItemAvailable(i)).length;
  specialsCountEl.textContent = allMenuItems.filter((i) => isFlagTrue(i.is_chef_special)).length;
}

function getFilteredItems() {
  let items = allMenuItems.slice();

  if (currentDiet === 'veg') {
    items = items.filter((i) => isFlagTrue(i.is_vegetarian));
  } else if (currentDiet === 'non-veg') {
    items = items.filter((i) => !isFlagTrue(i.is_vegetarian));
  }

  if (currentCategory !== 'all') {
    items = items.filter(
      (i) => i.category_slug === currentCategory || String(i.category_id) === String(currentCategory)
    );
  }

  if (currentSearch.trim() !== '') {
    const term = currentSearch.trim().toLowerCase();
    items = items.filter((i) =>
      i.title.toLowerCase().includes(term) ||
      (i.description && i.description.toLowerCase().includes(term))
    );
  }

  return items;
}

function renderLoadingRow() {
  emptyState.classList.add('hidden');
  tableBody.innerHTML = `
    <tr>
      <td colspan="6" class="admin-loading-cell" role="status">
        Loading menu inventory...
      </td>
    </tr>
  `;
}

function renderTable() {
  const items = getFilteredItems();
  tableBody.innerHTML = '';
  summaryText.textContent = `Showing ${items.length} of ${allMenuItems.length} dishes`;

  if (items.length === 0) {
    emptyState.classList.remove('hidden');
    return;
  }
  emptyState.classList.add('hidden');

  items.forEach((item) => {
    const tr = document.createElement('tr');
    const isVeg = isFlagTrue(item.is_vegetarian);
    const isSpicy = isFlagTrue(item.is_spicy);
    const isSpecial = isFlagTrue(item.is_chef_special);
    const isAvailable = isItemAvailable(item);

    const categoryObj = allCategories.find(
      (c) => String(c.id) === String(item.category_id) || c.slug === item.category_slug
    );
    const categoryName = categoryObj ? categoryObj.name : (item.category_name || item.category_slug || 'General');
    const safeTitle = escapeHtml(item.title);
    const safeDesc = escapeHtml(item.description || 'No description provided.');
    const safeCategory = escapeHtml(categoryName);
    const safePrice = Number.isFinite(Number(item.price)) ? Number(item.price).toFixed(2) : '0.00';
    const safeImagePath = escapeHtml(resolveImagePath(item.image_url));
    const safeId = escapeHtml(item.id);

    tr.innerHTML = `
      <td>
        <div class="dish-cell">
          <img src="${safeImagePath}" alt="${safeTitle}" class="dish-thumb" />
          <div class="dish-details">
            <span class="dish-title">${safeTitle}</span>
            <span class="dish-desc-short">${safeDesc}</span>
          </div>
        </div>
      </td>
      <td><strong>${safeCategory}</strong></td>
      <td><span class="price-text">₹${safePrice}</span></td>
      <td>
        <div style="display: flex; gap: 4px; flex-wrap: wrap;">
          <span class="badge-tag ${isVeg ? 'veg' : 'non-veg'}">${isVeg ? 'Veg' : 'Non-Veg'}</span>
          ${isSpicy ? '<span class="badge-tag spicy">Spicy</span>' : ''}
          ${isSpecial ? '<span class="badge-tag special">Special</span>' : ''}
        </div>
      </td>
      <td class="status-cell" data-id="${safeId}">
        <button type="button" class="switch-btn toggle-availability ${isAvailable ? 'active' : ''}" data-id="${safeId}" aria-label="Toggle availability for ${safeTitle}">
          <span class="switch-track">
            <span class="switch-thumb"></span>
          </span>
        </button>
      </td>
      <td class="text-right">
        <div class="actions-cell">
          <button type="button" class="btn-icon edit-btn" data-id="${safeId}" title="Edit Dish">
            <i data-lucide="edit-3"></i>
          </button>
          <button type="button" class="btn-icon danger delete-btn" data-id="${safeId}" title="Delete Dish">
            <i data-lucide="trash-2"></i>
          </button>
        </div>
      </td>
    `;

    const thumb = tr.querySelector('img.dish-thumb');
    if (thumb) {
      thumb.addEventListener('error', () => {
        thumb.src = FALLBACK_IMAGE_URL;
      }, { once: true });
    }

    tableBody.appendChild(tr);
  });

  if (window.lucide) window.lucide.createIcons();
}

function populateCategories() {
  categoryFilter.innerHTML = '<option value="all">All Categories</option>';
  formCategorySelect.innerHTML = '';

  allCategories.forEach((cat) => {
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
    document.getElementById('form-calories').value = item.calories ?? '';
    document.getElementById('form-description').value = item.description || '';
    document.getElementById('form-image').value = item.image_url || '';
    document.getElementById('form-veg').checked = isFlagTrue(item.is_vegetarian);
    document.getElementById('form-spicy').checked = isFlagTrue(item.is_spicy);
    document.getElementById('form-chef-special').checked = isFlagTrue(item.is_chef_special);
    document.getElementById('form-available').checked = isItemAvailable(item);
    if (previewImg) previewImg.src = resolveImagePath(item.image_url);
  } else {
    formTitleHeader.textContent = 'Add New Menu Dish';
    document.getElementById('form-item-id').value = '';
    document.getElementById('form-available').checked = true;
    document.getElementById('form-veg').checked = true;
    if (previewImg) previewImg.src = FALLBACK_IMAGE_URL;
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

let serverNoticeMessage = '';

async function refreshInventory({ forceRender = false } = {}) {
  const result = await fetchMenuItems('all', '', 'all', true);
  showConnectionBanner(result.error || serverNoticeMessage);

  const fingerprint = JSON.stringify(result.data);
  if (!forceRender && fingerprint === lastDataFingerprint) {
    return;
  }
  lastDataFingerprint = fingerprint;
  allMenuItems = result.data;
  updateMetrics();
  renderTable();
}

async function initDashboard() {
  renderLoadingRow();
  const [catResult, status] = await Promise.all([
    fetchCategories(),
    fetchServerStatus()
  ]);

  if (status && status.isAuthRequired && !status.isAuthConfigured) {
    serverNoticeMessage = 'Admin write endpoints are disabled until ADMIN_API_KEY is set in your backend/Vercel environment variables.';
  } else if (status && status.storage === 'memory') {
    serverNoticeMessage = 'Temporary memory mode: connect MySQL (DB_*) or Vercel KV / Upstash Redis (KV_REST_API_URL, KV_REST_API_TOKEN) so changes sync across all customers and devices.';
  } else {
    serverNoticeMessage = '';
  }

  allCategories = catResult.data;
  populateCategories();

  await refreshInventory({ forceRender: true });

  setInterval(() => {
    const isAnyModalOpen = editorModal.classList.contains('active') || deleteModal.classList.contains('active');
    if (!document.hidden && !isAnyModalOpen && !isSubmitting) {
      refreshInventory();
    }
  }, SYNC_INTERVAL_MS);
}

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

  const customerUrl = resolveCustomerUrl();
  const customerViewBtn = document.getElementById('customer-view-btn');
  const brandLogoLink = document.getElementById('admin-brand-logo-link');
  if (customerViewBtn) customerViewBtn.href = customerUrl;
  if (brandLogoLink) brandLogoLink.href = customerUrl;

  const formImageInput = document.getElementById('form-image');
  const previewImg = document.getElementById('form-image-preview');
  if (previewImg) {
    previewImg.addEventListener('error', () => {
      if (previewImg.src !== new URL(FALLBACK_IMAGE_URL, window.location.href).href) {
        previewImg.src = FALLBACK_IMAGE_URL;
      }
    });
  }
  if (formImageInput && previewImg) {
    formImageInput.addEventListener('input', (e) => {
      previewImg.src = resolveImagePath(e.target.value.trim());
    });
  }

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

  tableBody.addEventListener('click', async (e) => {
    const toggleBtn = e.target.closest('.status-cell, .toggle-availability, .switch-btn');
    if (toggleBtn) {
      const id = toggleBtn.dataset.id || toggleBtn.querySelector('[data-id]')?.dataset.id;
      const item = allMenuItems.find((i) => String(i.id) === String(id));
      if (!item) return;

      const previousStatus = isItemAvailable(item) ? 1 : 0;
      const newStatus = previousStatus === 1 ? 0 : 1;
      item.is_available = newStatus;
      updateMetrics();
      renderTable();

      const res = await runWithAuthRetry(() => toggleItemAvailability(id, newStatus === 1));
      if (res.error) {
        item.is_available = previousStatus;
        updateMetrics();
        renderTable();
        showToast(res.error, 'error');
      } else {
        lastDataFingerprint = JSON.stringify(allMenuItems);
        showToast(`Updated stock status for ${item.title}.`, 'success');
      }
      return;
    }

    const editBtn = e.target.closest('.edit-btn');
    if (editBtn) {
      const id = editBtn.dataset.id;
      const item = allMenuItems.find((i) => String(i.id) === String(id));
      if (item) openEditorModal(item);
      return;
    }

    const deleteBtn = e.target.closest('.delete-btn');
    if (deleteBtn) {
      itemToDeleteId = deleteBtn.dataset.id;
      const item = allMenuItems.find((i) => String(i.id) === String(itemToDeleteId));
      document.getElementById('delete-item-name').textContent = item ? item.title : 'this item';
      deleteModal.removeAttribute('aria-hidden');
      deleteModal.classList.add('active');
    }
  });

  editorForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const id = document.getElementById('form-item-id').value;
    const title = document.getElementById('form-title').value.trim();
    const priceVal = Number(document.getElementById('form-price').value);

    if (!title) {
      showToast('Dish title is required.', 'error');
      return;
    }
    if (!Number.isFinite(priceVal) || priceVal < 0) {
      showToast('Please enter a valid non-negative price.', 'error');
      return;
    }

    const caloriesRaw = document.getElementById('form-calories').value.trim();
    const payload = {
      title,
      price: priceVal.toFixed(2),
      category_id: parseInt(document.getElementById('form-category').value, 10),
      prep_time: document.getElementById('form-prep-time').value.trim() || '15 min',
      calories: caloriesRaw !== '' ? parseInt(caloriesRaw, 10) : 300,
      description: document.getElementById('form-description').value.trim(),
      image_url: document.getElementById('form-image').value.trim() || 'images/default-dish.jpg',
      is_vegetarian: document.getElementById('form-veg').checked,
      is_spicy: document.getElementById('form-spicy').checked,
      is_chef_special: document.getElementById('form-chef-special').checked,
      is_available: document.getElementById('form-available').checked
    };

    isSubmitting = true;
    if (saveItemBtn) saveItemBtn.disabled = true;

    try {
      const result = await runWithAuthRetry(() =>
        id ? updateMenuItem(id, payload) : createMenuItem(payload)
      );
      if (result.error) {
        showToast(result.error, 'error');
        return;
      }

      closeEditorModal();
      showToast(id ? 'Dish updated successfully!' : 'New dish added successfully!', 'success');
      await refreshInventory({ forceRender: true });
    } finally {
      isSubmitting = false;
      if (saveItemBtn) saveItemBtn.disabled = false;
    }
  });

  document.getElementById('cancel-delete-btn').addEventListener('click', closeDeleteModal);

  confirmDeleteBtn.addEventListener('click', async () => {
    if (!itemToDeleteId || isSubmitting) return;

    const targetId = itemToDeleteId;
    isSubmitting = true;
    confirmDeleteBtn.disabled = true;

    try {
      const res = await runWithAuthRetry(() => deleteMenuItem(targetId));
      closeDeleteModal();

      if (res.error) {
        showToast(res.error, 'error');
        return;
      }

      allMenuItems = allMenuItems.filter((i) => String(i.id) !== String(targetId));
      lastDataFingerprint = JSON.stringify(allMenuItems);
      updateMetrics();
      renderTable();
      showToast('Dish deleted from menu.', 'success');
    } finally {
      isSubmitting = false;
      confirmDeleteBtn.disabled = false;
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  try {
    sessionStorage.setItem('royal_admin_session', 'true');
  } catch {
    // Ignore storage errors
  }
  setupEventListeners();
  initDashboard();
});

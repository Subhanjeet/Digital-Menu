/**
 * Dish Detail Modal Controller
 * Manages dish detail popup view with full descriptions, dietary flags, and image previews.
 */

import { resolveImagePath, escapeHtml } from './menuRenderers.js';

let modalOverlay = null;

function isItemAvailable(item) {
  if (!item) return false;
  if (item.is_available === 0 || item.is_available === false || item.is_available === '0' || item.is_available === 'false') {
    return false;
  }
  return true;
}

export function openModal(item) {
  if (!modalOverlay) {
    modalOverlay = document.getElementById('dish-detail-modal');
  }

  const isVeg = item.is_vegetarian === 1 || item.is_vegetarian === true;
  const isSpicy = item.is_spicy === 1 || item.is_spicy === true;
  const isSpecial = item.is_chef_special === 1 || item.is_chef_special === true;
  const isAvailable = isItemAvailable(item);

  const priceNum = typeof item.price === 'number' ? item.price : parseFloat(item.price);
  const formattedPrice = isNaN(priceNum) ? '0.00' : priceNum.toFixed(2);

  document.getElementById('modal-dish-img').src = resolveImagePath(item.image_url);
  document.getElementById('modal-dish-title').textContent = item.title;
  document.getElementById('modal-dish-price').textContent = `₹${formattedPrice}`;
  document.getElementById('modal-dish-desc').textContent = item.description || 'Prepared fresh with premium handpicked ingredients and authentic culinary spice.';
  document.getElementById('modal-prep-time').textContent = item.prep_time || '15 min';
  document.getElementById('modal-calories').textContent = `${item.calories || 350} kcal`;

  const categoryBadge = document.getElementById('modal-category-badge');
  categoryBadge.textContent = item.category_name || 'Specialty';

  const vegBadge = document.getElementById('modal-veg-badge');
  if (isVeg) {
    vegBadge.className = 'diet-badge veg';
    vegBadge.setAttribute('title', 'Vegetarian');
  } else {
    vegBadge.className = 'diet-badge non-veg';
    vegBadge.setAttribute('title', 'Non-Vegetarian');
  }

  const flagsContainer = document.getElementById('modal-flags-container');
  flagsContainer.innerHTML = '';

  if (isSpecial) {
    flagsContainer.innerHTML += `<span class="badge badge-special"><i data-lucide="sparkles"></i> Chef Special</span>`;
  }
  if (isSpicy) {
    flagsContainer.innerHTML += `<span class="badge badge-spicy"><i data-lucide="flame"></i> Spicy</span>`;
  }
  if (!isAvailable) {
    flagsContainer.innerHTML += `<span class="badge badge-sold-out"><i data-lucide="slash"></i> Sold Out</span>`;
  }

  modalOverlay.removeAttribute('aria-hidden');
  modalOverlay.classList.add('active');
  document.body.style.overflow = 'hidden';

  if (window.lucide) window.lucide.createIcons();
}

export function closeModal() {
  if (!modalOverlay) {
    modalOverlay = document.getElementById('dish-detail-modal');
  }
  if (modalOverlay) {
    modalOverlay.setAttribute('aria-hidden', 'true');
    modalOverlay.classList.remove('active');
    document.body.style.overflow = '';
  }
}

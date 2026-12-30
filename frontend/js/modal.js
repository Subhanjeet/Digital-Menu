/**
 * Item Detail Modal View Controller
 */

import { escapeHtml, isFlagTrue, sanitizeImageUrl, FALLBACK_IMAGE_URL } from './utils.js';

const itemModal = document.getElementById('item-modal');
const modalBody = document.getElementById('modal-body');

export function openModal(item) {
  if (!item || !itemModal || !modalBody) return;

  const isVeg = isFlagTrue(item.is_vegetarian);
  const isSpicy = isFlagTrue(item.is_spicy);
  const isSpecial = isFlagTrue(item.is_chef_special);

  const safeTitle = escapeHtml(item.title);
  const safeDesc = escapeHtml(item.description || '');
  const safeCurrency = escapeHtml(item.currency || '₹');
  const safePrice = Number.isFinite(Number(item.price)) ? Number(item.price).toFixed(2) : '0.00';
  const safePrep = escapeHtml(item.prep_time || '15 min');
  const safeCalories = escapeHtml(item.calories ?? '350');
  const safeRating = escapeHtml(item.rating || '4.8');
  const safeImg = escapeHtml(sanitizeImageUrl(item.image_url));

  modalBody.innerHTML = `
    <div class="modal-video-wrapper">
      <div class="cinemagraph-food-view">
        <img src="${safeImg}" alt="${safeTitle}" class="cinemagraph-img" />
        <div class="steam-overlay"></div>
        <div class="sizzle-glow-overlay"></div>
      </div>
      <span class="video-live-tag"><i data-lucide="sparkles" class="pulse-icon"></i> Chef's Presentation</span>
    </div>
    <div class="modal-content-body">
      <div class="modal-title-row">
        <div>
          <h2 class="modal-dish-title">${safeTitle}</h2>
          <div class="modal-tags">
            <span class="tag-pill ${isVeg ? 'veg' : 'nonveg'}" title="${isVeg ? 'Vegetarian' : 'Non-Vegetarian'}">
              <i data-lucide="${isVeg ? 'leaf' : 'flame'}" style="width: 13px; height: 13px;"></i> <span>${isVeg ? 'Veg' : 'Non-Veg'}</span>
            </span>
            ${isSpicy ? '<span class="tag-pill spicy"><i data-lucide="flame" style="width: 13px; height: 13px;"></i> <span>Spicy</span></span>' : ''}
            ${isSpecial ? '<span class="tag-pill special"><i data-lucide="award" style="width: 13px; height: 13px;"></i> <span>Chef\'s Choice</span></span>' : ''}
          </div>
        </div>
        <span class="modal-dish-price">${safeCurrency}${safePrice}</span>
      </div>
      <p class="modal-dish-desc">${safeDesc}</p>
      <div class="modal-specs-grid">
        <div class="modal-spec-item">
          <span class="modal-spec-label"><i data-lucide="clock"></i> Prep</span>
          <span class="modal-spec-value">${safePrep}</span>
        </div>
        <div class="modal-spec-item">
          <span class="modal-spec-label"><i data-lucide="flame"></i> Calories</span>
          <span class="modal-spec-value">${safeCalories} kcal</span>
        </div>
        <div class="modal-spec-item">
          <span class="modal-spec-label"><i data-lucide="star"></i> Rating</span>
          <span class="modal-spec-value">${safeRating} / 5.0</span>
        </div>
      </div>
    </div>
  `;

  const modalImg = modalBody.querySelector('.cinemagraph-img');
  if (modalImg) {
    modalImg.addEventListener('error', () => {
      modalImg.src = FALLBACK_IMAGE_URL;
    }, { once: true });
  }

  itemModal.classList.add('active');
  itemModal.setAttribute('aria-hidden', 'false');

  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}

export function closeModal() {
  if (itemModal) {
    itemModal.classList.remove('active');
    itemModal.setAttribute('aria-hidden', 'true');
  }
}

export function isModalOpen() {
  return Boolean(itemModal && itemModal.classList.contains('active'));
}

if (itemModal) {
  itemModal.addEventListener('click', (e) => {
    if (e.target === itemModal) closeModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isModalOpen()) {
      closeModal();
    }
  });
}

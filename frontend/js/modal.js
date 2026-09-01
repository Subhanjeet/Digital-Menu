/**
 * Item Detail Modal View Controller with Live Sizzling Cinemagraph Presentation
 */

const itemModal = document.getElementById('item-modal');
const modalBody = document.getElementById('modal-body');

export function openModal(item) {
  if (!item) return;

  const isVeg = item.is_vegetarian === 1 || item.is_vegetarian === true;
  const isSpicy = item.is_spicy === 1 || item.is_spicy === true;
  const isSpecial = item.is_chef_special === 1 || item.is_chef_special === true;

  modalBody.innerHTML = `
    <div class="modal-video-wrapper">
      <div class="cinemagraph-food-view">
        <img src="${item.image_url}" alt="${item.title}" class="cinemagraph-img" onerror="this.src='https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&auto=format&fit=crop&q=80'" />
        <div class="steam-overlay"></div>
        <div class="sizzle-glow-overlay"></div>
      </div>
      <span class="video-live-tag"><i data-lucide="flame" class="pulse-icon"></i> ${item.title} Presentation</span>
    </div>
    <div style="display: flex; justify-content: space-between; align-items: flex-start; margin: 16px 0 10px;">
      <div>
        <h2 style="font-family: var(--font-serif); font-size: 1.45rem; color: var(--color-primary-dark); margin-bottom: 6px;">${item.title}</h2>
        <div style="display: flex; gap: 6px; flex-wrap: wrap;">
          <span class="tag-pill ${isVeg ? 'veg' : 'nonveg'}" title="${isVeg ? 'Vegetarian' : 'Non-Vegetarian'}">
            <i data-lucide="${isVeg ? 'leaf' : 'flame'}" style="width: 13px; height: 13px;"></i> <span>${isVeg ? 'Veg' : 'Non-Veg'}</span>
          </span>
          ${isSpicy ? `<span class="tag-pill nonveg" style="background:#FFEDD5; color:#C2410C; border: 1px solid #FDBA74;"><i data-lucide="flame" style="width: 13px; height: 13px;"></i> <span>Spicy</span></span>` : ''}
          ${isSpecial ? `<span class="tag-pill special" style="background:var(--color-gold-light); color:var(--color-gold); border: 1px solid var(--color-gold-border);"><i data-lucide="award" style="width: 13px; height: 13px;"></i> <span>Chef's Choice</span></span>` : ''}
        </div>
      </div>
      <span style="font-size: 1.45rem; font-weight: 800; color: #B38F24; white-space: nowrap;">${item.currency || '₹'}${parseFloat(item.price).toFixed(2)}</span>
    </div>
    <p style="color: var(--color-neutral-muted); margin-bottom: 16px; font-size: 0.92rem; line-height: 1.55;">${item.description || ''}</p>
    <div style="display: flex; gap: 14px; font-size: 0.82rem; color: var(--color-primary-dark); background: var(--color-surface-ivory); padding: 12px 16px; border-radius: 12px; border: 1px solid var(--color-gold-border); flex-wrap: wrap;">
      <div style="display: flex; align-items: center; gap: 6px;"><i data-lucide="clock" style="width: 15px; height: 15px; color: var(--color-gold);"></i> <strong>Prep:</strong> ${item.prep_time || '15 min'}</div>
      <div style="display: flex; align-items: center; gap: 6px;"><i data-lucide="flame" style="width: 15px; height: 15px; color: #DC2626;"></i> <strong>Calories:</strong> ${item.calories || '350'} kcal</div>
      <div style="display: flex; align-items: center; gap: 6px;"><i data-lucide="star" style="width: 15px; height: 15px; color: var(--color-gold); fill: var(--color-gold);"></i> <strong>Rating:</strong> ${item.rating || '4.8'} / 5.0</div>
    </div>
  `;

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

if (itemModal) {
  itemModal.addEventListener('click', (e) => {
    if (e.target === itemModal) closeModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });
}

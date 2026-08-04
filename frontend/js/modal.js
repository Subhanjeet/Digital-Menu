/**
 * Item Detail Modal View Controller with Live Sizzling Cinemagraph Presentation
 */

const itemModal = document.getElementById('item-modal');
const modalBody = document.getElementById('modal-body');

export function openModal(item) {
  if (!item) return;

  modalBody.innerHTML = `
    <div class="modal-video-wrapper">
      <div class="cinemagraph-food-view">
        <img src="${item.image_url}" alt="${item.title}" class="cinemagraph-img" />
        <div class="steam-overlay"></div>
        <div class="sizzle-glow-overlay"></div>
      </div>
      <span class="video-live-tag"><i data-lucide="flame" class="pulse-icon"></i> ${item.title} Presentation</span>
    </div>
    <div style="display: flex; justify-content: space-between; align-items: center; margin: 16px 0 10px;">
      <h2 style="font-family: var(--font-serif); font-size: 1.45rem; color: var(--color-primary-dark);">${item.title}</h2>
      <span style="font-size: 1.45rem; font-weight: 800; color: #B38F24;">${item.currency}${parseFloat(item.price).toFixed(2)}</span>
    </div>
    <p style="color: var(--color-neutral-muted); margin-bottom: 16px; font-size: 0.92rem; line-height: 1.5;">${item.description}</p>
    <div style="display: flex; gap: 14px; font-size: 0.82rem; color: var(--color-primary-dark); background: var(--color-surface-ivory); padding: 12px 16px; border-radius: 12px; border: 1px solid var(--color-gold-border);">
      <div style="display: flex; align-items: center; gap: 6px;"><i data-lucide="clock" style="width: 15px; height: 15px; color: var(--color-gold);"></i> <strong>Prep:</strong> ${item.prep_time}</div>
      <div style="display: flex; align-items: center; gap: 6px;"><i data-lucide="flame" style="width: 15px; height: 15px; color: #DC2626;"></i> <strong>Calories:</strong> ${item.calories || 'N/A'} kcal</div>
      <div style="display: flex; align-items: center; gap: 6px;"><i data-lucide="star" style="width: 15px; height: 15px; color: var(--color-gold); fill: var(--color-gold);"></i> <strong>Rating:</strong> ${item.rating}</div>
    </div>
  `;

  itemModal.classList.add('active');
  itemModal.setAttribute('aria-hidden', 'false');

  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}

export function closeModal() {
  itemModal.classList.remove('active');
  itemModal.setAttribute('aria-hidden', 'true');
}

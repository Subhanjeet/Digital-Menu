/**
 * Item Detail Modal View Controller
 */

const itemModal = document.getElementById('item-modal');
const modalBody = document.getElementById('modal-body');

export function openModal(item) {
  if (!item) return;

  modalBody.innerHTML = `
    <div class="card-image-wrapper" style="height: 220px;">
      <img src="${item.image_url}" alt="${item.title}" class="card-image" />
    </div>
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
      <h2 style="font-size: 1.5rem; color: var(--color-primary);">${item.title}</h2>
      <span style="font-size: 1.5rem; font-weight: 700; color: var(--color-accent);">${item.currency}${parseFloat(item.price).toFixed(2)}</span>
    </div>
    <p style="color: var(--color-neutral-muted); margin-bottom: 16px; font-size: 0.95rem;">${item.description}</p>
    <div style="display: flex; gap: 12px; font-size: 0.875rem; color: var(--color-neutral-dark); background: var(--color-bg-main); padding: 12px; border-radius: 8px;">
      <div>⏱️ <strong>Prep:</strong> ${item.prep_time}</div>
      <div>🔥 <strong>Calories:</strong> ${item.calories || 'N/A'} kcal</div>
      <div>⭐ <strong>Rating:</strong> ${item.rating}/5.0</div>
    </div>
  `;

  itemModal.classList.add('active');
  itemModal.setAttribute('aria-hidden', 'false');
}

export function closeModal() {
  itemModal.classList.remove('active');
  itemModal.setAttribute('aria-hidden', 'true');
}

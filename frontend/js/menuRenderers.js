/**
 * Menu UI Renderers
 * Pure UI components for rendering dish cards, category buttons, dietary badges, and empty states.
 */

import { fetchMenuItemsSync } from './customerApiClient.js';

export function resolveImagePath(url) {
  if (!url) return './images/default-dish.jpg';
  if (url.startsWith('data:') || url.startsWith('http://') || url.startsWith('https://')) return url;
  if (url.startsWith('/images/') || url.startsWith('images/')) {
    const cleanName = url.replace(/^\/?(admin\/)?images\//, '');
    return `./images/${cleanName}`;
  }
  return `./images/${url}`;
}

export function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function isItemAvailable(item) {
  if (!item) return false;
  if (item.is_available === 0 || item.is_available === false || item.is_available === '0' || item.is_available === 'false') {
    return false;
  }
  return true;
}

export function renderMenuItemCard(item) {
  const isVeg = item.is_vegetarian === 1 || item.is_vegetarian === true;
  const isSpicy = item.is_spicy === 1 || item.is_spicy === true;
  const isSpecial = item.is_chef_special === 1 || item.is_chef_special === true;
  const isAvailable = isItemAvailable(item);

  const priceNum = typeof item.price === 'number' ? item.price : parseFloat(item.price);
  const formattedPrice = isNaN(priceNum) ? '0.00' : priceNum.toFixed(2);

  let badgesHtml = '';
  if (isSpecial) {
    badgesHtml += `<span class="badge badge-special"><i data-lucide="sparkles"></i> Chef Special</span>`;
  }
  if (isSpicy) {
    badgesHtml += `<span class="badge badge-spicy"><i data-lucide="flame"></i> Spicy</span>`;
  }
  if (!isAvailable) {
    badgesHtml += `<span class="badge badge-sold-out"><i data-lucide="slash"></i> Sold Out</span>`;
  }

  const cardHtml = `
    <article class="menu-card ${!isAvailable ? 'out-of-stock' : ''}" data-id="${item.id}" role="button" tabindex="0" aria-label="View details for ${escapeHtml(item.title)}">
      <div class="card-image-wrapper">
        <img 
          src="${resolveImagePath(item.image_url)}" 
          alt="${escapeHtml(item.title)}" 
          class="card-image"
          loading="lazy"
          onerror="this.onerror=null; this.src='https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&auto=format&fit=crop&q=80';"
        />
        <div class="card-badges">
          ${badgesHtml}
        </div>
      </div>
      
      <div class="card-content">
        <div class="card-header">
          <div class="dish-title-row">
            <span class="diet-badge ${isVeg ? 'veg' : 'non-veg'}" title="${isVeg ? 'Vegetarian' : 'Non-Vegetarian'}">
              <span class="diet-dot"></span>
            </span>
            <h3 class="dish-title">${escapeHtml(item.title)}</h3>
          </div>
          <div class="dish-price">
            <span class="currency">₹</span><span class="amount">${formattedPrice}</span>
          </div>
        </div>

        <p class="dish-description">${escapeHtml(item.description || 'Prepared fresh with premium handpicked ingredients and authentic culinary spice.')}</p>

        <div class="card-meta">
          <div class="meta-item prep-time">
            <i data-lucide="clock"></i>
            <span>${escapeHtml(item.prep_time || '15 min')}</span>
          </div>
          <div class="meta-item calories">
            <i data-lucide="flame"></i>
            <span>${item.calories || 350} kcal</span>
          </div>
        </div>
      </div>
    </article>
  `;

  return cardHtml;
}

export function renderCategoryNav(categories, currentCategory, onSelect) {
  const container = document.getElementById('category-nav-list');
  if (!container) return;

  const allItems = fetchMenuItemsSync('all', '', 'all');

  container.innerHTML = '';

  const allBtn = document.createElement('button');
  allBtn.className = `category-pill ${currentCategory === 'all' ? 'active' : ''}`;
  allBtn.setAttribute('data-category', 'all');
  allBtn.innerHTML = `
    <span class="pill-name">All Dishes</span>
    <span class="pill-count">${allItems.length}</span>
  `;
  allBtn.addEventListener('click', () => onSelect('all'));
  container.appendChild(allBtn);

  categories.forEach(cat => {
    const count = allItems.filter(i => i.category_slug === cat.slug || i.category_id == cat.id).length;
    const btn = document.createElement('button');
    btn.className = `category-pill ${currentCategory === cat.slug ? 'active' : ''}`;
    btn.setAttribute('data-category', cat.slug);
    btn.innerHTML = `
      <span class="pill-name">${escapeHtml(cat.name)}</span>
      <span class="pill-count">${count}</span>
    `;
    btn.addEventListener('click', () => onSelect(cat.slug));
    container.appendChild(btn);
  });
}

export function renderEmptyState(container, term = '') {
  container.innerHTML = `
    <div class="empty-state">
      <div class="empty-icon-wrapper">
        <i data-lucide="utensils-crossed" class="empty-icon"></i>
      </div>
      <h3>No Culinary Dishes Found</h3>
      <p>${term ? `We couldn't find any dishes matching "${escapeHtml(term)}". Try searching for another ingredient or filter.` : 'No dishes are available under this category right now.'}</p>
    </div>
  `;
  if (window.lucide) window.lucide.createIcons();
}

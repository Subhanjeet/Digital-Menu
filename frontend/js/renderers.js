/**
 * UI Renderer Helpers for Category Banner, Tabs, Grid & States
 */

import { escapeHtml, isFlagTrue, sanitizeImageUrl, FALLBACK_IMAGE_URL } from './utils.js';

export function refreshLucideIcons() {
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}

export function renderCategoryTabs(categoryNav, categories, allItems, activeCategory, dietFilter) {
  if (!categoryNav) return;
  const totalCount = allItems.length;
  const isAllActive = dietFilter === 'all' && activeCategory === 'all';

  categoryNav.innerHTML = [
    `<button type="button" class="category-tab ${isAllActive ? 'active' : ''}" data-slug="all">
      <i data-lucide="layout-grid"></i>
      <span>All</span>
      <span class="tab-count-pill">${totalCount}</span>
    </button>`,
    ...categories
      .filter((c) => c.slug !== 'veg' && c.slug !== 'non-veg')
      .map((cat) => {
        const catCount = allItems.filter(
          (i) => i.category_slug === cat.slug || String(i.category_id) === String(cat.id)
        ).length;
        const isActive = activeCategory === cat.slug;
        const safeSlug = escapeHtml(cat.slug);
        const safeIcon = escapeHtml(cat.icon || 'utensils');
        const safeName = escapeHtml(cat.name);

        return `
          <button type="button" class="category-tab ${isActive ? 'active' : ''}" data-slug="${safeSlug}">
            <i data-lucide="${safeIcon}"></i>
            <span>${safeName}</span>
            <span class="tab-count-pill">${catCount}</span>
          </button>
        `;
      })
  ].join('');

  refreshLucideIcons();
}

export function renderCategoryBanner(categoryHeaderBanner, categories, count, activeCategory, dietFilter) {
  if (!categoryHeaderBanner) return;

  let titleText = 'Royal Menu';
  let descText = 'Explore our complete collection of authentic Indian royal delicacies.';
  let iconSlug = 'layout-grid';

  if (dietFilter !== 'all' || activeCategory !== 'all') {
    const parts = [];
    if (dietFilter === 'veg') parts.push('Pure Veg');
    if (dietFilter === 'non-veg') parts.push('Non-Veg');

    if (activeCategory !== 'all') {
      const catObj = categories.find((c) => c.slug === activeCategory);
      if (catObj) {
        parts.push(catObj.name);
        iconSlug = catObj.icon || 'utensils';
      }
    }
    titleText = parts.join(' • ');
    descText = `Showing ${count} items filtered for ${titleText}.`;
  }

  categoryHeaderBanner.innerHTML = `
    <div class="category-banner-card">
      <h2 class="category-banner-title">
        <i data-lucide="${escapeHtml(iconSlug)}" class="cat-banner-icon"></i>
        <span>${escapeHtml(titleText)}</span>
        <span class="cat-count-badge">${count} Items</span>
      </h2>
      <p class="category-banner-desc">${escapeHtml(descText)}</p>
    </div>
  `;
  refreshLucideIcons();
}

export function renderMenuGrid(menuGrid, items) {
  if (!menuGrid) return;
  if (!items || items.length === 0) {
    renderEmptyState(menuGrid);
    return;
  }

  menuGrid.innerHTML = items.map((item) => {
    const safeTitle = escapeHtml(item.title);
    const safeDesc = escapeHtml(item.description || '');
    const safeCurrency = escapeHtml(item.currency || '₹');
    const safePrice = Number.isFinite(Number(item.price)) ? Number(item.price).toFixed(2) : '0.00';
    const safeRating = escapeHtml(item.rating || '4.8');
    const safeImg = escapeHtml(sanitizeImageUrl(item.image_url));
    const safeId = escapeHtml(item.id);
    const isVeg = isFlagTrue(item.is_vegetarian);
    const isChefSpecial = isFlagTrue(item.is_chef_special);

    return `
      <article class="menu-card animate-fade-in">
        <div class="card-image-wrapper">
          <img src="${safeImg}" alt="${safeTitle}" class="card-image" loading="lazy" decoding="async" data-fallback="${FALLBACK_IMAGE_URL}" />
          ${isChefSpecial ? '<span class="card-badge"><i data-lucide="award"></i> Chef\'s Choice</span>' : ''}
        </div>
        <div class="card-body">
          <div class="card-header">
            <h3 class="card-title">${safeTitle}</h3>
            <span class="card-price">${safeCurrency}${safePrice}</span>
          </div>
          <p class="card-description">${safeDesc}</p>
          <div class="card-footer">
            <div class="card-meta">
              ${isVeg
                ? '<span class="tag-pill veg" title="Vegetarian"><i data-lucide="leaf" style="width: 14px; height: 14px;"></i> <span>Veg</span></span>'
                : '<span class="tag-pill nonveg" title="Non-Vegetarian"><i data-lucide="flame" style="width: 14px; height: 14px;"></i> <span>Non-Veg</span></span>'}
              <span class="rating-span"><i data-lucide="star" class="icon-star"></i> ${safeRating}</span>
            </div>
            <button type="button" class="btn-details" data-id="${safeId}" aria-label="View details for ${safeTitle}">
              <span>View</span> <i data-lucide="chevron-right"></i>
            </button>
          </div>
        </div>
      </article>
    `;
  }).join('');

  menuGrid.querySelectorAll('img.card-image').forEach((img) => {
    img.addEventListener('error', () => {
      if (img.dataset.fallbackApplied) return;
      img.dataset.fallbackApplied = 'true';
      img.src = img.dataset.fallback || FALLBACK_IMAGE_URL;
    }, { once: true });
  });

  refreshLucideIcons();
}

export function renderLoadingState(menuGrid) {
  if (!menuGrid) return;
  menuGrid.innerHTML = `
    <div class="state-container" role="status">
      <i data-lucide="loader-circle" class="state-icon spin"></i>
      <h3>Loading menu...</h3>
      <p>Preparing our fresh dishes for you.</p>
    </div>
  `;
  refreshLucideIcons();
}

export function renderEmptyState(menuGrid) {
  if (!menuGrid) return;
  menuGrid.innerHTML = `
    <div class="state-container">
      <i data-lucide="utensils-crossed" class="state-icon"></i>
      <h3>No items found</h3>
      <p>Try clearing filters or searching for a different dish.</p>
    </div>
  `;
  refreshLucideIcons();
}

export function renderErrorBanner(container, message) {
  if (!container) return;
  const existing = container.querySelector('.status-notice');
  if (existing) existing.remove();
  if (!message) return;

  const notice = document.createElement('div');
  notice.className = 'status-notice';
  notice.setAttribute('role', 'status');
  notice.textContent = message;
  container.appendChild(notice);
}

/**
 * UI Renderer Helper Modules for Category Banner, Category Tabs & Menu Cards Grid
 */

import { FALLBACK_ITEMS } from './fallbackData.js';

export function refreshLucideIcons() {
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}

export function renderCategoryTabs(categoryNav, categories, activeCategory, dietFilter) {
  const totalCount = FALLBACK_ITEMS.length;
  const isAllActive = (dietFilter === 'all' && activeCategory === 'all');

  categoryNav.innerHTML = [
    `<button class="category-tab ${isAllActive ? 'active' : ''}" data-slug="all">
      <i data-lucide="layout-grid"></i>
      <span>All</span>
      <span class="tab-count-pill">${totalCount}</span>
     </button>`,
    ...categories.map(cat => {
      let catCount = 0;
      let isActive = false;

      if (cat.slug === 'veg') {
        catCount = FALLBACK_ITEMS.filter(i => i.is_vegetarian === 1).length;
        isActive = (dietFilter === 'veg');
      } else if (cat.slug === 'non-veg') {
        catCount = FALLBACK_ITEMS.filter(i => i.is_vegetarian === 0).length;
        isActive = (dietFilter === 'non-veg');
      } else {
        catCount = FALLBACK_ITEMS.filter(i => i.category_slug === cat.slug).length;
        isActive = (activeCategory === cat.slug);
      }

      return `
        <button class="category-tab ${isActive ? 'active' : ''}" data-slug="${cat.slug}">
          <i data-lucide="${cat.icon || 'utensils'}"></i>
          <span>${cat.name}</span>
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
  let descText = 'Explore our complete collection of 50 authentic Indian royal delicacies.';
  let iconSlug = 'layout-grid';

  if (dietFilter !== 'all' || activeCategory !== 'all') {
    const parts = [];
    if (dietFilter === 'veg') parts.push('Pure Veg');
    if (dietFilter === 'non-veg') parts.push('Non-Veg');

    if (activeCategory !== 'all') {
      const catObj = categories.find(c => c.slug === activeCategory);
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
        <i data-lucide="${iconSlug}" class="cat-banner-icon"></i>
        <span>${titleText}</span>
        <span class="cat-count-badge">${count} Items</span>
      </h2>
      <p class="category-banner-desc">${descText}</p>
    </div>
  `;
  refreshLucideIcons();
}

export function renderMenuGrid(menuGrid, items) {
  menuGrid.innerHTML = items.map(item => `
    <article class="menu-card animate-fade-in">
      <div class="card-image-wrapper">
        <img src="${item.image_url}" alt="${item.title}" class="card-image" loading="lazy" decoding="async" />
        ${item.is_chef_special ? `<span class="card-badge"><i data-lucide="award"></i> Chef's Choice</span>` : ''}
      </div>
      <div class="card-header">
        <h3 class="card-title">${item.title}</h3>
        <span class="card-price">${item.currency}${parseFloat(item.price).toFixed(2)}</span>
      </div>
      <p class="card-description">${item.description}</p>
      <div class="card-footer">
        <div class="card-meta">
          ${item.is_vegetarian 
            ? `<span class="tag-pill veg" title="Vegetarian"><img src="./icons/veg.svg" alt="Veg" width="20" height="20" /> <span>Veg</span></span>` 
            : `<span class="tag-pill nonveg" title="Non-Vegetarian"><img src="./icons/non-veg.svg" alt="Non Veg" width="20" height="20" /> <span>Non-Veg</span></span>`}
          <span class="rating-span"><i data-lucide="star" class="icon-star"></i> ${item.rating}</span>
        </div>
        <button class="btn-details" data-id="${item.id}" aria-label="View details for ${item.title}">
          <span>View</span> <i data-lucide="chevron-right"></i>
        </button>
      </div>
    </article>
  `).join('');

  refreshLucideIcons();
}

export function renderEmptyState(menuGrid) {
  menuGrid.innerHTML = `
    <div class="state-container">
      <i data-lucide="utensils-crossed" style="width: 48px; height: 48px; margin-bottom: 12px; color: var(--color-gold);"></i>
      <h3>No items found</h3>
      <p>Try clearing filters or searching for a different dish.</p>
    </div>
  `;
  refreshLucideIcons();
}

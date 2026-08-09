/**
 * UI Renderer Helper Modules for Category Banner, Category Tabs & Menu Cards Grid
 */

import { fetchMenuItemsSync } from './api.js';

export function refreshLucideIcons() {
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}

export function renderCategoryTabs(categoryNav, categories, activeCategory, dietFilter) {
  const liveItems = fetchMenuItemsSync('all', '', 'all');
  const totalCount = liveItems.length;
  const isAllActive = (dietFilter === 'all' && activeCategory === 'all');

  categoryNav.innerHTML = [
    `<button class="category-tab ${isAllActive ? 'active' : ''}" data-slug="all">
      <i data-lucide="layout-grid"></i>
      <span>All</span>
      <span class="tab-count-pill">${totalCount}</span>
     </button>`,
    ...categories.filter(c => c.slug !== 'veg' && c.slug !== 'non-veg').map(cat => {
      const catCount = liveItems.filter(i => i.category_slug === cat.slug || i.category_id == cat.id).length;
      const isActive = (activeCategory === cat.slug);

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
  let descText = 'Explore our complete collection of authentic Indian royal delicacies.';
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
  if (items.length === 0) {
    renderEmptyState(menuGrid);
    return;
  }

  menuGrid.innerHTML = items.map(item => `
    <article class="menu-card animate-fade-in">
      <div class="card-image-wrapper">
        <img src="${item.image_url}" alt="${item.title}" class="card-image" loading="lazy" decoding="async" onerror="this.src='https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&auto=format&fit=crop&q=80'" />
        ${item.is_chef_special ? `<span class="card-badge"><i data-lucide="award"></i> Chef's Choice</span>` : ''}
      </div>
      <div class="card-header">
        <h3 class="card-title">${item.title}</h3>
        <span class="card-price">${item.currency || '₹'}${parseFloat(item.price).toFixed(2)}</span>
      </div>
      <p class="card-description">${item.description || ''}</p>
      <div class="card-footer">
        <div class="card-meta">
          ${(item.is_vegetarian === 1 || item.is_vegetarian === true)
            ? `<span class="tag-pill veg" title="Vegetarian"><i data-lucide="leaf" style="width: 14px; height: 14px;"></i> <span>Veg</span></span>` 
            : `<span class="tag-pill nonveg" title="Non-Vegetarian"><i data-lucide="flame" style="width: 14px; height: 14px;"></i> <span>Non-Veg</span></span>`}
          <span class="rating-span"><i data-lucide="star" class="icon-star"></i> ${item.rating || '4.8'}</span>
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

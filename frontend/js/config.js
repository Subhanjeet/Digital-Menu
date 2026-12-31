/**
 * Runtime deployment configuration for Customer Menu.
 * Override values via <meta> tags in index.html or window.__MENU_CONFIG__.
 */

export const DEFAULT_ADMIN_URL = 'https://subhanjeet-admin-digital-menu.vercel.app/';

function readMetaContent(name) {
  if (typeof document === 'undefined') return '';
  const el = document.querySelector(`meta[name="${name}"]`);
  return el ? el.getAttribute('content')?.trim() || '' : '';
}

function readWindowConfig(key) {
  if (typeof window === 'undefined' || !window.__MENU_CONFIG__) return '';
  const value = window.__MENU_CONFIG__[key];
  return typeof value === 'string' ? value.trim() : '';
}

export function getApiBaseOverride() {
  return readWindowConfig('apiBaseUrl') || readMetaContent('api-base-url');
}

export function getAdminUrlOverride() {
  return readWindowConfig('adminUrl') || readMetaContent('admin-url');
}

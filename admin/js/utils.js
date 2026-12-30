/**
 * Admin Shared HTML Escaping, Flag & URL Helpers
 */

export const FALLBACK_IMAGE_URL = './images/default-dish.jpg';

const HTML_ESCAPE_MAP = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
};

export function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch]);
}

export function isFlagTrue(value) {
  return value === 1 || value === true || value === '1' || value === 'true';
}

export function isItemAvailable(item) {
  if (!item || item.is_available === undefined || item.is_available === null) {
    return true;
  }
  return isFlagTrue(item.is_available);
}

export function resolveImagePath(url) {
  if (typeof url !== 'string') return FALLBACK_IMAGE_URL;
  const trimmed = url.trim();
  if (!trimmed) return FALLBACK_IMAGE_URL;
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  if (trimmed.startsWith('//')) return FALLBACK_IMAGE_URL;
  if (/^\/?(admin\/)?images\/[a-zA-Z0-9._\-/]+$/.test(trimmed)) {
    const cleanName = trimmed.replace(/^\/?(admin\/)?images\//, '');
    return `./images/${cleanName}`;
  }
  if (/^[a-zA-Z0-9._\-/]+$/.test(trimmed)) {
    return `./images/${trimmed}`;
  }
  return FALLBACK_IMAGE_URL;
}

export function resolveApiBaseUrl() {
  if (typeof window === 'undefined' || !window.location) {
    return 'http://localhost:5000/api';
  }
  const { protocol, hostname, port, origin } = window.location;
  if (protocol === 'http:' || protocol === 'https:') {
    if (port === '3000' || port === '3001') {
      return `${protocol}//${hostname}:5000/api`;
    }
    return `${origin}/api`;
  }
  return 'http://localhost:5000/api';
}

/**
 * Shared HTML escaping and URL sanitization helpers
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

export function sanitizeImageUrl(url, fallback = FALLBACK_IMAGE_URL) {
  if (typeof url !== 'string') return fallback;
  const trimmed = url.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  if (trimmed.startsWith('//')) return fallback;
  if (/^[./a-zA-Z0-9_\-]+$/.test(trimmed)) {
    return trimmed;
  }
  return fallback;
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

/**
 * Admin Shared HTML Escaping, Flag & URL Resolution Helpers
 */

import { DEFAULT_CUSTOMER_URL, getApiBaseOverride, getCustomerUrlOverride } from './config.js';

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

function stripTrailingSlash(url) {
  return url.replace(/\/+$/, '');
}

function appendFromParam(baseUrl, fromValue) {
  const separator = baseUrl.includes('?') ? '&' : '?';
  return `${baseUrl}${separator}from=${fromValue}`;
}

export function resolveApiBaseUrl() {
  const override = getApiBaseOverride();
  if (override) return stripTrailingSlash(override);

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

export function resolveCustomerUrl() {
  const override = getCustomerUrlOverride();
  if (override) return appendFromParam(override, 'admin');

  if (typeof window === 'undefined' || !window.location) {
    return '/?from=admin';
  }

  const { protocol, hostname, port, pathname } = window.location;
  if (protocol === 'file:') {
    return '../frontend/index.html?from=admin';
  }
  if (port === '3001') {
    return `${protocol}//${hostname}:3000/?from=admin`;
  }
  if (port === '5000' || pathname.startsWith('/admin')) {
    return `${pathname.replace(/\/admin.*/, '/') || '/'}?from=admin`;
  }
  return appendFromParam(DEFAULT_CUSTOMER_URL, 'admin');
}

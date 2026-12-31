/**
 * Shared HTML escaping and URL resolution helpers
 */

import { DEFAULT_ADMIN_URL, getAdminUrlOverride, getApiBaseOverride } from './config.js';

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

export function resolveAdminUrl() {
  const override = getAdminUrlOverride();
  if (override) return appendFromParam(override, 'frontend');

  if (typeof window === 'undefined' || !window.location) {
    return '/admin/?from=frontend';
  }

  const { protocol, hostname, port, pathname } = window.location;
  if (protocol === 'file:') {
    return '../admin/index.html?from=frontend';
  }
  if (port === '3000') {
    return `${protocol}//${hostname}:3001/?from=frontend`;
  }
  if (pathname.includes('/frontend/')) {
    return pathname.replace(/\/frontend\/.*/, '/admin/index.html?from=frontend');
  }
  return '/admin/?from=frontend';
}

export async function resolveAdminUrlWithFallback() {
  const override = getAdminUrlOverride();
  const initialUrl = resolveAdminUrl();
  if (override || typeof window === 'undefined' || typeof fetch !== 'function') {
    return initialUrl;
  }

  const { protocol, hostname } = window.location;
  const isLocalHost = hostname === 'localhost' || hostname === '127.0.0.1';
  if ((protocol !== 'http:' && protocol !== 'https:') || isLocalHost || !initialUrl.startsWith('/admin/')) {
    return initialUrl;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2000);
  try {
    const res = await fetch('/admin/', { method: 'HEAD', signal: controller.signal });
    if (res.ok) return initialUrl;
  } catch {
    // Same-origin /admin/ unavailable — fall back to standalone Vercel admin app
  } finally {
    clearTimeout(timer);
  }
  return appendFromParam(DEFAULT_ADMIN_URL, 'frontend');
}

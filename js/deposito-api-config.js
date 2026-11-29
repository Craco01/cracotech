'use strict';

const DEPOSITO_PREVIEW_ONLY = ['127.0.0.1', 'localhost'].includes(window.location.hostname) &&
  window.location.port === '5500';
const DEPOSITO_API_BASE_URL = DEPOSITO_PREVIEW_ONLY
  ? `${window.location.origin}/api/deposito`
  : 'https://api.cracotech.com/api/deposito';
const DEPOSITO_AUTH_TOKEN_KEY = 'deposito_token';
const DEPOSITO_AUTH_NAME_KEY = 'deposito_nombre';
const DEPOSITO_AUTH_ROLE_KEY = 'deposito_rol';

function depositoApiUrl(path) {
  const normalized = String(path || '').trim();
  if (/^https?:\/\//i.test(normalized)) return normalized;
  const apiPath = normalized.startsWith('/api/deposito')
    ? normalized.slice('/api/deposito'.length)
    : normalized;
  return `${DEPOSITO_API_BASE_URL}${apiPath.startsWith('/') ? '' : '/'}${apiPath}`;
}

function cerrarSesionDeposito() {
  sessionStorage.removeItem(DEPOSITO_AUTH_TOKEN_KEY);
  sessionStorage.removeItem(DEPOSITO_AUTH_NAME_KEY);
  sessionStorage.removeItem(DEPOSITO_AUTH_ROLE_KEY);
}

async function API_FETCH(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  const token = sessionStorage.getItem(DEPOSITO_AUTH_TOKEN_KEY);
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(depositoApiUrl(path), { ...options, headers });
  if (response.status === 401 && token && !String(path).includes('/auth/login')) {
    cerrarSesionDeposito();
    document.dispatchEvent(new Event('deposito:session-expirada'));
  }
  return response;
}

const API_JSON_HEADERS = { 'Content-Type': 'application/json' };
window.DEPOSITO_PREVIEW_ONLY = DEPOSITO_PREVIEW_ONLY;

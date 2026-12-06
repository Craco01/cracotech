'use strict';

const depositoLocalHost = ['127.0.0.1', 'localhost'].includes(window.location.hostname);
const DEPOSITO_PREVIEW_ONLY = window.DEPOSITO_PREVIEW_ONLY === true;
const DEPOSITO_API_BASE_URL = window.DEPOSITO_API_BASE_URL ||
  (depositoLocalHost
    ? 'http://127.0.0.1:3000/api/deposito'
    : 'https://api.cracotech.com/api/deposito');
const DEPOSITO_READ_ONLY = window.DEPOSITO_READ_ONLY === true;
const DEPOSITO_AUTH_TOKEN_KEY = 'deposito_token';
const DEPOSITO_AUTH_USERNAME_KEY = 'deposito_username';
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
  sessionStorage.removeItem(DEPOSITO_AUTH_USERNAME_KEY);
  sessionStorage.removeItem('deposito_nombre');
  sessionStorage.removeItem(DEPOSITO_AUTH_ROLE_KEY);
}

async function API_FETCH(path, options = {}) {
  const method = String(options.method || 'GET').toUpperCase();
  const requestPath = String(path || '').split('?')[0]
    .replace(/^https?:\/\/[^/]+/i, '');
  const apiPath = requestPath.replace(/^\/api\/deposito(?=\/|$)/, '');
  const isLoginRequest = apiPath === '/auth/login';
  const isWriteAccessControl = method === 'PATCH' &&
    /^\/depositos\/[1-9]\d*\/escritura$/.test(apiPath);
  const isDepositoCreation = method === 'POST' && apiPath === '/depositos';
  const isInventoryLoadWrite = method === 'POST' && (
    apiPath === '/inventario/cargas' ||
    apiPath === '/inventario/bulk' ||
    /^\/inventario\/cargas\/[1-9]\d*\/(?:activar|fallar)$/.test(apiPath)
  );
  const isInventoryWrite = (method === 'PUT' || method === 'DELETE') &&
    /^\/inventario\/[^/]+$/.test(apiPath);
  const isInventoryAdditional = method === 'POST' && apiPath === '/inventario/adicional';
  const isFreeInventoryWrite = (method === 'POST' || method === 'PUT') && (
    /^\/inventario-libre(?:\/[^/]+)?$/.test(apiPath) ||
    /^\/inventario-libre\/cargas\/[1-9]\d*\/activar$/.test(apiPath)
  );
  if (DEPOSITO_READ_ONLY && !['GET', 'HEAD', 'OPTIONS'].includes(method) &&
      !(method === 'POST' && isLoginRequest) &&
      !isWriteAccessControl && !isDepositoCreation && !isFreeInventoryWrite &&
      !isInventoryLoadWrite && !isInventoryWrite && !isInventoryAdditional) {
    return new Response(JSON.stringify({
      error: 'La versión local de Depósito está en modo solo lectura.'
    }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' }
    });
  }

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
window.DEPOSITO_READ_ONLY = DEPOSITO_READ_ONLY;

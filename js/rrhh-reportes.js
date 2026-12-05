'use strict';

const TOKEN_KEY = 'rrhh_reports_token';
const TOKEN_EXPIRY_KEY = 'rrhh_reports_token_expires_at';
const loginModal = document.getElementById('login-modal');
const loginForm = document.getElementById('login-form');
const loginEstado = document.getElementById('login-estado');
const inicioEstado = document.getElementById('inicio-estado');
const reportesPanel = document.getElementById('reportes-panel');
const navLogin = document.getElementById('rrhhNavLogin');
const reportesEstado = document.getElementById('reportes-estado');
const filas = document.getElementById('fichas');
const apiBaseUrl = window.RRHH_API_BASE_URL;
const abrirLoginAlCargar = window.location.hash === '#login';
if (abrirLoginAlCargar) history.replaceState(null, '', `${location.pathname}${location.search}`);

const filtros = {
  q: document.getElementById('busqueda-general'),
  empresa: document.getElementById('filtro-empresa'),
  nombre: document.getElementById('filtro-nombre'),
  apellido: document.getElementById('filtro-apellido'),
  nro_cedula: document.getElementById('filtro-cedula')
};
let token = sessionStorage.getItem(TOKEN_KEY);
let solicitudFichas = 0;
let temporizadorFiltro;
if (Number(sessionStorage.getItem(TOKEN_EXPIRY_KEY)) <= Date.now()) {
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(TOKEN_EXPIRY_KEY);
  token = null;
}

function limpiarToken() {
  token = null;
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(TOKEN_EXPIRY_KEY);
}

async function api(url, options = {}) {
  const headers = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers
  };
  const response = await fetch(`${apiBaseUrl}${url}`, {
    credentials: 'omit',
    ...options,
    headers
  });
  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    const error = new Error(result.error || `Error HTTP ${response.status}`);
    error.status = response.status;
    throw error;
  }
  return response.status === 204 ? null : response.json();
}

function abrirLogin(mensaje = '') {
  loginEstado.textContent = mensaje;
  loginEstado.className = 'estado';
  if (!loginModal.open) loginModal.showModal();
  requestAnimationFrame(() => loginForm.elements.username.focus());
}

function mostrarReportes(usuario) {
  if (loginModal.open) loginModal.close();
  inicioEstado.textContent = '';
  reportesPanel.hidden = false;
  navLogin.textContent = 'Ver fichas';
  document.getElementById('usuario-actual').textContent = `Sesión: ${usuario.username}`;
  cargarFichas();
}

async function cargarFichas() {
  const solicitud = ++solicitudFichas;
  filas.replaceChildren();
  reportesEstado.textContent = 'Cargando fichas…';
  try {
    const params = new URLSearchParams();
    Object.entries(filtros).forEach(([key, input]) => {
      if (input.value.trim()) params.set(key, input.value.trim());
    });
    const fichas = await api(`/api/fichas?${params}`);
    if (solicitud !== solicitudFichas) return;
    reportesEstado.textContent = '';
    if (fichas.length === 0) {
      const tr = document.createElement('tr');
      const td = document.createElement('td');
      td.colSpan = 4;
      td.className = 'vacio';
      td.textContent = 'No hay fichas para mostrar.';
      tr.append(td);
      filas.append(tr);
      return;
    }
    fichas.forEach(ficha => {
      const tr = document.createElement('tr');
      for (const value of [ficha.empresa, ficha.nombres, ficha.apellidos]) {
        const td = document.createElement('td');
        td.textContent = value;
        tr.append(td);
      }
      const cedula = document.createElement('td');
      const contenido = document.createElement('div');
      contenido.className = 'celda-cedula';
      const numero = document.createElement('span');
      numero.textContent = ficha.nro_cedula;
      const enlace = document.createElement('a');
      enlace.className = 'boton-pdf';
      enlace.href = `../ficha/?id=${encodeURIComponent(ficha.id)}`;
      enlace.textContent = 'Ver ficha PDF';
      enlace.setAttribute('aria-label', `Ver ficha de ${ficha.nombres} ${ficha.apellidos} en PDF`);
      contenido.append(numero, enlace);
      cedula.append(contenido);
      tr.append(cedula);
      filas.append(tr);
    });
  } catch (error) {
    if (solicitud !== solicitudFichas) return;
    if (error.status === 401) {
      limpiarToken();
      filas.replaceChildren();
      reportesPanel.hidden = true;
      navLogin.textContent = 'Iniciar sesión';
      abrirLogin('La sesión expiró. Iniciá sesión nuevamente para consultar los reportes.');
      return;
    }
    reportesEstado.textContent = error.message;
  }
}

function programarBusqueda() {
  clearTimeout(temporizadorFiltro);
  temporizadorFiltro = setTimeout(cargarFichas, 250);
}
Object.values(filtros).forEach(input => {
  input.addEventListener(input.tagName === 'SELECT' ? 'change' : 'input', programarBusqueda);
});

navLogin.addEventListener('click', event => {
  event.preventDefault();
  if (reportesPanel.hidden) abrirLogin();
  else reportesPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
});
document.getElementById('cerrar-login').addEventListener('click', () => loginModal.close());
loginModal.addEventListener('click', event => {
  if (event.target === loginModal) loginModal.close();
});

loginForm.addEventListener('submit', async event => {
  event.preventDefault();
  const submit = loginForm.querySelector('button[type="submit"]');
  submit.disabled = true;
  loginEstado.textContent = 'Verificando acceso…';
  try {
    const result = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(Object.fromEntries(new FormData(loginForm)))
    });
    if (!result.token || !Number.isFinite(result.expiresIn)) throw new Error('El servidor no devolvió un token válido.');
    token = result.token;
    sessionStorage.setItem(TOKEN_KEY, token);
    sessionStorage.setItem(TOKEN_EXPIRY_KEY, String(Date.now() + result.expiresIn * 1000));
    loginForm.reset();
    mostrarReportes(result);
  } catch (error) {
    loginEstado.textContent = error.message;
  } finally {
    submit.disabled = false;
  }
});

document.getElementById('cerrar-sesion').addEventListener('click', async () => {
  try {
    await api('/api/auth/logout', { method: 'POST' });
  } catch (error) {
    if (error.status !== 401) reportesEstado.textContent = error.message;
  } finally {
    limpiarToken();
    reportesPanel.hidden = true;
    navLogin.textContent = 'Iniciar sesión';
    inicioEstado.textContent = 'La sesión se cerró correctamente.';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
});

if (token) {
  api('/api/auth/session')
    .then(result => {
      if (result.authenticated) mostrarReportes(result.user);
      else { limpiarToken(); abrirLogin('La sesión no es válida. Iniciá sesión para consultar las fichas.'); }
    })
    .catch(error => {
      if (error.status === 401) limpiarToken();
      inicioEstado.textContent = `No fue posible conectar con Recursos Humanos: ${error.message}`;
      if (abrirLoginAlCargar || !token) abrirLogin();
    });
} else {
  abrirLogin();
}

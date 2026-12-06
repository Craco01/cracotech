'use strict';

const TOKEN_KEY = 'rrhh_reports_token';
const TOKEN_EXPIRY_KEY = 'rrhh_reports_token_expires_at';
const inicioEstado = document.getElementById('inicio-estado');
const reportesPanel = document.getElementById('reportes-panel');
const reportesEstado = document.getElementById('reportes-estado');
const filas = document.getElementById('fichas');
const filasModal = document.getElementById('filas-modal');
const filasContenido = document.getElementById('filas-contenido');
const filasEstado = document.getElementById('filas-estado');
const filasSubtitulo = document.getElementById('filas-subtitulo');
const recoleccionResumen = document.getElementById('recoleccion-resumen');
const alternarRecoleccion = document.getElementById('alternar-recoleccion');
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
let usuarioActual = null;
let recoleccionHabilitada = null;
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

async function cargarEstadoRecoleccion() {
  alternarRecoleccion.disabled = true;
  recoleccionResumen.textContent = 'Consultando el estado…';
  try {
    const estado = await api('/api/configuracion/recoleccion');
    recoleccionHabilitada = estado.habilitada;
    recoleccionResumen.textContent = recoleccionHabilitada
      ? 'El formulario está habilitado y puede recibir nuevas respuestas.'
      : 'La recepción está pausada. No se guardarán nuevas respuestas.';
    alternarRecoleccion.textContent = recoleccionHabilitada ? 'Pausar recepción' : 'Habilitar recepción';
    alternarRecoleccion.disabled = false;
  } catch (error) {
    recoleccionResumen.textContent = `No se pudo consultar el estado: ${error.message}`;
    alternarRecoleccion.textContent = 'Reintentar';
    alternarRecoleccion.disabled = false;
  }
}

function abrirLogin(mensaje = '') {
  if (mensaje) inicioEstado.textContent = mensaje;
  window.rrhhOpenLogin?.();
}

function mostrarReportes(usuario) {
  usuarioActual = usuario;
  inicioEstado.textContent = '';
  reportesPanel.hidden = false;
  document.getElementById('usuario-actual').textContent = `Sesion: ${usuario.username} - ${usuario.rol === 'administrador' ? 'Administrador' : 'Operador'}`;
  cargarFichas();
  cargarEstadoRecoleccion();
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
      if (usuarioActual?.rol === 'administrador') {
        const gestionar = document.createElement('button');
        gestionar.type = 'button';
        gestionar.className = 'boton-pdf boton-gestionar-filas';
        gestionar.dataset.manageFicha = String(ficha.id);
        gestionar.dataset.nombreFicha = `${ficha.nombres} ${ficha.apellidos}`;
        gestionar.textContent = 'Administrar renglones';
        contenido.append(gestionar);
      }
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
      document.dispatchEvent(new CustomEvent('rrhh:auth-change', { detail: { user: null } }));
      abrirLogin('La sesión expiró. Iniciá sesión nuevamente para consultar los reportes.');
      return;
    }
    reportesEstado.textContent = error.message;
  }
}

const etiquetasFilas = {
  contactos: ['Contactos de emergencia', ['Nombre', 'Apellido', 'Parentesco', 'Celular', 'Línea baja', 'Correo']],
  beneficiarios: ['Beneficiarios', ['Nombre y apellido', 'Cédula', 'Fecha de nacimiento', 'Parentesco']],
  familiares: ['Familiares', ['Parentesco', 'Nombre y apellido', 'Cédula', 'Fecha de nacimiento', 'Edad', 'Ocupación', 'Lugar de trabajo', 'A cargo']],
  cursos: ['Cursos y capacitaciones', ['Curso']]
};
const camposFilas = {
  contactos: ['nombre', 'apellido', 'parentesco', 'celular', 'linea_baja', 'correo'],
  beneficiarios: ['nombre_apellido', 'cedula', 'fecha_nacimiento', 'parentesco'],
  familiares: ['parentesco', 'nombre_apellido', 'cedula', 'fecha_nacimiento', 'edad', 'ocupacion', 'lugar_trabajo', 'a_cargo'],
  cursos: ['curso']
};

function renderizarFilas(ficha) {
  filasContenido.replaceChildren();
  let total = 0;
  for (const [grupo, [titulo, etiquetas]] of Object.entries(etiquetasFilas)) {
    const items = ficha[grupo] || [];
    if (!items.length) continue;
    total += items.length;
    const seccion = document.createElement('section');
    seccion.className = 'grupo-filas-admin';
    const encabezado = document.createElement('h3');
    encabezado.textContent = titulo;
    seccion.append(encabezado);
    items.forEach(item => {
      const articulo = document.createElement('article');
      articulo.className = 'fila-admin';
      const texto = document.createElement('div');
      camposFilas[grupo].forEach((campo, indice) => {
        const valor = item[campo];
        if (valor === null || valor === undefined || valor === '') return;
        const detalle = document.createElement('p');
        const nombreCampo = document.createElement('strong');
        nombreCampo.textContent = `${etiquetas[indice]}: `;
        detalle.append(nombreCampo, document.createTextNode(String(valor)));
        texto.append(detalle);
      });
      const borrar = document.createElement('button');
      borrar.type = 'button';
      borrar.className = 'boton-eliminar-fila';
      borrar.textContent = 'Eliminar renglón';
      borrar.dataset.deleteGroup = grupo;
      borrar.dataset.deleteRow = String(item.id);
      articulo.append(texto, borrar);
      seccion.append(articulo);
    });
    filasContenido.append(seccion);
  }
  if (!total) filasContenido.textContent = 'Esta ficha no contiene renglones repetibles para administrar.';
}

async function abrirAdministracionFilas(id, nombre) {
  filasSubtitulo.dataset.fichaId = String(id);
  filasSubtitulo.textContent = nombre;
  filasEstado.textContent = 'Cargando renglones…';
  filasContenido.replaceChildren();
  filasModal.showModal();
  try {
    const ficha = await api(`/api/fichas/${encodeURIComponent(id)}`);
    renderizarFilas(ficha);
    filasEstado.textContent = '';
  } catch (error) { filasEstado.textContent = error.message; }
}

function programarBusqueda() {
  clearTimeout(temporizadorFiltro);
  temporizadorFiltro = setTimeout(cargarFichas, 250);
}
Object.values(filtros).forEach(input => {
  input.addEventListener(input.tagName === 'SELECT' ? 'change' : 'input', programarBusqueda);
});

alternarRecoleccion.addEventListener('click', async () => {
  if (recoleccionHabilitada === null) return cargarEstadoRecoleccion();
  alternarRecoleccion.disabled = true;
  recoleccionResumen.textContent = 'Actualizando el estado…';
  try {
    const result = await api('/api/configuracion/recoleccion', {
      method: 'PUT',
      body: JSON.stringify({ habilitada: !recoleccionHabilitada })
    });
    recoleccionHabilitada = result.habilitada;
    recoleccionResumen.textContent = recoleccionHabilitada
      ? 'El formulario está habilitado y puede recibir nuevas respuestas.'
      : 'La recepción está pausada. No se guardarán nuevas respuestas.';
    alternarRecoleccion.textContent = recoleccionHabilitada ? 'Pausar recepción' : 'Habilitar recepción';
  } catch (error) {
    recoleccionResumen.textContent = `No se pudo cambiar el estado: ${error.message}`;
  } finally { alternarRecoleccion.disabled = false; }
});

document.querySelectorAll('[data-cerrar-dialog]').forEach(button => {
  button.addEventListener('click', () => document.getElementById(button.dataset.cerrarDialog).close());
});
filas.addEventListener('click', event => {
  const button = event.target.closest('[data-manage-ficha]');
  if (button) abrirAdministracionFilas(button.dataset.manageFicha, button.dataset.nombreFicha);
});
filasContenido.addEventListener('click', async event => {
  const button = event.target.closest('[data-delete-group]');
  if (!button) return;
  const { deleteGroup: grupo, deleteRow: filaId } = button.dataset;
  if (!window.confirm('¿Eliminar este renglón de la ficha? Esta acción no se puede deshacer.')) return;
  button.disabled = true;
  filasEstado.textContent = 'Eliminando renglón…';
  try {
    await api(`/api/fichas/${encodeURIComponent(filasSubtitulo.dataset.fichaId)}/filas/${encodeURIComponent(grupo)}/${encodeURIComponent(filaId)}`, { method: 'DELETE' });
    const ficha = await api(`/api/fichas/${encodeURIComponent(filasSubtitulo.dataset.fichaId)}`);
    renderizarFilas(ficha);
    filasEstado.textContent = 'Renglón eliminado.';
  } catch (error) {
    filasEstado.textContent = error.message;
    button.disabled = false;
  }
});

document.addEventListener('rrhh:auth-change', event => {
  const user = event.detail?.user;
  if (user && ['administrador', 'operador'].includes(user.rol)) {
    token = sessionStorage.getItem(TOKEN_KEY);
    mostrarReportes(user);
  } else {
    usuarioActual = null;
    reportesPanel.hidden = true;
    inicioEstado.textContent = 'Inicia sesión desde el menú superior para consultar las fichas.';
  }
});
if (abrirLoginAlCargar) window.rrhhOpenLogin?.();
else if (window.rrhhCurrentUser) mostrarReportes(window.rrhhCurrentUser);

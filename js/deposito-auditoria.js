'use strict';

(() => {
  const PAGE_SIZE = 50;
  const filters = document.getElementById('auditoria-filters');
  const depositSelect = document.getElementById('auditoria-deposito');
  const codeInput = document.getElementById('auditoria-codigo');
  const status = document.getElementById('auditoria-status');
  const body = document.getElementById('auditoria-body');
  const previous = document.getElementById('auditoria-prev');
  const next = document.getElementById('auditoria-next');
  const pageLabel = document.getElementById('auditoria-page');
  let page = 0;
  let total = 0;
  let requestId = 0;

  function setStatus(message, isError = false) {
    status.textContent = message;
    status.classList.toggle('is-error', isError);
  }

  async function responseData(response, fallback) {
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || fallback);
    return data;
  }

  function formatDate(value) {
    if (!value) return '—';
    return String(value).replace('T', ' ').slice(0, 19);
  }

  function formatAction(action) {
    const labels = {
      registro_actualizado: 'Registro actualizado',
      registro_eliminado: 'Registro eliminado',
      registro_agregado: 'Registro adicional',
      carga_iniciada: 'Carga iniciada',
      carga_activada: 'Carga activada',
      carga_fallida: 'Carga fallida',
      version_restaurada: 'Versión restaurada',
      version_eliminada: 'Versión eliminada',
      permiso_escritura: 'Permiso de escritura'
    };
    return labels[action] || action || '—';
  }

  function parseChanges(value) {
    if (typeof value !== 'string') return value;
    try {
      return JSON.parse(value);
    } catch {
      return value;
    }
  }

  function formatValue(value) {
    if (value === null || value === undefined || value === '') return '—';
    if (typeof value === 'object') return JSON.stringify(value);
    return String(value);
  }

  function renderChanges(value) {
    const changes = parseChanges(value);
    const container = document.createElement('div');
    container.className = 'deposito-auditoria-change';

    if (!changes || typeof changes !== 'object' || Array.isArray(changes)) {
      const raw = document.createElement('pre');
      raw.textContent = formatValue(changes);
      container.append(raw);
      return container;
    }

    const fields = {
      CantidadFisica: 'Cantidad física',
      Ubicacion: 'Ubicación',
      Observacion: 'Observación',
      permite_escritura: 'Permiso de escritura'
    };
    Object.entries(changes).forEach(([key, value]) => {
      const line = document.createElement('div');
      const label = document.createElement('strong');
      label.textContent = fields[key] || key;
      line.append(label);
      if (value && typeof value === 'object' &&
          ('antes' in value || 'despues' in value)) {
        const detail = document.createElement('span');
        detail.textContent =
          `Antes: ${formatValue(value.antes)} · Después: ${formatValue(value.despues)}`;
        line.append(' ', detail);
      } else {
        const detail = document.createElement('pre');
        detail.textContent = formatValue(value);
        line.append(detail);
      }
      container.append(line);
    });
    return container;
  }

  function cell(text) {
    const td = document.createElement('td');
    td.textContent = text;
    return td;
  }

  function renderRows(rows) {
    if (!rows.length) {
      const empty = document.createElement('tr');
      const message = cell('No se encontraron auditorías para estos filtros.');
      message.colSpan = 6;
      empty.append(message);
      body.replaceChildren(empty);
      return;
    }

    const fragment = document.createDocumentFragment();
    rows.forEach(entry => {
      const row = document.createElement('tr');
      row.append(
        cell(formatDate(entry.creadoEn)),
        cell(entry.depositoNombre || `Depósito ${entry.depositoId}`),
        cell(entry.codigo || '—'),
        cell(formatAction(entry.accion)),
        cell(entry.usuarioNombre
          ? `${entry.usuarioNombre}${entry.usuarioUsername ? ` (${entry.usuarioUsername})` : ''}`
          : 'Sistema / usuario no registrado')
      );
      const changes = document.createElement('td');
      changes.append(renderChanges(entry.cambios));
      row.append(changes);
      fragment.append(row);
    });
    body.replaceChildren(fragment);
  }

  function updatePagination() {
    const first = total ? page * PAGE_SIZE + 1 : 0;
    const last = Math.min((page + 1) * PAGE_SIZE, total);
    pageLabel.textContent = `${first}–${last} de ${total}`;
    previous.disabled = page === 0;
    next.disabled = (page + 1) * PAGE_SIZE >= total;
  }

  async function loadAudit() {
    const currentRequest = ++requestId;
    setStatus('Consultando auditorías…');
    body.replaceChildren();
    const params = new URLSearchParams({
      limit: String(PAGE_SIZE),
      offset: String(page * PAGE_SIZE)
    });
    if (depositSelect.value) params.set('depositoId', depositSelect.value);
    if (codeInput.value.trim()) params.set('codigo', codeInput.value.trim());

    try {
      const response = await API_FETCH(`/inventario/auditoria?${params.toString()}`, {
        cache: 'no-store'
      });
      const result = await responseData(response, 'No se pudieron consultar las auditorías.');
      if (currentRequest !== requestId) return;
      if (!Array.isArray(result.rows) || !Number.isFinite(Number(result.total))) {
        throw new Error('La respuesta de auditoría tiene un formato inesperado.');
      }
      total = Number(result.total);
      renderRows(result.rows);
      updatePagination();
      setStatus(`Se encontraron ${total} registro(s) de auditoría.`);
    } catch (error) {
      if (currentRequest !== requestId) return;
      total = 0;
      renderRows([]);
      updatePagination();
      setStatus(error.message || 'No se pudieron consultar las auditorías.', true);
      console.error('Error consultando auditorías de inventario:', error);
    }
  }

  async function loadDeposits() {
    try {
      const response = await API_FETCH('/depositos', { cache: 'no-store' });
      const deposits = await responseData(response, 'No se pudieron cargar los depósitos.');
      if (!Array.isArray(deposits)) {
        throw new Error('La respuesta de depósitos tiene un formato inesperado.');
      }
      deposits.forEach(deposit => {
        depositSelect.add(new Option(deposit.nombre, String(deposit.id)));
      });
    } catch (error) {
      setStatus(error.message || 'No se pudieron cargar los depósitos.', true);
      console.error('Error cargando depósitos para auditoría:', error);
    }
  }

  filters.addEventListener('submit', event => {
    event.preventDefault();
    page = 0;
    loadAudit();
  });
  previous.addEventListener('click', () => {
    if (page > 0) {
      page -= 1;
      loadAudit();
    }
  });
  next.addEventListener('click', () => {
    if ((page + 1) * PAGE_SIZE < total) {
      page += 1;
      loadAudit();
    }
  });

  if (window.DEPOSITO_PREVIEW_ONLY) {
    setStatus('Vista previa local: conecta el backend para consultar auditorías.', true);
    body.replaceChildren();
    return;
  }
  if (!sessionStorage.getItem('deposito_token')) {
    setStatus('Inicia sesión con una cuenta de Auditor o Administrador para consultar.');
    body.replaceChildren();
    return;
  }
  loadDeposits().then(loadAudit);
})();

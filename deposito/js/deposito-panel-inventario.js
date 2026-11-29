'use strict';

(() => {
  const depositoSelect = document.getElementById('panel-deposito');
  const versionSelect = document.getElementById('panel-version');
  const status = document.getElementById('panel-status');
  const progressValue = document.getElementById('panel-progress');
  const progressBar = document.getElementById('panel-progress-bar');
  const progressTrack = document.getElementById('panel-progress-track');
  const progressCount = document.getElementById('panel-progress-count');
  const shortageValue = document.getElementById('panel-shortage-value');
  const shortageCount = document.getElementById('panel-shortage-count');
  const surplusValue = document.getElementById('panel-surplus-value');
  const surplusCount = document.getElementById('panel-surplus-count');
  const unpricedCount = document.getElementById('panel-unpriced-count');
  const shortageList = document.getElementById('panel-shortages-list');
  const surplusList = document.getElementById('panel-surpluses-list');
  const numberFormat = new Intl.NumberFormat('es-PY', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  });
  const currencyFormat = new Intl.NumberFormat('es-PY', {
    style: 'currency',
    currency: 'PYG',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  });
  let contextRequest = 0;
  let dashboardRequest = 0;

  if (new URLSearchParams(location.search).get('embed') === '1') {
    document.documentElement.classList.add('deposito-dashboard-embedded');
  }

  function setStatus(message, isError = false) {
    status.textContent = message;
    status.classList.toggle('is-error', isError);
  }

  function formatNumber(value) {
    const number = Number(value);
    return Number.isFinite(number) ? numberFormat.format(number) : '—';
  }

  function formatCurrency(value) {
    const number = Number(value);
    return Number.isFinite(number) ? currencyFormat.format(number) : '—';
  }

  function renderEmptyList(container, message) {
    const empty = document.createElement('p');
    empty.className = 'deposito-dashboard-empty';
    empty.textContent = message;
    container.replaceChildren(empty);
  }

  function clearDashboard(message) {
    progressValue.textContent = '—';
    progressBar.style.width = '0%';
    progressTrack.setAttribute('aria-valuenow', '0');
    progressCount.textContent = message;
    shortageValue.textContent = '—';
    shortageCount.textContent = '—';
    surplusValue.textContent = '—';
    surplusCount.textContent = '—';
    unpricedCount.textContent = '—';
    renderEmptyList(shortageList, message);
    renderEmptyList(surplusList, message);
  }

  function renderTopItems(container, items, kind) {
    if (!items.length) {
      renderEmptyList(container, `No hay ${kind} en esta versión del inventario.`);
      return;
    }

    const fragment = document.createDocumentFragment();
    items.forEach(item => {
      const row = document.createElement('article');
      row.className = 'deposito-dashboard-item';

      const title = document.createElement('span');
      title.className = 'deposito-dashboard-item-title';
      title.textContent = `${item.codigo} · ${item.producto}`;

      const detail = document.createElement('span');
      detail.className = 'deposito-dashboard-item-detail';
      const action = kind === 'faltantes' ? 'Faltan' : 'Sobran';
      const unit = item.unidadMedida ? ` ${item.unidadMedida}` : '';
      const unitCost = item.precioUnitario === null
        ? 'sin costo asociado'
        : `${formatCurrency(item.precioUnitario)} por unidad`;
      detail.textContent = `${action} ${formatNumber(item.cantidad)}${unit} · ${unitCost}`;

      const value = document.createElement('strong');
      value.className = 'deposito-dashboard-item-value';
      value.textContent = item.valorEstimado === null
        ? 'Sin valorizar'
        : formatCurrency(item.valorEstimado);

      row.append(title, detail, value);
      fragment.append(row);
    });
    container.replaceChildren(fragment);
  }

  function renderDashboard(data) {
    if (!data || !data.shortages || !data.surpluses ||
        !Array.isArray(data.shortages.top) || !Array.isArray(data.surpluses.top)) {
      throw new Error('La respuesta de indicadores tiene un formato inesperado.');
    }

    const percent = Number(data.progressPercent);
    const safePercent = Number.isFinite(percent) ? Math.min(100, Math.max(0, percent)) : 0;
    progressValue.textContent = `${numberFormat.format(safePercent)}%`;
    progressBar.style.width = `${safePercent}%`;
    progressTrack.setAttribute('aria-valuenow', String(Math.round(safePercent)));
    progressCount.textContent =
      `${formatNumber(data.countedItems)} de ${formatNumber(data.totalItems)} artículos contados`;

    shortageValue.textContent = formatCurrency(data.shortages.value);
    shortageCount.textContent =
      `${formatNumber(data.shortages.count)} código(s) con diferencia · ${formatNumber(data.shortages.withoutPrice)} sin costo`;
    surplusValue.textContent = formatCurrency(data.surpluses.value);
    surplusCount.textContent =
      `${formatNumber(data.surpluses.count)} código(s) con diferencia · ${formatNumber(data.surpluses.withoutPrice)} sin costo`;
    unpricedCount.textContent = formatNumber(data.unpricedDifferences);
    renderTopItems(shortageList, data.shortages.top, 'faltantes');
    renderTopItems(surplusList, data.surpluses.top, 'sobrantes');
  }

  async function responseData(response, fallback) {
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || fallback);
    return data;
  }

  async function loadDashboard() {
    const currentRequest = ++dashboardRequest;
    const depositoId = depositoSelect.value;
    const cargaId = versionSelect.value;
    if (!depositoId || !cargaId) {
      clearDashboard('Selecciona una versión con datos.');
      setStatus('No hay una versión de inventario seleccionada.');
      return;
    }

    clearDashboard('Calculando indicadores…');
    setStatus('Calculando indicadores…');
    const params = new URLSearchParams({ depositoId, cargaId });
    try {
      const response = await API_FETCH(`/inventario/resumen?${params.toString()}`, {
        cache: 'no-store'
      });
      const data = await responseData(response, 'No se pudieron cargar los indicadores.');
      if (currentRequest !== dashboardRequest) return;
      renderDashboard(data);
      setStatus('Indicadores actualizados para la versión seleccionada.');
    } catch (error) {
      if (currentRequest !== dashboardRequest) return;
      clearDashboard('No se pudieron cargar los indicadores.');
      setStatus(error.message || 'No se pudieron cargar los indicadores.', true);
      console.error('Error cargando el panel de inventario:', error);
    }
  }

  async function loadVersions(depositoId) {
    const currentRequest = ++contextRequest;
    dashboardRequest += 1;
    versionSelect.disabled = true;
    versionSelect.replaceChildren(new Option('Cargando versiones…', ''));
    clearDashboard('Cargando versiones…');
    setStatus('Cargando versiones del inventario…');
    try {
      const params = new URLSearchParams({ depositoId });
      const response = await API_FETCH(`/inventario/cargas?${params.toString()}`, {
        cache: 'no-store'
      });
      const versions = await responseData(response, 'No se pudieron cargar las versiones.');
      if (currentRequest !== contextRequest) return;
      if (!Array.isArray(versions)) {
        throw new Error('La respuesta de versiones tiene un formato inesperado.');
      }

      versionSelect.replaceChildren();
      const orderedVersions = [...versions].sort((left, right) =>
        Number(right.estado === 'actual') - Number(left.estado === 'actual')
      );
      orderedVersions.forEach(version => {
        const date = version.creadoEn ? ` · ${String(version.creadoEn).slice(0, 16)}` : '';
        const file = version.nombreArchivo ? ` · ${version.nombreArchivo}` : '';
        const label = `${version.estado === 'actual' ? 'Actual' : 'Historial'} · ${version.totalFilas} filas${date}${file}`;
        versionSelect.add(new Option(label, String(version.id)));
      });

      if (!orderedVersions.length) {
        versionSelect.add(new Option('Sin versiones disponibles', ''));
        clearDashboard('Este depósito todavía no tiene versiones de inventario.');
        setStatus('No se encontraron versiones para el depósito seleccionado.');
        return;
      }

      versionSelect.value = String(orderedVersions[0].id);
      versionSelect.disabled = orderedVersions.length < 2;
      await loadDashboard();
    } catch (error) {
      if (currentRequest !== contextRequest) return;
      versionSelect.replaceChildren(new Option('Error al cargar versiones', ''));
      clearDashboard('No se pudieron cargar las versiones.');
      setStatus(error.message || 'No se pudieron cargar las versiones.', true);
      console.error('Error cargando versiones del panel:', error);
    }
  }

  async function loadDeposits() {
    if (window.DEPOSITO_PREVIEW_ONLY) {
      depositoSelect.replaceChildren(new Option('Vista previa local', ''));
      versionSelect.replaceChildren(new Option('Backend no conectado', ''));
      depositoSelect.disabled = true;
      versionSelect.disabled = true;
      clearDashboard('Los indicadores se mostrarán al conectar el backend.');
      setStatus('Vista previa local: datos de inventario no disponibles.');
      return;
    }

    if (!sessionStorage.getItem('deposito_token')) {
      depositoSelect.replaceChildren(new Option('Inicia sesión para consultar', ''));
      versionSelect.replaceChildren(new Option('Sin sesión', ''));
      depositoSelect.disabled = true;
      versionSelect.disabled = true;
      clearDashboard('Inicia sesión para consultar el panel.');
      setStatus('Inicia sesión para consultar los indicadores.');
      return;
    }

    depositoSelect.disabled = true;
    setStatus('Cargando depósitos…');
    try {
      const response = await API_FETCH('/depositos', { cache: 'no-store' });
      const deposits = await responseData(response, 'No se pudieron cargar los depósitos.');
      if (!Array.isArray(deposits)) {
        throw new Error('La respuesta de depósitos tiene un formato inesperado.');
      }
      depositoSelect.replaceChildren();
      deposits.forEach(deposito => {
        depositoSelect.add(new Option(deposito.nombre, String(deposito.id)));
      });
      if (!deposits.length) {
        depositoSelect.add(new Option('Sin depósitos disponibles', ''));
        versionSelect.replaceChildren(new Option('Sin versiones disponibles', ''));
        versionSelect.disabled = true;
        clearDashboard('No hay depósitos disponibles para consultar.');
        setStatus('No se encontraron depósitos activos.');
        return;
      }

      depositoSelect.disabled = deposits.length < 2;
      await loadVersions(String(deposits[0].id));
    } catch (error) {
      depositoSelect.replaceChildren(new Option('Error al cargar depósitos', ''));
      versionSelect.replaceChildren(new Option('No disponible', ''));
      versionSelect.disabled = true;
      clearDashboard('No se pudieron cargar los depósitos.');
      setStatus(error.message || 'No se pudieron cargar los depósitos.', true);
      console.error('Error cargando depósitos del panel:', error);
    }
  }

  depositoSelect.addEventListener('change', () => {
    if (depositoSelect.value) loadVersions(depositoSelect.value);
  });
  versionSelect.addEventListener('change', loadDashboard);

  loadDeposits();
})();

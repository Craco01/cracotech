'use strict';

(() => {
  const depositSelect = document.getElementById('report-deposito');
  const versionSelect = document.getElementById('report-version');
  const status = document.getElementById('report-status');
  const body = document.getElementById('report-body');
  const pageSize = 120;
  const money = new Intl.NumberFormat('es-PY', { style: 'currency', currency: 'PYG', maximumFractionDigits: 2 });
  const quantity = new Intl.NumberFormat('es-PY', { maximumFractionDigits: 2 });
  let deposits = [];
  let versions = [];
  let rows = [];
  let filtered = [];
  let sortKey = 'Codigo';
  let sortDirection = 'asc';
  let page = 0;
  let request = 0;

  const read = async path => {
    const response = await API_FETCH(path, { cache: 'no-store' });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || `HTTP ${response.status}`);
    return data;
  };
  const priceKey = code => String(code ?? '').trim().toLocaleLowerCase();
  const valueForSort = (row, key) => key === 'costoDiferencia'
    ? (row.precioUnitario === null ? null : (Number(row.Diferencia) || 0) * row.precioUnitario)
    : key === 'precioUnitario' ? row.precioUnitario : row[key];

  function sortRows() {
    filtered.sort((a, b) => {
      const av = valueForSort(a, sortKey), bv = valueForSort(b, sortKey);
      if (av == null) return bv == null ? 0 : 1;
      if (bv == null) return -1;
      const result = typeof av === 'number' && typeof bv === 'number'
        ? av - bv
        : String(av).localeCompare(String(bv), 'es', { numeric: true, sensitivity: 'base' });
      return result * (sortDirection === 'asc' ? 1 : -1);
    });
  }

  function render() {
    sortRows();
    const pageCount = Math.ceil(filtered.length / pageSize);
    page = Math.min(page, Math.max(0, pageCount - 1));
    const start = page * pageSize;
    const visible = filtered.slice(start, start + pageSize);
    const fragment = document.createDocumentFragment();
    visible.forEach(row => {
      const tr = document.createElement('tr');
      const cells = [row.Codigo, row.Producto, row.UM, quantity.format(Number(row.StockF9) || 0),
        quantity.format(Number(row.Diferencia) || 0), quantity.format(Number(row.CantidadFisica) || 0),
        row.precioUnitario === null ? 'Sin precio' : money.format(row.precioUnitario),
        row.precioUnitario === null ? 'Sin valorizar' : money.format((Number(row.Diferencia) || 0) * row.precioUnitario)];
      cells.forEach((value, index) => {
        const td = document.createElement('td');
        td.textContent = value ?? '';
        if ([3, 4, 5, 6, 7].includes(index)) td.className = 'numeric';
        tr.appendChild(td);
      });
      fragment.appendChild(tr);
    });
    body.replaceChildren(fragment);
    document.getElementById('report-page-status').textContent = `${pageCount ? page + 1 : 0}/${pageCount}`;
    document.getElementById('report-prev').disabled = page === 0;
    document.getElementById('report-next').disabled = page + 1 >= pageCount;
    document.querySelectorAll('#report-table th').forEach((th, index) => {
      const button = th.querySelector('button');
      if (!button) return;
      const active = button.dataset.sort === sortKey;
      th.setAttribute('aria-sort', active ? (sortDirection === 'asc' ? 'ascending' : 'descending') : 'none');
      button.querySelector('span').textContent = active ? (sortDirection === 'asc' ? ' ▲' : ' ▼') : ' ↕';
    });
  }

  function configureSorting() {
    const keys = ['Codigo', 'Producto', 'UM', 'StockF9', 'Diferencia', 'CantidadFisica', 'precioUnitario', 'costoDiferencia'];
    document.querySelectorAll('#report-table th').forEach((th, index) => {
      const label = th.textContent.trim();
      const button = document.createElement('button');
      const hint = document.createElement('span');
      button.type = 'button';
      button.dataset.sort = keys[index];
      hint.textContent = ' ↕';
      button.append(document.createTextNode(label), hint);
      button.addEventListener('click', () => {
        sortDirection = sortKey === keys[index] && sortDirection === 'asc' ? 'desc' : 'asc';
        sortKey = keys[index]; page = 0; render();
      });
      th.replaceChildren(button);
      th.setAttribute('aria-sort', 'none');
    });
  }

  async function loadInventory() {
    const current = ++request;
    const depositoId = depositSelect.value;
    const cargaId = versionSelect.value;
    if (!depositoId || !cargaId) { rows = []; filtered = []; render(); status.textContent = 'Selecciona una versión de inventario.'; return; }
    status.textContent = 'Cargando inventario y precios…';
    try {
      const query = new URLSearchParams({ depositoId, cargaId });
      const [inventory, products] = await Promise.all([
        read(`/api/deposito/inventario?${query}`),
        read('/api/deposito/productos')
      ]);
      if (current !== request) return;
      if (!Array.isArray(inventory) || !Array.isArray(products)) throw new Error('Respuesta de datos no válida.');
      const priceMap = new Map(products.map(product => [priceKey(product.codigo),
        product.precio_compra == null || product.precio_compra === '' ? null : Number(product.precio_compra)]));
      rows = inventory.map(row => ({ ...row, precioUnitario: priceMap.get(priceKey(row.Codigo)) ?? null }));
      applySearch();
      status.textContent = '';
    } catch (error) {
      if (current !== request) return;
      status.textContent = error.message || 'No se pudo cargar el reporte.';
      body.replaceChildren();
    }
  }

  function applySearch() {
    const search = document.getElementById('report-search').value.trim().toLocaleLowerCase();
    filtered = rows.filter(row => !search || `${row.Codigo} ${row.Producto}`.toLocaleLowerCase().includes(search));
    page = 0; render();
  }

  async function loadVersions(depositoId, preferredId = null) {
    const current = ++request;
    versionSelect.replaceChildren(new Option('Cargando versiones…', ''));
    const data = await read(`/api/deposito/inventario/cargas?depositoId=${encodeURIComponent(depositoId)}`);
    if (current !== request) return;
    if (!Array.isArray(data)) throw new Error('Respuesta de versiones no válida.');
    versions = data;
    versionSelect.replaceChildren(...data.map(version => {
      const date = version.creadoEn ? ` · ${String(version.creadoEn).slice(0, 16)}` : '';
      return new Option(`${version.estado === 'actual' ? 'Actual' : 'Historial'} · ${version.totalFilas} filas${date}`, String(version.id));
    }));
    const selected = data.find(item => String(item.id) === String(preferredId)) || data.find(item => item.estado === 'actual') || data[0];
    if (selected) versionSelect.value = String(selected.id);
    await loadInventory();
  }

  configureSorting();
  document.getElementById('report-search').addEventListener('input', applySearch);
  document.getElementById('report-prev').addEventListener('click', () => { page--; render(); });
  document.getElementById('report-next').addEventListener('click', () => { page++; render(); });
  document.getElementById('reporte-print').addEventListener('click', () => window.print());
  depositSelect.addEventListener('change', () => {
    const selected = deposits.find(item => String(item.id) === depositSelect.value);
    if (selected) loadVersions(selected.id).catch(error => { status.textContent = error.message; });
  });
  versionSelect.addEventListener('change', loadInventory);

  (async () => {
    if (!sessionStorage.getItem('deposito_token')) { status.textContent = 'Inicia sesión para consultar el reporte.'; return; }
    try {
      deposits = await read('/api/deposito/depositos');
      depositSelect.replaceChildren(...deposits.map(item => new Option(item.nombre, String(item.id))));
      const params = new URLSearchParams(location.search);
      const selected = deposits.find(item => String(item.id) === params.get('depositoId')) || deposits[0];
      if (!selected) { status.textContent = 'No hay depósitos disponibles.'; return; }
      depositSelect.value = String(selected.id);
      await loadVersions(selected.id, params.get('cargaId'));
    } catch (error) { status.textContent = error.message || 'No se pudo inicializar el reporte.'; }
  })();
})();

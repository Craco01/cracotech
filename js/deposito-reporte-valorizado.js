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
      button.querySelector('span').textContent = active ? (sortDirection === 'asc' ? ' ▲' : ' ▼') : '';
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
    const hideZero = document.getElementById('report-hide-zero').checked;
    filtered = rows.filter(row => (!hideZero || Number(row.Diferencia) !== 0)
      && (!search || `${row.Codigo} ${row.Producto}`.toLocaleLowerCase().includes(search)));
    page = 0; render();
  }

  const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);

  function buildPreview() {
    sortRows();
    const headings = [...document.querySelectorAll('#report-table thead th')].map(th =>
      escapeHtml(th.textContent.trim().replace(/[▲▼]/g, '').trim()));
    const content = filtered.map(row => {
      const cells = [row.Codigo, row.Producto, row.UM, quantity.format(Number(row.StockF9) || 0),
        quantity.format(Number(row.Diferencia) || 0), quantity.format(Number(row.CantidadFisica) || 0),
        row.precioUnitario === null ? 'Sin precio' : money.format(row.precioUnitario),
        row.precioUnitario === null ? 'Sin valorizar' : money.format((Number(row.Diferencia) || 0) * row.precioUnitario)];
      return `<tr>${cells.map((value, index) => `<td${index >= 3 ? ' class="numeric"' : ''}>${escapeHtml(value)}</td>`).join('')}</tr>`;
    }).join('');
    const deposito = depositSelect.selectedOptions[0]?.textContent || '';
    const version = versionSelect.selectedOptions[0]?.textContent || '';
    return `<!doctype html><html lang="es"><head><meta charset="utf-8"><style>
      @page{size:A4 portrait;margin:8mm}*{box-sizing:border-box}body{margin:0;color:#2B3440;font:7pt Arial,sans-serif}
      h1{margin:0 0 4px;font-size:13pt}p{margin:0 0 8px;color:#444;font-size:7pt}
      table{width:100%;table-layout:fixed;border-collapse:collapse;font-size:6.5pt}th,td{padding:2px 2.5px;border:1px solid #777;text-align:left;overflow-wrap:anywhere;word-break:normal}
      th{background:#2B3440;color:#EAE7E1}td{background:#fff;color:#111}
      th:nth-child(1){width:8%}th:nth-child(2){width:34%}th:nth-child(3){width:5%}th:nth-child(4),th:nth-child(5),th:nth-child(6){width:9%}th:nth-child(7){width:12%}th:nth-child(8){width:14%}
      .numeric{text-align:right;font-variant-numeric:tabular-nums}tr{break-inside:avoid;page-break-inside:avoid}
      @media screen{html{background:#d8d8d8}body{width:194mm;min-height:281mm;margin:12px auto;padding:8mm;background:#fff;box-shadow:0 2px 8px #0003}table{box-shadow:0 2px 8px #0002}}
      @media print{body{padding:0}th{background:#fff;color:#111}}
    </style></head><body><h1>Reporte valorizado de inventario</h1>
      <p>Depósito: ${escapeHtml(deposito)} · Versión: ${escapeHtml(version)} · ${filtered.length} productos</p>
      <table><thead><tr>${headings.map(label => `<th>${label}</th>`).join('')}</tr></thead><tbody>${content}</tbody></table>
    </body></html>`;
  }

  function createPreviewDialog() {
    const dialog = document.createElement('dialog');
    dialog.id = 'reporte-preview-dialog';
    dialog.innerHTML = `<div class="reporte-preview-toolbar"><strong>Vista previa del reporte</strong><div>
      <button type="button" id="reporte-preview-print">Imprimir</button>
      <button type="button" id="reporte-preview-close">Cerrar</button></div></div>
      <iframe title="Vista previa del reporte valorizado"></iframe>`;
    document.body.appendChild(dialog);
    const frame = dialog.querySelector('iframe');
    dialog.querySelector('#reporte-preview-close').addEventListener('click', () => dialog.close());
    dialog.querySelector('#reporte-preview-print').addEventListener('click', () => {
      frame.contentWindow.focus();
      frame.contentWindow.print();
    });
    dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
    return dialog;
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
  document.getElementById('report-hide-zero').addEventListener('change', applySearch);
  document.getElementById('report-prev').addEventListener('click', () => { page--; render(); });
  document.getElementById('report-next').addEventListener('click', () => { page++; render(); });
  document.getElementById('reporte-print').addEventListener('click', () => {
    const dialog = document.getElementById('reporte-preview-dialog') || createPreviewDialog();
    dialog.querySelector('iframe').srcdoc = buildPreview();
    if (!dialog.open) dialog.showModal();
  });
  document.getElementById('report-export-excel').addEventListener('click', () => {
    try {
      sortRows();
      const rowsForExcel = filtered.map(row => [
        row.Codigo ?? '',
        row.Producto ?? '',
        row.UM ?? '',
        Number(row.StockF9) || 0,
        Number(row.Diferencia) || 0,
        Number(row.CantidadFisica) || 0,
        row.precioUnitario,
        row.precioUnitario === null ? null : (Number(row.Diferencia) || 0) * row.precioUnitario
      ]);
      const date = new Date();
      const dateLabel = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
      const depotSlug = (depositSelect.selectedOptions[0]?.textContent || 'deposito')
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase();
      window.exportarReporteDepositoExcel({
        filename: `reporte-valorizado-${depotSlug}-${dateLabel}.xlsx`,
        sheetName: 'Reporte valorizado',
        headers: ['Código', 'Producto', 'UM', 'Stock F9', 'Diferencia', 'Cantidad física', 'Precio unitario', 'Costo por diferencia'],
        rows: rowsForExcel,
        widths: [14, 42, 10, 14, 14, 17, 18, 23]
      });
    } catch (error) {
      status.textContent = error.message || 'No se pudo exportar el archivo Excel.';
      status.hidden = false;
    }
  });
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

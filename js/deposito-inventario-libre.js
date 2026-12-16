(() => {
  const body = document.getElementById('libre-body');
  const status = document.getElementById('libre-status');
  const searchInput = document.getElementById('libre-search');
  const pagination = document.getElementById('libre-pagination');
  const pageStatus = document.getElementById('libre-page-status');
  const previousPageButton = document.getElementById('libre-page-previous');
  const nextPageButton = document.getElementById('libre-page-next');
  const addModal = document.getElementById('libre-modal');
  const addForm = document.getElementById('libre-form');
  const addStatus = document.getElementById('libre-form-status');
  const versionModal = document.getElementById('libre-version-modal');
  const versionForm = document.getElementById('libre-version-form');
  const versionStatus = document.getElementById('libre-version-status');
  const auditList = document.getElementById('libre-audit-list');
  const exportButton = document.getElementById('libre-export-excel');
  const isReport = Boolean(exportButton);
  const isAudit = Boolean(auditList);
  const depositoSelect = document.getElementById('libre-deposito');
  const versionSelect = document.getElementById('libre-version');
  const writeStatus = document.getElementById('libre-write-status');
  const addButton = document.getElementById('libre-add');
  const newVersionButton = document.getElementById('libre-new-version');
  const restoreVersionButton = document.getElementById('libre-restore-version');
  const toggleWriteButton = document.getElementById('libre-toggle-write');
  const manageDepositsLink = document.getElementById('libre-manage-deposits');
  const fieldModal = document.getElementById('inventario-modal');
  const fieldForm = document.getElementById('inventario-modal-form');
  const fieldInput = document.getElementById('inventario-modal-input');
  const fieldError = document.getElementById('libre-field-error');
  const role = sessionStorage.getItem('deposito_rol');
  const canManageVersions = ['auditor', 'administrador'].includes(role);
  let canEdit = false;
  let deposits = [];
  let selectedDeposit = null;
  let versions = [];
  let selectedVersion = null;
  let rows = [];
  let currentPage = 1;
  let sortField = '';
  let sortDirection = 'asc';
  const pageSize = 60;
  let addingItem = false;
  let editingItem = null;
  let editingField = null;

  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  async function api(path, options) {
    const response = await API_FETCH(path, options);
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || 'No se pudo completar la operacion.');
    return data;
  }
  const request = (path, options) => api(`/inventario-libre${path}`, options);
  function contextQuery() {
    const params = new URLSearchParams();
    if (selectedDeposit) params.set('depositoId', String(selectedDeposit.id));
    if (selectedVersion) params.set('cargaId', String(selectedVersion.id));
    return params.toString();
  }
  function syncContextLinks() {
    const query = contextQuery();
    const report = document.getElementById('libre-report-link');
    const audit = document.getElementById('libre-audit-link');
    if (report) report.href = `../reporte-inventario-libre/${query ? `?${query}` : ''}`;
    if (audit) audit.href = `../auditoria-inventario-libre/${query ? `?${query}` : ''}`;
  }
  function refreshControls() {
    const writableDeposit = Number(selectedDeposit?.permite_escritura) === 1 || selectedDeposit?.permite_escritura === true;
    const activeVersion = selectedVersion?.estado === 'actual';
    canEdit = !isReport && !isAudit && ['contador', 'administrador'].includes(role) && writableDeposit && activeVersion;
    if (addButton) addButton.hidden = !canEdit;
    if (newVersionButton) newVersionButton.hidden = !canManageVersions || !selectedDeposit || !writableDeposit;
    if (restoreVersionButton) restoreVersionButton.hidden = role !== 'administrador' || !selectedVersion || activeVersion || !writableDeposit;
    if (toggleWriteButton) {
      toggleWriteButton.hidden = !canManageVersions || !selectedDeposit;
      toggleWriteButton.textContent = writableDeposit ? 'Bloquear escritura' : 'Habilitar escritura';
    }
    if (manageDepositsLink) manageDepositsLink.hidden = !canManageVersions;
    if (writeStatus) {
      if (!selectedDeposit) writeStatus.textContent = 'Selecciona un deposito.';
      else if (!selectedVersion) writeStatus.textContent = 'Este deposito aun no tiene un inventario libre. Crea una version para comenzar.';
      else if (!activeVersion) writeStatus.textContent = 'Version historica: solo lectura.';
      else if (!writableDeposit) writeStatus.textContent = 'Deposito bloqueado para escritura.';
      else writeStatus.textContent = isReport || isAudit ? 'Vista de consulta.' : 'Version actual; escritura habilitada.';
    }
    const context = document.getElementById('libre-report-context');
    if (context) context.textContent = `${selectedDeposit?.nombre || 'Sin deposito'}${selectedVersion ? ` - ${selectedVersion.nombre} (${activeVersion ? 'actual' : 'historial'})` : ''}`;
    syncContextLinks();
  }
  function editableCell(row, field, label, value) {
    if (!canEdit) {
      const span = document.createElement('span');
      span.className = 'libre-cell-text';
      span.textContent = value ?? '';
      return span;
    }
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'inventario-input inventario-input--modal libre-input--modal';
    input.value = value ?? '';
    input.readOnly = true;
    input.dataset.field = field;
    input.dataset.label = label;
    input.setAttribute('role', 'button');
    input.setAttribute('aria-label', `Actualizar ${label} de ${row.Codigo} en ${row.Ubicacion || row.Obra || 'sin ubicacion'}`);
    return input;
  }
  function normalizeSearch(value) {
    return String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es');
  }
  function renderItemRows(printAll = false) {
    if (!body) return;
    body.replaceChildren();
    if (!rows.length) {
      body.innerHTML = '<tr><td colspan="5">No hay articulos en esta version.</td></tr>';
      if (pagination) pagination.hidden = true;
      if (pageStatus) pageStatus.textContent = '0 artículos';
      return;
    }
    const term = printAll ? '' : normalizeSearch(searchInput?.value);
    const sortedRows = sortField ? [...rows].sort((first, second) => {
      const a = first[sortField];
      const b = second[sortField];
      const numeric = sortField === 'Cantidad';
      const comparison = numeric
        ? (Number(a) || 0) - (Number(b) || 0)
        : String(a ?? '').localeCompare(String(b ?? ''), 'es', { numeric: true, sensitivity: 'base' });
      return (sortDirection === 'asc' ? comparison : -comparison) || Number(first.ID) - Number(second.ID);
    }) : rows;
    const filteredRows = term ? sortedRows.filter(item => [item.Obra, item.Codigo, item.Ubicacion].some(value => normalizeSearch(value).includes(term))) : sortedRows;
    const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
    currentPage = Math.min(currentPage, totalPages);
    const startIndex = (currentPage - 1) * pageSize;
    const visibleRows = searchInput && !printAll ? filteredRows.slice(startIndex, startIndex + pageSize) : filteredRows;
    if (!visibleRows.length) {
      body.innerHTML = '<tr><td colspan="5">No se encontraron artículos con esos datos.</td></tr>';
    }
    for (const item of visibleRows) {
      const tr = document.createElement('tr');
      tr.dataset.itemId = String(item.ID);
      for (const [field, label, key] of [
        ['obra', 'Obra', 'Obra'], ['codigo', 'Codigo', 'Codigo'],
        ['cantidad', 'Cantidad', 'Cantidad'], ['ubicacion', 'Ubicacion', 'Ubicacion'],
        ['observacion', 'Observacion', 'Observacion']
      ]) {
        const td = document.createElement('td');
        td.dataset.label = label;
        td.append(editableCell(item, field, label, item[key]));
        tr.append(td);
      }
      body.append(tr);
    }
    if (pagination) pagination.hidden = printAll || totalPages <= 1;
    if (pageStatus) {
      pageStatus.textContent = filteredRows.length
        ? `${startIndex + 1}–${Math.min(startIndex + pageSize, filteredRows.length)} de ${filteredRows.length} artículos`
        : '0 resultados';
    }
    if (previousPageButton) previousPageButton.disabled = currentPage <= 1;
    if (nextPageButton) nextPageButton.disabled = currentPage >= totalPages;
  }
  function configureSortableHeaders() {
    const table = body?.closest('table');
    const fields = ['Obra', 'Codigo', 'Cantidad', 'Ubicacion', 'Observacion'];
    table?.querySelectorAll('thead th').forEach((th, index) => {
      const field = fields[index];
      if (!field) return;
      const label = th.textContent.trim();
      const button = document.createElement('button');
      const icon = document.createElement('span');
      button.type = 'button';
      button.className = 'inventario-sort';
      button.dataset.sort = field;
      button.append(document.createTextNode(`${label} `), icon);
      button.addEventListener('click', () => {
        sortDirection = sortField === field && sortDirection === 'asc' ? 'desc' : 'asc';
        sortField = field;
        currentPage = 1;
        renderItemRows();
        updateSortIndicators();
      });
      th.replaceChildren(button);
      th.setAttribute('scope', 'col');
      th.setAttribute('aria-sort', 'none');
    });
  }
  function updateSortIndicators() {
    body?.closest('table')?.querySelectorAll('.inventario-sort').forEach(button => {
      const active = button.dataset.sort === sortField;
      button.closest('th').setAttribute('aria-sort', active ? (sortDirection === 'asc' ? 'ascending' : 'descending') : 'none');
      button.querySelector('span').textContent = active ? (sortDirection === 'asc' ? '▲' : '▼') : '';
    });
  }
  async function loadData() {
    if (!selectedDeposit || !selectedVersion) {
      rows = [];
      currentPage = 1;
      if (body) renderItemRows();
      if (auditList) auditList.innerHTML = '<tr><td colspan="6" class="libre-audit-empty">Selecciona un inventario con una version disponible.</td></tr>';
      status.textContent = 'No hay una version seleccionada.';
      return;
    }
    status.textContent = 'Cargando...';
    const query = contextQuery();
    try {
      if (isAudit) {
        const audit = await request(`/auditoria?${query}`);
        const inventoryEvents = audit.filter(row => ['crear', 'actualizar', 'ajustar_cantidad'].includes(row.Accion));
        auditList.innerHTML = inventoryEvents.length ? inventoryEvents.map(renderAuditEvent).join('') : '<tr><td colspan="6" class="libre-audit-empty">No hay altas ni modificaciones en esta version.</td></tr>';
        status.textContent = `${inventoryEvents.length} evento(s)`;
        status.classList.remove('libre-status-error');
        return;
      }
      rows = await request(`?${query}`);
      currentPage = 1;
      renderItemRows();
      status.textContent = `${rows.length} articulo(s)`;
      status.classList.remove('libre-status-error');
    } catch (error) { status.textContent = error.message; status.classList.add('libre-status-error'); }
  }
  async function loadVersions(depositoId, preferredVersionId = null) {
    versions = await request(`/cargas?depositoId=${encodeURIComponent(depositoId)}`);
    versionSelect.replaceChildren();
    for (const version of versions) {
      const date = version.creadoEn ? ` - ${String(version.creadoEn).slice(0, 16)}` : '';
      versionSelect.add(new Option(`${version.estado === 'actual' ? 'Actual' : 'Historial'} - ${version.nombre} - ${version.totalFilas} articulos${date}`, String(version.id)));
    }
    if (!versions.length) {
      versionSelect.add(new Option('Sin versiones', ''));
      selectedVersion = null;
    } else {
      const mobileView = window.matchMedia('(max-width: 700px)').matches;
      const activeVersion = versions.find(item => item.estado === 'actual');
      const requestedVersion = versions.find(item => Number(item.id) === Number(preferredVersionId));
      selectedVersion = mobileView ? (activeVersion || null) : (requestedVersion || activeVersion || versions[0]);
      versionSelect.value = selectedVersion ? String(selectedVersion.id) : '';
    }
    refreshControls();
    await loadData();
  }
  async function chooseDeposit(depositoId, preferredVersionId = null) {
    selectedDeposit = deposits.find(item => Number(item.id) === Number(depositoId)) || null;
    if (!selectedDeposit) return;
    depositoSelect.value = String(selectedDeposit.id);
    refreshControls();
    await loadVersions(selectedDeposit.id, preferredVersionId);
  }
  async function initializeContext() {
    deposits = await api('/depositos', { cache: 'no-store' });
    if (!Array.isArray(deposits)) throw new Error('No se pudo obtener la lista de depositos.');
    deposits.sort((first, second) => Number(second.id) - Number(first.id));
    depositoSelect.replaceChildren(...deposits.map(item => new Option(item.nombre, String(item.id))));
    if (!deposits.length) {
      depositoSelect.add(new Option('No hay depositos', ''));
      versionSelect.replaceChildren(new Option('Sin versiones', ''));
      selectedDeposit = null; selectedVersion = null; refreshControls(); await loadData(); return;
    }
    const params = new URLSearchParams(location.search);
    const requestedDeposit = deposits.find(item => Number(item.id) === Number(params.get('depositoId')));
    const groups = await Promise.all(deposits.map(async item => ({
      deposit: item,
      loads: await request(`/cargas?depositoId=${encodeURIComponent(item.id)}`).catch(() => [])
    })));
    const chosen = requestedDeposit || deposits[0];
    const chosenGroup = groups.find(group => Number(group.deposit.id) === Number(chosen.id));
    const requestedVersion = params.get('cargaId');
    const preferred = chosenGroup?.loads.find(load => Number(load.id) === Number(requestedVersion)) || chosenGroup?.loads.find(load => load.estado === 'actual');
    await chooseDeposit(chosen.id, preferred?.id);
  }
  function readAuditSnapshot(value) {
    if (!value) return {};
    let data = value;
    if (typeof data !== 'object') { try { data = JSON.parse(data); } catch { return {}; } }
    return { ID: data.ID ?? data.id, Codigo: data.Codigo ?? data.codigo, Cantidad: data.Cantidad ?? data.cantidad, Obra: data.Obra ?? data.obra, Ubicacion: data.Ubicacion ?? data.ubicacion, Observacion: data.Observacion ?? data.observacion };
  }
  function auditDate(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? String(value ?? '') : new Intl.DateTimeFormat('es-PY', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
  }
  function renderAuditEvent(event) {
    const before = readAuditSnapshot(event.Anterior);
    const after = readAuditSnapshot(event.Nuevo);
    const labels = { Codigo: 'Codigo', Cantidad: 'Cantidad', Obra: 'Obra', Ubicacion: 'Ubicacion', Observacion: 'Observacion' };
    const changed = Object.keys(labels).filter(key => String(before[key] ?? '') !== String(after[key] ?? ''));
    const actionLabels = { crear: 'Articulo registrado', actualizar: 'Articulo modificado', ajustar_cantidad: 'Cantidad ajustada' };
    let detail;
    if (event.Accion === 'crear') detail = `Alta con cantidad ${esc(after.Cantidad ?? 0)}; obra: ${esc(after.Obra || '-')} ; observacion: ${esc(after.Observacion || '-')}`;
    else if (changed.length) detail = changed.map(key => {
      const prior = before[key] ?? '-'; const next = after[key] ?? '-';
      const delta = key === 'Cantidad' && event.Accion === 'ajustar_cantidad' ? ` (${Number(next) - Number(prior) > 0 ? '+' : ''}${Number(next) - Number(prior)})` : '';
      return `<span class="libre-audit-diff"><b>${labels[key]}:</b> ${esc(prior)} <span aria-hidden="true">&rarr;</span> <strong>${esc(next)}</strong>${esc(delta)}</span>`;
    }).join(' ');
    else detail = 'Modificacion registrada';
    return `<tr><td>${esc(auditDate(event.CreadoEn))}</td><td>${esc(event.Usuario || '-')}</td><td><span class="libre-audit-action">${actionLabels[event.Accion]}</span></td><td>${esc(event.Codigo || after.Codigo || before.Codigo || '-')}<small class="libre-audit-item-id">Registro #${esc(event.ItemId ?? '-')}</small></td><td>${esc(after.Ubicacion ?? before.Ubicacion ?? '-')}</td><td class="libre-audit-detail">${detail}</td></tr>`;
  }
  function exportReport() {
    try {
      const now = new Date();
      const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      const slug = (selectedVersion?.nombre || 'inventario-libre').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase();
      window.exportarReporteDepositoExcel({ filename: `inventario-libre-${slug}-${date}.xlsx`, sheetName: selectedVersion?.nombre || 'Inventario libre', headers: ['Obra', 'Codigo', 'Cantidad', 'Ubicacion', 'Observacion'], rows: rows.map(item => [item.Obra ?? '', item.Codigo ?? '', Number(item.Cantidad) || 0, item.Ubicacion ?? '', item.Observacion ?? '']), widths: [28, 20, 14, 34, 48] });
    } catch (error) { status.textContent = error.message || 'No se pudo exportar el archivo Excel.'; status.classList.add('libre-status-error'); }
  }
  function openField(item, field, label) {
    if (!canEdit) return;
    editingItem = item; editingField = field; fieldError.textContent = '';
    const isQuantity = field === 'cantidad';
    document.getElementById('inventario-modal-title').textContent = isQuantity ? `Actualizar cantidad contada (actual: ${item.Cantidad})` : `Actualizar ${label}`;
    document.getElementById('inventario-modal-info').textContent = `${item.Codigo} - ${item.Ubicacion || item.Obra || 'sin ubicacion'}`;
    document.getElementById('inventario-modal-label').textContent = isQuantity ? 'Cantidad a sumar o restar' : 'Nuevo valor';
    const help = document.getElementById('inventario-modal-help');
    help.hidden = !isQuantity;
    help.textContent = 'Ingresa un valor positivo para sumar o negativo para restar. Ejemplos: 5 suma 5; -1 resta 1.';
    fieldInput.type = isQuantity ? 'number' : 'text'; fieldInput.step = isQuantity ? 'any' : '';
    fieldInput.maxLength = field === 'codigo' ? 50 : field === 'obra' ? 255 : 5000;
    fieldInput.value = isQuantity ? '' : (item[{codigo:'Codigo', obra:'Obra', ubicacion:'Ubicacion', observacion:'Observacion'}[field]] ?? '');
    fieldModal.style.display = 'flex'; fieldModal.setAttribute('aria-hidden', 'false'); fieldInput.focus({ preventScroll: true });
  }
  function closeField() { if (!fieldModal) return; fieldModal.style.display = 'none'; fieldModal.setAttribute('aria-hidden', 'true'); editingItem = null; editingField = null; }
  body?.addEventListener('click', event => {
    const input = event.target.closest('.libre-input--modal');
    if (!input || !canEdit) return;
    const item = rows.find(row => String(row.ID) === input.closest('tr')?.dataset.itemId);
    if (item) openField(item, input.dataset.field, input.dataset.label);
  });
  body?.addEventListener('keydown', event => { if ((event.key === 'Enter' || event.key === ' ') && event.target.matches('.libre-input--modal')) { event.preventDefault(); event.target.click(); } });
  configureSortableHeaders();
  searchInput?.addEventListener('input', () => { currentPage = 1; renderItemRows(); });
  previousPageButton?.addEventListener('click', () => { if (currentPage > 1) { currentPage -= 1; renderItemRows(); } });
  nextPageButton?.addEventListener('click', () => {
    const term = normalizeSearch(searchInput?.value);
    const filteredCount = term ? rows.filter(item => [item.Obra, item.Codigo, item.Ubicacion].some(value => normalizeSearch(value).includes(term))).length : rows.length;
    if (currentPage < Math.ceil(filteredCount / pageSize)) { currentPage += 1; renderItemRows(); }
  });
  if (searchInput) {
    window.addEventListener('beforeprint', () => renderItemRows(true));
    window.addEventListener('afterprint', () => renderItemRows());
  }
  depositoSelect?.addEventListener('change', () => chooseDeposit(depositoSelect.value).catch(error => { status.textContent = error.message; }));
  versionSelect?.addEventListener('change', async () => { selectedVersion = versions.find(item => String(item.id) === versionSelect.value) || null; refreshControls(); await loadData(); });
  addButton?.addEventListener('click', () => {
    if (!canEdit) return; addStatus.textContent = ''; addForm.reset(); addForm.elements.cantidad.value = '0'; addModal.setAttribute('aria-hidden', 'false'); addForm.elements.codigo.focus();
  });
  document.getElementById('libre-close')?.addEventListener('click', () => addModal.setAttribute('aria-hidden', 'true'));
  addModal?.addEventListener('click', event => { if (event.target === addModal) addModal.setAttribute('aria-hidden', 'true'); });
  addForm?.addEventListener('submit', async event => {
    event.preventDefault(); addStatus.textContent = '';
    const item = Object.fromEntries(new FormData(addForm)); item.cantidad = Number(item.cantidad); item.depositoId = selectedDeposit?.id; item.cargaId = selectedVersion?.id;
    if (addingItem) return;
    const code = normalizeSearch(item.codigo);
    const obra = normalizeSearch(item.obra);
    const existingItem = rows.find(row => normalizeSearch(row.Codigo) === code && normalizeSearch(row.Obra) === obra);
    if (existingItem) {
      if (window.confirm(`Ya existe una entrada para obra ${existingItem.Obra || '(sin obra)'} y código ${existingItem.Codigo}. No se agregará otra fila. ¿Quieres actualizar solo la cantidad contada?`)) {
        addModal.setAttribute('aria-hidden', 'true');
        openField(existingItem, 'cantidad', 'Cantidad');
      } else {
        addStatus.textContent = 'No se agregó una nueva fila. Si hace falta, puedes actualizar solo la cantidad de la entrada existente.';
      }
      return;
    }
    addingItem = true;
    const saveButton = addForm.querySelector('button[type="submit"]');
    if (saveButton) saveButton.disabled = true;
    try {
      await request('', { method: 'POST', headers: API_JSON_HEADERS, body: JSON.stringify(item) });
      addModal.setAttribute('aria-hidden', 'true');
      await loadVersions(selectedDeposit.id, selectedVersion.id);
    } catch (error) { addStatus.textContent = error.message; }
    finally { addingItem = false; if (saveButton) saveButton.disabled = false; }
  });
  newVersionButton?.addEventListener('click', () => { versionStatus.textContent = ''; versionForm.reset(); versionModal.setAttribute('aria-hidden', 'false'); versionForm.elements.nombre.focus(); });
  document.getElementById('libre-version-close')?.addEventListener('click', () => versionModal.setAttribute('aria-hidden', 'true'));
  versionModal?.addEventListener('click', event => { if (event.target === versionModal) versionModal.setAttribute('aria-hidden', 'true'); });
  versionForm?.addEventListener('submit', async event => {
    event.preventDefault(); versionStatus.textContent = '';
    try {
      const created = await request('/cargas', { method: 'POST', headers: API_JSON_HEADERS, body: JSON.stringify({ depositoId: selectedDeposit?.id, nombre: new FormData(versionForm).get('nombre') }) });
      versionModal.setAttribute('aria-hidden', 'true'); await loadVersions(selectedDeposit.id, created.id);
    } catch (error) { versionStatus.textContent = error.message; }
  });
  restoreVersionButton?.addEventListener('click', async () => {
    if (!selectedVersion || selectedVersion.estado !== 'historial') return;
    if (!window.confirm(`Restaurar "${selectedVersion.nombre}" como version actual? La version actual pasara al historial.`)) return;
    try { await request(`/cargas/${encodeURIComponent(selectedVersion.id)}/activar`, { method: 'POST', headers: API_JSON_HEADERS, body: JSON.stringify({}) }); await loadVersions(selectedDeposit.id, selectedVersion.id); }
    catch (error) { status.textContent = error.message; }
  });
  toggleWriteButton?.addEventListener('click', async () => {
    if (!selectedDeposit || !canManageVersions) return;
    const writable = !(Number(selectedDeposit.permite_escritura) === 1 || selectedDeposit.permite_escritura === true);
    if (!writable && !window.confirm(`Bloquear la escritura para ${selectedDeposit.nombre}?`)) return;
    toggleWriteButton.disabled = true;
    try {
      await api(`/depositos/${encodeURIComponent(selectedDeposit.id)}/escritura`, { method: 'PATCH', headers: API_JSON_HEADERS, body: JSON.stringify({ permiteEscritura: writable }) });
      selectedDeposit.permite_escritura = writable ? 1 : 0;
      refreshControls(); renderItemRows();
    } catch (error) { status.textContent = error.message; }
    finally { toggleWriteButton.disabled = false; }
  });
  fieldForm?.addEventListener('submit', async event => {
    event.preventDefault();
    if (!editingItem || !editingField || !canEdit) return;
    const value = fieldInput.value.trim(); if (!value) return;
    const save = document.getElementById('inventario-modal-save'); save.disabled = true; fieldError.textContent = '';
    try {
      const payload = editingField === 'cantidad' ? { cantidadIncremento: value } : { [editingField]: value };
      await request(`/${encodeURIComponent(editingItem.ID)}?${contextQuery()}`, { method: 'PUT', headers: API_JSON_HEADERS, body: JSON.stringify(payload) });
      closeField(); await loadVersions(selectedDeposit.id, selectedVersion.id);
    } catch (error) { fieldError.textContent = error.message; }
    finally { save.disabled = false; }
  });
  document.getElementById('inventario-modal-close')?.addEventListener('click', closeField);
  document.getElementById('inventario-modal-cancel')?.addEventListener('click', closeField);
  fieldModal?.addEventListener('click', event => { if (event.target === fieldModal) closeField(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') { closeField(); addModal?.setAttribute('aria-hidden', 'true'); versionModal?.setAttribute('aria-hidden', 'true'); } });
  exportButton?.addEventListener('click', exportReport);
  initializeContext().catch(error => { status.textContent = error.message; status.classList.add('libre-status-error'); });
})();

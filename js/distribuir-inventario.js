'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const depotSelect = $('distribution-depot');
  const versionSelect = $('distribution-version');
  const countInput = $('distribution-count');
  const generateButton = $('distribution-generate');
  const status = $('distribution-status');
  const isAdministrator = sessionStorage.getItem('deposito_rol') === 'administrador';
  let depots = [];
  let versions = [];
  let selectedDepot = null;
  let selectedVersion = null;
  let counters = [];
  let assignments = [];
  let savedPlan = null;
  let replacingSavedPlan = false;
  let assignmentSnapshotComplete = true;
  const isActive = user => user.activo === true || Number(user.activo) === 1;
  const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  async function getJson(path) {
    const response = await API_FETCH(path, { cache: 'no-store' });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || `HTTP ${response.status}`);
    return data;
  }
  function setStatus(message, error = false) {
    status.textContent = message;
    status.classList.toggle('is-error', error);
  }
  function refreshGenerateState() {
    const count = Number(countInput.value);
    generateButton.disabled = !isAdministrator || !(selectedDepot && selectedVersion && counters.length &&
      Number.isInteger(count) && count > 0 && count <= counters.length);
  }
  function renderVersions() {
    versionSelect.replaceChildren();
    if (!versions.length) {
      versionSelect.add(new Option('Sin versiones disponibles', ''));
      selectedVersion = null;
      return;
    }
    versions.forEach(version => {
      const date = version.creadoEn ? ` · ${String(version.creadoEn).slice(0,16)}` : '';
      const file = version.nombreArchivo ? ` · ${version.nombreArchivo}` : '';
      versionSelect.add(new Option(`${version.estado === 'actual' ? 'Actual' : 'Historial'} · ${version.totalFilas} filas${date}${file}`, version.id));
    });
    selectedVersion = versions.find(v => v.estado === 'actual') || versions[0];
    versionSelect.value = String(selectedVersion.id);
  }
  async function loadVersions(depotId) {
    versionSelect.disabled = true;
    const data = await getJson(`/inventario/cargas?depositoId=${encodeURIComponent(depotId)}`);
    if (!Array.isArray(data)) throw new Error('La lista de versiones no tiene el formato esperado.');
    versions = data;
    renderVersions();
    versionSelect.disabled = false;
    $('distribution-results').hidden = true;
    savedPlan = null;
    replacingSavedPlan = false;
    $('distribution-overwrite-note').hidden = true;
    if (selectedVersion) await loadSavedPlan();
    refreshGenerateState();
  }
  async function loadSavedPlan() {
    const params = new URLSearchParams({ depositoId: String(selectedDepot.id), cargaId: String(selectedVersion.id) });
    savedPlan = await getJson(`/inventario/repartos?${params}`);
    replacingSavedPlan = Boolean(savedPlan);
    assignmentSnapshotComplete = !savedPlan || savedPlan.articulosCompleto === true;
    $('distribution-overwrite-note').hidden = !replacingSavedPlan;
    $('distribution-save').textContent = replacingSavedPlan ? 'Sobrescribir reparto guardado' : 'Guardar asignaciones';
    if (!savedPlan) return;
    countInput.value = String(savedPlan.contadorCount);
    const teams = Array.from({ length: savedPlan.contadorCount }, (_, index) => {
      const numero = index + 1;
      const savedCounter = savedPlan.contadores.find(item => Number(item.numero) === numero);
      const user = counters.find(item => String(item.id) === String(savedCounter?.usuarioId));
      return { number: numero, load: 0, locations: [], unlocatedCodes: [], user: user || (savedCounter ? {
        id: savedCounter.usuarioId ?? '', nombre: savedCounter.nombre, username: savedCounter.username,
        activo: savedCounter.activo, rol: savedCounter.rol
      } : null) };
    });
    const locations = [];
    if (assignmentSnapshotComplete) {
      const groups = new Map();
      savedPlan.articulos.forEach(item => {
        const team = teams[Number(item.contadorNumero) - 1];
        if (!team) return;
        team.load += 1;
        if (item.ubicacionSnapshot === null) {
          team.unlocatedCodes.push(String(item.codigo));
          return;
        }
        const key = `${team.number}\u0000${item.ubicacionSnapshot}`;
        if (!groups.has(key)) groups.set(key, {
          name: item.ubicacionSnapshot, count: 0, items: [], team: team.number
        });
        const location = groups.get(key);
        location.count += 1;
        location.items.push({ Codigo: String(item.codigo), Ubicacion: item.ubicacionSnapshot });
      });
      for (const location of groups.values()) {
        teams[location.team - 1].locations.push(location);
        locations.push(location);
      }
    } else {
      savedPlan.ubicaciones.forEach(item => {
        const location = {
          name: item.ubicacion, count: Number(item.items), team: Number(item.contadorNumero)
        };
        const team = teams[location.team - 1];
        if (team) { team.locations.push(location); team.load += location.count; }
        locations.push(location);
      });
    }
    teams.forEach(team => {
      if (!team.unlocatedCodes.length) return;
      const location = {
        name: 'Artículos sin ubicación (asignados individualmente)',
        count: team.unlocatedCodes.length,
        team: team.number,
        sinUbicacion: true
      };
      team.locations.push(location);
      locations.push(location);
    });
    render({ teams, locations });
    $('distribution-save').disabled = true;
    setStatus(!assignmentSnapshotComplete
      ? 'Este reparto guardado no conserva las ubicaciones y asignaciones por artículo. Genera y sobrescribe el reparto para fijar la asignación actual.'
      : `Asignación guardada el ${String(savedPlan.actualizadoEn || savedPlan.creadoEn).slice(0, 16)}.`);
  }
  async function loadAllInventory() {
    const all = [];
    const limit = 500;
    let offset = 0;
    while (true) {
      const params = new URLSearchParams({ limit: String(limit), offset: String(offset), depositoId: String(selectedDepot.id), sortBy: 'Codigo', sortOrder: 'asc' });
      if (selectedVersion) params.set('cargaId', String(selectedVersion.id));
      const result = await getJson(`/inventario/paginadas?${params}`);
      if (!Array.isArray(result.rows)) throw new Error('La respuesta del inventario no tiene el formato esperado.');
      all.push(...result.rows);
      offset += result.rows.length;
      if (!result.rows.length || offset >= Number(result.total)) break;
    }
    return all;
  }
  function render(result) {
    assignments = result.teams;
    const totalItems = result.locations.reduce((sum, location) => sum + location.count, 0);
    const locatedCount = result.locations.filter(location => !location.sinUbicacion).length;
    const unlocatedCount = result.teams.reduce((sum, team) => sum + team.unlocatedCodes.length, 0);
    $('distribution-summary').textContent = `${totalItems.toLocaleString('es')} artículos · ${locatedCount.toLocaleString('es')} ubicaciones · ${unlocatedCount.toLocaleString('es')} artículos sin ubicación repartidos individualmente · ${result.teams.length} contadores`;
    $('distribution-teams').innerHTML = result.teams.map(team => `
      <article class="distribution-team"><div class="distribution-team-top"><div><h3>Contador ${team.number}</h3><p>${team.load.toLocaleString('es')} artículos · ${team.locations.filter(location => !location.sinUbicacion).length} ubicaciones</p></div></div>
      ${isAdministrator
        ? `<label>Usuario asignado<select data-team="${team.number}"><option value="">Seleccionar contador…</option>${counters.map(user => `<option value="${user.id}"${String(team.user?.id) === String(user.id) ? ' selected' : ''}>${escapeHtml(user.nombre)} (${escapeHtml(user.username)})</option>`).join('')}${team.user && !counters.some(user => String(user.id) === String(team.user.id)) ? `<option value="${escapeHtml(team.user.id)}" selected disabled>${escapeHtml(team.user.nombre)} (${escapeHtml(team.user.username)}) · inactivo</option>` : ''}</select></label>`
        : `<p class="distribution-assignee"><strong>Usuario asignado:</strong> ${team.user ? `${escapeHtml(team.user.nombre)} (${escapeHtml(team.user.username)})` : 'Sin asignar'}</p>`}
      <ul>${team.locations.map(location => `<li>${escapeHtml(location.name)} <span>${location.count}</span></li>`).join('') || '<li class="empty-location">Sin ubicaciones asignadas</li>'}</ul></article>`).join('');
    const teamByNumber = new Map(result.teams.map(team => [team.number, team]));
    $('distribution-location-rows').innerHTML = result.locations.map(location => {
      const user = teamByNumber.get(location.team)?.user;
      const userName = user ? `${user.nombre} (${user.username})` : 'Sin asignar';
      return `<tr><td>${escapeHtml(location.name)}</td><td>${location.count.toLocaleString('es')}</td><td>Contador ${location.team}</td><td data-team-user="${location.team}">${escapeHtml(userName)}</td></tr>`;
    }).join('') || '<tr><td colspan="4">El inventario no tiene ítems.</td></tr>';
    $('distribution-results').hidden = false;
    $('distribution-save').hidden = !isAdministrator;
    updateSaveState();
  }
  function updateSaveState() {
    const selects = [...$('distribution-teams').querySelectorAll('select[data-team]')];
    $('distribution-save').disabled = !assignmentSnapshotComplete || !selects.length ||
      selects.some(select => !select.value || select.selectedOptions[0]?.disabled);
  }
  $('distribution-teams').addEventListener('change', event => {
    if (!event.target.matches('select[data-team]')) return;
    const team = assignments.find(item => item.number === Number(event.target.dataset.team));
    const user = counters.find(item => String(item.id) === event.target.value);
    team.user = user || null;
    document.querySelectorAll(`[data-team-user="${team.number}"]`).forEach(cell => {
      cell.textContent = user ? `${user.nombre} (${user.username})` : 'Sin asignar';
    });
    updateSaveState();
  });
  depotSelect.addEventListener('change', async () => {
    selectedDepot = depots.find(item => String(item.id) === depotSelect.value) || null;
    selectedVersion = null;
    assignmentSnapshotComplete = true;
    if (!selectedDepot) return;
    try {
      assignments = [];
      await loadVersions(selectedDepot.id);
      if (!savedPlan) setStatus(isAdministrator
        ? 'Selecciona cuántos contadores participarán y genera el reparto.'
        : 'No hay un reparto guardado para este depósito.');
    }
    catch (error) { setStatus(error.message, true); }
  });
  versionSelect.addEventListener('change', async () => {
    selectedVersion = versions.find(item => String(item.id) === versionSelect.value) || null;
    $('distribution-results').hidden = true;
    assignments = [];
    savedPlan = null;
    assignmentSnapshotComplete = true;
    if (selectedVersion && selectedDepot) {
      try {
        await loadSavedPlan();
        if (!savedPlan) setStatus(isAdministrator
          ? 'Selecciona cuántos contadores participarán y genera el reparto.'
          : 'No hay un reparto guardado para esta versión.');
      } catch (error) { setStatus(error.message || 'No se pudo consultar el reparto guardado.', true); }
    }
    refreshGenerateState();
  });
  countInput.addEventListener('input', refreshGenerateState);
  generateButton.addEventListener('click', async () => {
    if (!isAdministrator) return;
    generateButton.disabled = true;
    $('distribution-results').hidden = true;
    setStatus('Cargando el inventario y calculando el balanceo…');
    try {
      const rows = await loadAllInventory();
      const next = DepositoDistribucionBalance.balance(rows, Number(countInput.value));
      const wasSavedPlan = replacingSavedPlan;
      const previousUsers = new Map(assignments.map(team => [team.number, team.user]));
      next.teams.forEach(team => { team.user = previousUsers.get(team.number) || null; });
      render(next);
      savedPlan = null;
      assignmentSnapshotComplete = true;
      $('distribution-save').textContent = wasSavedPlan ? 'Sobrescribir reparto guardado' : 'Guardar asignaciones';
      $('distribution-overwrite-note').hidden = !wasSavedPlan;
      setStatus(wasSavedPlan
        ? `Reparto recalculado para «${selectedDepot.nombre}». Al guardarlo se reemplazará la asignación anterior.`
        : `Reparto calculado para «${selectedDepot.nombre}». Guarda las asignaciones para conservarlas en el backend.`);
    } catch (error) { setStatus(error.message || 'No se pudo generar el reparto.', true); }
    finally { refreshGenerateState(); }
  });
  $('distribution-save').addEventListener('click', async () => {
    if (!isAdministrator) return;
    const saveButton = $('distribution-save');
    saveButton.disabled = true;
    setStatus('Guardando las asignaciones…');
    try {
      const response = await API_FETCH('/inventario/repartos', {
        method: 'PUT', headers: API_JSON_HEADERS,
        body: JSON.stringify({
          depositoId: selectedDepot.id,
          cargaId: selectedVersion.id,
          contadorCount: assignments.length,
          contadores: assignments.map(team => ({ numero: team.number, usuarioId: Number(team.user?.id) })),
          ubicaciones: assignments.flatMap(team => team.locations.filter(location => !location.sinUbicacion)
            .map(location => ({ ubicacion: location.name, contadorNumero: team.number }))),
          articulos: assignments.flatMap(team => [
            ...team.locations.filter(location => !location.sinUbicacion).flatMap(location =>
              location.items.map(item => ({
                codigo: String(item.Codigo), ubicacion: location.name, contadorNumero: team.number
              }))
            ),
            ...team.unlocatedCodes.map(codigo => ({
              codigo, ubicacion: null, contadorNumero: team.number
            }))
          ])
        })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || `HTTP ${response.status}`);
      savedPlan = result;
      replacingSavedPlan = true;
      assignmentSnapshotComplete = true;
      $('distribution-overwrite-note').hidden = false;
      $('distribution-save').textContent = 'Sobrescribir reparto guardado';
      saveButton.disabled = true;
      setStatus(`Asignaciones guardadas en el backend para «${selectedDepot.nombre}».`);
    } catch (error) {
      setStatus(error.message || 'No se pudieron guardar las asignaciones.', true);
      updateSaveState();
    }
  });
  $('distribution-print').addEventListener('click', () => window.print());

  async function initialize() {
    if (!sessionStorage.getItem('deposito_token')) {
      setStatus('Inicia sesión con una cuenta de auditor o administrador para consultar el reparto.', true);
      return;
    }
    try {
      const [depotData, usersData] = await Promise.all([
        getJson('/depositos'),
        isAdministrator ? getJson('/usuarios') : Promise.resolve([])
      ]);
      if (!Array.isArray(depotData) || !Array.isArray(usersData)) throw new Error('La respuesta de depósitos o usuarios no tiene el formato esperado.');
      depots = depotData;
      counters = usersData.filter(user => user.rol === 'contador' && isActive(user));
      depotSelect.replaceChildren();
      if (!depots.length) depotSelect.add(new Option('No hay depósitos', ''));
      depots.forEach(depot => depotSelect.add(new Option(depot.nombre, String(depot.id))));
      countInput.max = String(Math.max(1, counters.length));
      countInput.value = String(Math.min(2, Math.max(1, counters.length)));
      if (!isAdministrator) {
        countInput.closest('label').hidden = true;
        generateButton.hidden = true;
        $('distribution-save').hidden = true;
        setStatus('Vista de consulta: puedes revisar la asignación de todos los contadores.');
      } else if (!counters.length) setStatus('No hay usuarios activos con rol Contador. Registra o activa contadores antes de generar el reparto.', true);
      if (depots.length) { depotSelect.value = String(depots[0].id); depotSelect.dispatchEvent(new Event('change')); }
      refreshGenerateState();
    } catch (error) { setStatus(error.message || 'No se pudieron cargar los datos.', true); }
  }
  initialize();
})();

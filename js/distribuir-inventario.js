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
    if (selectedVersion) await loadSavedPlan();
    refreshGenerateState();
  }
  async function loadSavedPlan() {
    const params = new URLSearchParams({ depositoId: String(selectedDepot.id), cargaId: String(selectedVersion.id) });
    savedPlan = await getJson(`/inventario/repartos?${params}`);
    if (!savedPlan) return;
    countInput.value = String(savedPlan.contadorCount);
    const teams = Array.from({ length: savedPlan.contadorCount }, (_, index) => {
      const numero = index + 1;
      const savedCounter = savedPlan.contadores.find(item => Number(item.numero) === numero);
      const user = counters.find(item => String(item.id) === String(savedCounter?.usuarioId));
      return { number: numero, load: 0, locations: [], user: user || (savedCounter ? {
        id: savedCounter.usuarioId ?? '', nombre: savedCounter.nombre, username: savedCounter.username,
        activo: savedCounter.activo, rol: savedCounter.rol
      } : null) };
    });
    const locations = savedPlan.ubicaciones.map(item => ({
      name: item.ubicacion,
      count: Number(item.items),
      team: Number(item.contadorNumero)
    }));
    locations.forEach(location => {
      const team = teams[location.team - 1];
      if (team) { team.locations.push(location); team.load += location.count; }
    });
    render({ teams, locations });
    $('distribution-save').disabled = true;
    setStatus(`Asignación guardada el ${String(savedPlan.actualizadoEn || savedPlan.creadoEn).slice(0, 16)}.`);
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
  function balance(rows, count) {
    const groups = new Map();
    rows.forEach(row => {
      const location = String(row.Ubicacion ?? '').trim() || 'Sin ubicación';
      if (!groups.has(location)) groups.set(location, []);
      groups.get(location).push(row);
    });
    const locations = [...groups].map(([name, items]) => ({ name, count: items.length, items }))
      .sort((a,b) => b.count - a.count || a.name.localeCompare(b.name, 'es'));
    const teams = Array.from({ length: count }, (_, index) => ({ number: index + 1, load: 0, locations: [] }));
    locations.forEach(location => {
      const team = teams.reduce((min, current) => current.load < min.load ? current : min);
      team.locations.push(location);
      team.load += location.count;
      location.team = team.number;
    });
    return { teams, locations };
  }
  function render(result) {
    assignments = result.teams;
    const totalItems = result.locations.reduce((sum, location) => sum + location.count, 0);
    $('distribution-summary').textContent = `${totalItems.toLocaleString('es')} ítems · ${result.locations.length.toLocaleString('es')} ubicaciones · ${result.teams.length} contadores en el reparto`;
    $('distribution-teams').innerHTML = result.teams.map(team => `
      <article class="distribution-team"><div class="distribution-team-top"><div><h3>Contador ${team.number}</h3><p>${team.load.toLocaleString('es')} ítems · ${team.locations.length} ubicaciones</p></div></div>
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
    $('distribution-save').disabled = !selects.length || selects.some(select => !select.value || select.selectedOptions[0]?.disabled);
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
      const next = balance(rows, Number(countInput.value));
      const previousUsers = new Map(assignments.map(team => [team.number, team.user]));
      next.teams.forEach(team => { team.user = previousUsers.get(team.number) || null; });
      render(next);
      savedPlan = null;
      setStatus(`Reparto calculado para «${selectedDepot.nombre}». Guarda las asignaciones para conservarlas en el backend.`);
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
          ubicaciones: assignments.flatMap(team => team.locations.map(location => ({ ubicacion: location.name, contadorNumero: team.number })))
        })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || `HTTP ${response.status}`);
      savedPlan = result;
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

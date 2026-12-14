(() => {
  const badges = document.getElementById('maintenanceNotificationBadges');
  const drawer = document.getElementById('maintenanceNotificationsDrawer');
  const backdrop = document.getElementById('maintenanceNotificationsBackdrop');
  if (!badges || !drawer || typeof API_FETCH !== 'function') return;

  const list = document.getElementById('maintenanceNotificationsList');
  const title = document.getElementById('maintenanceNotificationsTitle');
  const subtitle = document.getElementById('maintenanceNotificationsSubtitle');
  const buttons = [...badges.querySelectorAll('[data-notification-type]')];
  let refreshTimer = 0;
  let requestId = 0;
  let activeType = '';

  function todayKey() {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Asuncion' }).format(new Date());
  }

  function setVisible(visible) {
    drawer.hidden = !visible;
    backdrop.hidden = !visible;
    drawer.setAttribute('aria-hidden', String(!visible));
    if (visible) document.getElementById('closeMaintenanceNotifications').focus();
  }

  function appendLine(card, label, value) {
    if (!value) return;
    const line = document.createElement('p');
    const strong = document.createElement('strong');
    strong.textContent = `${label}: `;
    line.append(strong, document.createTextNode(String(value)));
    card.append(line);
  }

  function render(rows, type) {
    list.replaceChildren();
    if (!rows.length) {
      const empty = document.createElement('p');
      empty.className = 'maintenance-notifications-empty';
      empty.textContent = 'No hay solicitudes para mostrar.';
      list.append(empty);
      return;
    }
    for (const row of rows) {
      const card = document.createElement('a');
      card.className = 'maintenance-notification-card';
      const target = new URL('mantenimiento/reportes/', window.location.origin);
      target.searchParams.set('vista', 'solicitudes');
      target.searchParams.set('orden', String(row.id));
      card.href = target.href;
      const heading = document.createElement('h3');
      heading.textContent = `Solicitud #${row.id}`;
      card.append(heading);
      appendLine(card, 'Equipo', row.maquina_equipo || row.nombre_declarado || 'Sin equipo declarado');
      appendLine(card, 'Avería', row.averia);
      if (type === 'vencidas') appendLine(card, 'Vencimiento', row.fecha_vencimiento ? new Date(row.fecha_vencimiento).toLocaleDateString('es-PY', { timeZone: 'America/Asuncion' }) : '');
      appendLine(card, 'Estado', row.progreso);
      list.append(card);
    }
  }

  async function refreshCounts() {
    if (!sessionStorage.getItem('token')) {
      badges.hidden = true;
      window.clearInterval(refreshTimer);
      refreshTimer = 0;
      return;
    }
    badges.hidden = false;
    try {
      const response = await API_FETCH(`/api/ordenes/notificaciones/resumen?fechaHoy=${encodeURIComponent(todayKey())}`, { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'No se pudieron actualizar los avisos.');
      for (const type of ['vencidas', 'reprogramadas']) {
        const count = Number(data[type]) || 0;
        const badge = badges.querySelector(`[data-notification-count="${type}"]`);
        badge.textContent = count > 99 ? '99+' : String(count);
        badge.hidden = count <= 0;
        badge.closest('button').setAttribute('aria-label', `${count} solicitudes ${type === 'vencidas' ? 'que vencen hoy o ya vencieron' : 'reprogramadas'}`);
      }
    } catch (error) { console.warn('No se pudieron actualizar los avisos de mantenimiento:', error); }
  }

  async function openDetails(type) {
    activeType = type;
    drawer.dataset.notificationType = type;
    title.textContent = type === 'vencidas' ? 'Vencen hoy o ya vencieron' : 'Solicitudes reprogramadas';
    subtitle.textContent = 'Selecciona una solicitud para verla en el reporte.';
    list.replaceChildren();
    const loading = document.createElement('p');
    loading.className = 'maintenance-notifications-empty';
    loading.textContent = 'Cargando solicitudes…';
    list.append(loading);
    setVisible(true);
    const currentRequest = ++requestId;
    try {
      const response = await API_FETCH(`/api/ordenes/notificaciones/detalles?tipo=${encodeURIComponent(type)}&fechaHoy=${encodeURIComponent(todayKey())}`, { cache: 'no-store' });
      const rows = await response.json();
      if (!response.ok || !Array.isArray(rows)) throw new Error(rows.error || 'No se pudieron cargar las solicitudes.');
      if (currentRequest === requestId && activeType === type) render(rows, type);
    } catch (error) {
      if (currentRequest !== requestId) return;
      list.replaceChildren();
      const message = document.createElement('p');
      message.className = 'maintenance-notifications-empty';
      message.textContent = error.message || 'No se pudieron cargar las solicitudes.';
      list.append(message);
    }
  }

  buttons.forEach(button => button.addEventListener('click', () => openDetails(button.dataset.notificationType)));
  document.getElementById('closeMaintenanceNotifications').addEventListener('click', () => setVisible(false));
  backdrop.addEventListener('click', () => setVisible(false));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !drawer.hidden) setVisible(false);
  });
  refreshCounts();
  refreshTimer = window.setInterval(refreshCounts, 120000);
  window.addEventListener('focus', refreshCounts);
})();

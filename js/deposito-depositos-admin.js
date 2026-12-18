'use strict';

(() => {
  const gate = document.getElementById('adminGate');
  const gateMessage = document.getElementById('adminGateMessage');
  const loginAdmin = document.getElementById('loginAdmin');
  const content = document.getElementById('adminContent');
  const form = document.getElementById('depositoForm');
  const createButton = document.getElementById('createDeposito');
  const formError = document.getElementById('formError');
  const notice = document.getElementById('adminNotice');
  const depositosList = document.getElementById('depositosList');
  const depositosCount = document.getElementById('depositosCount');
  let depositos = [];
  let rolActual = null;
  let checkingAccess = false;
  let changingWriteAccess = false;
  let changingFreeVersion = false;
  let requestNumber = 0;

  const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[character]));

  async function responseData(response) {
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || data.errores?.join(' ') || 'No se pudo completar la solicitud.');
    }
    return data;
  }

  function showNotice(message, success = false) {
    notice.textContent = message;
    notice.classList.toggle('success', success);
    notice.hidden = false;
  }

  function setFormError(message) {
    formError.textContent = message;
    formError.hidden = !message;
  }

  function renderDepositos() {
    depositosCount.textContent = `${depositos.length} depósito(s)`;
    if (!depositos.length) {
      depositosList.innerHTML = '<section class="users-card"><p>No hay depósitos activos.</p></section>';
      return;
    }

    depositosList.innerHTML = depositos.map(deposito => {
      const currentLoad = deposito.cargas.find(load => load.estado === 'actual');
      const loadRows = deposito.cargas.length
        ? deposito.cargas.map(load => {
          const current = load.estado === 'actual';
          const actions = current
            ? '<span class="user-status">Activa</span>'
            : rolActual === 'administrador'
              ? `<div class="user-actions">
                <button class="table-action" type="button" data-activate="${Number(load.id)}">Restaurar</button>
                <button class="table-action danger" type="button" data-delete="${Number(load.id)}">Eliminar</button>
              </div>`
              : '<span class="user-status inactive">Solo administración</span>';
          return `<tr>
            <td>${escapeHtml(load.nombreArchivo)}</td>
            <td>${Number(load.totalFilas)}</td>
            <td>${escapeHtml(load.creadoEn || '—')}</td>
            <td>${current ? '<span class="user-status">Actual</span>' : '<span class="user-status inactive">Historial</span>'}</td>
            <td>${actions}</td>
          </tr>`;
        }).join('')
        : '<tr><td class="empty-row" colspan="5">Este depósito todavía no tiene versiones de inventario.</td></tr>';

      const freeRows = deposito.cargasLibres.length
        ? deposito.cargasLibres.map(load => {
          const current = load.estado === 'actual';
          const actions = current
            ? '<span class="user-status">Activa</span>'
            : rolActual === 'administrador'
              ? `<div class="user-actions">
                <button class="table-action" type="button" data-activate-free="${Number(load.id)}">Restaurar</button>
                <button class="table-action danger" type="button" data-delete-free="${Number(load.id)}">Eliminar</button>
              </div>`
              : '<span class="user-status inactive">Solo administracion</span>';
          return `<tr>
            <td>${escapeHtml(load.nombre)}</td>
            <td>${Number(load.totalFilas)}</td>
            <td>${escapeHtml(load.creadoEn || 'â€”')}</td>
            <td>${current ? '<span class="user-status">Actual</span>' : '<span class="user-status inactive">Historial</span>'}</td>
            <td>${actions}</td>
          </tr>`;
        }).join('')
        : '<tr><td class="empty-row" colspan="5">Este deposito todavia no tiene versiones de inventario libre.</td></tr>';

      return `<section class="users-card">
        <div class="users-section-heading">
          <div>
            <h2>${escapeHtml(deposito.nombre)}</h2>
            <p>${currentLoad
              ? `Versión activa: ${escapeHtml(currentLoad.nombreArchivo)} (${Number(currentLoad.totalFilas)} filas)`
              : 'Sin una versión activa de inventario.'}</p>
            <p>Escritura ${Number(deposito.permite_escritura) === 1 || deposito.permite_escritura === true ? 'habilitada' : 'bloqueada'}.</p>
          </div>
          ${['auditor', 'administrador'].includes(rolActual) ? `<button class="table-action" type="button" data-toggle-write="${Number(deposito.id)}">${Number(deposito.permite_escritura) === 1 || deposito.permite_escritura === true ? 'Bloquear escritura' : 'Habilitar escritura'}</button>` : ''}
        </div>
        <div class="users-table-wrap">
          <table>
            <caption class="sr-only">Versiones del inventario de ${escapeHtml(deposito.nombre)}</caption>
            <thead>
              <tr><th>Archivo de origen</th><th>Filas</th><th>Fecha</th><th>Estado</th><th>Acciones</th></tr>
            </thead>
            <tbody>${loadRows}</tbody>
          </table>
        </div>
        <h3>Inventario libre</h3>
        <div class="users-table-wrap">
          <table>
            <caption class="sr-only">Versiones del inventario libre de ${escapeHtml(deposito.nombre)}</caption>
            <thead>
              <tr><th>Inventario</th><th>Filas</th><th>Fecha</th><th>Estado</th><th>Acciones</th></tr>
            </thead>
            <tbody>${freeRows}</tbody>
          </table>
        </div>
      </section>`;
    }).join('');
  }

  async function loadDepositos() {
    const result = await responseData(await API_FETCH('/depositos', { cache: 'no-store' }));
    depositos = await Promise.all(result.map(async deposito => ({
      ...deposito,
      cargas: await responseData(await API_FETCH(
        `/inventario/cargas?depositoId=${encodeURIComponent(deposito.id)}`,
        { cache: 'no-store' }
      )),
      cargasLibres: await responseData(await API_FETCH(
        `/inventario-libre/cargas?depositoId=${encodeURIComponent(deposito.id)}`,
        { cache: 'no-store' }
      ))
    })));
    renderDepositos();
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    setFormError('');
    createButton.disabled = true;
    const nombre = new FormData(form).get('nombre').trim();
    try {
      await responseData(await API_FETCH('/depositos', {
        method: 'POST',
        headers: API_JSON_HEADERS,
        body: JSON.stringify({ nombre })
      }));
      form.reset();
      showNotice(`Se creó el depósito “${nombre}”.`, true);
      await loadDepositos();
    } catch (error) {
      setFormError(error instanceof TypeError
        ? 'No se pudo conectar con el servicio de Depósito.'
        : error.message);
    } finally {
      createButton.disabled = false;
    }
  });

  depositosList.addEventListener('click', async event => {
    if (!(event.target instanceof Element)) return;
    const freeActivateButton = event.target.closest('[data-activate-free]');
    if (freeActivateButton) {
      if (changingFreeVersion || rolActual !== 'administrador') return;
      const cargaId = Number(freeActivateButton.dataset.activateFree);
      const deposito = depositos.find(item => item.cargasLibres.some(load => Number(load.id) === cargaId));
      const load = deposito?.cargasLibres.find(item => Number(item.id) === cargaId);
      if (!load || load.estado !== 'historial') return;
      if (!await window.siteDialog.confirm(
        `¿Restaurar “${load.nombre}” como versión actual del inventario libre? La versión actual pasará al historial.`
      )) return;
      changingFreeVersion = true;
      freeActivateButton.disabled = true;
      try {
        await responseData(await API_FETCH(`/inventario-libre/cargas/${encodeURIComponent(cargaId)}/activar`, {
          method: 'POST', headers: API_JSON_HEADERS, body: JSON.stringify({})
        }));
        showNotice(`Se restauró la versión libre “${load.nombre}” en ${deposito.nombre}.`, true);
        await loadDepositos();
      } catch (error) {
        showNotice(error.message || 'No se pudo restaurar la versión del inventario libre.');
        freeActivateButton.disabled = false;
      } finally { changingFreeVersion = false; }
      return;
    }
    const freeDeleteButton = event.target.closest('[data-delete-free]');
    if (freeDeleteButton) {
      if (rolActual !== 'administrador') return;
      const cargaId = Number(freeDeleteButton.dataset.deleteFree);
      const deposito = depositos.find(item => item.cargasLibres.some(load => Number(load.id) === cargaId));
      const load = deposito?.cargasLibres.find(item => Number(item.id) === cargaId);
      if (!load || load.estado !== 'historial') return;
      if (!await window.siteDialog.confirm(
        `¿Eliminar permanentemente el inventario libre historico “${load.nombre}” y sus ${Number(load.totalFilas)} filas? Se conservara el registro de eliminacion en la auditoria.`
      )) return;
      freeDeleteButton.disabled = true;
      try {
        const result = await responseData(await API_FETCH(`/inventario-libre/cargas/${encodeURIComponent(cargaId)}`, {
          method: 'DELETE'
        }));
        showNotice(`Se elimino “${load.nombre}”; se quitaron ${result.filasEliminadas} filas.`, true);
        await loadDepositos();
      } catch (error) {
        showNotice(error.message || 'No se pudo eliminar la version del inventario libre.');
        freeDeleteButton.disabled = false;
      }
      return;
    }
    const writeButton = event.target.closest('[data-toggle-write]');
    if (writeButton) {
      const deposito = depositos.find(item => Number(item.id) === Number(writeButton.dataset.toggleWrite));
      if (!deposito || changingWriteAccess || !['auditor', 'administrador'].includes(rolActual)) return;
      const permiteEscritura = !(Number(deposito.permite_escritura) === 1 || deposito.permite_escritura === true);
      if (!permiteEscritura && !await window.siteDialog.confirm(
        `¿Desactivar la escritura para ${deposito.nombre}? Las ediciones del inventario quedarán bloqueadas.`
      )) return;
      changingWriteAccess = true;
      writeButton.disabled = true;
      try {
        await responseData(await API_FETCH(`/depositos/${encodeURIComponent(deposito.id)}/escritura`, {
          method: 'PATCH', headers: API_JSON_HEADERS, body: JSON.stringify({ permiteEscritura })
        }));
        showNotice(`Escritura ${permiteEscritura ? 'habilitada' : 'bloqueada'} para ${deposito.nombre}.`, true);
        await loadDepositos();
      } catch (error) {
        showNotice(error.message || 'No se pudo cambiar el permiso de escritura.');
        writeButton.disabled = false;
      } finally { changingWriteAccess = false; }
      return;
    }
    const activateButton = event.target.closest('[data-activate]');
    const deleteButton = event.target.closest('[data-delete]');
    const button = activateButton || deleteButton;
    if (!button) return;

    const cargaId = Number(button.dataset.activate || button.dataset.delete);
    const load = depositos.flatMap(deposito => deposito.cargas)
      .find(item => Number(item.id) === cargaId);
    if (!load || load.estado !== 'historial') return;

    if (activateButton) {
      const confirmed = await window.siteDialog.confirm(
        `¿Restaurar “${load.nombreArchivo}” como versión activa? La versión actual pasará al historial.`
      );
      if (!confirmed) return;
    } else {
      const confirmed = await window.siteDialog.confirm(
        `¿Eliminar permanentemente la versión histórica “${load.nombreArchivo}” y sus ${Number(load.totalFilas)} filas? También se borrarán las auditorías de esas filas; se conservará el registro de eliminación.`
      );
      if (!confirmed) return;
    }

    button.disabled = true;
    try {
      const result = activateButton
        ? await responseData(await API_FETCH(`/inventario/cargas/${cargaId}/activar`, { method: 'POST' }))
        : await responseData(await API_FETCH(`/inventario/cargas/${cargaId}`, { method: 'DELETE' }));
      showNotice(
        activateButton
          ? `Se restauró la versión ${result.cargaId}.`
          : `Se eliminó la versión ${result.cargaId}; se quitaron ${result.filasEliminadas} filas.`,
        true
      );
      await loadDepositos();
    } catch (error) {
      showNotice(error.message || 'No se pudo completar la acción.');
      button.disabled = false;
    }
  });

  async function verifyManagementAccess() {
    if (checkingAccess) return;
    checkingAccess = true;
    const request = ++requestNumber;
    gate.hidden = false;
    content.hidden = true;
    loginAdmin.hidden = true;
    gateMessage.textContent = 'Verificando permisos...';
    try {
      if (!sessionStorage.getItem('deposito_token')) {
        gateMessage.textContent = 'Inicia sesión con una cuenta de auditor o administrador de Depósito.';
        loginAdmin.hidden = false;
        return;
      }
      const session = await responseData(await API_FETCH('/auth/session'));
      if (request !== requestNumber) return;
      if (!['auditor', 'administrador'].includes(session.rol)) {
        gateMessage.textContent = 'No tienes autorización para crear depósitos.';
        return;
      }
      rolActual = session.rol;
      await loadDepositos();
      if (request !== requestNumber) return;
      gate.hidden = true;
      content.hidden = false;
    } catch (error) {
      if (request !== requestNumber) return;
      gateMessage.textContent = error.message || 'No se pudo verificar el acceso.';
      loginAdmin.hidden = Boolean(sessionStorage.getItem('deposito_token'));
    } finally {
      checkingAccess = false;
    }
  }

  loginAdmin.addEventListener('click', () => window.abrirLoginDeposito());
  document.addEventListener('deposito:auth-change', verifyManagementAccess);
  document.addEventListener('deposito:session-expirada', () => {
    gate.hidden = false;
    content.hidden = true;
    gateMessage.textContent = 'La sesión venció. Inicia sesión con una cuenta de auditor o administrador.';
    loginAdmin.hidden = false;
  });

  verifyManagementAccess();
})();

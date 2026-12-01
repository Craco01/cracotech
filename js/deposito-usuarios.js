'use strict';

(() => {
  const gate = document.getElementById('adminGate');
  const gateMessage = document.getElementById('adminGateMessage');
  const loginAdmin = document.getElementById('loginAdmin');
  const content = document.getElementById('adminContent');
  const form = document.getElementById('userForm');
  const formTitle = document.getElementById('formTitle');
  const passwordLabel = document.getElementById('passwordLabel');
  const passwordConfirmLabel = document.getElementById('passwordConfirmLabel');
  const activeField = document.getElementById('activeField');
  const saveButton = document.getElementById('saveUser');
  const cancelEdit = document.getElementById('cancelEdit');
  const formError = document.getElementById('formError');
  const notice = document.getElementById('usersNotice');
  const usersTable = document.getElementById('usersTable');
  const userCount = document.getElementById('userCount');
  const userFilter = document.getElementById('userFilter');
  let users = [];
  let editingUser = null;
  let checkingAccess = false;
  let requestNumber = 0;

  const isActive = user => user.activo === true || Number(user.activo) === 1;
  const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[character]));

  async function responseData(response) {
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || data.errores?.join(' ') || 'No se pudo completar la solicitud.');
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

  function resetForm() {
    editingUser = null;
    form.reset();
    form.elements.rol.value = 'observador';
    form.elements.activo.value = 'true';
    form.elements.password.required = true;
    form.elements.passwordConfirm.required = true;
    formTitle.textContent = 'Crear usuario';
    passwordLabel.textContent = 'Contraseña inicial';
    passwordConfirmLabel.textContent = 'Confirmar contraseña';
    saveButton.textContent = 'Crear usuario';
    activeField.hidden = true;
    cancelEdit.hidden = true;
    setFormError('');
  }

  function renderUsers() {
    const term = userFilter.value.trim().toLocaleLowerCase();
    const visibleUsers = users.filter(user =>
      [user.nombre, user.username, user.email, user.rol]
        .some(value => String(value).toLocaleLowerCase().includes(term))
    );
    userCount.textContent = `${visibleUsers.length} de ${users.length} usuario(s)`;
    if (!visibleUsers.length) {
      usersTable.innerHTML = '<tr><td class="empty-row" colspan="7">No hay usuarios para mostrar.</td></tr>';
      return;
    }

    usersTable.innerHTML = visibleUsers.map(user => `
      <tr>
        <td>${escapeHtml(user.nombre)}</td>
        <td>${escapeHtml(user.username)}</td>
        <td>${escapeHtml(user.email || '—')}</td>
        <td>${escapeHtml(user.rol)}</td>
        <td><span class="user-status${isActive(user) ? '' : ' inactive'}">${isActive(user) ? 'Activo' : 'Desactivado'}</span></td>
        <td>${escapeHtml(user.ultimo_acceso || '—')}</td>
        <td><div class="user-actions">
          <button class="table-action" type="button" data-edit="${Number(user.id)}">Editar</button>
          <button class="table-action danger" type="button" data-delete="${Number(user.id)}">Eliminar</button>
        </div></td>
      </tr>
    `).join('');
  }

  async function loadUsers() {
    users = await responseData(await API_FETCH('/usuarios'));
    renderUsers();
  }

  function editUser(id) {
    const user = users.find(item => Number(item.id) === id);
    if (!user) return;
    editingUser = user;
    form.elements.nombre.value = user.nombre;
    form.elements.username.value = user.username;
    form.elements.email.value = user.email || '';
    form.elements.rol.value = user.rol;
    form.elements.activo.value = String(isActive(user));
    form.elements.password.value = '';
    form.elements.passwordConfirm.value = '';
    form.elements.password.required = false;
    form.elements.passwordConfirm.required = false;
    formTitle.textContent = `Editar usuario: ${user.nombre}`;
    passwordLabel.textContent = 'Nueva contraseña (opcional)';
    passwordConfirmLabel.textContent = 'Confirmar nueva contraseña';
    saveButton.textContent = 'Guardar cambios';
    activeField.hidden = false;
    cancelEdit.hidden = false;
    setFormError('');
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    form.elements.nombre.focus({ preventScroll: true });
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    setFormError('');
    const values = new FormData(form);
    const password = values.get('password');
    const passwordConfirm = values.get('passwordConfirm');
    if (password !== passwordConfirm && (!editingUser || password || passwordConfirm)) {
      setFormError('Las contraseñas no coinciden.');
      form.elements.passwordConfirm.focus();
      return;
    }
    if (password && new TextEncoder().encode(password).length > 72) {
      setFormError('La contraseña no puede superar 72 bytes.');
      form.elements.password.focus();
      return;
    }

    saveButton.disabled = true;
    const payload = {
      nombre: values.get('nombre').trim(),
      username: values.get('username').trim(),
      email: values.get('email').trim(),
      rol: values.get('rol')
    };

    try {
      if (editingUser) {
        payload.activo = values.get('activo') === 'true';
        await responseData(await API_FETCH(`/usuarios/${editingUser.id}`, {
          method: 'PUT',
          headers: API_JSON_HEADERS,
          body: JSON.stringify(payload)
        }));
        if (password) {
          await responseData(await API_FETCH(`/usuarios/${editingUser.id}/password`, {
            method: 'PUT',
            headers: API_JSON_HEADERS,
            body: JSON.stringify({ password })
          }));
        }
        showNotice('Usuario actualizado correctamente.', true);
      } else {
        payload.password = password;
        await responseData(await API_FETCH('/usuarios', {
          method: 'POST',
          headers: API_JSON_HEADERS,
          body: JSON.stringify(payload)
        }));
        showNotice('Usuario creado correctamente.', true);
      }
      resetForm();
      await loadUsers();
    } catch (error) {
      setFormError(error instanceof TypeError
        ? 'No se pudo conectar con el servicio de Depósito.'
        : error.message);
    } finally {
      saveButton.disabled = false;
    }
  });

  usersTable.addEventListener('click', async event => {
    const editButton = event.target.closest('[data-edit]');
    if (editButton) {
      editUser(Number(editButton.dataset.edit));
      return;
    }
    const deleteButton = event.target.closest('[data-delete]');
    if (!deleteButton) return;
    const user = users.find(item => Number(item.id) === Number(deleteButton.dataset.delete));
    if (!user || !await window.siteDialog.confirm(`¿Eliminar físicamente la cuenta de ${user.nombre}?`)) return;

    deleteButton.disabled = true;
    try {
      const result = await responseData(await API_FETCH(`/usuarios/${user.id}`, { method: 'DELETE' }));
      showNotice(result.mensaje, true);
      if (editingUser && Number(editingUser.id) === Number(user.id)) resetForm();
      await loadUsers();
    } catch (error) {
      showNotice(error.message || 'No se pudo eliminar el usuario.');
      deleteButton.disabled = false;
    }
  });

  async function verifyAdmin() {
    if (checkingAccess) return;
    checkingAccess = true;
    const request = ++requestNumber;
    gate.hidden = false;
    content.hidden = true;
    loginAdmin.hidden = true;
    gateMessage.textContent = 'Verificando permisos...';
    try {
      if (!sessionStorage.getItem('deposito_token')) {
        gateMessage.textContent = 'Inicia sesión con una cuenta de administrador de Depósito.';
        loginAdmin.hidden = false;
        return;
      }
      const session = await responseData(await API_FETCH('/auth/session'));
      if (request !== requestNumber) return;
      if (session.rol !== 'administrador') {
        gateMessage.textContent = 'No tienes autorización para administrar usuarios de Depósito.';
        return;
      }
      await loadUsers();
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

  userFilter.addEventListener('input', renderUsers);
  cancelEdit.addEventListener('click', resetForm);
  loginAdmin.addEventListener('click', () => window.abrirLoginDeposito());
  document.addEventListener('deposito:auth-change', verifyAdmin);
  document.addEventListener('deposito:session-expirada', () => {
    gate.hidden = false;
    content.hidden = true;
    gateMessage.textContent = 'La sesión venció. Inicia sesión con una cuenta de administrador.';
    loginAdmin.hidden = false;
  });

  resetForm();
  verifyAdmin();
})();

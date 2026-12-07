"use strict";

(() => {
  const TOKEN_KEY = 'rrhh_reports_token';
  const TOKEN_EXPIRY_KEY = 'rrhh_reports_token_expires_at';
  const apiBaseUrl = window.RRHH_API_BASE_URL;
  const gate = document.getElementById('admin-gate');
  const gateMessage = document.getElementById('admin-gate-message');
  const loginLink = document.getElementById('login-admin');
  const content = document.getElementById('admin-content');
  const form = document.getElementById('user-form');
  const formTitle = document.getElementById('user-form-title');
  const passwordField = document.getElementById('password-field');
  const passwordInput = form.elements.password;
  const passwordConfirmInput = form.elements.passwordConfirm;
  const roleInput = form.elements.rol;
  const activeField = document.getElementById('active-field');
  const saveButton = document.getElementById('save-user');
  const cancelEdit = document.getElementById('cancel-edit');
  const formError = document.getElementById('form-error');
  const notice = document.getElementById('users-notice');
  const usersTable = document.getElementById('users-table');
  const userCount = document.getElementById('user-count');
  const userFilter = document.getElementById('user-filter');
  let users = [];
  let editingUser = null;
  let token = sessionStorage.getItem(TOKEN_KEY);

  if (Number(sessionStorage.getItem(TOKEN_EXPIRY_KEY)) <= Date.now()) {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_EXPIRY_KEY);
    token = null;
  }

  async function request(url, options = {}) {
    const response = await fetch(`${apiBaseUrl}${url}`, {
      credentials: 'omit',
      ...options,
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers
      }
    });
    const data = response.status === 204 ? null : await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data?.error || `Error HTTP ${response.status}`);
    return data;
  }

  function setFormError(message) {
    formError.textContent = message;
    formError.hidden = !message;
  }

  function showNotice(message, success = false) {
    notice.textContent = message;
    notice.classList.toggle('success', success);
    notice.hidden = false;
  }

  function renderUsers() {
    const term = userFilter.value.trim().toLocaleLowerCase();
    const visible = users.filter(user =>
      [user.username, user.rol, user.activo ? 'activo' : 'desactivado']
        .some(value => String(value).toLocaleLowerCase().includes(term))
    );
    userCount.textContent = `${visible.length} de ${users.length} usuario(s)`;
    usersTable.replaceChildren();
    if (!visible.length) {
      const row = document.createElement('tr');
      const cell = document.createElement('td');
      cell.className = 'empty-row';
      cell.colSpan = 4;
      cell.textContent = 'No hay usuarios para mostrar.';
      row.append(cell);
      usersTable.append(row);
      return;
    }

    for (const user of visible) {
      const row = document.createElement('tr');
      const username = document.createElement('td');
      username.textContent = user.username;
      const role = document.createElement('td');
      role.textContent = ({ administrador: 'Administrador', operador: 'Operador' })[user.rol] || user.rol;
      const status = document.createElement('td');
      const badge = document.createElement('span');
      badge.className = `user-status${user.activo ? '' : ' inactive'}`;
      badge.textContent = user.activo ? 'Activo' : 'Desactivado';
      status.append(badge);
      const actions = document.createElement('td');
      const actionGroup = document.createElement('div');
      actionGroup.className = 'user-actions';
      const edit = document.createElement('button');
      edit.className = 'table-action';
      edit.type = 'button';
      edit.dataset.edit = user.id;
      edit.textContent = 'Editar';
      edit.setAttribute('aria-label', `Editar usuario ${user.username}`);
      actionGroup.append(edit);
      actions.append(actionGroup);
      row.append(username, role, status, actions);
      usersTable.append(row);
    }
  }

  async function loadUsers() {
    users = await request('/api/usuarios');
    renderUsers();
  }

  function resetForm() {
    editingUser = null;
    form.reset();
    roleInput.value = 'operador';
    passwordInput.required = true;
    passwordConfirmInput.required = true;
    formTitle.textContent = 'Crear usuario';
    passwordField.firstChild.textContent = 'Contrase\u00f1a inicial';
    saveButton.textContent = 'Crear usuario';
    activeField.hidden = true;
    cancelEdit.hidden = true;
    setFormError('');
  }

  function editUser(id) {
    const user = users.find(item => Number(item.id) === id);
    if (!user) return;
    editingUser = user;
    form.elements.username.value = user.username;
    roleInput.value = user.rol;
    form.elements.activo.value = String(Boolean(user.activo));
    passwordInput.value = '';
    passwordInput.required = false;
    passwordConfirmInput.value = '';
    passwordConfirmInput.required = false;
    formTitle.textContent = `Editar usuario: ${user.username}`;
    passwordField.firstChild.textContent = 'Nueva contrase\u00f1a (opcional)';
    saveButton.textContent = 'Guardar cambios';
    activeField.hidden = false;
    cancelEdit.hidden = false;
    setFormError('');
    notice.hidden = true;
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    form.elements.username.focus({ preventScroll: true });
  }

  async function verifyAdmin() {
    if (!token) {
      gateMessage.textContent = 'Inicia sesi\u00f3n con una cuenta administradora de Desarrollo Organizacional.';
      loginLink.hidden = false;
      return;
    }
    try {
      const session = await request('/api/auth/session');
      if (!session.authenticated) {
        gateMessage.textContent = 'La sesi\u00f3n venci\u00f3. Inicia sesi\u00f3n nuevamente.';
        loginLink.hidden = false;
        return;
      }
      if (session.user?.rol !== 'administrador') {
        gateMessage.textContent = 'Tu cuenta no tiene permisos para administrar usuarios.';
        return;
      }
      await loadUsers();
      gate.hidden = true;
      content.hidden = false;
    } catch (error) {
      gateMessage.textContent = error.message || 'No se pudo verificar el acceso.';
      loginLink.hidden = false;
    }
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    setFormError('');
    saveButton.disabled = true;
    try {
      const values = new FormData(form);
      if (passwordInput.value !== passwordConfirmInput.value) {
        setFormError('Las contrasenas no coinciden.');
        return;
      }
      const payload = {
        username: String(values.get('username') || '').trim(),
        rol: roleInput.value
      };
      if (editingUser) {
        payload.activo = values.get('activo') === 'true';
        if (passwordInput.value) {
          payload.password = passwordInput.value;
          payload.passwordConfirm = passwordConfirmInput.value;
        }
        await request(`/api/usuarios/${editingUser.id}`, {
          method: 'PUT', body: JSON.stringify(payload)
        });
        showNotice('Usuario actualizado correctamente.', true);
      } else {
        payload.password = passwordInput.value;
        payload.passwordConfirm = passwordConfirmInput.value;
        await request('/api/usuarios', { method: 'POST', body: JSON.stringify(payload) });
        showNotice('Usuario creado correctamente.', true);
      }
      resetForm();
      await loadUsers();
    } catch (error) {
      setFormError(error.message || 'No se pudo guardar el usuario.');
    } finally {
      saveButton.disabled = false;
    }
  });

  usersTable.addEventListener('click', event => {
    const button = event.target.closest('[data-edit]');
    if (button) editUser(Number(button.dataset.edit));
  });

  userFilter.addEventListener('input', renderUsers);
  cancelEdit.addEventListener('click', resetForm);
  resetForm();
  verifyAdmin();
})();

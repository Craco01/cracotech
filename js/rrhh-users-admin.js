'use strict';

(() => {
  const TOKEN_KEY = 'rrhh_reports_token';
  const TOKEN_EXPIRY_KEY = 'rrhh_reports_token_expires_at';
  const apiBaseUrl = window.RRHH_API_BASE_URL;
  const gate = document.getElementById('admin-gate');
  const gateMessage = document.getElementById('admin-gate-message');
  const loginLink = document.getElementById('login-admin');
  const content = document.getElementById('admin-content');
  const form = document.getElementById('user-form');
  const passwordField = document.getElementById('password-field');
  const passwordInput = form.elements.password;
  const passwordHint = document.getElementById('password-hint');
  const roleInput = form.elements.rol;
  const saveButton = document.getElementById('save-user');
  const formError = document.getElementById('form-error');
  const notice = document.getElementById('users-notice');
  const usersTable = document.getElementById('users-table');
  const userCount = document.getElementById('user-count');
  const userFilter = document.getElementById('user-filter');
  let users = [];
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

  function renderUsers() {
    const term = userFilter.value.trim().toLocaleLowerCase();
    const visible = users.filter(user =>
      [user.username, user.rol].some(value => String(value).toLocaleLowerCase().includes(term))
    );
    userCount.textContent = `${visible.length} de ${users.length} usuario(s)`;
    if (!visible.length) {
      usersTable.innerHTML = '<tr><td class="empty-row" colspan="3">No hay usuarios para mostrar.</td></tr>';
      return;
    }
    usersTable.replaceChildren();
    visible.forEach(user => {
      const row = document.createElement('tr');
      const username = document.createElement('td');
      username.textContent = user.username;
      const role = document.createElement('td');
      role.textContent = ({ administrador: 'Administrador', operador: 'Operador', encuestado: 'Encuestado' })[user.rol] || user.rol;
      const status = document.createElement('td');
      const badge = document.createElement('span');
      badge.className = `user-status${user.activo ? '' : ' inactive'}`;
      badge.textContent = user.activo ? 'Activo' : 'Desactivado';
      status.append(badge);
      row.append(username, role, status);
      usersTable.append(row);
    });
  }

  async function loadUsers() {
    users = await request('/api/usuarios');
    renderUsers();
  }

  function updatePasswordRequirement() {
    passwordField.hidden = false;
    passwordHint.hidden = true;
    passwordInput.required = true;
  }

  async function verifyAdmin() {
    if (!token) {
      gateMessage.textContent = 'Inicia sesión con una cuenta administradora de Recursos Humanos.';
      loginLink.hidden = false;
      return;
    }
    try {
      const session = await request('/api/auth/session');
      if (!session.authenticated) {
        gateMessage.textContent = 'La sesión venció. Inicia sesión nuevamente.';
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
      const payload = Object.fromEntries(new FormData(form));
      await request('/api/usuarios', { method: 'POST', body: JSON.stringify(payload) });
      form.reset();
      updatePasswordRequirement();
      notice.textContent = 'Usuario creado correctamente.';
      notice.classList.add('success');
      notice.hidden = false;
      await loadUsers();
    } catch (error) {
      setFormError(error.message || 'No se pudo crear el usuario.');
    } finally { saveButton.disabled = false; }
  });

  userFilter.addEventListener('input', renderUsers);
  roleInput.addEventListener('change', updatePasswordRequirement);
  updatePasswordRequirement();
  verifyAdmin();
})();

'use strict';

(() => {
  const TOKEN_KEY = 'deposito_token';
  const ACCOUNT_USERNAME_KEY = 'deposito_username';
  const ROLE_KEY = 'deposito_rol';
  const REDIRECT_KEY = 'deposito_post_login_redirect';
  const USERNAME_KEY = 'deposito_usuario_recordado';
  const scriptUrl = document.currentScript?.src;
  const depositoRoot = scriptUrl
    ? new URL('../deposito/', scriptUrl).pathname
    : '/deposito/';
  const currentPath = location.pathname.replace(/\/+$/, '') || '/';
  const route = currentPath.startsWith(depositoRoot)
    ? currentPath.slice(depositoRoot.length).split('/')[0]
    : '';
  const restrictedRoutes = new Set([
    'inventario', 'reporte-inventario', 'productos', 'carga-xlsx',
    'carga-productos', 'panel-inventario', 'usuarios', 'administrar-depositos',
    'auditoria'
  ]);
  const adminRoutes = new Set(['carga-productos', 'usuarios']);
  const adminOrAuditorRoutes = new Set(['administrar-depositos', 'carga-xlsx', 'auditoria']);
  const previewOnly = window.DEPOSITO_PREVIEW_ONLY === true;
  const embedMode = new URLSearchParams(location.search).get('embed') === '1';
  const authContainer = document.getElementById('depositoNavAuth');
  const navLinks = document.getElementById('depositoNavLinks');
  const loginModal = document.getElementById('depositoLoginModal');
  const loginForm = document.getElementById('depositoLoginForm');
  const loginMessage = document.getElementById('depositoLoginMessage');
  const loginButton = document.getElementById('depositoLoginSubmit');
  const passwordModal = document.getElementById('depositoPasswordModal');
  const passwordForm = document.getElementById('depositoPasswordForm');
  const passwordMessage = document.getElementById('depositoPasswordMessage');

  const canManageDepositos = role => ['auditor', 'administrador'].includes(role);
  const hasRouteAccess = role => {
    if (adminRoutes.has(route)) return role === 'administrador';
    if (adminOrAuditorRoutes.has(route)) return canManageDepositos(role);
    return true;
  };
  const routeAccessMessage = () => adminOrAuditorRoutes.has(route)
    ? 'Esta página requiere una cuenta de auditor o administrador de Depósito.'
    : 'Esta página requiere una cuenta de administrador de Depósito.';

  const isLoggedIn = () => Boolean(sessionStorage.getItem(TOKEN_KEY));
  const currentTarget = () => `${location.pathname}${location.search}${location.hash}`;
  const safeRedirect = value => {
    if (!value) return null;
    try {
      const target = new URL(value, location.href);
      if (target.origin !== location.origin ||
          !(target.pathname === depositoRoot || target.pathname.startsWith(depositoRoot))) return null;
      return `${target.pathname}${target.search}${target.hash}`;
    } catch {
      return null;
    }
  };

  function renderAuth() {
    navLinks.querySelectorAll('[data-deposito-admin-link]').forEach(link => link.remove());
    navLinks.querySelectorAll('[data-deposito-auditoria-link]').forEach(link => link.remove());
    const role = sessionStorage.getItem(ROLE_KEY);
    const manageDepositosLink = document.querySelector('[data-deposito-admin-home-link]');
    if (manageDepositosLink) manageDepositosLink.hidden = !canManageDepositos(role);
    if (canManageDepositos(role)) {
      const link = document.createElement('a');
      link.href = `${depositoRoot}auditoria/`;
      link.textContent = 'Auditoría';
      link.dataset.depositoAuditoriaLink = 'true';
      const contactLink = navLinks.querySelector('[data-deposito-contact-link]');
      navLinks.insertBefore(link, contactLink || null);
    }
    if (role === 'administrador') {
      const link = document.createElement('a');
      link.href = `${depositoRoot}usuarios/`;
      link.textContent = 'Usuarios';
      link.dataset.depositoAdminLink = 'true';
      const contactLink = navLinks.querySelector('[data-deposito-contact-link]');
      navLinks.insertBefore(link, contactLink || null);
    }

    if (!isLoggedIn()) {
      authContainer.innerHTML = '<button class="deposito-auth-trigger" id="depositoLoginTrigger" type="button" aria-haspopup="dialog" aria-controls="depositoLoginModal">Iniciar sesión</button>';
      authContainer.querySelector('#depositoLoginTrigger').addEventListener('click', openLogin);
      return;
    }

    const username = sessionStorage.getItem(ACCOUNT_USERNAME_KEY) || 'Mi cuenta';
    authContainer.innerHTML = `
      <div class="deposito-user-menu">
        <button class="deposito-user-toggle" id="depositoAccountToggle" type="button"
          aria-haspopup="true" aria-controls="depositoAccountMenu" aria-expanded="false">
          <span class="deposito-user-icon" aria-hidden="true">●</span>
          <span class="deposito-user-name"></span>
          <span class="deposito-user-caret" aria-hidden="true"></span>
        </button>
        <div class="deposito-account-menu" id="depositoAccountMenu">
          <button class="deposito-account-action" id="depositoChangePassword" type="button">Cambiar contraseña</button>
          <button class="deposito-account-action" id="depositoLogout" type="button">Cerrar sesión</button>
        </div>
      </div>`;
    authContainer.querySelector('.deposito-user-name').textContent = username;
    const toggle = authContainer.querySelector('#depositoAccountToggle');
    const menu = authContainer.querySelector('#depositoAccountMenu');
    toggle.setAttribute('aria-label', `Cuenta de ${username}`);
    toggle.addEventListener('click', () => {
      const open = menu.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(open));
    });
    authContainer.querySelector('#depositoChangePassword').addEventListener('click', openPassword);
    authContainer.querySelector('#depositoLogout').addEventListener('click', () => {
      cerrarSesionDeposito();
      document.dispatchEvent(new Event('deposito:auth-change'));
      if (!previewOnly && restrictedRoutes.has(route)) {
        renderAuth();
        openLogin();
      } else {
        renderAuth();
      }
    });
  }

  function setModal(modal, open) {
    modal.classList.toggle('is-visible', open);
    modal.setAttribute('aria-hidden', String(!open));
    document.body.classList.toggle('deposito-modal-open', open);
  }

  function openLogin() {
    if (embedMode) return;
    setModal(loginModal, true);
    document.getElementById('depositoLoginUsername').focus({ preventScroll: true });
  }

  function closeLogin() {
    if (!previewOnly && restrictedRoutes.has(route) && !isLoggedIn()) {
      location.assign(depositoRoot);
      return;
    }
    setModal(loginModal, false);
    loginForm.reset();
    loginMessage.textContent = '';
    document.getElementById('depositoLoginTrigger')?.focus();
  }

  function openPassword() {
    authContainer.querySelector('#depositoAccountMenu')?.classList.remove('is-open');
    passwordForm.reset();
    passwordMessage.textContent = '';
    setModal(passwordModal, true);
    document.getElementById('depositoCurrentPassword').focus({ preventScroll: true });
  }

  function closePassword() {
    setModal(passwordModal, false);
    passwordForm.reset();
    passwordMessage.textContent = '';
    authContainer.querySelector('#depositoAccountToggle')?.focus();
  }

  async function responseData(response) {
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'No se pudo completar la solicitud.');
    return data;
  }

  loginForm.addEventListener('submit', async event => {
    event.preventDefault();
    loginMessage.textContent = '';
    loginButton.disabled = true;
    const username = document.getElementById('depositoLoginUsername').value.trim();
    const remember = document.getElementById('depositoRememberUser').checked;
    if (remember) localStorage.setItem(USERNAME_KEY, username);
    else localStorage.removeItem(USERNAME_KEY);

    try {
      const result = await responseData(await API_FETCH('/auth/login', {
        method: 'POST',
        headers: API_JSON_HEADERS,
        body: JSON.stringify({
          username,
          password: document.getElementById('depositoLoginPassword').value
        })
      }));
      if (!hasRouteAccess(result.rol)) {
        throw new Error(routeAccessMessage());
      }

      sessionStorage.setItem(TOKEN_KEY, result.token);
      sessionStorage.setItem(ACCOUNT_USERNAME_KEY, result.username || username);
      sessionStorage.removeItem('deposito_nombre');
      sessionStorage.setItem(ROLE_KEY, result.rol);
      document.dispatchEvent(new Event('deposito:auth-change'));
      const redirect = safeRedirect(sessionStorage.getItem(REDIRECT_KEY));
      sessionStorage.removeItem(REDIRECT_KEY);
      if (redirect && redirect !== currentTarget()) {
        location.replace(redirect);
      } else {
        location.reload();
      }
    } catch (error) {
      loginMessage.textContent = error instanceof TypeError
        ? 'No se pudo conectar con el servicio de autenticación de Depósito.'
        : error.message;
    } finally {
      loginButton.disabled = false;
    }
  });

  passwordForm.addEventListener('submit', async event => {
    event.preventDefault();
    const passwordActual = document.getElementById('depositoCurrentPassword').value;
    const passwordNueva = document.getElementById('depositoNewPassword').value;
    const passwordConfirmada = document.getElementById('depositoConfirmPassword').value;
    if (passwordNueva !== passwordConfirmada) {
      passwordMessage.textContent = 'Las contraseñas nuevas no coinciden.';
      return;
    }
    if (new TextEncoder().encode(passwordNueva).length > 72) {
      passwordMessage.textContent = 'La contraseña nueva no puede superar 72 bytes.';
      return;
    }

    const submit = passwordForm.querySelector('button[type="submit"]');
    submit.disabled = true;
    try {
      const result = await responseData(await API_FETCH('/auth/password', {
        method: 'PUT',
        headers: API_JSON_HEADERS,
        body: JSON.stringify({ passwordActual, passwordNueva })
      }));
      passwordMessage.textContent = result.mensaje;
      passwordForm.reset();
    } catch (error) {
      passwordMessage.textContent = error.message || 'No se pudo actualizar la contraseña.';
    } finally {
      submit.disabled = false;
    }
  });

  document.addEventListener('click', event => {
    if (!authContainer.contains(event.target)) {
      authContainer.querySelector('#depositoAccountMenu')?.classList.remove('is-open');
      authContainer.querySelector('#depositoAccountToggle')?.setAttribute('aria-expanded', 'false');
    }
    const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
    if (!link || previewOnly || embedMode || isLoggedIn()) return;
    const target = safeRedirect(link.href);
    if (!target || !restrictedRoutes.has(new URL(target, location.href).pathname.slice(depositoRoot.length).split('/')[0])) return;
    event.preventDefault();
    sessionStorage.setItem(REDIRECT_KEY, target);
    openLogin();
  }, true);

  document.addEventListener('deposito:session-expirada', () => {
    if (!previewOnly && !embedMode && restrictedRoutes.has(route)) {
      sessionStorage.setItem(REDIRECT_KEY, currentTarget());
      openLogin();
    }
    renderAuth();
  });
  document.addEventListener('click', event => {
    if (event.target === loginModal) closeLogin();
    if (event.target === passwordModal) closePassword();
  });
  document.getElementById('depositoLoginClose').addEventListener('click', closeLogin);
  document.getElementById('depositoPasswordClose').addEventListener('click', closePassword);
  document.getElementById('depositoPasswordCancel').addEventListener('click', closePassword);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && loginModal.classList.contains('is-visible')) closeLogin();
    if (event.key === 'Escape' && passwordModal.classList.contains('is-visible')) closePassword();
    const modal = loginModal.classList.contains('is-visible') ? loginModal :
      passwordModal.classList.contains('is-visible') ? passwordModal : null;
    if (event.key !== 'Tab' || !modal) return;
    const focusable = [...modal.querySelectorAll('button:not(:disabled), input:not(:disabled)')];
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  const usernameInput = document.getElementById('depositoLoginUsername');
  usernameInput.value = localStorage.getItem(USERNAME_KEY) || '';
  document.getElementById('depositoRememberUser').checked = Boolean(usernameInput.value);
  window.abrirLoginDeposito = openLogin;
  window.cerrarLoginDeposito = closeLogin;
  renderAuth();

  if (!previewOnly && isLoggedIn()) {
    API_FETCH('/auth/session')
      .then(responseData)
      .then(session => {
        sessionStorage.setItem(ACCOUNT_USERNAME_KEY, session.username);
        sessionStorage.setItem(ROLE_KEY, session.rol);
        renderAuth();
        if (!hasRouteAccess(session.rol)) {
          document.querySelector('main')?.setAttribute('hidden', '');
          const notice = document.createElement('main');
          notice.className = 'deposito-access-denied';
          notice.innerHTML = `<h2>Acceso restringido</h2><p>${routeAccessMessage()}</p><a href="${depositoRoot}">Volver a Depósito</a>`;
          document.body.insertBefore(notice, document.querySelector('.deposito-footer'));
        }
      })
      .catch(error => {
        if (restrictedRoutes.has(route) || isLoggedIn()) {
          loginMessage.textContent = error instanceof TypeError
            ? 'No se pudo verificar la sesión con el servicio de Depósito.'
            : error.message;
          openLogin();
        }
      });
  } else if (!previewOnly && !embedMode && restrictedRoutes.has(route)) {
    sessionStorage.setItem(REDIRECT_KEY, currentTarget());
    openLogin();
  }

  const loginRequested = new URLSearchParams(location.search).has('login');
  if (loginRequested && !isLoggedIn() && !embedMode) openLogin();
})();

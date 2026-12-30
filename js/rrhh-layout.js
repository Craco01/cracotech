'use strict';

(() => {
  const pathParts = location.pathname.replace(/\/+$/, '').split('/');
  let page = pathParts.pop() || 'rrhh';
  if (page === 'index.html') page = pathParts.pop() || 'rrhh';
  const frontendRoot = new URL(page === 'rrhh' ? '../' : '../../', location.href);
  const moduleRoot = new URL('rrhh/', frontendRoot).href;
  const route = path => new URL(path, frontendRoot).href;
  const sharedStyles = ['css/login-modulos.css', 'css/footer-estilo.css', 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css'];
  for (const stylePath of sharedStyles) {
    const styleUrl = new URL(stylePath, frontendRoot).href;
    if ([...document.querySelectorAll('link[rel="stylesheet"]')].some(link => link.href === styleUrl)) continue;
    const stylesheet = document.createElement('link');
    stylesheet.rel = 'stylesheet';
    stylesheet.href = styleUrl;
    document.head.append(stylesheet);
  }
  const pageTitle = page === 'actualizacion'
    ? 'Actualización de datos del personal · FR-158'
    : page === 'usuarios'
      ? 'Administración de usuarios'
    : page === 'ficha'
      ? 'Ficha imprimible · FR-158'
      : page === 'reportes'
        ? 'Consulta de fichas del personal'
        : 'Gestión de personas y fichas FR-158';
  const links = [
    { label: 'Inicio', href: moduleRoot, active: page === 'rrhh' && !location.hash },
    { label: 'Datos', href: `${moduleRoot}#fr158`, active: page === 'rrhh' && location.hash === '#fr158' },
    { label: 'Desempeño', href: `${moduleRoot}#evaluacion-desempeno`, active: page === 'rrhh' && location.hash === '#evaluacion-desempeno' },
    { label: 'Contacto', href: `${moduleRoot}#contacto` },
    { label: 'Autor', href: route('./') }
  ];

  document.body.classList.add('rrhh-layout');
  const header = document.createElement('header');
  header.className = 'rrhh-site-header';
  header.innerHTML = `
    <nav class="rrhh-nav" aria-label="Navegaci&#243;n de m&#243;dulos">
      <div class="rrhh-nav-inner">
        <button class="rrhh-nav-toggle" type="button" aria-expanded="false" aria-controls="rrhhNavLinks" aria-label="Abrir men&uacute;">&#9776;</button>
        <div class="rrhh-nav-links" id="rrhhNavLinks">
          ${links.map(link => `<a href="${link.href}"${link.active ? ' aria-current="page"' : ''}>${link.label}</a>`).join('')}
          <a id="rrhhUsersLink" href="${route('rrhh/usuarios/')}" hidden>Usuarios</a>
        </div>
        <div class="rrhh-nav-auth-container" id="rrhhNavAuth"></div>
      </div>
    </nav>
    <div class="rrhh-banner">
      <img src="${route('img/rrhh-logo-blanco.png')}" alt="" width="160" height="90">
      <div><p>GESTIÓN DE PERSONAS · FR-158</p><h1>Desarrollo Organizacional</h1><span>${pageTitle}</span></div>
    </div>`;
  document.body.insertBefore(header, document.body.firstChild);

  const toggle = header.querySelector('.rrhh-nav-toggle');
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    header.querySelector('.rrhh-nav-links').classList.toggle('is-open', open);
  });

  header.querySelectorAll('.rrhh-nav-links a').forEach(link => {
    link.addEventListener('click', () => {
      toggle.setAttribute('aria-expanded', 'false');
      header.querySelector('.rrhh-nav-links').classList.remove('is-open');
    });
  });

  const TOKEN_KEY = 'rrhh_reports_token';
  const TOKEN_EXPIRY_KEY = 'rrhh_reports_token_expires_at';
  const authContainer = header.querySelector('#rrhhNavAuth');
  const usersLink = header.querySelector('#rrhhUsersLink');
  const navLinks = header.querySelector('.rrhh-nav-links');
  const authorLink = [...navLinks.querySelectorAll('a')].find(link => link.textContent.trim() === 'Autor');
  if (authorLink) navLinks.insertBefore(usersLink, authorLink);
  const isLocalDevHost = ['localhost', '127.0.0.1'].includes(window.location.hostname);
  const apiBase = window.RRHH_API_BASE_URL || (isLocalDevHost
    ? `${window.location.origin}/rrhh`
    : 'https://api.cracotech.com/rrhh');
  window.RRHH_API_BASE_URL = apiBase;
  const authModals = document.createElement('div');
  authModals.innerHTML = `
    <dialog class="rrhh-auth-dialog" id="rrhhLoginDialog" aria-labelledby="rrhhLoginTitle">
      <section><button type="button" class="rrhh-auth-close" data-close-login aria-label="Cerrar">&times;</button>
        <p class="sobretitulo">ACCESO A Desarrollo Organizacional</p><h2 id="rrhhLoginTitle">Iniciar sesi&oacute;n</h2>
        <p>Ingresa con tu cuenta de usuario de Desarrollo Organizacional.</p>
        <form id="rrhhLoginForm"><label>Usuario<input name="username" autocomplete="username" required></label>
          <label class="rrhh-remember-user"><input type="checkbox" name="rememberUser"> Recordar usuario</label>
          <label>Contrase&ntilde;a<input name="password" type="password" autocomplete="current-password" required></label>
          <button type="submit">Iniciar sesi&oacute;n</button><p id="rrhhLoginMessage" role="alert" aria-live="polite"></p>
        </form>
      </section>
    </dialog>
    <dialog class="rrhh-auth-dialog" id="rrhhPasswordDialog" aria-labelledby="rrhhPasswordTitle">
      <section><button type="button" class="rrhh-auth-close" data-close-password aria-label="Cerrar">&times;</button>
        <p class="sobretitulo">CUENTA DE Desarrollo Organizacional</p><h2 id="rrhhPasswordTitle">Cambiar contrase&ntilde;a</h2>
        <form id="rrhhPasswordForm"><label>Contrase&ntilde;a actual<input name="passwordActual" type="password" autocomplete="current-password" required></label>
          <label>Nueva contrase&ntilde;a<input name="passwordNueva" type="password" autocomplete="new-password" minlength="6" required></label>
          <label>Repetir nueva contrase&ntilde;a<input name="confirmPassword" type="password" autocomplete="new-password" minlength="6" required></label>
          <button type="submit">Actualizar contrase&ntilde;a</button><p id="rrhhPasswordMessage" role="status" aria-live="polite"></p>
        </form>
      </section>
    </dialog>`;
  document.body.append(authModals);

  const loginDialog = authModals.querySelector('#rrhhLoginDialog');
  const passwordDialog = authModals.querySelector('#rrhhPasswordDialog');
  const loginForm = authModals.querySelector('#rrhhLoginForm');
  const rememberedUsernameKey = 'rrhh_usuario_recordado';
  const loginUsername = loginForm.elements.username;
  const rememberUsername = loginForm.elements.rememberUser;
  const passwordForm = authModals.querySelector('#rrhhPasswordForm');
  const tokenValue = () => sessionStorage.getItem(TOKEN_KEY);
  function restoreRememberedUsername() {
    loginUsername.value = localStorage.getItem(rememberedUsernameKey) || '';
    rememberUsername.checked = Boolean(loginUsername.value);
  }
  const notifyAuth = user => document.dispatchEvent(new CustomEvent('rrhh:auth-change', { detail: { user } }));
  function renderAuth(user) {
    window.rrhhCurrentUser = user || null;
    usersLink.hidden = user?.rol !== 'administrador';
    if (!user) {
      authContainer.innerHTML = '<button class="rrhh-nav-auth" type="button" id="rrhhLoginOpen">Iniciar sesi&oacute;n</button>';
      authContainer.querySelector('#rrhhLoginOpen').addEventListener('click', () => loginDialog.showModal());
      return;
    }
    authContainer.innerHTML = `<div class="rrhh-user-menu"><button class="rrhh-user-toggle" id="rrhhAccountToggle" type="button" aria-expanded="false"></button>
      <div class="rrhh-account-menu" id="rrhhAccountMenu" hidden><button type="button" data-change-password>Cambiar contrase&ntilde;a</button><button type="button" data-logout>Cerrar sesi&oacute;n</button></div></div>`;
    const toggleAccount = authContainer.querySelector('#rrhhAccountToggle');
    toggleAccount.textContent = user.username;
    toggleAccount.setAttribute('aria-label', `Cuenta de ${user.username}`);
    toggleAccount.addEventListener('click', () => {
      const menu = authContainer.querySelector('#rrhhAccountMenu');
      menu.hidden = !menu.hidden;
      toggleAccount.setAttribute('aria-expanded', String(!menu.hidden));
    });
    authContainer.querySelector('[data-change-password]').addEventListener('click', () => {
      authContainer.querySelector('#rrhhAccountMenu').hidden = true;
      passwordForm.reset();
      authModals.querySelector('#rrhhPasswordMessage').textContent = '';
      passwordDialog.showModal();
    });
    authContainer.querySelector('[data-logout]').addEventListener('click', async () => {
      try { await fetch(`${apiBase}/api/auth/logout`, { method: 'POST', headers: { Authorization: `Bearer ${tokenValue()}` } }); } catch {}
      sessionStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem(TOKEN_EXPIRY_KEY);
      renderAuth(null);
      notifyAuth(null);
    });
  }
  const closeLogin = () => {
    loginDialog.close();
    loginForm.reset();
    restoreRememberedUsername();
    authModals.querySelector('#rrhhLoginMessage').textContent = '';
  };
  const openLogin = () => {
    restoreRememberedUsername();
    loginDialog.showModal();
    loginUsername.focus();
  };
  authModals.querySelector('[data-close-login]').addEventListener('click', closeLogin);
  authModals.querySelector('[data-close-password]').addEventListener('click', () => passwordDialog.close());
  loginForm.addEventListener('submit', async event => {
    event.preventDefault();
    const username = loginUsername.value.trim();
    loginUsername.value = username;
    if (rememberUsername.checked) localStorage.setItem(rememberedUsernameKey, username);
    else localStorage.removeItem(rememberedUsernameKey);
    const button = loginForm.querySelector('button[type="submit"]');
    const message = authModals.querySelector('#rrhhLoginMessage');
    button.disabled = true;
    message.textContent = 'Verificando acceso…';
    try {
      const response = await fetch(`${apiBase}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password: loginForm.elements.password.value }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || `Error HTTP ${response.status} en ${response.url}`);
      sessionStorage.setItem(TOKEN_KEY, result.token);
      sessionStorage.setItem(TOKEN_EXPIRY_KEY, String(Date.now() + result.expiresIn * 1000));
      closeLogin();
      renderAuth(result);
      notifyAuth(result);
    } catch (error) { message.textContent = error.message; }
    finally { button.disabled = false; }
  });
  passwordForm.addEventListener('submit', async event => {
    event.preventDefault();
    const message = authModals.querySelector('#rrhhPasswordMessage');
    const { passwordActual, passwordNueva, confirmPassword } = Object.fromEntries(new FormData(passwordForm));
    if (passwordNueva !== confirmPassword) { message.textContent = 'Las nuevas contrase&ntilde;as no coinciden.'; return; }
    if (new TextEncoder().encode(passwordNueva).length > 72) { message.textContent = 'La contrase&ntilde;a no puede superar 72 bytes.'; return; }
    const button = passwordForm.querySelector('button[type="submit"]');
    button.disabled = true;
    try {
      const response = await fetch(`${apiBase}/api/auth/password`, { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenValue()}` }, body: JSON.stringify({ passwordActual, passwordNueva, confirmPassword }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || `Error HTTP ${response.status}`);
      message.textContent = result.mensaje || 'Contrase&ntilde;a actualizada.';
      passwordForm.reset();
    } catch (error) { message.textContent = error.message; }
    finally { button.disabled = false; }
  });

  async function restoreAuth() {
    const token = tokenValue();
    if (!token || Number(sessionStorage.getItem(TOKEN_EXPIRY_KEY)) <= Date.now()) {
      sessionStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem(TOKEN_EXPIRY_KEY);
      renderAuth(null);
      notifyAuth(null);
      return;
    }
    try {
      const response = await fetch(`${apiBase}/api/auth/session`, { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' });
      const session = await response.json();
      if (!response.ok || !session.authenticated || !['administrador', 'operador'].includes(session.user?.rol)) throw new Error('Sesion expirada.');
      renderAuth(session.user);
      notifyAuth(session.user);
    } catch {
      sessionStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem(TOKEN_EXPIRY_KEY);
      renderAuth(null);
      notifyAuth(null);
    }
  }
  renderAuth(null);
  restoreRememberedUsername();
  document.addEventListener('rrhh:auth-change', event => renderAuth(event.detail?.user || null));
  restoreAuth();
  window.rrhhOpenLogin = openLogin;

  const whatsapp = document.createElement('div');
  whatsapp.innerHTML = `
    <button class="maintenance-whatsapp-button" id="rrhhWaButton" type="button"
      aria-label="Elegir contacto por WhatsApp" aria-haspopup="dialog"
      aria-controls="rrhhWaModal" aria-expanded="false">
      <img src="${route('img/WhatsApp-grafito.png')}" alt="" aria-hidden="true">
    </button>
    <div class="maintenance-whatsapp-overlay rrhh-wa-overlay" id="rrhhWaModal" role="dialog"
      aria-modal="true" aria-labelledby="rrhhWaTitle" aria-hidden="true">
      <section class="maintenance-whatsapp-card rrhh-wa-card">
        <h2 id="rrhhWaTitle">Elegir contacto de WhatsApp</h2>
        <a href="https://wa.me/12025550101" target="_blank" rel="noopener noreferrer">Contacto 1</a>
        <a href="https://wa.me/12025550102" target="_blank" rel="noopener noreferrer">Contacto 2</a>
        <a href="https://wa.me/12025550103" target="_blank" rel="noopener noreferrer">Contacto 3</a>
        <button id="rrhhWaClose" type="button">Cerrar</button>
      </section>
    </div>`;
  document.body.append(whatsapp);

  const waButton = whatsapp.querySelector('#rrhhWaButton');
  const waModal = whatsapp.querySelector('#rrhhWaModal');
  const closeWaModal = () => {
    waModal.classList.remove('is-visible');
    waModal.setAttribute('aria-hidden', 'true');
    waButton.setAttribute('aria-expanded', 'false');
    waButton.focus();
  };
  waButton.addEventListener('click', () => {
    waModal.classList.add('is-visible');
    waModal.setAttribute('aria-hidden', 'false');
    waButton.setAttribute('aria-expanded', 'true');
    waModal.querySelector('a').focus();
  });
  whatsapp.querySelector('#rrhhWaClose').addEventListener('click', closeWaModal);
  waModal.addEventListener('click', event => {
    if (event.target === waModal) closeWaModal();
  });
  waModal.addEventListener('keydown', event => {
    if (event.key !== 'Tab') return;
    const focusable = [...waModal.querySelectorAll('a[href], button:not(:disabled)')];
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
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && waModal.classList.contains('is-visible')) closeWaModal();
  });

  const mapUrl = 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3601.6318628140593!2d-57.49297322382588!3d-25.48396533503066!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x945c525ca4d7e83b%3A0xa27d522bed160530!2sMetal%C3%BArgica%20Vera%20S.R.L!5e0!3m2!1ses!2spy!4v1781532505861!5m2!1ses!2spy';
  const footer = document.createElement('footer');
  footer.className = 'footer-contacto rrhh-contact-footer';
  footer.id = 'contacto';
  footer.innerHTML =
    '<address aria-labelledby="rrhhFooterContactTitle">' +
      '<h2 id="rrhhFooterContactTitle">Contacto</h2>' +
      '<ul>' +
        '<li><p>Contacto 1</p><i class="fa-solid fa-phone" aria-hidden="true"></i> <a href="tel:+12025550101">+1 (202) 555-0101</a><br><i class="fa-solid fa-envelope" aria-hidden="true"></i> <a href="mailto:contacto1@example.com">contacto1@example.com</a></li>' +
        '<li><p>Contacto 2</p><i class="fa-solid fa-phone" aria-hidden="true"></i> <a href="tel:+12025550102">+1 (202) 555-0102</a><br><i class="fa-solid fa-envelope" aria-hidden="true"></i> <a href="mailto:contacto2@example.com">contacto2@example.com</a></li>' +
        '<li><p>Contacto 3</p><i class="fa-solid fa-phone" aria-hidden="true"></i> <a href="tel:+12025550103">+1 (202) 555-0103</a><br><i class="fa-solid fa-envelope" aria-hidden="true"></i> <a href="mailto:contacto3@example.com">contacto3@example.com</a></li>' +
        '<li><i class="fa-brands fa-facebook" aria-hidden="true"></i> <span>Metal&uacute;rgica Vera S.A.E.</span></li>' +
        '<li><i class="fa-solid fa-globe" aria-hidden="true"></i> <a href="https://www.metalurgicavera.com.py" target="_blank" rel="noopener noreferrer">www.metalurgicavera.com.py</a></li>' +
        '<li><i class="fa-solid fa-location-dot" aria-hidden="true"></i> <span>Ruta PY 01, Km 28,6 (Acceso Sur), Ypan&eacute;</span></li>' +
      '</ul>' +
    '</address>' +
    '<section class="mapa" aria-labelledby="rrhhFooterMapTitle">' +
      '<div class="mapa-description"><span id="rrhhFooterMapTitle"><i class="fa-solid fa-location-dot" aria-hidden="true"></i>Metal&uacute;rgica Vera S.A.E.</span></div>' +
      '<iframe title="Mapa de ubicaci&oacute;n de Metal&uacute;rgica Vera" src="' + mapUrl + '" width="480" height="300" allowfullscreen loading="lazy" referrerpolicy="no-referrer"></iframe>' +
    '</section>';
  document.body.append(footer);
})();

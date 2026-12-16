'use strict';

(() => {
  const scriptUrl = document.currentScript?.src || Array.from(document.scripts)
    .map(script => script.src)
    .find(src => /\/js\/herramientas-layout\.js(?:\?|#|$)/.test(src));
  const frontendRoot = scriptUrl ? new URL('../', scriptUrl) : new URL('/', location.origin);
  const toolsRoot = new URL('herramientas/', frontendRoot).pathname;
  const authorRoot = frontendRoot.pathname;
  const themeStylesheet = document.createElement('link');
  themeStylesheet.rel = 'stylesheet';
  themeStylesheet.href = new URL('css/herramientas-theme-dev.css?v=20261213-notifications-1', frontendRoot).href;
  const currentPath = location.pathname.replace(/\/index\.html$/i, '').replace(/\/+$/, '') || '/';
  const panelToolsPath = `${toolsRoot}panel-herramientas`;
  const embedMode = new URLSearchParams(location.search).get('embed') === '1' &&
    currentPath === panelToolsPath;
  const redirectStorageKey = 'herramientasPostLoginRedirect';
  const protectedToolsPaths = [
    `${toolsRoot}solicitud-herramientas`,
    `${toolsRoot}reporte-herramientas`,
    panelToolsPath,
    `${toolsRoot}usuarios`
  ];
  const ensureWhatsAppStyles = () => {
    ['css/footer-estilo.css?v=20261201-2', 'css/login-modulos.css'].forEach(path => {
      const stylesheetUrl = new URL(path, frontendRoot).href;
      const alreadyLoaded = Array.from(document.querySelectorAll('link[rel="stylesheet"]'))
        .some(link => link.href === stylesheetUrl);
      if (alreadyLoaded) return;
      const stylesheet = document.createElement('link');
      stylesheet.rel = 'stylesheet';
      stylesheet.href = stylesheetUrl;
      document.head.append(stylesheet);
    });
  };
  const protectedToolsTarget = value => {
    if (!value) return null;
    try {
      const target = new URL(value, location.href);
      if (target.origin !== location.origin ||
          !protectedToolsPaths.some(path =>
            target.pathname === path || target.pathname.startsWith(`${path}/`))) return null;
      return `${target.pathname}${target.search}${target.hash}`;
    } catch {
      return null;
    }
  };
  const pages = [
    { label: 'Inicio', path: toolsRoot },
    { label: 'Solicitudes', path: `${toolsRoot}#solicitudes` },
    { label: 'Guía', path: `${toolsRoot}#guia` },
    { label: 'Panel', path: `${toolsRoot}#panel` },
    { label: 'Contacto', path: `${toolsRoot}#contacto` }
  ];
  const usuariosPath = `${toolsRoot}usuarios/`;
  const renderNavItems = () => {
    const role = sessionStorage.getItem('herramientas_rol');
    const visiblePages = pages.filter(({ label }) => label !== 'Pedidos' || role !== 'observador');
    if (role === 'administrador') visiblePages.push({ label: 'Usuarios', path: usuariosPath });
    visiblePages.push({ label: 'Autor', path: authorRoot });
    return visiblePages.map(({ label, path }) => {
      const target = new URL(path, location.origin);
      const targetPath = target.pathname.replace(/\/+$/, '') || '/';
      const active = currentPath === targetPath && (!target.hash || location.hash === target.hash) &&
        (label !== 'Inicio' || !location.hash);
      return `<li><a href="${path}"${active ? ' aria-current="page"' : ''}>${label}</a></li>`;
    }).join('');
  };

  const shell = document.createElement('header');
  shell.className = 'tools-site-header';
  shell.innerHTML = `
    <nav class="tools-nav" aria-label="Navegación principal">
      <div class="tools-nav-inner">
        <button class="tools-nav-toggle" type="button" aria-label="Abrir menú"
          aria-controls="toolsMainNav" aria-expanded="false">
          <span></span><span></span><span></span>
        </button>
        <div class="tools-nav-menu" id="toolsMainNav">
          <ul id="toolsNavItems">${renderNavItems()}</ul>
          <div class="tools-nav-auth" id="toolsNavAuth"></div>
        </div>
      </div>
    </nav>
    <div class="tools-banner">
      <div class="tools-banner-inner">
        <img class="tools-brand-mark" src="${new URL('img/Logo_MV_obra.png', frontendRoot).pathname}"
          alt="Logotipo de Metalúrgica Vera S.A.E." width="76" height="76" decoding="async">
        <div class="tools-banner-copy">
          <h1>Herramientas · Metalúrgica Vera S.A.E.</h1>
          <span>Solicitudes, seguimiento y reportes en un solo lugar.</span>
        </div>
      </div>
    </div>
    <div class="tools-auth-modal" id="toolsAuthModal" role="dialog" aria-modal="true"
      aria-labelledby="toolsLoginTitle" aria-hidden="true">
      <section class="tools-auth-card">
        <button class="tools-auth-close" id="toolsAuthClose" type="button"
          aria-label="Cerrar inicio de sesión">&times;</button>
        <p class="tools-auth-eyebrow">ACCESO A HERRAMIENTAS</p>
        <h2 id="toolsLoginTitle">Iniciar sesión</h2>
        <p class="tools-auth-intro">Ingresa con tu cuenta de herramientas.</p>
        <form id="formLogin">
          <label for="username">Usuario</label>
          <input type="text" id="username" name="username" autocomplete="username"
            placeholder="Usuario" maxlength="30" required>
          <label class="tools-remember-user" for="toolsRememberUser"><input type="checkbox" id="toolsRememberUser" name="rememberUser"> Recordar usuario</label>
          <label for="password">Contraseña</label>
          <input type="password" id="password" name="password" autocomplete="current-password" required>
          <p id="mensajeLogin" role="alert" aria-live="polite"></p>
          <button type="submit" id="btnIngresar">Ingresar</button>
        </form>
      </section>
    </div>
    <div class="tools-auth-modal tools-password-modal" id="toolsPasswordModal" role="dialog" aria-modal="true"
      aria-labelledby="toolsPasswordTitle" aria-hidden="true">
      <section class="tools-auth-card tools-password-card">
        <button class="tools-auth-close" id="toolsPasswordClose" type="button"
          aria-label="Cerrar cambio de contraseña">&times;</button>
        <p class="tools-auth-eyebrow">CUENTA DE HERRAMIENTAS</p>
        <h2 id="toolsPasswordTitle">Cambiar contraseña</h2>
        <p class="tools-auth-intro">Confirma tu contraseña actual y elige una nueva.</p>
        <form id="toolsPasswordForm">
          <label for="toolsCurrentPassword">Contraseña actual</label>
          <input type="password" id="toolsCurrentPassword" name="passwordActual" autocomplete="current-password" required>
          <label for="toolsNewPassword">Nueva contraseña</label>
          <input type="password" id="toolsNewPassword" name="passwordNueva" autocomplete="new-password" minlength="6" required>
          <small class="tools-password-help">Mínimo 6 caracteres y máximo 72 bytes.</small>
          <label for="toolsConfirmPassword">Repetir nueva contraseña</label>
          <input type="password" id="toolsConfirmPassword" name="confirmPassword" autocomplete="new-password" minlength="6" required>
          <p id="toolsPasswordMessage" class="tools-password-message" role="alert" aria-live="polite"></p>
          <div class="tools-password-actions">
            <button type="submit">Actualizar contraseña</button>
            <button type="button" id="toolsPasswordCancel">Cancelar</button>
          </div>
        </form>
      </section>
    </div>
    <div class="tools-notifications-overlay" id="toolsNotificationsModal" role="dialog" aria-modal="true"
      aria-labelledby="toolsNotificationsTitle" aria-hidden="true">
      <aside class="tools-notifications-panel">
        <header class="tools-notifications-header">
          <div>
            <p class="tools-notifications-eyebrow">HERRAMIENTAS</p>
            <h2 id="toolsNotificationsTitle">Notificaciones</h2>
            <p id="toolsNotificationsSummary" class="tools-notifications-summary">Cargando pedidos...</p>
          </div>
          <button class="tools-notifications-close" id="toolsNotificationsClose" type="button"
            aria-label="Cerrar notificaciones">&times;</button>
        </header>
        <div id="toolsNotificationsList" class="tools-notifications-list" aria-live="polite"></div>
      </aside>
    </div>
  `;

  document.body.classList.add('tools-layout');
  if (embedMode) document.body.classList.add('tools-embed');
  document.body.insertBefore(shell, document.body.firstChild);

  if (!embedMode) {
    ensureWhatsAppStyles();
    document.head.append(themeStylesheet);
    const whatsapp = document.createElement('div');
    whatsapp.className = 'tools-whatsapp';
    whatsapp.innerHTML = `
      <button class="maintenance-whatsapp-button" id="waButton" type="button"
        aria-label="Elegir contacto por WhatsApp" aria-haspopup="dialog"
        aria-controls="waModal" aria-expanded="false">
        <img src="${new URL('img/WhatsApp-grafito.png', frontendRoot).pathname}" alt="" aria-hidden="true">
      </button>
      <div class="maintenance-whatsapp-overlay" id="waModal" role="dialog" aria-modal="true"
        aria-labelledby="waModalTitle" aria-hidden="true">
        <section class="maintenance-whatsapp-card">
          <h2 id="waModalTitle">Elegir contacto de WhatsApp</h2>
          <a href="https://wa.me/595986780315" target="_blank" rel="noopener noreferrer">Cristino Mora</a>
          <a href="https://wa.me/595982156163" target="_blank" rel="noopener noreferrer">Gustavo González</a>
          <a href="https://wa.me/595986651207" target="_blank" rel="noopener noreferrer">Edgar Ledezma</a>
          <button id="closeBtn" type="button">Cerrar</button>
        </section>
      </div>
    `;
    document.body.append(whatsapp);

    const waButton = whatsapp.querySelector('#waButton');
    const waModal = whatsapp.querySelector('#waModal');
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
      waModal.querySelector('a')?.focus();
    });
    whatsapp.querySelector('#closeBtn').addEventListener('click', closeWaModal);
    waModal.addEventListener('click', event => {
      if (event.target === waModal) closeWaModal();
    });
    waModal.addEventListener('keydown', event => {
      if (event.key !== 'Tab') return;
      const items = [...waModal.querySelectorAll('a[href], button:not(:disabled)')];
      const first = items[0];
      const last = items[items.length - 1];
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
  } else {
    document.head.append(themeStylesheet);
  }

  if (!embedMode) {
    const iconStylesheetUrl = 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css';
    if (!document.querySelector(`link[href="${iconStylesheetUrl}"]`)) {
      const iconStylesheet = document.createElement('link');
      iconStylesheet.rel = 'stylesheet';
      iconStylesheet.href = iconStylesheetUrl;
      document.head.append(iconStylesheet);
    }

    const footer = document.createElement('footer');
    footer.className = 'tools-footer';
    footer.id = 'contacto';
    footer.innerHTML = `
    <div class="tools-footer-inner">
      <section class="tools-footer-contact" aria-labelledby="toolsFooterContactTitle">
        <h2 id="toolsFooterContactTitle">Contacto</h2>
        <address>
          <ul>
            <li><span class="tools-footer-label">Informaciones</span><a href="tel:+595213283240">(+595) 21 3283240/2/3</a></li>
            <li><span class="tools-footer-label">Gustavo González</span><a href="tel:+595982156163">(+595) 982 156163</a></li>
            <li><span class="tools-footer-label">Edgar Ledezma</span><a href="tel:+595986651207">(+595) 986 651207</a></li>
            <li><span class="tools-footer-label">Gustavo González</span><a href="mailto:mantenimiento2@metalurgicavera.com.py">mantenimiento2@metalurgicavera.com.py</a></li>
            <li><span class="tools-footer-label">Edgar Ledezma</span><a href="mailto:herramientas@metalurgicavera.com.py">herramientas@metalurgicavera.com.py</a></li>
            <li><i class="fa-brands fa-facebook" aria-hidden="true"></i><span>Metalúrgica Vera S.A.E.</span></li>
            <li><i class="fa-solid fa-globe" aria-hidden="true"></i><a href="https://www.metalurgicavera.com.py" target="_blank" rel="noopener noreferrer">www.metalurgicavera.com.py</a></li>
            <li><i class="fa-solid fa-location-dot" aria-hidden="true"></i><span>Ruta PY 01, Km 28,6 (Acceso Sur), Ypané</span></li>
          </ul>
        </address>
      </section>
      <section class="tools-footer-map" aria-labelledby="toolsFooterMapTitle">
        <h2 id="toolsFooterMapTitle">Metalúrgica Vera S.A.E.</h2>
        <iframe title="Mapa de ubicación de Metalúrgica Vera"
          src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3601.6318628140593!2d-57.49297322382588!3d-25.48396533503066!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x945c525ca4d7e83b%3A0xa27d522bed160530!2sMetal%C3%BArgica%20Vera%20S.R.L!5e0!3m2!1ses!2spy!4v1781532505861!5m2!1ses!2spy"
          loading="lazy" referrerpolicy="no-referrer">
        </iframe>
      </section>
    </div>
  `;
    document.body.append(footer);
  }

  const nav = shell.querySelector('.tools-nav');
  const navInner = shell.querySelector('.tools-nav-inner');
  const navMenu = shell.querySelector('.tools-nav-menu');
  const navItems = shell.querySelector('#toolsNavItems');
  const toggle = shell.querySelector('.tools-nav-toggle');
  const modal = shell.querySelector('#toolsAuthModal');
  const passwordModal = shell.querySelector('#toolsPasswordModal');
  const notificationsModal = shell.querySelector('#toolsNotificationsModal');
  const notificationsList = shell.querySelector('#toolsNotificationsList');
  const notificationsSummary = shell.querySelector('#toolsNotificationsSummary');
  const authContainer = shell.querySelector('#toolsNavAuth');
  const mobileNav = window.matchMedia('(max-width: 760px)');
  function placeNavAuth() {
    if (mobileNav.matches) navInner.append(authContainer);
    else navMenu.append(authContainer);
  }
  placeNavAuth();
  mobileNav.addEventListener('change', placeNavAuth);
  const rememberedToolsUserKey = 'herramientas_usuario_recordado';
  const usernameInput = modal.querySelector('#username');
  const rememberUser = modal.querySelector('#toolsRememberUser');
  let notificationCountRequestId = 0;
  let notificationDetailsRequestId = 0;
  let notificationRefreshTimer = 0;
  usernameInput.value = localStorage.getItem(rememberedToolsUserKey) || '';
  rememberUser.checked = Boolean(usernameInput.value);
  const closeNav = () => {
    nav.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Abrir menú');
  };
  const closeAccountMenu = (restoreFocus = false) => {
    const menu = authContainer.querySelector('#toolsAccountMenu');
    const accountToggle = authContainer.querySelector('#toolsAccountToggle');
    menu?.classList.remove('is-open');
    accountToggle?.setAttribute('aria-expanded', 'false');
    if (restoreFocus) accountToggle?.focus();
  };
  const setNotificationCount = count => {
    const trigger = authContainer.querySelector('#toolsNotificationsTrigger');
    const badge = trigger?.querySelector('.tools-notification-badge');
    if (!trigger || !badge) return;
    badge.textContent = count > 99 ? '99+' : String(count);
    badge.hidden = count <= 0;
    trigger.setAttribute('aria-label', `Notificaciones: ${count} pedido${count === 1 ? '' : 's'}`);
  };
  const closeNotifications = (restoreFocus = true) => {
    notificationsModal.classList.remove('is-visible');
    notificationsModal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('tools-notifications-open');
    authContainer.querySelector('#toolsNotificationsTrigger')?.setAttribute('aria-expanded', 'false');
    if (restoreFocus) authContainer.querySelector('#toolsNotificationsTrigger')?.focus();
  };
  const openNotifications = () => {
    closeNav();
    closeAccountMenu();
    notificationsModal.classList.add('is-visible');
    notificationsModal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('tools-notifications-open');
    authContainer.querySelector('#toolsNotificationsTrigger')?.setAttribute('aria-expanded', 'true');
    notificationsModal.querySelector('#toolsNotificationsClose').focus();
    loadNotificationDetails();
  };
  const localDateKey = date => {
    const part = value => String(value).padStart(2, '0');
    return `${date.getFullYear()}-${part(date.getMonth() + 1)}-${part(date.getDate())}`;
  };
  const appendNotificationDetail = (container, label, value) => {
    if (value === null || value === undefined || value === '') return;
    const row = document.createElement('p');
    row.className = 'tools-notification-detail';
    const key = document.createElement('strong');
    key.textContent = `${label}: `;
    row.append(key, document.createTextNode(String(value)));
    container.append(row);
  };
  const renderNotifications = pedidos => {
    const now = new Date();
    const today = localDateKey(now);
    const tomorrowDate = new Date(now);
    tomorrowDate.setDate(tomorrowDate.getDate() + 1);
    const tomorrow = localDateKey(tomorrowDate);
    const activos = pedidos.filter(pedido => !['Completado', 'Cancelado'].includes(pedido.estado));
    const items = activos.map(pedido => {
      const vencimiento = String(pedido.fecha_necesidad || '').slice(0, 10);
      const etiquetas = [];
      if (pedido.estado === 'Solicitado') etiquetas.push('Solicitado');
      if (vencimiento && vencimiento < today) etiquetas.push('Vencido');
      else if (vencimiento === today) etiquetas.push('Vence hoy');
      else if (vencimiento === tomorrow) etiquetas.push('Vence mañana');
      return { pedido, etiquetas };
    }).filter(item => item.etiquetas.length > 0)
      .sort((a, b) => {
        const prioridad = item => item.etiquetas.includes('Vencido') ? 0 :
          item.etiquetas.includes('Vence hoy') ? 1 : item.etiquetas.includes('Solicitado') ? 2 : 3;
        return prioridad(a) - prioridad(b) ||
          String(a.pedido.fecha_necesidad || '').localeCompare(String(b.pedido.fecha_necesidad || '')) ||
          Number(b.pedido.id) - Number(a.pedido.id);
      });

    notificationsSummary.textContent = `${items.length} pedido${items.length === 1 ? '' : 's'} para revisar`;
    notificationsList.replaceChildren();
    if (!items.length) {
      const empty = document.createElement('p');
      empty.className = 'tools-notifications-empty';
      empty.textContent = 'No hay pedidos solicitados ni vencimientos próximos.';
      notificationsList.append(empty);
      return;
    }

    for (const { pedido, etiquetas } of items) {
      const card = document.createElement('article');
      card.className = `tools-notification-card${etiquetas.includes('Vencido') ? ' is-overdue' : ''}`;
      const heading = document.createElement('div');
      heading.className = 'tools-notification-card-heading';
      const title = document.createElement('h3');
      title.textContent = `Pedido ${pedido.id}`;
      const state = document.createElement('span');
      state.className = 'tools-notification-state';
      state.textContent = pedido.estado || 'Sin estado';
      heading.append(title, state);
      card.append(heading);

      const tags = document.createElement('div');
      tags.className = 'tools-notification-tags';
      for (const etiqueta of etiquetas) {
        const tag = document.createElement('span');
        tag.className = `tools-notification-tag${etiqueta === 'Vencido' ? ' is-overdue' : ''}`;
        tag.textContent = etiqueta;
        tags.append(tag);
      }
      card.append(tags);
      appendNotificationDetail(card, 'OT', pedido.ot_obra);
      appendNotificationDetail(card, 'Obra', pedido.nombre_obra);
      appendNotificationDetail(card, 'Puntero', pedido.puntero_asignado);
      appendNotificationDetail(card, 'Necesidad', pedido.fecha_necesidad);
      notificationsList.append(card);
    }
  };
  const refreshNotificationCount = async () => {
    if (!sessionStorage.getItem('herramientas_token') || !authContainer.querySelector('#toolsNotificationsTrigger')) return;
    const requestId = ++notificationCountRequestId;
    try {
      const fechaHoy = localDateKey(new Date());
      const response = await API_FETCH(`/api/pedidos/notificaciones/contador?fechaHoy=${encodeURIComponent(fechaHoy)}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'No se pudo actualizar el contador.');
      if (requestId === notificationCountRequestId) setNotificationCount(Number(data.count) || 0);
    } catch {
      // Conserva el último valor hasta el próximo refresco disponible.
    }
  };
  const loadNotificationDetails = async () => {
    if (!sessionStorage.getItem('herramientas_token')) return;
    const requestId = ++notificationDetailsRequestId;
    notificationsSummary.textContent = 'Cargando pedidos...';
    notificationsList.replaceChildren();
    try {
      const pedidos = [];
      let offset = 0;
      const pageSize = 200;
      while (true) {
        const response = await API_FETCH(`/api/pedidos?limit=${pageSize}&offset=${offset}`);
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'No se pudieron cargar los detalles de los pedidos.');
        if (!Array.isArray(data)) throw new Error('La respuesta de pedidos no es válida.');
        pedidos.push(...data);
        if (data.length < pageSize) break;
        offset += pageSize;
      }
      if (requestId === notificationDetailsRequestId) renderNotifications(pedidos);
    } catch (error) {
      if (requestId !== notificationDetailsRequestId) return;
      notificationsSummary.textContent = 'No se pudieron cargar los detalles.';
      notificationsList.replaceChildren();
      const message = document.createElement('p');
      message.className = 'tools-notifications-empty';
      message.textContent = error.message || 'Intenta nuevamente más tarde.';
      notificationsList.append(message);
    }
  };
  const renderAuth = () => {
    navItems.innerHTML = renderNavItems();
    const token = sessionStorage.getItem('herramientas_token');
    const username = sessionStorage.getItem('herramientas_nombre') || 'Mi cuenta';
    const role = sessionStorage.getItem('herramientas_rol');
    document.querySelectorAll('a[href*="/solicitud-herramientas/"]').forEach(link => {
      link.hidden = role === 'observador';
    });
    if (!token) {
      notificationCountRequestId++;
      notificationDetailsRequestId++;
      window.clearInterval(notificationRefreshTimer);
      notificationRefreshTimer = 0;
      closeNotifications(false);
      authContainer.innerHTML = '<button class="tools-auth-trigger" id="toolsLoginTrigger" type="button" aria-haspopup="dialog" aria-controls="toolsAuthModal" aria-expanded="false">Iniciar sesión</button>';
      authContainer.querySelector('#toolsLoginTrigger').addEventListener('click', openLoginModal);
      return;
    }

    authContainer.innerHTML = `
      <div class="tools-user-menu">
        <button class="tools-user-toggle" id="toolsAccountToggle" type="button"
          aria-haspopup="true" aria-controls="toolsAccountMenu" aria-expanded="false">
          <span class="tools-user-icon" aria-hidden="true">●</span>
          <span class="tools-user-name"></span>
          <span class="tools-user-chevron" aria-hidden="true"></span>
        </button>
        <div class="tools-account-menu" id="toolsAccountMenu">
          ${role === 'observador' ? '' : '<button class="tools-account-action" id="toolsChangePassword" type="button">Cambiar contraseña</button>'}
          <button class="tools-account-action" id="toolsLogout" type="button">Cerrar sesión</button>
        </div>
      </div>
    `;
    const notificationTrigger = document.createElement('button');
    notificationTrigger.className = 'tools-notification-trigger';
    notificationTrigger.id = 'toolsNotificationsTrigger';
    notificationTrigger.type = 'button';
    notificationTrigger.setAttribute('aria-label', 'Notificaciones: cargando');
    notificationTrigger.setAttribute('aria-haspopup', 'dialog');
    notificationTrigger.setAttribute('aria-controls', 'toolsNotificationsModal');
    notificationTrigger.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></svg><span class="tools-notification-badge" aria-hidden="true" hidden>0</span>';
    notificationTrigger.addEventListener('click', openNotifications);
    const navAccount = document.createElement('div');
    navAccount.className = 'tools-nav-account';
    const userMenu = authContainer.querySelector('.tools-user-menu');
    authContainer.replaceChildren(navAccount);
    navAccount.append(notificationTrigger, userMenu);
    if (!notificationRefreshTimer) notificationRefreshTimer = window.setInterval(refreshNotificationCount, 120000);
    refreshNotificationCount();
    authContainer.querySelector('.tools-user-name').textContent = username.replace(/\s+/g, '');
    const accountToggle = authContainer.querySelector('#toolsAccountToggle');
    const accountMenu = authContainer.querySelector('#toolsAccountMenu');
    accountToggle.setAttribute('aria-label', `Cuenta de ${username}`);
    accountToggle.addEventListener('click', event => {
      event.stopPropagation();
      const isOpen = accountMenu.classList.toggle('is-open');
      accountToggle.setAttribute('aria-expanded', String(isOpen));
    });
    authContainer.querySelector('#toolsChangePassword')?.addEventListener('click', () => {
      closeAccountMenu();
      openPasswordModal();
    });
    authContainer.querySelector('#toolsLogout').addEventListener('click', () => {
      closeAccountMenu();
      closeNav();
      if (typeof cerrarSesionHerramientas === 'function') cerrarSesionHerramientas();
      else {
        sessionStorage.removeItem('herramientas_token');
        sessionStorage.removeItem('herramientas_nombre');
        sessionStorage.removeItem('herramientas_rol');
      }
      document.dispatchEvent(new Event('herramientas:auth-change'));
      authContainer.querySelector('#toolsLoginTrigger')?.focus();
    });
  };
  const openLoginModal = () => {
    closeNav();
    modal.classList.add('is-visible');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('tools-modal-open');
    modal.querySelector('#username').focus({ preventScroll: true });
  };
  const closeLoginModal = (restoreFocus = true) => {
    modal.classList.remove('is-visible');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('tools-modal-open');
    modal.querySelector('#formLogin').reset();
    usernameInput.value = localStorage.getItem(rememberedToolsUserKey) || '';
    rememberUser.checked = Boolean(usernameInput.value);
    modal.querySelector('#mensajeLogin').textContent = '';
    const trigger = authContainer.querySelector('#toolsLoginTrigger');
    trigger?.setAttribute('aria-expanded', 'false');
    if (restoreFocus && trigger) trigger.focus();
  };
  const passwordForm = passwordModal.querySelector('#toolsPasswordForm');
  const passwordMessage = passwordModal.querySelector('#toolsPasswordMessage');
  let passwordCloseTimer = 0;
  const closePasswordModal = (restoreFocus = true) => {
    window.clearTimeout(passwordCloseTimer);
    passwordCloseTimer = 0;
    passwordModal.classList.remove('is-visible');
    passwordModal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('tools-modal-open');
    passwordForm.reset();
    passwordMessage.textContent = '';
    delete passwordMessage.dataset.state;
    if (restoreFocus) authContainer.querySelector('#toolsAccountToggle')?.focus();
  };
  const openPasswordModal = () => {
    window.clearTimeout(passwordCloseTimer);
    passwordCloseTimer = 0;
    closeNav();
    closeAccountMenu();
    passwordForm.reset();
    passwordMessage.textContent = '';
    delete passwordMessage.dataset.state;
    passwordModal.classList.add('is-visible');
    passwordModal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('tools-modal-open');
    passwordForm.querySelector('#toolsCurrentPassword').focus({ preventScroll: true });
  };
  passwordForm.addEventListener('submit', async event => {
    event.preventDefault();
    const passwordActual = passwordForm.elements.passwordActual.value;
    const passwordNueva = passwordForm.elements.passwordNueva.value;
    const confirmPassword = passwordForm.elements.confirmPassword.value;
    const setMessage = (message, state = 'error') => {
      passwordMessage.textContent = message;
      passwordMessage.dataset.state = state;
    };

    if (passwordNueva !== confirmPassword) {
      setMessage('Las nuevas contraseñas no coinciden.');
      passwordForm.elements.confirmPassword.focus();
      return;
    }
    if (new TextEncoder().encode(passwordNueva).length > 72) {
      setMessage('La nueva contraseña no puede superar 72 bytes.');
      passwordForm.elements.passwordNueva.focus();
      return;
    }

    const submitButton = passwordForm.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    try {
      const response = await API_FETCH('/api/auth/password', {
        method: 'PUT',
        headers: API_JSON_HEADERS,
        body: JSON.stringify({ passwordActual, passwordNueva })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'No se pudo actualizar la contraseña.');
      setMessage(data.mensaje || 'Contraseña actualizada correctamente.', 'success');
      passwordForm.reset();
      passwordCloseTimer = window.setTimeout(() => closePasswordModal(), 1500);
    } catch (error) {
      setMessage(error.message || 'No se pudo actualizar la contraseña.');
    } finally {
      submitButton.disabled = false;
    }
  });

  window.abrirLoginHerramientas = openLoginModal;
  window.cerrarLoginHerramientas = closeLoginModal;
  renderAuth();
  document.addEventListener('herramientas:auth-change', renderAuth);
  window.addEventListener('focus', () => {
    if (sessionStorage.getItem('herramientas_token')) refreshNotificationCount();
  });
  document.addEventListener('herramientas:session-expirada', () => {
    closePasswordModal(false);
    const currentTarget = protectedToolsTarget(`${location.pathname}${location.search}${location.hash}`);
    if (currentTarget) sessionStorage.setItem(redirectStorageKey, currentTarget);
    renderAuth();
    modal.querySelector('#mensajeLogin').textContent = 'Tu sesión venció. Inicia sesión nuevamente para continuar.';
    openLoginModal();
  });

  toggle.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(isOpen));
    toggle.setAttribute('aria-label', isOpen ? 'Cerrar menú' : 'Abrir menú');
  });
  navItems.addEventListener('click', event => {
    if (event.target.closest('a')) closeNav();
  });
  document.addEventListener('click', event => {
    if (!authContainer.contains(event.target)) closeAccountMenu();
    if (!shell.contains(event.target)) closeNav();
  });
  document.addEventListener('click', event => {
    const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
    const target = link ? protectedToolsTarget(link.href) : null;
    if (!target || sessionStorage.getItem('herramientas_token')) return;
    event.preventDefault();
    sessionStorage.setItem(redirectStorageKey, target);
    openLoginModal();
  }, true);
  document.addEventListener('keydown', event => {
    if (event.ctrlKey && event.shiftKey && !event.altKey && event.key.toLowerCase() === 'u') {
      event.preventDefault();
      if (currentPath !== usuariosPath.replace(/\/+$/, '')) location.assign(usuariosPath);
      return;
    }
    if (event.key === 'Escape' && modal.classList.contains('is-visible')) {
      closeLoginModal();
      return;
    }
    if (event.key === 'Escape' && passwordModal.classList.contains('is-visible')) {
      closePasswordModal();
      return;
    }
    if (event.key === 'Escape' && notificationsModal.classList.contains('is-visible')) {
      closeNotifications();
      return;
    }
    if (event.key === 'Escape') {
      if (authContainer.querySelector('#toolsAccountMenu.is-open')) {
        closeAccountMenu(true);
        return;
      }
      if (nav.classList.contains('is-open')) {
        closeNav();
        toggle.focus();
      }
    }
    const activeModal = notificationsModal.classList.contains('is-visible') ? notificationsModal :
      passwordModal.classList.contains('is-visible') ? passwordModal :
        modal.classList.contains('is-visible') ? modal : null;
    if (event.key !== 'Tab' || !activeModal) return;
    const focusable = [...activeModal.querySelectorAll('button:not(:disabled), input:not(:disabled)')];
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && (document.activeElement === first || !activeModal.contains(document.activeElement))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (document.activeElement === last || !activeModal.contains(document.activeElement))) {
      event.preventDefault();
      first.focus();
    }
  });
  modal.querySelector('#toolsAuthClose').addEventListener('click', () => closeLoginModal());
  modal.addEventListener('click', event => event.stopPropagation());
  passwordModal.querySelector('#toolsPasswordClose').addEventListener('click', () => closePasswordModal());
  passwordModal.querySelector('#toolsPasswordCancel').addEventListener('click', () => closePasswordModal());
  passwordModal.addEventListener('click', event => {
    if (event.target === passwordModal) closePasswordModal();
  });
  passwordModal.addEventListener('click', event => event.stopPropagation());
  notificationsModal.querySelector('#toolsNotificationsClose').addEventListener('click', () => closeNotifications());
  notificationsModal.addEventListener('click', event => {
    if (event.target === notificationsModal) closeNotifications();
  });

  const loginRequested = new URLSearchParams(location.search).has('login');
  if (!sessionStorage.getItem('herramientas_token') && !embedMode) {
    const currentTarget = protectedToolsTarget(`${location.pathname}${location.search}${location.hash}`);
    if (currentTarget) {
      sessionStorage.setItem(redirectStorageKey, currentTarget);
      window.location.replace(`${toolsRoot}?login=1`);
      return;
    }
    if (loginRequested) openLoginModal();
  } else if (loginRequested && !embedMode) {
    openLoginModal();
  }
  if (loginRequested && !embedMode) {
    history.replaceState(null, '', `${location.pathname}${location.hash}`);
  }
})();

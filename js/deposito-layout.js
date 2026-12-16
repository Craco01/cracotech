'use strict';

(() => {
  const scriptUrl = document.currentScript?.src || Array.from(document.scripts)
    .map(script => script.src)
    .find(src => /\/js\/deposito-layout\.js(?:\?|#|$)/.test(src));
  const frontendRoot = scriptUrl ? new URL('../', scriptUrl) : new URL('/', location.origin);
  const depositoRoot = new URL('deposito/', frontendRoot).pathname;
  const frontendPath = frontendRoot.pathname;
  const assetUrl = name => new URL(`img/${name}`, frontendRoot).pathname;
  const contacts = [
    { name: 'Contacto 1', phone: '+1 (202) 555-0101', tel: '+12025550101', email: 'contacto1@example.com', whatsapp: '12025550101' },
    { name: 'Contacto 2', phone: '+1 (202) 555-0102', tel: '+12025550102', email: 'contacto2@example.com', whatsapp: '12025550102' },
    { name: 'Contacto 3', phone: '+1 (202) 555-0103', tel: '+12025550103', email: 'contacto3@example.com', whatsapp: '12025550103' }
  ];

  const ensureStylesheet = href => {
    const url = new URL(href, frontendRoot).href;
    if (Array.from(document.querySelectorAll('link[rel="stylesheet"]'))
      .some(link => link.href === url)) return;
    const stylesheet = document.createElement('link');
    stylesheet.rel = 'stylesheet';
    stylesheet.href = url;
    document.head.append(stylesheet);
  };
  ensureStylesheet('css/footer-estilo.css?v=20261201-2');
  ensureStylesheet('https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css');
  ensureStylesheet('css/deposito-palette.css?v=20261204-3');
  ensureStylesheet('css/login-modulos.css');
  ensureStylesheet('css/deposito-mobile-tables.css?v=20261216-cards-1');

  const labelDataTables = () => {
    document.querySelectorAll('table:not(.tabla-filtros)').forEach(table => {
      if (table.closest('.libre-items-table-wrap')) return;
      if (!table.tHead || !table.tBodies.length) return;
      const body = table.tBodies[0];
      const firstDataRow = Array.from(body.rows).find(row => row.cells.length > 1 && !row.querySelector('[colspan]'));
      const headerRows = Array.from(table.tHead.rows);
      const widestHeader = Math.max(0, ...headerRows.map(row => Array.from(row.cells).reduce((count, cell) => count + cell.colSpan, 0)));
      const columnCount = firstDataRow?.cells.length || widestHeader;
      if (!columnCount) return;
      let labels = [];
      for (let rowIndex = headerRows.length - 1; rowIndex >= 0; rowIndex -= 1) {
        const rowLabels = [];
        for (const cell of headerRows[rowIndex].cells) {
          const label = cell.innerText.replace(/\s+/g, ' ').trim();
          for (let span = 0; span < cell.colSpan; span += 1) rowLabels.push(label);
        }
        if (rowLabels.filter(Boolean).length >= columnCount) {
          labels = rowLabels;
          break;
        }
      }
      if (labels.length < columnCount) return;
      Array.from(body.rows).forEach(row => {
        Array.from(row.cells).forEach((cell, index) => {
          if (cell.colSpan === 1 && labels[index]) cell.dataset.label = labels[index];
        });
      });
      table.classList.add('deposito-mobile-card-table');
    });
  };
  labelDataTables();
  new MutationObserver(labelDataTables).observe(document.body, { childList: true, subtree: true });

  const header = document.createElement('header');
  header.className = 'deposito-header';
  header.innerHTML = `
    <nav class="deposito-nav" aria-label="Navegación de Depósito">
      <div class="deposito-nav-inner">
        <button class="deposito-nav-toggle" type="button" aria-label="Abrir menú"
          aria-controls="depositoNavLinks" aria-expanded="false">☰</button>
        <div class="deposito-nav-links" id="depositoNavLinks">
          <a href="${depositoRoot}#inicio">Inicio</a>
          <a href="${depositoRoot}#secciones">Inventario</a>
          <a href="${depositoRoot}#productos">Productos</a>
          <a href="${depositoRoot}panel-inventario/">Panel</a>
          <a href="${depositoRoot}#contacto" data-deposito-contact-link>Contacto</a>
          <a href="${frontendPath}">Autor</a>
        </div>
        <div class="deposito-nav-auth" id="depositoNavAuth"></div>
      </div>
    </nav>
    <div class="deposito-banner">
      <div class="deposito-banner-inner">
        <img src="${assetUrl('Logo MV Vertical SAE.png')}" alt="Logotipo de Metalúrgica Vera S.A.E."
          width="160" height="90">
        <div class="deposito-banner-copy">
          <h1>Depósito · Metalúrgica Vera S.A.E.</h1>
          <span>Gestión de materiales y movimientos del depósito.</span>
        </div>
      </div>
    </div>`;
  document.body.insertBefore(header, document.body.firstChild);

  const authModals = document.createElement('div');
  authModals.innerHTML = `
    <div class="deposito-auth-modal" id="depositoLoginModal" role="dialog" aria-modal="true"
      aria-labelledby="depositoLoginTitle" aria-hidden="true">
      <section class="deposito-auth-card">
        <button class="deposito-auth-close" id="depositoLoginClose" type="button"
          aria-label="Cerrar inicio de sesión">&times;</button>
        <p class="deposito-auth-eyebrow">ACCESO A DEPÓSITO</p>
        <h2 id="depositoLoginTitle">Iniciar sesión</h2>
        <p class="deposito-auth-intro">Ingresa con tu cuenta independiente de Depósito.</p>
        <form id="depositoLoginForm">
          <label for="depositoLoginUsername">Usuario</label>
          <input type="text" id="depositoLoginUsername" autocomplete="username" maxlength="30" required>
          <label class="deposito-remember-user" for="depositoRememberUser">
            <input type="checkbox" id="depositoRememberUser"> Recordar usuario
          </label>
          <label for="depositoLoginPassword">Contraseña</label>
          <input type="password" id="depositoLoginPassword" autocomplete="current-password" required>
          <p id="depositoLoginMessage" role="alert" aria-live="polite"></p>
          <button type="submit" id="depositoLoginSubmit">Ingresar</button>
        </form>
      </section>
    </div>
    <div class="deposito-auth-modal" id="depositoPasswordModal" role="dialog" aria-modal="true"
      aria-labelledby="depositoPasswordTitle" aria-hidden="true">
      <section class="deposito-auth-card">
        <button class="deposito-auth-close" id="depositoPasswordClose" type="button"
          aria-label="Cerrar cambio de contraseña">&times;</button>
        <p class="deposito-auth-eyebrow">CUENTA DE DEPÓSITO</p>
        <h2 id="depositoPasswordTitle">Cambiar contraseña</h2>
        <form id="depositoPasswordForm">
          <label for="depositoCurrentPassword">Contraseña actual</label>
          <input type="password" id="depositoCurrentPassword" autocomplete="current-password" required>
          <label for="depositoNewPassword">Nueva contraseña</label>
          <input type="password" id="depositoNewPassword" autocomplete="new-password" minlength="6" required>
          <small>Mínimo 6 caracteres y máximo 72 bytes.</small>
          <label for="depositoConfirmPassword">Repetir nueva contraseña</label>
          <input type="password" id="depositoConfirmPassword" autocomplete="new-password" minlength="6" required>
          <p id="depositoPasswordMessage" role="alert" aria-live="polite"></p>
          <div class="deposito-auth-actions">
            <button type="submit">Actualizar contraseña</button>
            <button type="button" id="depositoPasswordCancel">Cancelar</button>
          </div>
        </form>
      </section>
    </div>`;
  document.body.append(authModals);

  const toggle = header.querySelector('.deposito-nav-toggle');
  const navLinks = header.querySelector('.deposito-nav-links');
  toggle.addEventListener('click', () => {
    const expanded = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(expanded));
    toggle.setAttribute('aria-label', expanded ? 'Cerrar menú' : 'Abrir menú');
    navLinks.classList.toggle('is-open', expanded);
  });
  navLinks.addEventListener('click', event => {
    if (event.target.closest('a')) {
      navLinks.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Abrir menú');
    }
  });

  const footer = document.createElement('footer');
  footer.className = 'footer-contacto deposito-footer';
  footer.id = 'contacto';
  footer.innerHTML = `
    <address aria-labelledby="depositoContactoTitulo">
      <h2 id="depositoContactoTitulo">Contacto</h2>
      <ul>
        ${contacts.map(contact => `
          <li>
            <p>${contact.name}</p>
            <i class="fa-solid fa-phone" aria-hidden="true"></i>
            <a href="tel:${contact.tel}">${contact.phone}</a><br>
            <i class="fa-solid fa-envelope" aria-hidden="true"></i>
            <a href="mailto:${contact.email}">${contact.email}</a>
          </li>`).join('')}
        <li><i class="fa-brands fa-facebook" aria-hidden="true"></i><span>Metalúrgica Vera S.A.E.</span></li>
        <li><i class="fa-solid fa-globe" aria-hidden="true"></i><a href="https://www.metalurgicavera.com.py" target="_blank" rel="noopener noreferrer">www.metalurgicavera.com.py</a></li>
        <li><i class="fa-solid fa-location-dot" aria-hidden="true"></i><span>Ruta PY 01, Km 28,6 (Acceso Sur), Ypané</span></li>
      </ul>
    </address>
    <section class="mapa" aria-labelledby="depositoMapaTitulo">
      <div class="mapa-description"><span id="depositoMapaTitulo"><i class="fa-solid fa-location-dot" aria-hidden="true"></i>Metalúrgica Vera S.A.E.</span></div>
      <iframe id="depositoMapa" title="Mapa de ubicación de Metalúrgica Vera"
        src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3601.6318628140593!2d-57.49297322382588!3d-25.48396533503066!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x945c525ca4d7e83b%3A0xa27d522bed160530!2sMetal%C3%BArgica%20Vera%20S.R.L!5e0!3m2!1ses!2spy!4v1781532505861!5m2!1ses!2spy"
        loading="lazy" referrerpolicy="no-referrer"></iframe>
    </section>
  `;
  document.body.append(footer);

  const whatsapp = document.createElement('div');
  whatsapp.innerHTML = `
    <button class="maintenance-whatsapp-button" id="depositoWaButton" type="button"
      aria-label="Elegir contacto por WhatsApp" aria-haspopup="dialog"
      aria-controls="depositoWaModal" aria-expanded="false">
      <img src="${assetUrl('WhatsApp-grafito.png')}" alt="" aria-hidden="true">
    </button>
    <div class="maintenance-whatsapp-overlay" id="depositoWaModal" role="dialog"
      aria-modal="true" aria-labelledby="depositoWaTitle" aria-hidden="true">
      <section class="maintenance-whatsapp-card">
        <h2 id="depositoWaTitle">Elegir contacto de WhatsApp</h2>
        ${contacts.map(contact => `
          <a href="https://wa.me/${contact.whatsapp}" target="_blank"
            rel="noopener noreferrer">${contact.name}</a>`).join('')}
        <button id="depositoWaClose" type="button">Cerrar</button>
      </section>
    </div>`;
  document.body.append(whatsapp);

  const waButton = whatsapp.querySelector('#depositoWaButton');
  const waModal = whatsapp.querySelector('#depositoWaModal');
  const closeWhatsapp = () => {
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
  whatsapp.querySelector('#depositoWaClose').addEventListener('click', closeWhatsapp);
  waModal.addEventListener('click', event => {
    if (event.target === waModal) closeWhatsapp();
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
    if (event.key === 'Escape' && waModal.classList.contains('is-visible')) closeWhatsapp();
  });
})();

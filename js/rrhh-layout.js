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
    : page === 'ficha'
      ? 'Ficha imprimible · FR-158'
      : page === 'reportes'
        ? 'Consulta de fichas del personal'
        : 'Gestión de personas y fichas FR-158';
  const links = [
    { label: 'Inicio', href: moduleRoot, active: page === 'rrhh' && !location.hash },
    { label: 'Actualización de datos · FR-158', href: `${moduleRoot}#fr158`, active: page === 'rrhh' && location.hash === '#fr158' },
    { label: 'Evaluación de desempeño', href: `${moduleRoot}#evaluacion-desempeno`, active: page === 'rrhh' && location.hash === '#evaluacion-desempeno' },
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
        </div>
        <a class="rrhh-nav-auth" id="rrhhNavLogin" href="${route('rrhh/reportes/')}#login">Iniciar sesi&oacute;n</a>
      </div>
    </nav>
    <div class="rrhh-banner">
      <img src="${route('img/Logo MV Vertical SAE.png')}" alt="" width="68" height="68">
      <div><p>GESTIÓN DE PERSONAS · FR-158</p><h1>Recursos Humanos</h1><span>${pageTitle}</span></div>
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

  const whatsapp = document.createElement('div');
  whatsapp.innerHTML = `
    <button class="maintenance-whatsapp-button" id="rrhhWaButton" type="button"
      aria-label="Elegir contacto por WhatsApp" aria-haspopup="dialog"
      aria-controls="rrhhWaModal" aria-expanded="false">
      <i class="fa-brands fa-whatsapp" aria-hidden="true"></i>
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

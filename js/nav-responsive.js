document.addEventListener('DOMContentLoaded', () => {
  const navBar = document.querySelector('.nav-bar');
  const toggle = document.querySelector('.nav-toggle');
  const navMenuWrap = document.querySelector('.nav-menu-wrap');
  const listBar = document.querySelector('.list-bar');
  const navLogin = document.getElementById('nav-login');
  const resourcesToggle = document.querySelector('.maintenance-resources-toggle');
  const resourcesMenu = document.getElementById('maintenanceResourcesMenu');

  if (!navBar || !toggle) return;

  toggle.addEventListener('click', () => {
    const isOpen = navBar.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(isOpen));
    if (!isOpen) closeResources();
  });

  function closeResources() {
    if (!resourcesToggle || !resourcesMenu) return;
    resourcesToggle.setAttribute('aria-expanded', 'false');
    resourcesMenu.hidden = true;
  }

  resourcesToggle?.addEventListener('click', () => {
    const isOpen = resourcesToggle.getAttribute('aria-expanded') !== 'true';
    resourcesToggle.setAttribute('aria-expanded', String(isOpen));
    resourcesMenu.hidden = !isOpen;
  });

  document.querySelectorAll('.list-bar a, .list-bar .nav-btn').forEach((link) => {
    link.addEventListener('click', () => {
      navBar.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
      closeResources();
    });
  });

  document.addEventListener('click', (event) => {
    if (!event.target.closest('.maintenance-resources-nav')) closeResources();
    if (!event.target.closest('.nav-bar')) {
      navBar.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    closeResources();
    navBar.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
  });

  // Activa el modo compacto cuando los enlaces no caben junto al acceso.
  const SINGLE_LINE_HEIGHT = 56;
  let checking = false;

  function checkOverflow() {
    if (!navMenuWrap || !listBar || checking) return;
    checking = true;
    navBar.classList.remove('is-compact');
    const wrapped = listBar.offsetHeight > SINGLE_LINE_HEIGHT;
    const overflowX = navMenuWrap.scrollWidth > navMenuWrap.clientWidth + 1;
    if (wrapped || overflowX) {
      navBar.classList.add('is-compact');
    }
    checking = false;
  }

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(checkOverflow, 100);
  });

  if (navLogin && window.MutationObserver) {
    new MutationObserver(checkOverflow).observe(navLogin, { childList: true, subtree: true });
  }

  window.addEventListener('load', checkOverflow);
  checkOverflow();
});


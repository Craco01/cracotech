'use strict';

(() => {
  const PAGE_SIZE = 120;
  const productsBody = document.getElementById('productos-body');
  const searchInput = document.getElementById('productos-search');
  const status = document.getElementById('productos-status');
  const pageStatus = document.getElementById('productos-page-status');
  const previousButton = document.getElementById('productos-prev');
  const nextButton = document.getElementById('productos-next');
  let products = [];
  let filteredProducts = [];
  let currentPage = 0;

  function normalize(value) {
    return String(value ?? '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLocaleLowerCase('es')
      .trim();
  }

  function formatPrice(value) {
    if (value === null || value === undefined || value === '') return '';
    const price = Number(value);
    return Number.isFinite(price)
      ? new Intl.NumberFormat('es-PY', { style: 'currency', currency: 'PYG', maximumFractionDigits: 2 }).format(price)
      : String(value);
  }

  function renderRows() {
    const start = currentPage * PAGE_SIZE;
    const pageProducts = filteredProducts.slice(start, start + PAGE_SIZE);
    productsBody.replaceChildren();

    if (!pageProducts.length) {
      const row = document.createElement('tr');
      const cell = document.createElement('td');
      cell.colSpan = 4;
      cell.className = 'deposito-productos-empty';
      cell.textContent = 'No hay productos para mostrar.';
      row.append(cell);
      productsBody.append(row);
    } else {
      const fragment = document.createDocumentFragment();
      pageProducts.forEach(product => {
        const row = document.createElement('tr');
        [product.codigo, product.descripcion, product.unidad_medida, formatPrice(product.precio_compra)]
          .forEach(value => {
            const cell = document.createElement('td');
            cell.textContent = value === null || value === undefined ? '' : String(value);
            row.append(cell);
          });
        fragment.append(row);
      });
      productsBody.append(fragment);
    }

    const totalPages = Math.ceil(filteredProducts.length / PAGE_SIZE);
    pageStatus.textContent = `${totalPages === 0 ? 0 : currentPage + 1} / ${totalPages} · ${filteredProducts.length} producto(s)`;
    previousButton.disabled = currentPage === 0;
    nextButton.disabled = (currentPage + 1) * PAGE_SIZE >= filteredProducts.length;
  }

  function updateView() {
    const terms = normalize(searchInput.value).split(/\s+/).filter(Boolean);
    filteredProducts = products.filter(product => {
      const fields = [product.codigo, product.descripcion, product.unidad_medida].map(normalize);
      return terms.every(term => fields.some(field => field.includes(term)));
    });
    currentPage = 0;
    renderRows();
  }

  searchInput.addEventListener('input', updateView);
  previousButton.addEventListener('click', () => {
    if (currentPage === 0) return;
    currentPage -= 1;
    renderRows();
  });
  nextButton.addEventListener('click', () => {
    if ((currentPage + 1) * PAGE_SIZE >= filteredProducts.length) return;
    currentPage += 1;
    renderRows();
  });

  async function loadProducts() {
    if (window.DEPOSITO_PREVIEW_ONLY) {
      status.textContent = 'Vista previa: catálogo no conectado al backend.';
      renderRows();
      return;
    }

    status.textContent = 'Cargando productos...';
    try {
      const response = await API_FETCH('/productos');
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || `HTTP ${response.status}`);
      if (!Array.isArray(result)) throw new Error('La respuesta del catálogo tiene un formato inesperado.');
      products = result;
      status.textContent = `${products.length} producto(s) cargado(s).`;
      updateView();
    } catch (error) {
      console.error('Error al cargar productos de Depósito:', error);
      status.textContent = `No se pudieron cargar los productos de Depósito: ${error.message}`;
      filteredProducts = [];
      renderRows();
    }
  }

  if (window.DEPOSITO_PREVIEW_ONLY || sessionStorage.getItem('deposito_token')) {
    loadProducts();
  } else {
    status.textContent = 'Inicia sesión para consultar los productos de Depósito.';
  }
})();

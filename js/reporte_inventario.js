/* ==========================================================
   Reporte de Inventario - Listado para Inventario
   Obtiene los datos mediante GET a un endpoint que expone
  la tabla "Inventario" (Codigo, Producto, UM, StockF9,
  CantidadFisica, Diferencia, Ubicacion, Observacion)
   y arma la tabla imprimible con el formato del PDF original.
   ========================================================== */

const DEFAULT_ENDPOINT = "/api/inventario";
const CODIGO_PROVISIONAL_INICIAL = 33000;
const CAMPOS_ORDENABLES = {
  codigo: { etiqueta: "Código", tipo: "texto" },
  producto: { etiqueta: "Producto", tipo: "texto" },
  um: { etiqueta: "Unidad de medida", tipo: "texto" },
  ubicacion: { etiqueta: "Ubicación", tipo: "texto" },
  stockF9: { etiqueta: "Stock F9", tipo: "numero" },
  cantidadFisica: { etiqueta: "Cantidad física", tipo: "numero" },
  diferencia: { etiqueta: "Diferencia", tipo: "numero" },
  observacion: { etiqueta: "Observación", tipo: "texto" }
};
const comparadorTexto = new Intl.Collator("es", { numeric: true, sensitivity: "base" });
let filasInventarioCargadas = [];

document.addEventListener("DOMContentLoaded", () => {
  pintarFechaHora();

  const btnImprimir = document.getElementById("btnImprimir");

  btnImprimir.addEventListener("click", () => {
    window.print();
  });

  document.getElementById("btnExportarExcel").addEventListener("click", () => {
    try {
      const filas = document.body.dataset.sortable === "true"
        ? ordenarFilasImprimible(filasInventarioCargadas)
        : ordenarAdicionalesAlFinal(filasInventarioCargadas);
      const filasExcel = filas.map(fila => [
        fila.codigo,
        fila.producto,
        fila.um,
        fila.ubicacion,
        fila.stockF9,
        toNumeroOpcional(fila.cantidadFisica),
        fila.diferencia,
        fila.observacion
      ]);
      const fecha = new Date();
      const fechaArchivo = `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, "0")}-${String(fecha.getDate()).padStart(2, "0")}`;
      window.exportarReporteDepositoExcel({
        filename: `inventario-deposito-${fechaArchivo}.xlsx`,
        sheetName: "Inventario",
        headers: ["Código", "Descripción de Producto", "UM", "Ubicación", "Stock F9", "Cantidad Física", "Diferencia", "Observación"],
        rows: filasExcel,
        widths: [14, 42, 10, 24, 14, 17, 14, 34]
      });
    } catch (error) {
      document.getElementById("estado").textContent = error.message || "No se pudo exportar el archivo Excel.";
      document.getElementById("estado").classList.add("error");
    }
  });

  if (document.body.dataset.sortable === "true") {
    document.getElementById("ordenarPor").addEventListener("change", actualizarOrdenImprimible);
    document.getElementById("direccionOrden").addEventListener("change", actualizarOrdenImprimible);
  }

  if (document.body.dataset.depositoReport === 'true') {
    inicializarReporteDeposito();
  } else {
    cargarInventario(document.body.dataset.inventoryEndpoint || DEFAULT_ENDPOINT);
  }
});

function pintarFechaHora() {
  const ahora = new Date();
  document.getElementById("fechaHora").textContent = formatearFechaHora(ahora);
  document.getElementById("fechaCorta").textContent = formatearFecha(ahora);
}

function formatearFechaHora(d) {
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  return `${dd}/${mm}/${yyyy} ${hh}:${min}`;
}

function formatearFecha(d) {
  return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
}

/* ---------- Carga de datos vía GET ---------- */

async function inicializarReporteDeposito() {
  const depositoSelect = document.getElementById('report-deposito');
  const versionSelect = document.getElementById('report-version');
  const params = new URLSearchParams(window.location.search);
  const depositoPreferido = params.get('depositoId');
  const cargaPreferida = params.get('cargaId');

  depositoSelect.addEventListener('change', () => cargarVersionesDeposito(depositoSelect.value));
  versionSelect.addEventListener('change', () => cargarInventarioDeposito());

  if (window.DEPOSITO_PREVIEW_ONLY) {
    depositoSelect.add(new Option('Depósito Central (vista previa)', ''));
    versionSelect.add(new Option('Sin conexión al backend', ''));
    const estado = document.getElementById('estado');
    estado.textContent = 'Vista previa: no hay datos de inventario sin conexión al backend.';
    document.getElementById('depositoInfo').textContent = 'Depósito Central (vista previa)';
    renderizarTabla([]);
    return;
  }

  try {
    const response = await API_FETCH('/api/deposito/depositos', { cache: 'no-store' });
    const depositos = await response.json();
    if (!response.ok) throw new Error(depositos.error || `HTTP ${response.status}`);
    if (!Array.isArray(depositos)) throw new Error('La respuesta de depósitos no tiene el formato esperado.');
    depositoSelect.replaceChildren();
    depositos.forEach(deposito => depositoSelect.add(new Option(deposito.nombre, String(deposito.id))));
    if (!depositos.length) {
      depositoSelect.add(new Option('No hay depósitos', ''));
      document.getElementById('estado').textContent = 'No hay depósitos disponibles.';
      return;
    }
    const selected = depositos.find(deposito => String(deposito.id) === depositoPreferido) || depositos[0];
    depositoSelect.value = String(selected.id);
    await cargarVersionesDeposito(selected.id, cargaPreferida);
  } catch (error) {
    const estado = document.getElementById('estado');
    estado.textContent = `No se pudieron cargar los depósitos (${error.message}).`;
    estado.classList.add('error');
    console.error('Error cargando depósitos para impresión:', error);
  }
}

async function cargarVersionesDeposito(depositoId, cargaPreferida = null) {
  const versionSelect = document.getElementById('report-version');
  const estado = document.getElementById('estado');
  if (!depositoId) return;
  try {
    const response = await API_FETCH(
      `/api/deposito/inventario/cargas?depositoId=${encodeURIComponent(depositoId)}`,
      { cache: 'no-store' }
    );
    const versiones = await response.json();
    if (!response.ok) throw new Error(versiones.error || `HTTP ${response.status}`);
    if (!Array.isArray(versiones)) throw new Error('La respuesta de versiones no tiene el formato esperado.');
    versionSelect.replaceChildren();
    versiones.forEach(version => {
      const estadoVersion = version.estado === 'actual' ? 'Actual' : 'Historial';
      versionSelect.add(new Option(
        `${estadoVersion} · ${version.totalFilas} filas · ${version.nombreArchivo}`,
        String(version.id)
      ));
    });
    const selected = versiones.find(version => String(version.id) === String(cargaPreferida)) ||
      versiones.find(version => version.estado === 'actual') || versiones[0];
    if (selected) versionSelect.value = String(selected.id);
    else versionSelect.add(new Option('Sin versiones disponibles', ''));
    await cargarInventarioDeposito();
  } catch (error) {
    estado.textContent = `No se pudieron cargar las versiones (${error.message}).`;
    estado.classList.add('error');
    console.error('Error cargando versiones para impresión:', error);
  }
}

function cargarInventarioDeposito() {
  const depositoId = document.getElementById('report-deposito').value;
  const cargaId = document.getElementById('report-version').value;
  const endpoint = document.body.dataset.inventoryEndpoint || '/api/deposito/inventario';
  const query = new URLSearchParams({ depositoId });
  if (cargaId) query.set('cargaId', cargaId);
  cargarInventario(`${endpoint}?${query.toString()}`);
  const selectedLabel = document.getElementById('report-deposito').selectedOptions[0]?.textContent || '';
  document.getElementById('depositoInfo').textContent = cargaId
    ? `${selectedLabel} · Versión ${cargaId}`
    : selectedLabel;
}

async function cargarInventario(endpoint) {
  const estadoEl = document.getElementById("estado");
  estadoEl.textContent = "Cargando datos...";
  estadoEl.classList.remove("error");

  try {
    const respuesta = await API_FETCH(endpoint, {
      method: "GET",
      headers: { "Accept": "application/json" }
    });

    if (!respuesta.ok) {
      throw new Error(`HTTP ${respuesta.status}`);
    }

    const datos = await respuesta.json();
    filasInventarioCargadas = normalizarFilas(datos);
    const filas = document.body.dataset.sortable === "true"
      ? ordenarFilasImprimible(filasInventarioCargadas)
      : ordenarAdicionalesAlFinal(filasInventarioCargadas);
    renderizarTabla(filas);
    if (document.body.dataset.sortable === "true") {
      document.querySelectorAll("[data-orden-inventario]").forEach(control => {
        control.disabled = false;
      });
      actualizarEtiquetaOrden();
    }
    estadoEl.textContent = `Datos cargados: ${filas.length} línea(s).`;
  } catch (error) {
    estadoEl.textContent = `No se pudieron cargar los datos (${error.message}). Verifique el endpoint GET.`;
    estadoEl.classList.add("error");
    console.error("Error al cargar inventario:", error);
  }
}

function ordenarAdicionalesAlFinal(filas) {
  const inventarioCargado = [];
  const adicionales = [];

  filas.forEach(fila => {
    const codigo = Number(String(fila.codigo).trim());
    if (Number.isSafeInteger(codigo) && codigo >= CODIGO_PROVISIONAL_INICIAL) {
      adicionales.push(fila);
    } else {
      inventarioCargado.push(fila);
    }
  });

  return [...inventarioCargado, ...adicionales];
}

function actualizarOrdenImprimible() {
  renderizarTabla(ordenarFilasImprimible(filasInventarioCargadas));
  actualizarEtiquetaOrden();
}

function ordenarFilasImprimible(filas) {
  const campo = document.getElementById("ordenarPor").value;
  const direccion = document.getElementById("direccionOrden").value;
  const configuracion = CAMPOS_ORDENABLES[campo];
  if (!configuracion) return [...filas];

  return [...filas].sort((a, b) => {
    const valorA = a[campo];
    const valorB = b[campo];
    const vacioA = valorA === null || valorA === undefined || valorA === "";
    const vacioB = valorB === null || valorB === undefined || valorB === "";
    if (vacioA || vacioB) return vacioA === vacioB ? 0 : (vacioA ? 1 : -1);

    let comparacion = configuracion.tipo === "numero"
      ? Number(valorA) - Number(valorB)
      : comparadorTexto.compare(String(valorA), String(valorB));
    if (comparacion === 0 && campo !== "codigo") {
      comparacion = comparadorTexto.compare(String(a.codigo), String(b.codigo));
    }
    return direccion === "desc" ? -comparacion : comparacion;
  });
}

function actualizarEtiquetaOrden() {
  const campo = document.getElementById("ordenarPor").value;
  const direccion = document.getElementById("direccionOrden").value;
  const sentido = direccion === "desc" ? "descendente" : "ascendente";
  document.getElementById("ordenAplicado").textContent =
    `Orden: ${CAMPOS_ORDENABLES[campo].etiqueta} (${sentido})`;
}

/**
 * Acepta tanto un array plano de filas como un objeto { data: [...] }
 * y normaliza los nombres de columna esperados desde la tabla SQL:
 * Codigo, Producto, UM, StockF9, CantidadFisica, Diferencia, Ubicacion
 */
function normalizarFilas(datos) {
  const lista = Array.isArray(datos) ? datos : (datos.data || datos.rows || []);

  return lista.map((item) => ({
    codigo: item.Codigo ?? item.codigo ?? "",
    producto: item.Producto ?? item.producto ?? item.Descripcion ?? "",
    um: item.UM ?? item.um ?? "",
    ubicacion: item.Ubicacion ?? item.ubicacion ?? "",
    stockF9: toNumeroOpcional(item.StockF9 ?? item.stockF9 ?? item.Stock ?? item.stock),
    cantidadFisica: item.CantidadFisica ?? item.cantidadFisica ?? null,
    diferencia: toNumeroOpcional(item.Diferencia ?? item.diferencia),
    observacion: item.Observacion ?? item.observacion ?? ""
  }));
}

function toNumero(valor) {
  const n = Number(valor);
  return Number.isFinite(n) ? n : 0;
}

function toNumeroOpcional(valor) {
  if (valor === null || valor === undefined || valor === "") return null;
  const numero = Number(valor);
  return Number.isFinite(numero) ? numero : null;
}

/* ---------- Render de la tabla ---------- */

function renderizarTabla(filas) {
  const cuerpo = document.getElementById("cuerpoTabla");
  cuerpo.innerHTML = "";

  if (!filas.length) {
    cuerpo.innerHTML = `<tr><td colspan="8" class="sin-datos">No hay registros para mostrar.</td></tr>`;
    actualizarTotales(0, 0, 0, 0);
    return;
  }

  let totalStock = 0;
  let totalFisica = 0;
  let totalDiferencia = 0;

  const fragment = document.createDocumentFragment();

  filas.forEach((fila, indice) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${escapeHtml(fila.codigo)}</td>
      <td>${escapeHtml(fila.producto)}</td>
      <td>${escapeHtml(fila.um)}</td>
      <td>${escapeHtml(fila.ubicacion)}</td>
      <td>${formatearNumero(fila.stockF9)}</td>
      <td class="celda-f9">${
        fila.cantidadFisica !== null && fila.cantidadFisica !== undefined
          ? formatearNumero(toNumero(fila.cantidadFisica))
          : ""
      }</td>
      <td>${formatearNumero(fila.diferencia)}</td>
      <td>${escapeHtml(fila.observacion)}</td>
    `;
    fragment.appendChild(tr);

    totalStock += fila.stockF9;
    if (fila.cantidadFisica !== null && fila.cantidadFisica !== undefined) {
      totalFisica += toNumero(fila.cantidadFisica);
    }
    if (fila.diferencia !== null) totalDiferencia += fila.diferencia;
  });

  cuerpo.appendChild(fragment);
  actualizarTotales(totalStock, totalFisica, totalDiferencia, filas.length);
}

function actualizarTotales(totalStock, totalFisica, totalDiferencia, lineas) {
  document.getElementById("totalStock").textContent = formatearNumero(totalStock);
  document.getElementById("totalFisica").textContent = formatearNumero(totalFisica);
  document.getElementById("totalDiferencia").textContent = formatearNumero(totalDiferencia);

  document.getElementById("totalStockResumen").textContent = formatearNumero(totalStock);
  document.getElementById("totalLineas").textContent = String(lineas);
}

/* ---------- Utilidades ---------- */

function formatearNumero(n) {
  if (n === null || n === undefined || n === "") return "";
  const numero = Number(n);
  if (!Number.isFinite(numero)) return "";
  return numero.toLocaleString("es-ES", { maximumFractionDigits: 3 });
}

function escapeHtml(texto) {
  const div = document.createElement("div");
  div.textContent = texto ?? "";
  return div.innerHTML;
}

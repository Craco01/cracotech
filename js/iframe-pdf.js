// Definición de grupos con sus PDFs en la nube
const grupos = {
  // Grupo 1 – Soldadoras
  grupo1: [
    { nombre: "Ficha técnica - UNIVERSAL 400", url: "https://drive.google.com/file/d/1qsKYTIog5T156I1egmxsWtwqLcih6-0M/preview" },
    { nombre: "Ficha técnica - SPARC 226", url: "https://drive.google.com/file/d/1YlGrstANFU2LayfJBwPlteuVoS3_Tm8P/preview" },
    { nombre: "Ficha técnica - UNIMIG 318", url: "https://drive.google.com/file/d/16ezVkPtwUIcaOj5U5R2sIUjPDW6Xlcti/preview" },
    { nombre: "Ficha técnica - UNIMIG 418", url: "https://drive.google.com/file/d/1vR3kg2uc3WzgJ90KOTJtSQtzbUaUls62/preview" },
    { nombre: "Ficha técnica - UNIMIG 498", url: "https://drive.google.com/file/d/1diU5IFb7bpnn8VwD90dA9OYEJv1LlehM/preview" },
    { nombre: "Ficha técnica - GLOBUS 201", url: "https://drive.google.com/file/d/17KD4H1pj357SDpaph_9ZT7pU845Ir3-E/preview" },
    { nombre: "Ficha técnica - MAXI MIG 298", url: "https://drive.google.com/file/d/1Zf92ZRRBSyIHAATI7zxPD-yTcShFmjtX/preview" },

    { nombre: "Lista de partes - UNIVERSAL 400", url: "https://drive.google.com/file/d/1s2chk30iWlxm3VdUlhOTVGcVCZKzHmrE/preview" },
    { nombre: "Lista de partes - SPARC 226", url: "https://drive.google.com/file/d/1oIGtz1gVwDvCDB1WxzGJoiOYZnbR7kB_/preview" },
    { nombre: "Lista de partes - UNIMIG 318", url: "https://drive.google.com/file/d/1ZWVF7T_Tic9_UJlJQaekli5Rvf026ovS/preview" },
    { nombre: "Lista de partes - UNIMIG 418", url: "https://drive.google.com/file/d/1E1uvr2pqPrs7O3eYfJzrOoyly5x9Al_3/preview" },
    { nombre: "Lista de partes - UNIMIG 498", url: "https://drive.google.com/file/d/1fP3VUbk3dnkZCMTwgNUAaHi0g6eA4QwR/preview" },
    { nombre: "Lista de partes - GLOBUS 201", url: "https://drive.google.com/file/d/1llezZ5wjojA14Yo8Y6v5cFH7YTQRSf4M/preview" },
    { nombre: "Lista de partes - MAXI MIG 298", url: "https://drive.google.com/file/d/1Y7qN6J49ZBNXGM9O1zwrAf0PKAPGSISM/preview" },

    { nombre: "Manual de usuario - UNIVERSAL 400", url: "https://drive.google.com/file/d/1bVWo3AQlKbcVvWEuYEkxZhl3fC6H9aGs/preview" },
    { nombre: "Manual de usuario - SPARC 226", url: "https://drive.google.com/file/d/1qGLsKpycD4GKRDhqYZxekxsh7_2oycXD/preview" },
    { nombre: "Manual de usuario - UNIMIG 318/418/498/298", url: "https://drive.google.com/file/d/1Kx8OG7e5rCGnTHUQ4wjj8y2X78sjVx_f/preview" },
    { nombre: "Manual de usuario - GLOBUS 201", url: "https://drive.google.com/file/d/1uujh75E1piyqH2eAIKdJmtWNUJMvjavE/preview" },
  ],

  // Grupo 2 – Herramientas Makita
  grupo2: [
    { nombre: "Ficha técnica - 9557hnr", url: "https://drive.google.com/file/d/1jTB1a9Hq1zMhCWdK7OKDbVow1F9USJV0/preview" },
    { nombre: "Ficha técnica - ga9020", url: "https://drive.google.com/file/d/12OwNbdfhTAF1cBBXVV8xPNU50wJnwbDR/preview" },
    { nombre: "Ficha técnica - hp1640", url: "https://drive.google.com/file/d/1Pujn6XnM3ihYCGdohBtw7vAIxCYmPI3d/preview" },
    { nombre: "Ficha técnica - gd0600", url: "https://drive.google.com/file/d/1WVDzA-yDoButLqOkOLozaJ3VtBi3oxnP/preview" },
    { nombre: "Ficha técnica - gd0800c", url: "https://drive.google.com/file/d/1eCHOzcTWYU9HzqNJwZ_I3PpHpvBv7N9J/preview" },
    { nombre: "Ficha técnica - hr2470", url: "https://drive.google.com/file/d/19E9F-9jQvIeYJ1gyzmrOM18aQumEs5Ih/preview" },
    { nombre: "Ficha técnica - fs2700", url: "https://drive.google.com/file/d/15mtw9YSztA9eN6lAR6-WdyApBOhtV-jx/preview" },
    { nombre: "Despiece - 9557NB", url: "https://drive.google.com/file/d/1IFnwmV4QKdsVddhzbQuDXQZuDVir63eT/preview" },
    { nombre: "Despiece - GA9020", url: "https://drive.google.com/file/d/1sm7Zm4DiYqgy2g3k5bW2-aCuWcm6Zgbg/preview" },
    { nombre: "Despiece - HP1640", url: "https://drive.google.com/file/d/1fk9X8Gz5uZUCB9Mj1iX1yts79WUi5WMg/preview" },
    { nombre: "Despiece - GD0601", url: "https://drive.google.com/file/d/1PFOK2ivqXUmWTya5n6mRanHryvruKYKl/preview" },
    { nombre: "Despiece - GD0800C", url: "https://drive.google.com/file/d/1EJp_2PDpCKg9YgwKV1PiL7ahFoVzJz1Q/preview" },
    { nombre: "Despiece - HR2470", url: "https://drive.google.com/file/d/1ja150ukRLV65S8jC8lVEprYuHaddetzk/preview" },
    { nombre: "Despiece - FS2700", url: "https://drive.google.com/file/d/11FiAAgSGX7F4PAR5oMEgcYkgTgVJvIuu/preview" },
    { nombre: "Método de reparación - HR2470", url: "https://drive.google.com/file/d/1aRs0pCBbiGALNCI82hkUnkCqdk1sfzFI/preview" },
    { nombre: "Método de reparación - FS2700", url: "https://drive.google.com/file/d/1vJAAEMbB3D5788WvFgF5chdxndNLmbCa/preview" },
  ],

  // Grupo 3 – Documentos eléctricos
  grupo3: [
    { nombre: "Norma Paraguaya NP_2_028_13", url: "https://drive.google.com/file/d/1XAzptRdntv93bbRDq-1msQfz68s0M_SI/preview" },
    { nombre: "Reglamento de Baja Tensión Vigente", url: "https://drive.google.com/file/d/19y7gRFtq-7rz2JAW7EYhQtodL1WTJ98A/preview" },
    { nombre: "Pliego de Tarifas NRO 21", url: "https://drive.google.com/file/d/1foU9XfrNHWsEwwFAVwCV0I1gSl_lZwFl/preview" },
    { nombre: "Temario para examen de matriculación", url: "https://drive.google.com/file/d/1CWZ8e-42UJ-ZNtx2guOwzD47a6K5O4jr/preview" },
    { nombre: "Solicitud de Carnet de Electricista Particular", url: "https://drive.google.com/file/d/1K_-Af_EU2MdT3tAAjG86LP7viAGqMBO9/preview" },
    { nombre: "Calendario MEEDA 2026", url: "https://drive.google.com/file/d/1h-9kdg7cFkY8LYLMzl84FtlQbOeNbdXQ/preview" },
    { nombre: "RP46876 Manual de cálculo tasa de conexión", url: "https://drive.google.com/file/d/1p83M14e8129jHksOphZ8kinRf1lmafJE/preview" },
    { nombre: "Cálculo sección de conductor baja tensión", url: "https://drive.google.com/file/d/1uJP6R-lDbFIlg6eQh46u7e5vntccwv6y/preview" },
    { nombre: "Norma de instalaciones Electromecánicas", url: "https://drive.google.com/file/d/1r7SelOf9RZO-BrkVY5tEwHCBsulSDk85/preview" },
  ],

  // Grupo 4 – Datos de Puete Grúa
  grupo4: [
  
    { nombre: "Manual de Mantenimiento Preventivo Puente Grúa", url: "https://drive.google.com/file/d/1Hc3-X2axP_qdzaagbxcaq6StyxR7ieuQ/preview" },
    { nombre: "Rueda, Motorreductores, Carrocabezales de Puente Grúa", url: "https://drive.google.com/file/d/1_B78FxjxqopvjfIVqyJtOb67xfrrfmQ3/preview" },
    { nombre: "Características y Especificaciones Polipasto a Cadena", url: "https://drive.google.com/file/d/1lT6Vs5rfcd7s-mGOb_idElS2-Z3SNhda/preview" },
    { nombre: "Características y Especificaciones Polipasto a Cabo", url: "https://drive.google.com/file/d/1lr5H7bKhPedIi1Js45lWYUlNcnI8H1_J/preview" },
    { nombre: "Accesorios Puente Grúa por capacidades", url: "https://docs.google.com/spreadsheets/d/e/2PACX-1vRMdws-7J5eroY1-TIIkMxuvM1A-V6n0Bo5Z2cbM63cXsGCsGYrI62kl-4IdvxMkg/pubhtml?widget=true&amp;headers=false" },
    { nombre: "Tabla de parámetros puente grúa", url: "https://mvaceros-my.sharepoint.com/personal/reparaciones_metalurgicavera_com_py/_layouts/15/Doc.aspx?sourcedoc={3c0b4334-ae8f-4749-a77e-8eb81cefa590}&action=embedview&AllowTyping=True&ActiveCell='CALCULOS'!A2&wdInConfigurator=True&wdInConfigurator=True&edaebf=rslc0" },
    { nombre: "Acta de recepción de puente grúa", url: "https://drive.google.com/file/d/16RwDfiw30xJiADDeSlZojfP1Pdx7tebe/preview" },
    { nombre: "Presentación Puentes Grúa, generalidades y consideraciones", url: "https://docs.google.com/presentation/d/e/2PACX-1vQgTdK_NJK4rEcTRQuszWaxL7_v_HoJEr6ZeXE8JGKYVdUTmfYI5hHnvpiqkjRBnw/pubembed?start=false&loop=false&delayms=15000" },
    { nombre: "Curso de Seguridad, Uso y Manejo de Puentes Grúas", url: "https://docs.google.com/presentation/d/e/2PACX-1vSGwGk2um4Y6tZEuBOu70gzm2DCwW6myv1eH9W1Fxyxn4Ryi6AAgurU_069Pti77w/pubembed?start=false&loop=false&delayms=15000" },
    { nombre: "Datos técnicos de Polipastos Puente Grúa", url: "https://drive.google.com/file/d/1HghffDYRfwxRNkNDxZExMNvSqHfWjfvz/preview" },
    { nombre: "Manual de operaciones Guinche a cadena - Inglés", url: "https://drive.google.com/file/d/1bxWzCopRg9S2Rr6tQhWXPZKlqLWJ1Q5K/preview" },
    { nombre: "Modelo 3D", url: "link:https://cad.onshape.com/documents/c28c9693bdd10cdc1f48da6e/w/fcf09065dd80c17df7290cd9/e/dc14b814c5d5d45325fcb6de" },
  ],

};

// Función para cargar un grupo en el select
function cargarGrupo(nombreGrupo) {
  const lista = document.getElementById("listaDocs");
  lista.innerHTML = '<option value="">-- Elegir documento --</option>';
  grupos[nombreGrupo].forEach(doc => {
    const option = document.createElement("option");
    option.value = doc.url;
    option.textContent = doc.nombre;
    lista.appendChild(option);
  });
  prepararSelectorDocumentos(lista);
  document.getElementById("visor").src = ""; // limpiar iframe
}

function prepararSelectorDocumentos(lista) {
  if (!window.matchMedia("(max-width: 640px)").matches) return;

  let control = document.getElementById("listaDocsPersonalizada");
  if (!control) {
    control = document.createElement("div");
    control.id = "listaDocsPersonalizada";
    control.className = "pg-select-control";

    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "pg-select-trigger";
    boton.setAttribute("aria-label", "Archivo seleccionado");
    boton.setAttribute("aria-haspopup", "listbox");
    boton.setAttribute("aria-expanded", "false");
    boton.setAttribute("aria-controls", "listaDocsOpciones");

    const opciones = document.createElement("div");
    opciones.id = "listaDocsOpciones";
    opciones.className = "pg-select-options";
    opciones.setAttribute("role", "listbox");
    opciones.setAttribute("aria-label", "Documentos disponibles");

    control.append(boton, opciones);
    lista.insertAdjacentElement("afterend", control);

    boton.addEventListener("click", () => {
      const abrir = boton.getAttribute("aria-expanded") !== "true";
      boton.setAttribute("aria-expanded", String(abrir));
      control.classList.toggle("is-open", abrir);
      if (abrir) opciones.querySelector("button")?.focus();
    });

    opciones.addEventListener("keydown", event => {
      const botones = [...opciones.querySelectorAll("button")];
      const indice = botones.indexOf(document.activeElement);
      if (event.key === "Escape") {
        event.preventDefault();
        cerrar();
        boton.focus();
      } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const cambio = event.key === "ArrowDown" ? 1 : -1;
        botones[(indice + cambio + botones.length) % botones.length]?.focus();
      } else if (event.key === "Home" || event.key === "End") {
        event.preventDefault();
        (event.key === "Home" ? botones[0] : botones.at(-1))?.focus();
      }
    });

    document.addEventListener("click", event => {
      if (!control.contains(event.target)) cerrar();
    });
  }

  const boton = control.querySelector(".pg-select-trigger");
  const opciones = control.querySelector(".pg-select-options");
  lista.classList.add("pg-select-native");
  lista.setAttribute("aria-hidden", "true");
  lista.tabIndex = -1;
  if (!lista.dataset.customSync) {
    lista.dataset.customSync = "true";
    lista.addEventListener("change", () => {
      const seleccion = lista.options[lista.selectedIndex];
      boton.textContent = seleccion?.textContent || "-- Elegir documento --";
      opciones.querySelectorAll("[role=option]").forEach((item, index) => {
        item.setAttribute("aria-selected", String(index === lista.selectedIndex));
      });
    });
  }
  opciones.replaceChildren();

  [...lista.options].forEach((option, index) => {
    const opcion = document.createElement("button");
    opcion.type = "button";
    opcion.className = "pg-select-option";
    opcion.setAttribute("role", "option");
    opcion.setAttribute("aria-selected", String(option.value === lista.value));
    opcion.textContent = option.textContent;
    opcion.addEventListener("click", () => {
      lista.selectedIndex = index;
      boton.textContent = option.textContent;
      opciones.querySelectorAll("[role=option]").forEach(item => {
        item.setAttribute("aria-selected", String(item === opcion));
      });
      cerrar();
      boton.focus();
      lista.dispatchEvent(new Event("change", { bubbles: true }));
    });
    opciones.appendChild(opcion);
  });

  const seleccion = lista.options[lista.selectedIndex];
  boton.textContent = seleccion?.textContent || "-- Elegir documento --";

  function cerrar() {
    control.classList.remove("is-open");
    boton.setAttribute("aria-expanded", "false");
  }
}

const selectorDocumentosMovil = window.matchMedia("(max-width: 640px)");
selectorDocumentosMovil.addEventListener("change", event => {
  const lista = document.getElementById("listaDocs");
  if (!lista) return;

  if (event.matches && lista.options.length > 1) {
    prepararSelectorDocumentos(lista);
  } else if (!event.matches) {
    lista.classList.remove("pg-select-native");
    lista.removeAttribute("aria-hidden");
    lista.removeAttribute("tabindex");
  }
});

// Función para mostrar PDF en iframe
function mostrarPDF() {
  const url = document.getElementById("listaDocs").value;
  if (url) {
    document.getElementById("visor").src = url;
  }
}

// Detectar parámetro de grupo en la URL
window.addEventListener("DOMContentLoaded", () => {
  const params = new URLSearchParams(window.location.search);
  const grupo = params.get("grupo");
  if (grupo) {
    cargarGrupo(grupo);
  }
});

// Escuchar cambios en el select y manejar fallback
document.getElementById("listaDocs").addEventListener("change", () => {
  const url = document.getElementById("listaDocs").value;
  const visor = document.getElementById("visor");
  const fallback = document.getElementById("fallback");
  const fallbackLink = document.getElementById("fallback-link");

  if (url.startsWith("link:")) {
    const realUrl = url.replace("link:", "");
    fallbackLink.href = realUrl;
    fallbackLink.textContent = "Abrir modelo 3D";
    fallback.style.display = "inline-flex";
    visor.src = ""; // limpiar iframe
  } else {
    fallback.style.display = "none";
    fallbackLink.textContent = "Abrir documento PDF";
    fallbackLink.href = "#";
    if (url) {
      visor.src = url;
    } else {
      visor.src = "";
    }
  }
});
// Diccionario de nombres personalizados
const nombresGrupos = {
  grupo1: "Datos Técnicos - Equipos de Soldar Helvi",
  grupo2: "Datos Técnicos - Herramientas Eléctricas Makita",
  grupo3: "Reglamento y Documentos ANDE",
  grupo4: "Datos Técnicos - Puentes Grúa"
  // ... agrega los que necesites
};

// Actualizar título dinámico con nombre personalizado
window.addEventListener("DOMContentLoaded", () => {
  const params = new URLSearchParams(window.location.search);
  const grupo = params.get("grupo");
  if (grupo) {
    cargarGrupo(grupo);

    const titulo = document.querySelector(".select-title h2");
    if (titulo) {
      // Si existe un nombre personalizado, úsalo; si no, muestra el código del grupo
      titulo.textContent = nombresGrupos[grupo] || grupo;
    }
  }
});

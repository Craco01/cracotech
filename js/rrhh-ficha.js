'use strict';

const TOKEN_KEY = 'rrhh_reports_token';
const state = document.getElementById('estado');
const documentFrame = document.getElementById('documento');
const id = new URLSearchParams(window.location.search).get('id');
const token = sessionStorage.getItem(TOKEN_KEY);
const expiresAt = Number(sessionStorage.getItem('rrhh_reports_token_expires_at'));

if (!token || expiresAt <= Date.now()) {
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem('rrhh_reports_token_expires_at');
  state.textContent = 'Iniciá sesión nuevamente desde la consulta de fichas para ver el PDF.';
  documentFrame.hidden = true;
} else if (!id || !/^[1-9]\d*$/.test(id)) {
  state.textContent = 'El identificador de la ficha no es válido.';
  documentFrame.hidden = true;
} else {
  const pdfUrl = `${window.RRHH_API_BASE_URL}/api/fichas/${encodeURIComponent(id)}/pdf`;
  fetch(pdfUrl, {
    credentials: 'omit',
    headers: { Authorization: `Bearer ${token}` }
  })
    .then(async response => {
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result.error || `Error HTTP ${response.status}`);
      }
      return response.blob();
    })
    .then(pdf => {
      const objectUrl = URL.createObjectURL(pdf);
      documentFrame.src = objectUrl;
      window.addEventListener('pagehide', () => URL.revokeObjectURL(objectUrl), { once: true });
      state.textContent = '';
    })
    .catch(error => {
      state.textContent = error.message;
      documentFrame.hidden = true;
    });
}

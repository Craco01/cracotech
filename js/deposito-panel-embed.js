'use strict';

(() => {
  const frame = document.getElementById('depositoPanelFrame');
  if (!frame) return;

  document.addEventListener('deposito:auth-change', () => {
    if (frame.contentWindow) frame.contentWindow.location.reload();
  });
})();

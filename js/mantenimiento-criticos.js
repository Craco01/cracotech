function initMantenimientoCriticos() {
  const form = document.getElementById('mantenimientoCriticosForm');
  if (!form) return;
  if (form.dataset.initialized === 'true') return;
  form.dataset.initialized = 'true';

  const steps = Array.from(form.querySelectorAll('.form-step'));
  const progressItems = Array.from(form.querySelectorAll('.form-progress li'));
  const progressBar = document.getElementById('formProgressBar');
  let currentStep = 0;
  let idempotencyKey = window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;

  function showStep(index) {
    currentStep = index;
    steps.forEach((step, stepIndex) => {
      const isCurrent = stepIndex === index;
      step.hidden = !isCurrent;
      step.classList.toggle('is-active', isCurrent);
    });

    progressItems.forEach((item, itemIndex) => {
      item.classList.toggle('is-active', itemIndex === index);
      item.classList.toggle('is-complete', itemIndex < index);
    });

    progressBar.style.width = `${((index + 1) / steps.length) * 100}%`;
  }

  form.addEventListener('click', (event) => {
    if (event.target.closest('[data-next]')) showStep(currentStep + 1);
    if (event.target.closest('[data-previous]')) showStep(currentStep - 1);
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const readingFields = Array.from(form.querySelectorAll('input[type="number"]'));
    const invalidField = readingFields.find((field) => field.value.trim() && !field.checkValidity());
    if (invalidField) {
      const invalidStep = steps.findIndex((step) => step.contains(invalidField));
      if (invalidStep >= 0) showStep(invalidStep);
      invalidField.reportValidity();
      return;
    }

    const generatorCount = ['horometro_generador_660', 'horometro_generador_220']
      .filter((name) => form.elements[name].value.trim()).length;
    const compressorCount = ['horometro_compresor_100hp', 'horometro_compresor_75hp']
      .filter((name) => form.elements[name].value.trim()).length;
    const validReadingCount = (generatorCount === 2 || compressorCount === 2) &&
      (generatorCount + compressorCount === 2 || generatorCount + compressorCount === 4);
    if (!validReadingCount) {
      await window.siteDialog.alert(
        'Para guardar, complete las dos lecturas de generadores o las dos de compresores. También puede completar las cuatro; no se aceptan registros con una o tres lecturas.'
      );
      return;
    }

    const submitButton = form.querySelector('[type="submit"]');
    submitButton.disabled = true;
    try {
      const payload = Object.fromEntries(new FormData(form).entries());
      const response = await API_FETCH('/api/mantenimientos-criticos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Idempotency-Key': idempotencyKey },
        body: JSON.stringify(payload)
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'No se pudo registrar el mantenimiento crítico.');

      form.reset();
      idempotencyKey = window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      showStep(0);
      await window.siteDialog.alert(data.duplicate ? 'Esta lectura ya había sido guardada.' : 'Lectura guardada correctamente.');
      window.location.assign(new URL('../', window.location.href).href);
    } catch (error) {
      await window.siteDialog.alert(error.message || 'No se pudo registrar el mantenimiento crítico.');
    } finally {
      submitButton.disabled = false;
    }
  });

  showStep(0);
}

window.initMantenimientoCriticos = initMantenimientoCriticos;
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initMantenimientoCriticos);
} else {
  initMantenimientoCriticos();
}
